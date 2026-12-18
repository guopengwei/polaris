import { type ReactNode, useId, useMemo, useRef, useState } from "react";
import { useHydrated } from "~/hooks/use-hydrated";
import { excerptMatches } from "~/lib/v2/excerpts";
import type { readRecords } from "~/lib/v2/records.server";
import { useCopy } from "./language";
import type { Save } from "./plan";

type Source = Awaited<ReturnType<typeof readRecords>>["documents"][number];

export function ExcerptLocation({
  start,
  quote,
}: {
  start: number;
  quote: string;
}) {
  const { t } = useCopy();
  return (
    <small>
      {t(
        "Characters in extracted text",
        "提取文本中的字符位置",
        "موضع الأحرف في النص المستخرج",
      )}{" "}
      <bdi>
        {start + 1}–{start + Array.from(quote).length}
      </bdi>
    </small>
  );
}

export function ReviewExcerpt({
  busy,
  source,
  save,
  children,
}: {
  busy: boolean;
  source: Source;
  save: Save;
  children: ReactNode;
}) {
  const { t } = useCopy();
  // A controlled field edited before hydration can lose the edit on
  // the next render. Leave the original readable while loading.
  const ready = useHydrated();
  const control = useId();
  const original = source.extracted ?? "";
  const chars = useMemo(() => Array.from(original), [original]);
  const [value, setValue] = useState(source.quote ?? "");
  const quote = value.trim();
  const matches = useMemo(
    () => excerptMatches(original, quote),
    [original, quote],
  );
  // An old automatic first-match offset does not constitute a decision.
  const [index, setIndex] = useState(() =>
    source.locator === "selected"
      ? matches.findIndex((m) => m.start === source.quoteStart) + 1
      : 0,
  );
  const span = matches.length === 1 ? matches[0] : matches[index - 1];
  const exact = span ? chars.slice(span.start, span.end).join("") : "";
  const valid = !!span && exact.length <= 2000;
  const mark = useRef<HTMLElement>(null);
  const block = useRef<HTMLQuoteElement>(null);
  const label = t("Match in record", "在病历中的匹配项", "التطابق في السجل");
  return (
    <form
      className="review-excerpt"
      onSubmit={(e) => {
        e.preventDefault();
        if (!ready || busy || !span || !valid) return;
        const body = new FormData(e.currentTarget);
        const token = source.dates.find(
          (item) =>
            String(item.start) === body.get("dateStart") &&
            item.iso === body.get("date"),
        );
        void save(
          {
            kind: "review",
            document: source.id,
            revision: source.revision,
            date: token?.original ?? String(body.get("date")),
            ...(token && { dateStart: token.start }),
            quote: exact,
            quoteStart: span.start,
          },
          t("Review saved", "审核已保存", "تم حفظ المراجعة"),
        );
      }}
    >
      {!!source.index?.findings.length && (
        <div className="findings">
          <strong>
            {t("Reported findings", "报告摘录", "مقتطفات من التقرير")}
          </strong>
          <ul>
            {source.index.findings.map((finding) => (
              <li key={finding}>
                <bdi>{finding}</bdi>
                <button
                  type="button"
                  className="quiet"
                  disabled={busy || !ready || value === finding}
                  onClick={() => {
                    setValue(finding);
                    setIndex(0);
                    requestAnimationFrame(() =>
                      mark.current?.scrollIntoView({ block: "center" }),
                    );
                  }}
                >
                  {t("Use excerpt", "使用摘录", "استخدام المقتطف")}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      <blockquote
        className="source-text"
        dir="auto"
        ref={block}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: Keyboard users need to scroll long source documents.
        tabIndex={0}
      >
        {span ? (
          <>
            {chars.slice(0, span.start).join("")}
            <mark ref={mark}>{exact}</mark>
            {chars.slice(span.end).join("")}
          </>
        ) : (
          original
        )}
      </blockquote>
      {children}
      <label>
        {t("Exact excerpt", "原文摘录", "اقتباس حرفي")}
        <textarea
          required
          dir="auto"
          disabled={!ready}
          name="quote"
          maxLength={2000}
          value={value}
          onChange={(e) => {
            setIndex(0);
            setValue(e.target.value);
          }}
        />
      </label>
      {quote && !matches.length && (
        <p role="status">
          {t(
            "No exact match. Copy the text from the record above.",
            "没有完全匹配的内容。请复制上方病历中的文字。",
            "لا يوجد تطابق تام. انسخ النص من السجل أعلاه.",
          )}
        </p>
      )}
      {matches.length > 1 && (
        <fieldset disabled={!ready}>
          <legend>
            {t(
              "This text appears more than once",
              "此文字出现了多次",
              "يتكرر هذا النص في السجل",
            )}
          </legend>
          <label htmlFor={control}>
            {label} · {matches.length} {t("matches", "处", "تطابقات")}
            {matches.length <= 50 ? (
              <select
                id={control}
                value={index}
                onChange={(e) => setIndex(Number(e.target.value))}
              >
                <option value={0}>
                  {t(
                    "Choose the intended passage",
                    "选择对应的段落",
                    "اختر المقطع المقصود",
                  )}
                </option>
                {matches.map(({ start, end }, i) => (
                  <option key={start} value={i + 1}>
                    {i + 1} ·{" "}
                    {chars.slice(Math.max(0, start - 26), start).join("")}…
                    {chars.slice(end, end + 26).join("")}
                  </option>
                ))}
              </select>
            ) : (
              <input
                id={control}
                type="number"
                min={1}
                max={matches.length}
                value={index || ""}
                onChange={(e) => setIndex(Number(e.target.value))}
              />
            )}
          </label>
        </fieldset>
      )}
      {span && (
        <div aria-live="polite">
          <ExcerptLocation start={span.start} quote={exact} />
          {matches.length > 1 && (
            <p dir="auto">
              {span.start > 50 ? "…" : ""}
              {chars.slice(Math.max(0, span.start - 50), span.start).join("")}
              <mark>{exact}</mark>
              {chars.slice(span.end, span.end + 50).join("")}
              {span.end + 50 < chars.length ? "…" : ""}
            </p>
          )}
          {!valid && (
            <p>
              {t(
                "Shorten the excerpt to 2,000 characters including line breaks.",
                "请将摘录缩短至 2,000 个字符以内，包括换行。",
                "اختصر المقطع إلى 2000 حرف بما فيها فواصل الأسطر.",
              )}
            </p>
          )}
          <button
            disabled={!ready}
            type="button"
            className="quiet"
            onClick={() => {
              block.current?.focus({ preventScroll: true });
              mark.current?.scrollIntoView({ block: "center" });
            }}
          >
            {t("Show in record", "在病历中查看", "عرض في السجل")}
          </button>
        </div>
      )}
      <button type="submit" disabled={!ready || busy || !valid}>
        {source.automatic
          ? t("Save correction", "保存更正", "حفظ التصحيح")
          : t("Confirm excerpt", "确认摘录", "تأكيد الاقتباس")}
      </button>
    </form>
  );
}
