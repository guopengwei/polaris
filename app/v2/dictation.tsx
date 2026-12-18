import type { useDictation } from "~/hooks/use-dictation";
import { useCopy } from "./language";

export function Dictation({
  voice,
  length,
}: {
  voice: ReturnType<typeof useDictation>;
  length: number;
}) {
  const { t } = useCopy();
  const { ready, busy, consent, setConsent, failed, listening, stop, dictate } =
    voice;
  return (
    <>
      <label>
        <input
          type="checkbox"
          disabled={!ready || (busy && !listening)}
          checked={consent}
          onChange={(e) => {
            if (!e.target.checked) stop();
            else setConsent(true);
          }}
        />
        {t(
          "Allow one on-device dictation. Sample words only. No audio saved.",
          "允许一次设备端听写。仅限示例，不保存录音。",
          "السماح بإملاء واحد على الجهاز. كلمات تجريبية فقط دون حفظ الصوت.",
        )}
      </label>
      <button
        type="button"
        className="quiet"
        disabled={!listening && (!consent || busy)}
        onClick={listening ? stop : dictate}
      >
        {listening ? t("Stop", "停止", "إيقاف") : t("Dictate", "听写", "إملاء")}
      </button>
      {failed && (
        <p role="alert">
          {t(
            "Dictation unavailable. Keep typing.",
            "听写不可用，请继续输入。",
            "الإملاء غير متاح. تابع الكتابة.",
          )}
        </p>
      )}
      {length > 2000 && (
        <p role="alert">
          {t(
            "Shorten the draft to 2,000 characters before reviewing it.",
            "请将草稿缩短至 2,000 个字符后再核对。",
            "اختصر المسودة إلى 2000 حرف قبل مراجعتها.",
          )}
        </p>
      )}
    </>
  );
}
