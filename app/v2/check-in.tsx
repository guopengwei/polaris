import { LockKeyhole } from "lucide-react";
import { useRef, useState } from "react";
import { useCheckIn } from "~/hooks/use-check-in";
import { useDictation } from "~/hooks/use-dictation";
import {
  detectSelfReportAcuteRisk,
  getAcuteRiskResponse,
} from "~/lib/clinical/acute-risk";
import { CareContacts } from "./care-preferences";
import { Dictation } from "./dictation";
import { useCopy } from "./language";
import type { CaseData } from "./plan";
import { UrgentHelp } from "./urgent-help";

function option(member: CaseData["members"][number]) {
  return JSON.stringify([member.id, member.credential]);
}
export function CheckIn({
  slot,
  caseId,
  data,
  refresh,
  busy,
  comfort,
}: {
  slot: string;
  caseId: string;
  data: CaseData;
  refresh: () => Promise<void>;
  busy: boolean;
  comfort?: boolean;
}) {
  const { t, lang, scope } = useCopy();
  const [text, setText] = useState("");
  const [critical, setCritical] = useState(false);
  const [team, setTeam] = useState("");
  const [backup, setBackup] = useState("");
  const log = useRef<HTMLTextAreaElement>(null);
  const [permission, setPermission] = useState<string | null>(null);
  const [review, setReview] = useState<string | null>(null);
  const save = useCheckIn(
    caseId,
    slot,
    () => {
      voice.stop();
      setPermission(null);
      setReview(null);
      setText("");
      setCritical(false);
      setTeam("");
      setBackup("");
    },
    refresh,
  );
  const covered = data.members.filter((m) => m.covered === 1 && m.credential);
  const primary = covered.find((m) => option(m) === team);
  const alternate = covered.find((m) => option(m) === backup);
  const stale = !!((team && !primary) || (backup && !alternate));
  const changed = t(
    "Coverage changed. Choose again.",
    "值守情况已变化，请重新选择。",
    "تغيرت التغطية. اختر مجددًا.",
  );
  const disabled = save.busy || !!save.pending;
  const voice = useDictation({
    caseId,
    purpose: "checkin",
    busy: busy || disabled,
    onStart: () => {
      save.edit();
      setReview(null);
    },
    onText: (words, id) => {
      setPermission(id);
      setText((text + " " + words).trim());
      // A new transcript starts private even after selecting a nurse.
      setTeam("");
      setBackup("");
      setReview(null);
      log.current?.focus();
    },
  });
  const selection = JSON.stringify([
    text,
    critical,
    team,
    primary?.name,
    backup,
    alternate?.name,
    permission,
  ]);
  const reviewed = review === selection && !stale;
  const canSave =
    !busy &&
    !disabled &&
    !voice.listening &&
    !stale &&
    !!text.trim() &&
    text.length <= 2000 &&
    (!permission || reviewed);
  const privateLabel = t("Only you", "仅自己", "أنت فقط");
  const risk = detectSelfReportAcuteRisk({
    category: "symptom",
    symptom: null,
    notes: text,
    severity: critical ? "critical" : null,
  });
  return (
    <section className="journal" id="today-check-in" tabIndex={-1}>
      <h2>
        {comfort
          ? t(
              "How comfortable are you today?",
              "您今天感觉舒适吗？",
              "ما مدى شعورك بالراحة اليوم؟",
            )
          : t("How are you feeling?", "今天感觉如何？", "كيف تشعر اليوم؟")}
      </h2>
      <p>
        <LockKeyhole aria-hidden />
        {team ? (primary?.name ?? changed) : privateLabel}
        {backup && <> · {alternate?.name ?? changed}</>} ·{" "}
        {t(
          "No team is monitoring this log.",
          "没有团队监控这份记录。",
          "لا يوجد فريق يراقب هذا السجل.",
        )}
      </p>
      <form
        onChange={save.edit}
        onSubmit={(event) => {
          event.preventDefault();
          if (!canSave) return;
          voice.stop();
          save.submit({
            kind: "checkin",
            text,
            critical,
            ...(permission
              ? { voice: { consent: permission, reviewed: true as const } }
              : {}),
            ...(primary?.credential
              ? { team: primary.id, teamCredential: primary.credential }
              : {}),
            ...(alternate?.credential
              ? { backup: alternate.id, backupCredential: alternate.credential }
              : {}),
          });
        }}
      >
        <label>
          {t("Symptom log", "症状记录", "سجل الأعراض")}
          <textarea
            ref={log}
            dir="auto"
            disabled={disabled}
            maxLength={2000}
            required
            value={text}
            onChange={(e) => {
              if (voice.listening) voice.stop();
              setReview(null);
              if (!e.target.value) setPermission(null);
              setText(e.target.value);
            }}
          />
        </label>
        <label>
          <input
            type="checkbox"
            disabled={disabled}
            checked={critical}
            onChange={(e) => {
              setReview(null);
              setCritical(e.target.checked);
            }}
          />
          {t("I need urgent help", "需要紧急帮助", "أحتاج مساعدة عاجلة")}
        </label>
        {risk && <p role="alert">{getAcuteRiskResponse(lang)}</p>}
        <details
          onToggle={(event) => {
            if (!event.currentTarget.open) voice.stop();
          }}
        >
          <summary>
            {t("Dictate a check-in", "听写症状记录", "إملاء سجل الأعراض")}
          </summary>
          <p>
            {t(
              "Review and correct the words before saving. Dictation resets sharing to Only you.",
              "请在保存前核对并更正文字。听写后，可见范围将重置为仅自己。",
              "راجع الكلمات وصححها قبل الحفظ. يعيد الإملاء ضبط المشاركة لتقتصر عليك.",
            )}
          </p>
          <Dictation voice={voice} length={text.length} />
        </details>
        {(covered.length > 0 || team) && (
          <label>
            {t("Visible to", "可见范围", "مرئي لـ")}
            <select
              disabled={disabled}
              value={team}
              onChange={(e) => {
                setReview(null);
                setTeam(e.target.value);
                setBackup("");
              }}
            >
              {team && !primary && (
                <option disabled value={team}>
                  {changed}
                </option>
              )}
              <option value="">{privateLabel}</option>
              {covered.map((m) => (
                <option key={m.id} value={option(m)}>
                  {m.name} · {scope("nurse")}
                </option>
              ))}
            </select>
          </label>
        )}
        {team && (covered.length > 1 || backup) && (
          <label>
            {t(
              "Also allow a handoff to",
              "同时允许交接给",
              "السماح أيضًا بالتسليم إلى",
            )}
            <select
              disabled={disabled}
              value={backup}
              onChange={(e) => {
                setReview(null);
                setBackup(e.target.value);
              }}
            >
              {backup && !alternate && (
                <option disabled value={backup}>
                  {changed}
                </option>
              )}
              <option value="">
                {t("Nobody else", "无其他人", "لا أحد آخر")}
              </option>
              {covered
                .filter((m) => option(m) !== team)
                .map((m) => (
                  <option key={m.id} value={option(m)}>
                    {m.name}
                  </option>
                ))}
            </select>
          </label>
        )}
        {permission && (
          <label>
            <input
              type="checkbox"
              required
              disabled={
                disabled ||
                voice.listening ||
                stale ||
                !text.trim() ||
                text.length > 2000
              }
              checked={reviewed}
              onChange={(e) => setReview(e.target.checked ? selection : null)}
            />
            {t(
              "I checked the words, numbers, units and who can see this entry.",
              "我已核对文字、数字、单位和可见范围。",
              "راجعت الكلمات والأرقام والوحدات ومن يمكنه رؤية هذا السجل.",
            )}{" "}
            <bdi>{team ? (primary?.name ?? changed) : privateLabel}</bdi>
            {backup && (
              <>
                {" "}
                · <bdi>{alternate?.name ?? changed}</bdi>
              </>
            )}
          </label>
        )}
        {stale && <p role="alert">{changed}</p>}
        {!save.pending && (
          <button type="submit" disabled={!canSave}>
            {team
              ? t("Share for drill", "分享给演练团队", "مشاركة للتمرين")
              : t("Save privately", "私密保存", "حفظ خاص")}
          </button>
        )}
      </form>
      {save.saved && (
        <div role="status">
          {save.saved.shared
            ? t(
                "Assigned in drill. No real team alerted.",
                "已分配演练。未通知真实团队。",
                "تم الإسناد للتجربة فقط. لم يتم تنبيه فريق حقيقي.",
              )
            : t(
                "Saved privately. No team was alerted.",
                "已私密保存，未通知医疗团队。",
                "تم الحفظ بشكل خاص. لم يتم تنبيه الفريق.",
              )}
          {data.notes.some((n) => n.id === save.saved?.id) && (
            <>
              {" "}
              <a href={`#checkin-${save.saved.id}`}>
                {t(
                  "View saved check-in",
                  "查看已保存的记录",
                  "عرض الإدخال المحفوظ",
                )}
              </a>
            </>
          )}
        </div>
      )}
      {save.rejected && (
        <p role="alert">
          {t(
            "Couldn’t save this entry. Check the recipients and try again.",
            "未能保存记录。请核对接收人并重试。",
            "تعذر حفظ الإدخال. تحقق من المستلمين وحاول مجددًا.",
          )}
        </p>
      )}
      {save.pending &&
        (save.busy ? (
          <p role="status">
            {t(
              "Checking save status…",
              "正在核对保存状态…",
              "جارٍ التحقق من الحفظ…",
            )}
          </p>
        ) : (
          <>
            <p role="alert">
              {t(
                "Couldn’t confirm this check-in was saved. Check its status before starting another. No real team was alerted.",
                "无法确认此记录是否保存。请先查询状态再填写新记录。未通知真实团队。",
                "تعذر تأكيد حفظ الإدخال. تحقق من حالته قبل بدء إدخال آخر. لم يُنبّه أي فريق حقيقي.",
              )}
            </p>
            <button type="button" onClick={save.check}>
              {t("Check save status", "查询保存状态", "التحقق من حالة الحفظ")}
            </button>
            {save.pending.input && !stale && (
              <button type="button" className="quiet" onClick={save.retry}>
                {t(
                  "Retry same entry",
                  "重试相同记录",
                  "إعادة إرسال الإدخال نفسه",
                )}
              </button>
            )}
            <details>
              <summary>
                {t("Start a new entry", "开始新记录", "بدء إدخال جديد")}
              </summary>
              <p>
                {t(
                  "The previous entry might still appear. Continuing clears this draft and stops checking its status.",
                  "之前的记录仍可能出现。继续将清除当前草稿并停止查询状态。",
                  "قد يظهر الإدخال السابق لاحقًا. ستُحذف المسودة وسيتوقف التحقق من حالته.",
                )}
              </p>
              <button type="button" className="quiet" onClick={save.dismiss}>
                {t(
                  "Clear draft and continue",
                  "清除草稿并继续",
                  "مسح المسودة والمتابعة",
                )}
              </button>
            </details>
          </>
        ))}
      <UrgentHelp />
      {!comfort && <CareContacts plan={data.plan} />}
    </section>
  );
}
