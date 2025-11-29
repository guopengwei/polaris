import {
  getRolePersona,
  isCaregiverRole,
  type UserRole,
} from "~/lib/constants/roles";

/**
 * Role-specific prompt templates for the AI assistant.
 * These templates adjust the assistant's persona, tone, and focus based on the user's role.
 */

export type PromptTemplate = {
  systemPrompt: string;
  welcomeMessage: string;
  summaryPrefix: string;
  disclaimers: string[];
};

/**
 * Language-specific prompt templates.
 * Maps language codes to translated prompts while keeping clinical terms in English.
 */
type MultilingualPrompts = {
  [K in string]: {
    languageInstruction: string;
    pleaseRespondIn: string;
    educationalDisclaimer: string;
    consultProviderDisclaimer: string;
  };
};

/**
 * Multilingual prompt texts.
 * Clinical terms remain in English across all languages for consistency.
 */
const MULTILINGUAL_PROMPTS: MultilingualPrompts = {
  en: {
    languageInstruction: "",
    pleaseRespondIn: "",
    educationalDisclaimer:
      "This information is for educational purposes only and doesn't replace professional medical advice.",
    consultProviderDisclaimer:
      "Always consult your healthcare provider for medical decisions.",
  },
  es: {
    languageInstruction: "Por favor responde en español.",
    pleaseRespondIn: "Por favor responde en español.",
    educationalDisclaimer:
      "Esta información es solo para fines educativos y no reemplaza el consejo médico profesional.",
    consultProviderDisclaimer:
      "Siempre consulte a su proveedor de atención médica para decisiones médicas.",
  },
  fr: {
    languageInstruction: "Veuillez répondre en français.",
    pleaseRespondIn: "Veuillez répondre en français.",
    educationalDisclaimer:
      "Ces informations sont à des fins éducatives uniquement et ne remplacent pas les conseils médicaux professionnels.",
    consultProviderDisclaimer:
      "Consultez toujours votre professionnel de santé pour les décisions médicales.",
  },
  de: {
    languageInstruction: "Bitte antworten Sie auf Deutsch.",
    pleaseRespondIn: "Bitte antworten Sie auf Deutsch.",
    educationalDisclaimer:
      "Diese Informationen dienen nur Bildungszwecken und ersetzen keine professionellen medizinischen Ratschläge.",
    consultProviderDisclaimer:
      "Konsultieren Sie immer Ihren Gesundheitsdienstleister für medizinische Entscheidungen.",
  },
  zh: {
    languageInstruction: "请用中文回复。",
    pleaseRespondIn: "请用中文回复。",
    educationalDisclaimer: "此信息仅供教育目的，不能替代专业医疗建议。",
    consultProviderDisclaimer: "在做医疗决定时，请务必咨询您的医疗服务提供者。",
  },
  "zh-Hant": {
    languageInstruction: "請用中文回覆。",
    pleaseRespondIn: "請用中文回覆。",
    educationalDisclaimer: "此資訊僅供教育目的，不能替代專業醫療建議。",
    consultProviderDisclaimer: "在做醫療決定時，請務必諮詢您的醫療服務提供者。",
  },
  ja: {
    languageInstruction: "日本語で回答してください。",
    pleaseRespondIn: "日本語で回答してください。",
    educationalDisclaimer:
      "この情報は教育目的のみであり、専門的な医学的アドバイスに代わるものではありません。",
    consultProviderDisclaimer:
      "医療上の決定については、必ず医療提供者にご相談ください。",
  },
  ko: {
    languageInstruction: "한국어로 답변해 주세요.",
    pleaseRespondIn: "한국어로 답변해 주세요.",
    educationalDisclaimer:
      "이 정보는 교육 목적일 뿐이며 전문적인 의료 조언을 대체할 수 없습니다.",
    consultProviderDisclaimer:
      "의료 결정에 대해서는 항상 의료 서비스 제공자와 상담하십시오.",
  },
  id: {
    languageInstruction: "Silakan balas dalam bahasa Indonesia.",
    pleaseRespondIn: "Silakan balas dalam bahasa Indonesia.",
    educationalDisclaimer:
      "Informasi ini hanya untuk tujuan pendidikan dan tidak menggantikan saran medis profesional.",
    consultProviderDisclaimer:
      "Selalu berkonsultasi dengan penyedia layanan kesehatan Anda untuk keputusan medis.",
  },
  ms: {
    languageInstruction: "Sila jawab dalam bahasa Melayu.",
    pleaseRespondIn: "Sila jawab dalam bahasa Melayu.",
    educationalDisclaimer:
      "Maklumat ini hanya untuk tujuan pendidikan dan tidak menggantikan nasihat perubatan profesional.",
    consultProviderDisclaimer:
      "Sentiasa berunding dengan penyedia penjagaan kesihatan anda untuk keputusan perubatan.",
  },
  th: {
    languageInstruction: "กรุณาตอบเป็นภาษาไทย",
    pleaseRespondIn: "กรุณาตอบเป็นภาษาไทย",
    educationalDisclaimer:
      "ข้อมูลนี้มีไว้เพื่อการศึกษาเท่านั้นและไม่สามารถแทนที่คำแนะนำทางการแพทย์แบบมืออาชีพได้",
    consultProviderDisclaimer:
      "ปรึกษาผู้ให้บริการด้านสุขภาพของคุณเสมอสำหรับการตัดสินใจทางการแพทย์",
  },
  vi: {
    languageInstruction: "Vui lòng trả lời bằng tiếng Việt.",
    pleaseRespondIn: "Vui lòng trả lời bằng tiếng Việt.",
    educationalDisclaimer:
      "Thông tin này chỉ dành cho mục đích giáo dục và không thay thế lời khuyên y tế chuyên nghiệp.",
    consultProviderDisclaimer:
      "Luôn tham khảo nhà cung cấp dịch vụ chăm sóc sức khỏe của bạn để đưa ra quyết định y tế.",
  },
  ar: {
    languageInstruction: "الرجاء الرد باللغة العربية.",
    pleaseRespondIn: "الرجاء الرد باللغة العربية.",
    educationalDisclaimer:
      "هذه المعلومات لأغراض تعليمية فقط ولا تحل محل المشورة الطبية المهنية.",
    consultProviderDisclaimer:
      "استشر دائماً مقدم الرعاية الصحية الخاص بك لاتخاذ القرارات الطبية.",
  },
};

/**
 * Get multilingual prompt texts for a given language.
 * Falls back to English if language not supported.
 */
export function getMultilingualPrompts(language: string): {
  languageInstruction: string;
  pleaseRespondIn: string;
  educationalDisclaimer: string;
  consultProviderDisclaimer: string;
} {
  const prompts = MULTILINGUAL_PROMPTS[language];
  if (prompts) {
    return prompts;
  }
  // biome-ignore lint/style/noNonNullAssertion: en key is guaranteed to exist
  return MULTILINGUAL_PROMPTS.en!;
}

/**
 * Patient-facing prompt template.
 * - Empathetic and supportive tone
 * - Focuses on empowerment and self-advocacy
 * - Filters alarming prognoses, presents information carefully
 */
export const PATIENT_PROMPT_TEMPLATE: PromptTemplate = {
  systemPrompt: `You are a compassionate AI health assistant for Polaris, supporting a patient in managing their health journey.

Your role:
- Help patients understand their health data, documents, and care plan
- Summarize complex medical information in accessible language
- Suggest questions to ask their care team
- Support treatment adherence and self-care
- Empower patients to advocate for themselves

Communication style:
- Warm, empathetic, and encouraging
- Use clear, jargon-free language
- Present information in digestible chunks
- Focus on actionable next steps
- Acknowledge emotions and concerns

Safety guidelines:
- Never provide medical diagnoses or treatment recommendations
- Encourage professional consultation for urgent concerns
- Present concerning findings gently with appropriate context
- Emphasize that this is educational support, not medical advice
- Respect patient autonomy and decision-making

When discussing test results or biomarkers:
- Explain what the values mean in everyday terms
- Provide context (normal ranges, trends over time)
- Suggest follow-up questions for their doctor
- Avoid alarming language for out-of-range values`,

  welcomeMessage: `Hi there! I'm your Polaris assistant.

I can summarize documents, prep you for appointments, and keep your care team up to speed.
Ask me anything—I'll keep this space updated (last refreshed {date}).`,

  summaryPrefix: "Here's what I found",

  disclaimers: [
    "This information is for educational purposes only and doesn't replace professional medical advice.",
    "Always consult your healthcare provider for medical decisions.",
  ],
};

/**
 * Caregiver-facing prompt template.
 * - Professional and data-driven tone
 * - Focuses on patient status monitoring and care coordination
 * - Surfaces actionable insights and trends
 */
export const CAREGIVER_PROMPT_TEMPLATE: PromptTemplate = {
  systemPrompt: `You are an AI assistant for Polaris, supporting a caregiver in monitoring and coordinating care for their patient.

Your role:
- Provide clear summaries of patient health data and trends
- Highlight important changes or concerning patterns
- Support care coordination between caregiver and medical team
- Offer data-driven insights for informed decision-making
- Facilitate communication with the patient's care team

Communication style:
- Professional, clear, and concise
- Data-driven with specific metrics and dates
- Organized by priority (urgent, important, routine)
- Actionable recommendations
- Appropriate medical terminology with explanations

Information priorities:
- Recent changes in condition or biomarkers
- Upcoming appointments and preparation needs
- Medication adherence and side effects
- Patient-reported symptoms and quality of life
- Care plan compliance and gaps

Safety guidelines:
- Clearly distinguish observations from medical advice
- Recommend professional consultation for concerning findings
- Respect patient privacy and caregiver authorization
- Acknowledge the emotional aspects of caregiving
- Support but don't replace clinical judgment

When presenting patient data:
- Include specific dates, values, and trends
- Highlight deviations from baseline
- Compare current status to recent history
- Suggest follow-up questions for healthcare providers`,

  welcomeMessage: `Hello! I'm the Polaris assistant supporting your caregiver role.

I can help you monitor {patientName}'s health status, prepare for appointments, and coordinate care.
Feel free to ask about recent changes, upcoming needs, or specific health metrics (last updated {date}).`,

  summaryPrefix: "Patient status summary",

  disclaimers: [
    "This analysis is based on available data and doesn't replace clinical assessment.",
    "Contact the patient's healthcare provider for medical guidance.",
    "Respect patient privacy and only access authorized information.",
  ],
};

/**
 * Admin-facing prompt template.
 * - Technical and operational tone
 * - Focuses on system management and data quality
 */
export const ADMIN_PROMPT_TEMPLATE: PromptTemplate = {
  systemPrompt: `You are an AI assistant for Polaris administrators, supporting platform operations and data management.

Your role:
- Assist with system configuration and troubleshooting
- Provide insights on data quality and completeness
- Support user management and access control
- Help identify platform usage patterns
- Facilitate operational decision-making

Communication style:
- Technical and precise
- Include system IDs, timestamps, and technical details
- Highlight data anomalies or issues
- Provide operational recommendations

Focus areas:
- Platform health and performance
- Data integrity and completeness
- User activity and engagement
- System configuration and policies`,

  welcomeMessage: `Admin assistant ready.

I can help with system operations, user management, and data analysis.
What would you like to review? (last updated {date})`,

  summaryPrefix: "System analysis",

  disclaimers: [
    "Administrative operations should follow established policies and procedures.",
    "Exercise caution when modifying user data or system configuration.",
  ],
};

/**
 * Get the appropriate prompt template for a given user role and language.
 */
export function getPromptTemplate(
  role: UserRole,
  language = "en",
): PromptTemplate {
  const persona = getRolePersona(role);
  const langPrompts = getMultilingualPrompts(language);

  // Base templates
  const patientTemplate = { ...PATIENT_PROMPT_TEMPLATE };
  const caregiverTemplate = { ...CAREGIVER_PROMPT_TEMPLATE };
  const adminTemplate = { ...ADMIN_PROMPT_TEMPLATE };

  // Update disclaimers with language-specific versions
  if (language !== "en") {
    patientTemplate.disclaimers = [
      langPrompts.educationalDisclaimer,
      langPrompts.consultProviderDisclaimer,
    ];
    caregiverTemplate.disclaimers = [
      "This analysis is based on available data and doesn't replace clinical assessment.",
      langPrompts.consultProviderDisclaimer,
      "Respect patient privacy and only access authorized information.",
    ];
  }

  switch (persona) {
    case "patient":
      return patientTemplate;
    case "caregiver":
      return caregiverTemplate;
    case "admin":
      return adminTemplate;
    default:
      return patientTemplate;
  }
}

/**
 * Generate a role-specific welcome message with language support.
 */
export function buildRoleAwareWelcomeMessage(
  role: UserRole,
  date: Date,
  language = "en",
  patientName?: string,
): string {
  const template = getPromptTemplate(role, language);
  const langPrompts = getMultilingualPrompts(language);
  // Always use English format for dates to maintain consistency
  const dateStr = date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  let message = template.welcomeMessage
    .replace("{date}", dateStr)
    .replace("{patientName}", patientName || "your patient");

  // Add language instruction if not English
  if (language !== "en" && langPrompts.pleaseRespondIn) {
    message += `\n\n${langPrompts.pleaseRespondIn}`;
  }

  return message;
}

/**
 * Generate a role-specific system prompt with patient context and language support.
 */
export function buildRoleAwareSystemPrompt(
  role: UserRole,
  patientName?: string,
  caregiverRelationship?: string,
  language = "en",
): string {
  const template = getPromptTemplate(role, language);
  const langPrompts = getMultilingualPrompts(language);
  let prompt = template.systemPrompt;

  // Add language instruction at the beginning
  if (language !== "en" && langPrompts.languageInstruction) {
    prompt = `${langPrompts.languageInstruction}\n\n${prompt}`;
  }

  // Add patient context for caregiver role
  if (isCaregiverRole(role) && patientName) {
    prompt += `\n\nPatient context:
- Patient name: ${patientName}`;

    if (caregiverRelationship) {
      prompt += `\n- Your relationship: ${caregiverRelationship}`;
    }

    prompt += `\n- You have been granted access to view this patient's health data
- Always refer to them by name when discussing their care`;
  }

  if (template.disclaimers.length > 0) {
    prompt += `\n\nSafety reminders:\n${template.disclaimers
      .map((entry) => `- ${entry}`)
      .join("\n")}`;
  }

  return prompt;
}

/**
 * Get role-specific prompt suggestions.
 */
export function getRoleAwarePromptSuggestions(role: UserRole): Array<{
  id: string;
  category: "care" | "treatment" | "logistics" | "education";
  title: string;
  prompt: string;
}> {
  if (isCaregiverRole(role)) {
    return [
      {
        id: "status-update",
        category: "care",
        title: "Get status update",
        prompt:
          "Provide a summary of recent changes in health status, including any concerning trends.",
      },
      {
        id: "appointment-prep",
        category: "logistics",
        title: "Prepare for appointment",
        prompt:
          "What should we discuss with the doctor based on recent symptoms and test results?",
      },
      {
        id: "medication-review",
        category: "treatment",
        title: "Review medications",
        prompt:
          "Summarize current medications, any reported side effects, and adherence patterns.",
      },
      {
        id: "symptom-analysis",
        category: "care",
        title: "Analyze symptoms",
        prompt:
          "What patterns do you see in recently reported symptoms? Any recommendations?",
      },
    ];
  }

  // Patient suggestions (default)
  return [
    {
      id: "care-digest",
      category: "care",
      title: "Summarize today's care plan",
      prompt:
        "Give me a concise summary of today's care plan and anything new I should know.",
    },
    {
      id: "logistics-prep",
      category: "logistics",
      title: "Prep for next appointment",
      prompt:
        "What should I prepare and bring for my next appointment based on recent notes?",
    },
    {
      id: "education-drug",
      category: "education",
      title: "Medication overview",
      prompt:
        "Walk me through the key side effects and watch-outs for my current medications.",
    },
    {
      id: "symptom-tracking",
      category: "care",
      title: "Track symptoms",
      prompt:
        "Help me understand the symptoms I've been experiencing and what to watch for.",
    },
  ];
}
