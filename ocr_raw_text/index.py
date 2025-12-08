import base64
import io
import json
import logging
import os
import random
import re
import tempfile
import time
from concurrent.futures import ThreadPoolExecutor, as_completed
from functools import lru_cache
from typing import Any, Dict, List, Optional, Tuple

import pypdfium2 as pdfium
from openai import OpenAI
from PIL import Image, ImageOps

logger = logging.getLogger(__name__)

try:
  from markitdown import MarkItDown

  MARKITDOWN_AVAILABLE = True
except ImportError:  # pragma: no cover - optional dependency
  MARKITDOWN_AVAILABLE = False


class ConfigurationError(RuntimeError):
  """Raised when a required environment variable is missing."""


def get_retry_delay_from_env(env_var: str = "QWEN_RETRY_BACKOFF", default: float = 1.0) -> float:
  """Parse the base retry delay from environment variables."""
  try:
    value = float(os.getenv(env_var, str(default)))
    return max(0.1, value)
  except (TypeError, ValueError):
    logger.warning("Invalid %s value, defaulting to %s", env_var, default)
    return default


def sleep_with_backoff(attempt: int, *, base_delay: float = 1.0, max_delay: float = 8.0) -> None:
  """Exponential backoff with jitter (1x, 2x, 4x...)."""
  delay = min(max_delay, base_delay * (2 ** (attempt - 1)))
  jitter = random.uniform(0, delay * 0.25)
  time.sleep(delay + jitter)


def _get_env(name: str, *, required: bool = True, default: str | None = None) -> str:
  value = os.getenv(name, default)
  if required and not value:
    raise ConfigurationError(f"Environment variable {name} is required.")
  return value or ""


@lru_cache(maxsize=1)
def _get_primary_client() -> OpenAI:
  """Get primary OpenAI-compatible client (GPUStack medgemma/hunyuan)."""
  base_url = (
    os.getenv("GPUSTACK_API_BASE_URL")
    or os.getenv("PRIMARY_API_BASE_URL")
    or "http://157.148.21.100:9000/v1"
  )
  api_key = os.getenv("GPUSTACK_API_KEY") or os.getenv("PRIMARY_API_KEY", "")
  if not api_key:
    raise ConfigurationError("GPUSTACK_API_KEY or PRIMARY_API_KEY environment variable is required.")
  return OpenAI(api_key=api_key, base_url=base_url.rstrip("/"))


@lru_cache(maxsize=1)
def _get_fallback_client() -> OpenAI:
  base_url = (
    os.getenv("QWEN_OPENAI_BASE_URL")
    or os.getenv("QWEN_API_BASE_URL")
    or "https://dashscope.aliyuncs.com/compatible-mode/v1"
  )
  return OpenAI(api_key=_get_env("QWEN_API_KEY"), base_url=base_url.rstrip("/"))


@lru_cache(maxsize=1)
def _get_aizex_client() -> OpenAI:
  """First fallback client (Aizex)."""
  base_url = os.getenv("AIZEX_API_BASE_URL") or "https://aizex.top/v1"
  api_key = (
    os.getenv("AIZEX_API_KEY")
    or os.getenv("PRIMARY_FALLBACK_API_KEY")
    or os.getenv("PPAICODE_API_KEY")
  )
  if not api_key:
    raise ConfigurationError("AIZEX_API_KEY or PRIMARY_FALLBACK_API_KEY is required for Aizex fallback.")
  return OpenAI(api_key=api_key, base_url=base_url.rstrip("/"))


def _parse_event(event: Any) -> tuple[Dict[str, str], Dict[str, Any]]:
  envelope: Dict[str, Any] = {}
  if isinstance(event, (bytes, bytearray)):
    event = event.decode("utf-8")
  if isinstance(event, str):
    try:
      envelope = json.loads(event)
    except json.JSONDecodeError:
      logger.error("Unable to decode event payload as JSON.")
      return {}, {}
  elif isinstance(event, dict):
    envelope = event
  else:
    return {}, {}

  raw_headers = envelope.get("headers") or {}
  headers = {str(k).lower(): v for k, v in raw_headers.items()} if isinstance(raw_headers, dict) else {}

  if "body" not in envelope:
    return headers, envelope if isinstance(envelope, dict) else {}

  body = envelope.get("body")
  if isinstance(body, (bytes, bytearray)):
    body = body.decode("utf-8", errors="ignore")
  if isinstance(body, str):
    try:
      return headers, json.loads(body)
    except json.JSONDecodeError:
      logger.exception("Failed to decode HTTP body as JSON.")
      return headers, {}
  if isinstance(body, dict):
    return headers, body
  return headers, {}


def _pil_image_to_jpeg_bytes(image: Image.Image) -> bytes:
  image = ImageOps.exif_transpose(image)
  if image.mode in ("RGBA", "LA"):
    background = Image.new("RGB", image.size, (255, 255, 255))
    background.paste(image, mask=image.split()[-1])
    image = background
  elif image.mode != "RGB":
    image = image.convert("RGB")

  buffer = io.BytesIO()
  image.save(buffer, format="JPEG", quality=92)
  return buffer.getvalue()


def _convert_image_to_jpeg(file_bytes: bytes) -> bytes:
  with Image.open(io.BytesIO(file_bytes)) as image:
    return _pil_image_to_jpeg_bytes(image)


def _log_snippet(text: str, length: int = 200) -> str:
  """Compact a text snippet for debug logging."""
  compact = re.sub(r"\s+", " ", text or "").strip()
  return compact[:length] + ("..." if len(compact) > length else "")


MAX_PDF_PAGES = int(os.getenv("GZFC_MAX_PDF_PAGES", "25"))

# Document type-specific page limits
DOCUMENT_TYPE_PAGE_LIMITS = {
    "Genetic Testing": 10,
    "Lab Report": 15,
    "Imaging Report": 10,
    "Pathology Report": 25,
    "default": 25,
}

# Markers indicating start of boilerplate/non-clinical content
BOILERPLATE_MARKERS = [
    "检测方法", "检测局限性", "注意事项", "常见问题", "健康建议", "附录",
    "参考文献", "质量控制", "免责声明", "基因简介", "疾病简介", "用药建议",
    "遗传咨询", "检测说明", "报告解读", "相关知识",
    "Methodology", "Appendix", "Limitations", "References", "FAQ",
    "Quality Control", "Disclaimer", "Genetic Counseling",
]

# Genetic testing report specific end-of-results markers
GENETIC_RESULTS_END_MARKERS = [
    # Chinese
    "基因简介", "基因说明", "疾病简介", "疾病介绍",
    "用药指导", "用药建议", "治疗建议",
    "检测方法", "技术说明", "检测原理",
    "报告说明", "结果解读说明",
    "遗传咨询", "遗传风险",
    "附录", "相关知识",
    # English
    "about this gene", "what is", "gene description",
    "methodology", "technical information",
]

IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".bmp", ".tiff", ".tif"}
OFFICE_EXTENSIONS = {".docx", ".pptx", ".xlsx"}


def _convert_with_markitdown(file_bytes: bytes, suffix: str) -> Tuple[str | None, str | None]:
  if not MARKITDOWN_AVAILABLE:
    return None, None

  with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as temp_file:
    temp_file.write(file_bytes)
    temp_path = temp_file.name

  try:
    processor = MarkItDown()
    converted = processor.convert(temp_path)
    markdown = getattr(converted, "text_content", None) or getattr(converted, "markdown", "")
    if not isinstance(markdown, str):
      markdown = ""
    return markdown, markdown
  except Exception as exc:  # pragma: no cover
    logger.warning("markitdown conversion failed for %s: %s", suffix, exc)
    return None, None
  finally:
    os.unlink(temp_path)


def _process_pdf(file_bytes: bytes, is_bundle_subdocument: bool = False) -> Dict[str, Any]:
  markdown_text, plain_text = _convert_with_markitdown(file_bytes, ".pdf")

  document = pdfium.PdfDocument(io.BytesIO(file_bytes))
  total_pages = len(document)

  # Initial scan: extract text from first few pages to determine document type
  initial_text_parts: List[str] = []
  initial_scan_pages = min(3, total_pages)
  for i in range(initial_scan_pages):
    page = document[i]
    textpage = page.get_textpage()
    text = (textpage.get_text_range() or "").strip()
    if text:
      initial_text_parts.append(text)

  initial_text = "\n".join(initial_text_parts)
  detected_doc_type = _determine_document_type(initial_text)

  # Apply type-specific page limit
  if is_bundle_subdocument:
    limit = total_pages
  else:
    type_limit = DOCUMENT_TYPE_PAGE_LIMITS.get(detected_doc_type, DOCUMENT_TYPE_PAGE_LIMITS["default"])
    limit = min(total_pages, type_limit)

  logger.info(
    "PDF processing: detected type=%s, total_pages=%d, limit=%d",
    detected_doc_type, total_pages, limit
  )

  pages: List[Dict[str, Any]] = []
  ocr_targets: List[Tuple[int, bytes]] = []
  text_fragments: List[str] = []
  stopped_at_boilerplate = False
  stop_reason = ""

  for page_index in range(limit):
    page = document[page_index]
    textpage = page.get_textpage()
    text = (textpage.get_text_range() or "").strip()

    # Smart early stopping for genetic testing reports
    if detected_doc_type == "Genetic Testing" and text:
      should_stop, reason = _should_stop_genetic_report(page_index, text, text_fragments)
      if should_stop:
        logger.info(
          "Smart early stop at page %d: %s (processed %d pages)",
          page_index + 1, reason, page_index
        )
        logger.debug(
          "Early stop snippet (genetic)",
          extra={"page": page_index + 1, "reason": reason, "snippet": _log_snippet(text)},
        )
        stopped_at_boilerplate = True
        stop_reason = reason
        break
    # Generic boilerplate check for other document types (skip first 2 pages)
    elif page_index >= 2 and text and _is_boilerplate_page(text):
      logger.info(
        "Detected boilerplate content at page %d, stopping early (processed %d pages)",
        page_index + 1, page_index
      )
      logger.debug(
        "Early stop snippet (boilerplate)",
        extra={"page": page_index + 1, "snippet": _log_snippet(text)},
      )
      stopped_at_boilerplate = True
      stop_reason = "boilerplate marker"
      break

    if text:
      pages.append({"page": page_index + 1, "text": text})
      text_fragments.append(text)
    else:
      bitmap = page.render(scale=2, rotation=0)
      pil_image = bitmap.to_pil()
      image_bytes = _pil_image_to_jpeg_bytes(pil_image)
      ocr_targets.append((page_index + 1, image_bytes))

  text_based_pdf = bool((markdown_text or "").strip() and (plain_text or "").strip())

  if ocr_targets:
    # OCR in small batches to allow early stopping on scanned genetic reports
    BATCH_SIZE = 5
    for batch_start in range(0, len(ocr_targets), BATCH_SIZE):
      batch = ocr_targets[batch_start : batch_start + BATCH_SIZE]
      ocr_results = _run_parallel_ocr(batch)
      pages.extend(ocr_results)
      for entry in ocr_results:
        ocr_text = entry.get("text")
        if isinstance(ocr_text, str) and ocr_text.strip():
          text_fragments.append(ocr_text.strip())

      # After each batch, check genetic-report early stop on accumulated OCR text
      if (
        detected_doc_type == "Genetic Testing"
        and text_fragments
        and _should_stop_genetic_report(
          len(pages) - 1,  # zero-based index of last page processed
          text_fragments[-1],
          text_fragments,
        )[0]
      ):
        logger.info(
          "OCR batching stopped early for genetic report after %d pages",
          len(pages),
        )
        break

  pages.sort(key=lambda item: item.get("page", 0))

  # Log processing summary
  actual_pages_processed = len(pages)
  if is_bundle_subdocument:
    logger.info("Processing bundle sub-document: all %s pages processed (no limit)", total_pages)
  elif stopped_at_boilerplate:
    logger.info(
      "PDF processing stopped at boilerplate: %d pages processed from %d total (type=%s)",
      actual_pages_processed, total_pages, detected_doc_type
    )
  elif total_pages > limit:
    logger.info(
      "PDF truncated to %d pages from %d (type=%s, limit=%d)",
      actual_pages_processed, total_pages, detected_doc_type, limit
    )

  provider = "markitdown" if text_based_pdf else "ocr_mixed"
  model = "markitdown" if text_based_pdf else "hunyuan+qwen"

  if text_based_pdf:
    # Apply page limit to markitdown output
    limited_text, md_pages_used = _apply_page_limit_to_markdown(
      markdown_text, detected_doc_type, limit
    )
    if limited_text:
      logger.info(
        "Markitdown output limited to %d pages (type=%s)",
        md_pages_used, detected_doc_type
      )
      raw_text = limited_text
    else:
      # Fallback to page-by-page extraction if markitdown split failed
      raw_text = "\n\n".join(text_fragments) if text_fragments else (plain_text or "").strip()
    summary = _summarize_document(markdown_text, raw_text)
  else:
    raw_text = "\n\n".join(fragment for fragment in text_fragments if fragment)
    summary = _summarize_document(None, raw_text)

  return {
    "raw_text": raw_text,
    "summary": summary,
    "summary_text": _summary_to_text(summary),
    "pages": pages,
    "provider": provider,
    "model": model,
  }


def _extract_message_text(content: Any) -> str:
  if isinstance(content, str):
    return content.strip()
  if isinstance(content, list):
    parts: List[str] = []
    for item in content:
      if isinstance(item, dict):
        text = item.get("text") or item.get("value")
        if isinstance(text, str):
          parts.append(text)
    return "\n".join(parts).strip()
  return ""


def _invoke_qwen_ocr(*, image_bytes: bytes, page_number: int) -> Dict[str, Any]:
  client = _get_fallback_client()
  model = _get_env("QWEN_OCR_MODEL", required=False, default="qwen-ocr") or "qwen-ocr"
  encoded_image = base64.b64encode(image_bytes).decode("utf-8")

  messages = [
    {
      "role": "system",
      "content": (
        "You are a strict OCR engine. Output a faithful Markdown transcription, preserving headings, bullet lists, tables, and line breaks. "
        "Do not summarize or omit content."
      ),
    },
    {
      "role": "user",
      "content": [
        {
          "type": "text",
          "text": (
            "Accurately transcribe the provided document. Preserve numbers, lab ranges, headers, and section ordering. "
            "Return Markdown only (use headings, bullet lists, and simple tables when present). Do not paraphrase or add notes."
          ),
        },
        {
          "type": "image_url",
          "image_url": {"url": f"data:image/jpeg;base64,{encoded_image}"},
        },
      ],
    },
  ]

  attempts = int(os.getenv("QWEN_MAX_RETRIES", "3"))
  base_delay = get_retry_delay_from_env()

  for attempt in range(1, attempts + 1):
    try:
      completion = client.chat.completions.create(model=model, messages=messages)
      choice = completion.choices[0]
      text = _extract_message_text(choice.message.content)
      if not text:
        raise RuntimeError("OCR service returned empty message")
      return {"page": page_number, "text": text, "provider": "qwen", "model": model}
    except Exception as exc:  # noqa: PERF203
      logger.warning("OCR call failed attempt %s/%s: %s", attempt, attempts, exc)
      if attempt == attempts:
        raise
      # Exponential backoff with jitter (1s → 2s → 4s...)
      sleep_with_backoff(attempt, base_delay=base_delay)

  raise RuntimeError("OCR call exhausted retries")


def _invoke_hunyuan_ocr(*, image_bytes: bytes, page_number: int) -> Dict[str, Any]:
  client = _get_primary_client()
  model = os.getenv("HUNYUAN_OCR_MODEL") or os.getenv("HUNYUAN_MODEL") or "hunyuanocr"
  encoded_image = base64.b64encode(image_bytes).decode("utf-8")

  messages = [
    {
      "role": "user",
      "content": [
        {
          "type": "text",
          "text": (
            "Transcribe the document to text in Markdown format faithfully. Do not summarize or add commentary."
          ),
        },
        {
          "type": "image_url",
          "image_url": {"url": f"data:image/jpeg;base64,{encoded_image}"},
        },
      ],
    }
  ]

  attempts = int(os.getenv("PRIMARY_MAX_RETRIES", os.getenv("QWEN_MAX_RETRIES", "3")))
  base_delay = get_retry_delay_from_env()

  for attempt in range(1, attempts + 1):
    try:
      completion = client.chat.completions.create(
        model=model,
        messages=messages,
        temperature=0,
        max_tokens=4096,
      )
      choice = completion.choices[0]
      text = _extract_message_text(choice.message.content)
      if not text:
        raise RuntimeError("Primary OCR service returned empty message")
      return {"page": page_number, "text": text, "provider": "hunyuan", "model": model}
    except Exception as exc:  # noqa: PERF203
      logger.warning("Hunyuan OCR call failed attempt %s/%s: %s", attempt, attempts, exc)
      if attempt == attempts:
        raise
      sleep_with_backoff(attempt, base_delay=base_delay)

  raise RuntimeError("Hunyuan OCR call exhausted retries")


def _invoke_ocr_with_fallback(*, image_bytes: bytes, page_number: int) -> Dict[str, Any]:
  """
  Primary OCR via hunyuanocr (GPUStack), fallback to Qwen OCR.
  """
  primary_key = os.getenv("GPUSTACK_API_KEY") or os.getenv("PRIMARY_API_KEY")
  if primary_key:
    try:
      return _invoke_hunyuan_ocr(image_bytes=image_bytes, page_number=page_number)
    except Exception as exc:
      logger.warning("Primary hunyuan OCR failed for page %s: %s, falling back to Qwen", page_number, exc)

  return _invoke_qwen_ocr(image_bytes=image_bytes, page_number=page_number)


def _run_parallel_ocr(ocr_targets: List[Tuple[int, bytes]]) -> List[Dict[str, Any]]:
  if not ocr_targets:
    return []

  # Increased from 4 to 10 for better throughput on large documents
  max_workers = min(10, len(ocr_targets)) or 1
  results: List[Dict[str, Any]] = []

  with ThreadPoolExecutor(max_workers=max_workers) as executor:
    future_map = {
      executor.submit(_invoke_ocr_with_fallback, image_bytes=image_bytes, page_number=page_number): page_number
      for page_number, image_bytes in ocr_targets
    }
    for future in as_completed(future_map):
      page_number = future_map[future]
      try:
        results.append(future.result())
      except Exception as exc:  # pragma: no cover
        logger.exception("OCR processing failed for page %s", page_number)
        results.append({"page": page_number, "error": str(exc)})

  results.sort(key=lambda item: item.get("page", 0))
  return results


def _split_markdown_by_pages(markdown_text: str) -> List[str]:
  """Split markitdown output into raw per-page markdown blocks."""
  if not markdown_text:
    return []

  pages = re.split(r'\n\s*-{3,}\s*\n', markdown_text)
  return [page.strip() for page in pages if page.strip()]


def _apply_page_limit_to_markdown(
  markdown_text: str,
  doc_type: str,
  limit: int
) -> Tuple[str, int]:
  """
  Apply page limit and early stopping to markitdown output.
  Returns (limited_text, pages_used).
  """
  markdown_pages = _split_markdown_by_pages(markdown_text)
  if not markdown_pages:
    return "", 0

  selected_markdown: List[str] = []
  selected_plain: List[str] = []

  for i, page_markdown in enumerate(markdown_pages):
    if i >= limit:
      break

    plain_page = re.sub(r"\s+", " ", page_markdown).strip()

    # Apply smart stopping for genetic reports
    if doc_type == "Genetic Testing":
      should_stop, reason = _should_stop_genetic_report(i, plain_page, selected_plain)
      if should_stop:
        logger.info(
          "Smart early stop in markitdown at page %d: %s",
          i + 1, reason
        )
        logger.debug(
          "Markitdown early stop snippet (genetic)",
          extra={"page": i + 1, "reason": reason, "snippet": _log_snippet(plain_page)},
        )
        break
    # Generic boilerplate check for other types
    elif i >= 2 and _is_boilerplate_page(plain_page):
      logger.info(
        "Boilerplate detected in markitdown at page %d",
        i + 1
      )
      logger.debug(
        "Markitdown early stop snippet (boilerplate)",
        extra={"page": i + 1, "snippet": _log_snippet(plain_page)},
      )
      break

    selected_markdown.append(page_markdown)
    selected_plain.append(plain_page)

  return "\n\n---\n\n".join(selected_markdown).strip(), len(selected_markdown)


def _determine_document_type(text: str) -> str:
  lowered = text.lower()
  # Order matters: more specific types should come first
  keyword_sets = [
    # Genetic testing should come before Lab Report (genetic tests contain lab keywords)
    ("Genetic Testing", [
      "基因检测", "基因突变", "二代测序", "ngs", "全外显子", "靶向测序",
      "panel", "genetic test", "mutation", "sequencing", "germline", "somatic",
      "变异", "拷贝数变异", "cnv", "融合基因", "胚系突变", "体细胞突变",
      "tmb", "msi", "her2", "egfr", "alk", "ros1", "braf", "kras", "brca",
      "microsatellite", "微卫星", "hrd", "homologous recombination",
      "tumor mutational burden", "肿瘤突变负荷", "genomic finding", "genomic test",
      "基因组检测", "基因组分析",
    ]),
    ("Pathology Report", ["pathology", "histology", "biopsy", "ihc", "病理"]),
    ("Lab Report", ["laboratory", "lab result", "hemoglobin", "platelet", "wbc", "检验", "化验"]),
    ("Imaging Report", ["imaging", "radiology", "ct", "mri", "x-ray", "ultrasound", "影像", "ct扫描"]),
    ("Prescription", ["prescription", "take", "tablet", "capsule", "mg", "dosage", "处方"]),
    ("Discharge Summary", ["discharge summary", "hospital course", "admission", "discharge instructions", "出院小结"]),
    ("Operative Report", ["operative", "procedure", "surgery", "术中", "手术记录"]),
    ("Clinical Note", ["chief complaint", "history of present illness", "physical exam", "hpi", "主诉", "现病史"]),
  ]

  for doc_type, keywords in keyword_sets:
    if any(keyword in lowered for keyword in keywords):
      return doc_type
  return "General Medical Document"


def _is_boilerplate_page(text: str) -> bool:
  """Check if page content indicates start of boilerplate/non-clinical section."""
  if not text:
    return False
  # Check first 500 chars (likely contains section headers)
  header = text[:500]
  return any(marker in header for marker in BOILERPLATE_MARKERS)


def _calculate_clinical_density(text: str) -> float:
  """Score 0-1 based on clinical term density in text."""
  if not text:
    return 0.0

  # Patterns indicating clinical/results content
  patterns = [
    r'\b[A-Z]{2,4}[0-9]*\b',              # Gene names (EGFR, TP53, BRCA1)
    r'c\.\d+[A-Z_>\-]+',                   # cDNA notation (c.123A>G)
    r'p\.[A-Z][a-z]{2}\d+',                # Protein notation (p.Val600Glu)
    r'\d+\.?\d*\s*%',                      # Percentages
    r'(?:阳性|阴性|突变|野生型|缺失|扩增|杂合|纯合)',  # Chinese clinical terms
    r'(?:VAF|AF|TMB|MSI|CNV)',             # Common abbreviations
    r'(?:exon|intron|外显子|内含子)\s*\d+', # Exon/intron references
  ]

  matches = sum(len(re.findall(p, text, re.IGNORECASE)) for p in patterns)
  # Normalize by text length (per 1000 chars)
  density = (matches / max(len(text), 1)) * 1000
  return min(density / 50, 1.0)  # Cap at 1.0


def _detect_repetitive_structure(texts: List[str]) -> bool:
  """Detect if recent pages follow repetitive education patterns (e.g., gene introductions)."""
  if len(texts) < 3:
    return False

  # Patterns indicating templated gene introductions
  intro_patterns = [
    r'^【[A-Z0-9]+.*?】',            # 【EGFR基因】
    r'^[A-Z]{2,}[0-9]*\s*基因',      # EGFR基因
    r'^关于\s*[A-Z]{2,}',            # 关于EGFR
    r'^\d+\.\s*[A-Z]{2,}[0-9]*\s*基因',  # 1. EGFR基因
  ]

  pattern_matches = 0
  for text in texts[-3:]:
    first_line = text[:200] if text else ""
    if any(re.search(p, first_line) for p in intro_patterns):
      pattern_matches += 1

  return pattern_matches >= 2


def _should_stop_genetic_report(
  page_index: int,
  text: str,
  prev_texts: List[str]
) -> Tuple[bool, str]:
  """
  Intelligent early stopping for genetic testing reports.
  Returns (should_stop, reason).
  """
  # Always process at least 4 pages
  if page_index < 4:
    return False, ""

  # Check 1: End-of-results markers in header
  header = text[:500].lower() if text else ""
  for marker in GENETIC_RESULTS_END_MARKERS:
    if marker.lower() in header:
      return True, f"marker '{marker}'"

  # Check 2: Clinical density drop
  current_density = _calculate_clinical_density(text)
  if len(prev_texts) >= 3:
    recent_densities = [_calculate_clinical_density(t) for t in prev_texts[-3:]]
    avg_density = sum(recent_densities) / len(recent_densities)
    # Stop if density drops significantly (less than 25% of recent average)
    if avg_density > 0.3 and current_density < avg_density * 0.25:
      return True, f"density drop ({current_density:.2f} vs avg {avg_density:.2f})"

  # Check 3: Repetitive education structure
  if _detect_repetitive_structure(prev_texts + [text]):
    return True, "repetitive gene descriptions"

  return False, ""


SUMMARY_SYSTEM_PROMPT = (
  "You are a senior clinical document analyst. Given medical document text, identify the document type and summarize clinically relevant findings.\n"
  "Respond ONLY with JSON in this shape:\n"
  "{\n"
  '  "document_type": "short category",\n'
  '  "key_findings": ["concise clinical points", "..."]\n'
  "}\n"
  "- Ignore patient education, gene introductions, disclaimers, appendices, FAQs, or methodology sections (e.g., 'About this gene', 'Appendix', 'Disclaimer', 'References', 'FAQ').\n"
  "- Keep only clinical results: diagnoses, lab/genomic findings, treatments/meds, imaging/pathology/lab conclusions.\n"
  "- Remove any personally identifiable information.\n"
  "- Keep findings in the original language where possible.\n"
  "- Limit findings to <=8 items, each <200 characters.\n"
  "- If uncertain, use 'Unknown' for document_type and an empty array for key_findings."
)


def _parse_summary_json(raw: str) -> Dict[str, Any]:
  cleaned = raw.strip()
  match = re.search(r"\{.*\}", cleaned, re.DOTALL)
  if not match:
    raise ValueError("Summary response did not contain JSON.")
  snippet = match.group(0)
  parsed = json.loads(snippet)
  document_type = parsed.get("document_type") or "Unknown"
  findings = parsed.get("key_findings")
  if isinstance(findings, list):
    key_findings = [str(item).strip() for item in findings if str(item).strip()]
  else:
    key_findings = []
  return {
    "document_type": document_type,
    "key_findings": key_findings[:8],
  }


def _summarize_document(markdown_text: Optional[str], plain_text: str) -> Dict[str, Any]:
  markdown_clean = (markdown_text or "").strip()
  plain_text_clean = (plain_text or "").strip()

  def _strip_boilerplate(text: str) -> str:
    if not text:
      return text
    markers = [
      "关于", "about this gene", "基因简介", "基因说明", "附录", "免责声明",
      "常见问题", "faq", "reference", "参考文献", "检测方法", "技术说明",
      "patient education", "教育",
    ]
    lowered = text.lower()
    for marker in markers:
      idx = lowered.find(marker.lower())
      if idx != -1:
        return text[:idx]
    return text

  markdown_clean = _strip_boilerplate(markdown_clean)
  plain_text_clean = _strip_boilerplate(plain_text_clean)

  if not markdown_clean and not plain_text_clean:
    return {"document_type": "Unknown", "key_findings": []}

  content_parts: List[str] = []
  if markdown_clean:
    content_parts.append("Markdown content:\n" + markdown_clean)
  if plain_text_clean:
    content_parts.append("Plain text reference:\n" + plain_text_clean)

  messages = [
    {"role": "system", "content": SUMMARY_SYSTEM_PROMPT},
    {
      "role": "user",
      "content": "\n\n".join(content_parts),
    },
  ]

  # Try primary API first if configured
  if os.getenv("GPUSTACK_API_KEY") or os.getenv("PRIMARY_API_KEY"):
    try:
      client = _get_primary_client()
      primary_model = (
        os.getenv("MEDGEMMA_MODEL")
        or os.getenv("PRIMARY_MODEL")
        or "medgemma-27b-it"
      )
      completion = client.chat.completions.create(
        model=primary_model,
        messages=messages,
        temperature=0.1,
      )
      if completion.choices:
        content = _extract_message_text(completion.choices[0].message.content)
        if content:
          summary = _parse_summary_json(content)
          if not summary.get("document_type"):
            summary["document_type"] = _determine_document_type(plain_text_clean)
          logger.info("Primary API summary successful with model %s", primary_model)
          return summary
    except Exception as exc:
      logger.warning("Primary API summary failed: %s, falling back to Aizex/Qwen", exc)

  # First fallback to Aizex if configured
  if os.getenv("AIZEX_API_KEY") or os.getenv("PRIMARY_FALLBACK_API_KEY") or os.getenv("PPAICODE_API_KEY"):
    try:
      client = _get_aizex_client()
      aizex_model = os.getenv("AIZEX_MODEL") or os.getenv("SECONDARY_MODEL") or "gemini-2.5-flash"
      completion = client.chat.completions.create(
        model=aizex_model,
        messages=messages,
        temperature=0.1,
      )
      if completion.choices:
        content = _extract_message_text(completion.choices[0].message.content)
        if content:
          summary = _parse_summary_json(content)
          if not summary.get("document_type"):
            summary["document_type"] = _determine_document_type(plain_text_clean)
          logger.info("Aizex summary successful with model %s", aizex_model)
          return summary
    except Exception as exc:
      logger.warning("Aizex summary failed: %s, falling back to Qwen", exc)

  # Fallback to Qwen
  client = _get_fallback_client()
  model = (
    os.getenv("QWEN_DOCX_SUMMARY_MODEL")
    or os.getenv("QWEN_STRUCTURED_MODEL")
    or _get_env("QWEN_OCR_MODEL", required=False, default="qwen-ocr")
    or "qwen-ocr"
  )

  attempts = int(os.getenv("QWEN_MAX_RETRIES", "3"))
  base_delay = get_retry_delay_from_env()

  for attempt in range(1, attempts + 1):
    try:
      completion = client.chat.completions.create(model=model, messages=messages)
      choice = completion.choices[0]
      content = _extract_message_text(choice.message.content)
      if not content:
        raise RuntimeError("Summary response empty")
      summary = _parse_summary_json(content)
      if not summary.get("document_type"):
        summary["document_type"] = _determine_document_type(plain_text_clean)
      return summary
    except Exception as exc:  # noqa: PERF203
      logger.warning("Document summary failed attempt %s/%s: %s", attempt, attempts, exc)
      if attempt == attempts:
        raise
      # Exponential backoff with jitter (1s → 2s → 4s...)
      sleep_with_backoff(attempt, base_delay=base_delay)

  raise RuntimeError("Document summary failed after retries")


def _summary_to_text(summary: Dict[str, Any]) -> str:
  document_type = summary.get("document_type") or "Unknown"
  findings = summary.get("key_findings") or []
  if isinstance(findings, list):
    bullets = "\n".join(
      f"- {str(item).strip()}" for item in findings if str(item).strip()
    )
  else:
    bullets = ""
  if bullets:
    return f"{document_type}\n{bullets}"
  return document_type


def _process_office_document(file_bytes: bytes, suffix: str) -> Dict[str, Any]:
  if not MARKITDOWN_AVAILABLE:
    raise RuntimeError("Office document processing is unavailable (markitdown not installed).")

  markdown_content, plain_text = _convert_with_markitdown(file_bytes, suffix)
  if not (markdown_content or plain_text):
    raise RuntimeError(f"Unable to parse {suffix} content via markitdown.")

  clean_markdown = (markdown_content or "").strip()
  plain_value = (plain_text or clean_markdown).strip()
  raw_text = clean_markdown or plain_value
  summary = _summarize_document(clean_markdown, plain_value)

  return {
    "raw_text": raw_text,
    "summary": summary,
    "summary_text": _summary_to_text(summary),
    "pages": [],
    "provider": "markitdown",
    "model": "markitdown",
  }


def _process_image(file_bytes: bytes) -> Dict[str, Any]:
  image_bytes = _convert_image_to_jpeg(file_bytes)
  page_result = _invoke_ocr_with_fallback(image_bytes=image_bytes, page_number=1)
  raw_text = str(page_result.get("text", "")).strip()
  summary = _summarize_document(None, raw_text)

  return {
    "raw_text": raw_text,
    "summary": summary,
    "summary_text": _summary_to_text(summary),
    "pages": [page_result],
    "provider": page_result.get("provider", "ocr"),
    "model": page_result.get("model", "hunyuanocr"),
  }


def handler(event, context):  # noqa: D401 - Aliyun FC handler signature
  headers, payload = _parse_event(event)
  expected_key = os.getenv("GZFC_API_KEY")
  if expected_key:
    provided = headers.get("x-api-key") if headers else None
    if provided != expected_key:
      logger.warning("Unauthorized request to OCR handler")
      return {
        "statusCode": 401,
        "body": json.dumps({"error": "Unauthorized"}),
      }

  try:
    filename = payload.get("filename")
    file_base64 = payload.get("file_base64")
    is_bundle_subdocument = payload.get("is_bundle_subdocument", False)
    if not filename or not file_base64:
      return {
        "statusCode": 400,
        "body": json.dumps({"error": "Missing filename or file_base64."}),
      }

    file_bytes = base64.b64decode(file_base64)
  except Exception as exc:
    logger.exception("Invalid request received.")
    return {"statusCode": 400, "body": json.dumps({"error": str(exc)})}

  ext = os.path.splitext(filename.lower())[-1]

  try:
    if ext in OFFICE_EXTENSIONS:
      response_body = _process_office_document(file_bytes, ext)
    elif ext == ".pdf":
      response_body = _process_pdf(file_bytes, is_bundle_subdocument=is_bundle_subdocument)
    elif ext in IMAGE_EXTENSIONS:
      response_body = _process_image(file_bytes)
    else:
      raise ValueError(f"Unsupported file type: {ext or 'unknown'}")

    return {"statusCode": 200, "body": json.dumps(response_body, ensure_ascii=False)}
  except ConfigurationError as conf_err:
    logger.exception("Configuration error in OCR handler.")
    return {"statusCode": 500, "body": json.dumps({"error": str(conf_err)})}
  except Exception as exc:  # pragma: no cover - safety for runtime issues
    logger.exception("Failed to execute OCR handler.")
    return {"statusCode": 500, "body": json.dumps({"error": str(exc)})}
