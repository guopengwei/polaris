import { useCopy } from "./language";
import type { CaseData, Save } from "./plan";

export function MemoryReaders({
  data,
  save,
  busy,
  entry,
}: {
  data: CaseData;
  save: Save;
  busy: boolean;
  entry: string;
}) {
  const { t } = useCopy();
  const shared = data.memories.filter((m) => m.entry === entry);
  const paused = shared.filter((r) => !r.active);
  const eligible = data.members.filter(
    (m) => m.circleReader === 1 || shared.some((r) => r.grant === m.id),
  );
  if (!eligible.length) return null;
  return (
    <div>
      <p>
        {t("Visible to", "可见范围", "يراه")} ·{" "}
        {[
          data.access.patient,
          ...shared.filter((r) => r.active).map((m) => m.name),
        ].join(" · ")}
      </p>
      {paused.length > 0 && (
        <p>
          {t("Sharing paused", "共享已暂停", "المشاركة متوقفة مؤقتًا")} ·{" "}
          {paused.map((r) => r.name).join(" · ")}.{" "}
          {t(
            "They can read this again after verifying their email unless you stop sharing.",
            "除非您停止共享，否则对方验证邮箱后可再次阅读。",
            "يمكنهم القراءة مجددًا بعد تأكيد البريد الإلكتروني ما لم توقف المشاركة.",
          )}
        </p>
      )}
      <details>
        <summary>
          {t(
            "Choose who can read this keepsake",
            "选择此纪念文字的读者",
            "اختيار من يمكنه قراءة هذه الذكرى",
          )}
        </summary>
        <p>
          {t(
            "Only this text will appear in their Care Plan. Sharing ends if you remove them or archive this case.",
            "对方只会在照护计划中看到此段文字。移除成员或归档后共享将终止。",
            "سيظهر هذا النص فقط في خطة الرعاية لديهم. تنتهي المشاركة عند إزالتهم أو أرشفة الحالة.",
          )}
        </p>
        {eligible.map((m) => {
          const reader = shared.find((r) => r.grant === m.id);
          return (
            <button
              disabled={busy}
              type="button"
              key={m.id}
              className="quiet"
              onClick={() =>
                save(
                  reader
                    ? {
                        kind: "stopMemory",
                        grant: m.id,
                        share: reader.id,
                        confirmed: true,
                      }
                    : {
                        kind: "shareMemory",
                        entry,
                        grant: m.id,
                        confirmed: true,
                      },
                  t("Readers updated", "读者已更新", "حُدّث القرّاء"),
                )
              }
            >
              {reader
                ? t("Stop sharing with", "停止共享给", "إيقاف المشاركة مع")
                : t(
                    "Share this keepsake with",
                    "共享这段纪念文字给",
                    "مشاركة هذه الذكرى مع",
                  )}{" "}
              {m.name}
            </button>
          );
        })}
      </details>
    </div>
  );
}
export function SharedMemories({ data }: { data: CaseData }) {
  const { t } = useCopy();
  if (!data.memories.length || data.access.scope === "patient") return null;
  return (
    <section>
      <h2>
        {t(
          "Keepsakes shared with you",
          "与您共享的纪念文字",
          "ذكريات تمت مشاركتها معك",
        )}
      </h2>
      {data.memories.map((row) => (
        <blockquote key={row.id} dir="auto">
          {row.text}
        </blockquote>
      ))}
    </section>
  );
}
