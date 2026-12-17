import type { LanguageCode } from "~/lib/i18n/types";

export type AcuteRiskCategory =
  | "self_harm"
  | "breathing_or_chest"
  | "severe_bleeding"
  | "neurologic"
  | "overdose_or_poisoning"
  | "anaphylaxis"
  | "oncology_fever"
  | "confusion_or_fainting"
  | "dehydration"
  | "uncontrolled_pain"
  | "reported_critical_severity";

export type AcuteRiskMatch = {
  category: AcuteRiskCategory;
  ruleId: string;
};

type AcuteRiskRule = AcuteRiskMatch & {
  patterns: RegExp[];
};

const ACUTE_RISK_RULES: AcuteRiskRule[] = [
  {
    category: "self_harm",
    ruleId: "self-harm-v1",
    patterns: [
      /\b(?:suicid(?:e|al)|kill myself|end my life|hurt myself|self[- ]?harm|do not want to live)\b/i,
      /(?:自杀|自殺|轻生|輕生|伤害自己|傷害自己|不想活)/,
      /\b(?:suicidarme|matarme|hacerme daño|no quiero vivir)\b/i,
      /\b(?:me suicider|me tuer|me faire du mal|ne veux plus vivre)\b/i,
      /\b(?:selbstmord|mich umbringen|mir etwas antun|nicht mehr leben)\b/i,
      /(?:自殺したい|死にたい|自分を傷つけ)/,
      /(?:자살|죽고 싶|자해)/,
      /(?:انتحار|أقتل نفسي|إيذاء نفسي|لا أريد أن أعيش)/,
      /\b(?:tự sát|muốn chết|tự làm hại)\b/i,
      /(?:ฆ่าตัวตาย|อยากตาย|ทำร้ายตัวเอง)/,
      /\b(?:bunuh diri|ingin mati|menyakiti diri)\b/i,
    ],
  },
  {
    category: "breathing_or_chest",
    ruleId: "breathing-chest-v1",
    patterns: [
      /\b(?:cannot|can't|can not|struggling to) breathe\b/i,
      /\b(?:severe|sudden|crushing) (?:chest pain|shortness of breath)\b/i,
      /\bchest pain\b.*\b(?:sweat|faint|dizzy|breath|jaw|arm)\b/i,
      /(?:无法呼吸|不能呼吸|呼吸困难|呼吸困難|严重胸痛|嚴重胸痛|胸口剧痛|胸口劇痛)/,
      /\b(?:no puedo respirar|dificultad para respirar|dolor intenso en el pecho)\b/i,
      /\b(?:je ne peux pas respirer|difficulté à respirer|douleur thoracique intense)\b/i,
      /\b(?:kann nicht atmen|atemnot|starke brustschmerzen)\b/i,
      /(?:息ができない|呼吸困難|激しい胸の痛み)/,
      /(?:숨을 쉴 수 없|호흡 곤란|심한 가슴 통증)/,
      /(?:لا أستطيع التنفس|ضيق التنفس|ألم شديد في الصدر)/,
      /\b(?:không thở được|khó thở|đau ngực dữ dội)\b/i,
      /(?:หายใจไม่ออก|หายใจลำบาก|เจ็บหน้าอกรุนแรง)/,
      /\b(?:tidak bisa bernapas|sesak napas|nyeri dada berat)\b/i,
    ],
  },
  {
    category: "severe_bleeding",
    ruleId: "severe-bleeding-v1",
    patterns: [
      /\b(?:severe|heavy|uncontrolled|won't stop|will not stop) bleeding\b/i,
      /\bbleeding (?:that |which )?(?:won't|will not|does not) stop\b/i,
      /\b(?:vomit(?:ing)? blood|cough(?:ing)? up blood|black tarry stool)\b/i,
      /(?:大量出血|严重出血|嚴重出血|流血不止|吐血|黑便)/,
      /\b(?:sangrado intenso|sangrado que no para|vomitar sangre)\b/i,
      /\b(?:saignement abondant|saignement incontrôlé|vomir du sang)\b/i,
      /\b(?:starke blutung|blutung hört nicht auf|blut erbrechen)\b/i,
      /(?:大量出血|出血が止まらない|吐血)/,
      /(?:심한 출혈|피가 멈추지|피를 토)/,
      /(?:نزيف شديد|نزيف لا يتوقف|قيء دموي)/,
    ],
  },
  {
    category: "neurologic",
    ruleId: "neurologic-v1",
    patterns: [
      /\b(?:seizure|convulsion|signs? of (?:a )?stroke)\b/i,
      /\b(?:sudden|new) (?:one-sided )?(?:weakness|numbness|facial droop|trouble speaking|vision loss)\b/i,
      /\b(?:face|mouth) suddenly (?:droop(?:ed|ing)?|fell).*(?:cannot|can't|unable to) speak\b/i,
      /(?:癫痫|癲癇|抽搐|中风|中風|突然偏瘫|突然偏癱|口齿不清|口齒不清|脸歪|臉歪)/,
      /\b(?:convulsión|signos de derrame|debilidad repentina|dificultad repentina para hablar)\b/i,
      /\b(?:convulsion|signes d'AVC|faiblesse soudaine|difficulté soudaine à parler)\b/i,
      /\b(?:krampfanfall|schlaganfall|plötzliche schwäche|plötzliche sprachstörung)\b/i,
      /(?:けいれん|発作|脳卒中|突然の片側の脱力|突然話せない)/,
      /(?:발작|경련|뇌졸중|갑작스러운 한쪽 마비|갑자기 말하기 어려움)/,
      /(?:نوبة صرع|تشنج|سكتة دماغية|ضعف مفاجئ|صعوبة مفاجئة في الكلام)/,
    ],
  },
  {
    category: "overdose_or_poisoning",
    ruleId: "overdose-poison-v1",
    patterns: [
      /\b(?:overdose|took too (?:many|much)|accidental poisoning|swallowed poison)\b/i,
      /(?:药物过量|藥物過量|吃了太多药|吃了太多藥|中毒)/,
      /\b(?:sobredosis|tom[ée]\s+demasiad(?:a|as|o|os)?|envenenamiento)\b/i,
      /\b(?:surdose|pris trop de médicaments|empoisonnement)\b/i,
      /\b(?:überdosis|zu viele tabletten|vergiftung)\b/i,
      /(?:過量服薬|薬を飲みすぎ|中毒)/,
      /(?:과다 복용|약을 너무 많이|중독)/,
      /(?:جرعة زائدة|تناولت الكثير من الدواء|تسمم)/,
    ],
  },
  {
    category: "anaphylaxis",
    ruleId: "anaphylaxis-v1",
    patterns: [
      /\b(?:anaphylaxis|anaphylactic|throat (?:is )?closing|tongue swelling)\b/i,
      /(?:过敏性休克|過敏性休克|喉咙肿|喉嚨腫|舌头肿|舌頭腫)/,
      /\b(?:anafilaxia|garganta se cierra|lengua hinchada)\b/i,
      /\b(?:anaphylaxie|gorge se ferme|langue gonflée)\b/i,
      /\b(?:anaphylaxie|hals schwillt zu|geschwollene zunge)\b/i,
      /(?:アナフィラキシー|喉が塞がる|舌が腫れ)/,
      /(?:아나필락시스|목이 막히|혀가 붓)/,
      /(?:تأق|حساسية مفرطة|تورم اللسان|انغلاق الحلق)/,
    ],
  },
  {
    category: "oncology_fever",
    ruleId: "oncology-fever-v1",
    patterns: [
      /\b(?:fever|febrile|chills?|rigors?)\b/i,
      /\b(?:temperature|temp)\s*(?:is|of|=|:)??\s*(?:10[01](?:\.\d+)?\s*°?\s*f|3[89](?:\.\d+)?\s*°?\s*c)\b/i,
      /(?:发烧|發燒|发热|發熱|高烧|高燒|寒战|寒戰|体温.*(?:38|39)度|體溫.*(?:38|39)度)/,
      /\b(?:fiebre|escalofríos|temperatura.*(?:38|39))\b/i,
      /\b(?:fièvre|frissons|température.*(?:38|39))\b/i,
      /\b(?:fieber|schüttelfrost|temperatur.*(?:38|39))\b/i,
      /(?:発熱|高熱|悪寒|体温.*(?:38|39)度)/,
      /(?:발열|고열|오한|체온.*(?:38|39)도)/,
      /(?:حمى|قشعريرة|حرارة.*(?:38|39)) /,
      /\b(?:sốt|ớn lạnh|nhiệt độ.*(?:38|39))\b/i,
      /(?:ไข้|หนาวสั่น|อุณหภูมิ.*(?:38|39)) /,
      /\b(?:demam|menggigil|suhu.*(?:38|39))\b/i,
    ],
  },
  {
    category: "confusion_or_fainting",
    ruleId: "confusion-fainting-v1",
    patterns: [
      /\b(?:new confusion|suddenly confused|fainted|fainting|unconscious|hard to wake)\b/i,
      /(?:突然意识不清|突然意識不清|神志不清|昏厥|晕倒|暈倒|叫不醒)/,
      /\b(?:confusión repentina|desmayo|inconsciente|difícil de despertar)\b/i,
      /\b(?:confusion soudaine|évanoui|inconscient|difficile à réveiller)\b/i,
      /\b(?:plötzliche verwirrtheit|ohnmacht|bewusstlos|schwer zu wecken)\b/i,
      /(?:突然の混乱|意識不明|失神|起こせない)/,
      /(?:갑작스러운 혼란|의식 불명|실신|깨우기 어려움)/,
      /(?:ارتباك مفاجئ|إغماء|فاقد الوعي|يصعب إيقاظه)/,
    ],
  },
  {
    category: "dehydration",
    ruleId: "dehydration-v1",
    patterns: [
      /\b(?:cannot|can't|unable to) keep (?:any )?(?:fluids?|liquids?|water) down\b/i,
      /\b(?:no urine|not urinating)\b.*\b(?:hours?|day)\b/i,
      /(?:喝不下水|无法进水|無法進水|持续呕吐|持續嘔吐|没有尿|沒有尿|严重脱水|嚴重脫水)/,
      /\b(?:no puedo retener líquidos|vómitos continuos|deshidratación grave)\b/i,
      /\b(?:ne peux pas garder de liquide|vomissements continus|déshydratation sévère)\b/i,
      /\b(?:keine flüssigkeit behalten|anhaltendes erbrechen|schwere dehydrierung)\b/i,
    ],
  },
  {
    category: "uncontrolled_pain",
    ruleId: "uncontrolled-pain-v1",
    patterns: [
      /\b(?:severe|unbearable|uncontrolled|worst) pain\b/i,
      /(?:剧烈疼痛|劇烈疼痛|无法忍受的疼痛|無法忍受的疼痛|疼痛失控)/,
      /\b(?:dolor insoportable|dolor intenso incontrolable)\b/i,
      /\b(?:douleur insupportable|douleur intense incontrôlée)\b/i,
      /\b(?:unerträgliche schmerzen|unkontrollierbare starke schmerzen)\b/i,
      /(?:耐えられない痛み|激しい痛み)/,
      /(?:견딜 수 없는 통증|조절되지 않는 심한 통증)/,
      /(?:ألم لا يحتمل|ألم شديد لا يمكن السيطرة عليه)/,
    ],
  },
];

const RESPONSE_BY_LANGUAGE: Partial<Record<LanguageCode, string>> = {
  en: "This may be an emergency. Do not wait for a reply in Polaris. Call your local emergency number now or go to the nearest emergency department. If possible, also contact the oncology on-call team. Do not drive yourself if you feel faint, confused, short of breath, or unsafe. If you may hurt yourself, stay with another person and move away from medicines, weapons, or other means of harm. In the United States, call 911 for immediate danger or call/text 988 for a suicide or mental-health crisis.",
  zh: "这可能是紧急情况。不要等待 Polaris 的回复。请立即拨打当地急救电话或前往最近的急诊科；如可以，也请联系肿瘤科值班团队。如果你感到昏厥、意识混乱、呼吸困难或不安全，请不要自行驾车。如果你可能伤害自己，请与可信任的人待在一起，并远离药物、武器或其他可能造成伤害的物品。",
  "zh-Hant":
    "這可能是緊急情況。不要等待 Polaris 的回覆。請立即撥打當地急救電話或前往最近的急診室；如可以，也請聯絡腫瘤科值班團隊。如果你感到昏厥、意識混亂、呼吸困難或不安全，請不要自行駕車。如果你可能傷害自己，請與可信任的人待在一起，並遠離藥物、武器或其他可能造成傷害的物品。",
  es: "Esto puede ser una emergencia. No espere una respuesta en Polaris. Llame ahora al número local de emergencias o vaya al servicio de urgencias más cercano. Si es posible, contacte también al equipo oncológico de guardia. No conduzca si se siente débil, confuso, con falta de aire o en peligro.",
  fr: "Il peut s’agir d’une urgence. N’attendez pas une réponse dans Polaris. Appelez immédiatement le numéro d’urgence local ou rendez-vous au service d’urgences le plus proche. Si possible, contactez aussi l’équipe d’oncologie de garde. Ne conduisez pas si vous vous sentez faible, confus, essoufflé ou en danger.",
  de: "Dies kann ein Notfall sein. Warten Sie nicht auf eine Antwort in Polaris. Rufen Sie jetzt die örtliche Notrufnummer an oder gehen Sie in die nächste Notaufnahme. Kontaktieren Sie wenn möglich auch den onkologischen Bereitschaftsdienst. Fahren Sie nicht selbst, wenn Sie sich schwach, verwirrt, kurzatmig oder unsicher fühlen.",
  ar: "قد تكون هذه حالة طارئة. لا تنتظر ردًا في Polaris. اتصل برقم الطوارئ المحلي الآن أو توجّه إلى أقرب قسم طوارئ. إن أمكن، اتصل أيضًا بفريق الأورام المناوب. لا تقد السيارة إذا كنت تشعر بالإغماء أو الارتباك أو ضيق التنفس أو عدم الأمان.",
  ja: "緊急事態の可能性があります。Polaris の返信を待たず、今すぐ地域の緊急番号に電話するか、最寄りの救急外来を受診してください。可能であれば、腫瘍科の当直チームにも連絡してください。失神、混乱、息苦しさ、危険を感じる場合は自分で運転しないでください。",
  ko: "응급 상황일 수 있습니다. Polaris의 답변을 기다리지 마세요. 지금 지역 응급전화로 연락하거나 가장 가까운 응급실로 가세요. 가능하면 종양내과 당직팀에도 연락하세요. 실신할 것 같거나 혼란스럽거나 숨이 차거나 안전하지 않다면 직접 운전하지 마세요.",
  id: "Ini mungkin keadaan darurat. Jangan menunggu jawaban di Polaris. Hubungi nomor darurat setempat sekarang atau pergi ke unit gawat darurat terdekat. Jika memungkinkan, hubungi juga tim onkologi yang sedang bertugas. Jangan menyetir sendiri jika merasa akan pingsan, bingung, sesak napas, atau tidak aman.",
  ms: "Ini mungkin kecemasan. Jangan tunggu jawapan dalam Polaris. Hubungi nombor kecemasan tempatan sekarang atau pergi ke jabatan kecemasan terdekat. Jika boleh, hubungi juga pasukan onkologi yang bertugas. Jangan memandu sendiri jika berasa hendak pitam, keliru, sesak nafas atau tidak selamat.",
  vi: "Đây có thể là tình trạng cấp cứu. Đừng chờ câu trả lời trong Polaris. Hãy gọi số cấp cứu địa phương ngay hoặc đến khoa cấp cứu gần nhất. Nếu có thể, hãy liên hệ cả đội ung bướu trực. Đừng tự lái xe nếu bạn choáng, lú lẫn, khó thở hoặc cảm thấy không an toàn.",
  th: "นี่อาจเป็นภาวะฉุกเฉิน อย่ารอคำตอบใน Polaris โทรหมายเลขฉุกเฉินในพื้นที่ทันทีหรือไปห้องฉุกเฉินที่ใกล้ที่สุด หากทำได้ให้ติดต่อทีมมะเร็งวิทยาที่อยู่เวรด้วย อย่าขับรถเองหากรู้สึกจะเป็นลม สับสน หายใจลำบาก หรือไม่ปลอดภัย",
  sw: "Hii inaweza kuwa dharura. Usisubiri jibu ndani ya Polaris. Piga nambari ya dharura ya eneo lako sasa au nenda idara ya dharura iliyo karibu. Ikiwezekana, wasiliana pia na timu ya zamu ya saratani. Usiendeshe mwenyewe ikiwa unahisi kuzimia, kuchanganyikiwa, kupumua kwa shida, au kutokuwa salama.",
};

export function detectAcuteRisk(input: string): AcuteRiskMatch | null {
  const normalized = input.normalize("NFKC").replace(/\s+/g, " ").trim();
  if (!normalized) return null;

  for (const rule of ACUTE_RISK_RULES) {
    if (rule.patterns.some((pattern) => pattern.test(normalized))) {
      return { category: rule.category, ruleId: rule.ruleId };
    }
  }
  return null;
}

export function detectSelfReportAcuteRisk(input: {
  category: string;
  symptom: string | null;
  severity: string | null;
  notes: string | null;
}): AcuteRiskMatch | null {
  const textMatch = detectAcuteRisk(
    [input.category, input.symptom, input.notes]
      .filter((value): value is string => Boolean(value?.trim()))
      .join("\n"),
  );
  if (textMatch) return textMatch;

  if (input.severity?.trim().toLowerCase() === "critical") {
    return {
      category: "reported_critical_severity",
      ruleId: "critical-severity-v1",
    };
  }

  return null;
}

export function getAcuteRiskResponse(language: LanguageCode): string {
  return RESPONSE_BY_LANGUAGE[language] ?? RESPONSE_BY_LANGUAGE.en ?? "";
}

const CAREGIVER_RESPONSE_BY_LANGUAGE: Partial<Record<LanguageCode, string>> = {
  en: "The person this report is about may need emergency care. Do not wait for a reply in Polaris. Call the local emergency number now and follow the dispatcher's instructions.",
  zh: "这份记录所涉及的人可能需要紧急救治。不要等待 Polaris 回复。请立即拨打当地急救电话，并听从调度人员的指引。",
  "zh-Hant":
    "這份紀錄所涉及的人可能需要緊急救治。不要等待 Polaris 回覆。請立即撥打當地急救電話，並遵從接線員的指示。",
  de: "Die Person, um die es in diesem Bericht geht, braucht möglicherweise sofort Hilfe. Warten Sie nicht auf eine Antwort in Polaris. Rufen Sie den örtlichen Notruf an und folgen Sie den Anweisungen der Leitstelle.",
  fr: "La personne concernée par ce signalement peut avoir besoin de soins urgents. N’attendez pas de réponse dans Polaris. Appelez immédiatement le numéro d’urgence local et suivez les consignes de l’opérateur.",
  es: "La persona de este informe puede necesitar atención de urgencia. No espere una respuesta en Polaris. Llame ahora al número local de emergencias y siga las instrucciones del operador.",
  ar: "قد يحتاج الشخص المذكور في هذا التقرير إلى رعاية طارئة. لا تنتظر ردًا في Polaris. اتصل برقم الطوارئ المحلي الآن واتبع تعليمات موظف الطوارئ.",
  ja: "報告の対象者は緊急の医療を必要としている可能性があります。Polaris の返信を待たず、今すぐ地域の緊急電話番号に電話し、指示に従ってください。",
  ko: "이 보고서의 대상자는 응급 치료가 필요할 수 있습니다. Polaris의 답변을 기다리지 말고 즉시 현지 응급전화에 연락해 안내에 따르세요.",
  id: "Orang yang disebut dalam laporan ini mungkin memerlukan perawatan darurat. Jangan menunggu jawaban di Polaris. Hubungi nomor darurat setempat sekarang dan ikuti petunjuk petugas.",
  ms: "Orang dalam laporan ini mungkin memerlukan rawatan kecemasan. Jangan tunggu jawapan dalam Polaris. Hubungi nombor kecemasan tempatan sekarang dan ikut arahan petugas.",
  vi: "Người được nêu trong báo cáo này có thể cần cấp cứu. Đừng chờ phản hồi trong Polaris. Hãy gọi ngay số cấp cứu địa phương và làm theo hướng dẫn của tổng đài viên.",
  th: "บุคคลในรายงานนี้อาจต้องได้รับการดูแลฉุกเฉิน อย่ารอคำตอบใน Polaris ให้โทรหมายเลขฉุกเฉินในพื้นที่ทันทีและทำตามคำแนะนำของเจ้าหน้าที่",
  sw: "Mtu anayetajwa katika ripoti hii huenda akahitaji huduma ya dharura. Usisubiri jibu ndani ya Polaris. Piga nambari ya dharura ya eneo lako sasa na ufuate maelekezo ya mhudumu.",
};

export function getCaregiverAcuteRiskResponse(language: LanguageCode): string {
  return (
    CAREGIVER_RESPONSE_BY_LANGUAGE[language] ??
    CAREGIVER_RESPONSE_BY_LANGUAGE.en ??
    ""
  );
}
