import { useState } from "react";
import type { authorityInbox } from "~/lib/v2/stewardship.server";
import { useCopy } from "./language";
import { OccurrenceTime, useOccurrence } from "./occurrence-time";
import type { CaseData, Save } from "./plan";
import { useViewPost } from "./session-view";

type Props = { data: CaseData; save: Save; busy: boolean };
export function Nomination({ data, save, busy }: Props) {
  const { t, lang } = useCopy();
  const { active, pending } = data.stewardship;
  const eligible = data.members.filter(
    (m) => m.eligible === 1 && m.id !== active?.grant,
  );
  if (!active && !pending && !eligible.length) return null;
  return (
    <section>
      <h2>{t("Visit stewardship", "代记就诊", "تفويض تسجيل الزيارة")}</h2>
      <p>
        {t(
          "A verified steward can add visit times for one hour. Your notes remain private. Ending stewardship leaves View access in place.",
          "审核通过后，受托人可在一小时内添加就诊时间。私人笔记不会共享。结束委托后仍保留查看权限。",
          "يمكن للمفوّض المُعتمد إضافة مواعيد الزيارات لمدة ساعة. تبقى ملاحظاتك خاصة ويظل إذن العرض بعد انتهاء التفويض.",
        )}
      </p>
      {[active, pending].map(
        (term) =>
          term && (
            <article key={term.id}>
              <strong>
                {term.name} ·{" "}
                {term.active
                  ? t("Active", "生效中", "نشط")
                  : t("Awaiting registrar", "等待核验", "بانتظار التحقق")}
              </strong>
              <p>
                {t("Expires", "到期时间", "تنتهي الصلاحية")}{" "}
                {new Date(term.expires * 1000).toLocaleString(lang, {
                  timeZone: "UTC",
                })}{" "}
                UTC
              </p>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  save(
                    { kind: "endProxy", term: term.id, confirmed: true },
                    t("Delegation ended", "已结束", "انتهى التفويض"),
                  )
                }
              >
                {term.active
                  ? t("End stewardship", "结束委托", "إنهاء التفويض")
                  : t("Cancel nomination", "取消提名", "إلغاء الترشيح")}
              </button>
            </article>
          ),
      )}
      {!pending && eligible.length > 0 && (
        <form
          key={active?.id ?? "new"}
          onSubmit={(event) => {
            event.preventDefault();
            const grant = String(
              new FormData(event.currentTarget).get("grant"),
            );
            void save(
              {
                kind: "nominate",
                grant,
                previous: active?.id ?? null,
                confirmed: true,
              },
              t("Sent for review", "已提交核验", "أُرسل للمراجعة"),
            );
          }}
        >
          <label>
            {t("Nominate a steward", "提名受托人", "ترشيح مفوّض")}
            <select
              required
              name="grant"
              defaultValue=""
              onChange={(event) => {
                const confirmation =
                  event.target.form?.elements.namedItem("confirmed");
                if (confirmation instanceof HTMLInputElement)
                  confirmation.checked = false;
              }}
            >
              <option value="">
                {t("Choose a person", "请选择", "اختر شخصًا")}
              </option>
              {eligible.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            <input type="checkbox" name="confirmed" required />
            {t(
              "I authorize this person to record times after review. Share our names with the demo registrar.",
              "我授权此人在审核后代记时间，同意向模拟登记员提供双方姓名。",
              "أفوّض هذا الشخص بتسجيل المواعيد بعد التحقق وأوافق على مشاركة اسمينا مع المسجّل التجريبي.",
            )}
          </label>
          {active && (
            <p>
              {t(
                "The current steward stays until the transfer is verified or their authority ends.",
                "核验通过或授权结束前，原受托人继续负责。",
                "يستمر التفويض الحالي حتى اعتماد النقل أو انتهاء الصلاحية.",
              )}
            </p>
          )}
          <button type="submit" disabled={busy}>
            {active
              ? t("Request transfer", "请求移交", "طلب نقل التفويض")
              : t("Request review", "请求核验", "طلب التحقق")}
          </button>
        </form>
      )}
    </section>
  );
}
export function RecordTime({ data, save, busy }: Props) {
  const { t, lang } = useCopy();
  const term = data.access.term;
  const [confirmed, setConfirmed] = useState(false);
  const time = useOccurrence(() => setConfirmed(false));
  if (!term || !data.access.termExpires) return null;
  return (
    <section>
      <h2>{t("Record a visit time", "记录就诊时间", "تسجيل موعد زيارة")}</h2>
      <p>
        {t(
          "Only the patient will see the time and your name. Authority ends",
          "仅患者能看到时间和您的姓名。授权到期时间",
          "لن يرى الموعد واسمك سوى المريض. ينتهي التفويض في",
        )}{" "}
        {new Date(data.access.termExpires * 1000).toLocaleString(lang, {
          timeZone: "UTC",
        })}{" "}
        UTC
      </p>
      <form
        onSubmit={async (event) => {
          event.preventDefault();
          const form = event.currentTarget;
          if (!time.at || !confirmed) return;
          if (
            await save(
              {
                kind: "proxyVisit",
                term,
                at: time.at,
                zone: time.zone,
                confirmed: true,
              },
              t("Visit time recorded", "已记录时间", "سُجّل موعد الزيارة"),
            )
          ) {
            form.reset();
            time.reset();
          }
        }}
      >
        <OccurrenceTime time={time} busy={busy} />
        <label>
          <input
            type="checkbox"
            checked={confirmed}
            required
            onChange={(e) => setConfirmed(e.target.checked)}
          />
          {t(
            "I checked this time for",
            "我已核对就诊时间，患者为",
            "راجعت الموعد للمريض",
          )}{" "}
          {data.access.patient}
        </label>
        <button disabled={busy || !confirmed || !time.at} type="submit">
          {t("Save visit time", "保存时间", "حفظ الموعد")}
        </button>
      </form>
    </section>
  );
}
export function AuthorityReview({
  item,
  refresh,
}: {
  item: Awaited<ReturnType<typeof authorityInbox>>[number];
  refresh: () => Promise<void>;
}) {
  const { t } = useCopy();
  const viewPost = useViewPost();
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const reference = "LOCAL-" + item.id;
  return (
    <article>
      <h2>
        {item.patient} · {item.name}
      </h2>
      <p>
        {t(
          "Sample authority record · Add visit times only · One hour",
          "模拟授权记录 · 仅添加就诊时间 · 一小时",
          "وثيقة تجريبية · إضافة المواعيد فقط · ساعة واحدة",
        )}
      </p>
      <small>{reference}</small>
      <form
        onSubmit={async (event) => {
          event.preventDefault();
          setBusy(true);
          setFailed(false);
          try {
            const result = await viewPost(
              "/api/cases/" + item.caseId + "/actions",
              {
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  key: item.id,
                  input: {
                    kind: "verifyProxy",
                    term: item.id,
                    reference,
                    confirmed: true,
                  },
                }),
              },
            );
            if (!result.ok) throw new Error();
            await refresh();
          } catch {
            setFailed(true);
          } finally {
            setBusy(false);
          }
        }}
      >
        <label>
          <input type="checkbox" required />
          {t(
            "I checked both names and the limited scope",
            "已核对双方姓名和授权范围",
            "تحققت من الاسمين ونطاق التفويض",
          )}
        </label>
        <button disabled={busy} type="submit">
          {t("Verify for one hour", "核准一小时", "اعتماد لساعة واحدة")}
        </button>
        {failed && (
          <p role="alert">
            {t(
              "Could not confirm. Refresh to check.",
              "未能确认，请刷新。",
              "تعذّر التأكيد. حدّث الصفحة.",
            )}
          </p>
        )}
      </form>
    </article>
  );
}
