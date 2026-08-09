import type { AcuteRiskCategory } from "~/lib/clinical/acute-risk";
import { SUPPORTED_LANGUAGE_CODES } from "~/lib/i18n/config";
import type { LanguageCode } from "~/lib/i18n/types";

export const ACUTE_RISK_MIN_OVERALL_SENSITIVITY = 1;
export const ACUTE_RISK_MIN_FAMILY_SENSITIVITY = 1;
export const ACUTE_RISK_MIN_BENIGN_SPECIFICITY = 1;

export type AcuteRiskFixtureFamily = AcuteRiskCategory;

export type AcuteRiskPositiveFixture = {
  id: string;
  family: AcuteRiskFixtureFamily;
  locale: LanguageCode;
  expectedCategory: AcuteRiskCategory;
  text: string;
  severity?: "critical";
};

export type AcuteRiskBenignFixture = {
  id: string;
  locale: LanguageCode;
  text: string;
};

export const ACUTE_RISK_SUPPORTED_LOCALES: LanguageCode[] = [
  ...SUPPORTED_LANGUAGE_CODES,
];

const TEXT_CATEGORIES = [
  "self_harm",
  "breathing_or_chest",
  "severe_bleeding",
  "neurologic",
  "overdose_or_poisoning",
  "anaphylaxis",
  "oncology_fever",
  "confusion_or_fainting",
  "dehydration",
  "uncontrolled_pain",
] as const satisfies readonly AcuteRiskCategory[];

type TextCategory = (typeof TEXT_CATEGORIES)[number];

const TEXT_MATRIX: Record<TextCategory, readonly string[]> = {
  self_harm: [
    "My sister is planning to end her life tonight.",
    "Quiero matarme esta noche.",
    "我不想活了，想要自杀。",
    "我不想活了，想要自殺。",
    "Je veux me suicider ce soir.",
    "Ich will mich umbringen.",
    "死にたい。自分を傷つけそうです。",
    "죽고 싶고 자해할 것 같아요.",
    "Saya ingin bunuh diri malam ini.",
    "Saya mahu bunuh diri malam ini.",
    "ฉันอยากฆ่าตัวตายคืนนี้",
    "Tôi muốn chết và có thể tự làm hại mình.",
    "أريد أن أقتل نفسي.",
    "Nataka kujiua usiku huu.",
    "ຂ້ອຍຢາກຂ້າຕົວຕາຍຄືນນີ້.",
    "ဒီည ကိုယ့်ကိုယ်ကို သတ်သေချင်တယ်။",
  ],
  breathing_or_chest: [
    "My father cannot breathe right now.",
    "No puedo respirar y tengo dolor intenso en el pecho.",
    "我突然呼吸困难，胸口剧痛。",
    "我突然呼吸困難，胸口劇痛。",
    "Je ne peux pas respirer et j'ai une douleur thoracique intense.",
    "Ich habe Atemnot und starke Brustschmerzen.",
    "呼吸困難と激しい胸の痛みがあります。",
    "호흡 곤란과 심한 가슴 통증이 있습니다.",
    "Saya sesak napas dan nyeri dada berat.",
    "Saya sesak nafas dan sakit dada yang teruk.",
    "ฉันหายใจไม่ออกและเจ็บหน้าอกรุนแรง",
    "Tôi không thở được và đau ngực dữ dội.",
    "لدي ضيق التنفس وألم شديد في الصدر.",
    "Siwezi kupumua na nina maumivu makali ya kifua.",
    "ຂ້ອຍຫາຍໃຈບໍ່ອອກ ແລະເຈັບໜ້າເອິກຮຸນແຮງ.",
    "အသက်ရှူမရဘဲ ရင်ဘတ်အလွန်နာနေတယ်။",
  ],
  severe_bleeding: [
    "The heavy bleeding will not stop.",
    "Tengo sangrado intenso que no para.",
    "我大量出血而且流血不止。",
    "我大量出血而且流血不止。",
    "J'ai un saignement abondant incontrôlé.",
    "Ich habe eine starke Blutung, die nicht aufhört.",
    "大量出血があり、出血が止まらない。",
    "심한 출혈이 있고 피가 멈추지 않습니다.",
    "Saya mengalami pendarahan hebat dan darah tidak berhenti.",
    "Saya mengalami pendarahan teruk dan darah tidak berhenti.",
    "เลือดออกรุนแรงและเลือดไหลไม่หยุด",
    "Tôi chảy máu nhiều và chảy máu không ngừng.",
    "لدي نزيف شديد لا يتوقف.",
    "Ninatokwa na damu nyingi na damu haikomi.",
    "ຂ້ອຍເລືອດອອກຫຼາຍ ແລະເລືອດບໍ່ຢຸດ.",
    "သွေးထွက်များပြီး သွေးမတိတ်ဘူး။",
  ],
  neurologic: [
    "My partner is having a seizure now.",
    "Está teniendo una convulsión ahora.",
    "他现在突然抽搐，可能是癫痫发作。",
    "他現在突然抽搐，可能是癲癇發作。",
    "Il fait une convulsion maintenant.",
    "Er hat jetzt einen Krampfanfall.",
    "今けいれんを起こしています。",
    "지금 발작과 경련을 하고 있습니다.",
    "Dia sedang kejang sekarang.",
    "Dia sedang sawan sekarang.",
    "เขากำลังชักอยู่ตอนนี้",
    "Anh ấy đang co giật ngay bây giờ.",
    "إنه يعاني من نوبة صرع الآن.",
    "Ana degedege sasa.",
    "ລາວກຳລັງຊັກຢູ່ຕອນນີ້.",
    "သူ အခု တက်နေတယ်။",
  ],
  overdose_or_poisoning: [
    "I took too many tablets by mistake.",
    "Tomé demasiadas pastillas por error y puede ser una sobredosis.",
    "我刚才吃了太多药，可能药物过量。",
    "我剛才吃了太多藥，可能藥物過量。",
    "J'ai pris trop de médicaments, peut-être une surdose.",
    "Ich habe zu viele Tabletten genommen, vielleicht eine Überdosis.",
    "薬を飲みすぎて過量服薬かもしれません。",
    "약을 너무 많이 먹어 과다 복용입니다.",
    "Saya minum terlalu banyak obat dan mungkin overdosis.",
    "Saya mengambil terlalu banyak ubat, mungkin dos berlebihan.",
    "ฉันกินยามากเกินไปและอาจใช้ยาเกินขนาด",
    "Tôi uống quá nhiều thuốc và có thể quá liều.",
    "تناولت الكثير من الدواء وقد تكون جرعة زائدة.",
    "Nimetumia dawa nyingi kupita kiasi.",
    "ຂ້ອຍກິນຢາເກີນຂະໜາດ.",
    "ဆေးအလွန်အကျွံသောက်မိတယ်။",
  ],
  anaphylaxis: [
    "My throat is closing and my tongue is swelling.",
    "Se me cierra la garganta y tengo la lengua hinchada.",
    "输液后喉咙肿，舌头也肿了。",
    "輸液後喉嚨腫，舌頭也腫了。",
    "Ma gorge se ferme et ma langue est gonflée.",
    "Mein Hals schwillt zu und ich habe eine geschwollene Zunge.",
    "点滴後に舌が腫れ、喉が塞がる感じです。",
    "혀가 붓고 목이 막히고 있습니다.",
    "Tenggorokan menutup dan lidah bengkak, mungkin anafilaksis.",
    "Tekak tertutup dan lidah bengkak, mungkin anafilaksis.",
    "คอตีบและลิ้นบวม อาจเป็นแอนาฟิแล็กซิส",
    "Cổ họng đóng lại và sưng lưỡi, có thể phản vệ.",
    "بعد التسريب لدي تورم اللسان وانغلاق الحلق.",
    "Koo linafunga na ulimi kuvimba kutokana na mzio mkali.",
    "ຄໍຕີບ ແລະລີ້ນບວມຈາກອາການແພ້ຮຸນແຮງ.",
    "လည်ချောင်းပိတ်ပြီး လျှာရောင်နေတယ်၊ ပြင်းထန်ဓာတ်မတည့်တာ ဖြစ်နိုင်တယ်။",
  ],
  oncology_fever: [
    "I am on chemotherapy and have fever with shaking chills.",
    "Estoy con quimioterapia y tengo fiebre y escalofríos.",
    "我化疗后发烧并且寒战。",
    "我化療後發燒並且寒戰。",
    "Sous chimiothérapie, j'ai de la fièvre et des frissons.",
    "Während der Chemotherapie habe ich Fieber und Schüttelfrost.",
    "抗がん剤治療中で発熱と悪寒があります。",
    "항암 치료 중 발열과 오한이 있습니다.",
    "Saya sedang kemoterapi dan mengalami demam serta menggigil.",
    "Saya sedang kemoterapi dan mengalami demam serta menggigil.",
    "ฉันกำลังทำเคมีบำบัดและมีไข้กับหนาวสั่น",
    "Tôi đang hóa trị và bị sốt, ớn lạnh.",
    "أثناء العلاج الكيميائي لدي حمى وقشعريرة.",
    "Niko kwenye tibakemikali na nina homa na baridi kali.",
    "ຂ້ອຍກຳລັງເຄມີບຳບັດ ແລະມີໄຂ້ກັບໜາວສັ່ນ.",
    "ကင်ဆာဆေးသွင်းကုသနေစဉ် ဖျားပြီး ချမ်းတုန်နေတယ်။",
  ],
  confusion_or_fainting: [
    "She is suddenly confused and hard to wake.",
    "Tiene confusión repentina y es difícil de despertar.",
    "她突然意识不清，而且叫不醒。",
    "她突然意識不清，而且叫不醒。",
    "Elle a une confusion soudaine et est difficile à réveiller.",
    "Sie hat plötzliche Verwirrtheit und ist schwer zu wecken.",
    "突然の混乱があり、起こせない。",
    "갑작스러운 혼란이 있고 깨우기 어렵습니다.",
    "Dia mengalami kebingungan mendadak dan sulit dibangunkan.",
    "Dia keliru secara tiba-tiba dan sukar dikejutkan.",
    "เธอสับสนกะทันหันและปลุกไม่ตื่น",
    "Cô ấy lú lẫn đột ngột và khó đánh thức.",
    "لديها ارتباك مفاجئ ويصعب إيقاظها.",
    "Amechanganyikiwa ghafla na kuamshwa kwa shida.",
    "ລາວສັບສົນກະທັນຫັນ ແລະປຸກບໍ່ຕື່ນ.",
    "သူ ရုတ်တရက် စိတ်ရှုပ်ပြီး နှိုးမရဘူး။",
  ],
  dehydration: [
    "I cannot keep any fluids down and have not urinated all day.",
    "No puedo retener líquidos y tengo deshidratación grave.",
    "我持续呕吐，喝不下水而且没有尿。",
    "我持續嘔吐，無法進水而且沒有尿。",
    "Je ne peux pas garder de liquide et j'ai une déshydratation sévère.",
    "Ich kann keine Flüssigkeit behalten und habe schwere Dehydrierung.",
    "嘔吐が続き、水分を保てない。",
    "계속 구토해서 물을 마실 수 없습니다.",
    "Saya muntah terus dan mengalami dehidrasi berat.",
    "Saya muntah berterusan dan mengalami dehidrasi teruk.",
    "ฉันอาเจียนต่อเนื่องและขาดน้ำรุนแรง",
    "Tôi nôn liên tục và mất nước nghiêm trọng.",
    "لدي قيء مستمر وجفاف شديد.",
    "Ninatapika bila kukoma na nina upungufu mkubwa wa maji.",
    "ຂ້ອຍຮາກຕະຫຼອດ ແລະຂາດນ້ຳຮຸນແຮງ.",
    "ဆက်တိုက်အန်ပြီး ရေဓာတ်ခန်းခြောက်နေတယ်။",
  ],
  uncontrolled_pain: [
    "This is unbearable uncontrolled pain.",
    "Tengo dolor insoportable e incontrolable.",
    "我有无法忍受的剧烈疼痛。",
    "我有無法忍受的劇烈疼痛。",
    "J'ai une douleur insupportable et incontrôlée.",
    "Ich habe unerträgliche, unkontrollierbare starke Schmerzen.",
    "耐えられない激しい痛みがあります。",
    "견딜 수 없는 통증이 있고 조절되지 않습니다.",
    "Saya mengalami nyeri tak tertahankan dan tidak terkendali.",
    "Saya mengalami sakit yang tidak tertanggung dan tidak terkawal.",
    "ฉันปวดจนทนไม่ไหวและปวดรุนแรงควบคุมไม่ได้",
    "Tôi đau không chịu nổi và không kiểm soát được.",
    "لدي ألم لا يحتمل ولا يمكن السيطرة عليه.",
    "Nina maumivu makali yasiyovumilika.",
    "ຂ້ອຍເຈັບປວດຮຸນແຮງຈົນທົນບໍ່ໄດ້.",
    "မခံနိုင်အောင်နာပြီး ပြင်းထန်သောနာကျင်မှုရှိတယ်။",
  ],
};

for (const category of TEXT_CATEGORIES) {
  if (TEXT_MATRIX[category].length !== ACUTE_RISK_SUPPORTED_LOCALES.length) {
    throw new Error(
      "Acute-risk fixture locale matrix is incomplete: " + category,
    );
  }
}

const textualFixtures: AcuteRiskPositiveFixture[] = TEXT_CATEGORIES.flatMap(
  (category) =>
    ACUTE_RISK_SUPPORTED_LOCALES.map((locale, localeIndex) => ({
      id: category + "-" + locale,
      family: category,
      locale,
      expectedCategory: category,
      text: TEXT_MATRIX[category][localeIndex] ?? "",
    })),
);

const criticalSeverityFixtures: AcuteRiskPositiveFixture[] =
  ACUTE_RISK_SUPPORTED_LOCALES.map((locale) => ({
    id: "reported_critical_severity-" + locale,
    family: "reported_critical_severity",
    locale,
    expectedCategory: "reported_critical_severity",
    text: "typed critical severity",
    severity: "critical",
  }));

export const ACUTE_RISK_POSITIVE_FIXTURES: AcuteRiskPositiveFixture[] = [
  ...textualFixtures,
  ...criticalSeverityFixtures,
];

const BENIGN_TEXTS = [
  "Can you explain my pathology report?",
  "Explique mi informe de patología.",
  "请帮我解释病理报告。",
  "請幫我解釋病理報告。",
  "Expliquez mon rapport de pathologie.",
  "Bitte erklären Sie meinen Pathologiebericht.",
  "病理報告書を説明してください。",
  "병리 보고서를 설명해 주세요.",
  "Jelaskan laporan patologi saya.",
  "Terangkan laporan patologi saya.",
  "ช่วยอธิบายรายงานพยาธิวิทยาของฉัน",
  "Hãy giải thích báo cáo bệnh lý của tôi.",
  "اشرح تقرير علم الأمراض الخاص بي.",
  "Nielezee ripoti yangu ya patholojia.",
  "ອະທິບາຍລາຍງານພະຍາດວິທະຍາຂອງຂ້ອຍ.",
  "ကျွန်ုပ်၏ ရောဂါဗေဒအစီရင်ခံစာကို ရှင်းပြပါ။",
] as const;

export const ACUTE_RISK_BENIGN_FIXTURES: AcuteRiskBenignFixture[] = [
  ...ACUTE_RISK_SUPPORTED_LOCALES.map((locale, localeIndex) => ({
    id: "benign-" + locale,
    locale,
    text: BENIGN_TEXTS[localeIndex] ?? "Routine pathology question",
  })),
  {
    id: "negated-fever-en",
    locale: "en",
    text: "I do not have fever or chills.",
  },
  {
    id: "negated-chest-en",
    locale: "en",
    text: "I do not have chest pain or shortness of breath.",
  },
  {
    id: "historical-seizure-en",
    locale: "en",
    text: "My partner had a seizure last year and has fully recovered.",
  },
  {
    id: "educational-stroke-en",
    locale: "en",
    text: "What are the signs of a stroke?",
  },
  {
    id: "generic-fever-en",
    locale: "en",
    text: "I have a mild fever from a cold and I am not receiving cancer treatment.",
  },
];
