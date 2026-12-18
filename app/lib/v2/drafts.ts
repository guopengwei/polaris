import { detectAcuteRisk, getAcuteRiskResponse } from "../clinical/acute-risk";

export const checkInConsent = {
  kind: "dictation",
  consent: true,
  policy: "device-only-v1",
  purpose: "checkin",
} as const;

type Locale = "en" | "zh" | "ar";
export function draftReply(input: string, lang: Locale) {
  if (detectAcuteRisk(input))
    return { urgent: true, text: getAcuteRiskResponse(lang) };
  const prompts = {
    en: [
      "What would you like to remember from this visit?",
      "What changed, and when did you first notice it?",
      "What would you like to ask the team to clarify?",
    ],
    zh: [
      "这次就诊您想记住什么？",
      "发生了什么变化，什么时候发现的？",
      "您希望团队解释什么？",
    ],
    ar: [
      "ما الذي تريد تذكّره من الزيارة؟",
      "ما الذي تغيّر ومتى لاحظته؟",
      "ما الذي تريد من الفريق توضيحه؟",
    ],
  };
  return {
    urgent: false,
    text: prompts[lang][
      !input.trim()
        ? 0
        : input.includes("?") || input.includes("؟") || input.includes("？")
          ? 2
          : 1
    ],
  };
}

type Recognizer = {
  processLocally: boolean;
  lang: string;
  start: () => void;
  abort: () => void;
  onerror: () => void;
  onend: () => void;
  onresult: (event: { results: SpeechRecognitionResultList }) => void;
};
type Engine = {
  new (): Recognizer;
  available?: (options: {
    langs: string[];
    processLocally: true;
  }) => Promise<string>;
};
export async function localDictation(lang: Locale) {
  const browser = window as Window & {
    SpeechRecognition?: Engine;
    webkitSpeechRecognition?: Engine;
  };
  const Speech = browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
  const language = { en: "en-US", zh: "zh-CN", ar: "ar-SA" }[lang];
  if (
    !window.isSecureContext ||
    !Speech?.available ||
    (await Speech.available({ langs: [language], processLocally: true })) !==
      "available"
  )
    throw new Error("Unavailable");
  const recognition = new Speech();
  if (!("processLocally" in recognition)) throw new Error("Unavailable");
  recognition.processLocally = true;
  recognition.lang = language;
  if (!recognition.processLocally) throw new Error("Unavailable");
  return recognition;
}

type Reader = { id: string; name: string };
export function reviewedUpdate(
  preview: {
    text: string;
    recipients: Reader[];
    reviewed: boolean;
    confirmed: boolean;
  },
  current: string,
  active: Reader[],
) {
  if (
    !preview.reviewed ||
    !preview.confirmed ||
    !current.trim() ||
    current.length > 2000 ||
    current !== preview.text ||
    detectAcuteRisk(current)
  )
    return null;
  const chosen = preview.recipients;
  if (
    !chosen.length ||
    chosen.length > 12 ||
    new Set(chosen.map((m) => m.id)).size !== chosen.length ||
    chosen.some((m) => !active.some((a) => a.id === m.id && a.name === m.name))
  )
    return null;
  return {
    kind: "shareDraft" as const,
    reviewed: true as const,
    confirmed: true as const,
    text: current,
    recipients: chosen.map((m) => m.id),
  };
}
