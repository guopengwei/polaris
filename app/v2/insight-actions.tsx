import { useEffect, useRef, useState } from "react";
import { useHydrated } from "~/hooks/use-hydrated";
import type { preview } from "~/lib/v2/current-sources.server";
import { recordDateLabel } from "~/lib/v2/guide-evidence";
import { useCopy } from "./language";
import { useViewPost } from "./session-view";
export type Space = { caseId: string; refresh: () => Promise<void> };
type Source = ReturnType<typeof preview>;
export function useInsightAction({ caseId, refresh }: Space) {
  const ready = useHydrated();
  const post = useViewPost();
  const { t } = useCopy();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const active = useRef(true);
  const lock = useRef(false);
  const keys = useRef(new Map<string, string>());
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  async function submit(
    path: string,
    fields: object = {},
    signal?: AbortSignal,
  ) {
    if (!active.current || lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    const body = JSON.stringify([path, fields]);
    const key = keys.current.get(body) ?? crypto.randomUUID();
    keys.current.set(body, key);
    let status = 0;
    try {
      const response = await post(`/api/cases/${caseId}/${path}`, {
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key, ...fields }),
        signal,
      });
      status = response.status;
      if (!response.ok) throw new Error();
      const result = (await response.json()) as { id: string };
      keys.current.delete(body);
      if (active.current && !signal?.aborted) await refresh();
      if (active.current && !signal?.aborted) return result.id;
    } catch {
      if (active.current) await refresh().catch(() => {});
      if (active.current && !signal?.aborted)
        setError(
          status === 429
            ? t(
                "Request limit reached. Wait a minute.",
                "请求过多，请稍等一分钟。",
                "بلغت حد الطلبات. انتظر دقيقة.",
              )
            : status === 409
              ? t(
                  "Records changed. Review the latest version.",
                  "记录已更改，请核对最新版本。",
                  "تغيّرت السجلات. راجع أحدث نسخة.",
                )
              : status === 422
                ? t(
                    "Check the selected content or choose a shorter excerpt.",
                    "请检查所选内容或选择更短的摘录。",
                    "تحقق من المحتوى أو اختر مقتطفًا أقصر.",
                  )
                : status === 400
                  ? t(
                      "Check your entries and try again.",
                      "请检查输入并重试。",
                      "راجع البيانات وحاول مجددًا.",
                    )
                  : t(
                      "Couldn’t confirm the result. Check saved history before trying again.",
                      "无法确认结果，请先检查保存的记录。",
                      "تعذر تأكيد النتيجة. تحقق من السجل قبل إعادة المحاولة.",
                    ),
        );
    } finally {
      lock.current = false;
      if (active.current) setBusy(false);
    }
  }
  return {
    busy: busy || !ready,
    submit,
    notice: error ? <p role="alert">{error}</p> : null,
  };
}
export type Action = ReturnType<typeof useInsightAction>;
export function FixtureNote() {
  const { t } = useCopy();
  return (
    <p>
      {t(
        "Live search and Gemini are unavailable in this sample workspace.",
        "示例空间不提供实时搜索或 Gemini。",
        "البحث المباشر وGemini غير متاحين في مساحة التجربة.",
      )}
    </p>
  );
}
export function EvidenceLink({
  caseId,
  source,
}: {
  caseId: string;
  source: Pick<
    Source,
    "decision" | "quote" | "date" | "dateKind" | "automatic"
  >;
}) {
  const { t, lang } = useCopy();
  return (
    <div className="evidence">
      <bdi dir="auto">{source.quote}</bdi>
      <a href={`/cases/${caseId}/records#decision-${source.decision}`}>
        {recordDateLabel(source.dateKind, lang)} · {source.date}{" "}
        {source.automatic && t("Auto-selected", "自动选取", "اختيار تلقائي")} ·{" "}
        {t("View source", "查看来源", "عرض المصدر")}
      </a>
    </div>
  );
}
export function SourcePicker({
  caseId,
  sources,
  ids,
  onChange,
}: {
  caseId: string;
  sources: Source[];
  ids: string[];
  onChange: (ids: string[]) => void;
}) {
  const { t } = useCopy();
  return (
    <fieldset>
      <legend>
        {t("Select 1–8 excerpts", "选择 1–8 段摘录", "اختر من 1 إلى 8 مقتطفات")}
      </legend>
      {!sources.length && (
        <a href={`/cases/${caseId}/records`}>
          {t("Review records first", "先核对病历", "راجع السجلات أولاً")}
        </a>
      )}
      {sources.map((s) => (
        <div key={s.decision}>
          <label>
            <input
              type="checkbox"
              checked={ids.includes(s.decision)}
              disabled={
                s.start === null ||
                (!ids.includes(s.decision) && ids.length >= 8)
              }
              onChange={(e) =>
                onChange(
                  e.target.checked
                    ? [...ids, s.decision]
                    : ids.filter((id) => id !== s.decision),
                )
              }
            />
            <bdi>{s.filename ?? s.date}</bdi>
          </label>
          <EvidenceLink caseId={caseId} source={s} />
        </div>
      ))}
    </fieldset>
  );
}
export function Consent({
  checked,
  change,
}: {
  checked: boolean;
  change: (value: boolean) => void;
}) {
  const { t } = useCopy();
  return (
    <label>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => change(e.target.checked)}
      />
      {t(
        "Send the displayed inputs to Google Gemini once. Use sample text without identifiers.",
        "同意将所示内容发送给 Google Gemini 一次。仅使用无身份信息的示例。",
        "أوافق على إرسال المدخلات المعروضة إلى Google Gemini مرة واحدة. استخدم أمثلة بلا معرّفات.",
      )}
    </label>
  );
}
