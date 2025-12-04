export type LegalDocumentKey = "terms" | "privacy" | "medical";

type LegalDocumentSection = {
  heading: string;
  content: string[];
};

type LegalDocument = {
  key: LegalDocumentKey;
  title: string;
  description: string;
  sections: LegalDocumentSection[];
};

export const LEGAL_DOCUMENTS: Record<LegalDocumentKey, LegalDocument> = {
  terms: {
    key: "terms",
    title: "Terms of Service",
    description:
      "These terms govern your access to and use of the Polaris platform, including our web application, mobile interfaces, and AI-powered services.",
    sections: [
      {
        heading: "Acceptance of Terms",
        content: [
          "By accessing or using Polaris, you agree to be bound by these Terms of Service. Polaris is a comprehensive healthcare patient management platform designed to help coordinate care, manage health records, and facilitate collaboration with support teams. If you do not agree to these terms, you may not use the service.",
        ],
      },
      {
        heading: "Use of Services",
        content: [
          "You agree to use Polaris only for lawful purposes and in accordance with these terms. You are responsible for protecting the privacy of Protected Health Information (PHI) and respecting the rights of your care team members.",
          "The platform utilizes advanced technologies, including Google Gemini AI, for document processing and insights. By using these features, you acknowledge that AI-generated content is for informational purposes and requires human verification.",
        ],
      },
      {
        heading: "User Accounts & Security",
        content: [
          "You are responsible for maintaining the confidentiality of your account credentials and for all activities that occur under your account. We employ strict security measures, including explicit header-based authentication and encryption, to protect your account.",
          "You must notify Polaris Support immediately of any unauthorized use or suspected breach of security. We reserve the right to suspend accounts that exhibit suspicious activity or violate our security policies.",
        ],
      },
      {
        heading: "Support Team Collaboration",
        content: [
          "Polaris allows you to invite family, friends, or professionals to your 'Support Team'. You control the specific permissions granted to each member, such as access to documents, biomarkers, or messaging.",
          "All actions taken by Support Team members within the Support Workspace are recorded in an immutable audit log for compliance and security monitoring. You are responsible for managing who has access to your health data.",
        ],
      },
      {
        heading: "Payments & Rewards",
        content: [
          "Certain premium features or services may be billed via our payment processor, Stripe. All fees are non-refundable unless otherwise required by law.",
          "Polaris may offer reward programs that distribute incentives, such as Amazon gift cards, for engagement. These rewards are processed via external provider APIs and are subject to the terms and conditions of the respective issuers.",
        ],
      },
      {
        heading: "Data Ownership & License",
        content: [
          "You retain full ownership of the medical documents and personal health information you upload to Polaris. By uploading content, you grant us a limited, non-exclusive license to host, process, encrypt, and display this information solely for the purpose of providing the Polaris services to you and your designated care team.",
        ],
      },
      {
        heading: "Service Availability",
        content: [
          "Our platform is built on a distributed edge architecture (Cloudflare Workers) designed for high availability. However, we do not guarantee 100% uptime. Service may be temporarily interrupted for maintenance, updates, or due to factors beyond our control.",
        ],
      },
      {
        heading: "Termination",
        content: [
          "We may suspend or terminate your access to Polaris at any time for violation of these terms, misuse of the platform, or legal requirements. You may terminate your account at any time via your account settings.",
        ],
      },
      {
        heading: "Contact Us",
        content: [
          "If you have questions regarding these Terms of Service, please contact us at support@polaris.health.",
        ],
      },
    ],
  },
  privacy: {
    key: "privacy",
    title: "Privacy Policy",
    description:
      "Your privacy is paramount. This policy details how Polaris collects, protects, uses, and shares your sensitive health data.",
    sections: [
      {
        heading: "Information We Collect",
        content: [
          "We collect information necessary to provide our services, including:",
          "• Account Information: Name, email, and authentication credentials.",
          "• Health Data: Medical documents, biomarker readings, timeline events, and self-reported symptoms.",
          "• Usage Data: Interactions with the platform, AI assistant queries, and support team activities (logged for audit purposes).",
          "• Device Data: Technical information such as browser type and device identifiers for security and analytics.",
        ],
      },
      {
        heading: "How We Use Your Information",
        content: [
          "We use your data to:",
          "• Provide Core Services: Storing documents, generating health timelines, and facilitating care team messaging.",
          "• AI Processing: We utilize Google Gemini to extract structured data from your documents and provide clinical insights. Data sent to AI models is processed securely.",
          "• Improve Services: Aggregated and anonymized data helps us optimize platform performance and user experience.",
          "• Compliance: Fulfilling regulatory requirements, including HIPAA audit logging.",
        ],
      },
      {
        heading: "Data Sharing & Disclosures",
        content: [
          "We strictly limit data sharing to:",
          "• Your Care Team: Information is shared only with the specific Support Team members and clinicians you explicitly invite and authorize.",
          "• Service Providers: We use trusted third-party processors (e.g., Cloudflare, Google, Stripe) who act as Business Associates and are contractually bound to protect your PHI.",
          "• Legal Requirements: We may disclose information if required by law or to protect the safety of our users.",
          "We strictly do NOT sell your personal health information or share it for marketing purposes.",
        ],
      },
      {
        heading: "Data Security",
        content: [
          "Polaris employs industry-leading security measures:",
          "• Encryption: Data is encrypted in transit (TLS) and at rest (AES-GCM), including cached AI responses.",
          "• Access Control: Role-based access controls ensure only authorized users can access specific data.",
          "• Infrastructure: Our platform runs on a secure, HIPAA-ready edge infrastructure with strict isolation.",
        ],
      },
      {
        heading: "Your Rights & Choices",
        content: [
          "You have the right to:",
          "• Access and export your health data.",
          "• Update or correct your personal information.",
          "• Revoke access for Support Team members at any time.",
          "• Delete your account and associated data, subject to retention required by law.",
        ],
      },
      {
        heading: "Contact Us",
        content: [
          "For privacy-related inquiries or to exercise your data rights, please contact our Privacy Officer at privacy@polaris.health.",
        ],
      },
    ],
  },
  medical: {
    key: "medical",
    title: "Medical Disclaimer",
    description:
      "Important limitations regarding the medical information and AI-generated insights provided by Polaris.",
    sections: [
      {
        heading: "Not Medical Advice",
        content: [
          "Polaris is a health management tool, not a medical provider. The content, including AI-generated summaries, NCCN guideline matches, clinical trial matches, and timeline extractions, is for informational and educational purposes only.",
          "Use of Polaris does not create a doctor-patient relationship. The information provided is not a substitute for professional medical advice, diagnosis, or treatment.",
        ],
      },
      {
        heading: "AI Limitations & Accuracy",
        content: [
          "Our platform uses advanced Artificial Intelligence (Google Gemini) to process medical documents. While we strive for accuracy, AI models can make errors ('hallucinations') or misinterpret complex clinical data.",
          "You must verify all AI-generated insights, extracted biomarkers, and timeline events with your original medical records and consult your healthcare provider before making any decisions based on this data.",
        ],
      },
      {
        heading: "Clinical Guidelines & Trials",
        content: [
          "Information regarding NCCN guidelines and clinical trials is derived from complex data sources. Matches provided by the platform are suggestions based on available data and may not reflect the most current protocols or your complete clinical picture. Always review these options with a qualified oncologist.",
        ],
      },
      {
        heading: "Emergency Situations",
        content: [
          "Polaris is not designed for emergency use. We do not monitor the platform for urgent medical issues. If you are experiencing a medical emergency, please call 911 or visit the nearest emergency room immediately.",
        ],
      },
      {
        heading: "Consult Your Physician",
        content: [
          "Always seek the advice of your physician or other qualified health provider with any questions you may have regarding a medical condition. Never disregard professional medical advice or delay in seeking it because of something you have read on Polaris.",
        ],
      },
    ],
  },
};
