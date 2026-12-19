import { Files, ScanText } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useCopy } from "./language";
import { useViewPost } from "./session-view";

export function LibraryTools({
  endpoint,
  missing,
  photos,
  refresh,
  onActive,
}: {
  endpoint: string;
  missing: boolean;
  photos: { id: string; label: string }[];
  refresh: () => Promise<void>;
  onActive: (id: string) => void;
}) {
  const { t, live } = useCopy();
  const post = useViewPost();
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const dialog = useRef<HTMLDialogElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const operation = useRef<AbortController | null>(null);
  useEffect(() => () => operation.current?.abort(), []);
  async function run(steps: string[], files?: File[]) {
    if (busy || !steps.length) return;
    const controller = new AbortController();
    operation.current = controller;
    const { signal } = controller;
    setBusy(true);
    let successes = 0;
    try {
      for (const [i, id] of steps.entries()) {
        if (signal.aborted) break;
        const file = files?.[i];
        onActive(file ? "" : id);
        setNotice(
          (file
            ? t("Matching files", "匹配文件", "مطابقة الملفات")
            : t("Reading photos", "识别照片", "قراءة الصور")) +
            ` · ${i + 1}/${steps.length}`,
        );
        try {
          if (file && (!file.size || file.size > 5242880)) continue;
          const body = file
            ? {
                name: file.name,
                size: file.size,
                digest: Array.from(
                  new Uint8Array(
                    await crypto.subtle.digest(
                      "SHA-256",
                      await file.arrayBuffer(),
                    ),
                  ),
                  (b) => b.toString(16).padStart(2, "0"),
                ).join(""),
              }
            : { consent: true };
          const response = await post(
            file ? `${endpoint}/restore-name` : `${endpoint}/${id}/ocr`,
            {
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(body),
              signal,
            },
          );
          if (response.status === 429) break;
          if (response.ok) {
            successes++;
            if (!file && !signal.aborted) await refresh();
          }
        } catch {
          if (signal.aborted) break;
        }
      }
      if (!signal.aborted) {
        await refresh();
        setNotice(
          (files
            ? t("Filenames matched", "已匹配文件名", "أسماء الملفات المطابقة")
            : t("Photos read", "已识别照片", "صور تمت قراءتها")) +
            ` · ${successes}/${steps.length} ` +
            (successes === steps.length
              ? ""
              : files
                ? t(
                    "Only exact matches can be restored.",
                    "只能恢复完全匹配的文件。",
                    "يمكن استعادة الملفات المطابقة فقط.",
                  )
                : t(
                    "Some photos couldn't be read. Check the originals or retry later.",
                    "部分照片未能识别，请查看原件或稍后重试。",
                    "تعذرت قراءة بعض الصور. راجع الأصل أو أعد المحاولة لاحقًا.",
                  )),
        );
      }
    } finally {
      setBusy(false);
      onActive("");
      operation.current = null;
    }
  }
  return (
    <>
      {missing && (
        <>
          <input
            ref={picker}
            type="file"
            multiple
            hidden
            accept=".jpg,.jpeg,.png,.txt,.pdf"
            aria-label={t("Match originals", "匹配原件", "مطابقة الأصول")}
            onChange={(e) => {
              const files = Array.from(e.currentTarget.files ?? []);
              e.currentTarget.value = "";
              void run(
                files.map((f) => f.name),
                files,
              );
            }}
          />
          <button
            type="button"
            className="light-action"
            disabled={busy}
            onClick={() => picker.current?.click()}
          >
            <Files aria-hidden />
            {t("Restore filenames", "恢复文件名", "استعادة الأسماء")}
          </button>
        </>
      )}
      {live && photos.length > 0 && (
        <button
          type="button"
          className="light-action"
          disabled={busy}
          onClick={() => {
            setSelected(photos.map((p) => p.id));
            dialog.current?.showModal();
          }}
        >
          <ScanText aria-hidden />
          {t("Read photos", "识别照片", "قراءة الصور")} ({photos.length})
        </button>
      )}
      <dialog ref={dialog} className="read-dialog" aria-labelledby="read-title">
        <h2 id="read-title">
          {t(
            "Read photos with Gemini",
            "使用 Gemini 识别照片",
            "قراءة الصور باستخدام Gemini",
          )}
        </h2>
        <p>
          {t(
            "Selected images, including any personal details, will be sent to Google Gemini for text extraction. Check the results against each original before using them.",
            "选中的图片（包括其中的个人信息）将发送至 Google Gemini 提取文字。使用前请逐一核对原件。",
            "سيتم إرسال الصور المحددة، بما فيها البيانات الشخصية، إلى Google Gemini لاستخراج النص. قارن النتائج بالأصل قبل استخدامها.",
          )}
        </p>
        <label>
          <input
            type="checkbox"
            checked={selected.length === photos.length}
            onChange={(e) =>
              setSelected(e.target.checked ? photos.map((p) => p.id) : [])
            }
          />
          {t("Select all", "全选", "تحديد الكل")}
        </label>
        <div className="read-choices">
          {photos.map(({ id, label }) => (
            <label key={id}>
              <input
                type="checkbox"
                checked={selected.includes(id)}
                onChange={(e) =>
                  setSelected(
                    e.target.checked
                      ? [...selected, id]
                      : selected.filter((item) => item !== id),
                  )
                }
              />
              <bdi>{label}</bdi>
            </label>
          ))}
        </div>
        <div className="library-controls">
          <button
            className="quiet"
            type="button"
            onClick={() => dialog.current?.close()}
          >
            {t("Cancel", "取消", "إلغاء")}
          </button>
          <button
            type="button"
            disabled={!selected.length || busy}
            onClick={() => {
              dialog.current?.close();
              void run(selected);
            }}
          >
            {t("Send to Gemini", "发送至 Gemini", "إرسال إلى Gemini")} (
            {selected.length})
          </button>
        </div>
      </dialog>
      {missing && (
        <small className="match-hint">
          {t(
            "Choose the original files to match names locally by checksum. Only names, sizes and checksums are sent.",
            "选择原件以匹配文件名。仅发送文件名、大小及校验码。",
            "اختر الأصول لمطابقة أسمائها. تُرسل الأسماء والأحجام وبصمات الملفات فقط.",
          )}
        </small>
      )}
      {notice && (
        <span className="match-hint" role="status">
          {notice}
        </span>
      )}
    </>
  );
}

import type { readFindings } from "~/lib/v2/record-extract.server";
import {
  Consent,
  EvidenceLink,
  FixtureNote,
  type Space,
  useInsightAction,
} from "./insight-actions";
export type Findings = Awaited<ReturnType<typeof readFindings>>;
export function ExtractionTools(
  props: Space & { data: Findings; single?: boolean },
) {
  const { data, single, caseId } = props;
  const { t, lang, live } = useCopy();
  const [ids, setIds] = useState<string[]>([]);
  const [consent, setConsent] = useState(false);
  const [progress, setProgress] = useState("");
  const [running, setRunning] = useState(false);
  const operation = useRef<AbortController | null>(null);
  useEffect(() => () => operation.current?.abort(), []);
  const action = useInsightAction(props);
  const selected = data.sources.filter(
    (s) => single || ids.includes(s.decision),
  );
  const label = t(
    "Extract labs & events",
    "提取化验和事件",
    "استخراج التحاليل والأحداث",
  );
  if (!data.sources.length) return null;
  async function run() {
    if (!consent || running) return;
    setConsent(false);
    setRunning(true);
    const controller = new AbortController();
    operation.current = controller;
    let count = 0;
    try {
      for (const s of selected) {
        if (controller.signal.aborted) break;
        setProgress(
          `${s.filename ?? s.date} · ${count + 1}/${selected.length}`,
        );
        const version = await action.submit(
          `records/${s.document}/extract`,
          {
            snapshot: data.snapshot,
            decision: s.decision,
            revision: s.revision,
            prior: s.version,
            language: lang,
            consent: true,
          },
          controller.signal,
        );
        if (!version) break;
        count++;
      }
    } finally {
      setProgress(
        t("Saved", "已保存", "تم الحفظ") +
          " · " +
          count +
          "/" +
          selected.length,
      );
      setRunning(false);
    }
  }
  return (
    <details className="clinical">
      <summary>
        {label}
        {!single && ` · ${data.sources.length}`}
      </summary>
      {data.sources.map((s) => (
        <div key={s.decision}>
          {!single && (
            <label>
              <input
                type="checkbox"
                disabled={running || s.start === null}
                checked={ids.includes(s.decision)}
                onChange={(e) => {
                  setConsent(false);
                  setIds(
                    e.target.checked
                      ? [...ids, s.decision]
                      : ids.filter((id) => id !== s.decision),
                  );
                }}
              />
              <bdi>{s.filename ?? s.date}</bdi>
            </label>
          )}
          {(single || ids.includes(s.decision)) && (
            <>
              <EvidenceLink source={s} caseId={caseId} />
              <small>
                {t("Labs", "化验", "التحاليل")} · {s.labs.length} /{" "}
                {t("Events", "事件", "الأحداث")} · {s.events.length}
              </small>
              {s.empty && (
                <p>
                  {t(
                    "Gemini found no results.",
                    "Gemini 未找到结果。",
                    "لم يجد Gemini نتائج.",
                  )}
                </p>
              )}
              {s.labs.map((r) => (
                <p key={r.id}>
                  {r.origin === "automatic"
                    ? t("Automatic", "自动", "تلقائي")
                    : t(
                        "Gemini · check source",
                        "Gemini · 请核对",
                        "Gemini · راجع المصدر",
                      )}{" "}
                  · <bdi>{r.quote}</bdi>
                </p>
              ))}
              {s.events.map((r) => (
                <p key={r.id}>
                  {t(
                    "Gemini · check source",
                    "Gemini · 请核对",
                    "Gemini · راجع المصدر",
                  )}{" "}
                  · <bdi>{r.quote}</bdi>
                </p>
              ))}
            </>
          )}
        </div>
      ))}
      {live ? (
        <>
          <p>
            {t(
              "Each checked excerpt goes separately. Check AI results against the original. A rerun replaces previous AI findings.",
              "逐份发送所选摘录。请核对原文，重试将替换之前的 AI 结果。",
              "يُرسل كل مقتطف منفردًا. راجع النتائج مع الأصل. تحل النتائج الجديدة محل السابقة.",
            )}
          </p>
          <Consent checked={consent} change={setConsent} />
          <button
            type="button"
            disabled={
              running ||
              !consent ||
              !selected.length ||
              selected.some((s) => s.start === null)
            }
            onClick={run}
          >
            {label}
          </button>
          {running && (
            <button
              type="button"
              className="quiet"
              onClick={() => operation.current?.abort()}
            >
              {t("Cancel", "取消", "إلغاء")}
            </button>
          )}
          <small role="status">{progress}</small>
          {action.notice}
        </>
      ) : (
        <FixtureNote />
      )}
    </details>
  );
}
