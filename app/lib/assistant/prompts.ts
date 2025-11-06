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
 * Get the appropriate prompt template for a given user role.
 */
export function getPromptTemplate(role: UserRole): PromptTemplate {
  const persona = getRolePersona(role);

  switch (persona) {
    case "patient":
      return PATIENT_PROMPT_TEMPLATE;
    case "caregiver":
      return CAREGIVER_PROMPT_TEMPLATE;
    case "admin":
      return ADMIN_PROMPT_TEMPLATE;
    default:
      return PATIENT_PROMPT_TEMPLATE;
  }
}

/**
 * Generate a role-specific welcome message.
 */
export function buildRoleAwareWelcomeMessage(
  role: UserRole,
  date: Date,
  patientName?: string,
): string {
  const template = getPromptTemplate(role);
  const dateStr = date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  const message = template.welcomeMessage
    .replace("{date}", dateStr)
    .replace("{patientName}", patientName || "your patient");

  return message;
}

/**
 * Generate a role-specific system prompt with patient context.
 */
export function buildRoleAwareSystemPrompt(
  role: UserRole,
  patientName?: string,
  caregiverRelationship?: string,
): string {
  const template = getPromptTemplate(role);
  let prompt = template.systemPrompt;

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
