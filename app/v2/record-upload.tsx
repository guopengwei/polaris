import {
  CheckCircle2,
  CircleAlert,
  CloudUpload,
  FileImage,
  FileText,
  LoaderCircle,
  RotateCw,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useHydrated } from "~/hooks/use-hydrated";
import { useCopy } from "./language";
import { PhotoLimits } from "./record-photo";
import {
  canRetry,
  enqueue,
  maxParallel,
  type Problem,
  sendRecord,
  type Transfer,
} from "./record-transfer";
import { useViewTag } from "./session-view";

type Copy = ReturnType<typeof useCopy>["t"];
function explain(problem: Problem, t: Copy) {
  const messages: Record<Problem, string> = {
    empty: t(
      "Empty file. Choose a saved copy.",
      "文件为空，请选择已保存的副本。",
      "الملف فارغ. اختر نسخة محفوظة.",
    ),
    size: t(
      "Over 5 MB. Choose a smaller copy or split the PDF.",
      "超过 5 MB，请选择较小的副本或拆分 PDF。",
      "أكبر من 5 ميغابايت. اختر نسخة أصغر أو قسّم ملف PDF.",
    ),
    type: t(
      "Unsupported format. Choose PDF, JPG, PNG or TXT.",
      "不支持此格式，请选择 PDF、JPG、PNG 或 TXT。",
      "اختر ملف PDF أو JPG أو PNG أو TXT.",
    ),
    dimensions: t(
      "Image dimensions exceed the limit. Choose a copy up to 16 MP and 8,192 px per side.",
      "图片尺寸超限，请选择不超过 1600 万像素且单边不超过 8192 像素的副本。",
      "أبعاد الصورة كبيرة. اختر نسخة حتى 16 ميغابكسل و8192 بكسل لكل جانب.",
    ),
    image: t(
      "Cannot read this image. Re-export as a still JPG or PNG.",
      "无法读取图片。请重新导出静态 JPG 或 PNG。",
      "تعذرت قراءة الصورة. أعد تصديرها كصورة JPG أو PNG ثابتة.",
    ),
    pdf: t(
      "Cannot read this PDF. Export it again as a PDF.",
      "无法读取此 PDF，请重新导出。",
      "تعذرت قراءة ملف PDF. أعد تصديره.",
    ),
    text: t(
      "Use plain text up to 16 KB.",
      "请使用不超过 16 KB 的纯文本。",
      "استخدم نصًا عاديًا حتى 16 كيلوبايت.",
    ),
    access: t(
      "Access changed. Refresh to check your permissions.",
      "权限已更改，请刷新查看。",
      "تغيّرت صلاحياتك. حدّث الصفحة للتحقق.",
    ),
    conflict: t(
      "Record changed. Refresh before trying again.",
      "记录已更改，请刷新后重试。",
      "تغيّر السجل. حدّث الصفحة قبل المحاولة.",
    ),
    request: t(
      "The server rejected this upload. Retry or refresh the page.",
      "服务器拒绝了这次上传。请重试或刷新页面。",
      "رفض الخادم هذا الرفع. أعد المحاولة أو حدّث الصفحة.",
    ),
    connection: t(
      "No confirmation. Check your connection and retry.",
      "未收到确认，请检查网络后重试。",
      "لم يصل التأكيد. تحقق من اتصالك ثم أعد المحاولة.",
    ),
    busy: t(
      "Server busy. Retry in a moment.",
      "服务器繁忙，请稍后重试。",
      "الخادم مشغول. أعد المحاولة بعد قليل.",
    ),
  };
  return messages[problem];
}
function label(
  row: Transfer,
  status: string | undefined,
  delegated: boolean,
  t: Copy,
) {
  if (row.problem) return explain(row.problem, t);
  if (row.state === "selected")
    return t("Ready to upload", "等待上传", "جاهز للرفع");
  if (row.state === "queued") return t("Queued", "排队中", "في الانتظار");
  if (row.state === "sending")
    return row.progress === 100
      ? t("Saving…", "保存中…", "جارٍ الحفظ…")
      : t("Uploading", "上传中", "جارٍ الرفع") +
          (row.progress === undefined ? "…" : ` ${row.progress}%`);
  if (!status)
    return delegated
      ? t("Sent to patient", "已发送给患者", "أُرسل إلى المريض")
      : t(
          "Uploaded · checking status",
          "已上传 · 查询状态中",
          "تم الرفع · جارٍ التحقق",
        );
  if (status === "pending") return t("Processing", "处理中", "قيد المعالجة");
  if (status === "failed")
    return t(
      "Processing failed · original saved",
      "处理失败 · 已保存原件",
      "فشلت المعالجة · تم حفظ الأصل",
    );
  if (status === "review") return t("Ready", "已就绪", "جاهز");
  if (status === "original")
    return t("Original saved", "原件已保存", "تم حفظ الأصل");
  return t("Saved", "已保存", "تم الحفظ");
}

export function RecordUpload({
  endpoint,
  documents,
  delegated,
  patient,
  refresh,
}: {
  endpoint: string;
  documents: { id: string; status: string }[];
  delegated: boolean;
  patient: string;
  refresh: () => Promise<void>;
}) {
  const { t, live } = useCopy();
  const tag = useViewTag();
  const ready = useHydrated();
  const [rows, setRows] = useState<Transfer[]>([]);
  const active = useRef(new Map<string, XMLHttpRequest>());
  const picker = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const enabled = ready && !!tag;
  const statuses = new Map(documents.map((d) => [d.id, d.status]));
  const waiting = (r: Transfer) =>
    r.id &&
    !delegated &&
    (!statuses.has(r.id) || statuses.get(r.id) === "pending");
  const pending =
    documents.some((d) => d.status === "pending") || rows.some(waiting);
  const selected = rows.filter((r) => r.state === "selected").length;
  const unfinished = rows.some((r) =>
    ["selected", "queued", "sending"].includes(r.state),
  );
  const done = (r: Transfer) =>
    r.state === "received" &&
    !waiting(r) &&
    statuses.get(r.id ?? "") !== "failed";
  const count = rows.filter(done).length;
  const issues = rows.filter(
    (r) => r.problem || statuses.get(r.id ?? "") === "failed",
  );
  const [showIssues, setShowIssues] = useState(false);
  const filtered = showIssues && issues.length > 0;
  useEffect(() => {
    if (!issues.length) setShowIssues(false);
  }, [issues.length]);
  const latest = useRef(refresh);
  useEffect(() => {
    latest.current = refresh;
  }, [refresh]);
  // Poll once per batch, even if the workflow runs longer than 30 seconds.
  useEffect(() => {
    if (!pending) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    let attempts = 0;
    async function poll() {
      if (navigator.onLine && !document.hidden) await latest.current();
      if (!stopped) timer = setTimeout(poll, ++attempts < 15 ? 2000 : 10000);
    }
    timer = setTimeout(poll, 500);
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [pending]);
  useEffect(() => {
    if (!unfinished) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = true;
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unfinished]);
  useEffect(() => {
    const requests = active.current;
    const prevent = (event: DragEvent) => {
      if (event.dataTransfer?.types.includes("Files")) event.preventDefault();
    };
    window.addEventListener("dragover", prevent);
    window.addEventListener("drop", prevent);
    return () => {
      window.removeEventListener("dragover", prevent);
      window.removeEventListener("drop", prevent);
      for (const xhr of requests.values()) xhr.abort();
      requests.clear();
    };
  }, []);
  useEffect(() => {
    if (!tag) return;
    for (const { key, state, file } of rows) {
      if (active.current.size >= maxParallel) break;
      if (state !== "queued" || !file || active.current.has(key)) continue;
      const update = (patch: Partial<Transfer>) =>
        setRows((list) =>
          list.map((r) => (r.key === key ? { ...r, ...patch } : r)),
        );
      const finish = (result: { id: string } | { problem: Problem }) => {
        active.current.delete(key);
        if ("id" in result)
          update({ state: "received", id: result.id, file: undefined });
        else
          update({
            state: "error",
            problem: result.problem,
            file: canRetry(result.problem) ? file : undefined,
          });
      };
      update({ state: "sending" });
      try {
        active.current.set(
          key,
          sendRecord(
            endpoint,
            tag,
            key,
            file,
            (progress) => update({ progress }),
            finish,
          ),
        );
      } catch {
        finish({ problem: "connection" });
      }
    }
  }, [rows, tag, endpoint]);
  function add(files: FileList, start: boolean) {
    if (!enabled) return;
    setShowIssues(false);
    const added = Array.from(files, (f) => enqueue(f, start));
    setRows((list) => [...list, ...added]);
  }
  const choose = t("Choose files", "选择文件", "اختيار ملفات");
  return (
    <div className="uploader">
      {delegated && (
        <p>
          {t("Uploads go to", "上传给", "تُرسل الملفات إلى")}{" "}
          <bdi>{patient}</bdi>.{" "}
          {t(
            "You can open only records assigned to you.",
            "您仅可查看分配给您的病历。",
            "لا يمكنك فتح إلا السجلات المسندة إليك.",
          )}
        </p>
      )}
      <fieldset
        className="drop-area"
        aria-label={choose}
        data-over={over}
        onDragOver={(e) => {
          if (e.dataTransfer.types.includes("Files")) {
            e.preventDefault();
            e.dataTransfer.dropEffect = "copy";
            setOver(true);
          }
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null))
            setOver(false);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          add(e.dataTransfer.files, true);
        }}
      >
        <CloudUpload aria-hidden />
        <h2>
          {over
            ? t("Release to upload", "松开以上传", "أفلت للرفع")
            : t(
                "Drop files here to upload",
                "拖放文件到此处上传",
                "أفلت الملفات هنا للرفع",
              )}
        </h2>
        <span>
          {t(
            "PDF, JPG, PNG up to 5 MB each · TXT up to 16 KB",
            "PDF、JPG、PNG 每个最多 5 MB · TXT 最多 16 KB",
            "PDF وJPG وPNG حتى 5 ميغابايت لكل ملف · TXT حتى 16 كيلوبايت",
          )}
        </span>
        <input
          ref={picker}
          type="file"
          multiple
          hidden
          disabled={!enabled}
          aria-label={
            live ? choose : t("Sample file", "示例文件", "ملف تجريبي")
          }
          accept=".txt,.pdf,.png,.jpg,.jpeg"
          onChange={(e) => {
            if (e.currentTarget.files) add(e.currentTarget.files, false);
            e.currentTarget.value = "";
          }}
        />
        <button
          type="button"
          disabled={!enabled}
          onClick={() => picker.current?.click()}
        >
          {choose}
        </button>
      </fieldset>
      {rows.length > 0 && (
        <div className="transfer-list">
          <div className="transfer-head">
            <strong aria-live="polite">
              {t("Uploads", "上传", "الملفات")} · {count}/{rows.length}
            </strong>
            {issues.length > 0 && (
              <button
                type="button"
                className="quiet issue-filter"
                aria-pressed={filtered}
                onClick={() => setShowIssues(!filtered)}
              >
                {filtered
                  ? t("Show all", "显示全部", "عرض الكل")
                  : t(
                      `Needs attention (${issues.length})`,
                      `需要处理 (${issues.length})`,
                      `تحتاج إلى مراجعة (${issues.length})`,
                    )}
              </button>
            )}
            {count > 0 && (
              <button
                className="quiet"
                type="button"
                onClick={() => setRows((list) => list.filter((r) => !done(r)))}
              >
                {t("Clear completed", "清除已完成", "مسح المكتمل")}
              </button>
            )}
            {selected > 0 && (
              <button
                type="button"
                onClick={() =>
                  setRows((list) =>
                    list.map((r) =>
                      r.state === "selected" ? { ...r, state: "queued" } : r,
                    ),
                  )
                }
              >
                {selected === 1
                  ? t("Upload", "上传", "رفع")
                  : t(
                      `Upload ${selected} files`,
                      `上传 ${selected} 个文件`,
                      `رفع ${selected} ملفات`,
                    )}
              </button>
            )}
          </div>
          <ul>
            {(filtered ? issues : rows).map((r) => {
              const status = r.id ? statuses.get(r.id) : undefined;
              const failure = r.problem || status === "failed";
              const FileIcon = /\.(jpe?g|png)$/i.test(r.name)
                ? FileImage
                : FileText;
              const retry = canRetry(r.problem);
              const remove = t("Remove", "移除", "إزالة");
              const text = label(r, status, delegated, t);
              return (
                <li
                  key={r.key}
                  className={failure ? "issue" : done(r) ? "complete" : ""}
                >
                  <FileIcon aria-hidden />
                  <div>
                    <div className="file-name">
                      <bdi title={r.name}>{r.name}</bdi>
                      <small dir="ltr">
                        {r.size >= 1048576
                          ? `${(r.size / 1048576).toFixed(1)} ${t("MB", "MB", "م.ب")}`
                          : `${Math.ceil(r.size / 1024)} ${t("KB", "KB", "ك.ب")}`}
                      </small>
                    </div>
                    <div
                      className="transfer-label"
                      aria-live={r.state === "sending" ? "off" : "polite"}
                    >
                      {failure ? (
                        <CircleAlert aria-hidden />
                      ) : done(r) ? (
                        <CheckCircle2 aria-hidden />
                      ) : r.state === "sending" || waiting(r) ? (
                        <LoaderCircle aria-hidden />
                      ) : null}
                      {text}
                    </div>
                    {r.state === "sending" && (
                      <progress
                        max={100}
                        value={r.progress}
                        aria-label={r.name}
                      />
                    )}
                  </div>
                  {retry && (
                    <button
                      className="quiet"
                      type="button"
                      onClick={() =>
                        setRows((list) =>
                          list.map((item) =>
                            item.key === r.key
                              ? {
                                  ...item,
                                  state: "queued",
                                  problem: undefined,
                                  progress: undefined,
                                }
                              : item,
                          ),
                        )
                      }
                    >
                      <RotateCw aria-hidden />
                      {t("Retry", "重试", "إعادة المحاولة")}
                    </button>
                  )}
                  {r.id && status && status !== "pending" && (
                    <a href={`#work-${r.id}`}>{t("Open", "打开", "فتح")}</a>
                  )}
                  {(r.state === "selected" ||
                    r.state === "queued" ||
                    r.state === "error") && (
                    <button
                      className="quiet remove"
                      type="button"
                      aria-label={`${remove} ${r.name}`}
                      title={remove}
                      onClick={() =>
                        setRows((list) =>
                          list.filter((item) => item.key !== r.key),
                        )
                      }
                    >
                      <X aria-hidden />
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
      <details className="formats">
        <summary>
          {t(
            "Which files can Polaris read?",
            "哪些文件可以自动读取？",
            "ما الملفات التي يمكن قراءتها؟",
          )}
        </summary>
        <p>
          {live
            ? t(
                "Dates and excerpts are selected automatically from readable reports. Use Read photos to send selected images to Gemini. Scanned PDFs are stored for download only.",
                "系统自动从可读报告中选取日期和摘录。用「识别照片」将所选图像发送给 Gemini。扫描 PDF 仅供下载。",
                "تُختار التواريخ والمقتطفات تلقائيًا من التقارير المقروءة. استخدم قراءة الصور لإرسال الصور المختارة إلى Gemini. ملفات PDF الممسوحة للتنزيل فقط.",
              )
            : t(
                "Check excerpts from TXT and simple text PDFs up to 4 MB against the original. Other PDFs are stored for download only.",
                "请对照原件核对 TXT 和 4 MB 以内简单文本 PDF 的摘录。其他 PDF 仅供下载。",
                "تحقق من مقتطفات TXT وملفات PDF النصية البسيطة حتى 4 ميغابايت بمقارنتها بالأصل. ملفات PDF الأخرى للتنزيل فقط.",
              )}
        </p>
        <PhotoLimits />
      </details>
    </div>
  );
}
