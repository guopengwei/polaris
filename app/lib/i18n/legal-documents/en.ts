import type { LegalDocumentsContent } from "../legal-documents";

export const legalDocuments = {
  terms: {
    title: "Terms of Service",
    description:
      "These terms govern your access to and use of the Polaris platform, including our web application, mobile interfaces, and AI-powered services.",
    sections: [
      {
        heading: "Acceptance of Terms",
        content: [
          "By accessing or using Polaris, you agree to be bound by these Terms of Service and our Privacy Policy. Polaris is a product of DPATH PTE. LTD., a Singapore company. Polaris is a healthcare care-coordination and health-record management platform intended to help patients and their authorized caregivers organize information and collaborate with clinical and caregivers. If you do not agree to these terms, you are strictly prohibited from using the Service.",
        ],
      },
      {
        heading: "Eligibility & Local Law Compliance",
        content: [
          "By creating an account, you represent and warrant that you are at least 18 years of age (or the age of majority in your jurisdiction). If you are a minor, a parent or legal guardian must create and supervise the account.",
          "You may use Polaris only in jurisdictions where it is lawful to do so and in compliance with all applicable local laws and regulations, including those relating to health information privacy and data export.",
        ],
      },
      {
        heading: "Use of Services",
        content: [
          "You agree to use Polaris solely for lawful purposes and in strict accordance with these terms. Do not upload or share health information about another person unless you have their explicit authorization. You are responsible for protecting the privacy of Protected Health Information (PHI) and respecting the rights of your care team members.",
          "The platform uses advanced technologies, including Google Gemini AI models provided by Google, to process documents and surface insights. AI-generated content is provided strictly for informational purposes, may be incomplete or inaccurate, and must be reviewed and verified by you and your healthcare professionals.",
          "You must not misuse the Service, including by attempting to access data you are not authorized to see, interfering with the platform, or reverse engineering or scraping the software, except as permitted by law.",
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
        heading: "Caregivers Collaboration",
        content: [
          "Polaris allows you to invite family, friends, or professionals to your 'Caregivers'. You control the specific permissions granted to each member, such as access to documents, biomarkers, or messaging.",
          "Supported security-sensitive Caregiver actions in the Support Workspace are recorded for audit and security monitoring. Audit coverage must be validated for each workflow. You are responsible for managing who has access to your health data.",
        ],
      },
      {
        heading: "Payments & Rewards",
        content: [
          "Certain premium features or services may be billed via our payment processor, Stripe. Fees, taxes, and billing terms will be disclosed at purchase. All fees are non-refundable unless otherwise required by law.",
          "Polaris may offer reward programs that distribute incentives, such as Amazon gift cards, for engagement. These rewards are processed via external provider APIs and are subject to the terms and conditions of the respective issuers.",
        ],
      },
      {
        heading: "Data Ownership & License",
        content: [
          "You retain full ownership of the medical documents and personal health information you upload to Polaris. By uploading content, you grant us a limited, non-exclusive, worldwide license to host, process, encrypt, and display this information solely for the purpose of providing the Polaris services to you and your designated care team.",
        ],
      },
      {
        heading: "Service Availability & Changes",
        content: [
          "Our platform is built on a distributed edge architecture (Cloudflare Workers) designed for high availability. However, we do not guarantee uninterrupted or error-free operation, and service may be temporarily interrupted for maintenance, updates, or due to factors beyond our control.",
          "We may modify, suspend, or discontinue parts of the Service, or update these Terms, from time to time. If a change materially affects your rights, we will provide reasonable notice as required by law.",
        ],
      },
      {
        heading: "Termination",
        content: [
          "We may suspend or terminate your access to Polaris at any time for violation of these terms, misuse of the platform, or legal requirements. You may terminate your account at any time via your account settings.",
          "Upon termination, your access will cease. We will retain and delete data in accordance with our Privacy Policy and applicable law.",
        ],
      },
      {
        heading: "Disclaimer & Limitation of Liability",
        content: [
          "Polaris is provided “as is” and “as available.” To the maximum extent permitted by applicable law, we disclaim all warranties, express or implied, including warranties of merchantability, fitness for a particular purpose, and non-infringement.",
          "To the maximum extent permitted by applicable law, Polaris and its affiliates will not be liable for indirect, incidental, special, consequential, or punitive damages, or for loss of data, profits, or revenues. Our total liability for any claim related to the Service will not exceed the amounts you have paid us in the 12 months preceding the event giving rise to the claim, unless applicable law requires greater liability.",
        ],
      },
      {
        heading: "Governing Law & Jurisdiction",
        content: [
          "These Terms of Service and any dispute arising out of or in connection with them shall be governed by and construed in accordance with the laws of the Republic of Singapore, without regard to its conflict-of-law provisions.",
          "You agree that the courts of the Republic of Singapore shall have exclusive jurisdiction to settle any dispute or claim arising out of or in connection with these Terms.",
        ],
      },
      {
        heading: "Contact Us",
        content: [
          "If you have questions regarding these Terms of Service, please contact us at support@polaris.dpath.ai.",
        ],
      },
    ],
  },
  privacy: {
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
          "• Usage Data: Interactions with the platform, AI assistant queries, and caregivers activities (logged for audit purposes).",
          "• Device Data: Technical information such as browser type and device identifiers for security and analytics.",
        ],
      },
      {
        heading: "How We Use Your Information",
        content: [
          "We use your data to:",
          "• Provide Core Services: Storing documents, generating health timelines, and facilitating care team messaging.",
          "• Optional AI Processing: When a feature and its deployment controls are enabled, data may be sent to the processors identified in the applicable notice. Review the feature notice before use.",
          "• Improve Services: We use operational telemetry that is designed to exclude health-record content. Health records are not authorized for research or model improvement without a separate opt-in.",
          "• Legal and Security Operations: Meeting applicable obligations and maintaining supported security audit records.",
        ],
      },
      {
        heading: "Legal Basis & Consent",
        content: [
          "We process your personal information to provide the Service, to comply with legal obligations, and with your consent where required. Health data is processed only with your explicit consent or as otherwise permitted by applicable law.",
          "You may withdraw consent at any time through your account settings or by contacting us, but this may limit your ability to use certain features.",
          "Our processing of personal data is also subject to the Singapore Personal Data Protection Act 2012 (PDPA), which sets out obligations for the collection, use, and disclosure of personal data.",
        ],
      },
      {
        heading: "Data Sharing & Disclosures",
        content: [
          "We strictly limit data sharing to:",
          "• Your Care Team: Information is shared only with the specific Caregivers and clinicians you explicitly invite and authorize.",
          "• Service Providers: We use third-party processors such as Cloudflare, Google, and Stripe for disclosed purposes. The operator of each deployment must verify the applicable contracts, regions, retention settings, and any required business-associate agreement before handling regulated health data.",
          "• Legal Requirements: We may disclose information if required by law or to protect the safety of our users.",
          "• Optional Research Data: Research disclosure requires a separate campaign-specific opt-in and an approved release process. De-identification reduces but does not eliminate privacy risk.",
          "We strictly do NOT sell your personal health information or share it for marketing purposes.",
        ],
      },
      {
        heading: "Data Retention & Deletion",
        content: [
          "We retain your personal and health data for as long as needed to provide the Service and to meet legal and regulatory requirements. Retention periods vary based on the type of data and your jurisdiction.",
          "When you delete your account, we will delete or de-identify your data within a reasonable time, except where we must retain it for legal, security, or audit purposes.",
        ],
      },
      {
        heading: "International Transfers",
        content: [
          "Polaris is hosted on global infrastructure. If you use the Service from outside the country where our servers are located, your data may be transferred to and processed in other countries.",
          "We use appropriate safeguards for such transfers as required by applicable law (for example, standard contractual clauses for EEA/UK users).",
        ],
      },
      {
        heading: "Data Security",
        content: [
          "Polaris includes layered security controls that must be validated for each deployment:",
          "• Encryption: TLS protects data in transit. Application-level AES-GCM currently protects selected caches and secrets; other stored data relies on configured infrastructure protections.",
          "• Access Control: Role-based access controls ensure only authorized users can access specific data.",
          "• Infrastructure: The platform uses edge infrastructure and logical isolation controls. Infrastructure capability alone does not establish regulatory compliance.",
        ],
      },
      {
        heading: "Children's Privacy",
        content: [
          "Polaris is not directed to children under 13 (or another age threshold under local law) and we do not knowingly collect their personal data without parental consent.",
          "If you believe a child has provided us data without appropriate consent, contact us so we can take appropriate action.",
        ],
      },
      {
        heading: "Your Rights & Choices",
        content: [
          "You have the right to:",
          "• Access and export your health data.",
          "• Update or correct your personal information.",
          "• Revoke access for Caregivers at any time.",
          "• Delete your account and associated data, subject to retention required by law.",
          "• Request restriction or objection to certain processing, and data portability, where provided by local law.",
          "• Lodge a complaint with your local data protection authority, where applicable.",
          "Depending on your jurisdiction, you may have additional rights under local data protection laws, such as the right to erasure, data portability, restriction of processing, or objection to automated decision-making.",
        ],
      },
      {
        heading: "Changes to This Policy",
        content: [
          "We may update this Privacy Policy from time to time. We will post the updated version in Polaris and update any effective date if included. If a change materially affects your rights, we will provide notice as required by law.",
        ],
      },
      {
        heading: "Contact Us",
        content: [
          "For privacy-related inquiries or to exercise your data rights, please contact our Privacy Officer at support@polaris.dpath.ai.",
        ],
      },
    ],
  },
  medical: {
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
          "Our platform uses advanced Artificial Intelligence (AI) to process medical documents. While we strive for accuracy, AI models can make errors ('hallucinations') or misinterpret complex clinical data.",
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
          "Polaris is not designed for emergency use and we do not monitor the platform for urgent medical issues. If you are experiencing a medical emergency, call your local emergency number (for example, 911 in the U.S.) or go to the nearest emergency department immediately.",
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
  security: {
    title: "Security",
    description:
      "How Polaris protects your sensitive health information through industry-leading security practices and infrastructure.",
    sections: [
      {
        heading: "Data Encryption",
        content: [
          "Polaris is designed to use TLS for network transport. Application-level AES-GCM protects selected caches and secrets; health records and other stored data rely on the configured storage provider's protections unless a deployment adds application-level envelope encryption.",
          "Deployment operators must validate key management, storage encryption, access policy, backup, retention, and rotation settings before handling sensitive data.",
        ],
      },
      {
        heading: "Authentication & Access Control",
        content: [
          "Polaris uses explicit header-based authentication to verify every request. We support secure sign-in methods including email/password and Google OAuth.",
          "Role-based access controls ensure that only authorized users can access specific data. You control who can view or manage your health information through granular permission settings.",
        ],
      },
      {
        heading: "Infrastructure Security",
        content: [
          "Our platform runs on Cloudflare's global edge network, providing enterprise-grade security, DDoS protection, and high availability. Data is processed in secure, isolated environments.",
          "We employ strict network security policies, regular security audits, and continuous monitoring to detect and respond to potential threats.",
        ],
      },
      {
        heading: "Audit Logging",
        content: [
          "Polaris records audit events for supported security-sensitive and clinical actions. Coverage varies by workflow and must be validated; we do not claim that every read is currently captured.",
          "Available audit history supports investigation and accountability, subject to configured retention and access controls.",
        ],
      },
      {
        heading: "Compliance & Standards",
        content: [
          "Polaris includes controls that may support regulated deployments, but the software and infrastructure do not by themselves establish HIPAA, GDPR, or PDPA compliance.",
          "Each operator must complete jurisdiction-specific legal, security, contractual, and configuration review before processing regulated health data.",
          "Applicable privacy laws may include HIPAA, GDPR, and Singapore's PDPA, depending on the operator, users, purpose, and location.",
        ],
      },
      {
        heading: "Secure Development",
        content: [
          "Our development team follows secure coding practices, including regular code reviews, automated security testing, and vulnerability scanning.",
          "We use timing-safe comparison for sensitive operations and implement protections against common web vulnerabilities (OWASP Top 10).",
        ],
      },
      {
        heading: "Incident Response",
        content: [
          "We maintain an incident response plan to quickly address any security events. In the unlikely event of a data breach, we will notify affected users as required by applicable law.",
          "If you discover a security vulnerability, please report it to security@polaris.dpath.ai.",
        ],
      },
    ],
  },
} satisfies LegalDocumentsContent;
