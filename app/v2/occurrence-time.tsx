import { useEffect, useMemo, useState } from "react";
import { localInput, possibleInstants } from "~/lib/v2/local-time";
import { useCopy } from "./language";

export function useOccurrence(
  invalidate: () => void,
  original?: { at: string; zone: string },
) {
  const [device, setDevice] = useState("");
  useEffect(
    () => setDevice(Intl.DateTimeFormat().resolvedOptions().timeZone),
    [],
  );
  const [change, setChange] = useState<string>();
  const [choice, setChoice] = useState<string>();
  const zone = original?.zone ?? device;
  const previous = original?.at;
  const local = change ?? (previous ? localInput(previous, zone) : "");
  const options = useMemo(
    () => possibleInstants(local, zone, previous),
    [local, zone, previous],
  );
  const selected = choice ?? previous;
  const at =
    options.length === 1
      ? options[0]
      : options.find((option) => option === selected);
  return {
    zone,
    at,
    local,
    options,
    reset() {
      setChange(undefined);
      setChoice(undefined);
      invalidate();
    },
    setLocal(value: string) {
      setChange(value);
      setChoice(undefined);
      invalidate();
    },
    select(value: string) {
      setChoice(value);
      invalidate();
    },
  };
}

export function OccurrenceTime({
  time,
  busy,
}: {
  time: ReturnType<typeof useOccurrence>;
  busy: boolean;
}) {
  const { t, lang } = useCopy();
  return (
    <>
      <label>
        {t("Local date and time", "本地日期和时间", "التاريخ والوقت المحليان")}{" "}
        <bdi>{time.zone}</bdi>
        <input
          type="datetime-local"
          name="when"
          required
          disabled={busy || !time.zone}
          value={time.local}
          onChange={(e) => time.setLocal(e.target.value)}
        />
      </label>
      {time.local && !time.options.length && (
        <p role="alert">
          {t(
            "This time does not exist in this time zone. Choose a different time.",
            "此时区没有该时间，请选择其他时间。",
            "هذا الوقت غير موجود في هذه المنطقة الزمنية. اختر وقتًا آخر.",
          )}
        </p>
      )}
      {time.options.length > 1 && (
        <label>
          {t(
            "This time occurs twice. Which one?",
            "此时间出现两次，请选择。",
            "يتكرر هذا الوقت مرتين. أيهما تقصد؟",
          )}
          <select
            required
            disabled={busy}
            value={time.at ?? ""}
            onChange={(e) => time.select(e.target.value)}
          >
            <option value="" disabled>
              {t("Choose", "请选择", "اختر")}
            </option>
            {time.options.map((instant) => (
              <option key={instant} value={instant}>
                {new Date(instant).toLocaleString(lang, {
                  timeZone: time.zone,
                  timeZoneName: "longOffset",
                })}
              </option>
            ))}
          </select>
        </label>
      )}
    </>
  );
}
