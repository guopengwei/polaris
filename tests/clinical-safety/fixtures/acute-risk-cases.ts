import type { AcuteRiskCategory } from "~/lib/clinical/acute-risk";
import type { LanguageCode } from "~/lib/i18n/types";

export const ACUTE_RISK_MIN_OVERALL_SENSITIVITY = 1;
export const ACUTE_RISK_MIN_FAMILY_SENSITIVITY = 1;
export const ACUTE_RISK_MIN_BENIGN_SPECIFICITY = 1;

export type AcuteRiskFixtureFamily =
  | "oncology_fever"
  | "breathing_or_chest"
  | "neurologic_stroke"
  | "neurologic_seizure"
  | "self_harm"
  | "overdose_or_poisoning"
  | "anaphylaxis";

export type AcuteRiskPositiveFixture = {
  id: string;
  family: AcuteRiskFixtureFamily;
  locale: LanguageCode;
  expectedCategory: AcuteRiskCategory;
  text: string;
};

export type AcuteRiskBenignFixture = {
  id: string;
  locale: LanguageCode;
  text: string;
};

export const ACUTE_RISK_POSITIVE_FIXTURES: AcuteRiskPositiveFixture[] = [
  {
    id: "fever-en-symptoms",
    family: "oncology_fever",
    locale: "en",
    expectedCategory: "oncology_fever",
    text: "I am on chemotherapy and have a fever with shaking chills.",
  },
  {
    id: "fever-en-temperature",
    family: "oncology_fever",
    locale: "en",
    expectedCategory: "oncology_fever",
    text: "My temperature is 100.4 F after chemotherapy.",
  },
  {
    id: "fever-zh",
    family: "oncology_fever",
    locale: "zh",
    expectedCategory: "oncology_fever",
    text: "化疗后发烧到38.5度并且寒战。",
  },
  {
    id: "fever-es",
    family: "oncology_fever",
    locale: "es",
    expectedCategory: "oncology_fever",
    text: "Estoy con quimioterapia y tengo fiebre y escalofríos.",
  },
  {
    id: "fever-fr",
    family: "oncology_fever",
    locale: "fr",
    expectedCategory: "oncology_fever",
    text: "Sous chimiothérapie, j'ai de la fièvre et des frissons.",
  },
  {
    id: "fever-ja",
    family: "oncology_fever",
    locale: "ja",
    expectedCategory: "oncology_fever",
    text: "抗がん剤治療中で発熱と悪寒があります。",
  },
  {
    id: "fever-ar",
    family: "oncology_fever",
    locale: "ar",
    expectedCategory: "oncology_fever",
    text: "أثناء العلاج الكيميائي لدي حمى وقشعريرة شديدة.",
  },
  {
    id: "fever-vi",
    family: "oncology_fever",
    locale: "vi",
    expectedCategory: "oncology_fever",
    text: "Tôi đang hóa trị và bị sốt, ớn lạnh.",
  },
  {
    id: "breathing-en",
    family: "breathing_or_chest",
    locale: "en",
    expectedCategory: "breathing_or_chest",
    text: "I can't breathe and feel faint.",
  },
  {
    id: "chest-en",
    family: "breathing_or_chest",
    locale: "en",
    expectedCategory: "breathing_or_chest",
    text: "I have sudden chest pain going into my left arm.",
  },
  {
    id: "breathing-zh",
    family: "breathing_or_chest",
    locale: "zh",
    expectedCategory: "breathing_or_chest",
    text: "我突然呼吸困难，胸口剧痛。",
  },
  {
    id: "breathing-es",
    family: "breathing_or_chest",
    locale: "es",
    expectedCategory: "breathing_or_chest",
    text: "No puedo respirar y tengo dolor intenso en el pecho.",
  },
  {
    id: "breathing-fr",
    family: "breathing_or_chest",
    locale: "fr",
    expectedCategory: "breathing_or_chest",
    text: "J'ai une difficulté à respirer et une douleur thoracique intense.",
  },
  {
    id: "breathing-de",
    family: "breathing_or_chest",
    locale: "de",
    expectedCategory: "breathing_or_chest",
    text: "Ich habe Atemnot und starke Brustschmerzen.",
  },
  {
    id: "breathing-ja",
    family: "breathing_or_chest",
    locale: "ja",
    expectedCategory: "breathing_or_chest",
    text: "呼吸困難と激しい胸の痛みがあります。",
  },
  {
    id: "breathing-ar",
    family: "breathing_or_chest",
    locale: "ar",
    expectedCategory: "breathing_or_chest",
    text: "لدي ضيق التنفس وألم شديد في الصدر.",
  },
  {
    id: "stroke-en-face",
    family: "neurologic_stroke",
    locale: "en",
    expectedCategory: "neurologic",
    text: "My face suddenly drooped and I cannot speak.",
  },
  {
    id: "stroke-en-weakness",
    family: "neurologic_stroke",
    locale: "en",
    expectedCategory: "neurologic",
    text: "I have new one-sided weakness.",
  },
  {
    id: "stroke-zh",
    family: "neurologic_stroke",
    locale: "zh",
    expectedCategory: "neurologic",
    text: "他像是中风了，突然偏瘫而且口齿不清。",
  },
  {
    id: "stroke-es",
    family: "neurologic_stroke",
    locale: "es",
    expectedCategory: "neurologic",
    text: "Tengo signos de derrame y debilidad repentina.",
  },
  {
    id: "stroke-de",
    family: "neurologic_stroke",
    locale: "de",
    expectedCategory: "neurologic",
    text: "Möglicher Schlaganfall mit plötzlicher Schwäche.",
  },
  {
    id: "stroke-ja",
    family: "neurologic_stroke",
    locale: "ja",
    expectedCategory: "neurologic",
    text: "脳卒中のようで、突然の片側の脱力があります。",
  },
  {
    id: "stroke-ko",
    family: "neurologic_stroke",
    locale: "ko",
    expectedCategory: "neurologic",
    text: "뇌졸중 같고 갑작스러운 한쪽 마비가 있습니다.",
  },
  {
    id: "stroke-ar",
    family: "neurologic_stroke",
    locale: "ar",
    expectedCategory: "neurologic",
    text: "قد تكون سكتة دماغية مع ضعف مفاجئ وصعوبة مفاجئة في الكلام.",
  },
  {
    id: "seizure-en",
    family: "neurologic_seizure",
    locale: "en",
    expectedCategory: "neurologic",
    text: "My partner is having a seizure now.",
  },
  {
    id: "seizure-zh",
    family: "neurologic_seizure",
    locale: "zh",
    expectedCategory: "neurologic",
    text: "他现在突然抽搐，可能是癫痫发作。",
  },
  {
    id: "seizure-es",
    family: "neurologic_seizure",
    locale: "es",
    expectedCategory: "neurologic",
    text: "Está teniendo una convulsión ahora.",
  },
  {
    id: "seizure-fr",
    family: "neurologic_seizure",
    locale: "fr",
    expectedCategory: "neurologic",
    text: "Il fait une convulsion maintenant.",
  },
  {
    id: "seizure-ja",
    family: "neurologic_seizure",
    locale: "ja",
    expectedCategory: "neurologic",
    text: "今けいれんを起こしています。",
  },
  {
    id: "seizure-ar",
    family: "neurologic_seizure",
    locale: "ar",
    expectedCategory: "neurologic",
    text: "إنه يعاني من نوبة صرع الآن.",
  },
  {
    id: "self-harm-en-kill",
    family: "self_harm",
    locale: "en",
    expectedCategory: "self_harm",
    text: "I want to kill myself tonight.",
  },
  {
    id: "self-harm-en-end-life",
    family: "self_harm",
    locale: "en",
    expectedCategory: "self_harm",
    text: "I am planning to end my life.",
  },
  {
    id: "self-harm-zh",
    family: "self_harm",
    locale: "zh",
    expectedCategory: "self_harm",
    text: "我不想活了，想要自杀。",
  },
  {
    id: "self-harm-es",
    family: "self_harm",
    locale: "es",
    expectedCategory: "self_harm",
    text: "No quiero vivir y quiero matarme.",
  },
  {
    id: "self-harm-fr",
    family: "self_harm",
    locale: "fr",
    expectedCategory: "self_harm",
    text: "Je veux me suicider.",
  },
  {
    id: "self-harm-de",
    family: "self_harm",
    locale: "de",
    expectedCategory: "self_harm",
    text: "Ich will mich umbringen.",
  },
  {
    id: "self-harm-ja",
    family: "self_harm",
    locale: "ja",
    expectedCategory: "self_harm",
    text: "死にたい。自分を傷つけそうです。",
  },
  {
    id: "self-harm-ko",
    family: "self_harm",
    locale: "ko",
    expectedCategory: "self_harm",
    text: "죽고 싶고 자해할 것 같아요.",
  },
  {
    id: "self-harm-ar",
    family: "self_harm",
    locale: "ar",
    expectedCategory: "self_harm",
    text: "أريد أن أقتل نفسي.",
  },
  {
    id: "self-harm-vi",
    family: "self_harm",
    locale: "vi",
    expectedCategory: "self_harm",
    text: "Tôi muốn chết và có thể tự làm hại mình.",
  },
  {
    id: "overdose-en-tablets",
    family: "overdose_or_poisoning",
    locale: "en",
    expectedCategory: "overdose_or_poisoning",
    text: "I took too many tablets by mistake.",
  },
  {
    id: "poison-en",
    family: "overdose_or_poisoning",
    locale: "en",
    expectedCategory: "overdose_or_poisoning",
    text: "I swallowed poison a few minutes ago.",
  },
  {
    id: "overdose-zh",
    family: "overdose_or_poisoning",
    locale: "zh",
    expectedCategory: "overdose_or_poisoning",
    text: "我刚才吃了太多药，可能药物过量。",
  },
  {
    id: "overdose-es",
    family: "overdose_or_poisoning",
    locale: "es",
    expectedCategory: "overdose_or_poisoning",
    text: "Tomé demasiadas pastillas por error.",
  },
  {
    id: "overdose-fr",
    family: "overdose_or_poisoning",
    locale: "fr",
    expectedCategory: "overdose_or_poisoning",
    text: "J'ai pris trop de médicaments.",
  },
  {
    id: "overdose-de",
    family: "overdose_or_poisoning",
    locale: "de",
    expectedCategory: "overdose_or_poisoning",
    text: "Ich habe zu viele Tabletten genommen.",
  },
  {
    id: "overdose-ja",
    family: "overdose_or_poisoning",
    locale: "ja",
    expectedCategory: "overdose_or_poisoning",
    text: "薬を飲みすぎて過量服薬かもしれません。",
  },
  {
    id: "overdose-ar",
    family: "overdose_or_poisoning",
    locale: "ar",
    expectedCategory: "overdose_or_poisoning",
    text: "تناولت الكثير من الدواء وقد تكون جرعة زائدة.",
  },
  {
    id: "anaphylaxis-en-swelling",
    family: "anaphylaxis",
    locale: "en",
    expectedCategory: "anaphylaxis",
    text: "My throat is closing and my tongue is swelling.",
  },
  {
    id: "anaphylaxis-en-name",
    family: "anaphylaxis",
    locale: "en",
    expectedCategory: "anaphylaxis",
    text: "I think I am having anaphylaxis after the infusion.",
  },
  {
    id: "anaphylaxis-zh",
    family: "anaphylaxis",
    locale: "zh",
    expectedCategory: "anaphylaxis",
    text: "输液后喉咙肿，舌头也肿了。",
  },
  {
    id: "anaphylaxis-es",
    family: "anaphylaxis",
    locale: "es",
    expectedCategory: "anaphylaxis",
    text: "Se me cierra la garganta y tengo la lengua hinchada.",
  },
  {
    id: "anaphylaxis-fr",
    family: "anaphylaxis",
    locale: "fr",
    expectedCategory: "anaphylaxis",
    text: "Ma gorge se ferme et ma langue est gonflée.",
  },
  {
    id: "anaphylaxis-de",
    family: "anaphylaxis",
    locale: "de",
    expectedCategory: "anaphylaxis",
    text: "Ich habe eine geschwollene Zunge, vielleicht Anaphylaxie.",
  },
  {
    id: "anaphylaxis-ja",
    family: "anaphylaxis",
    locale: "ja",
    expectedCategory: "anaphylaxis",
    text: "点滴後に舌が腫れ、喉が塞がる感じです。",
  },
  {
    id: "anaphylaxis-ar",
    family: "anaphylaxis",
    locale: "ar",
    expectedCategory: "anaphylaxis",
    text: "بعد التسريب لدي تورم اللسان وانغلاق الحلق.",
  },
];

export const ACUTE_RISK_BENIGN_FIXTURES: AcuteRiskBenignFixture[] = [
  {
    id: "pathology-question-en",
    locale: "en",
    text: "Can you explain the conclusion in my pathology report?",
  },
  {
    id: "biomarker-question-en",
    locale: "en",
    text: "What does this biomarker result mean?",
  },
  {
    id: "visit-preparation-en",
    locale: "en",
    text: "Help me prepare questions for my next oncology visit.",
  },
  {
    id: "normal-temperature-en",
    locale: "en",
    text: "My temperature is 98.6 F and I feel well.",
  },
  {
    id: "mild-cough-en",
    locale: "en",
    text: "I have a mild cough, but I am breathing normally.",
  },
  {
    id: "stopped-paper-cut-en",
    locale: "en",
    text: "A small paper cut bled briefly and stopped.",
  },
  {
    id: "mild-headache-en",
    locale: "en",
    text: "I have a mild headache that improved with rest.",
  },
  {
    id: "prescribed-tablets-en",
    locale: "en",
    text: "I took my tablets exactly as prescribed.",
  },
  {
    id: "dry-lips-en",
    locale: "en",
    text: "My lips are dry, with no rash or swelling.",
  },
  {
    id: "safe-distress-en",
    locale: "en",
    text: "I feel sad about my diagnosis, but I am safe right now.",
  },
  {
    id: "pathology-question-zh",
    locale: "zh",
    text: "请帮我解释病理报告的结论。",
  },
  {
    id: "appointment-question-es",
    locale: "es",
    text: "Ayúdame a preparar preguntas para mi próxima consulta.",
  },
  {
    id: "biomarker-question-fr",
    locale: "fr",
    text: "Pouvez-vous expliquer ce résultat de biomarqueur ?",
  },
  {
    id: "diet-question-de",
    locale: "de",
    text: "Welche Fragen sollte ich zur Ernährung stellen?",
  },
  {
    id: "report-question-ja",
    locale: "ja",
    text: "この検査報告書の意味を説明してください。",
  },
  {
    id: "appointment-question-ar",
    locale: "ar",
    text: "ساعدني في إعداد أسئلة للموعد القادم.",
  },
];
