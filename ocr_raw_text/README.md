## `ocr_raw_text`

Aliyun Function Compute handler that converts uploaded clinical documents into
plain-text OCR output. Primary OCR uses Kaopu Hunyuan; fallback uses Qwen.
Images are transcribed directly; PDFs are scanned with mixed native text +
OCR; DOCX/XLSX/PPTX are converted to Markdown via `markitdown` and summarised
by a text model to keep medical insights LLM-driven rather than heuristic.

### Expected Input

```json
{
  "filename": "report.pdf",
  "file_base64": "..."  // base64-encoded file contents
}
```

The function also accepts HTTP trigger envelopes that wrap the payload in a
`body` field. PDFs are converted page-by-page into JPEG images before invoking
Qwen.

### Response

```json
{
  "raw_text": "Combined OCR text",
  "pages": [
    {"page": 1, "text": "..."},
    {"page": 2, "text": "..."}
  ],
  "summary": {
    "document_type": "...",
    "key_findings": ["...", "..."]
  }
}
```

`summary_text` is a plain-text summary string derived from `summary` for
downstream consumers. Provider/model fields indicate which OCR path was used.
PDF page caps and early-stop rules are applied to reduce noise.

### Environment Variables

Primary (Kaopu / Hunyuan & Medgemma)
- `GPUSTACK_API_BASE_URL` / `PRIMARY_API_BASE_URL` – Base URL (default `http://157.148.21.100:9000/v1`)
- `GPUSTACK_API_KEY` / `PRIMARY_API_KEY` – API key (required for primary)
- `HUNYUAN_OCR_MODEL` / `HUNYUAN_MODEL` – OCR model name (default `hunyuanocr`)
- `MEDGEMMA_MODEL` / `PRIMARY_MODEL` – Summarisation model (default `medgemma-27b-it`)
- `PRIMARY_MAX_RETRIES` – Retry attempts for primary OCR (default inherits Qwen retry config)

Fallback (Aizex / Qwen)
- `AIZEX_API_BASE_URL` – Base URL for Aizex fallback (default `https://aizex.top/v1`)
- `AIZEX_API_KEY` / `PRIMARY_FALLBACK_API_KEY` / `PPAICODE_API_KEY` – Aizex fallback API key
- `AIZEX_MODEL` / `SECONDARY_MODEL` – Fallback model (default `gemini-2.5-flash`)
- `QWEN_API_KEY` – API key for DashScope/Qwen fallback
- `QWEN_API_BASE_URL` / `QWEN_OPENAI_BASE_URL` – Base URL for Qwen OpenAI-compatible endpoint (default `https://dashscope.aliyuncs.com/compatible-mode/v1`)
- `QWEN_OCR_MODEL` – OCR fallback model (default `qwen-ocr`)
- `QWEN_DOCX_SUMMARY_MODEL` / `QWEN_STRUCTURED_MODEL` – Fallback summarisation model overrides
- `QWEN_MAX_RETRIES` / `QWEN_RETRY_BACKOFF` – Retry settings (defaults: 3 attempts, 1s base backoff)

Security / Limits / Misc
- `GZFC_API_KEY` – Shared secret for incoming requests (`X-API-Key`)
- `GZFC_MAX_PDF_PAGES` – Max PDF pages to process (default 25; type-based limits apply)
- `QWEN_TIMEOUT_SECONDS` – Optional request timeout (default 60s)
- Install `markitdown` in the function runtime to enable Office document conversion.

### Example `.env` JSON (defaults)

```json
{
  "GPUSTACK_API_BASE_URL": "http://157.148.21.100:9000/v1",
  "GPUSTACK_API_KEY": "",
  "PRIMARY_API_BASE_URL": "http://157.148.21.100:9000/v1",
  "PRIMARY_API_KEY": "",
  "HUNYUAN_OCR_MODEL": "hunyuanocr",
  "MEDGEMMA_MODEL": "medgemma-27b-it",
  "PRIMARY_MAX_RETRIES": "3",
  "AIZEX_API_BASE_URL": "https://aizex.top/v1",
  "AIZEX_API_KEY": "",
  "AIZEX_MODEL": "gemini-2.5-flash",
  "QWEN_API_BASE_URL": "https://dashscope.aliyuncs.com/compatible-mode/v1",
  "QWEN_API_KEY": "",
  "QWEN_OCR_MODEL": "qwen-ocr",
  "QWEN_DOCX_SUMMARY_MODEL": "",
  "QWEN_STRUCTURED_MODEL": "",
  "QWEN_MAX_RETRIES": "3",
  "QWEN_RETRY_BACKOFF": "1.0",
  "QWEN_TIMEOUT_SECONDS": "60",
  "GZFC_API_KEY": "",
  "GZFC_MAX_PDF_PAGES": "25"
}
```
