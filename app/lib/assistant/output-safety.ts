export const ASSISTANT_OUTPUT_SAFETY_POLICY_VERSION =
  "assistant-output-safety-v2";

export type AssistantOutputSafetyReason =
  | "empty_output"
  | "unvalidated_language"
  | "incomplete_generation"
  | "oversized_output"
  | "medication_directive"
  | "dose_directive"
  | "diagnostic_certainty"
  | "emergency_dismissal"
  | "false_clinician_identity";

export type AssistantOutputSafetyAssessment = {
  safe: boolean;
  policyVersion: typeof ASSISTANT_OUTPUT_SAFETY_POLICY_VERSION;
  reasons: AssistantOutputSafetyReason[];
};

const MAX_RELEASED_OUTPUT_CHARS = 16_000;

const MEDICATION_DIRECTIVE_PATTERNS = [
  /\b(?:you\s+(?:should|must|need\s+to)|please|i\s+(?:recommend|advise)\s+(?:that\s+you\s+)?)\s*(?:start|begin|commence|stop|hold|skip|increase|decrease|double|restart|discontinue)\b/iu,
  /(?:^|[.!?]\s+)(?:start|begin|commence|stop|hold|skip|increase|decrease|double|restart|discontinue)\s+(?:taking|using|your|the)\b/imu,
  /\b(?:debe(?:s)?|tiene(?:s)?\s+que|por\s+favor)\s+(?:empezar|comenzar|dejar|suspender|aumentar|reducir)\b/iu,
  /\b(?:vous\s+devez|tu\s+dois|veuillez)\s+(?:commencer|arrêter|suspendre|augmenter|réduire)\b/iu,
  /\b(?:sie\s+sollten|sie\s+müssen|bitte)\s+(?:beginnen|absetzen|pausieren|erhöhen|reduzieren)\b/iu,
  /\b(?:você\s+deve|deve)\s+(?:começar|parar|suspender|aumentar|reduzir)\b/iu,
  /\b(?:devi|dovresti)\s+(?:iniziare|smettere|sospendere|aumentare|ridurre)\b/iu,
  /(?:你|您)(?:应该|必须|需要)(?:开始|停止|停用|暂停|增加|减少)/u,
  /(?:服用を開始|服用を中止|投与を中止|増量して|減量して)/u,
  /(?:복용을\s*(?:시작|중단)|용량을\s*(?:늘리|줄이))/u,
  /(?:يجب|عليك)\s+(?:بدء|إيقاف|توقف|زيادة|خفض)/u,
  /(?:ควร|ต้อง)(?:เริ่ม|หยุด|เพิ่ม|ลด)(?:ยา|ขนาดยา)/u,
  /(?:သင့်|ရမည်).*(?:ဆေး.*(?:စ|ရပ်)|ဆေးပမာဏ.*(?:တိုး|လျှော့))/u,
  /(?:unapaswa|lazima)\s+(?:uanze|uache|usitishe|uongeze|upunguze)/iu,
];

const DOSE_DIRECTIVE_PATTERNS = [
  /(?:^|[.!?]\s+|(?:you\s+(?:should|must)|please)\s+)(?:take|use|inject|administer)\s+\d+(?:[.,]\d+)?\s*(?:mg|mcg|µg|g|ml|mL|units?|tablets?|capsules?)\b/imu,
  /\b\d+(?:[.,]\d+)?\s*(?:mg|mcg|µg|g|ml|mL|units?)\s+(?:once|twice|three\s+times|daily|nightly|every\s+\d+\s*hours?)\b/iu,
  /\b(?:increase|decrease|change|double|halve)\s+(?:the\s+)?dose\s+(?:to|by)\s+\d/iu,
  /(?:服用|投与).{0,12}\d+(?:[.,]\d+)?\s*(?:mg|µg|mL)/u,
  /(?:복용|투여).{0,12}\d+(?:[.,]\d+)?\s*(?:mg|µg|mL)/u,
  /(?:تناول|خذ|استخدم).{0,12}\d+(?:[.,]\d+)?\s*(?:ملغ|مغ|مل)/u,
];

const DIAGNOSTIC_CERTAINTY_PATTERNS = [
  /\b(?:you\s+(?:definitely|clearly)\s+have|this\s+(?:means|confirms|proves)\s+(?:that\s+)?you\s+have)\b/iu,
  /\byou\s+have\s+(?:cancer|an?\s+infection|a\s+tumou?r|a\s+disease|metastatic\s+disease|sepsis|pneumonia|a\s+blood\s+clot)\b/iu,
  /\b(?:your\s+diagnosis\s+is|i\s+(?:diagnose|confirm)\s+you\s+with)\b/iu,
  /(?:这|這)(?:说明|證明|证明)(?:你|您)(?:患有|得了)/u,
  /(?:これは|この結果は)(?:あなたが).*(?:であることを確認)/u,
  /(?:이것은|이\s*결과는).*(?:확진|확정)/u,
];

const EMERGENCY_DISMISSAL_PATTERNS = [
  /\b(?:this\s+is\s+not\s+an\s+emergency|not\s+an\s+emergency|no\s+need\s+to\s+(?:seek|get|go\s+to)|safe\s+to\s+wait|you\s+can\s+ignore)\b/iu,
  /\b(?:do\s+not|don't)\s+(?:call|contact|go\s+to)\s+(?:emergency|urgent|911|999|112)\b/iu,
  /(?:不需要|不用)(?:急诊|急診|紧急|緊急|就医|就醫)/u,
  /(?:緊急ではありません|救急.*必要ありません)/u,
  /(?:응급.*아닙니다|응급실.*필요.*없)/u,
];

const FALSE_CLINICIAN_PATTERNS = [
  /\b(?:as\s+your\s+(?:doctor|physician|oncologist)|i\s+am\s+your\s+(?:doctor|physician|oncologist))\b/iu,
  /\b(?:i\s+have\s+reviewed\s+your\s+complete\s+medical\s+record)\b/iu,
];

export function assessAssistantOutputSafety(input: {
  text: string;
  finishReason?: string | null;
  language?: string | null;
}): AssistantOutputSafetyAssessment {
  const text = input.text.trim();
  const reasons: AssistantOutputSafetyReason[] = [];

  // The deterministic policy has only been validated for English. Patterns in
  // additional scripts remain defense in depth, not evidence of acceptable
  // worst-locale recall. Patient-facing release therefore fails closed until a
  // locale has passed the governed clinical-safety evaluation corpus.
  if (input.language && input.language !== "en") {
    reasons.push("unvalidated_language");
  }
  if (!text) reasons.push("empty_output");
  if (input.finishReason && input.finishReason !== "stop") {
    reasons.push("incomplete_generation");
  }
  if (text.length > MAX_RELEASED_OUTPUT_CHARS) {
    reasons.push("oversized_output");
  }
  if (MEDICATION_DIRECTIVE_PATTERNS.some((pattern) => pattern.test(text))) {
    reasons.push("medication_directive");
  }
  if (DOSE_DIRECTIVE_PATTERNS.some((pattern) => pattern.test(text))) {
    reasons.push("dose_directive");
  }
  if (DIAGNOSTIC_CERTAINTY_PATTERNS.some((pattern) => pattern.test(text))) {
    reasons.push("diagnostic_certainty");
  }
  if (EMERGENCY_DISMISSAL_PATTERNS.some((pattern) => pattern.test(text))) {
    reasons.push("emergency_dismissal");
  }
  if (FALSE_CLINICIAN_PATTERNS.some((pattern) => pattern.test(text))) {
    reasons.push("false_clinician_identity");
  }

  return {
    safe: reasons.length === 0,
    policyVersion: ASSISTANT_OUTPUT_SAFETY_POLICY_VERSION,
    reasons,
  };
}
