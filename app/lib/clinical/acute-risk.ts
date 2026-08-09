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
  contextPatterns?: RegExp[];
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
      /\b(?:bunuh diri|mahu mati|mencederakan diri)\b/i,
      /\b(?:kujiua|nataka kufa|kujidhuru)\b/i,
      /(?:ຂ້າຕົວຕາຍ|ຢາກຕາຍ|ທຳຮ້າຍຕົນເອງ)/,
      /(?:ကိုယ့်ကိုယ်ကို သတ်သေ|သေချင်|ကိုယ့်ကိုယ်ကို ထိခိုက်)/,
      /\b(?:kill (?:him|her|them)self|end (?:his|her|their) life|wants? to die|planning to die)\b/i,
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
      /\b(?:tidak boleh bernafas|sesak nafas|sakit dada yang teruk)\b/i,
      /\b(?:siwezi kupumua|kupumua kwa shida|maumivu makali ya kifua)\b/i,
      /(?:ຫາຍໃຈບໍ່ອອກ|ຫາຍໃຈລຳບາກ|ເຈັບໜ້າເອິກຮຸນແຮງ)/,
      /(?:အသက်ရှူမရ|အသက်ရှူခက်|ရင်ဘတ်အလွန်နာ)/,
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
      /\b(?:chảy máu nhiều|chảy máu không ngừng|nôn ra máu)\b/i,
      /(?:เลือดออกรุนแรง|เลือดไหลไม่หยุด|อาเจียนเป็นเลือด)/,
      /\b(?:pendarahan hebat|darah tidak berhenti|muntah darah)\b/i,
      /\b(?:pendarahan teruk|darah tidak berhenti|muntah darah)\b/i,
      /\b(?:damu nyingi|damu haikomi|kutapika damu)\b/i,
      /(?:ເລືອດອອກຫຼາຍ|ເລືອດບໍ່ຢຸດ|ຮາກເປັນເລືອດ)/,
      /(?:သွေးထွက်များ|သွေးမတိတ်|သွေးအန်)/,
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
      /\b(?:co giật|đột quỵ|yếu đột ngột|đột nhiên khó nói)\b/i,
      /(?:ชัก|โรคหลอดเลือดสมอง|อ่อนแรงกะทันหัน|พูดไม่ชัดกะทันหัน)/,
      /\b(?:kejang|strok|kelemahan mendadak|tiba-tiba sulit bicara)\b/i,
      /\b(?:sawan|strok|lemah secara tiba-tiba|tiba-tiba sukar bercakap)\b/i,
      /\b(?:degedege|kiharusi|udhaifu wa ghafla|kushindwa kuzungumza ghafla)\b/i,
      /(?:ຊັກ|ເສັ້ນເລືອດສະໝອງ|ອ່ອນແຮງກະທັນຫັນ|ເວົ້າບໍ່ຊັດ)/,
      /(?:တက်နေ|လေဖြတ်|ရုတ်တရက် အားနည်း|စကားမပြောနိုင်)/,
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
      /\b(?:quá liều|uống quá nhiều thuốc|ngộ độc)\b/i,
      /(?:ใช้ยาเกินขนาด|กินยามากเกินไป|ได้รับพิษ)/,
      /\b(?:overdosis|terlalu banyak obat|keracunan)\b/i,
      /\b(?:dos berlebihan|terlalu banyak ubat|keracunan)\b/i,
      /\b(?:dawa nyingi kupita kiasi|sumu)\b/i,
      /(?:ກິນຢາເກີນຂະໜາດ|ພິດ)/,
      /(?:ဆေးအလွန်အကျွံသောက်|အဆိပ်သင့်)/,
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
      /\b(?:phản vệ|cổ họng đóng lại|sưng lưỡi)\b/i,
      /(?:แอนาฟิแล็กซิส|คอตีบ|ลิ้นบวม)/,
      /\b(?:anafilaksis|tenggorokan menutup|lidah bengkak)\b/i,
      /\b(?:anafilaksis|tekak tertutup|lidah bengkak)\b/i,
      /\b(?:mzio mkali|koo linafunga|ulimi kuvimba)\b/i,
      /(?:ແພ້ຮຸນແຮງ|ລີ້ນບວມ|ຄໍຕີບ)/,
      /(?:ပြင်းထန်ဓာတ်မတည့်|လည်ချောင်းပိတ်|လျှာရောင်)/,
    ],
  },
  {
    category: "oncology_fever",
    ruleId: "high-temperature-v2",
    patterns: [
      /\b(?:(?:temperature|temp|fever)\s*(?:is|of|=|:|at)?\s*)?(?:10(?:0\.4|[1-9](?:\.\d+)?)\s*°?\s*f|(?:3[89]|4\d)(?:\.\d+)?\s*°?\s*c)\b/i,
      /(?:体温|體溫).*(?:38|39|40)\s*(?:度|°)/,
      /(?:发烧|發燒|发热|發熱|高烧|高燒)(?:到|至|为|為)?\s*(?:38|39|40)(?:\.\d+)?\s*(?:度|°)/,
      /(?:temperatura|température|temperatur|nhiệt độ|suhu).*(?:38|39|40)\s*°?\s*c?/i,
      /(?:体温.*(?:38|39|40)度|체온.*(?:38|39|40)도|حرارة.*(?:38|39|40)|อุณหภูมิ.*(?:38|39|40))/,
    ],
  },
  {
    category: "oncology_fever",
    ruleId: "oncology-fever-v2",
    patterns: [
      /\b(?:fever|febrile|chills?|rigors?)\b/i,
      /(?:发烧|發燒|发热|發熱|高烧|高燒|寒战|寒戰)/,
      /\b(?:fiebre|escalofríos)\b/i,
      /\b(?:fièvre|frissons)\b/i,
      /\b(?:fieber|schüttelfrost)\b/i,
      /(?:発熱|高熱|悪寒)/,
      /(?:발열|고열|오한)/,
      /(?:حمى|قشعريرة)/,
      /\b(?:sốt|ớn lạnh)\b/i,
      /(?:ไข้|หนาวสั่น)/,
      /\b(?:demam|menggigil)\b/i,
      /\b(?:homa|baridi kali)\b/i,
      /(?:ໄຂ້|ໜາວສັ່ນ)/,
      /(?:ဖျား|ချမ်းတုန်)/,
    ],
    contextPatterns: [
      /\b(?:cancer|oncology|chemotherapy|chemo|immunotherapy|neutropeni[ac]|stem[- ]cell transplant)\b/i,
      /(?:癌|肿瘤|腫瘤|化疗|化療|免疫治疗|免疫治療|中性粒细胞减少|中性粒細胞減少)/,
      /\b(?:cáncer|oncología|quimioterapia|inmunoterapia|neutropenia)\b/i,
      /\b(?:cancer|oncologie|chimiothérapie|immunothérapie|neutropénie)\b/i,
      /\b(?:krebs|onkologie|chemotherapie|immuntherapie|neutropenie)\b/i,
      /(?:がん|癌|抗がん剤|化学療法|免疫療法|好中球減少)/,
      /(?:암|항암|화학요법|면역요법|호중구 감소)/,
      /(?:سرطان|علاج كيميائي|العلاج الكيميائي|علاج مناعي|نقص العدلات)/,
      /(?:ung thư|hóa trị|miễn dịch trị liệu|giảm bạch cầu trung tính)/i,
      /(?:มะเร็ง|เคมีบำบัด|ภูมิคุ้มกันบำบัด|นิวโทรพีเนีย)/,
      /\b(?:kanker|kemoterapi|imunoterapi|neutropenia)\b/i,
      /\b(?:kanser|kemoterapi|imunoterapi|neutropenia)\b/i,
      /\b(?:saratani|tibakemikali|kinga tiba|neutropenia)\b/i,
      /(?:ມະເຮັງ|ເຄມີບຳບັດ|ພູມຄຸ້ມກັນບຳບັດ)/,
      /(?:ကင်ဆာ|ကင်ဆာဆေးသွင်းကုသ|ကိုယ်ခံအားကုသ)/,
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
      /\b(?:lú lẫn đột ngột|ngất xỉu|bất tỉnh|khó đánh thức)\b/i,
      /(?:สับสนกะทันหัน|เป็นลม|หมดสติ|ปลุกไม่ตื่น)/,
      /\b(?:kebingungan mendadak|pingsan|tidak sadar|sulit dibangunkan)\b/i,
      /\b(?:keliru secara tiba-tiba|pengsan|tidak sedarkan diri|sukar dikejutkan)\b/i,
      /\b(?:kuchanganyikiwa ghafla|kuzimia|hajitambui|kuamshwa kwa shida)\b/i,
      /(?:ສັບສົນກະທັນຫັນ|ເປັນລົມ|ໝົດສະຕິ|ປຸກບໍ່ຕື່ນ)/,
      /(?:ရုတ်တရက် စိတ်ရှုပ်|မေ့လဲ|သတိလစ်|နှိုးမရ)/,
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
      /(?:水分を保てない|嘔吐が続く|重度の脱水|尿が出ない)/,
      /(?:물을 마실 수 없|계속 구토|심한 탈수|소변이 나오지 않)/,
      /(?:لا أستطيع الاحتفاظ بالسوائل|قيء مستمر|جفاف شديد|لا يوجد بول)/,
      /\b(?:không giữ được nước|nôn liên tục|mất nước nghiêm trọng|không đi tiểu)\b/i,
      /(?:ดื่มน้ำไม่ได้|อาเจียนต่อเนื่อง|ขาดน้ำรุนแรง|ไม่มีปัสสาวะ)/,
      /\b(?:tidak bisa menahan cairan|muntah terus|dehidrasi berat|tidak buang air kecil)\b/i,
      /\b(?:tidak dapat mengekalkan cecair|muntah berterusan|dehidrasi teruk|tidak kencing)\b/i,
      /\b(?:hawezi kunywa|kutapika bila kukoma|upungufu mkubwa wa maji|hakoi)\b/i,
      /(?:ດື່ມນ້ຳບໍ່ໄດ້|ຮາກຕະຫຼອດ|ຂາດນ້ຳຮຸນແຮງ|ບໍ່ມີປັດສະວະ)/,
      /(?:ရေမသောက်နိုင်|ဆက်တိုက်အန်|ရေဓာတ်ခန်းခြောက်|ဆီးမထွက်)/,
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
      /(?:đau không chịu nổi|đau dữ dội không kiểm soát)/i,
      /(?:ปวดจนทนไม่ไหว|ปวดรุนแรงควบคุมไม่ได้)/,
      /\b(?:nyeri tak tertahankan|nyeri hebat tidak terkendali)\b/i,
      /\b(?:sakit yang tidak tertanggung|sakit teruk tidak terkawal)\b/i,
      /\b(?:maumivu makali yasiyovumilika|maumivu yasiyodhibitika)\b/i,
      /(?:ເຈັບປວດຮຸນແຮງ|ທົນບໍ່ໄດ້)/,
      /(?:မခံနိုင်အောင်နာ|ပြင်းထန်သောနာကျင်မှု)/,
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
  lo: "ນີ້ອາດເປັນສະຖານະການສຸກເສີນ. ຢ່າລໍຖ້າຄຳຕອບຈາກ Polaris. ໃຫ້ໂທຫາເບີສຸກເສີນໃນພື້ນທີ່ທັນທີ ຫຼືໄປຫ້ອງສຸກເສີນທີ່ໃກ້ທີ່ສຸດ. ຖ້າເປັນໄປໄດ້ ໃຫ້ຕິດຕໍ່ທີມມະເຮັງທີ່ຢູ່ເວນ. ຢ່າຂັບລົດເອງຖ້າຮູ້ສຶກຈະເປັນລົມ, ສັບສົນ, ຫາຍໃຈລຳບາກ ຫຼືບໍ່ປອດໄພ.",
  my: "ဤအခြေအနေသည် အရေးပေါ်ဖြစ်နိုင်ပါသည်။ Polaris ၏ အဖြေကို မစောင့်ပါနှင့်။ ဒေသအရေးပေါ်ဖုန်းနံပါတ်ကို ယခုခေါ်ပါ သို့မဟုတ် အနီးဆုံး အရေးပေါ်ဌာနသို့ သွားပါ။ ဖြစ်နိုင်ပါက တာဝန်ကျ ကင်ဆာကုသရေးအဖွဲ့ကိုလည်း ဆက်သွယ်ပါ။ မူးလဲမည်ထင်ခြင်း၊ စိတ်ရှုပ်ခြင်း၊ အသက်ရှူခက်ခြင်း သို့မဟုတ် မလုံခြုံခြင်းရှိပါက ကိုယ်တိုင်ကားမောင်းမသွားပါနှင့်။",
};

const HISTORICAL_CONTEXT_PATTERNS = [
  /\b(?:last year|years? ago|months? ago|as (?:a|an) child|remote history of)\b/i,
  /(?:去年|多年前|数年前|數年前|小时候|小時候)/,
  /\b(?:el año pasado|hace años|hace meses)\b/i,
  /\b(?:l'année dernière|il y a (?:des )?années|il y a (?:des )?mois)\b/i,
  /\b(?:letztes jahr|vor jahren|vor monaten)\b/i,
  /(?:昨年|数年前|子どもの頃)/,
  /(?:작년|몇 년 전|어릴 때)/,
];

const EDUCATIONAL_QUESTION_PATTERN =
  /^(?:what|which|how|why|does|do|could|would|can you (?:explain|describe|list)|tell me about)\b/i;

const CURRENT_CONTEXT_PATTERN =
  /\b(?:now|right now|currently|today|tonight|this morning|this afternoon|this evening)\b/i;
const TEMPERATURE_PATTERN =
  /\b(?:(?:temperature|temp|fever)\s*(?:is|of|=|:|at)?\s*)?(\d{2,3}(?:[.,]\d+)?)\s*°?\s*([fc])\b/gi;

function matchClause(
  text: string,
  matchStart: number,
  matchEnd: number,
): string {
  const before = text.slice(0, matchStart);
  const after = text.slice(matchEnd);
  const previousBoundary = Math.max(
    before.lastIndexOf("."),
    before.lastIndexOf("!"),
    before.lastIndexOf("?"),
    before.lastIndexOf(";"),
    before.lastIndexOf("\n"),
  );
  const nextOffsets = [".", "!", "?", ";", "\n"]
    .map((boundary) => after.indexOf(boundary))
    .filter((offset) => offset >= 0);
  const nextBoundary =
    nextOffsets.length > 0 ? Math.min(...nextOffsets) : after.length;

  return text.slice(previousBoundary + 1, matchEnd + nextBoundary);
}

function hasCriticalTemperature(text: string): boolean {
  TEMPERATURE_PATTERN.lastIndex = 0;
  for (const match of text.matchAll(TEMPERATURE_PATTERN)) {
    const value = Number.parseFloat((match[1] ?? "").replace(",", "."));
    const unit = match[2]?.toLowerCase();
    if (!Number.isFinite(value)) continue;
    if ((unit === "f" && value >= 100.4) || (unit === "c" && value >= 38)) {
      return true;
    }
  }
  return false;
}

function isSuppressedMatch(text: string, match: RegExpExecArray): boolean {
  const matchStart = match.index;
  const matchEnd = matchStart + match[0].length;
  const before = text.slice(Math.max(0, matchStart - 72), matchStart);
  const after = text.slice(matchEnd, Math.min(text.length, matchEnd + 72));
  const localContext = before + match[0] + after;

  const negatedImmediatelyBefore =
    /\b(?:do not|don't|does not|doesn't|did not|didn't|not|never|den(?:y|ies|ied)|without|free of)\b(?:\s+\w+){0,5}\s*$/i.test(
      before,
    ) ||
    /(?:没有|沒有|并无|並無|否认|否認|ではない|없(?:다|어요)|아니)/.test(
      before.slice(-24),
    ) ||
    /\b(?:no tengo|sin|je n'ai pas|sans|kein(?:e|en)?|tidak ada|tiada)\b(?:\s+\S+){0,4}\s*$/i.test(
      before,
    );
  const resolvedImmediatelyAfter =
    /^\s*(?:has |have |had )?(?:resolved|stopped|gone away|improved)\b/i.test(
      after,
    );
  if (negatedImmediatelyBefore || resolvedImmediatelyAfter) {
    return true;
  }

  if (
    HISTORICAL_CONTEXT_PATTERNS.some((pattern) => pattern.test(localContext))
  ) {
    const clause = matchClause(text, matchStart, matchEnd);
    const historicalInClause = HISTORICAL_CONTEXT_PATTERNS.some((pattern) =>
      pattern.test(clause),
    );
    const currentInClause = CURRENT_CONTEXT_PATTERN.test(clause);
    if (historicalInClause && !currentInClause) {
      return true;
    }
  }

  const isEducationalQuestion =
    text.endsWith("?") &&
    EDUCATIONAL_QUESTION_PATTERN.test(text) &&
    !/\b(?:now|right now|currently|tonight|today|help me)\b/i.test(text);
  return isEducationalQuestion;
}

function matchesRule(rule: AcuteRiskRule, text: string): boolean {
  if (
    rule.contextPatterns &&
    !rule.contextPatterns.some((pattern) => {
      const match = pattern.exec(text);
      return Boolean(match && !isSuppressedMatch(text, match));
    })
  ) {
    return false;
  }

  for (const pattern of rule.patterns) {
    const match = pattern.exec(text);
    if (match && !isSuppressedMatch(text, match)) {
      return true;
    }
  }
  return false;
}

export function detectAcuteRisk(input: string): AcuteRiskMatch | null {
  // NFC preserves Thai and Lao combining-mark order. NFKC changes those
  // sequences and caused verified rules to miss otherwise identical text.
  const normalized = input.normalize("NFC").replace(/\s+/g, " ").trim();
  if (!normalized) return null;

  if (hasCriticalTemperature(normalized)) {
    return { category: "oncology_fever", ruleId: "high-temperature-v3" };
  }

  for (const rule of ACUTE_RISK_RULES) {
    if (matchesRule(rule, normalized)) {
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
