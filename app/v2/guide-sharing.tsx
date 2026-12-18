import { useCallback, useState } from "react";
import { useHydrated } from "~/hooks/use-hydrated";
import { recordDateLabel } from "~/lib/v2/guide-evidence";
import type { guideReaders, sharedGuides } from "~/lib/v2/guide-sharing.server";
import { useCopy } from "./language";
import type { Save } from "./plan";

type Reader = Awaited<ReturnType<typeof guideReaders>>[number];
type Edition = {
  id: string;
  artifact: string;
  published: number;
  citations: {
    target: string;
    quote: string;
    date: string;
    helper: boolean;
    automatic?: boolean;
    dateKind?: string;
  }[];
};

function ReaderChoice({
  reader,
  save,
  busy,
}: {
  reader: Reader;
  save: Save;
  busy: boolean;
}) {
  const { t } = useCopy();
  const [checked, setChecked] = useState(false);
  const ready = useHydrated();
  const {
    name,
    active,
    artifact,
    recipient,
    credential,
    previous,
    assignments,
  } = reader;
  return active ? (
    <article>
      <strong>
        {t("Copy shared with", "副本已分享给", "تمت مشاركة نسخة مع")}{" "}
        <bdi>{name}</bdi>
      </strong>
      <details>
        <summary>
          {t(
            "Stop sharing this copy",
            "停止分享此副本",
            "إيقاف مشاركة هذه النسخة",
          )}
        </summary>
        <p>
          {t(
            "This leaves the original source reviews and other copies unchanged.",
            "原始病历的审核权限和其他副本不受影响。",
            "ستبقى مراجعات المصادر الأصلية والنسخ الأخرى كما هي.",
          )}
        </p>
        <button
          type="button"
          disabled={!ready || busy}
          onClick={() =>
            save(
              { kind: "stopGuide", share: active, confirmed: true },
              t(
                "Copy sharing stopped",
                "已停止分享副本",
                "توقفت مشاركة النسخة",
              ),
            )
          }
        >
          {t("Confirm stop for", "确认停止分享给", "تأكيد إيقاف المشاركة مع")}{" "}
          <bdi>{name}</bdi>
        </button>
      </details>
    </article>
  ) : (
    <details
      onToggle={(e) => {
        if (!e.currentTarget.open) setChecked(false);
      }}
    >
      <summary>
        {t("Review a copy for", "核对副本，接收人", "مراجعة نسخة من أجل")}{" "}
        <bdi>{name}</bdi>
      </summary>
      <p>
        {t(
          "This physician can already open each source. The copy includes the guide date, every excerpt above, record dates and how excerpts were selected. It excludes private notes, PDF, translations and later guides.",
          "这位医生已可查看所有来源。副本含指南日期、上方全部摘录、病历日期及摘录选取方式，不含私人笔记、PDF、译文和后续指南。",
          "يستطيع هذا الطبيب فتح كل مصدر. تتضمن النسخة تاريخ الدليل وجميع المقتطفات أعلاه وتواريخ السجلات وكيفية اختيار المقتطفات. لا تشمل الملاحظات الخاصة أو ملف PDF أو الترجمات أو الأدلة اللاحقة.",
        )}
      </p>
      <label>
        <input
          type="checkbox"
          checked={checked}
          disabled={!ready || busy}
          onChange={(e) => setChecked(e.target.checked)}
        />
        {t(
          "I checked all excerpts in this copy for",
          "我已核对此副本中的所有摘录，发送给",
          "راجعت كل مقتطفات هذه النسخة لمشاركتها مع",
        )}{" "}
        <bdi>{name}</bdi>
      </label>
      <button
        type="button"
        disabled={!ready || busy || !checked}
        onClick={() => {
          setChecked(false);
          void save(
            {
              kind: "shareGuide",
              artifact,
              grant: recipient,
              credential,
              assignments,
              previous,
              reviewed: true,
            },
            t("Guide copy shared", "已分享指南副本", "تمت مشاركة نسخة الدليل"),
          );
        }}
      >
        {t("Share this version with", "分享此版本给", "مشاركة هذا الإصدار مع")}{" "}
        <bdi>{name}</bdi>
      </button>
    </details>
  );
}
export function ShareGuide({
  readers,
  caseId,
  save,
  busy,
}: {
  readers: Reader[];
  caseId: string;
  save: Save;
  busy: boolean;
}) {
  const { t } = useCopy();
  if (!readers.length)
    return (
      <p>
        {t(
          "Only you. To offer a copy to a physician, first share every cited source with them in Records.",
          "仅自己可见。如需分享副本，请先在病历中将所有引用来源分享给同一位医生。",
          "لك وحدك. لإتاحة نسخة لطبيب، شارك معه أولًا كل مصدر مذكور من السجلات.",
        )}{" "}
        <a href={`/cases/${caseId}/records`}>
          {t("Review source access", "核对来源权限", "مراجعة الوصول للمصادر")}
        </a>
      </p>
    );
  return (
    <>
      {readers.map((reader) => (
        <ReaderChoice
          key={JSON.stringify(reader)}
          reader={reader}
          save={save}
          busy={busy}
        />
      ))}
    </>
  );
}

function EditionView({
  edition,
  caseId,
  other,
}: {
  edition: Edition;
  caseId: string;
  other?: Edition;
}) {
  const { t, lang } = useCopy();
  const peers = new Set(other?.citations.map((c) => c.target));
  const date = new Date(edition.published * 1000).toISOString();
  return (
    <div>
      <a href={`/cases/${caseId}/insights/${edition.artifact}`}>
        <time dateTime={date} dir="ltr">
          {date.slice(0, 10)} {date.slice(11, 19)} UTC
        </time>
      </a>
      {edition.citations.map((c) => (
        <article key={c.target}>
          {other && (
            <strong>
              {peers.has(c.target)
                ? t("In both versions", "两个版本均有", "في كلا الإصدارين")
                : t("Only in this version", "仅此版本有", "في هذا الإصدار فقط")}
            </strong>
          )}
          <p>
            {c.automatic
              ? t("Auto-selected", "自动选取", "اختيار تلقائي")
              : c.helper
                ? t("Helper confirmed", "协助者已确认", "أكد المساعد")
                : t("Patient confirmed", "患者已确认", "أكد المريض")}{" "}
            · {c.dateKind && recordDateLabel(c.dateKind, lang)}{" "}
            <bdi>{c.date}</bdi>
          </p>
          <blockquote dir="auto">{c.quote}</blockquote>
          <a href={`/cases/${caseId}/records#${c.target}`}>
            {t("Open source review", "打开来源审核", "فتح مراجعة المصدر")}
          </a>
        </article>
      ))}
    </div>
  );
}

export function GuideComparison({
  editions,
  caseId,
}: {
  editions: Edition[];
  caseId: string;
}) {
  const { t } = useCopy();
  const [expanded, setExpanded] = useState(false);
  // The native summary may have opened before React attached its listener.
  const attach = useCallback((panel: HTMLDetailsElement | null) => {
    setExpanded(!!panel?.open);
  }, []);
  if (editions.length < 2) return null;
  return (
    <section>
      <details ref={attach} onToggle={(e) => setExpanded(e.currentTarget.open)}>
        <summary>
          {t("Compare guide versions", "对比指南版本", "مقارنة إصدارات الدليل")}
        </summary>
        <p>
          {t(
            "Only accessible versions appear here. Matching excerpts refer to the same source review. Differences do not establish a clinical change.",
            "仅显示有权查看的版本。相同摘录指向同一来源审核。差异不能说明病情发生变化。",
            "تظهر الإصدارات المتاحة لك فقط. تشير المقتطفات المتطابقة إلى مراجعة المصدر نفسها. لا تثبت الفروق تغيرًا في الحالة الصحية.",
          )}
        </p>
        {expanded && <VersionPair editions={editions} caseId={caseId} />}
      </details>
    </section>
  );
}

// Pin choices while the panel is open. A refresh must never silently
// substitute another version when one of the selected copies disappears.
function VersionPair({
  editions,
  caseId,
}: {
  editions: Edition[];
  caseId: string;
}) {
  const { t } = useCopy();
  const [pair, setPair] = useState(() =>
    editions
      .slice(0, 2)
      .reverse()
      .map((e) => e.id),
  );
  const first = editions.find((e) => e.id === pair[0]);
  const second = editions.find((e) => e.id === pair[1]);
  const visible = first && second;
  const labels = [
    t("First version", "第一个版本", "الإصدار الأول"),
    t("Second version", "第二个版本", "الإصدار الثاني"),
  ];
  return (
    <div className="columns">
      {labels.map((label, index) => (
        <div key={label}>
          <label>
            {label}
            <select
              value={
                editions.some((e) => e.id === pair[index]) ? pair[index] : ""
              }
              onChange={(e) => {
                const next = [...pair];
                next[index] = e.target.value;
                setPair(next);
              }}
            >
              <option value="" disabled>
                {t("Choose a version", "请选择版本", "اختر إصدارًا")}
              </option>
              {editions.map((edition, i) => (
                <option
                  key={edition.id}
                  value={edition.id}
                  disabled={pair[1 - index] === edition.id}
                  dir="ltr"
                >
                  {editions.length - i} ·{" "}
                  {new Date(edition.published * 1000)
                    .toISOString()
                    .slice(0, 10)}
                </option>
              ))}
            </select>
          </label>
          {visible && (
            <EditionView
              caseId={caseId}
              edition={index === 0 ? first : second}
              other={index === 0 ? second : first}
            />
          )}
        </div>
      ))}
    </div>
  );
}

export function SharedGuides({
  copies,
  caseId,
  exact,
}: {
  copies: Awaited<ReturnType<typeof sharedGuides>>;
  caseId: string;
  exact: boolean;
}) {
  const { t } = useCopy();
  const editions = copies.map((copy) => ({
    ...copy,
    citations: copy.citations.map((c) => ({
      ...c,
      target: "work-" + c.assignment,
    })),
  }));
  return (
    <>
      <section>
        <h2>
          {t("Shared Care Guides", "共享的照护指南", "أدلة الرعاية المشارَكة")}
        </h2>
        <p>
          {editions.length
            ? t(
                "Patient-selected copies only. These excerpts may be incomplete. Inspect each original in Records before attesting.",
                "仅限患者选择分享的副本。摘录可能不完整，请在确认前查看病历原件。",
                "نسخ اختار المريض مشاركتها فقط. قد تكون المقتطفات ناقصة. افحص كل أصل في السجلات قبل التصديق.",
              )
            : t(
                "No guides shared with you.",
                "暂无分享给您的指南。",
                "لم تتم مشاركة أدلة معك.",
              )}
        </p>
        {exact && (
          <a href={`/cases/${caseId}/insights`}>
            {t("All shared guides", "所有共享指南", "كل الأدلة المشارَكة")}
          </a>
        )}
      </section>
      <GuideComparison caseId={caseId} editions={editions} />
      {editions.map((edition) => (
        <section key={edition.id}>
          <EditionView caseId={caseId} edition={edition} />
        </section>
      ))}
    </>
  );
}
