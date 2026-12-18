import { useEffect, useId, useRef, useState } from "react";
import { useCopy } from "./language";
import { useViewPost } from "./session-view";

export function PhotoLimits() {
  const { t } = useCopy();
  return (
    <small>
      {t(
        "Still PNG or JPEG photos up to 16 megapixels and 8,192 pixels per side. Photos can be viewed but won’t be read automatically or used in guides.",
        "静态 PNG 或 JPEG 照片最多 1600 万像素，单边不超过 8192 像素。照片可供查看，不会自动识别或用于指南。",
        "صور PNG أو JPEG ثابتة حتى 16 ميغابكسل وبحد أقصى 8192 بكسل لكل جانب. يمكنك عرض الصور ولن تُقرأ تلقائيًا أو تُستخدم في الأدلة.",
      )}
    </small>
  );
}

export function RecordPhoto({ path, mime }: { path: string; mime: string }) {
  const { t } = useCopy();
  const scrollLabel = t("Scroll photo", "滚动查看照片", "تمرير الصورة");
  const photoLabel = t(
    "Uploaded record photo",
    "上传的病历照片",
    "صورة السجل المرفوعة",
  );
  const post = useViewPost();
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  const pending = useRef<AbortController | null>(null);
  const [src, setSrc] = useState("");
  const [failed, setFailed] = useState(false);
  const [zoom, setZoom] = useState(1);
  useEffect(() => () => pending.current?.abort(), []);

  async function open() {
    if (pending.current) return;
    const controller = new AbortController();
    const { signal } = controller;
    pending.current = controller;
    setFailed(false);
    setZoom(1);
    dialog.current?.showModal();
    try {
      const response = await post(path, {
        signal,
        cache: "no-store",
        redirect: "error",
      });
      if (!response.ok || response.headers.get("Content-Type") !== mime)
        throw new Error();
      const blob = await response.blob();
      if (signal.aborted) return;
      const url = URL.createObjectURL(blob);
      signal.addEventListener("abort", () => URL.revokeObjectURL(url), {
        once: true,
      });
      setSrc(url);
    } catch {
      if (!signal.aborted) setFailed(true);
    }
  }

  return (
    <>
      <button type="button" className="quiet" onClick={open}>
        {t("View photo", "查看照片", "عرض الصورة")}
      </button>
      <dialog
        ref={dialog}
        className="record-photo"
        aria-labelledby={title}
        onClose={() => {
          pending.current?.abort();
          pending.current = null;
          setSrc("");
        }}
      >
        <div className="photo-tools">
          <strong id={title}>
            {t("Original photo", "照片原件", "الصورة الأصلية")}
          </strong>
          <button type="button" onClick={() => dialog.current?.close()}>
            {t("Close", "关闭", "إغلاق")}
          </button>
        </div>
        {failed ? (
          <p role="alert">
            {t(
              "Can’t display this photo. Close the viewer to retry or download the original.",
              "无法显示此照片。请关闭后重试或下载原件。",
              "تعذّر عرض الصورة. أغلق العارض للمحاولة مجددًا أو تنزيل الأصل.",
            )}
          </p>
        ) : src ? (
          <>
            <label>
              {t("Zoom", "缩放", "التكبير")}
              <select
                value={zoom}
                onChange={(e) => setZoom(Number(e.currentTarget.value))}
              >
                <option value="1">
                  {t("Fit width", "适应宽度", "ملاءمة العرض")}
                </option>
                <option value="2">200%</option>
                <option value="4">400%</option>
              </select>
            </label>
            <section
              aria-label={scrollLabel}
              // biome-ignore lint/a11y/noNoninteractiveTabindex: Zoomed photos require keyboard scrolling on both axes.
              tabIndex={0}
              className="photo-scroll"
            >
              <img
                src={src}
                alt={photoLabel}
                style={{ width: `${zoom * 100}%` }}
                onError={() => {
                  pending.current?.abort();
                  setFailed(true);
                  setSrc("");
                }}
              />
            </section>
          </>
        ) : (
          <p role="status">
            {t("Opening photo…", "正在打开照片…", "جارٍ فتح الصورة…")}
          </p>
        )}
      </dialog>
    </>
  );
}
