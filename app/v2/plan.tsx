import { useState } from "react";
import {
  detectAcuteRisk,
  getAcuteRiskResponse,
} from "~/lib/clinical/acute-risk";
import type { readCase } from "~/lib/v2/care.server";
import type { Command, PlanEntry } from "~/lib/v2/commands";
import { similarDoses } from "~/lib/v2/doses";
import type { readThread } from "~/lib/v2/thread.server";
import {
  contactNumber,
  currentEntries,
  phases,
  type visitBrief,
} from "~/lib/v2/visit";
import { PreferenceHistory } from "./care-preferences";
import { CaregiverPulse } from "./caregiver-pulse";
import { DoseDetails } from "./dose-details";
import { Drafts } from "./drafts";
import { MemoryReaders } from "./keepsakes";
import { useCopy } from "./language";
import { ReplyStamp } from "./nurse-reply";
import { OccurrenceTime, useOccurrence } from "./occurrence-time";
import {
  TreatmentDetails,
  TreatmentHistory,
  treatmentRows,
  usePhaseNames,
} from "./treatment-history";
import { VisitCalendar } from "./visit-calendar";
import { VisitFollowUp } from "./visit-follow-up";
import { VisitQuestion } from "./visit-question";
import { VisitReminder } from "./visit-reminder";
export type CaseData = Awaited<ReturnType<typeof readCase>>;
export type Save = (input: Command, message: string) => Promise<boolean>;
export function latest(data: CaseData) {
  return currentEntries(data.plan);
}
function focusEntry(element: HTMLTextAreaElement | null) {
  element?.focus();
}
export function Plan({
  data,
  busy,
  save,
}: {
  data: CaseData & {
    id: string;
    asOf: number;
    thread: Awaited<ReturnType<typeof readThread>> | null;
  };
  busy: boolean;
  save: Save;
}) {
  const { t, lang } = useCopy();
  const patient = data.access.scope === "patient";
  const [kind, setKind] = useState<PlanEntry["kind"]>("goal");
  const [edit, setEdit] = useState("");
  const [note, setNote] = useState("");
  const [phone, setPhone] = useState("");
  const [review, setReview] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const current = latest(data);
  const old = current.find((item) => item.id === edit)?.entry;
  const time = useOccurrence(
    () => setReview(""),
    old && "at" in old ? old : undefined,
  );
  const comfort = current
    .map((row) => row.entry)
    .find((entry) => entry.kind === "comfort");
  const phaseNames = usePhaseNames();
  const labels = {
    context: t("Treatment history", "治疗历史", "سجل العلاج"),
    contact: t("Care contact", "照护联系人", "جهة اتصال للرعاية"),
    keepsake: t("Private keepsake", "私人纪念", "ذكرى خاصة"),
    goal: t("What matters to me", "我重视的事", "ما يهمني"),
    question: t("Visit question", "就诊问题", "سؤال للزيارة"),
    directive: t("Advance wishes", "预先意愿", "رغبات مسبقة"),
    visit: t("Visit", "就诊", "زيارة"),
    dose: t("Reported dose", "用药记录", "جرعة مسجلة"),
    pulse: t("Caregiver Pulse", "照护者心情", "حال مقدم الرعاية"),
    comfort: t("Comfort Mode", "舒适模式", "وضع الراحة"),
  };
  const saved = t("Saved privately", "已私密保存", "تم الحفظ بشكل خاص");
  const archive = data.archived
    ? t("Reverse archive", "撤销归档", "إلغاء الأرشفة")
    : t("Archive case", "归档病例", "أرشفة الحالة");
  function reset() {
    setEdit("");
    setNote("");
    setPhone("");
    time.reset();
  }
  function editEntry(
    id: string,
    entry: Extract<
      PlanEntry,
      { kind: "contact" | "goal" | "directive" | "visit" | "dose" }
    >,
  ) {
    reset();
    setKind(entry.kind);
    setEdit(id);
    setNote(entry.text);
    if (entry.kind === "contact") setPhone(entry.phone);
  }
  const archivePanel = patient && (
    <section>
      <h2>{archive}</h2>
      <label>
        <input
          type="checkbox"
          checked={confirmed}
          onChange={(e) => setConfirmed(e.target.checked)}
        />
        {t(
          "I confirm this change. Shared access ends on archive and must be reviewed again after restoration.",
          "我确认更改。归档将终止共享，恢复后必须重新审核。",
          "أؤكد التغيير. تتوقف المشاركة عند الأرشفة وتتطلب مراجعة بعد الاستعادة.",
        )}
      </label>
      <button
        type="button"
        disabled={!confirmed || busy}
        onClick={async () => {
          if (
            await save(
              {
                kind: data.archived ? "restore" : "archive",
                confirmed: true,
                revision: data.revision,
              },
              archive,
            )
          )
            setConfirmed(false);
        }}
      >
        {archive}
      </button>
    </section>
  );
  if (data.archived)
    return (
      <div className="columns">
        <div>
          <section>
            <h2>{t("Remembering", "回忆", "ذكريات")}</h2>
            <p>
              {t(
                "This case is archived. Only the memories you chose appear here. Sharing and reminders are off.",
                "此病例已归档，仅显示您指定的回忆。共享和提醒已关闭。",
                "الحالة مؤرشفة. تظهر فقط الذكريات التي اخترتها. المشاركة والتذكيرات متوقفة.",
              )}
            </p>
            {data.plan.map(({ id, entry }) =>
              entry.kind === "keepsake" ? (
                <blockquote key={id} dir="auto">
                  {entry.text}
                </blockquote>
              ) : null,
            )}
            <details>
              <summary>
                {t("Finding support", "寻求支持", "العثور على الدعم")}
              </summary>
              <p>
                {t(
                  "If you would like support, you can ask your care team about a local grief group or bereavement counselor.",
                  "如需支持，可向照护团队咨询当地的哀伤支持小组或辅导服务。",
                  "إذا رغبت في الدعم، يمكنك سؤال فريق الرعاية عن مجموعة دعم محلية أو مستشار للفقد.",
                )}
              </p>
            </details>
          </section>
        </div>
        <div>{archivePanel}</div>
      </div>
    );
  if (data.access.scope === "coordinate")
    return (
      <CaregiverPulse
        key={data.access.grant}
        data={data}
        busy={busy}
        save={save}
        history
      />
    );
  if (data.access.scope === "physician" && data.plan.length)
    return <TreatmentHistory rows={treatmentRows(data.plan)} />;
  if (!patient && data.memories.length) return null;
  if (!patient)
    return (
      <p>
        {t("No plan entries shared.", "暂无共享计划。", "لم تتم مشاركة خطة.")}
      </p>
    );
  const timed = kind === "visit" || kind === "dose";
  const similar =
    kind === "dose" && time.at
      ? similarDoses(current, { text: note, at: time.at, replaces: edit })
      : [];
  const reviewedAgainst = similar.map(({ id }) => id).sort();
  const reviewKey = JSON.stringify(reviewedAgainst);
  const reviewed = similar.length > 0 && review === reviewKey;
  return (
    <div className="columns">
      <div>
        <section>
          <h2>
            {labels[kind]} · {t("Only you", "仅自己", "أنت فقط")}
          </h2>
          <form
            key={edit + kind}
            onSubmit={async (e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              let input: Command;
              if (
                kind === "comfort" ||
                kind === "pulse" ||
                (edit && old?.kind !== kind)
              )
                return;
              if (kind === "visit" || kind === "dose") {
                if (!time.at || (edit && !old) || (similar.length && !reviewed))
                  return;
                const occurrence = {
                  text: note,
                  at: time.at,
                  zone: time.zone,
                  ...(edit ? { replaces: edit } : {}),
                };
                input =
                  kind === "visit"
                    ? { kind, ...occurrence }
                    : {
                        kind,
                        ...occurrence,
                        quantity: String(f.get("quantity")),
                        unit: String(f.get("unit")),
                        asNeeded: f.has("asNeeded"),
                        ...(reviewed
                          ? { reviewed: true, reviewedAgainst }
                          : {}),
                      };
              } else if (kind === "context") {
                const phase = phases.find((v) => v === f.get("phase"));
                if (!phase) return;
                input = {
                  kind,
                  text: note,
                  phase,
                  date: String(f.get("date")),
                  intent: String(f.get("intent")),
                  palliative: f.has("palliative"),
                  regimen: String(f.get("regimen")).trim() || undefined,
                  cycle: f.get("cycle") ? Number(f.get("cycle")) : undefined,
                };
              } else if (kind === "contact") {
                if (!contactNumber(phone)) return;
                input = {
                  kind,
                  text: note,
                  phone,
                  ...(edit ? { replaces: edit } : {}),
                };
              } else if (kind === "goal" || kind === "directive") {
                input = {
                  kind,
                  text: note,
                  ...(edit ? { replaces: edit } : {}),
                };
              } else if (kind === "keepsake") {
                if (!f.has("designated")) return;
                input = { kind, text: note, designated: true };
              } else input = { kind, text: note };
              const form = e.currentTarget;
              if (await save(input, saved)) {
                reset();
                form.reset();
              }
            }}
          >
            {patient && !edit && (
              <label>
                {t("Entry", "条目", "الإدخال")}
                <select
                  disabled={busy}
                  value={kind}
                  onChange={(e) => {
                    reset();
                    setKind(e.target.value as PlanEntry["kind"]);
                  }}
                >
                  {(
                    [
                      "goal",
                      "visit",
                      "question",
                      "dose",
                      "directive",
                      "context",
                      "contact",
                      "keepsake",
                    ] as const
                  ).map((k) => (
                    <option key={k} value={k}>
                      {labels[k]}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label>
              {kind === "dose"
                ? t("Medication name", "药品名称", "اسم الدواء")
                : labels[kind]}
              <textarea
                required
                ref={edit ? focusEntry : undefined}
                maxLength={2000}
                disabled={busy}
                value={note}
                onChange={(e) => {
                  setNote(e.target.value);
                  setReview("");
                }}
              />
            </label>
            {kind === "question" && detectAcuteRisk(note) && (
              <p role="alert">{getAcuteRiskResponse(lang)}</p>
            )}
            {kind === "context" && (
              <>
                <p>
                  {t(
                    "Your own record. This does not change your treatment or Comfort Mode.",
                    "这是您的个人记录，不会更改治疗或舒适模式。",
                    "سجلك الشخصي. لا يغير العلاج أو وضع الراحة.",
                  )}
                </p>
                <label>
                  {t("Phase", "阶段", "المرحلة")}
                  <select name="phase" defaultValue="" required>
                    <option value="" disabled>
                      {t("Choose", "请选择", "اختر")}
                    </option>
                    {phases.map((v) => (
                      <option key={v} value={v}>
                        {phaseNames[v]}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  {t("Date", "日期", "التاريخ")}
                  <input name="date" type="date" required />
                </label>
                <label>
                  {t(
                    "Treatment intent as discussed",
                    "讨论的治疗目标",
                    "هدف العلاج كما نوقش",
                  )}
                  <input name="intent" required maxLength={2000} />
                </label>
                <label>
                  {t(
                    "Regimen, if known",
                    "治疗方案（如已知）",
                    "النظام العلاجي إن عُرف",
                  )}
                  <input name="regimen" maxLength={2000} />
                </label>
                <label>
                  {t("Cycle, if known", "周期（如已知）", "الدورة إن عُرفت")}
                  <input name="cycle" type="number" min="1" step="1" />
                </label>
                <label>
                  <input type="checkbox" name="palliative" />
                  {t(
                    "Also receiving palliative support",
                    "同时接受姑息支持",
                    "أتلقى أيضًا دعمًا تلطيفيًا",
                  )}
                </label>
              </>
            )}
            {kind === "contact" && (
              <label>
                {t("Phone number", "电话号码", "رقم الهاتف")}
                <input
                  name="phone"
                  type="tel"
                  dir="ltr"
                  disabled={busy}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  required
                  minLength={3}
                  maxLength={32}
                />
              </label>
            )}
            {kind === "contact" && phone && !contactNumber(phone) && (
              <p role="alert">
                {t(
                  "Enter at least three digits. You can use spaces, parentheses, hyphens and a leading +.",
                  "请输入至少三位数字，可使用空格、括号、连字符和开头的 +。",
                  "أدخل ثلاثة أرقام على الأقل. يمكنك استخدام المسافات والأقواس والشرطات وعلامة + في البداية.",
                )}
              </p>
            )}
            {kind === "keepsake" && (
              <label>
                <input type="checkbox" required name="designated" />
                {t(
                  "Keep this text in my private remembrance view after archive.",
                  "归档后在私人回忆中保留这段文字。",
                  "احتفظ بهذا النص في ذكرياتي الخاصة بعد الأرشفة.",
                )}
              </label>
            )}
            {timed && <OccurrenceTime time={time} busy={busy} />}
            {kind === "dose" && (
              <>
                <label>
                  {t("Reported amount", "记录用量", "الكمية المسجلة")}
                  <input
                    disabled={busy}
                    name="quantity"
                    onChange={() => setReview("")}
                    required
                    inputMode="decimal"
                    pattern="[0-9]{1,8}([.][0-9]{1,6})?"
                    defaultValue={old?.kind === "dose" ? old.quantity : ""}
                  />
                </label>
                <label>
                  {t("Unit", "单位", "الوحدة")}
                  <input
                    disabled={busy}
                    name="unit"
                    onChange={() => setReview("")}
                    required
                    maxLength={30}
                    defaultValue={old?.kind === "dose" ? old.unit : ""}
                  />
                </label>
                <label>
                  <input
                    type="checkbox"
                    disabled={busy}
                    name="asNeeded"
                    onChange={() => setReview("")}
                    defaultChecked={old?.kind === "dose" && old.asNeeded}
                  />
                  {t("As needed", "按需", "عند الحاجة")}
                </label>
                {similar.length > 0 && (
                  <div>
                    {similar.map(({ id, entry }) => (
                      <div key={id}>
                        <DoseDetails entry={entry} />
                      </div>
                    ))}
                    <label>
                      <input
                        type="checkbox"
                        required
                        disabled={busy}
                        checked={reviewed}
                        onChange={(e) =>
                          setReview(e.target.checked ? reviewKey : "")
                        }
                      />
                      {t(
                        "Possible duplicate. I checked the history and confirm a separate entry.",
                        "可能重复。我已核实记录并确认另存。",
                        "تسجيل مكرر محتمل. راجعت السجل وأؤكد إدخالًا منفصلًا.",
                      )}
                    </label>
                  </div>
                )}
              </>
            )}
            {edit && !old && (
              <p role="alert">
                {t(
                  "This entry has changed. Cancel and check the latest record.",
                  "此条目已更改，请取消并查看最新记录。",
                  "تغير هذا الإدخال. ألغِ التعديل وراجع أحدث سجل.",
                )}
              </p>
            )}
            <button
              type="submit"
              disabled={
                busy ||
                !note.trim() ||
                (kind === "contact" && !contactNumber(phone)) ||
                (timed && !time.at) ||
                (!!edit && !old)
              }
            >
              {t("Save entry", "保存条目", "حفظ الإدخال")}
            </button>
            {edit && (
              <button
                className="quiet"
                type="button"
                disabled={busy}
                onClick={reset}
              >
                {t("Cancel", "取消", "إلغاء")}
              </button>
            )}
          </form>
        </section>
        {patient && (
          <section>
            <h2>{labels.comfort}</h2>
            <p>
              {t(
                "Changes the display only. Treatment stays the same.",
                "仅更改显示，不改变治疗。",
                "يغيّر العرض فقط. العلاج يبقى كما هو.",
              )}
            </p>
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                save({ kind: "comfort", enabled: !comfort?.enabled }, saved)
              }
            >
              {comfort?.enabled
                ? t("Turn off", "关闭", "إيقاف")
                : t("Turn on", "开启", "تشغيل")}
            </button>
          </section>
        )}
      </div>
      <div>
        <VisitCalendar plan={data.plan} now={data.asOf} />
        <section>
          <h2>{t("History", "历史记录", "السجل")}</h2>
          {data.plan.map(
            ({ id, entry, recorded, author, summary, sharedWith }) => (
              <article key={id} id={`entry-${id}`} tabIndex={-1}>
                <strong>
                  {entry.kind === "keepsake" &&
                  data.memories.some((m) => m.entry === id)
                    ? t("Shared keepsake", "共享纪念文字", "ذكرى مشتركة")
                    : labels[entry.kind]}
                </strong>
                {entry.kind === "dose" ? (
                  <DoseDetails entry={entry} />
                ) : (
                  <p dir="auto">
                    {entry.kind === "comfort"
                      ? entry.enabled
                        ? t("On", "开启", "تشغيل")
                        : t("Off", "关闭", "إيقاف")
                      : entry.text}
                  </p>
                )}
                {entry.kind === "question" && (
                  <VisitQuestion
                    data={data}
                    busy={busy}
                    save={save}
                    id={id}
                    text={entry.text}
                    current={current.some((row) => row.id === id)}
                    asked={!!entry.asked}
                  />
                )}
                {patient && entry.kind === "keepsake" && (
                  <MemoryReaders
                    data={data}
                    busy={busy}
                    save={save}
                    entry={id}
                  />
                )}
                {entry.kind === "context" && (
                  <>
                    <p>
                      <TreatmentDetails entry={entry} />
                    </p>
                    {sharedWith && (
                      <p>
                        {t(
                          "Shared for review with",
                          "已分享审核",
                          "مشارَك للمراجعة مع",
                        )}{" "}
                        <bdi>{sharedWith}</bdi>
                      </p>
                    )}
                  </>
                )}
                {(entry.kind === "contact" ||
                  entry.kind === "directive" ||
                  entry.kind === "goal") && (
                  <PreferenceHistory
                    id={id}
                    entry={entry}
                    current={current.some((row) => row.id === id)}
                    edit={() => editEntry(id, entry)}
                    busy={busy}
                    save={save}
                  />
                )}
                {entry.kind === "visit" && (
                  <p>
                    {new Date(entry.at).toLocaleString(lang, {
                      timeZone: entry.zone,
                      timeZoneName: "shortOffset",
                    })}{" "}
                    · {entry.zone}
                  </p>
                )}
                <small>
                  {author} · {t("Saved", "保存于", "تم الحفظ")}{" "}
                  {new Date(recorded * 1000).toISOString()}
                </small>
                {patient &&
                  entry.kind === "visit" &&
                  (summary ? (
                    <a href={`/cases/${data.id}/circle#post-${summary}`}>
                      {t(
                        "View shared visit update",
                        "查看已分享的就诊动态",
                        "عرض تحديث الزيارة المشترك",
                      )}
                    </a>
                  ) : (
                    Date.parse(entry.at) <= data.asOf &&
                    current.some((row) => row.id === id) && (
                      <VisitFollowUp
                        visit={id}
                        members={data.members}
                        save={save}
                        busy={busy}
                      />
                    )
                  ))}
                {patient &&
                  entry.kind === "visit" &&
                  current.some((row) => row.id === id) && (
                    <VisitReminder
                      now={data.asOf}
                      data={data}
                      id={id}
                      at={entry.at}
                      save={save}
                      busy={busy}
                    />
                  )}
                {"at" in entry &&
                  (current.some((row) => row.id === id) ? (
                    <button
                      type="button"
                      disabled={busy}
                      className="quiet"
                      onClick={() => editEntry(id, entry)}
                    >
                      {entry.kind === "visit"
                        ? t("Reschedule", "改期", "إعادة جدولة")
                        : t("Correct", "更正", "تصحيح")}
                    </button>
                  ) : (
                    <p>{t("Replaced", "已替换", "تم الاستبدال")}</p>
                  ))}
              </article>
            ),
          )}
        </section>
        {patient && data.thread && (
          <Drafts
            key={data.id}
            caseId={data.id}
            thread={data.thread}
            patient={data.access.patient}
            readers={data.members.filter((m) => m.circleReader === 1)}
            save={save}
            busy={busy}
            questions={current.flatMap(({ id, entry }) =>
              entry.kind === "question" && !entry.asked
                ? [{ id, text: entry.text }]
                : [],
            )}
          />
        )}
        {archivePanel}
      </div>
    </div>
  );
}

export function VisitPreview({
  brief,
  root,
  sources,
}: {
  brief: NonNullable<ReturnType<typeof visitBrief>>;
  root: string;
  sources: { decision: string; date: string }[];
}) {
  const { t } = useCopy();
  return (
    <details key={brief.visit.id}>
      <summary>
        {t("Prepare for this visit", "准备就诊", "الاستعداد لهذه الزيارة")}
      </summary>
      {brief.within48Hours && (
        <p>
          {t(
            "Your visit is within 48 hours. Review this draft before sharing.",
            "48 小时内有就诊安排，请在分享前核对草稿。",
            "موعدك خلال 48 ساعة. راجع المسودة قبل مشاركتها.",
          )}
        </p>
      )}
      <p>
        {t(
          "Private draft · No one else can see this.",
          "私人草稿，仅自己可见。",
          "مسودة خاصة لك فقط.",
        )}
      </p>
      {brief.checkins.length > 0 && (
        <>
          <strong>
            {t("Recent check-ins", "近期记录", "السجلات الأخيرة")}
          </strong>
          <ul>
            {brief.checkins.map((row) => (
              <li key={row.id}>
                <a href={`#checkin-${row.id}`} dir="auto">
                  {row.text}
                </a>
              </li>
            ))}
          </ul>
        </>
      )}
      {brief.replies.length > 0 && (
        <>
          <strong>
            {t("Reviewed replies", "已审核的回复", "الردود المراجعة")}
          </strong>
          <ul>
            {brief.replies.map((row) => (
              <li key={row.id}>
                <a
                  href={`#checkin-${row.id}`}
                  aria-describedby={`checkin-text-${row.id}`}
                >
                  <ReplyStamp
                    repliedBy={row.repliedBy}
                    repliedAt={row.repliedAt}
                  />
                </a>
              </li>
            ))}
          </ul>
        </>
      )}
      {brief.changes.length > 0 && (
        <>
          <strong>
            {t("Recent plan entries", "近期计划记录", "مدخلات الخطة الأخيرة")}
          </strong>
          <ul>
            {brief.changes.map((q) => (
              <li key={q.id}>
                <a href={`${root}/plan#entry-${q.id}`}>
                  {q.kind === "dose" ? (
                    <div>
                      <DoseDetails entry={q} />
                    </div>
                  ) : (
                    <bdi>{q.text}</bdi>
                  )}
                </a>
                {q.kind === "context" && <TreatmentDetails entry={q} />}
              </li>
            ))}
          </ul>
        </>
      )}
      <strong>
        {t("Questions", "问题", "الأسئلة")} · {brief.questions.length}
      </strong>
      <ol>
        {brief.questions.map((q) => (
          <li key={q.id}>
            <a href={`${root}/plan#entry-${q.id}`} dir="auto">
              {q.text}
            </a>
          </li>
        ))}
      </ol>
      {sources.length > 0 && (
        <>
          <strong>
            {t(
              "Recent reviewed records",
              "近期已核对的病历",
              "السجلات الأخيرة المراجعة",
            )}
          </strong>
          <ul>
            {sources.map(({ decision, date }, i) => (
              <li key={decision}>
                <a href={`${root}/records#decision-${decision}`}>
                  {t("Record", "病历", "السجل")} {i + 1} · <bdi>{date}</bdi>
                </a>
              </li>
            ))}
          </ul>
        </>
      )}
      <div className="bar">
        <a href={root + "/plan"}>{t("Edit plan", "编辑计划", "تعديل الخطة")}</a>
        <a href={root + "/records"}>
          {t("Review records", "查看病历", "مراجعة السجلات")}
        </a>
      </div>
    </details>
  );
}
