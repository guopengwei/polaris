import type { LanguageCode } from "./types";

export type LegalDocumentSection = {
  heading: string;
  content: string[];
};

export type LegalDocument = {
  title: string;
  description: string;
  sections: LegalDocumentSection[];
};

export type LegalDocumentsContent = {
  terms: LegalDocument;
  privacy: LegalDocument;
  medical: LegalDocument;
  security: LegalDocument;
};

export const legalDocuments = {
  en: {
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
            "All actions taken by Caregivers within the Support Workspace are recorded in an immutable audit log for compliance and security monitoring. You are responsible for managing who has access to your health data.",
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
            "• AI Processing: We utilize Google Gemini AI models (provided by Google) to extract structured data from your documents and provide clinical insights. Data sent to these models is processed securely.",
            "• Improve Services: Aggregated and anonymized data helps us optimize platform performance and user experience.",
            "• Compliance: Fulfilling regulatory requirements, including HIPAA audit logging.",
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
            "• Service Providers: We use trusted third-party processors (e.g., Cloudflare, Google, Stripe) who act as Business Associates and are contractually bound to protect your PHI.",
            "• Legal Requirements: We may disclose information if required by law or to protect the safety of our users.",
            "• De-identified/Aggregated Data: We may share or publish de-identified or aggregated information that cannot reasonably identify you.",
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
            "Polaris employs industry-leading security measures:",
            "• Encryption: Data is encrypted in transit (TLS) and at rest (AES-GCM), including cached AI responses.",
            "• Access Control: Role-based access controls ensure only authorized users can access specific data.",
            "• Infrastructure: Our platform runs on a secure, HIPAA-ready edge infrastructure with strict isolation.",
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
            "All data transmitted to and from Polaris is encrypted using TLS (Transport Layer Security). Your health records and personal information are encrypted at rest using AES-GCM encryption, including cached AI responses.",
            "Encryption keys are managed securely and rotated regularly to maintain the highest level of protection for your sensitive data.",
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
            "All access to patient data is logged in an immutable audit trail. This includes who accessed what data, when, and what actions were taken.",
            "Audit logs help ensure accountability and enable you to review activity on your account at any time.",
          ],
        },
        {
          heading: "Compliance & Standards",
          content: [
            "Polaris is designed with healthcare compliance in mind. We implement security controls aligned with HIPAA requirements for protecting Protected Health Information (PHI).",
            "Our security practices follow industry standards and best practices for healthcare data protection.",
            "In addition, Polaris complies with the Singapore Personal Data Protection Act 2012 (PDPA) and its amendments, which govern the collection, use, disclosure, and care of personal data in Singapore.",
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
  },
  es: {
    terms: {
      title: "Términos del Servicio",
      description:
        "Estos términos regulan su acceso y uso de la plataforma Polaris, incluida nuestra aplicación web, interfaces móviles y servicios impulsados por IA.",
      sections: [
        {
          heading: "Aceptación de los Términos",
          content: [
            "Al acceder o usar Polaris, usted acepta estos Términos del Servicio y nuestra Política de Privacidad. Polaris es un producto de DPATH PTE. LTD., una empresa de Singapur. Polaris es una plataforma de coordinación de la atención y gestión de historiales de salud destinada a ayudar a pacientes y a sus cuidadores autorizados a organizar información y colaborar con equipos clínicos y de apoyo. Si no acepta, no use el Servicio.",
          ],
        },
        {
          heading: "Elegibilidad y cumplimiento de leyes locales",
          content: [
            "Debe tener al menos 18 años (o la mayoría de edad donde viva) para crear una cuenta. Si es menor, un padre, madre o tutor legal debe crear y supervisar la cuenta.",
            "Solo puede usar Polaris en jurisdicciones donde sea legal hacerlo y en cumplimiento de todas las leyes y regulaciones locales aplicables, incluidas las relacionadas con la privacidad de la información de salud y la exportación de datos.",
          ],
        },
        {
          heading: "Uso de los Servicios",
          content: [
            "Se compromete a usar Polaris solo para fines legales y de acuerdo con estos términos. No suba ni comparta información de salud de otra persona salvo que cuente con su autorización explícita. Es responsable de proteger la privacidad de la Información de Salud Protegida (PHI) y de respetar los derechos de los miembros de su equipo de atención.",
            "La plataforma utiliza tecnologías avanzadas, incluida la IA de Google Gemini (proporcionada por Google), para procesar documentos y generar información. El contenido generado por IA se ofrece solo con fines informativos, puede ser incompleto o inexacto y debe ser revisado y verificado por usted y sus profesionales de la salud.",
            "No debe hacer un uso indebido del Servicio, por ejemplo intentar acceder a datos para los que no está autorizado, interferir con la plataforma o realizar ingeniería inversa o extracción automatizada del software, salvo que la ley lo permita.",
          ],
        },
        {
          heading: "Cuentas de Usuario y Seguridad",
          content: [
            "Es responsable de mantener la confidencialidad de sus credenciales y de todas las actividades que ocurran en su cuenta. Empleamos estrictas medidas de seguridad, incluida la autenticación explícita basada en encabezados y el cifrado, para proteger su cuenta.",
            "Debe notificar inmediatamente al soporte de Polaris cualquier uso no autorizado o sospecha de violación de seguridad. Nos reservamos el derecho de suspender cuentas que muestren actividad sospechosa o violen nuestras políticas de seguridad.",
          ],
        },
        {
          heading: "Colaboración con el Equipo de Apoyo",
          content: [
            "Polaris le permite invitar a familiares, amigos o profesionales a su «Equipo de Apoyo». Controla los permisos específicos que recibe cada miembro, como acceso a documentos, biomarcadores o mensajería.",
            "Todas las acciones realizadas por los miembros del Equipo de Apoyo en el Espacio de Trabajo de Apoyo se registran en un registro de auditoría inmutable para fines de cumplimiento y seguridad. Es responsable de gestionar quién puede acceder a sus datos de salud.",
          ],
        },
        {
          heading: "Pagos y Recompensas",
          content: [
            "Algunas funciones o servicios premium pueden facturarse a través de nuestro procesador de pagos, Stripe. Las tarifas, impuestos y condiciones de facturación se mostrarán al momento de la compra. Todas las tarifas son no reembolsables salvo que la ley exija lo contrario.",
            "Polaris puede ofrecer programas de recompensas que distribuyen incentivos, como tarjetas de regalo de Amazon, por participación. Estas recompensas se procesan mediante APIs de proveedores externos y están sujetas a los términos y condiciones de los emisores respectivos.",
          ],
        },
        {
          heading: "Propiedad de los Datos y Licencia",
          content: [
            "Conserva la propiedad completa de los documentos médicos y la información de salud personal que sube a Polaris. Al cargar contenido, nos concede una licencia limitada y no exclusiva para alojar, procesar, cifrar y mostrar esta información únicamente con el fin de brindarle los servicios de Polaris a usted y a su equipo de atención designado.",
          ],
        },
        {
          heading: "Disponibilidad del Servicio y Cambios",
          content: [
            "Nuestra plataforma está construida sobre una arquitectura distribuida en el perímetro (Cloudflare Workers) diseñada para alta disponibilidad. Sin embargo, no garantizamos un funcionamiento ininterrumpido o sin errores, y el servicio puede interrumpirse temporalmente por mantenimiento, actualizaciones o factores fuera de nuestro control.",
            "Podemos modificar, suspender o discontinuar partes del Servicio, o actualizar estos términos, de vez en cuando. Si un cambio afecta de forma material sus derechos, proporcionaremos un aviso razonable según lo exija la ley.",
          ],
        },
        {
          heading: "Terminación",
          content: [
            "Podemos suspender o terminar su acceso a Polaris en cualquier momento por violación de estos términos, uso indebido de la plataforma o requisitos legales. Puede cerrar su cuenta en cualquier momento desde la configuración.",
            "Tras la terminación, su acceso cesará. Conservaremos y eliminaremos los datos de acuerdo con nuestra Política de Privacidad y la ley aplicable.",
          ],
        },
        {
          heading:
            "Exenciones de responsabilidad y limitación de responsabilidad",
          content: [
            "Polaris se proporciona «tal cual» y «según disponibilidad». En la máxima medida permitida por la ley aplicable, rechazamos todas las garantías, expresas o implícitas, incluidas las garantías de comerciabilidad, idoneidad para un propósito particular y no infracción.",
            "En la máxima medida permitida por la ley aplicable, Polaris y sus afiliados no serán responsables de daños indirectos, incidentales, especiales, consecuentes o punitivos, ni de pérdida de datos, ganancias o ingresos. Nuestra responsabilidad total por cualquier reclamación relacionada con el Servicio no excederá las cantidades que nos haya pagado en los 12 meses anteriores al hecho que dio lugar a la reclamación, salvo que la ley exija una responsabilidad mayor.",
          ],
        },
        {
          heading: "Ley aplicable y jurisdicción",
          content: [
            "Estos Términos del Servicio y cualquier disputa que surja de ellos o en relación con ellos se regirán e interpretarán de acuerdo con las leyes de la República de Singapur, sin tener en cuenta sus disposiciones sobre conflictos de leyes.",
            "Usted acepta que los tribunales de la República de Singapur tendrán jurisdicción exclusiva para resolver cualquier disputa o reclamación que surja de estos Términos o en relación con ellos.",
          ],
        },
        {
          heading: "Contáctanos",
          content: [
            "Si tienes preguntas sobre estos Términos del Servicio, comunícate con nosotros en support@polaris.dpath.ai.",
          ],
        },
      ],
    },
    privacy: {
      title: "Política de Privacidad",
      description:
        "Tu privacidad es fundamental. Esta política detalla cómo Polaris recopila, protege, utiliza y comparte tus datos de salud sensibles.",
      sections: [
        {
          heading: "Información que recopilamos",
          content: [
            "Recopilamos la información necesaria para prestar nuestros servicios, incluyendo:",
            "• Información de la cuenta: nombre, correo electrónico y credenciales de autenticación.",
            "• Datos de salud: documentos médicos, lecturas de biomarcadores, eventos de la línea de tiempo y síntomas auto reportados.",
            "• Datos de uso: interacciones con la plataforma, consultas al asistente de IA y actividades del equipo de apoyo (registradas para auditoría).",
            "• Datos del dispositivo: información técnica como el tipo de navegador y los identificadores de dispositivo para seguridad y análisis.",
          ],
        },
        {
          heading: "Cómo usamos tu información",
          content: [
            "Usamos tus datos para:",
            "• Proveer servicios básicos: almacenar documentos, generar líneas de tiempo de salud y facilitar la mensajería del equipo de atención.",
            "• Procesamiento con IA: utilizamos los modelos de IA de Google Gemini (proporcionados por Google) para extraer datos estructurados de tus documentos y ofrecer información clínica. Los datos enviados a estos modelos se procesan de forma segura.",
            "• Mejorar servicios: los datos agregados y anonimizados nos ayudan a optimizar el rendimiento y la experiencia de la plataforma.",
            "• Cumplimiento: cumplir requisitos regulatorios, incluido el registro de auditoría HIPAA.",
          ],
        },
        {
          heading: "Base legal y consentimiento",
          content: [
            "Procesamos tu información personal para prestar el Servicio, cumplir obligaciones legales y, cuando sea necesario, con tu consentimiento. Los datos de salud se procesan solo con tu consentimiento explícito o según lo permita la ley aplicable.",
            "Puedes retirar tu consentimiento en cualquier momento desde la configuración de tu cuenta o contactándonos, pero esto puede limitar el uso de ciertas funciones.",
            "Nuestro tratamiento de datos personales también está sujeto al Reglamento General de Protección de Datos (RGPD) de la UE cuando sea aplicable, así como a los principios generales de protección de datos vigentes en Latinoamérica.",
          ],
        },
        {
          heading: "Compartición y divulgación de datos",
          content: [
            "Limitamos estrictamente el intercambio de datos a:",
            "• Tu equipo de atención: la información se comparte solo con los miembros del Equipo de Apoyo y los clínicos que invites y autorices explícitamente.",
            "• Proveedores de servicios: utilizamos procesadores externos de confianza (p. ej., Cloudflare, Google, Stripe) que actúan como asociados comerciales y están contractualmente obligados a proteger tu PHI.",
            "• Requisitos legales: podemos divulgar información si la ley lo exige o para proteger la seguridad de nuestros usuarios.",
            "• Datos desidentificados/agregados: podemos compartir o publicar información desidentificada o agregada que no pueda identificarte razonablemente.",
            "No vendemos tu información de salud personal ni la compartimos con fines de marketing.",
          ],
        },
        {
          heading: "Retención y eliminación de datos",
          content: [
            "Conservamos tus datos personales y de salud el tiempo necesario para prestar el Servicio y cumplir requisitos legales y regulatorios. Los periodos de retención varían según el tipo de datos y tu jurisdicción.",
            "Cuando elimines tu cuenta, eliminaremos o desidentificaremos tus datos en un plazo razonable, excepto cuando debamos conservarlos por motivos legales, de seguridad o auditoría.",
          ],
        },
        {
          heading: "Transferencias internacionales",
          content: [
            "Polaris se aloja en infraestructura global. Si usas el Servicio desde fuera del país donde se ubican nuestros servidores, tus datos pueden transferirse y procesarse en otros países.",
            "Aplicamos salvaguardas adecuadas para dichas transferencias según lo exija la ley aplicable (por ejemplo, cláusulas contractuales estándar para usuarios del EEE/Reino Unido).",
          ],
        },
        {
          heading: "Seguridad de los datos",
          content: [
            "Polaris aplica medidas de seguridad líderes en la industria:",
            "• Cifrado: los datos se cifran en tránsito (TLS) y en reposo (AES-GCM), incluyendo las respuestas en caché de la IA.",
            "• Control de acceso: los controles basados en roles garantizan que solo los usuarios autorizados puedan acceder a datos específicos.",
            "• Infraestructura: nuestra plataforma se ejecuta en una infraestructura segura, preparada para HIPAA, con un aislamiento estricto.",
          ],
        },
        {
          heading: "Privacidad de menores",
          content: [
            "Polaris no está dirigido a menores de 16 años (o la edad establecida por su Estado miembro de la UE, que puede ser tan baja como 13 años) y no recopilamos deliberadamente sus datos personales sin el consentimiento de sus padres o tutores.",
            "Si crees que un menor nos ha proporcionado datos sin el consentimiento adecuado, contáctanos para que podamos tomar medidas.",
          ],
        },
        {
          heading: "Tus derechos y opciones",
          content: [
            "Tienes derecho a:",
            "• Acceder y exportar tus datos de salud.",
            "• Actualizar o corregir tu información personal.",
            "• Revocar el acceso de los miembros del Equipo de Apoyo en cualquier momento.",
            "• Eliminar tu cuenta y los datos asociados, sujeto a los periodos de retención requeridos por ley.",
            "• Solicitar la limitación u oposición a ciertos tratamientos y la portabilidad de datos cuando lo permita la ley local.",
            "• Presentar una reclamación ante tu autoridad local de protección de datos, cuando corresponda.",
            "En virtud del RGPD de la UE, también puedes tener derecho a: la supresión de tus datos (derecho al olvido), la portabilidad de datos, la restricción del tratamiento y la oposición a decisiones automatizadas, incluida la elaboración de perfiles.",
          ],
        },
        {
          heading: "Cambios a esta política",
          content: [
            "Podemos actualizar esta Política de Privacidad ocasionalmente. Publicaremos la versión actualizada en Polaris y, si corresponde, actualizaremos la fecha de entrada en vigor. Si un cambio afecta materialmente tus derechos, te lo notificaremos según lo exija la ley.",
          ],
        },
        {
          heading: "Contáctanos",
          content: [
            "Para consultas relacionadas con la privacidad o para ejercer tus derechos sobre los datos, comunícate con nuestro Oficial de Privacidad en support@polaris.dpath.ai.",
          ],
        },
      ],
    },
    medical: {
      title: "Descargo de responsabilidad médica",
      description:
        "Limitaciones importantes relacionadas con la información médica y los conocimientos generados por IA que ofrece Polaris.",
      sections: [
        {
          heading: "No es asesoramiento médico",
          content: [
            "Polaris es una herramienta de gestión de salud, no un proveedor médico. El contenido, incluidas las síntesis generadas por IA, las coincidencias con guías NCCN, los posibles ensayos clínicos y las extracciones de la línea de tiempo, tiene fines informativos y educativos.",
            "El uso de Polaris no crea una relación médico-paciente. La información proporcionada no sustituye el asesoramiento, diagnóstico o tratamiento médico profesional.",
          ],
        },
        {
          heading: "Limitaciones y precisión de la IA",
          content: [
            "Nuestra plataforma utiliza Inteligencia Artificial avanzada (IA) para procesar documentos médicos. Aunque buscamos precisión, los modelos de IA pueden cometer errores («alucinaciones») o interpretar de forma incorrecta datos clínicos complejos.",
            "Debes verificar todos los conocimientos generados por IA, los biomarcadores extraídos y los eventos de la línea de tiempo con tus registros médicos originales y consultar a tu profesional de la salud antes de tomar decisiones basadas en estos datos.",
          ],
        },
        {
          heading: "Guías clínicas y ensayos",
          content: [
            "La información sobre guías NCCN y ensayos clínicos proviene de fuentes de datos complejas. Las coincidencias que ofrece la plataforma son sugerencias basadas en los datos disponibles y pueden no reflejar los protocolos más recientes ni tu cuadro clínico completo. Repasa siempre estas opciones con un oncólogo calificado.",
          ],
        },
        {
          heading: "Situaciones de emergencia",
          content: [
            "Polaris no está diseñado para uso en emergencias y no monitoreamos la plataforma para detectar problemas médicos urgentes. Si tienes una emergencia médica, llama a tu número local de emergencias (por ejemplo, 911 en EE. UU.) o acude de inmediato al servicio de urgencias más cercano.",
          ],
        },
        {
          heading: "Consulta a tu médico",
          content: [
            "Busca siempre el consejo de tu médico u otro profesional de la salud calificado ante cualquier pregunta relacionada con una condición médica. Nunca ignores ni retrases el consejo médico profesional debido a algo que hayas leído en Polaris.",
          ],
        },
      ],
    },
    security: {
      title: "Seguridad",
      description:
        "Cómo Polaris protege tu información de salud sensible mediante prácticas de seguridad e infraestructura líderes en la industria.",
      sections: [
        {
          heading: "Cifrado de datos",
          content: [
            "Todos los datos transmitidos hacia y desde Polaris están cifrados mediante TLS (Transport Layer Security). Tus registros de salud e información personal están cifrados en reposo utilizando cifrado AES-GCM, incluyendo las respuestas de IA en caché.",
            "Las claves de cifrado se gestionan de forma segura y se rotan regularmente para mantener el más alto nivel de protección de tus datos sensibles.",
          ],
        },
        {
          heading: "Autenticación y control de acceso",
          content: [
            "Polaris utiliza autenticación explícita basada en encabezados para verificar cada solicitud. Admitimos métodos de inicio de sesión seguros, incluyendo correo electrónico/contraseña y Google OAuth.",
            "Los controles de acceso basados en roles garantizan que solo los usuarios autorizados puedan acceder a datos específicos. Tú controlas quién puede ver o gestionar tu información de salud mediante configuraciones de permisos detalladas.",
          ],
        },
        {
          heading: "Seguridad de la infraestructura",
          content: [
            "Nuestra plataforma se ejecuta en la red global de borde de Cloudflare, proporcionando seguridad de nivel empresarial, protección contra DDoS y alta disponibilidad. Los datos se procesan en entornos seguros y aislados.",
            "Empleamos políticas estrictas de seguridad de red, auditorías de seguridad regulares y monitoreo continuo para detectar y responder a posibles amenazas.",
          ],
        },
        {
          heading: "Registro de auditoría",
          content: [
            "Todo acceso a los datos del paciente se registra en un registro de auditoría inmutable. Esto incluye quién accedió a qué datos, cuándo y qué acciones se realizaron.",
            "Los registros de auditoría ayudan a garantizar la responsabilidad y te permiten revisar la actividad en tu cuenta en cualquier momento.",
          ],
        },
        {
          heading: "Cumplimiento y estándares",
          content: [
            "Polaris está diseñado teniendo en cuenta el cumplimiento sanitario. Implementamos controles de seguridad alineados con los requisitos de HIPAA para proteger la Información de Salud Protegida (PHI).",
            "Nuestras prácticas de seguridad siguen los estándares de la industria y las mejores prácticas para la protección de datos de salud.",
            "Además, Polaris cumple con el Reglamento General de Protección de Datos (RGPD) de la UE cuando sea aplicable, así como con los principios generales de protección de datos vigentes en Latinoamérica.",
          ],
        },
        {
          heading: "Desarrollo seguro",
          content: [
            "Nuestro equipo de desarrollo sigue prácticas de codificación segura, incluyendo revisiones de código regulares, pruebas de seguridad automatizadas y escaneo de vulnerabilidades.",
            "Utilizamos comparación segura en tiempo para operaciones sensibles e implementamos protecciones contra vulnerabilidades web comunes (OWASP Top 10).",
          ],
        },
        {
          heading: "Respuesta a incidentes",
          content: [
            "Mantenemos un plan de respuesta a incidentes para abordar rápidamente cualquier evento de seguridad. En el improbable caso de una violación de datos, notificaremos a los usuarios afectados según lo requiera la ley aplicable.",
            "Si descubres una vulnerabilidad de seguridad, por favor repórtala a security@polaris.dpath.ai.",
          ],
        },
      ],
    },
  },
  zh: {
    terms: {
      title: "服务条款",
      description:
        "这些条款约束您对 Polaris 平台的访问和使用，包括我们的 Web 应用、移动界面以及由 AI 驱动的服务。",
      sections: [
        {
          heading: "条款接受",
          content: [
            "访问或使用 Polaris 即表示您同意本服务条款及我们的隐私政策。Polaris 是 DPATH PTE. LTD.（一家新加坡公司）的产品。Polaris 是一款用于协调护理和管理健康记录的平台，旨在帮助患者及其经授权的照护者整理信息并与临床及支持团队协作。如您不同意，请勿使用本服务。",
          ],
        },
        {
          heading: "资格与遵守当地法律",
          content: [
            "您必须年满 18 周岁（或您所在地的法定成年年龄）才能创建账户。如为未成年人，须由父母或法定监护人创建并监督账户使用。",
            "您只能在法律允许的地区使用 Polaris，并须遵守所有适用的当地法律和法规，包括与健康信息隐私和数据跨境/出口相关的规定。",
          ],
        },
        {
          heading: "服务使用",
          content: [
            "您同意仅出于合法目的并依照本条款使用 Polaris。除非获得对方明确授权，否则不得上传或分享他人的健康信息。您有责任保护受保护健康信息 (PHI) 的隐私，并尊重护理团队成员的权利。",
            "平台使用包括 Google Gemini 人工智能（由 Google 提供）在内的先进技术来处理文档并提供洞察。AI 生成的内容仅供参考，可能不完整或存在错误，必须由您及您的医疗专业人员审阅和核实。",
            "您不得滥用本服务，例如试图访问未获授权的数据、干扰平台运行，或对软件进行反向工程或自动化抓取（法律允许的除外）。",
          ],
        },
        {
          heading: "用户账户与安全",
          content: [
            "您有责任保管账户凭证，并对账户下发生的所有活动负责。我们采用严格的安全措施，包括显式的基于请求头的身份验证和加密，以保护您的账户。",
            "如发现未经授权的使用或疑似安全漏洞，您必须立即通知 Polaris 支持。我们保留暂停存在可疑活动或违反安全策略账户的权利。",
          ],
        },
        {
          heading: "支持团队协作",
          content: [
            "Polaris 允许您邀请家人、朋友或专业人士加入您的“支持团队”。您可以为每位成员分配特定权限，例如访问文档、生物标记或消息功能。",
            "支持团队成员在支持工作区内的所有操作都会记录在不可篡改的审计日志中，以满足合规和安全监控需求。您负责管理谁可以访问您的健康数据。",
          ],
        },
        {
          heading: "支付与奖励",
          content: [
            "某些高级功能或服务可能通过我们的支付处理方 Stripe 计费。费用、税费及计费条款将在购买时披露。除法律另有规定外，所有费用均不予退还。",
            "Polaris 可能提供奖励计划，通过外部供应商 API 发放如亚马逊礼品卡等激励。这些奖励受各发行方的条款与条件约束。",
          ],
        },
        {
          heading: "数据所有权与许可",
          content: [
            "您保留上传至 Polaris 的医疗文件和个人健康信息的全部所有权。上传内容即表示您授予我们有限的、非排他性的许可，仅用于为您及指定的护理团队提供 Polaris 服务，以托管、处理、加密和展示这些信息。",
          ],
        },
        {
          heading: "服务可用性与变更",
          content: [
            "我们的平台构建在分布式边缘架构（Cloudflare Workers）之上，以实现高可用性。但我们不保证服务持续不中断或无错误，服务可能因维护、更新或不可控因素而临时中断。",
            "我们可能不时修改、暂停或停止部分服务，或更新本条款。如变更对您的权利产生重大影响，我们将按法律要求提供合理通知。",
          ],
        },
        {
          heading: "终止",
          content: [
            "若您违反条款、滥用平台或因法律要求，我们可随时暂停或终止您对 Polaris 的访问。您可以随时在账户设置中关闭账户。",
            "终止后，您将无法继续访问服务。我们将根据隐私政策及适用法律保留并删除相关数据。",
          ],
        },
        {
          heading: "免责声明与责任限制",
          content: [
            "Polaris 按“现状”和“可用”基础提供。在适用法律允许的最大范围内，我们不提供任何明示或默示保证，包括适销性、特定用途适用性及不侵权保证。",
            "在适用法律允许的最大范围内，Polaris 及其关联方不对任何间接、附带、特殊、后果性或惩罚性损害承担责任，也不对数据、利润或收入的损失负责。我们就本服务相关的任何索赔承担的总责任不超过您在索赔事件发生前 12 个月内向 Polaris 支付的金额，除非法律要求更高的责任。",
          ],
        },
        {
          heading: "适用法律与管辖权",
          content: [
            "本服务条款及因其产生或与之相关的任何争议，均受新加坡共和国法律管辖并据其解释，不考虑其法律冲突条款。",
            "您同意新加坡共和国法院对因本条款产生或与之相关的任何争议或索赔拥有专属管辖权。",
          ],
        },
        {
          heading: "联系我们",
          content: [
            "如对本服务条款有任何疑问，请联系 support@polaris.dpath.ai。",
          ],
        },
      ],
    },
    privacy: {
      title: "隐私政策",
      description:
        "我们非常重视你的隐私。本政策说明 Polaris 如何收集、保护、使用和分享你的敏感健康数据。",
      sections: [
        {
          heading: "我们收集的信息",
          content: [
            "我们仅收集提供服务所必需的信息，包括：",
            "• 账户信息：姓名、电子邮件和身份验证凭据。",
            "• 健康数据：医疗文件、生物标记读数、时间线事件和自报症状。",
            "• 使用数据：与平台的交互、AI 助手查询以及支持团队活动（用于审计记录）。",
            "• 设备数据：用于安全和分析的浏览器类型等技术信息以及设备标识符。",
          ],
        },
        {
          heading: "我们如何使用你的信息",
          content: [
            "我们使用你的数据来：",
            "• 提供核心服务：存储文件、生成健康时间线并促进护理团队消息。",
            "• AI 处理：我们使用 Google Gemini 人工智能模型（由 Google 提供）从文档中提取结构化数据并提供临床洞察。发送到这些模型的数据会被安全处理。",
            "• 改进服务：汇总和匿名化数据帮助我们优化平台性能和用户体验。",
            "• 合规：履行包括 HIPAA 审计日志在内的监管要求。",
          ],
        },
        {
          heading: "法律依据与同意",
          content: [
            "我们处理你的个人信息以提供本服务、履行法律义务，并在法律要求时取得你的同意。健康数据仅在你明确同意或适用法律允许的情况下处理。",
            "你可以随时通过账户设置或联系我们撤回同意，但这可能会限制你使用某些功能。",
            "我们对个人数据的处理还受《中华人民共和国个人信息保护法》（PIPL）的约束，该法规定了个人信息的收集、使用和保护规则。",
          ],
        },
        {
          heading: "数据共享与披露",
          content: [
            "我们严格限制数据共享范围：",
            "• 你的护理团队：信息仅与您明确邀请并授权的支持团队成员及临床人员共享。",
            "• 服务提供商：我们使用可信赖的第三方处理方（如 Cloudflare、Google、Stripe），他们作为业务合作伙伴受合同约束以保护你的 PHI。",
            "• 法律要求：如法律要求或为保护用户安全，我们可能披露信息。",
            "• 去标识/汇总数据：我们可能共享或发布无法合理识别你身份的去标识化或汇总信息。",
            "我们绝不会出售你的个人健康信息或将其用于营销用途。",
          ],
        },
        {
          heading: "数据保留与删除",
          content: [
            "我们会在提供服务及满足法律和监管要求所需的期间内保留你的个人及健康数据。保留期限会因数据类型和你的所在地而有所不同。",
            "当你删除账户时，我们将在合理期限内删除或去标识化你的数据，但法律、安全或审计要求我们保留的除外。",
          ],
        },
        {
          heading: "国际数据传输",
          content: [
            "Polaris 部署在全球基础设施上。如果你在服务器所在国之外使用本服务，你的数据可能会被传输到并在其他国家/地区处理。",
            "我们将按照适用法律采用适当的跨境传输保障措施（例如对 EEA/英国用户使用标准合同条款）。",
          ],
        },
        {
          heading: "数据安全",
          content: [
            "Polaris 采用行业领先的安全措施：",
            "• 加密：数据在传输（TLS）和存储（AES-GCM）时均被加密，包括缓存的 AI 响应。",
            "• 访问控制：基于角色的访问控制确保只有获授权的用户才能访问特定数据。",
            "• 基础设施：我们的平台运行在安全的、符合 HIPAA 的边缘基础设施上，并具备严格的隔离。",
          ],
        },
        {
          heading: "儿童隐私",
          content: [
            "Polaris 不面向 14 岁以下儿童（依据《个人信息保护法》规定），我们不会在未经父母同意的情况下故意收集其个人数据。",
            "如果你认为儿童在未获得适当同意的情况下向我们提供了数据，请联系我们以便我们采取相应措施。",
          ],
        },
        {
          heading: "你的权利与选择",
          content: [
            "你有权：",
            "• 访问并导出你的健康数据。",
            "• 更新或更正你的个人信息。",
            "• 随时撤销支持团队成员的访问权限。",
            "• 删除你的账户及相关数据，但需遵守法律要求的保留期限。",
            "• 在当地法律规定的范围内，请求限制或反对某些处理并要求数据可携带。",
            "• 在适用情况下，向你所在地的数据保护监管机构提出投诉。",
            "根据《个人信息保护法》，您还有权：撤回同意、请求删除个人信息、以及要求对自动化决策进行解释。",
          ],
        },
        {
          heading: "本政策的更新",
          content: [
            "我们可能不时更新本隐私政策。我们将在 Polaris 内发布更新版本，并在适用情况下更新“生效日期”。如更新对你的权利产生重大影响，我们将按法律要求提供通知。",
          ],
        },
        {
          heading: "联系我们",
          content: [
            "如有隐私相关问题或希望行使你的数据权利，请联系 support@polaris.dpath.ai。",
          ],
        },
      ],
    },
    medical: {
      title: "医疗免责声明",
      description: "关于 Polaris 提供的医疗信息和 AI 生成洞察的重要限制。",
      sections: [
        {
          heading: "并非医疗建议",
          content: [
            "Polaris 是健康管理工具，而非医疗服务提供者。包括 AI 生成的摘要、NCCN 指南匹配、临床试验匹配和时间线提取在内的内容，仅供信息和教育用途。",
            "使用 Polaris 并不会建立医生与患者关系。所提供的信息不能替代专业医疗建议、诊断或治疗。",
          ],
        },
        {
          heading: "AI 的限制与准确性",
          content: [
            "我们的平台使用先进的人工智能（AI）处理医疗文档。尽管我们追求准确性，AI 模型可能会出现错误（“幻觉”）或误解复杂的临床数据。",
            "在根据这些数据做出任何决定前，你必须用原始病历核实所有 AI 生成的洞察、提取的生物标记和时间线事件，并咨询你的医疗服务提供者。",
          ],
        },
        {
          heading: "临床指南与试验",
          content: [
            "关于 NCCN 指南和临床试验的信息来自复杂的数据源。平台提供的匹配仅基于可用数据的建议，可能无法反映最新方案或你的完整临床情况。务必与专业肿瘤医生一起审阅这些选项。",
          ],
        },
        {
          heading: "紧急情况",
          content: [
            "Polaris 并非为紧急情况设计，我们也不会监控平台以处理紧急医疗问题。如遇医疗紧急情况，请拨打当地紧急求助电话（例如中国的 120 或美国的 911）或立即前往最近的急诊科。",
          ],
        },
        {
          heading: "咨询医生",
          content: [
            "如对任何疾病有疑问，请务必咨询你的医生或其他合格的医疗专业人员。切勿因为 Polaris 上的内容而忽视或延误寻求专业医疗建议。",
          ],
        },
      ],
    },
    security: {
      title: "安全",
      description:
        "Polaris 如何通过行业领先的安全实践和基础设施保护您的敏感健康信息。",
      sections: [
        {
          heading: "数据加密",
          content: [
            "所有传输到 Polaris 和从 Polaris 传输的数据都使用 TLS（传输层安全）加密。您的健康记录和个人信息使用 AES-GCM 加密进行静态加密，包括缓存的 AI 响应。",
            "加密密钥被安全管理并定期轮换，以保持对您敏感数据的最高级别保护。",
          ],
        },
        {
          heading: "身份验证与访问控制",
          content: [
            "Polaris 使用显式的基于请求头的身份验证来验证每个请求。我们支持安全的登录方式，包括电子邮件/密码和 Google OAuth。",
            "基于角色的访问控制确保只有授权用户才能访问特定数据。您可以通过细粒度的权限设置控制谁可以查看或管理您的健康信息。",
          ],
        },
        {
          heading: "基础设施安全",
          content: [
            "我们的平台运行在 Cloudflare 的全球边缘网络上，提供企业级安全、DDoS 防护和高可用性。数据在安全、隔离的环境中处理。",
            "我们采用严格的网络安全策略、定期安全审计和持续监控，以检测和应对潜在威胁。",
          ],
        },
        {
          heading: "审计日志",
          content: [
            "所有对患者数据的访问都记录在不可篡改的审计日志中。这包括谁访问了什么数据、何时访问以及采取了什么操作。",
            "审计日志有助于确保问责制，并使您能够随时查看账户上的活动。",
          ],
        },
        {
          heading: "合规与标准",
          content: [
            "Polaris 在设计时考虑了医疗合规性。我们实施与 HIPAA 要求一致的安全控制，以保护受保护健康信息（PHI）。",
            "我们的安全实践遵循医疗数据保护的行业标准和最佳实践。",
            "此外，Polaris 遵守《中华人民共和国个人信息保护法》（PIPL），该法规定了在中国境内收集、使用、披露和保护个人数据的义务。",
          ],
        },
        {
          heading: "安全开发",
          content: [
            "我们的开发团队遵循安全编码实践，包括定期代码审查、自动化安全测试和漏洞扫描。",
            "我们对敏感操作使用时间安全比较，并实施针对常见 Web 漏洞（OWASP Top 10）的保护。",
          ],
        },
        {
          heading: "事件响应",
          content: [
            "我们维护事件响应计划，以快速处理任何安全事件。在发生数据泄露的极少数情况下，我们将按照适用法律的要求通知受影响的用户。",
            "如果您发现安全漏洞，请报告至 security@polaris.dpath.ai。",
          ],
        },
      ],
    },
  },
  "zh-Hant": {
    terms: {
      title: "服務條款",
      description:
        "這些條款規範您對 Polaris 平台的存取與使用，包括我們的網頁應用程式、行動介面以及由 AI 驅動的服務。",
      sections: [
        {
          heading: "同意條款",
          content: [
            "存取或使用 Polaris 即表示您同意本服務條款及我們的隱私政策。Polaris 是 DPATH PTE. LTD.（一家新加坡公司）的產品。Polaris 是一個用於協調照護與管理健康紀錄的平台，旨在協助患者及其經授權的照護者整理資訊並與臨床及支援團隊合作。如您不同意，請勿使用本服務。",
          ],
        },
        {
          heading: "資格與遵守當地法律",
          content: [
            "您必須年滿 18 歲（或您所在地的法定成年年齡）才能建立帳戶。如為未成年人，須由父母或法定監護人建立並監督帳戶使用。",
            "您只能在法律允許的司法管轄區使用 Polaris，並須遵守所有適用的當地法律與法規，包括與健康資訊隱私及資料跨境/出口相關的規定。",
          ],
        },
        {
          heading: "服務使用",
          content: [
            "您同意僅出於合法目的並依照本條款使用 Polaris。除非取得對方明確授權，不得上傳或分享他人的健康資訊。您有責任保護受保護健康資訊 (PHI) 的隱私，並尊重照護團隊成員的權利。",
            "平台使用包括 Google Gemini 人工智慧（由 Google 提供）在內的先進技術來處理文件並提供洞察。AI 產生的內容僅供參考，可能不完整或有誤，必須由您及您的醫療專業人員審閱與核實。",
            "您不得濫用本服務，例如嘗試存取未獲授權的資料、干擾平台運作，或對軟體進行逆向工程或自動化擷取（法律允許者除外）。",
          ],
        },
        {
          heading: "使用者帳戶與安全",
          content: [
            "您須對帳戶憑證保密，並對帳戶底下的所有活動負責。我們採取嚴格的安全措施，包括明確的標頭式驗證與加密，以保護您的帳戶。",
            "若發現未經授權的使用或疑似安全漏洞，必須立即通知 Polaris 支援。對於出現可疑活動或違反安全政策的帳戶，我們保留暫停的權利。",
          ],
        },
        {
          heading: "支援團隊協作",
          content: [
            "Polaris 允許您邀請家人、朋友或專業人士加入您的「支援團隊」。您可以為每位成員設定特定權限，例如存取文件、生物標記或訊息功能。",
            "支援團隊成員在支援工作區內的所有操作，皆會記錄於不可竄改的稽核日誌，以符合法規與安全監控。您負責管理誰能存取您的健康資料。",
          ],
        },
        {
          heading: "付款與獎勵",
          content: [
            "某些高級功能或服務可能透過我們的支付處理方 Stripe 收費。費用、稅費及計費條款將於購買時揭露。除法律另有規定外，所有費用均不予退還。",
            "Polaris 可能提供獎勵計畫，透過外部供應商 API 發放如 Amazon 禮物卡等激勵。獎勵須遵守各發行方的條款與條件。",
          ],
        },
        {
          heading: "資料所有權與授權",
          content: [
            "您保有上傳至 Polaris 的醫療文件與個人健康資訊的全部所有權。上傳內容即代表您授予我們有限且非專屬的授權，只為向您與指定照護團隊提供 Polaris 服務而進行託管、處理、加密與展示。",
          ],
        },
        {
          heading: "服務可用性與變更",
          content: [
            "我們的平台建置於分散式邊緣架構（Cloudflare Workers）上，以實現高可用性。但我們不保證服務持續不中斷或無錯誤，服務可能因維護、更新或不可控因素而暫時中斷。",
            "我們可能不時修改、暫停或停止部分服務，或更新本條款。如變更對您的權利造成重大影響，我們將依法律要求提供合理通知。",
          ],
        },
        {
          heading: "終止",
          content: [
            "若您違反條款、濫用平台或因法律要求，我們可隨時暫停或終止您對 Polaris 的存取。您也可隨時在帳戶設定中關閉帳戶。",
            "終止後，您將無法繼續存取服務。我們將依隱私政策及適用法律保留並刪除相關資料。",
          ],
        },
        {
          heading: "免責聲明與責任限制",
          content: [
            "Polaris 以「現狀」及「可用」方式提供。在適用法律允許的最大範圍內，我們不提供任何明示或默示保證，包括適銷性、特定用途適用性及不侵權保證。",
            "在適用法律允許的最大範圍內，Polaris 及其關聯方不對任何間接、附帶、特殊、後果性或懲罰性損害承擔責任，也不對資料、利潤或收入的損失負責。我們就本服務相關的任何索賠承擔的總責任不超過您在索賠事件發生前 12 個月內向 Polaris 支付的金額，除非法律要求更高責任。",
          ],
        },
        {
          heading: "準據法與管轄權",
          content: [
            "本服務條款及因其產生或與之相關的任何爭議，均受新加坡共和國法律管轄並據其解釋，不考慮其法律衝突條款。",
            "您同意新加坡共和國法院對因本條款產生或與之相關的任何爭議或索賠擁有專屬管轄權。",
          ],
        },
        {
          heading: "聯絡我們",
          content: [
            "若你對本服務條款有任何疑問，請聯絡 support@polaris.dpath.ai。",
          ],
        },
      ],
    },
    privacy: {
      title: "隱私權政策",
      description:
        "我們非常重視你的隱私。本政策說明 Polaris 如何蒐集、保護、使用與分享你的敏感健康資料。",
      sections: [
        {
          heading: "我們蒐集的資訊",
          content: [
            "我們僅蒐集提供服務所需的資訊，包括：",
            "• 帳戶資訊：姓名、電子郵件與身分驗證憑證。",
            "• 健康資料：醫療文件、生物標記讀數、時間軸事件與自行回報的症狀。",
            "• 使用資料：與平台的互動、AI 助手提問與支援團隊活動（做為稽核記錄）。",
            "• 裝置資料：例如瀏覽器類型與裝置識別碼等技術資訊，用於安全與分析。",
          ],
        },
        {
          heading: "我們如何使用你的資訊",
          content: [
            "我們使用你的資料以：",
            "• 提供核心服務：儲存文件、建立健康時間軸並協助照護團隊通訊。",
            "• AI 處理：我們使用 Google Gemini 人工智慧模型（由 Google 提供）從文件中擷取結構化資料並提供臨床洞察。傳送至這些模型的資料會被安全處理。",
            "• 改善服務：匯總與匿名化的資料能協助優化平台效能與使用體驗。",
            "• 合規：滿足包括 HIPAA 稽核記錄在內的法規要求。",
          ],
        },
        {
          heading: "法律依據與同意",
          content: [
            "我們處理你的個人資訊以提供本服務、履行法律義務，並在法律要求時取得你的同意。健康資料僅在你明確同意或適用法律允許的情況下處理。",
            "你可隨時透過帳戶設定或聯絡我們撤回同意，但這可能限制你使用某些功能。",
            "我們對個人資料的處理亦受臺灣《個人資料保護法》之規範，該法規定了個人資料之蒐集、處理及利用規則。",
          ],
        },
        {
          heading: "資料分享與揭露",
          content: [
            "我們嚴格限制資料分享範圍：",
            "• 你的照護團隊：資訊僅與你明確邀請與授權的支援團隊成員及臨床人員共享。",
            "• 服務供應商：我們使用值得信任的第三方處理商（如 Cloudflare、Google、Stripe），他們以商業夥伴身分受契約約束以保護你的 PHI。",
            "• 法律要求：若法律要求或為保護使用者安全，我們可能揭露資訊。",
            "• 去識別/彙總資料：我們可能分享或發布無法合理識別你身分的去識別化或彙總資訊。",
            "我們絕不出售你的個人健康資訊，也不會將其用於行銷用途。",
          ],
        },
        {
          heading: "資料保留與刪除",
          content: [
            "我們會在提供服務及滿足法律與監管要求所需的期間內保留你的個人及健康資料。保留期限會因資料類型與你的所在地而不同。",
            "當你刪除帳戶時，我們會在合理期限內刪除或去識別化你的資料，但法律、安全或稽核要求我們保留的除外。",
          ],
        },
        {
          heading: "國際資料傳輸",
          content: [
            "Polaris 佈署於全球基礎設施上。若你在伺服器所在國之外使用本服務，你的資料可能會被傳輸至並在其他國家/地區處理。",
            "我們將依適用法律採取適當的跨境傳輸保障措施（例如對 EEA/英國使用者使用標準合約條款）。",
          ],
        },
        {
          heading: "資料安全",
          content: [
            "Polaris 採用業界領先的安全措施：",
            "• 加密：資料在傳輸（TLS）與儲存（AES-GCM）時皆經加密，包含快取的 AI 回應。",
            "• 存取控制：以角色為基礎的控制機制，確保僅有授權使用者能查看特定資料。",
            "• 基礎設施：平台運行於安全、符合 HIPAA 的邊緣架構，並具備嚴謹的隔離機制。",
          ],
        },
        {
          heading: "兒童隱私",
          content: [
            "Polaris 不面向 13 歲以下兒童（或當地法律規定的其他最低年齡），且未經父母/監護人同意我們不會有意收集其個人資料。",
            "若你認為兒童在未獲得適當同意下提供了資料，請聯絡我們以便採取相應措施。",
          ],
        },
        {
          heading: "你的權利與選擇",
          content: [
            "你擁有以下權利：",
            "• 存取並匯出你的健康資料。",
            "• 更新或更正個人資訊。",
            "• 隨時撤銷支援團隊成員的存取權限。",
            "• 刪除帳戶與相關資料，但須遵守法律規定的保留期間。",
            "• 在當地法律提供的範圍內，要求限制或反對某些處理並要求資料可攜帶。",
            "• 在適用情況下，向你所在地的資料保護主管機關提出申訴。",
            "根據臺灣《個人資料保護法》，您亦有權：查詢或請求閱覽、請求更正或補充、請求刪除、以及請求停止蒐集、處理或利用您的個人資料。",
          ],
        },
        {
          heading: "本政策的變更",
          content: [
            "我們可能不時更新本隱私政策。我們將在 Polaris 中公布更新版本，並在適用時更新「生效日期」。若更新對你的權利造成重大影響，我們將依法律要求提供通知。",
          ],
        },
        {
          heading: "聯絡我們",
          content: [
            "若有隱私相關問題或欲行使資料權利，請聯絡 support@polaris.dpath.ai。",
          ],
        },
      ],
    },
    medical: {
      title: "醫療免責聲明",
      description: "關於 Polaris 提供的醫療資訊與 AI 產生洞察的重要限制。",
      sections: [
        {
          heading: "非醫療建議",
          content: [
            "Polaris 是健康管理工具，並非醫療服務提供者。包括 AI 生成的摘要、NCCN 指南比對、臨床試驗建議及時間軸擷取在內的內容，僅供資訊與教育用途。",
            "使用 Polaris 並不建立醫患關係。提供的資訊無法取代專業的醫療建議、診斷或治療。",
          ],
        },
        {
          heading: "AI 的限制與準確性",
          content: [
            "平台使用先進的人工智慧（AI）處理醫療文件。儘管我們追求準確，AI 模型仍可能出現錯誤（「幻覺」）或誤判複雜臨床資料。",
            "在根據這些資料採取任何行動前，你必須以原始病歷核實所有 AI 生成的洞察、生物標記與時間軸事件，並諮詢你的醫療專業人員。",
          ],
        },
        {
          heading: "臨床指引與試驗",
          content: [
            "關於 NCCN 指南與臨床試驗的資訊來源複雜。平台提供的配對僅基於可用資料的建議，可能無法反映最新治療方案或你的完整臨床概況。務必與合格的腫瘤科醫師討論這些選項。",
          ],
        },
        {
          heading: "緊急情況",
          content: [
            "Polaris 並非為緊急情況設計，我們也不會監控平台以處理緊急醫療問題。如遇醫療緊急情況，請撥打當地緊急求助電話（例如台灣的 119 或美國的 911）或立即前往最近的急診。",
          ],
        },
        {
          heading: "諮詢你的醫師",
          content: [
            "若對任何醫療狀況有疑問，請務必諮詢你的醫師或其他合格醫療專業人員。切勿因 Polaris 上的資訊而忽視或延誤尋求專業醫療建議。",
          ],
        },
      ],
    },
    security: {
      title: "安全性",
      description:
        "Polaris 如何透過業界領先的安全實務與基礎設施保護您的敏感健康資訊。",
      sections: [
        {
          heading: "資料加密",
          content: [
            "所有傳輸至 Polaris 及從 Polaris 傳出的資料皆使用 TLS（傳輸層安全）加密。您的健康紀錄與個人資訊使用 AES-GCM 加密進行靜態加密，包括快取的 AI 回應。",
            "加密金鑰受到安全管理並定期輪換，以維持對您敏感資料的最高保護等級。",
          ],
        },
        {
          heading: "身分驗證與存取控制",
          content: [
            "Polaris 使用明確的標頭式驗證來驗證每個請求。我們支援安全的登入方式，包括電子郵件/密碼與 Google OAuth。",
            "基於角色的存取控制確保只有獲授權的使用者才能存取特定資料。您可以透過細緻的權限設定控制誰能檢視或管理您的健康資訊。",
          ],
        },
        {
          heading: "基礎設施安全",
          content: [
            "我們的平台運行於 Cloudflare 的全球邊緣網路，提供企業級安全、DDoS 防護與高可用性。資料在安全、隔離的環境中處理。",
            "我們採用嚴格的網路安全政策、定期安全稽核與持續監控，以偵測並回應潛在威脅。",
          ],
        },
        {
          heading: "稽核日誌",
          content: [
            "所有對病患資料的存取皆記錄於不可竄改的稽核日誌中。這包括誰存取了什麼資料、何時存取以及採取了什麼操作。",
            "稽核日誌有助於確保問責制，並讓您能夠隨時檢視帳戶上的活動。",
          ],
        },
        {
          heading: "合規與標準",
          content: [
            "Polaris 在設計時考量了醫療合規性。我們實施與 HIPAA 要求一致的安全控制，以保護受保護健康資訊（PHI）。",
            "我們的安全實務遵循醫療資料保護的產業標準與最佳實務。",
            "此外，Polaris 遵守臺灣《個人資料保護法》，該法規範在臺灣境內個人資料之蒐集、處理、利用及保護義務。",
          ],
        },
        {
          heading: "安全開發",
          content: [
            "我們的開發團隊遵循安全編碼實務，包括定期程式碼審查、自動化安全測試與弱點掃描。",
            "我們對敏感操作使用時間安全比較，並實施針對常見網頁弱點（OWASP Top 10）的防護。",
          ],
        },
        {
          heading: "事件回應",
          content: [
            "我們維護事件回應計畫，以快速處理任何安全事件。在發生資料外洩的極少數情況下，我們將依適用法律要求通知受影響的使用者。",
            "若您發現安全弱點，請回報至 security@polaris.dpath.ai。",
          ],
        },
      ],
    },
  },
  fr: {
    terms: {
      title: "Conditions d’utilisation",
      description:
        "Ces conditions régissent votre accès et votre utilisation de la plateforme Polaris, y compris notre application web, nos interfaces mobiles et nos services alimentés par l’IA.",
      sections: [
        {
          heading: "Acceptation des conditions",
          content: [
            "En accédant ou en utilisant Polaris, vous acceptez les présentes Conditions d’utilisation ainsi que notre Politique de confidentialité. Polaris est un produit de DPATH PTE. LTD., une entreprise singapourienne. Polaris est une plateforme de coordination des soins et de gestion des dossiers de santé destinée à aider les patients et leurs aidants autorisés à organiser leurs informations et à collaborer avec les équipes cliniques et de soutien. Si vous n’acceptez pas, n’utilisez pas le Service.",
          ],
        },
        {
          heading: "Éligibilité et respect des lois locales",
          content: [
            "Vous devez avoir au moins 18 ans (ou l’âge de la majorité dans votre pays) pour créer un compte. Si vous êtes mineur, un parent ou tuteur légal doit créer et superviser le compte.",
            "Vous ne pouvez utiliser Polaris que dans les juridictions où cela est légal et conformément à toutes les lois et réglementations locales applicables, notamment celles relatives à la confidentialité des données de santé et à l’exportation des données.",
          ],
        },
        {
          heading: "Utilisation des services",
          content: [
            "Vous vous engagez à utiliser Polaris uniquement à des fins légales et conformément aux présentes conditions. N’importez ni ne partagez d’informations de santé concernant une autre personne sans son autorisation explicite. Il vous incombe de protéger la confidentialité des Informations de santé protégées (PHI) et de respecter les droits des membres de votre équipe de soins.",
            "La plateforme utilise des technologies avancées, notamment l’IA Google Gemini fournie par Google, pour traiter les documents et générer des informations. Le contenu généré par l’IA est fourni uniquement à titre informatif, peut être incomplet ou inexact et doit être examiné et vérifié par vous et vos professionnels de santé.",
            "Vous ne devez pas détourner l’utilisation du Service, notamment en tentant d’accéder à des données sans autorisation, en perturbant la plateforme ou en procédant à de l’ingénierie inverse ou au scraping automatisé du logiciel, sauf autorisation légale.",
          ],
        },
        {
          heading: "Comptes et sécurité",
          content: [
            "Vous êtes responsable de la confidentialité de vos identifiants et de toutes les activités effectuées via votre compte. Nous appliquons des mesures de sécurité strictes, incluant une authentification explicite basée sur les en-têtes et le chiffrement, afin de protéger votre compte.",
            "Vous devez avertir immédiatement l’équipe d’assistance Polaris en cas d’utilisation non autorisée ou de suspicion de violation de sécurité. Nous nous réservons le droit de suspendre les comptes présentant une activité suspecte ou enfreignant nos politiques de sécurité.",
          ],
        },
        {
          heading: "Collaboration avec l’équipe de soutien",
          content: [
            "Polaris vous permet d’inviter des proches, des amis ou des professionnels à rejoindre votre « équipe de soutien ». Vous contrôlez les autorisations accordées à chaque membre, comme l’accès aux documents, aux biomarqueurs ou à la messagerie.",
            "Toutes les actions des membres de l’équipe de soutien dans l’espace de travail sont consignées dans un journal d’audit infalsifiable pour répondre aux exigences de conformité et de sécurité. Il vous revient de gérer qui peut accéder à vos données de santé.",
          ],
        },
        {
          heading: "Paiements et récompenses",
          content: [
            "Certaines fonctionnalités premium ou certains services peuvent être facturés via notre prestataire de paiement Stripe. Les frais, taxes et conditions de facturation seront indiqués au moment de l’achat. Tous les frais sont non remboursables, sauf obligation légale contraire.",
            "Polaris peut proposer des programmes de récompenses qui distribuent des incitations, comme des cartes cadeaux Amazon, en échange de votre engagement. Ces récompenses sont traitées via des API de fournisseurs externes et sont soumises aux conditions des émetteurs concernés.",
          ],
        },
        {
          heading: "Propriété des données et licence",
          content: [
            "Vous conservez l’entière propriété des documents médicaux et des informations de santé personnelles que vous téléversez sur Polaris. En mettant du contenu en ligne, vous nous accordez une licence limitée et non exclusive pour héberger, traiter, chiffrer et afficher ces informations uniquement afin de fournir les services Polaris à vous et à votre équipe de soins désignée.",
          ],
        },
        {
          heading: "Disponibilité du service et modifications",
          content: [
            "Notre plateforme repose sur une architecture distribuée en périphérie (Cloudflare Workers) conçue pour assurer une haute disponibilité. Toutefois, nous ne garantissons pas un fonctionnement ininterrompu ou exempt d’erreurs, et le service peut être temporairement interrompu pour maintenance, mises à jour ou circonstances indépendantes de notre volonté.",
            "Nous pouvons modifier, suspendre ou arrêter certaines parties du Service, ou mettre à jour les présentes conditions, de temps à autre. Si une modification affecte de manière significative vos droits, nous vous en informerons raisonnablement comme l’exige la loi.",
          ],
        },
        {
          heading: "Résiliation",
          content: [
            "Nous pouvons suspendre ou mettre fin à votre accès à Polaris à tout moment en cas de violation des présentes conditions, de mauvaise utilisation de la plateforme ou d’obligation légale. Vous pouvez supprimer votre compte à tout moment depuis vos paramètres.",
            "En cas de résiliation, votre accès cessera. Nous conserverons et supprimerons les données conformément à notre Politique de confidentialité et au droit applicable.",
          ],
        },
        {
          heading: "Exclusion de garanties et limitation de responsabilité",
          content: [
            "Polaris est fourni « en l’état » et « selon disponibilité ». Dans la mesure maximale permise par la loi applicable, nous excluons toute garantie, expresse ou implicite, y compris les garanties de qualité marchande, d’adéquation à un usage particulier et de non‑contrefaçon.",
            "Dans la mesure maximale permise par la loi applicable, Polaris et ses sociétés affiliées ne sauraient être tenus responsables de dommages indirects, accessoires, spéciaux, consécutifs ou punitifs, ni de pertes de données, de bénéfices ou de revenus. Notre responsabilité totale au titre de toute réclamation liée au Service ne dépassera pas les montants que vous avez payés à Polaris au cours des 12 mois précédant l’événement à l’origine de la réclamation, sauf si la loi impose une responsabilité plus élevée.",
          ],
        },
        {
          heading: "Loi applicable et juridiction",
          content: [
            "Les présentes Conditions d'utilisation et tout litige en découlant ou s'y rapportant sont régis et interprétés conformément aux lois de la République de Singapour, sans tenir compte de ses dispositions relatives aux conflits de lois.",
            "Vous acceptez que les tribunaux de la République de Singapour aient compétence exclusive pour régler tout litige ou réclamation découlant des présentes Conditions ou s'y rapportant.",
          ],
        },
        {
          heading: "Contactez-nous",
          content: [
            "Pour toute question concernant ces Conditions d'utilisation, contactez-nous à l'adresse support@polaris.dpath.ai.",
          ],
        },
      ],
    },
    privacy: {
      title: "Politique de confidentialité",
      description:
        "Votre vie privée est primordiale. Cette politique détaille la manière dont Polaris collecte, protège, utilise et partage vos données de santé sensibles.",
      sections: [
        {
          heading: "Informations que nous collectons",
          content: [
            "Nous collectons uniquement les informations nécessaires pour fournir nos services, notamment :",
            "• Informations de compte : nom, adresse e-mail et identifiants d’authentification.",
            "• Données de santé : documents médicaux, relevés de biomarqueurs, événements de la chronologie et symptômes auto-déclarés.",
            "• Données d’utilisation : interactions avec la plateforme, requêtes adressées à l’assistant IA et activités de l’équipe de soutien (journalisées à des fins d’audit).",
            "• Données d’appareil : informations techniques telles que le type de navigateur et les identifiants d’appareil pour la sécurité et l’analyse.",
          ],
        },
        {
          heading: "Comment nous utilisons vos informations",
          content: [
            "Nous utilisons vos données pour :",
            "• Fournir les services essentiels : stockage des documents, génération de chronologies de santé et facilitation de la messagerie d’équipe.",
            "• Traitement par IA : nous utilisons l’IA Google Gemini (fournie par Google) pour extraire des données structurées de vos documents et fournir des informations cliniques. Les données transmises à ces modèles d’IA sont traitées de manière sécurisée.",
            "• Améliorer les services : les données agrégées et anonymisées nous aident à optimiser les performances et l’expérience utilisateur de la plateforme.",
            "• Conformité : satisfaire aux exigences réglementaires, y compris le journal d’audit HIPAA.",
          ],
        },
        {
          heading: "Base légale et consentement",
          content: [
            "Nous traitons vos informations personnelles afin de fournir le Service, de respecter nos obligations légales et, lorsque cela est requis, sur la base de votre consentement. Les données de santé ne sont traitées qu’avec votre consentement explicite ou lorsque la loi applicable le permet.",
            "Vous pouvez retirer votre consentement à tout moment via les paramètres de votre compte ou en nous contactant, mais cela peut limiter certaines fonctionnalités.",
            "Notre traitement des données personnelles est également soumis au Règlement général sur la protection des données (RGPD) de l'Union européenne, qui définit les obligations relatives à la collecte, à l'utilisation et à la divulgation des données personnelles.",
          ],
        },
        {
          heading: "Partage et divulgation des données",
          content: [
            "Nous limitons strictement le partage de données à :",
            "• Votre équipe de soins : les informations ne sont partagées qu’avec les membres de l’équipe de soutien et les cliniciens que vous invitez et autorisez explicitement.",
            "• Prestataires de services : nous faisons appel à des sous-traitants de confiance (par ex. Cloudflare, Google, Stripe) qui agissent comme partenaires commerciaux et sont contractuellement tenus de protéger votre PHI.",
            "• Obligations légales : nous pouvons divulguer des informations si la loi l’exige ou pour protéger la sécurité de nos utilisateurs.",
            "• Données désidentifiées/agrégées : nous pouvons partager ou publier des informations désidentifiées ou agrégées ne permettant pas de vous identifier raisonnablement.",
            "Nous ne vendons jamais vos informations de santé personnelles et ne les partageons pas à des fins marketing.",
          ],
        },
        {
          heading: "Conservation et suppression des données",
          content: [
            "Nous conservons vos données personnelles et de santé aussi longtemps que nécessaire pour fournir le Service et satisfaire aux obligations légales et réglementaires. Les durées de conservation varient selon le type de données et votre juridiction.",
            "Lorsque vous supprimez votre compte, nous supprimerons ou désidentifierons vos données dans un délai raisonnable, sauf si nous devons les conserver pour des raisons légales, de sécurité ou d’audit.",
          ],
        },
        {
          heading: "Transferts internationaux",
          content: [
            "Polaris est hébergé sur une infrastructure mondiale. Si vous utilisez le Service depuis un pays différent de celui où se trouvent nos serveurs, vos données peuvent être transférées et traitées dans d’autres pays.",
            "Nous mettons en place des garanties appropriées pour ces transferts, conformément au droit applicable (par exemple, des clauses contractuelles types pour les utilisateurs de l’EEE/Royaume‑Uni).",
          ],
        },
        {
          heading: "Sécurité des données",
          content: [
            "Polaris déploie des mesures de sécurité de pointe :",
            "• Chiffrement : les données sont chiffrées en transit (TLS) et au repos (AES-GCM), y compris les réponses de l’IA en cache.",
            "• Contrôle d’accès : des contrôles basés sur les rôles garantissent que seules les personnes autorisées accèdent à des données spécifiques.",
            "• Infrastructure : notre plateforme fonctionne sur une architecture périphérique sécurisée, conforme HIPAA, avec un cloisonnement strict.",
          ],
        },
        {
          heading: "Vie privée des enfants",
          content: [
            "Polaris n’est pas destiné aux enfants de moins de 16 (ou l'âge fixé par votre État membre de l'UE, qui peut être aussi bas que 13 ans) ans (ou tout autre âge minimal prévu par la loi locale) et nous ne collectons pas sciemment leurs données personnelles sans le consentement parental.",
            "Si vous pensez qu’un enfant nous a fourni des données sans le consentement requis, contactez‑nous afin que nous puissions prendre les mesures appropriées.",
          ],
        },
        {
          heading: "Vos droits et choix",
          content: [
            "Vous avez le droit de :",
            "• Accéder à vos données de santé et les exporter.",
            "• Mettre à jour ou corriger vos informations personnelles.",
            "• Révoquer l’accès des membres de l’équipe de soutien à tout moment.",
            "• Supprimer votre compte et les données associées, sous réserve des obligations légales de conservation.",
            "• Demander la limitation ou l’opposition à certains traitements et la portabilité des données lorsque la loi locale le prévoit.",
            "• Déposer une plainte auprès de votre autorité locale de protection des données, le cas échéant.",
            "En vertu du RGPD de l'UE, vous pouvez également avoir le droit à : l'effacement de vos données (droit à l'oubli), la portabilité des données, la limitation du traitement et l'opposition aux décisions automatisées, y compris le profilage.",
          ],
        },
        {
          heading: "Modifications de cette politique",
          content: [
            "Nous pouvons mettre à jour cette Politique de confidentialité de temps à autre. Nous publierons la version mise à jour dans Polaris et, le cas échéant, actualiserons la date d’entrée en vigueur. Si une modification affecte de manière significative vos droits, nous vous en informerons comme l’exige la loi.",
          ],
        },
        {
          heading: "Contactez-nous",
          content: [
            "Pour toute question relative à la confidentialité ou pour exercer vos droits, contactez notre Responsable de la confidentialité à support@polaris.dpath.ai.",
          ],
        },
      ],
    },
    medical: {
      title: "Avertissement médical",
      description:
        "Limitations importantes concernant les informations médicales et les aperçus générés par l’IA fournis par Polaris.",
      sections: [
        {
          heading: "Ce n’est pas un avis médical",
          content: [
            "Polaris est un outil de gestion de la santé, pas un prestataire de soins. Les contenus, y compris les résumés générés par l’IA, les correspondances avec les lignes directrices NCCN, les suggestions d’essais cliniques et les extractions de la chronologie, sont fournis à titre informatif et éducatif.",
            "L’utilisation de Polaris ne crée pas de relation médecin-patient. Les informations fournies ne remplacent pas l’avis, le diagnostic ou le traitement d’un professionnel de santé.",
          ],
        },
        {
          heading: "Limites et précision de l’IA",
          content: [
            "Notre plateforme utilise une intelligence artificielle avancée (IA) pour traiter les documents médicaux. Malgré tous nos efforts, les modèles d’IA peuvent commettre des erreurs (« hallucinations ») ou mal interpréter des données cliniques complexes.",
            "Vous devez vérifier toutes les informations générées par l’IA, les biomarqueurs extraits et les événements de la chronologie avec vos dossiers médicaux originaux et consulter votre professionnel de santé avant de prendre une décision.",
          ],
        },
        {
          heading: "Lignes directrices cliniques et essais",
          content: [
            "Les informations relatives aux lignes directrices NCCN et aux essais cliniques proviennent de sources de données complexes. Les correspondances proposées sont des suggestions basées sur les données disponibles et peuvent ne pas refléter les protocoles les plus récents ni votre situation clinique complète. Discutez toujours de ces options avec un oncologue qualifié.",
          ],
        },
        {
          heading: "Situations d’urgence",
          content: [
            "Polaris n’est pas conçu pour une utilisation en situation d’urgence et nous ne surveillons pas la plateforme pour des problèmes médicaux urgents. En cas d’urgence médicale, appelez votre numéro d’urgence local (par exemple, le 15 ou le 112 en Europe, ou le 911 aux États‑Unis) ou rendez‑vous immédiatement au service d’urgences le plus proche.",
          ],
        },
        {
          heading: "Consultez votre médecin",
          content: [
            "Adressez-vous toujours à votre médecin ou à un autre professionnel de santé qualifié pour toute question concernant un problème médical. Ne négligez jamais un avis médical professionnel et ne retardez pas une consultation en vous fiant uniquement aux informations présentes sur Polaris.",
          ],
        },
      ],
    },
    security: {
      title: "Sécurité",
      description:
        "Comment Polaris protège vos informations de santé sensibles grâce à des pratiques de sécurité et une infrastructure de pointe.",
      sections: [
        {
          heading: "Chiffrement des données",
          content: [
            "Toutes les données transmises vers et depuis Polaris sont chiffrées à l'aide de TLS (Transport Layer Security). Vos dossiers de santé et informations personnelles sont chiffrés au repos à l'aide du chiffrement AES-GCM, y compris les réponses IA mises en cache.",
            "Les clés de chiffrement sont gérées de manière sécurisée et renouvelées régulièrement pour maintenir le plus haut niveau de protection de vos données sensibles.",
          ],
        },
        {
          heading: "Authentification et contrôle d'accès",
          content: [
            "Polaris utilise une authentification explicite basée sur les en-têtes pour vérifier chaque requête. Nous prenons en charge des méthodes de connexion sécurisées, notamment e-mail/mot de passe et Google OAuth.",
            "Les contrôles d'accès basés sur les rôles garantissent que seuls les utilisateurs autorisés peuvent accéder à des données spécifiques. Vous contrôlez qui peut consulter ou gérer vos informations de santé grâce à des paramètres de permissions détaillés.",
          ],
        },
        {
          heading: "Sécurité de l'infrastructure",
          content: [
            "Notre plateforme fonctionne sur le réseau mondial de périphérie de Cloudflare, offrant une sécurité de niveau entreprise, une protection contre les DDoS et une haute disponibilité. Les données sont traitées dans des environnements sécurisés et isolés.",
            "Nous appliquons des politiques de sécurité réseau strictes, des audits de sécurité réguliers et une surveillance continue pour détecter et répondre aux menaces potentielles.",
          ],
        },
        {
          heading: "Journalisation d'audit",
          content: [
            "Tous les accès aux données des patients sont enregistrés dans un journal d'audit immuable. Cela inclut qui a accédé à quelles données, quand et quelles actions ont été effectuées.",
            "Les journaux d'audit contribuent à garantir la responsabilité et vous permettent de consulter l'activité de votre compte à tout moment.",
          ],
        },
        {
          heading: "Conformité et normes",
          content: [
            "Polaris est conçu en tenant compte de la conformité dans le domaine de la santé. Nous mettons en œuvre des contrôles de sécurité alignés sur les exigences HIPAA pour la protection des Informations de santé protégées (PHI).",
            "Nos pratiques de sécurité suivent les normes de l'industrie et les meilleures pratiques en matière de protection des données de santé.",
            "En outre, Polaris se conforme au Règlement général sur la protection des données (RGPD) de l'Union européenne lorsqu'il est applicable, lequel régit la collecte, l'utilisation, la divulgation et la protection des données personnelles.",
          ],
        },
        {
          heading: "Développement sécurisé",
          content: [
            "Notre équipe de développement suit des pratiques de codage sécurisé, notamment des revues de code régulières, des tests de sécurité automatisés et des analyses de vulnérabilités.",
            "Nous utilisons des comparaisons à temps constant pour les opérations sensibles et mettons en œuvre des protections contre les vulnérabilités web courantes (OWASP Top 10).",
          ],
        },
        {
          heading: "Réponse aux incidents",
          content: [
            "Nous maintenons un plan de réponse aux incidents pour traiter rapidement tout événement de sécurité. Dans le cas improbable d'une violation de données, nous informerons les utilisateurs concernés conformément à la loi applicable.",
            "Si vous découvrez une vulnérabilité de sécurité, veuillez la signaler à security@polaris.dpath.ai.",
          ],
        },
      ],
    },
  },
  de: {
    terms: {
      title: "Nutzungsbedingungen",
      description:
        "Diese Bedingungen regeln Ihren Zugriff auf die Polaris-Plattform und deren Nutzung, einschließlich unserer Webanwendung, mobiler Oberflächen und KI-gestützter Dienste.",
      sections: [
        {
          heading: "Annahme der Bedingungen",
          content: [
            "Durch den Zugriff auf oder die Nutzung von Polaris stimmen Sie diesen Nutzungsbedingungen sowie unserer Datenschutzrichtlinie zu. Polaris ist ein Produkt von DPATH PTE. LTD., einem Unternehmen aus Singapur. Polaris ist eine Plattform zur Versorgungskoordination und Verwaltung von Gesundheitsunterlagen, die Patienten und ihre autorisierten Betreuungspersonen dabei unterstützt, Informationen zu organisieren und mit klinischen sowie Support-Teams zusammenzuarbeiten. Wenn Sie nicht zustimmen, nutzen Sie den Service bitte nicht.",
          ],
        },
        {
          heading: "Teilnahmeberechtigung und Einhaltung lokaler Gesetze",
          content: [
            "Sie müssen mindestens 18 Jahre alt sein (oder die Volljährigkeit in Ihrem Wohnsitzland erreicht haben), um ein Konto zu erstellen. Wenn Sie minderjährig sind, muss ein Elternteil oder gesetzlicher Vertreter das Konto erstellen und beaufsichtigen.",
            "Sie dürfen Polaris nur in Rechtsordnungen nutzen, in denen dies rechtmäßig ist, und müssen alle anwendbaren lokalen Gesetze und Vorschriften einhalten, insbesondere solche zum Schutz von Gesundheitsdaten und zum Datenexport.",
          ],
        },
        {
          heading: "Nutzung der Dienste",
          content: [
            "Sie verpflichten sich, Polaris nur zu rechtmäßigen Zwecken und im Einklang mit diesen Bedingungen zu nutzen. Laden Sie keine Gesundheitsinformationen über andere Personen hoch oder teilen Sie sie, sofern Sie keine ausdrückliche Genehmigung haben. Sie sind dafür verantwortlich, die Privatsphäre geschützter Gesundheitsinformationen (PHI) zu wahren und die Rechte Ihres Betreuungsteams zu respektieren.",
            "Die Plattform nutzt fortschrittliche Technologien, einschließlich der Google-Gemini-KI (bereitgestellt von Google), um Dokumente zu verarbeiten und Erkenntnisse bereitzustellen. KI‑generierte Inhalte dienen ausschließlich Informationszwecken, können unvollständig oder ungenau sein und müssen von Ihnen und Ihren medizinischen Fachkräften geprüft und verifiziert werden.",
            "Sie dürfen den Service nicht missbrauchen, insbesondere nicht durch den Versuch, auf nicht autorisierte Daten zuzugreifen, die Plattform zu stören oder die Software zu reverse‑engineeren oder automatisiert auszulesen, außer soweit gesetzlich erlaubt.",
          ],
        },
        {
          heading: "Benutzerkonten & Sicherheit",
          content: [
            "Sie sind dafür verantwortlich, Ihre Zugangsdaten vertraulich zu behandeln und alle Aktivitäten zu überwachen, die über Ihr Konto erfolgen. Wir setzen strenge Sicherheitsmaßnahmen ein, einschließlich expliziter headerbasierter Authentifizierung und Verschlüsselung, um Ihr Konto zu schützen.",
            "Sie müssen den Polaris-Support umgehend über jede unbefugte Nutzung oder vermutete Sicherheitsverletzung informieren. Wir behalten uns das Recht vor, Konten zu suspendieren, die verdächtige Aktivitäten aufweisen oder unsere Sicherheitsrichtlinien verletzen.",
          ],
        },
        {
          heading: "Zusammenarbeit mit dem Supportteam",
          content: [
            "Polaris ermöglicht Ihnen, Familienmitglieder, Freunde oder Fachpersonen in Ihr „Supportteam“ einzuladen. Sie bestimmen die jeweiligen Berechtigungen, wie Zugriff auf Dokumente, Biomarker oder Nachrichten.",
            "Alle Aktionen von Supportteam-Mitgliedern im Support-Workspace werden in einem unveränderlichen Audit-Log für Compliance- und Sicherheitszwecke aufgezeichnet. Sie sind dafür verantwortlich, wer auf Ihre Gesundheitsdaten zugreifen darf.",
          ],
        },
        {
          heading: "Zahlungen & Prämien",
          content: [
            "Bestimmte Premium‑Funktionen oder Dienste können über unseren Zahlungsdienstleister Stripe abgerechnet werden. Gebühren, Steuern und Abrechnungsbedingungen werden beim Kauf offengelegt. Alle Gebühren sind nicht erstattungsfähig, sofern gesetzlich nichts anderes vorgeschrieben ist.",
            "Polaris kann Prämienprogramme anbieten, die Anreize wie Amazon-Geschenkkarten für Engagement vergeben. Diese Prämien werden über APIs externer Anbieter verarbeitet und unterliegen den Geschäftsbedingungen der jeweiligen Herausgeber.",
          ],
        },
        {
          heading: "Dateneigentum & Lizenz",
          content: [
            "Sie behalten das volle Eigentum an den medizinischen Dokumenten und persönlichen Gesundheitsinformationen, die Sie bei Polaris hochladen. Durch das Hochladen erteilen Sie uns eine eingeschränkte, nicht exklusive Lizenz, diese Informationen ausschließlich zur Bereitstellung der Polaris-Dienste für Sie und Ihr Betreuungsteam zu hosten, zu verarbeiten, zu verschlüsseln und anzuzeigen.",
          ],
        },
        {
          heading: "Dienstverfügbarkeit und Änderungen",
          content: [
            "Unsere Plattform basiert auf einer verteilten Edge‑Architektur (Cloudflare Workers) für hohe Verfügbarkeit. Wir garantieren jedoch keinen unterbrechungs‑ oder fehlerfreien Betrieb; der Service kann vorübergehend wegen Wartung, Updates oder Umständen außerhalb unserer Kontrolle ausfallen.",
            "Wir können Teile des Service von Zeit zu Zeit ändern, aussetzen oder einstellen oder diese Bedingungen aktualisieren. Wenn eine Änderung Ihre Rechte wesentlich beeinträchtigt, werden wir Sie wie gesetzlich erforderlich angemessen informieren.",
          ],
        },
        {
          heading: "Beendigung",
          content: [
            "Wir können Ihren Zugriff auf Polaris jederzeit aussetzen oder beenden, wenn Sie diese Bedingungen verletzen, die Plattform missbrauchen oder gesetzliche Anforderungen dies verlangen. Sie können Ihr Konto jederzeit in den Einstellungen schließen.",
            "Nach der Beendigung endet Ihr Zugriff. Wir bewahren Daten auf und löschen sie gemäß unserer Datenschutzrichtlinie und dem anwendbaren Recht.",
          ],
        },
        {
          heading: "Gewährleistungsausschluss und Haftungsbeschränkung",
          content: [
            "Polaris wird „wie besehen“ und „wie verfügbar“ bereitgestellt. Soweit nach anwendbarem Recht zulässig, schließen wir alle ausdrücklichen oder stillschweigenden Gewährleistungen aus, einschließlich der Gewährleistung der Marktgängigkeit, Eignung für einen bestimmten Zweck und Nichtverletzung von Rechten Dritter.",
            "Soweit nach anwendbarem Recht zulässig, haften Polaris und seine verbundenen Unternehmen nicht für indirekte, zufällige, besondere, Folge‑ oder Strafschäden oder für den Verlust von Daten, Gewinnen oder Umsätzen. Unsere Gesamthaftung für Ansprüche im Zusammenhang mit dem Service übersteigt nicht die Beträge, die Sie in den 12 Monaten vor dem schadensauslösenden Ereignis an Polaris gezahlt haben, es sei denn, das Gesetz verlangt eine höhere Haftung.",
          ],
        },
        {
          heading: "Anwendbares Recht und Gerichtsstand",
          content: [
            "Diese Nutzungsbedingungen und alle daraus entstehenden oder damit zusammenhängenden Streitigkeiten unterliegen dem Recht der Republik Singapur und werden nach diesem ausgelegt, ohne Berücksichtigung der Kollisionsnormen.",
            "Sie stimmen zu, dass die Gerichte der Republik Singapur die ausschließliche Zuständigkeit für die Beilegung von Streitigkeiten oder Ansprüchen aus oder im Zusammenhang mit diesen Bedingungen haben.",
          ],
        },
        {
          heading: "Kontakt",
          content: [
            "Wenn du Fragen zu diesen Nutzungsbedingungen hast, kontaktiere uns unter support@polaris.dpath.ai.",
          ],
        },
      ],
    },
    privacy: {
      title: "Datenschutzerklärung",
      description:
        "Deine Privatsphäre hat höchste Priorität. Diese Richtlinie beschreibt, wie Polaris deine sensiblen Gesundheitsdaten sammelt, schützt, nutzt und weitergibt.",
      sections: [
        {
          heading: "Welche Informationen wir sammeln",
          content: [
            "Wir erheben nur die Informationen, die für die Bereitstellung unserer Dienste erforderlich sind, darunter:",
            "• Kontoinformationen: Name, E-Mail-Adresse und Authentifizierungsdaten.",
            "• Gesundheitsdaten: medizinische Dokumente, Biomarkerwerte, Ereignisse auf der Zeitachse sowie selbst gemeldete Symptome.",
            "• Nutzungsdaten: Interaktionen mit der Plattform, Anfragen an den KI-Assistenten und Aktivitäten des Supportteams (zum Zwecke der Auditierung protokolliert).",
            "• Gerätedaten: technische Informationen wie Browsertyp und Gerätekennungen für Sicherheit und Analysen.",
          ],
        },
        {
          heading: "Wie wir deine Informationen nutzen",
          content: [
            "Wir verwenden deine Daten, um:",
            "• Kerndienste bereitzustellen: Dokumente zu speichern, Gesundheitstimeline zu erstellen und die Kommunikation des Betreuungsteams zu unterstützen.",
            "• KI-Verarbeitung durchzuführen: Wir nutzen die Google-Gemini-KI (bereitgestellt von Google), um strukturierte Daten aus deinen Dokumenten zu extrahieren und klinische Erkenntnisse zu liefern. An diese Modelle gesendete Daten werden sicher verarbeitet.",
            "• Dienste zu verbessern: Aggregierte und anonymisierte Daten helfen uns, die Leistung der Plattform und das Nutzererlebnis zu optimieren.",
            "• Vorschriften einzuhalten: die Erfüllung regulatorischer Anforderungen, einschließlich HIPAA-Audit-Logs.",
          ],
        },
        {
          heading: "Rechtsgrundlage und Einwilligung",
          content: [
            "Wir verarbeiten deine personenbezogenen Daten, um den Service bereitzustellen, gesetzlichen Pflichten nachzukommen und, soweit erforderlich, auf Grundlage deiner Einwilligung. Gesundheitsdaten werden nur mit deiner ausdrücklichen Einwilligung oder soweit nach anwendbarem Recht zulässig verarbeitet.",
            "Du kannst deine Einwilligung jederzeit über die Kontoeinstellungen oder durch Kontaktaufnahme widerrufen; dies kann jedoch die Nutzung bestimmter Funktionen einschränken.",
            "Unsere Verarbeitung personenbezogener Daten unterliegt zudem der Datenschutz-Grundverordnung (DSGVO) der EU sowie dem Bundesdatenschutzgesetz (BDSG), die die Erhebung, Nutzung und Offenlegung personenbezogener Daten regeln.",
          ],
        },
        {
          heading: "Datenteilung und Offenlegung",
          content: [
            "Wir beschränken die Weitergabe von Daten strikt auf:",
            "• Dein Betreuungsteam: Informationen werden nur mit den Supportteam-Mitgliedern und Kliniker*innen geteilt, die du ausdrücklich einlädst und autorisierst.",
            "• Dienstleister: Wir setzen vertrauenswürdige Drittanbieter (z. B. Cloudflare, Google, Stripe) ein, die als Business Associates vertraglich verpflichtet sind, deine PHI zu schützen.",
            "• Gesetzliche Anforderungen: Wir können Informationen offenlegen, wenn dies gesetzlich vorgeschrieben ist oder die Sicherheit unserer Nutzer*innen geschützt werden muss.",
            "• De‑identifizierte/aggregierte Daten: Wir können de‑identifizierte oder aggregierte Informationen teilen oder veröffentlichen, die dich nicht vernünftigerweise identifizieren.",
            "Wir verkaufen deine persönlichen Gesundheitsdaten nicht und geben sie auch nicht zu Marketingzwecken weiter.",
          ],
        },
        {
          heading: "Datenaufbewahrung und Löschung",
          content: [
            "Wir bewahren deine personenbezogenen Daten und Gesundheitsdaten so lange auf, wie es für die Bereitstellung des Service und zur Erfüllung gesetzlicher und regulatorischer Anforderungen erforderlich ist. Aufbewahrungsfristen variieren je nach Datentyp und deiner Rechtsordnung.",
            "Wenn du dein Konto löschst, werden wir deine Daten innerhalb angemessener Frist löschen oder de‑identifizieren, außer soweit wir sie aus rechtlichen, Sicherheits‑ oder Audit‑Gründen aufbewahren müssen.",
          ],
        },
        {
          heading: "Internationale Übermittlungen",
          content: [
            "Polaris wird auf globaler Infrastruktur betrieben. Wenn du den Service außerhalb des Landes nutzt, in dem sich unsere Server befinden, können deine Daten in andere Länder übertragen und dort verarbeitet werden.",
            "Wir verwenden für solche Übermittlungen geeignete Schutzmaßnahmen, wie es das anwendbare Recht verlangt (z. B. Standardvertragsklauseln für Nutzer im EWR/Vereinigten Königreich).",
          ],
        },
        {
          heading: "Datensicherheit",
          content: [
            "Polaris setzt branchenführende Sicherheitsmaßnahmen ein:",
            "• Verschlüsselung: Daten werden während der Übertragung (TLS) und im Ruhezustand (AES-GCM) verschlüsselt, einschließlich zwischengespeicherter KI-Antworten.",
            "• Zugriffskontrolle: Rollenbasierte Zugriffskontrollen stellen sicher, dass nur autorisierte Benutzer*innen auf bestimmte Daten zugreifen können.",
            "• Infrastruktur: Unsere Plattform läuft auf einer sicheren, HIPAA-konformen Edge-Infrastruktur mit strikter Isolation.",
          ],
        },
        {
          heading: "Datenschutz von Kindern",
          content: [
            "Polaris richtet sich nicht an Kinder unter 16 (oder dem von Ihrem EU-Mitgliedstaat festgelegten Alter, das bis zu 13 Jahre betragen kann) Jahren und wir erheben deren personenbezogene Daten nicht wissentlich ohne elterliche Einwilligung.",
            "Wenn du glaubst, dass ein Kind uns Daten ohne entsprechende Einwilligung bereitgestellt hat, kontaktiere uns, damit wir geeignete Maßnahmen ergreifen können.",
          ],
        },
        {
          heading: "Deine Rechte und Wahlmöglichkeiten",
          content: [
            "Du hast das Recht:",
            "• auf deine Gesundheitsdaten zuzugreifen und sie zu exportieren,",
            "• deine persönlichen Informationen zu aktualisieren oder zu korrigieren,",
            "• den Zugriff für Supportteam-Mitglieder jederzeit zu widerrufen,",
            "• dein Konto und zugehörige Daten zu löschen, vorbehaltlich gesetzlicher Aufbewahrungspflichten.",
            "• soweit nach lokalem Recht vorgesehen, Einschränkung oder Widerspruch gegen bestimmte Verarbeitungen sowie Datenübertragbarkeit zu verlangen,",
            "• gegebenenfalls eine Beschwerde bei deiner zuständigen Datenschutzbehörde einzureichen.",
            "Gemäß der DSGVO der EU haben Sie möglicherweise auch das Recht auf: Löschung Ihrer Daten (Recht auf Vergessenwerden), Datenübertragbarkeit, Einschränkung der Verarbeitung und Widerspruch gegen automatisierte Entscheidungen, einschließlich Profiling.",
          ],
        },
        {
          heading: "Änderungen dieser Richtlinie",
          content: [
            "Wir können diese Datenschutzrichtlinie von Zeit zu Zeit aktualisieren. Wir veröffentlichen die aktualisierte Version in Polaris und passen gegebenenfalls das „Datum des Inkrafttretens“ an. Wenn eine Änderung deine Rechte wesentlich beeinträchtigt, werden wir dich wie gesetzlich erforderlich informieren.",
          ],
        },
        {
          heading: "Kontakt",
          content: [
            "Für Fragen zum Datenschutz oder zur Ausübung deiner Rechte kontaktiere unseren Privacy Officer unter support@polaris.dpath.ai.",
          ],
        },
      ],
    },
    medical: {
      title: "Medizinischer Haftungsausschluss",
      description:
        "Wichtige Einschränkungen hinsichtlich der medizinischen Informationen und KI-generierten Erkenntnisse, die Polaris bereitstellt.",
      sections: [
        {
          heading: "Keine medizinische Beratung",
          content: [
            "Polaris ist ein Gesundheitsmanagement-Tool und kein medizinischer Dienstleister. Die Inhalte, einschließlich KI-generierter Zusammenfassungen, NCCN-Leitlinienabgleiche, klinischer Studienempfehlungen und Timeline-Extraktionen, dienen ausschließlich Informations- und Bildungszwecken.",
            "Die Nutzung von Polaris begründet keine Arzt-Patienten-Beziehung. Die bereitgestellten Informationen ersetzen keine professionelle medizinische Beratung, Diagnose oder Behandlung.",
          ],
        },
        {
          heading: "Grenzen und Genauigkeit der KI",
          content: [
            "Unsere Plattform verwendet fortschrittliche künstliche Intelligenz (KI), um medizinische Dokumente zu verarbeiten. Trotz größter Sorgfalt können KI-Modelle Fehler („Halluzinationen“) machen oder komplexe klinische Daten falsch interpretieren.",
            "Du musst alle KI-Erkenntnisse, extrahierten Biomarker und Timeline-Ereignisse anhand deiner Originalunterlagen überprüfen und vor Entscheidungen unbedingt deine medizinische Fachperson konsultieren.",
          ],
        },
        {
          heading: "Klinische Leitlinien und Studien",
          content: [
            "Informationen zu NCCN-Leitlinien und klinischen Studien stammen aus komplexen Datenquellen. Die von der Plattform vorgeschlagenen Übereinstimmungen basieren auf verfügbaren Daten und spiegeln möglicherweise nicht die aktuellsten Protokolle oder deine vollständige klinische Situation wider. Besprich diese Optionen stets mit einer qualifizierten Onkologin oder einem qualifizierten Onkologen.",
          ],
        },
        {
          heading: "Notfälle",
          content: [
            "Polaris ist nicht für Notfälle ausgelegt und wir überwachen die Plattform nicht auf dringende medizinische Probleme. Bei einem medizinischen Notfall rufe deine lokale Notrufnummer (z. B. 112 in der EU oder 911 in den USA) an oder begib dich sofort in die nächstgelegene Notaufnahme.",
          ],
        },
        {
          heading: "Sprich mit deinem Arzt",
          content: [
            "Wende dich bei Fragen zu einem medizinischen Zustand immer an deinen Arzt oder eine andere qualifizierte medizinische Fachperson. Ignoriere niemals professionelle medizinische Ratschläge oder verzögere sie nicht aufgrund von Informationen auf Polaris.",
          ],
        },
      ],
    },
    security: {
      title: "Sicherheit",
      description:
        "Wie Polaris Ihre sensiblen Gesundheitsinformationen durch branchenführende Sicherheitspraktiken und Infrastruktur schützt.",
      sections: [
        {
          heading: "Datenverschlüsselung",
          content: [
            "Alle Daten, die zu und von Polaris übertragen werden, sind mit TLS (Transport Layer Security) verschlüsselt. Ihre Gesundheitsakten und persönlichen Informationen werden im Ruhezustand mit AES-GCM-Verschlüsselung verschlüsselt, einschließlich zwischengespeicherter KI-Antworten.",
            "Verschlüsselungsschlüssel werden sicher verwaltet und regelmäßig rotiert, um das höchste Schutzniveau für Ihre sensiblen Daten zu gewährleisten.",
          ],
        },
        {
          heading: "Authentifizierung und Zugriffskontrolle",
          content: [
            "Polaris verwendet explizite Header-basierte Authentifizierung, um jede Anfrage zu verifizieren. Wir unterstützen sichere Anmeldemethoden, einschließlich E-Mail/Passwort und Google OAuth.",
            "Rollenbasierte Zugriffskontrollen stellen sicher, dass nur autorisierte Benutzer auf bestimmte Daten zugreifen können. Sie kontrollieren, wer Ihre Gesundheitsinformationen einsehen oder verwalten kann, durch detaillierte Berechtigungseinstellungen.",
          ],
        },
        {
          heading: "Infrastruktursicherheit",
          content: [
            "Unsere Plattform läuft auf dem globalen Edge-Netzwerk von Cloudflare und bietet Sicherheit auf Unternehmensniveau, DDoS-Schutz und hohe Verfügbarkeit. Daten werden in sicheren, isolierten Umgebungen verarbeitet.",
            "Wir setzen strenge Netzwerksicherheitsrichtlinien, regelmäßige Sicherheitsaudits und kontinuierliche Überwachung ein, um potenzielle Bedrohungen zu erkennen und darauf zu reagieren.",
          ],
        },
        {
          heading: "Audit-Protokollierung",
          content: [
            "Alle Zugriffe auf Patientendaten werden in einem unveränderlichen Audit-Trail protokolliert. Dies umfasst, wer auf welche Daten zugegriffen hat, wann und welche Aktionen durchgeführt wurden.",
            "Audit-Protokolle helfen, Verantwortlichkeit sicherzustellen, und ermöglichen es Ihnen, die Aktivitäten auf Ihrem Konto jederzeit zu überprüfen.",
          ],
        },
        {
          heading: "Compliance und Standards",
          content: [
            "Polaris wurde unter Berücksichtigung der Compliance im Gesundheitswesen entwickelt. Wir implementieren Sicherheitskontrollen, die auf die HIPAA-Anforderungen zum Schutz geschützter Gesundheitsinformationen (PHI) abgestimmt sind.",
            "Unsere Sicherheitspraktiken folgen Branchenstandards und Best Practices für den Schutz von Gesundheitsdaten.",
            "Darüber hinaus erfüllt Polaris die Anforderungen der Datenschutz-Grundverordnung (DSGVO) der EU und des Bundesdatenschutzgesetzes (BDSG), die die Erhebung, Nutzung, Offenlegung und den Schutz personenbezogener Daten regeln.",
          ],
        },
        {
          heading: "Sichere Entwicklung",
          content: [
            "Unser Entwicklungsteam folgt sicheren Programmierpraktiken, einschließlich regelmäßiger Code-Reviews, automatisierter Sicherheitstests und Schwachstellenscans.",
            "Wir verwenden zeitkonstante Vergleiche für sensible Operationen und implementieren Schutzmaßnahmen gegen häufige Web-Schwachstellen (OWASP Top 10).",
          ],
        },
        {
          heading: "Incident Response",
          content: [
            "Wir unterhalten einen Incident-Response-Plan, um schnell auf Sicherheitsereignisse reagieren zu können. Im unwahrscheinlichen Fall einer Datenschutzverletzung werden wir betroffene Benutzer gemäß geltendem Recht benachrichtigen.",
            "Wenn Sie eine Sicherheitslücke entdecken, melden Sie diese bitte an security@polaris.dpath.ai.",
          ],
        },
      ],
    },
  },
  ja: {
    terms: {
      title: "利用規約",
      description:
        "本規約は、Polaris プラットフォームへのアクセスおよび利用方法を定めるもので、Web アプリ、モバイルインターフェース、AI を活用した各種サービスが含まれます。",
      sections: [
        {
          heading: "規約への同意",
          content: [
            "Polaris にアクセスまたは利用することで、あなたは本利用規約およびプライバシーポリシーに同意したものとします。Polaris は、シンガポールの企業 DPATH PTE. LTD. の製品です。Polaris は、患者および承認された介護者が情報を整理し、臨床チームや支援チームと協力できるよう支援する、ケアの調整と健康記録管理のためのプラットフォームです。同意いただけない場合は、サービスを利用しないでください。",
          ],
        },
        {
          heading: "利用資格と地域法の遵守",
          content: [
            "アカウントを作成するには、18 歳以上（または居住地における成年年齢）である必要があります。未成年の場合、親権者または法定後見人がアカウントを作成し、監督してください。",
            "Polaris は、利用が合法な地域でのみ使用できます。健康情報のプライバシーやデータの輸出に関する規制を含む、適用される地域の法律・規制を遵守する責任はあなたにあります。",
          ],
        },
        {
          heading: "サービスの利用",
          content: [
            "あなたは、合法的な目的のために、かつ本規約に従ってのみ Polaris を利用することに同意します。他者の明示的な許可がない限り、第三者の健康情報をアップロードまたは共有しないでください。PHI（保護対象健康情報）のプライバシーを守り、ケアチームの権利を尊重する責任はあなたにあります。",
            "本プラットフォームは、Google 提供の AI モデルである Google Gemini を含む高度な技術を用いて文書を処理し、洞察を提供します。AI が生成する内容は参考情報であり、不完全または不正確である可能性があります。必ずあなた自身および医療専門家が確認・検証してください。",
            "未承認のデータへのアクセスを試みる、プラットフォームを妨害する、ソフトウェアをリバースエンジニアリングまたは自動取得するなど、サービスを不正に利用してはなりません（法令で認められる場合を除きます）。",
          ],
        },
        {
          heading: "ユーザーアカウントとセキュリティ",
          content: [
            "アカウント資格情報は厳重に管理し、アカウント上で行われるすべてのアクティビティに責任を負ってください。当社は、明示的なヘッダー認証や暗号化など、厳格なセキュリティ対策を採用してアカウントを保護しています。",
            "無断使用やセキュリティ侵害の疑いが生じた場合は、直ちに Polaris サポートへご連絡ください。疑わしい活動やセキュリティポリシー違反が確認されたアカウントは、停止される場合があります。",
          ],
        },
        {
          heading: "サポートチームとの連携",
          content: [
            "Polaris では、家族、友人、専門家を「サポートチーム」として招待できます。各メンバーが持つ権限（ドキュメントやバイオマーカーへのアクセス、メッセージングなど）はあなたが管理します。",
            "サポートワークスペース内でサポートチームのメンバーが行った操作は、すべて不変の監査ログに記録され、コンプライアンスとセキュリティを確保します。あなたは自分の健康データにアクセスできる人物を管理する責任があります。",
          ],
        },
        {
          heading: "支払いおよびリワード",
          content: [
            "一部のプレミアム機能またはサービスは、決済代行会社 Stripe を通じて課金される場合があります。料金、税金、請求条件は購入時に表示されます。法律で別段の定めがある場合を除き、料金は返金されません。",
            "Polaris は、Amazon ギフトカードなどのインセンティブを提供するリワードプログラムを実施する場合があります。これらのリワードは外部プロバイダーの API を介して処理され、各発行元の利用規約が適用されます。",
          ],
        },
        {
          heading: "データの所有権とライセンス",
          content: [
            "Polaris にアップロードした医療文書や個人の健康情報の所有権は、すべてあなたにあります。コンテンツをアップロードすることで、Polaris サービスの提供に必要な範囲で、ホスティング、処理、暗号化、および表示を行う限定的かつ非独占的なライセンスを当社に付与したものとみなします。",
          ],
        },
        {
          heading: "サービスの提供状況と変更",
          content: [
            "当社のプラットフォームは高い可用性を目指し、分散型エッジアーキテクチャ（Cloudflare Workers）上で構築されていますが、常に中断なく、または誤りなく動作することを保証するものではありません。保守、更新、または当社の管理外の要因により一時的に利用できない場合があります。",
            "当社は、サービスの一部を変更、停止、または終了したり、本規約を随時更新したりすることがあります。変更があなたの権利に重大な影響を及ぼす場合、法令に従い合理的な通知を行います。",
          ],
        },
        {
          heading: "利用停止",
          content: [
            "本規約違反、プラットフォームの誤用、または法令要件に応じて、当社はあなたの Polaris アクセスをいつでも停止または終了できるものとします。アカウントは設定画面からいつでも削除できます。",
            "終了後はサービスへのアクセスができなくなります。当社はプライバシーポリシーおよび適用法に従ってデータを保持・削除します。",
          ],
        },
        {
          heading: "保証の否認および責任の制限",
          content: [
            "Polaris は「現状有姿」および「提供可能な範囲」で提供されます。適用法で許される最大限の範囲で、当社は商品性、特定目的適合性、非侵害を含む一切の明示または黙示の保証を否認します。",
            "適用法で許される最大限の範囲で、Polaris およびその関連会社は、間接的、付随的、特別、結果的、懲罰的損害、またはデータ、利益、収益の損失について責任を負いません。サービスに関する当社の総責任は、請求原因となる事象の前 12 か月間にあなたが Polaris に支払った金額を上限とします。ただし、法律によりより高い責任が求められる場合を除きます。",
          ],
        },
        {
          heading: "準拠法および管轄裁判所",
          content: [
            "本利用規約およびこれに起因または関連するすべての紛争は、法の抵触に関する規定にかかわらず、シンガポール共和国の法律に準拠し、同法に従って解釈されるものとします。",
            "お客様は、本規約に起因または関連するすべての紛争または請求について、シンガポール共和国の裁判所が専属的管轄権を有することに同意するものとします。",
          ],
        },
        {
          heading: "お問い合わせ",
          content: [
            "本利用規約についてご質問がある場合は、support@polaris.dpath.ai までご連絡ください。",
          ],
        },
      ],
    },
    privacy: {
      title: "プライバシーポリシー",
      description:
        "あなたのプライバシーは最優先です。本ポリシーでは、Polaris がどのように機微な健康データを収集・保護し、利用および共有するかを説明します。",
      sections: [
        {
          heading: "収集する情報",
          content: [
            "当社はサービス提供に必要な情報のみを収集します。例：",
            "• アカウント情報：氏名、メールアドレス、認証資格情報。",
            "• 健康データ：医療文書、バイオマーカー値、タイムラインイベント、自主申告の症状。",
            "• 利用データ：プラットフォームでの操作、AI アシスタントへの質問、サポートチームの活動（監査目的で記録）。",
            "• デバイスデータ：ブラウザ種別やデバイス ID など、セキュリティおよび分析に必要な技術情報。",
          ],
        },
        {
          heading: "情報の利用方法",
          content: [
            "当社は以下の目的でデータを使用します：",
            "• コアサービスの提供：文書の保存、健康タイムラインの生成、ケアチームのメッセージング支援。",
            "• AI 処理：Google Gemini の AI モデル（Google 提供）を使ってドキュメントから構造化データを抽出し、臨床的な洞察を提供します。これらのモデルへ送信されるデータは安全に処理されます。",
            "• サービス改善：集計・匿名化されたデータをもとに、プラットフォームのパフォーマンスやユーザー体験を最適化します。",
            "• コンプライアンス：HIPAA 監査ログを含む法規制要件を満たします。",
          ],
        },
        {
          heading: "法的根拠と同意",
          content: [
            "当社は、サービス提供、法的義務の履行、および必要に応じたあなたの同意に基づき、個人情報を処理します。健康データは、あなたの明示的な同意がある場合、または適用法で認められる場合にのみ処理されます。",
            "同意はアカウント設定からいつでも撤回でき、また当社への連絡により撤回することもできますが、その場合一部機能が利用できなくなることがあります。",
            "当社の個人データの処理は、日本の個人情報の保護に関する法律（個人情報保護法・APPI）にも準拠しており、同法は個人情報の取得、利用および提供に関する義務を定めています。",
          ],
        },
        {
          heading: "データの共有と開示",
          content: [
            "データ共有は厳格に制限されます：",
            "• ケアチーム：情報は、あなたが招待し承認したサポートチームメンバーや臨床医とだけ共有されます。",
            "• サービスプロバイダー：Cloudflare、Google、Stripe など信頼できる外部委託先を利用し、彼らはビジネスアソシエイトとして契約上 PHI を保護する義務を負います。",
            "• 法的要件：法律で求められる場合、またはユーザーの安全を守るために情報を開示することがあります。",
            "• 非識別化/集計データ：個人を合理的に特定できない非識別化または集計情報を共有または公表する場合があります。",
            "あなたの個人健康情報を販売したり、マーケティング目的で共有したりすることはありません。",
          ],
        },
        {
          heading: "データの保持と削除",
          content: [
            "当社は、サービス提供および法令・規制上の要件を満たすために必要な期間、個人データおよび健康データを保持します。保持期間はデータの種類や居住地により異なります。",
            "あなたがアカウントを削除した場合、合理的な期間内にデータを削除または非識別化します。ただし、法的、セキュリティ、監査上の理由で保持が必要な場合を除きます。",
          ],
        },
        {
          heading: "国際データ移転",
          content: [
            "Polaris はグローバルなインフラ上で運用されています。サーバーが所在する国以外からサービスを利用する場合、データは他国に移転され処理されることがあります。",
            "当社は、適用法に従い必要な保護措置を講じます（例：EEA/英国の利用者に対する標準契約条項）。",
          ],
        },
        {
          heading: "データ保護",
          content: [
            "Polaris は業界トップクラスのセキュリティ対策を講じています：",
            "• 暗号化：データは送信時（TLS）と保存時（AES-GCM）に暗号化され、キャッシュされた AI 応答も保護されます。",
            "• アクセス制御：ロールベースのアクセス制御により、許可されたユーザーのみが特定のデータにアクセスできます。",
            "• インフラ：厳格な分離を備えた、HIPAA 対応の安全なエッジインフラ上で運用しています。",
          ],
        },
        {
          heading: "子どものプライバシー",
          content: [
            "Polaris は 13 歳未満の子ども（または地域法で定められた別の年齢）を対象としておらず、保護者の同意なしにその個人データを故意に収集しません。",
            "子どもが適切な同意なくデータを提供したと思われる場合はご連絡ください。適切な対応を行います。",
          ],
        },
        {
          heading: "権利と選択肢",
          content: [
            "あなたには以下の権利があります：",
            "• 健康データへのアクセスおよびエクスポート。",
            "• 個人情報の更新・修正。",
            "• いつでもサポートチームメンバーのアクセス権を取り消すこと。",
            "• 法律で定められた保存期間に従いつつ、アカウントおよび関連データを削除すること。",
            "• 地域の法律により認められる場合、特定の処理に対する制限または異議申立て、ならびにデータポータビリティを請求する権利。",
            "• 適用される場合、居住地のデータ保護当局に苦情を申し立てる権利。",
            "個人情報保護法に基づき、お客様は以下の権利も有する場合があります：個人情報の開示請求、内容の訂正・追加・削除の請求、利用停止または消去の請求。",
          ],
        },
        {
          heading: "本ポリシーの変更",
          content: [
            "当社は本プライバシーポリシーを随時更新することがあります。更新版は Polaris 上に掲載し、必要に応じて「施行日」を更新します。変更があなたの権利に重大な影響を与える場合、法令に従い合理的な通知を行います。",
          ],
        },
        {
          heading: "お問い合わせ",
          content: [
            "プライバシーに関するご質問やデータ権利の行使は、support@polaris.dpath.ai までご連絡ください。",
          ],
        },
      ],
    },
    medical: {
      title: "医療上の注意事項",
      description:
        "Polaris が提供する医療情報および AI 生成のインサイトに関する重要な制限事項です。",
      sections: [
        {
          heading: "医療アドバイスではありません",
          content: [
            "Polaris は健康管理ツールであり、医療提供者ではありません。AI 生成の要約や NCCN ガイドラインとの照合、臨床試験候補、タイムライン抽出などのコンテンツは、情報および教育目的のみに使用されます。",
            "Polaris の利用によって医師と患者の関係が成立することはありません。提供される情報は、専門的な医療アドバイス、診断、治療の代わりにはなりません。",
          ],
        },
        {
          heading: "AI の限界と精度",
          content: [
            "本プラットフォームは高度な人工知能（AI）を使用して医療文書を処理していますが、AI モデルは誤り（「ハルシネーション」）を犯したり、複雑な臨床データを誤解したりする可能性があります。",
            "AI が生成したインサイト、抽出されたバイオマーカー、タイムラインのイベントは、必ず原本の医療記録と照合し、意思決定の前に医療専門家へ相談してください。",
          ],
        },
        {
          heading: "臨床ガイドラインと試験",
          content: [
            "NCCN ガイドラインや臨床試験に関する情報は複雑なデータソースから取得しています。プラットフォームの一致結果は、利用可能なデータに基づく提案であり、最新のプロトコルやあなたの臨床状況全体を反映しないことがあります。必ず有資格の腫瘍専門医と選択肢を検討してください。",
          ],
        },
        {
          heading: "緊急時の対応",
          content: [
            "Polaris は緊急対応を目的としたツールではなく、緊急の医療問題を監視していません。医療上の緊急事態が発生した場合は、地域の緊急通報番号（例：日本では 119、米国では 911）に連絡するか、直ちに最寄りの救急外来を受診してください。",
          ],
        },
        {
          heading: "医師への相談",
          content: [
            "医療に関する疑問がある場合は、必ず医師または資格を有する医療専門家に相談してください。Polaris 上の情報により、専門的な医療アドバイスを無視したり、受診を遅らせたりしないでください。",
          ],
        },
      ],
    },
    security: {
      title: "セキュリティ",
      description:
        "Polaris が業界最高水準のセキュリティ対策とインフラストラクチャを通じて、お客様の機密性の高い健康情報をどのように保護しているかをご説明します。",
      sections: [
        {
          heading: "データ暗号化",
          content: [
            "Polaris との間で送受信されるすべてのデータは、TLS（Transport Layer Security）を使用して暗号化されています。お客様の健康記録と個人情報は、キャッシュされた AI 応答を含め、AES-GCM 暗号化を使用して保存時に暗号化されています。",
            "暗号化キーは安全に管理され、定期的にローテーションされ、お客様の機密データに対する最高レベルの保護を維持しています。",
          ],
        },
        {
          heading: "認証とアクセス制御",
          content: [
            "Polaris は、すべてのリクエストを検証するために明示的なヘッダーベースの認証を使用しています。メール/パスワードや Google OAuth を含む安全なサインイン方法をサポートしています。",
            "ロールベースのアクセス制御により、許可されたユーザーのみが特定のデータにアクセスできます。詳細な権限設定を通じて、誰があなたの健康情報を閲覧または管理できるかを制御できます。",
          ],
        },
        {
          heading: "インフラストラクチャセキュリティ",
          content: [
            "当社のプラットフォームは Cloudflare のグローバルエッジネットワーク上で稼働し、エンタープライズグレードのセキュリティ、DDoS 保護、高可用性を提供しています。データは安全で隔離された環境で処理されます。",
            "厳格なネットワークセキュリティポリシー、定期的なセキュリティ監査、継続的な監視を実施し、潜在的な脅威を検出して対応しています。",
          ],
        },
        {
          heading: "監査ログ",
          content: [
            "患者データへのすべてのアクセスは、改ざん不可能な監査証跡に記録されます。これには、誰がどのデータにいつアクセスし、どのような操作を行ったかが含まれます。",
            "監査ログは説明責任を確保し、いつでもアカウントのアクティビティを確認できるようにします。",
          ],
        },
        {
          heading: "コンプライアンスと基準",
          content: [
            "Polaris は医療コンプライアンスを念頭に設計されています。保護対象保健情報（PHI）を保護するための HIPAA 要件に沿ったセキュリティ管理を実装しています。",
            "当社のセキュリティ対策は、医療データ保護に関する業界標準とベストプラクティスに従っています。",
            "さらに、Polaris は日本の個人情報の保護に関する法律（個人情報保護法・APPI）に準拠しており、同法は日本における個人データの取得、利用、提供および保護に関する義務を定めています。",
          ],
        },
        {
          heading: "セキュアな開発",
          content: [
            "開発チームは、定期的なコードレビュー、自動化されたセキュリティテスト、脆弱性スキャンを含むセキュアなコーディング手法に従っています。",
            "機密性の高い操作にはタイミングセーフな比較を使用し、一般的な Web 脆弱性（OWASP Top 10）に対する保護を実装しています。",
          ],
        },
        {
          heading: "インシデント対応",
          content: [
            "セキュリティイベントに迅速に対応するためのインシデント対応計画を維持しています。万が一データ侵害が発生した場合は、適用法に従って影響を受けるユーザーに通知します。",
            "セキュリティの脆弱性を発見された場合は、security@polaris.dpath.ai までご報告ください。",
          ],
        },
      ],
    },
  },
  ko: {
    terms: {
      title: "서비스 이용 약관",
      description:
        "이 약관은 Polaris 플랫폼(웹 앱, 모바일 인터페이스, AI 기반 서비스 포함)을 이용하고 접근하는 방법을 규정합니다.",
      sections: [
        {
          heading: "약관 동의",
          content: [
            "Polaris에 접속하거나 사용함으로써 귀하는 본 서비스 약관과 개인정보 처리방침에 동의합니다. Polaris는 싱가포르 회사인 DPATH PTE. LTD.의 제품입니다. Polaris는 환자와 승인된 보호자가 정보를 정리하고 임상 및 지원 팀과 협업할 수 있도록 돕는 치료 조정 및 건강 기록 관리 플랫폼입니다. 동의하지 않는 경우 서비스를 이용하지 마십시오.",
          ],
        },
        {
          heading: "자격 요건 및 현지 법률 준수",
          content: [
            "계정을 만들려면 만 19세 이상(또는 거주지의 성년 연령)이어야 합니다. 미성년자인 경우 부모 또는 법정 후견인이 계정을 만들고 감독해야 합니다.",
            "Polaris는 사용이 합법적인 관할 지역에서만 이용할 수 있습니다. 건강 정보의 프라이버시와 데이터 수출/이전에 관한 규정을 포함하여 적용되는 모든 현지 법률과 규정을 준수할 책임은 귀하에게 있습니다.",
          ],
        },
        {
          heading: "서비스 이용",
          content: [
            "귀하는 합법적인 목적을 위해서만, 그리고 본 약관에 따라 Polaris를 사용하기로 동의합니다. 다른 사람의 명시적 허가 없이 그 사람의 건강 정보를 업로드하거나 공유하지 마십시오. 귀하는 보호 건강 정보(PHI)의 프라이버시를 보호하고 진료 팀 구성원의 권리를 존중할 책임이 있습니다.",
            "플랫폼은 Google이 제공하는 Google Gemini AI 등을 포함한 고급 기술을 사용하여 문서를 처리하고 인사이트를 제공합니다. AI가 생성한 콘텐츠는 참고용이며 불완전하거나 부정확할 수 있으므로 귀하와 의료 전문가가 검토하고 확인해야 합니다.",
            "허가되지 않은 데이터에 접근하려 하거나, 플랫폼을 방해하거나, 소프트웨어를 역공학 또는 자동으로 수집하는 등 서비스를 오용해서는 안 됩니다(법이 허용하는 경우 제외).",
          ],
        },
        {
          heading: "사용자 계정 및 보안",
          content: [
            "계정 자격 증명을 안전하게 보관하고 계정에서 발생하는 모든 활동에 책임을 져야 합니다. 우리는 명시적인 헤더 기반 인증과 암호화를 포함한 엄격한 보안 조치를 적용해 계정을 보호합니다.",
            "무단 사용이나 보안 침해가 의심될 경우 즉시 Polaris 지원팀에 알려야 합니다. 의심스러운 활동이나 보안 정책 위반이 발견되면 계정을 일시 중지할 수 있습니다.",
          ],
        },
        {
          heading: "지원 팀 협업",
          content: [
            "Polaris에서는 가족, 친구, 전문가를 ‘지원 팀’으로 초대할 수 있습니다. 문서 접근, 바이오마커 확인, 메시징 등 각 멤버가 가진 권한은 사용자가 직접 제어합니다.",
            "지원 작업 공간에서 지원 팀 구성원이 수행한 모든 행동은 변경 불가능한 감사 로그에 기록되어 컴플라이언스와 보안을 보장합니다. 건강 데이터에 접근할 수 있는 사람을 관리하는 책임은 사용자에게 있습니다.",
          ],
        },
        {
          heading: "결제 및 보상",
          content: [
            "일부 프리미엄 기능 또는 서비스는 결제 처리업체 Stripe를 통해 청구될 수 있습니다. 요금, 세금 및 청구 조건은 구매 시 안내됩니다. 법에서 달리 요구하지 않는 한 모든 요금은 환불되지 않습니다.",
            "Polaris는 Amazon 기프트 카드 등 보상을 제공하는 프로그램을 운영할 수 있습니다. 보상은 외부 공급업체 API를 통해 처리되며 각 발급사의 약관을 따릅니다.",
          ],
        },
        {
          heading: "데이터 소유권 및 라이선스",
          content: [
            "Polaris에 업로드한 의료 문서와 개인 건강 정보의 소유권은 전적으로 사용자에게 있습니다. 콘텐츠를 업로드하면 Polaris 서비스 제공을 위해 해당 정보를 호스팅, 처리, 암호화, 표시할 수 있는 제한적이고 비독점적인 라이선스를 당사에 부여하게 됩니다.",
          ],
        },
        {
          heading: "서비스 가용성 및 변경",
          content: [
            "플랫폼은 높은 가용성을 위해 분산형 엣지 아키텍처(Cloudflare Workers) 위에 구축되었지만, 중단 없이 또는 오류 없이 작동함을 보장하지 않습니다. 유지보수, 업데이트 또는 통제할 수 없는 요인으로 인해 일시적으로 중단될 수 있습니다.",
            "당사는 때때로 서비스의 일부를 수정, 일시 중지 또는 중단하거나 본 약관을 업데이트할 수 있습니다. 변경이 귀하의 권리에 중대한 영향을 미치는 경우, 법에서 요구하는 범위 내에서 합리적인 사전 통지를 제공합니다.",
          ],
        },
        {
          heading: "서비스 종료",
          content: [
            "약관 위반, 플랫폼 남용, 법적 요구 사항 등이 있는 경우 Polaris 접근을 언제든지 중단하거나 종료할 수 있습니다. 계정은 설정에서 언제든지 삭제할 수 있습니다.",
            "종료 시 귀하의 접근은 중단됩니다. 당사는 개인정보 처리방침 및 적용 법률에 따라 데이터를 보관하고 삭제합니다.",
          ],
        },
        {
          heading: "보증 부인 및 책임 제한",
          content: [
            "Polaris는 '있는 그대로' 및 '제공 가능한 상태로' 제공됩니다. 적용 법률이 허용하는 최대 범위에서 당사는 상품성, 특정 목적 적합성 및 비침해를 포함한 모든 명시적 또는 묵시적 보증을 부인합니다.",
            "적용 법률이 허용하는 최대 범위에서 Polaris 및 그 계열사는 간접적, 부수적, 특별, 결과적 또는 징벌적 손해, 또는 데이터·이익·수익의 손실에 대해 책임을 지지 않습니다. 서비스와 관련된 어떠한 청구에 대해서도 당사의 총 책임은 해당 사건 이전 12개월 동안 귀하가 Polaris에 지불한 금액을 초과하지 않으며, 법이 더 높은 책임을 요구하는 경우는 제외합니다.",
          ],
        },
        {
          heading: "준거법 및 관할권",
          content: [
            "본 서비스 약관 및 이와 관련하여 발생하는 모든 분쟁은 법률 충돌 조항에 관계없이 싱가포르 공화국 법률에 의해 규율되고 해석됩니다.",
            "귀하는 본 약관에서 발생하거나 이와 관련된 모든 분쟁 또는 청구에 대해 싱가포르 공화국 법원이 전속적 관할권을 가진다는 데 동의합니다.",
          ],
        },
        {
          heading: "문의하기",
          content: [
            "본 이용 약관에 대한 문의는 support@polaris.dpath.ai 로 연락해 주십시오.",
          ],
        },
      ],
    },
    privacy: {
      title: "개인정보 처리방침",
      description:
        "우리는 사용자의 프라이버시를 최우선으로 생각합니다. 본 방침은 Polaris가 민감한 건강 데이터를 수집·보호·활용·공유하는 방법을 설명합니다.",
      sections: [
        {
          heading: "수집하는 정보",
          content: [
            "서비스 제공에 필요한 정보만 수집합니다:",
            "• 계정 정보: 이름, 이메일, 인증 자격 정보.",
            "• 건강 데이터: 의료 문서, 바이오마커 측정값, 타임라인 이벤트, 자가 보고된 증상.",
            "• 이용 데이터: 플랫폼 사용 기록, AI 비서 질문, 지원 팀 활동(감사 목적 기록).",
            "• 기기 데이터: 보안 및 분석을 위한 브라우저 종류, 기기 식별자 등 기술 정보.",
          ],
        },
        {
          heading: "정보 활용 방법",
          content: [
            "데이터는 다음과 같은 목적에 사용됩니다:",
            "• 핵심 서비스 제공: 문서 보관, 건강 타임라인 생성, 케어 팀 메시징 지원.",
            "• AI 처리: Google이 제공하는 Google Gemini AI 모델을 사용해 문서를 구조화된 데이터로 추출하고 임상 통찰을 제공합니다. 이러한 모델에 전달된 데이터는 안전하게 처리됩니다.",
            "• 서비스 개선: 집계·익명화된 데이터를 통해 플랫폼 성능과 사용자 경험을 최적화합니다.",
            "• 규정 준수: HIPAA 감사를 포함한 법적 요구 사항을 충족합니다.",
          ],
        },
        {
          heading: "법적 근거 및 동의",
          content: [
            "당사는 서비스 제공, 법적 의무 준수 및 필요한 경우 귀하의 동의에 근거하여 개인정보를 처리합니다. 건강 데이터는 귀하의 명시적 동의가 있거나 적용 법률이 허용하는 경우에만 처리됩니다.",
            "귀하는 계정 설정 또는 당사에 연락하여 언제든지 동의를 철회할 수 있으나, 이는 일부 기능의 이용을 제한할 수 있습니다.",
            "당사의 개인정보 처리는 대한민국 「개인정보 보호법」(PIPA)의 적용도 받으며, 동법은 개인정보의 수집, 이용 및 제공에 관한 의무를 규정합니다.",
          ],
        },
        {
          heading: "데이터 공유 및 공개",
          content: [
            "데이터 공유 범위는 엄격히 제한됩니다:",
            "• 케어 팀: 사용자가 초대·승인한 지원 팀 구성원과 임상의에게만 정보가 공유됩니다.",
            "• 서비스 제공업체: Cloudflare, Google, Stripe 등 신뢰할 수 있는 외부 처리업체를 사용하며, 이들은 비즈니스 파트너로서 계약상 PHI를 보호할 의무가 있습니다.",
            "• 법적 요구: 법률상 필요하거나 사용자 안전을 보호하기 위해 정보 공개가 요구될 수 있습니다.",
            "• 비식별/집계 데이터: 귀하를 합리적으로 식별할 수 없는 비식별화 또는 집계 정보를 공유하거나 공개할 수 있습니다.",
            "우리는 개인 건강 정보를 판매하거나 마케팅 목적으로 공유하지 않습니다.",
          ],
        },
        {
          heading: "데이터 보관 및 삭제",
          content: [
            "당사는 서비스 제공 및 법적·규제 요구 사항을 충족하는 데 필요한 기간 동안 귀하의 개인 및 건강 데이터를 보관합니다. 보관 기간은 데이터 유형과 관할 지역에 따라 달라집니다.",
            "귀하가 계정을 삭제하면 합리적인 기간 내에 데이터를 삭제하거나 비식별화합니다. 다만 법적, 보안 또는 감사 목적상 보관이 필요한 경우는 예외입니다.",
          ],
        },
        {
          heading: "국제 데이터 이전",
          content: [
            "Polaris는 글로벌 인프라에서 호스팅됩니다. 서버가 위치한 국가 외부에서 서비스를 이용하는 경우, 데이터가 다른 국가로 이전되어 처리될 수 있습니다.",
            "당사는 적용 법률이 요구하는 경우 이러한 이전에 대해 적절한 보호 조치를 사용합니다(예: EEA/영국 사용자를 위한 표준 계약 조항).",
          ],
        },
        {
          heading: "데이터 보안",
          content: [
            "Polaris 는 업계 최고 수준의 보안 대책을 적용합니다:",
            "• 암호화: 데이터는 전송(TLS) 및 저장(AES-GCM) 시 모두 암호화되며, 캐시된 AI 응답도 보호됩니다.",
            "• 접근 제어: 역할 기반 접근 제어로 승인된 사용자만 특정 데이터에 접근할 수 있습니다.",
            "• 인프라: HIPAA 준비가 완료된 안전한 엣지 인프라에서 엄격한 격리를 유지하며 운영합니다.",
          ],
        },
        {
          heading: "아동 개인정보 보호",
          content: [
            "Polaris는 14세 미만 (「개인정보 보호법」에 따름) 아동을 대상으로 하지 않으며, 부모의 동의 없이 아동의 개인정보를 고의로 수집하지 않습니다.",
            "아동이 적절한 동의 없이 데이터를 제공했다고 생각되면 연락해 주시면 조치를 취하겠습니다.",
          ],
        },
        {
          heading: "권리와 선택",
          content: [
            "사용자는 다음 권리를 가집니다:",
            "• 건강 데이터에 접근하고 내보내기.",
            "• 개인 정보를 업데이트하거나 수정하기.",
            "• 언제든 지원 팀 구성원의 접근 권한을 취소하기.",
            "• 법적 보관 기간을 준수하면서 계정과 관련 데이터를 삭제하기.",
            "• 현지 법률이 허용하는 경우, 특정 처리에 대한 제한 또는 이의 제기 및 데이터 이동성을 요청할 권리.",
            "• 해당되는 경우, 거주지의 개인정보 보호 감독기관에 불만을 제기할 권리.",
            "「개인정보 보호법」에 따라 귀하는 다음의 권리도 가질 수 있습니다: 개인정보 열람 요구, 정정·삭제 요구, 처리 정지 요구.",
          ],
        },
        {
          heading: "본 정책의 변경",
          content: [
            "당사는 본 개인정보 처리방침을 수시로 업데이트할 수 있습니다. 업데이트된 버전은 Polaris에 게시하고 필요한 경우 '시행일'을 수정합니다. 변경이 귀하의 권리에 중대한 영향을 미치는 경우 법률에 따라 합리적인 사전 통지를 제공합니다.",
          ],
        },
        {
          heading: "문의",
          content: [
            "개인정보 관련 문의 또는 권리 행사를 원하시면 support@polaris.dpath.ai 로 연락해 주세요.",
          ],
        },
      ],
    },
    medical: {
      title: "의료 고지 사항",
      description:
        "Polaris 가 제공하는 의료 정보 및 AI 기반 인사이트에 대한 중요한 제한 사항입니다.",
      sections: [
        {
          heading: "의료 조언이 아님",
          content: [
            "Polaris 는 건강 관리 도구이며 의료 서비스 제공자가 아닙니다. AI 생성 요약, NCCN 가이드라인 매칭, 임상 시험 제안, 타임라인 추출 등 모든 콘텐츠는 정보 및 교육 목적만을 위해 제공됩니다.",
            "Polaris 를 사용해도 의사-환자 관계가 형성되지 않습니다. 제공되는 정보는 전문적인 의료 조언, 진단, 치료를 대체하지 않습니다.",
          ],
        },
        {
          heading: "AI 의 한계와 정확성",
          content: [
            "본 플랫폼은 구글 AI와 같은 첨단 AI 로 의료 문서를 처리합니다. 하지만 AI 모델은 오류(“환각”)를 범하거나 복잡한 임상 데이터를 잘못 해석할 수 있습니다.",
            "모든 AI 인사이트, 추출된 바이오마커, 타임라인 이벤트는 반드시 원본 기록과 대조하고, 의사와 상담한 후에 의사결정을 내려야 합니다.",
          ],
        },
        {
          heading: "임상 가이드라인 및 시험",
          content: [
            "NCCN 가이드라인 및 임상 시험 관련 정보는 복잡한 데이터 소스에서 파생됩니다. 플랫폼의 매칭 결과는 이용 가능한 데이터에 근거한 제안에 불과하며, 최신 프로토콜이나 사용자의 완전한 임상 상황을 반영하지 않을 수 있습니다. 반드시 전문 종양 전문의와 함께 옵션을 검토해 주세요.",
          ],
        },
        {
          heading: "응급 상황",
          content: [
            "Polaris는 응급 상황을 위한 서비스가 아니며, 긴급 의료 문제를 모니터링하지 않습니다. 의료 응급 상황이 발생하면 지역 응급 번호(예: 119 또는 미국의 911)로 전화하거나 가장 가까운 응급실로 즉시 가십시오.",
          ],
        },
        {
          heading: "의료진과 상담",
          content: [
            "건강 문제에 대한 질문이 있으면 항상 의사나 자격 있는 의료 전문가와 상담해야 합니다. Polaris 의 정보를 이유로 전문적인 의료 조언을 무시하거나 치료를 미뤄서는 안 됩니다.",
          ],
        },
      ],
    },
    security: {
      title: "보안",
      description:
        "Polaris가 업계 최고 수준의 보안 관행과 인프라를 통해 민감한 건강 정보를 어떻게 보호하는지 설명합니다.",
      sections: [
        {
          heading: "데이터 암호화",
          content: [
            "Polaris로 송수신되는 모든 데이터는 TLS(전송 계층 보안)를 사용하여 암호화됩니다. 건강 기록과 개인 정보는 캐시된 AI 응답을 포함하여 AES-GCM 암호화를 사용하여 저장 시 암호화됩니다.",
            "암호화 키는 안전하게 관리되고 정기적으로 교체되어 민감한 데이터에 대한 최고 수준의 보호를 유지합니다.",
          ],
        },
        {
          heading: "인증 및 접근 제어",
          content: [
            "Polaris는 모든 요청을 검증하기 위해 명시적인 헤더 기반 인증을 사용합니다. 이메일/비밀번호 및 Google OAuth를 포함한 안전한 로그인 방법을 지원합니다.",
            "역할 기반 접근 제어를 통해 승인된 사용자만 특정 데이터에 접근할 수 있습니다. 세분화된 권한 설정을 통해 누가 건강 정보를 보거나 관리할 수 있는지 제어할 수 있습니다.",
          ],
        },
        {
          heading: "인프라 보안",
          content: [
            "당사 플랫폼은 Cloudflare의 글로벌 엣지 네트워크에서 실행되어 엔터프라이즈급 보안, DDoS 보호 및 고가용성을 제공합니다. 데이터는 안전하고 격리된 환경에서 처리됩니다.",
            "엄격한 네트워크 보안 정책, 정기적인 보안 감사 및 지속적인 모니터링을 통해 잠재적 위협을 탐지하고 대응합니다.",
          ],
        },
        {
          heading: "감사 로깅",
          content: [
            "환자 데이터에 대한 모든 접근은 변경 불가능한 감사 추적에 기록됩니다. 여기에는 누가 어떤 데이터에 언제 접근했으며 어떤 작업을 수행했는지가 포함됩니다.",
            "감사 로그는 책임성을 보장하고 언제든지 계정 활동을 검토할 수 있게 합니다.",
          ],
        },
        {
          heading: "규정 준수 및 표준",
          content: [
            "Polaris는 의료 규정 준수를 염두에 두고 설계되었습니다. 보호 대상 건강 정보(PHI)를 보호하기 위한 HIPAA 요구 사항에 맞춘 보안 제어를 구현합니다.",
            "당사의 보안 관행은 의료 데이터 보호에 대한 업계 표준과 모범 사례를 따릅니다.",
            "또한 Polaris는 대한민국 「개인정보 보호법」(PIPA)을 준수하며, 동법은 대한민국 내 개인정보의 수집, 이용, 제공 및 보호에 관한 의무를 규정합니다.",
          ],
        },
        {
          heading: "보안 개발",
          content: [
            "개발팀은 정기적인 코드 리뷰, 자동화된 보안 테스트 및 취약점 스캔을 포함한 보안 코딩 관행을 따릅니다.",
            "민감한 작업에는 타이밍 안전 비교를 사용하고 일반적인 웹 취약점(OWASP Top 10)에 대한 보호를 구현합니다.",
          ],
        },
        {
          heading: "사고 대응",
          content: [
            "보안 이벤트에 신속하게 대응하기 위한 사고 대응 계획을 유지합니다. 만약의 경우 데이터 유출이 발생하면 관련 법률에 따라 영향을 받는 사용자에게 알립니다.",
            "보안 취약점을 발견하시면 security@polaris.dpath.ai로 신고해 주세요.",
          ],
        },
      ],
    },
  },
  id: {
    terms: {
      title: "Ketentuan Layanan",
      description:
        "Ketentuan ini mengatur akses dan penggunaan Anda terhadap platform Polaris, termasuk aplikasi web, antarmuka seluler, dan layanan bertenaga AI.",
      sections: [
        {
          heading: "Penerimaan Ketentuan",
          content: [
            "Dengan mengakses atau menggunakan Polaris, Anda menyetujui Ketentuan Layanan ini serta Kebijakan Privasi kami. Polaris adalah produk dari DPATH PTE. LTD., sebuah perusahaan Singapura. Polaris adalah platform koordinasi perawatan dan pengelolaan catatan kesehatan yang membantu pasien dan pendamping yang berwenang mengatur informasi dan berkolaborasi dengan tim klinis maupun tim dukungan. Jika Anda tidak setuju, jangan gunakan Layanan.",
          ],
        },
        {
          heading: "Kelayakan dan Kepatuhan Hukum Lokal",
          content: [
            "Anda harus berusia setidaknya 18 tahun (atau usia dewasa di tempat Anda tinggal) untuk membuat akun. Jika Anda masih di bawah umur, orang tua atau wali sah harus membuat dan mengawasi akun.",
            "Anda hanya boleh menggunakan Polaris di yurisdiksi tempat penggunaannya sah dan sesuai dengan semua hukum serta peraturan lokal yang berlaku, termasuk yang berkaitan dengan privasi informasi kesehatan dan ekspor data.",
          ],
        },
        {
          heading: "Penggunaan Layanan",
          content: [
            "Anda setuju untuk menggunakan Polaris hanya untuk tujuan yang sah dan sesuai dengan ketentuan ini. Jangan unggah atau bagikan informasi kesehatan orang lain tanpa izin eksplisit dari orang tersebut. Anda bertanggung jawab melindungi privasi Protected Health Information (PHI) dan menghormati hak anggota tim perawatan Anda.",
            "Platform ini menggunakan teknologi canggih, termasuk model AI Google Gemini yang disediakan oleh Google, untuk memproses dokumen dan memberikan wawasan. Konten yang dihasilkan AI hanya untuk tujuan informasi, dapat tidak lengkap atau tidak akurat, dan harus ditinjau serta diverifikasi oleh Anda dan tenaga kesehatan Anda.",
            "Anda tidak boleh menyalahgunakan Layanan, termasuk dengan mencoba mengakses data yang tidak Anda izinkan, mengganggu platform, atau melakukan rekayasa balik atau pengambilan otomatis terhadap perangkat lunak, kecuali diizinkan oleh hukum.",
          ],
        },
        {
          heading: "Akun Pengguna & Keamanan",
          content: [
            "Anda bertanggung jawab menjaga kerahasiaan kredensial akun serta seluruh aktivitas yang terjadi di akun Anda. Kami menerapkan langkah keamanan ketat, termasuk autentikasi berbasis header yang eksplisit dan enkripsi untuk melindungi akun Anda.",
            "Segera beri tahu Dukungan Polaris jika terjadi penggunaan tidak sah atau dugaan pelanggaran keamanan. Kami berhak menangguhkan akun yang menunjukkan aktivitas mencurigakan atau melanggar kebijakan keamanan kami.",
          ],
        },
        {
          heading: "Kolaborasi Tim Pendukung",
          content: [
            "Polaris memungkinkan Anda mengundang keluarga, teman, atau profesional ke “Tim Pendukung” Anda. Anda mengontrol izin setiap anggota, seperti akses ke dokumen, biomarker, atau pesan.",
            "Semua tindakan yang dilakukan anggota Tim Pendukung di Workspace Pendukung dicatat dalam log audit yang tidak dapat diubah demi kepatuhan dan pengawasan keamanan. Anda bertanggung jawab mengatur siapa saja yang dapat mengakses data kesehatan Anda.",
          ],
        },
        {
          heading: "Pembayaran & Penghargaan",
          content: [
            "Fitur atau layanan premium tertentu dapat ditagihkan melalui pemroses pembayaran kami, Stripe. Biaya, pajak, dan ketentuan penagihan akan ditampilkan saat pembelian. Semua biaya tidak dapat dikembalikan kecuali diwajibkan oleh hukum.",
            "Polaris dapat menawarkan program penghargaan yang mendistribusikan insentif, seperti kartu hadiah Amazon, sebagai bentuk keterlibatan. Penghargaan ini diproses melalui API penyedia eksternal dan tunduk pada syarat & ketentuan masing-masing penerbit.",
          ],
        },
        {
          heading: "Kepemilikan Data & Lisensi",
          content: [
            "Anda tetap memiliki sepenuhnya dokumen medis dan informasi kesehatan pribadi yang Anda unggah ke Polaris. Dengan mengunggah konten, Anda memberikan lisensi terbatas dan non-eksklusif kepada kami untuk meng-host, memproses, mengenkripsi, dan menampilkan informasi tersebut semata-mata untuk menyediakan layanan Polaris kepada Anda dan tim perawatan yang Anda tunjuk.",
          ],
        },
        {
          heading: "Ketersediaan Layanan dan Perubahan",
          content: [
            "Platform kami dibangun di atas arsitektur edge terdistribusi (Cloudflare Workers) yang dirancang untuk ketersediaan tinggi. Namun, kami tidak menjamin operasi yang tanpa gangguan atau bebas kesalahan, dan layanan dapat terhenti sementara untuk pemeliharaan, pembaruan, atau faktor di luar kendali kami.",
            "Kami dapat mengubah, menangguhkan, atau menghentikan bagian dari Layanan, atau memperbarui ketentuan ini, dari waktu ke waktu. Jika perubahan secara material memengaruhi hak Anda, kami akan memberikan pemberitahuan yang wajar sebagaimana diwajibkan oleh hukum.",
          ],
        },
        {
          heading: "Penghentian",
          content: [
            "Kami dapat menangguhkan atau menghentikan akses Anda ke Polaris kapan saja jika terjadi pelanggaran ketentuan ini, penyalahgunaan platform, atau karena persyaratan hukum. Anda dapat menutup akun kapan saja melalui pengaturan.",
            "Setelah penghentian, akses Anda akan berakhir. Kami akan menyimpan dan menghapus data sesuai Kebijakan Privasi kami dan hukum yang berlaku.",
          ],
        },
        {
          heading: "Peniadaan Jaminan dan Pembatasan Tanggung Jawab",
          content: [
            'Polaris disediakan sebagaimana adanya ("as is") dan sebagaimana tersedia ("as available"). Sejauh diizinkan oleh hukum yang berlaku, kami meniadakan semua jaminan, baik tersurat maupun tersirat, termasuk jaminan kelayakan jual, kesesuaian untuk tujuan tertentu, dan tidak adanya pelanggaran.',
            "Sejauh diizinkan oleh hukum yang berlaku, Polaris dan afiliasinya tidak bertanggung jawab atas kerugian tidak langsung, insidental, khusus, konsekuensial, atau punitif, maupun atas kehilangan data, keuntungan, atau pendapatan. Tanggung jawab total kami atas klaim apa pun yang terkait dengan Layanan tidak akan melebihi jumlah yang Anda bayarkan kepada Polaris dalam 12 bulan sebelum peristiwa yang menimbulkan klaim, kecuali hukum mewajibkan tanggung jawab yang lebih tinggi.",
          ],
        },
        {
          heading: "Hukum yang Berlaku dan Yurisdiksi",
          content: [
            "Ketentuan Layanan ini dan setiap sengketa yang timbul dari atau sehubungan dengannya diatur oleh dan ditafsirkan sesuai dengan hukum Republik Singapura, tanpa memperhatikan ketentuan pertentangan hukumnya.",
            "Anda setuju bahwa pengadilan Republik Singapura memiliki yurisdiksi eksklusif untuk menyelesaikan setiap sengketa atau klaim yang timbul dari atau sehubungan dengan Ketentuan ini.",
          ],
        },
        {
          heading: "Hubungi Kami",
          content: [
            "Jika ada pertanyaan mengenai Ketentuan Layanan ini, hubungi kami di support@polaris.dpath.ai.",
          ],
        },
      ],
    },
    privacy: {
      title: "Kebijakan Privasi",
      description:
        "Privasi Anda sangat penting. Kebijakan ini menjelaskan bagaimana Polaris mengumpulkan, melindungi, menggunakan, dan membagikan data kesehatan Anda yang sensitif.",
      sections: [
        {
          heading: "Informasi yang Kami Kumpulkan",
          content: [
            "Kami hanya mengumpulkan informasi yang diperlukan untuk menyediakan layanan kami, termasuk:",
            "• Informasi akun: nama, email, dan kredensial autentikasi.",
            "• Data kesehatan: dokumen medis, pembacaan biomarker, peristiwa linimasa, dan gejala yang dilaporkan sendiri.",
            "• Data penggunaan: interaksi dengan platform, kueri asisten AI, dan aktivitas tim pendukung (dicatat untuk audit).",
            "• Data perangkat: informasi teknis seperti jenis browser dan pengenal perangkat untuk kebutuhan keamanan dan analitik.",
          ],
        },
        {
          heading: "Cara Kami Menggunakan Informasi Anda",
          content: [
            "Kami menggunakan data Anda untuk:",
            "• Menyediakan layanan inti: menyimpan dokumen, membuat linimasa kesehatan, dan memfasilitasi pesan tim perawatan.",
            "• Pemrosesan AI: kami menggunakan model AI Google Gemini (disediakan oleh Google) untuk mengekstrak data terstruktur dari dokumen dan memberikan wawasan klinis. Data yang dikirim ke model ini diproses dengan aman.",
            "• Meningkatkan layanan: data yang diagregasi dan dianonimkan membantu kami mengoptimalkan kinerja platform dan pengalaman pengguna.",
            "• Kepatuhan: memenuhi persyaratan regulasi, termasuk pencatatan audit HIPAA.",
          ],
        },
        {
          heading: "Dasar Hukum dan Persetujuan",
          content: [
            "Kami memproses informasi pribadi Anda untuk menyediakan Layanan, memenuhi kewajiban hukum, dan, bila diperlukan, berdasarkan persetujuan Anda. Data kesehatan diproses hanya dengan persetujuan eksplisit Anda atau sebagaimana diizinkan oleh hukum yang berlaku.",
            "Anda dapat menarik persetujuan kapan saja melalui pengaturan akun atau dengan menghubungi kami, tetapi hal ini dapat membatasi penggunaan fitur tertentu.",
            "Pemrosesan data pribadi kami juga tunduk pada Undang-Undang Pelindungan Data Pribadi (UU No. 27 Tahun 2022) Indonesia, yang mengatur pengumpulan, penggunaan, dan pengungkapan data pribadi.",
          ],
        },
        {
          heading: "Berbagi & Pengungkapan Data",
          content: [
            "Kami membatasi berbagi data hanya kepada:",
            "• Tim perawatan Anda: informasi dibagikan hanya dengan anggota Tim Pendukung dan klinisi yang Anda undang serta beri otorisasi.",
            "• Penyedia layanan: kami bekerja sama dengan pemroses pihak ketiga tepercaya (misalnya Cloudflare, Google, Stripe) yang terikat kontrak untuk melindungi PHI Anda.",
            "• Persyaratan hukum: kami dapat mengungkapkan informasi bila diwajibkan oleh hukum atau demi keselamatan pengguna.",
            "• Data yang dianonimkan/diagregasi: kami dapat membagikan atau menerbitkan informasi yang telah dianonimkan atau diagregasi sehingga tidak dapat mengidentifikasi Anda secara wajar.",
            "Kami tidak menjual informasi kesehatan pribadi Anda maupun membagikannya untuk tujuan pemasaran.",
          ],
        },
        {
          heading: "Retensi dan Penghapusan Data",
          content: [
            "Kami menyimpan data pribadi dan kesehatan Anda selama diperlukan untuk menyediakan Layanan dan memenuhi persyaratan hukum serta regulasi. Periode retensi berbeda tergantung jenis data dan yurisdiksi Anda.",
            "Saat Anda menghapus akun, kami akan menghapus atau menganonimkan data Anda dalam waktu yang wajar, kecuali jika kami harus menyimpannya untuk tujuan hukum, keamanan, atau audit.",
          ],
        },
        {
          heading: "Transfer Internasional",
          content: [
            "Polaris dihosting pada infrastruktur global. Jika Anda menggunakan Layanan dari luar negara tempat server kami berada, data Anda dapat ditransfer dan diproses di negara lain.",
            "Kami menggunakan perlindungan yang sesuai untuk transfer tersebut sebagaimana diwajibkan oleh hukum yang berlaku (misalnya klausul kontrak standar untuk pengguna EEA/UK).",
          ],
        },
        {
          heading: "Keamanan Data",
          content: [
            "Polaris menerapkan langkah keamanan kelas industri:",
            "• Enkripsi: data dienkripsi saat transit (TLS) dan saat disimpan (AES-GCM), termasuk respons AI yang di-cache.",
            "• Kontrol akses: kontrol berbasis peran memastikan hanya pengguna berwenang yang dapat mengakses data tertentu.",
            "• Infrastruktur: platform berjalan di infrastruktur edge yang aman dan siap HIPAA dengan isolasi ketat.",
          ],
        },
        {
          heading: "Privasi Anak",
          content: [
            "Polaris tidak ditujukan untuk anak-anak di bawah 13 tahun (atau batas usia lain menurut hukum setempat) dan kami tidak dengan sengaja mengumpulkan data pribadi mereka tanpa persetujuan orang tua.",
            "Jika Anda yakin seorang anak telah memberikan data tanpa persetujuan yang tepat, hubungi kami agar kami dapat mengambil tindakan.",
          ],
        },
        {
          heading: "Hak & Pilihan Anda",
          content: [
            "Anda memiliki hak untuk:",
            "• Mengakses dan mengekspor data kesehatan Anda.",
            "• Memperbarui atau memperbaiki informasi pribadi Anda.",
            "• Mencabut akses anggota Tim Pendukung kapan pun.",
            "• Menghapus akun dan data terkait, sesuai dengan aturan retensi yang diwajibkan hukum.",
            "• Meminta pembatasan atau keberatan atas pemrosesan tertentu serta portabilitas data jika disediakan oleh hukum setempat.",
            "• Mengajukan keluhan kepada otoritas perlindungan data setempat Anda, jika berlaku.",
            "Tergantung pada yurisdiksi Anda, Anda mungkin memiliki hak tambahan berdasarkan undang-undang perlindungan data setempat, seperti hak penghapusan, portabilitas data, pembatasan pemrosesan, atau keberatan terhadap pengambilan keputusan otomatis.",
          ],
        },
        {
          heading: "Perubahan atas Kebijakan Ini",
          content: [
            "Kami dapat memperbarui Kebijakan Privasi ini dari waktu ke waktu. Kami akan memposting versi terbaru di Polaris dan, jika berlaku, memperbarui tanggal efektifnya. Jika perubahan secara material memengaruhi hak Anda, kami akan memberikan pemberitahuan sebagaimana diwajibkan oleh hukum.",
          ],
        },
        {
          heading: "Hubungi Kami",
          content: [
            "Untuk pertanyaan privasi atau permintaan hak data, hubungi Petugas Privasi kami di support@polaris.dpath.ai.",
          ],
        },
      ],
    },
    medical: {
      title: "Penafian Medis",
      description:
        "Batasan penting terkait informasi medis dan wawasan yang dihasilkan AI dari Polaris.",
      sections: [
        {
          heading: "Bukan Nasihat Medis",
          content: [
            "Polaris adalah alat manajemen kesehatan, bukan penyedia layanan medis. Konten, termasuk ringkasan AI, kecocokan pedoman NCCN, rekomendasi uji klinis, dan ekstraksi linimasa hanya untuk tujuan informasi dan edukasi.",
            "Penggunaan Polaris tidak menciptakan hubungan dokter-pasien. Informasi yang diberikan bukan pengganti nasihat, diagnosis, atau perawatan medis profesional.",
          ],
        },
        {
          heading: "Keterbatasan & Akurasi AI",
          content: [
            'Platform kami menggunakan Kecerdasan Buatan tingkat lanjut (AI) untuk memproses dokumen medis. Meski kami berupaya akurat, model AI bisa saja salah ("halusinasi") atau salah menafsirkan data klinis yang kompleks.',
            "Anda harus memverifikasi semua wawasan AI, biomarker yang diekstrak, dan peristiwa linimasa dengan rekam medis asli serta berkonsultasi dengan penyedia layanan kesehatan sebelum membuat keputusan apa pun.",
          ],
        },
        {
          heading: "Pedoman Klinis & Uji Coba",
          content: [
            "Informasi mengenai pedoman NCCN dan uji klinis berasal dari sumber data yang kompleks. Kecocokan yang ditampilkan hanyalah saran berdasarkan data yang tersedia dan mungkin tidak mencerminkan protokol terbaru atau kondisi klinis lengkap Anda. Selalu diskusikan pilihan ini dengan ahli onkologi yang berkualifikasi.",
          ],
        },
        {
          heading: "Situasi Darurat",
          content: [
            "Polaris tidak dirancang untuk keadaan darurat dan kami tidak memantau platform untuk masalah medis yang mendesak. Jika Anda mengalami keadaan darurat medis, hubungi nomor darurat setempat (misalnya 112 di Indonesia atau 911 di AS) atau segera pergi ke instalasi gawat darurat terdekat.",
          ],
        },
        {
          heading: "Konsultasi dengan Dokter",
          content: [
            "Selalu konsultasikan kepada dokter atau tenaga kesehatan berkualifikasi mengenai pertanyaan kondisi medis Anda. Jangan mengabaikan atau menunda nasihat medis profesional karena informasi yang Anda baca di Polaris.",
          ],
        },
      ],
    },
    security: {
      title: "Keamanan",
      description:
        "Bagaimana Polaris melindungi informasi kesehatan sensitif Anda melalui praktik keamanan dan infrastruktur terdepan di industri.",
      sections: [
        {
          heading: "Enkripsi Data",
          content: [
            "Semua data yang dikirim ke dan dari Polaris dienkripsi menggunakan TLS (Transport Layer Security). Rekam kesehatan dan informasi pribadi Anda dienkripsi saat disimpan menggunakan enkripsi AES-GCM, termasuk respons AI yang di-cache.",
            "Kunci enkripsi dikelola dengan aman dan dirotasi secara berkala untuk menjaga tingkat perlindungan tertinggi bagi data sensitif Anda.",
          ],
        },
        {
          heading: "Autentikasi & Kontrol Akses",
          content: [
            "Polaris menggunakan autentikasi berbasis header eksplisit untuk memverifikasi setiap permintaan. Kami mendukung metode masuk yang aman termasuk email/kata sandi dan Google OAuth.",
            "Kontrol akses berbasis peran memastikan hanya pengguna yang berwenang yang dapat mengakses data tertentu. Anda mengontrol siapa yang dapat melihat atau mengelola informasi kesehatan Anda melalui pengaturan izin yang terperinci.",
          ],
        },
        {
          heading: "Keamanan Infrastruktur",
          content: [
            "Platform kami berjalan di jaringan edge global Cloudflare, menyediakan keamanan tingkat enterprise, perlindungan DDoS, dan ketersediaan tinggi. Data diproses di lingkungan yang aman dan terisolasi.",
            "Kami menerapkan kebijakan keamanan jaringan yang ketat, audit keamanan rutin, dan pemantauan berkelanjutan untuk mendeteksi dan merespons potensi ancaman.",
          ],
        },
        {
          heading: "Pencatatan Audit",
          content: [
            "Semua akses ke data pasien dicatat dalam jejak audit yang tidak dapat diubah. Ini mencakup siapa yang mengakses data apa, kapan, dan tindakan apa yang dilakukan.",
            "Log audit membantu memastikan akuntabilitas dan memungkinkan Anda meninjau aktivitas di akun Anda kapan saja.",
          ],
        },
        {
          heading: "Kepatuhan & Standar",
          content: [
            "Polaris dirancang dengan mempertimbangkan kepatuhan layanan kesehatan. Kami menerapkan kontrol keamanan yang selaras dengan persyaratan HIPAA untuk melindungi Informasi Kesehatan yang Dilindungi (PHI).",
            "Praktik keamanan kami mengikuti standar industri dan praktik terbaik untuk perlindungan data kesehatan.",
            "Selain itu, Polaris mematuhi Undang-Undang Pelindungan Data Pribadi (UU No. 27 Tahun 2022) Indonesia, yang mengatur pengumpulan, penggunaan, pengungkapan, dan perlindungan data pribadi di Indonesia.",
          ],
        },
        {
          heading: "Pengembangan Aman",
          content: [
            "Tim pengembangan kami mengikuti praktik pengkodean yang aman, termasuk tinjauan kode rutin, pengujian keamanan otomatis, dan pemindaian kerentanan.",
            "Kami menggunakan perbandingan waktu-aman untuk operasi sensitif dan menerapkan perlindungan terhadap kerentanan web umum (OWASP Top 10).",
          ],
        },
        {
          heading: "Respons Insiden",
          content: [
            "Kami memelihara rencana respons insiden untuk menangani setiap peristiwa keamanan dengan cepat. Dalam kejadian yang tidak mungkin terjadi yaitu pelanggaran data, kami akan memberi tahu pengguna yang terkena dampak sesuai dengan hukum yang berlaku.",
            "Jika Anda menemukan kerentanan keamanan, silakan laporkan ke security@polaris.dpath.ai.",
          ],
        },
      ],
    },
  },
  ms: {
    terms: {
      title: "Terma Perkhidmatan",
      description:
        "Terma ini mengawal akses serta penggunaan anda terhadap platform Polaris, termasuk aplikasi web, antara muka mudah alih dan perkhidmatan berasaskan AI.",
      sections: [
        {
          heading: "Penerimaan Terma",
          content: [
            "Dengan mengakses atau menggunakan Polaris, anda bersetuju dengan Terma Perkhidmatan ini serta Dasar Privasi kami. Polaris adalah produk DPATH PTE. LTD., sebuah syarikat Singapura. Polaris ialah platform penyelarasan penjagaan dan pengurusan rekod kesihatan yang membantu pesakit dan penjaga yang diberi kuasa mengatur maklumat serta bekerjasama dengan pasukan klinikal dan sokongan. Jika anda tidak bersetuju, jangan gunakan Perkhidmatan.",
          ],
        },
        {
          heading: "Kelayakan dan Pematuhan Undang-undang Tempatan",
          content: [
            "Anda mesti berumur sekurang-kurangnya 18 tahun (atau umur dewasa di tempat anda tinggal) untuk membuat akaun. Jika anda di bawah umur, ibu bapa atau penjaga sah mesti membuat dan memantau akaun tersebut.",
            "Anda hanya boleh menggunakan Polaris di bidang kuasa yang sah dan mesti mematuhi semua undang-undang serta peraturan tempatan yang berkenaan, termasuk yang berkaitan dengan privasi maklumat kesihatan dan eksport data.",
          ],
        },
        {
          heading: "Penggunaan Perkhidmatan",
          content: [
            "Anda bersetuju untuk menggunakan Polaris hanya untuk tujuan yang sah dan menurut terma ini. Jangan muat naik atau kongsi maklumat kesihatan orang lain tanpa kebenaran jelas daripada mereka. Anda bertanggungjawab melindungi privasi Protected Health Information (PHI) dan menghormati hak ahli pasukan penjagaan anda.",
            "Platform ini menggunakan teknologi canggih, termasuk model AI Google Gemini yang disediakan oleh Google, untuk memproses dokumen dan memberikan cerapan. Kandungan yang dijana AI adalah untuk tujuan maklumat sahaja, mungkin tidak lengkap atau tidak tepat, dan mesti disemak serta disahkan oleh anda dan profesional kesihatan anda.",
            "Anda tidak boleh menyalahgunakan Perkhidmatan, termasuk cuba mengakses data tanpa kebenaran, mengganggu platform, atau melakukan kejuruteraan songsang atau pengambilan automatik perisian, kecuali dibenarkan oleh undang-undang.",
          ],
        },
        {
          heading: "Akaun Pengguna & Keselamatan",
          content: [
            "Anda bertanggungjawab menjaga kerahsiaan kelayakan akaun dan semua aktiviti yang berlaku di akaun anda. Kami melaksanakan langkah keselamatan yang ketat, termasuk pengesahan jelas berasaskan header dan penyulitan, bagi melindungi akaun anda.",
            "Maklumkan segera kepada Sokongan Polaris sekiranya berlaku penggunaan tidak sah atau disyaki pelanggaran keselamatan. Kami berhak menggantung akaun yang menunjukkan aktiviti mencurigakan atau melanggar dasar keselamatan kami.",
          ],
        },
        {
          heading: "Kerjasama Pasukan Sokongan",
          content: [
            "Polaris membolehkan anda menjemput ahli keluarga, rakan atau profesional ke “Pasukan Sokongan” anda. Anda menentukan kebenaran khusus setiap ahli, seperti akses kepada dokumen, biomarker atau mesej.",
            "Semua tindakan ahli Pasukan Sokongan dalam Ruang Kerja Sokongan direkodkan dalam log audit yang tidak boleh diubah bagi tujuan pematuhan dan keselamatan. Anda bertanggungjawab mengurus pihak yang boleh mengakses data kesihatan anda.",
          ],
        },
        {
          heading: "Pembayaran & Ganjaran",
          content: [
            "Sesetengah ciri premium atau perkhidmatan mungkin dicaj melalui pemproses pembayaran kami, Stripe. Yuran, cukai dan terma pengebilan akan dinyatakan semasa pembelian. Semua yuran tidak boleh dikembalikan kecuali diwajibkan oleh undang-undang.",
            "Polaris boleh menawarkan program ganjaran yang memberikan insentif seperti kad hadiah Amazon kepada pengguna yang terlibat. Ganjaran ini diproses melalui API pembekal luar dan tertakluk kepada terma serta syarat penerbit masing-masing.",
          ],
        },
        {
          heading: "Pemilikan Data & Lesen",
          content: [
            "Anda mengekalkan hak milik penuh terhadap dokumen perubatan dan maklumat kesihatan peribadi yang dimuat naik ke Polaris. Dengan memuat naik kandungan, anda memberikan kami lesen terhad dan tidak eksklusif untuk menghos, memproses, menyulit serta memaparkan maklumat tersebut bagi tujuan menyediakan perkhidmatan Polaris kepada anda dan pasukan penjagaan yang ditetapkan.",
          ],
        },
        {
          heading: "Ketersediaan Perkhidmatan dan Perubahan",
          content: [
            "Platform kami dibina di atas seni bina edge teragih (Cloudflare Workers) yang direka untuk ketersediaan tinggi. Namun, kami tidak menjamin operasi tanpa gangguan atau bebas ralat, dan perkhidmatan mungkin terganggu sementara untuk penyelenggaraan, kemas kini atau faktor di luar kawalan kami.",
            "Kami boleh mengubah, menggantung atau menghentikan sebahagian Perkhidmatan, atau mengemas kini terma ini, dari semasa ke semasa. Jika perubahan memberi kesan material kepada hak anda, kami akan memberikan notis munasabah seperti yang dikehendaki undang-undang.",
          ],
        },
        {
          heading: "Penamatan",
          content: [
            "Kami boleh menggantung atau menamatkan akses anda ke Polaris pada bila-bila masa kerana pelanggaran terma ini, penyalahgunaan platform atau keperluan undang-undang. Anda boleh menutup akaun bila-bila masa melalui tetapan.",
            "Selepas penamatan, akses anda akan tamat. Kami akan menyimpan dan memadam data menurut Dasar Privasi kami dan undang-undang yang terpakai.",
          ],
        },
        {
          heading: "Penafian Jaminan dan Had Liabiliti",
          content: [
            "Polaris disediakan 'seadanya' dan 'sebagaimana tersedia'. Setakat yang dibenarkan oleh undang-undang yang terpakai, kami menafikan semua jaminan, sama ada nyata atau tersirat, termasuk jaminan kebolehdagangan, kesesuaian untuk tujuan tertentu dan bukan pelanggaran.",
            "Setakat yang dibenarkan oleh undang-undang yang terpakai, Polaris dan sekutunya tidak bertanggungjawab terhadap sebarang kerugian tidak langsung, sampingan, khas, berbangkit atau punitif, atau kehilangan data, keuntungan atau hasil. Jumlah liabiliti kami bagi sebarang tuntutan berkaitan Perkhidmatan tidak akan melebihi jumlah yang anda bayar kepada Polaris dalam 12 bulan sebelum peristiwa yang menyebabkan tuntutan, melainkan undang-undang memerlukan liabiliti yang lebih tinggi.",
          ],
        },
        {
          heading: "Undang-undang Terpakai dan Bidang Kuasa",
          content: [
            "Terma Perkhidmatan ini dan sebarang pertikaian yang timbul daripadanya atau berkaitan dengannya ditadbir oleh dan ditafsirkan mengikut undang-undang Republik Singapura, tanpa mengambil kira peruntukan konflik undang-undangnya.",
            "Anda bersetuju bahawa mahkamah Republik Singapura mempunyai bidang kuasa eksklusif untuk menyelesaikan sebarang pertikaian atau tuntutan yang timbul daripada atau berkaitan dengan Terma ini.",
          ],
        },
        {
          heading: "Hubungi Kami",
          content: [
            "Jika anda mempunyai soalan mengenai Terma Perkhidmatan ini, sila hubungi kami di support@polaris.dpath.ai.",
          ],
        },
      ],
    },
    privacy: {
      title: "Dasar Privasi",
      description:
        "Privasi anda amat penting. Dasar ini menerangkan bagaimana Polaris mengumpul, melindungi, menggunakan serta berkongsi data kesihatan sensitif anda.",
      sections: [
        {
          heading: "Maklumat yang Kami Kumpul",
          content: [
            "Kami mengumpul maklumat yang perlu sahaja untuk menyediakan perkhidmatan kami, termasuk:",
            "• Maklumat akaun: nama, e-mel dan kelayakan pengesahan.",
            "• Data kesihatan: dokumen perubatan, bacaan biomarker, peristiwa garis masa dan simptom yang dilaporkan sendiri.",
            "• Data penggunaan: interaksi dengan platform, pertanyaan pembantu AI dan aktiviti pasukan sokongan (direkodkan untuk audit).",
            "• Data peranti: maklumat teknikal seperti jenis pelayar dan pengecam peranti bagi tujuan keselamatan serta analitik.",
          ],
        },
        {
          heading: "Cara Kami Menggunakan Maklumat Anda",
          content: [
            "Kami menggunakan data anda untuk:",
            "• Menyediakan perkhidmatan teras: menyimpan dokumen, menghasilkan garis masa kesihatan dan memudahkan pemesejan pasukan penjagaan.",
            "• Pemprosesan AI: kami menggunakan model AI Google Gemini (disediakan oleh Google) untuk mengekstrak data berstruktur daripada dokumen dan menawarkan pandangan klinikal. Data yang dihantar kepada model ini diproses secara selamat.",
            "• Menambah baik perkhidmatan: data yang diagregat dan dianonimkan membantu mengoptimumkan prestasi platform serta pengalaman pengguna.",
            "• Pematuhan: memenuhi keperluan peraturan, termasuk log audit HIPAA.",
          ],
        },
        {
          heading: "Asas Undang-undang dan Persetujuan",
          content: [
            "Kami memproses maklumat peribadi anda untuk menyediakan Perkhidmatan, memenuhi kewajipan undang-undang, dan apabila diperlukan, berdasarkan persetujuan anda. Data kesihatan hanya diproses dengan persetujuan jelas anda atau seperti yang dibenarkan oleh undang-undang yang terpakai.",
            "Anda boleh menarik balik persetujuan pada bila-bila masa melalui tetapan akaun atau dengan menghubungi kami, namun ini mungkin mengehadkan penggunaan ciri tertentu.",
            "Pemprosesan data peribadi kami juga tertakluk kepada Akta Perlindungan Data Peribadi 2010 (PDPA) Malaysia, yang mengawal pengumpulan, penggunaan dan pendedahan data peribadi.",
          ],
        },
        {
          heading: "Perkongsian & Pendedahan Data",
          content: [
            "Kami mengehadkan perkongsian data kepada:",
            "• Pasukan penjagaan anda: maklumat hanya dikongsi dengan ahli Pasukan Sokongan dan klinikal yang anda jemput serta beri kebenaran.",
            "• Penyedia perkhidmatan: kami menggunakan pemproses pihak ketiga yang dipercayai (contohnya Cloudflare, Google, Stripe) yang terikat kontrak untuk melindungi PHI anda.",
            "• Keperluan undang-undang: kami boleh mendedahkan maklumat jika dikehendaki undang-undang atau untuk melindungi keselamatan pengguna.",
            "• Data dinyahpengenalan/teragregat: kami mungkin berkongsi atau menerbitkan maklumat yang dinyahpengenalan atau diagregatkan sehingga tidak dapat mengenal pasti anda secara munasabah.",
            "Kami tidak menjual maklumat kesihatan peribadi anda atau berkongsi untuk tujuan pemasaran.",
          ],
        },
        {
          heading: "Penyimpanan dan Pemadaman Data",
          content: [
            "Kami menyimpan data peribadi dan kesihatan anda selama diperlukan untuk menyediakan Perkhidmatan dan memenuhi keperluan undang-undang serta peraturan. Tempoh penyimpanan berbeza mengikut jenis data dan bidang kuasa anda.",
            "Apabila anda memadam akaun, kami akan memadam atau menyahpengenalkan data anda dalam tempoh munasabah, kecuali jika kami perlu menyimpannya atas sebab undang-undang, keselamatan atau audit.",
          ],
        },
        {
          heading: "Pemindahan Antarabangsa",
          content: [
            "Polaris dihoskan pada infrastruktur global. Jika anda menggunakan Perkhidmatan dari luar negara di mana pelayan kami berada, data anda mungkin dipindahkan dan diproses di negara lain.",
            "Kami menggunakan perlindungan yang sesuai untuk pemindahan tersebut seperti yang dikehendaki undang-undang yang terpakai (contohnya klausa kontrak standard untuk pengguna EEA/UK).",
          ],
        },
        {
          heading: "Keselamatan Data",
          content: [
            "Polaris melaksanakan langkah keselamatan bertaraf industri:",
            "• Penyulitan: data disulitkan ketika transit (TLS) dan ketika disimpan (AES-GCM), termasuk respons AI yang di-cache.",
            "• Kawalan akses: kawalan berasaskan peranan memastikan hanya pengguna yang dibenarkan boleh mengakses data tertentu.",
            "• Infrastruktur: platform berjalan pada infrastruktur edge yang selamat dan bersedia untuk HIPAA dengan pengasingan yang ketat.",
          ],
        },
        {
          heading: "Privasi Kanak-kanak",
          content: [
            "Polaris tidak ditujukan untuk kanak-kanak di bawah umur 13 tahun (atau had umur lain di bawah undang-undang tempatan) dan kami tidak secara sengaja mengumpul data peribadi mereka tanpa persetujuan ibu bapa.",
            "Jika anda percaya seorang kanak-kanak telah memberikan data tanpa persetujuan yang sewajarnya, hubungi kami supaya kami boleh mengambil tindakan.",
          ],
        },
        {
          heading: "Hak & Pilihan Anda",
          content: [
            "Anda berhak untuk:",
            "• Mengakses dan mengeksport data kesihatan anda.",
            "• Mengemas kini atau membetulkan maklumat peribadi.",
            "• Menarik semula akses ahli Pasukan Sokongan pada bila-bila masa.",
            "• Memadam akaun serta data berkaitan, tertakluk kepada tempoh retensi yang diwajibkan undang-undang.",
            "• Memohon had atau bantahan terhadap pemprosesan tertentu serta kebolehportabilan data apabila disediakan oleh undang-undang tempatan.",
            "• Membuat aduan kepada pihak berkuasa perlindungan data tempatan anda, jika berkenaan.",
            "Bergantung pada bidang kuasa anda, anda mungkin mempunyai hak tambahan di bawah undang-undang perlindungan data tempatan, seperti hak pemadaman, mudah alih data, sekatan pemprosesan, atau bantahan terhadap pembuatan keputusan automatik.",
          ],
        },
        {
          heading: "Perubahan kepada Dasar Ini",
          content: [
            "Kami boleh mengemas kini Dasar Privasi ini dari semasa ke semasa. Kami akan menyiarkan versi terkini di Polaris dan, jika berkenaan, mengemas kini tarikh kuat kuasanya. Jika perubahan memberi kesan material kepada hak anda, kami akan memaklumkan seperti yang dikehendaki undang-undang.",
          ],
        },
        {
          heading: "Hubungi Kami",
          content: [
            "Untuk pertanyaan privasi atau permintaan berkaitan data, hubungi Pegawai Privasi kami di support@polaris.dpath.ai.",
          ],
        },
      ],
    },
    medical: {
      title: "Penafian Perubatan",
      description:
        "Had penting mengenai maklumat perubatan dan pandangan yang dijana AI oleh Polaris.",
      sections: [
        {
          heading: "Bukan Nasihat Perubatan",
          content: [
            "Polaris ialah alat pengurusan kesihatan, bukan penyedia perkhidmatan perubatan. Kandungan termasuk ringkasan AI, padanan garis panduan NCCN, cadangan percubaan klinikal dan ekstrak garis masa disediakan untuk tujuan maklumat serta pendidikan sahaja.",
            "Penggunaan Polaris tidak mewujudkan hubungan doktor-pesakit. Maklumat yang diberikan bukan pengganti nasihat, diagnosis atau rawatan perubatan profesional.",
          ],
        },
        {
          heading: "Had & Ketepatan AI",
          content: [
            "Platform kami menggunakan Kecerdasan Buatan lanjutan (AI) untuk memproses dokumen perubatan. Walaupun kami berusaha memastikan ketepatan, model AI boleh melakukan kesilapan (“halusinasi”) atau tersalah tafsir data klinikal yang kompleks.",
            "Anda perlu mengesahkan semua pandangan AI, biomarker yang diekstrak dan peristiwa garis masa dengan rekod perubatan asal, serta berunding dengan penyedia kesihatan sebelum membuat sebarang keputusan.",
          ],
        },
        {
          heading: "Garis Panduan Klinikal & Percubaan",
          content: [
            "Maklumat mengenai garis panduan NCCN dan percubaan klinikal diperoleh daripada sumber data kompleks. Padanan yang diberikan hanyalah cadangan berdasarkan data tersedia dan mungkin tidak mencerminkan protokol terkini atau gambaran klinikal anda sepenuhnya. Sentiasa bincangkan pilihan ini dengan pakar onkologi bertauliah.",
          ],
        },
        {
          heading: "Situasi Kecemasan",
          content: [
            "Polaris tidak direka untuk penggunaan kecemasan dan kami tidak memantau platform bagi isu perubatan yang mendesak. Jika anda mengalami kecemasan perubatan, hubungi nombor kecemasan tempatan (contohnya 999 di Malaysia atau 911 di A.S.) atau segera pergi ke jabatan kecemasan terdekat.",
          ],
        },
        {
          heading: "Rujuk Doktor Anda",
          content: [
            "Sentiasa dapatkan nasihat doktor atau profesional kesihatan bertauliah bagi sebarang pertanyaan tentang keadaan perubatan. Jangan abaikan atau lewatkan nasihat perubatan profesional kerana maklumat yang dibaca di Polaris.",
          ],
        },
      ],
    },
    security: {
      title: "Keselamatan",
      description:
        "Bagaimana Polaris melindungi maklumat kesihatan sensitif anda melalui amalan keselamatan dan infrastruktur terkemuka industri.",
      sections: [
        {
          heading: "Penyulitan Data",
          content: [
            "Semua data yang dihantar ke dan dari Polaris disulitkan menggunakan TLS (Transport Layer Security). Rekod kesihatan dan maklumat peribadi anda disulitkan semasa disimpan menggunakan penyulitan AES-GCM, termasuk respons AI yang dicache.",
            "Kunci penyulitan diuruskan dengan selamat dan diputar secara berkala untuk mengekalkan tahap perlindungan tertinggi bagi data sensitif anda.",
          ],
        },
        {
          heading: "Pengesahan & Kawalan Akses",
          content: [
            "Polaris menggunakan pengesahan berasaskan pengepala eksplisit untuk mengesahkan setiap permintaan. Kami menyokong kaedah log masuk selamat termasuk e-mel/kata laluan dan Google OAuth.",
            "Kawalan akses berasaskan peranan memastikan hanya pengguna yang diberi kuasa boleh mengakses data tertentu. Anda mengawal siapa yang boleh melihat atau mengurus maklumat kesihatan anda melalui tetapan kebenaran terperinci.",
          ],
        },
        {
          heading: "Keselamatan Infrastruktur",
          content: [
            "Platform kami berjalan di rangkaian edge global Cloudflare, menyediakan keselamatan gred perusahaan, perlindungan DDoS dan ketersediaan tinggi. Data diproses dalam persekitaran yang selamat dan terpencil.",
            "Kami menggunakan dasar keselamatan rangkaian yang ketat, audit keselamatan berkala dan pemantauan berterusan untuk mengesan dan bertindak balas terhadap ancaman yang berpotensi.",
          ],
        },
        {
          heading: "Pengelogan Audit",
          content: [
            "Semua akses kepada data pesakit direkodkan dalam jejak audit yang tidak boleh diubah. Ini termasuk siapa yang mengakses data apa, bila dan tindakan apa yang diambil.",
            "Log audit membantu memastikan akauntabiliti dan membolehkan anda menyemak aktiviti pada akaun anda pada bila-bila masa.",
          ],
        },
        {
          heading: "Pematuhan & Piawaian",
          content: [
            "Polaris direka dengan mengambil kira pematuhan penjagaan kesihatan. Kami melaksanakan kawalan keselamatan yang selaras dengan keperluan HIPAA untuk melindungi Maklumat Kesihatan Dilindungi (PHI).",
            "Amalan keselamatan kami mengikuti piawaian industri dan amalan terbaik untuk perlindungan data kesihatan.",
            "Selain itu, Polaris mematuhi Akta Perlindungan Data Peribadi 2010 (PDPA) Malaysia, yang mengawal pengumpulan, penggunaan, pendedahan dan perlindungan data peribadi di Malaysia.",
          ],
        },
        {
          heading: "Pembangunan Selamat",
          content: [
            "Pasukan pembangunan kami mengikuti amalan pengekodan selamat, termasuk semakan kod berkala, ujian keselamatan automatik dan pengimbasan kerentanan.",
            "Kami menggunakan perbandingan masa-selamat untuk operasi sensitif dan melaksanakan perlindungan terhadap kerentanan web biasa (OWASP Top 10).",
          ],
        },
        {
          heading: "Respons Insiden",
          content: [
            "Kami mengekalkan pelan respons insiden untuk menangani sebarang peristiwa keselamatan dengan cepat. Dalam kejadian yang tidak mungkin berlaku iaitu pelanggaran data, kami akan memberitahu pengguna yang terjejas seperti yang dikehendaki oleh undang-undang yang berkenaan.",
            "Jika anda menemui kerentanan keselamatan, sila laporkan ke security@polaris.dpath.ai.",
          ],
        },
      ],
    },
  },
  th: {
    terms: {
      title: "ข้อกำหนดการให้บริการ",
      description:
        "ข้อกำหนดนี้กำหนดการเข้าถึงและการใช้งานแพลตฟอร์ม Polaris ของคุณ รวมถึงเว็บแอป อินเทอร์เฟซบนอุปกรณ์เคลื่อนที่ และบริการที่ขับเคลื่อนด้วย AI",
      sections: [
        {
          heading: "การยอมรับข้อกำหนด",
          content: [
            "เมื่อเข้าถึงหรือใช้ Polaris คุณตกลงตามข้อกำหนดการให้บริการนี้และนโยบายความเป็นส่วนตัวของเรา Polaris เป็นผลิตภัณฑ์ของ DPATH PTE. LTD. ซึ่งเป็นบริษัทในสิงคโปร์ Polaris เป็นแพลตฟอร์มสำหรับประสานการดูแลและจัดการบันทึกสุขภาพ เพื่อช่วยให้ผู้ป่วยและผู้ดูแลที่ได้รับอนุญาตจัดระเบียบข้อมูลและทำงานร่วมกับทีมคลินิกและทีมสนับสนุน หากคุณไม่ยอมรับ โปรดอย่าใช้บริการ",
          ],
        },
        {
          heading: "คุณสมบัติผู้ใช้และการปฏิบัติตามกฎหมายท้องถิ่น",
          content: [
            "คุณต้องมีอายุอย่างน้อย 18 ปี (หรือบรรลุนิติภาวะตามกฎหมายในพื้นที่ที่คุณอาศัยอยู่) จึงจะสร้างบัญชีได้ หากคุณเป็นผู้เยาว์ ผู้ปกครองหรือผู้ดูแลตามกฎหมายต้องสร้างและดูแลบัญชี",
            "คุณสามารถใช้ Polaris ได้เฉพาะในเขตอำนาจศาลที่การใช้งานถูกกฎหมาย และต้องปฏิบัติตามกฎหมายและข้อบังคับท้องถิ่นที่เกี่ยวข้องทั้งหมด รวมถึงกฎหมายว่าด้วยความเป็นส่วนตัวของข้อมูลสุขภาพและการส่งออกข้อมูล",
          ],
        },
        {
          heading: "การใช้งานบริการ",
          content: [
            "คุณตกลงที่จะใช้ Polaris เพื่อวัตถุประสงค์ที่ถูกกฎหมายและตามข้อกำหนดนี้เท่านั้น ห้ามอัปโหลดหรือแชร์ข้อมูลสุขภาพของบุคคลอื่นหากไม่ได้รับอนุญาตอย่างชัดเจนจากบุคคลนั้น คุณมีหน้าที่ปกป้องความเป็นส่วนตัวของข้อมูลสุขภาพที่ได้รับการคุ้มครอง (PHI) และเคารพสิทธิของสมาชิกทีมดูแลของคุณ",
            "แพลตฟอร์มใช้เทคโนโลยีขั้นสูง รวมถึงโมเดล AI Google Gemini จาก Google เพื่อประมวลผลเอกสารและให้ข้อมูลเชิงลึก เนื้อหาที่สร้างโดย AI มีไว้เพื่อให้ข้อมูลเท่านั้น อาจไม่ครบถ้วนหรือไม่ถูกต้อง และต้องได้รับการตรวจสอบและยืนยันโดยคุณและบุคลากรทางการแพทย์ของคุณ",
            "ห้ามใช้บริการในทางที่ผิด เช่น พยายามเข้าถึงข้อมูลที่ไม่ได้รับอนุญาต รบกวนการทำงานของแพลตฟอร์ม หรือทำวิศวกรรมย้อนกลับ/ดึงข้อมูลอัตโนมัติจากซอฟต์แวร์ เว้นแต่กฎหมายจะอนุญาต",
          ],
        },
        {
          heading: "บัญชีผู้ใช้และความปลอดภัย",
          content: [
            "คุณมีหน้าที่รักษาความลับข้อมูลเข้าสู่ระบบและรับผิดชอบต่อกิจกรรมทั้งหมดที่เกิดขึ้นในบัญชี เราใช้มาตรการรักษาความปลอดภัยที่เข้มงวด รวมถึงการยืนยันตัวตนแบบหัวข้อ HTTP ที่ชัดเจนและการเข้ารหัสเพื่อปกป้องบัญชี",
            "คุณต้องแจ้งฝ่ายสนับสนุนของ Polaris ทันทีหากพบการใช้งานโดยไม่ได้รับอนุญาตหรือสงสัยว่ามีการละเมิดความปลอดภัย เราขอสงวนสิทธิ์ระงับบัญชีที่มีพฤติกรรมผิดปกติหรือฝ่าฝืนแนวทางความปลอดภัย",
          ],
        },
        {
          heading: "ความร่วมมือกับทีมสนับสนุน",
          content: [
            "Polaris ช่วยให้คุณเชิญครอบครัว เพื่อน หรือผู้เชี่ยวชาญเข้าร่วม “ทีมสนับสนุน” ของคุณได้ คุณเป็นผู้กำหนดสิทธิ์ของแต่ละคน เช่น การเข้าถึงเอกสาร ไบโอมาร์กเกอร์ หรือการส่งข้อความ",
            "การกระทำทั้งหมดของสมาชิกทีมสนับสนุนภายในพื้นที่ทำงานสนับสนุนจะถูกบันทึกไว้ในสมุดบันทึกการตรวจสอบที่แก้ไขไม่ได้ เพื่อรองรับการกำกับดูแลและความปลอดภัย คุณรับผิดชอบในการกำหนดว่าใครสามารถเข้าถึงข้อมูลสุขภาพของคุณได้",
          ],
        },
        {
          heading: "การชำระเงินและรางวัล",
          content: [
            "ฟีเจอร์หรือบริการพรีเมียมบางอย่างอาจถูกเรียกเก็บเงินผ่านผู้ให้บริการชำระเงินของเรา Stripe ค่าธรรมเนียม ภาษี และเงื่อนไขการเรียกเก็บเงินจะแสดงในขณะทำการซื้อ ค่าธรรมเนียมทั้งหมดไม่สามารถขอคืนได้ เว้นแต่กฎหมายกำหนดไว้เป็นอย่างอื่น",
            "Polaris อาจมีโปรแกรมรางวัลที่มอบสิ่งจูงใจ เช่น บัตรของขวัญ Amazon สำหรับการมีส่วนร่วม รางวัลเหล่านี้ประมวลผลผ่าน API ของผู้ให้บริการภายนอกและเป็นไปตามเงื่อนไขของผู้ออกบัตร",
          ],
        },
        {
          heading: "ความเป็นเจ้าของข้อมูลและสิทธิใช้งาน",
          content: [
            "คุณยังคงเป็นเจ้าของเอกสารทางการแพทย์และข้อมูลสุขภาพส่วนบุคคลที่อัปโหลดมายัง Polaris อย่างเต็มสิทธิ์ การอัปโหลดเนื้อหาถือว่าคุณมอบสิทธิใช้งานแบบจำกัดและไม่ผูกขาดแก่เราเพื่อโฮสต์ ประมวลผล เข้ารหัส และแสดงข้อมูลดังกล่าวเพื่อจัดให้บริการ Polaris แก่คุณและทีมดูแลที่กำหนด",
          ],
        },
        {
          heading: "ความพร้อมให้บริการและการเปลี่ยนแปลง",
          content: [
            "แพลตฟอร์มของเราถูกสร้างบนสถาปัตยกรรม edge แบบกระจาย (Cloudflare Workers) เพื่อความพร้อมใช้งานสูง อย่างไรก็ตาม เราไม่รับประกันว่าบริการจะไม่หยุดชะงักหรือปราศจากข้อผิดพลาด และอาจหยุดให้บริการชั่วคราวเพื่อการบำรุงรักษา การอัปเดต หรือปัจจัยที่อยู่นอกเหนือการควบคุมของเรา",
            "เราอาจแก้ไข ระงับ หรือยุติบางส่วนของบริการ หรือปรับปรุงข้อกำหนดนี้เป็นครั้งคราว หากการเปลี่ยนแปลงมีผลกระทบอย่างมีนัยสำคัญต่อสิทธิของคุณ เราจะแจ้งให้ทราบอย่างเหมาะสมตามที่กฎหมายกำหนด",
          ],
        },
        {
          heading: "การยุติการให้บริการ",
          content: [
            "เราสามารถระงับหรือยุติการเข้าถึง Polaris ของคุณได้ทุกเมื่อ หากคุณละเมิดข้อกำหนด ใช้งานแพลตฟอร์มในทางที่ผิด หรือเมื่อกฎหมายกำหนด คุณสามารถปิดบัญชีได้ทุกเมื่อในหน้าการตั้งค่า",
            "เมื่อมีการยุติการใช้บริการ การเข้าถึงของคุณจะสิ้นสุด เราจะเก็บรักษาและลบข้อมูลตามนโยบายความเป็นส่วนตัวและกฎหมายที่ใช้บังคับ",
          ],
        },
        {
          heading: "การปฏิเสธการรับประกันและการจำกัดความรับผิด",
          content: [
            "Polaris ให้บริการในสภาพ “ตามที่เป็น” และ “ตามที่มีให้ใช้” ในขอบเขตสูงสุดที่กฎหมายอนุญาต เราปฏิเสธการรับประกันทั้งหมด ไม่ว่าจะแสดงโดยชัดแจ้งหรือโดยนัย รวมถึงการรับประกันความเหมาะสมต่อการค้า ความเหมาะสมสำหรับวัตถุประสงค์เฉพาะ และการไม่ละเมิดสิทธิ",
            "ในขอบเขตสูงสุดที่กฎหมายอนุญาต Polaris และบริษัทในเครือจะไม่รับผิดชอบต่อความเสียหายทางอ้อม ความเสียหายที่เกิดขึ้นโดยบังเอิญ ความเสียหายพิเศษ ความเสียหายที่เป็นผลสืบเนื่อง หรือความเสียหายเชิงลงโทษ รวมถึงการสูญเสียข้อมูล กำไร หรือรายได้ ความรับผิดรวมของเราสำหรับการเรียกร้องใด ๆ ที่เกี่ยวข้องกับบริการจะไม่เกินจำนวนเงินที่คุณชำระให้ Polaris ในช่วง 12 เดือนก่อนเหตุการณ์ที่ก่อให้เกิดการเรียกร้อง เว้นแต่กฎหมายกำหนดให้รับผิดมากกว่านั้น",
          ],
        },
        {
          heading: "กฎหมายที่ใช้บังคับและเขตอำนาจศาล",
          content: [
            "ข้อกำหนดการให้บริการนี้และข้อพิพาทใด ๆ ที่เกิดขึ้นจากหรือเกี่ยวข้องกับข้อกำหนดนี้ อยู่ภายใต้บังคับและตีความตามกฎหมายของสาธารณรัฐสิงคโปร์ โดยไม่คำนึงถึงหลักการขัดกันแห่งกฎหมาย",
            "คุณตกลงว่าศาลของสาธารณรัฐสิงคโปร์มีเขตอำนาจศาลแต่เพียงผู้เดียวในการระงับข้อพิพาทหรือข้อเรียกร้องใด ๆ ที่เกิดขึ้นจากหรือเกี่ยวข้องกับข้อกำหนดนี้",
          ],
        },
        {
          heading: "ติดต่อเรา",
          content: [
            "หากมีข้อสงสัยเกี่ยวกับข้อกำหนดการให้บริการ โปรดติดต่อ support@polaris.dpath.ai",
          ],
        },
      ],
    },
    privacy: {
      title: "นโยบายความเป็นส่วนตัว",
      description:
        "ความเป็นส่วนตัวของคุณสำคัญที่สุด นโยบายนี้อธิบายว่า Polaris รวบรวม ปกป้อง ใช้ และแบ่งปันข้อมูลสุขภาพที่ละเอียดอ่อนของคุณอย่างไร",
      sections: [
        {
          heading: "ข้อมูลที่เรารวบรวม",
          content: [
            "เรารวบรวมเฉพาะข้อมูลที่จำเป็นต่อการให้บริการ เช่น:",
            "• ข้อมูลบัญชี: ชื่อ อีเมล และข้อมูลยืนยันตัวตน",
            "• ข้อมูลสุขภาพ: เอกสารทางการแพทย์ ค่าบ่งชี้ทางชีวภาพ เหตุการณ์บนไทม์ไลน์ และอาการที่คุณรายงานด้วยตนเอง",
            "• ข้อมูลการใช้งาน: ปฏิสัมพันธ์กับแพลตฟอร์ม คำถามต่อผู้ช่วย AI และกิจกรรมของทีมสนับสนุน (บันทึกเพื่อการตรวจสอบ)",
            "• ข้อมูลอุปกรณ์: ข้อมูลเชิงเทคนิค เช่น ประเภทเบราว์เซอร์และรหัสอุปกรณ์ เพื่อวัตถุประสงค์ด้านความปลอดภัยและการวิเคราะห์",
          ],
        },
        {
          heading: "การใช้ข้อมูลของคุณ",
          content: [
            "เรานำข้อมูลของคุณไปใช้เพื่อ:",
            "• ให้บริการหลัก: จัดเก็บเอกสาร สร้างเส้นเวลาสุขภาพ และสนับสนุนการสื่อสารของทีมดูแล",
            "• ประมวลผลด้วย AI: ใช้โมเดล AI Google Gemini (ให้บริการโดย Google) เพื่อดึงข้อมูลเชิงโครงสร้างจากเอกสารและให้ข้อมูลทางคลินิก ข้อมูลที่ส่งไปยังโมเดลเหล่านี้จะถูกประมวลผลอย่างปลอดภัย",
            "• ปรับปรุงบริการ: ข้อมูลที่ถูกรวมและระบุตัวตนไม่ได้ช่วยให้เราปรับปรุงประสิทธิภาพและประสบการณ์ใช้งานแพลตฟอร์ม",
            "• การปฏิบัติตามกฎระเบียบ: รักษาบันทึกตรวจสอบตามข้อกำหนด HIPAA และข้อบังคับอื่น",
          ],
        },
        {
          heading: "ฐานทางกฎหมายและความยินยอม",
          content: [
            "เราใช้ข้อมูลส่วนบุคคลของคุณเพื่อให้บริการ ปฏิบัติตามข้อผูกพันทางกฎหมาย และเมื่อจำเป็นตามความยินยอมของคุณ ข้อมูลสุขภาพจะถูกประมวลผลเฉพาะเมื่อได้รับความยินยอมอย่างชัดแจ้งจากคุณหรือเมื่อกฎหมายที่ใช้บังคับอนุญาต",
            "คุณสามารถถอนความยินยอมได้ทุกเมื่อผ่านการตั้งค่าบัญชีหรือโดยติดต่อเรา แต่การถอนความยินยอมอาจทำให้ไม่สามารถใช้บางฟีเจอร์ได้",
            "การประมวลผลข้อมูลส่วนบุคคลของเรายังอยู่ภายใต้พระราชบัญญัติคุ้มครองข้อมูลส่วนบุคคล พ.ศ. 2562 (PDPA) ของประเทศไทย ซึ่งกำหนดหน้าที่ในการเก็บรวบรวม ใช้ และเปิดเผยข้อมูลส่วนบุคคล",
          ],
        },
        {
          heading: "การแบ่งปันและเปิดเผยข้อมูล",
          content: [
            "เราจำกัดการแบ่งปันข้อมูลอย่างเข้มงวด โดยเฉพาะ:",
            "• ทีมดูแลของคุณ: ข้อมูลจะแชร์เฉพาะกับสมาชิกทีมสนับสนุนและบุคลากรทางการแพทย์ที่คุณเชิญและอนุญาต",
            "• ผู้ให้บริการ: เราทำงานร่วมกับผู้ประมวลผลบุคคลที่สามที่เชื่อถือได้ (เช่น Cloudflare, Google, Stripe) ซึ่งมีข้อผูกพันตามสัญญาในการปกป้อง PHI",
            "• ข้อกำหนดทางกฎหมาย: หากกฎหมายบังคับหรือเพื่อปกป้องความปลอดภัยของผู้ใช้ เราอาจเปิดเผยข้อมูลได้",
            "• ข้อมูลที่ไม่ระบุตัวตน/ข้อมูลรวม: เราอาจแบ่งปันหรือเผยแพร่ข้อมูลที่ผ่านการไม่ระบุตัวตนหรือถูกรวมซึ่งไม่สามารถระบุตัวคุณได้อย่างสมเหตุสมผล",
            "เราจะไม่ขายข้อมูลสุขภาพส่วนบุคคลของคุณหรือแบ่งปันเพื่อการตลาด",
          ],
        },
        {
          heading: "การเก็บรักษาและการลบข้อมูล",
          content: [
            "เราเก็บรักษาข้อมูลส่วนบุคคลและข้อมูลสุขภาพของคุณตราบเท่าที่จำเป็นต่อการให้บริการและเพื่อปฏิบัติตามข้อกำหนดทางกฎหมายและกฎระเบียบ ระยะเวลาเก็บรักษาอาจแตกต่างกันตามประเภทข้อมูลและเขตอำนาจศาลของคุณ",
            "เมื่อคุณลบบัญชี เราจะลบหรือทำให้ข้อมูลไม่ระบุตัวตนภายในระยะเวลาที่เหมาะสม ยกเว้นในกรณีที่จำเป็นต้องเก็บรักษาไว้ด้วยเหตุผลทางกฎหมาย ความปลอดภัย หรือการตรวจสอบ",
          ],
        },
        {
          heading: "การโอนข้อมูลระหว่างประเทศ",
          content: [
            "Polaris โฮสต์อยู่บนโครงสร้างพื้นฐานระดับโลก หากคุณใช้บริการจากนอกประเทศที่เซิร์ฟเวอร์ตั้งอยู่ ข้อมูลของคุณอาจถูกโอนและประมวลผลในประเทศอื่น",
            "เรามีมาตรการคุ้มครองที่เหมาะสมสำหรับการโอนดังกล่าวตามที่กฎหมายกำหนด (เช่น ข้อสัญญามาตรฐานสำหรับผู้ใช้ใน EEA/สหราชอาณาจักร)",
          ],
        },
        {
          heading: "ความปลอดภัยของข้อมูล",
          content: [
            "Polaris ใช้มาตรการความปลอดภัยระดับอุตสาหกรรม:",
            "• การเข้ารหัส: ข้อมูลจะถูกเข้ารหัสทั้งขณะส่งผ่าน (TLS) และขณะจัดเก็บ (AES-GCM) รวมถึงการตอบกลับของ AI ที่แคชไว้",
            "• การควบคุมการเข้าถึง: การกำหนดสิทธิ์ตามบทบาทช่วยให้เฉพาะผู้ใช้ที่ได้รับอนุญาตเท่านั้นเข้าถึงข้อมูลได้",
            "• โครงสร้างพื้นฐาน: แพลตฟอร์มทำงานบนโครงสร้างพื้นฐาน edge ที่ปลอดภัย รองรับ HIPAA พร้อมการแยกส่วนอย่างเคร่งครัด",
          ],
        },
        {
          heading: "ความเป็นส่วนตัวของเด็ก",
          content: [
            "Polaris ไม่ได้มุ่งหมายสำหรับเด็กอายุต่ำกว่า 13 ปี (หรืออายุขั้นต่ำอื่นตามกฎหมายท้องถิ่น) และเราไม่เจตนารวบรวมข้อมูลส่วนบุคคลของเด็กโดยไม่มีความยินยอมจากผู้ปกครอง",
            "หากคุณเชื่อว่าเด็กได้ให้ข้อมูลกับเราโดยไม่มีความยินยอมที่เหมาะสม โปรดติดต่อเราเพื่อให้เราดำเนินการ",
          ],
        },
        {
          heading: "สิทธิและตัวเลือกของคุณ",
          content: [
            "คุณมีสิทธิในการ:",
            "• เข้าถึงและดาวน์โหลดข้อมูลสุขภาพของคุณ",
            "• แก้ไขหรืออัปเดตข้อมูลส่วนบุคคล",
            "• ยกเลิกสิทธิ์การเข้าถึงของสมาชิกทีมสนับสนุนเมื่อใดก็ได้",
            "• ลบบัญชีและข้อมูลที่เกี่ยวข้อง ภายใต้ข้อกำหนดการเก็บรักษาตามกฎหมาย",
            "• ขอจำกัดหรือคัดค้านการประมวลผลบางประเภท และขอรับโอนย้ายข้อมูลได้เมื่อกฎหมายท้องถิ่นกำหนด",
            "• ยื่นคำร้องเรียนต่อหน่วยงานคุ้มครองข้อมูลในพื้นที่ของคุณ หากมีสิทธิ์ตามกฎหมาย",
            "ภายใต้พระราชบัญญัติคุ้มครองข้อมูลส่วนบุคคลของประเทศไทย คุณอาจมีสิทธิเพิ่มเติม ได้แก่: การถอนความยินยอม การโอนย้ายข้อมูล และการลบข้อมูลส่วนบุคคล",
          ],
        },
        {
          heading: "การเปลี่ยนแปลงนโยบายนี้",
          content: [
            "เราอาจปรับปรุงนโยบายความเป็นส่วนตัวนี้เป็นครั้งคราว เราจะเผยแพร่ฉบับที่ปรับปรุงใน Polaris และหากมี จะอัปเดตวันที่มีผลบังคับใช้ หากการเปลี่ยนแปลงมีผลกระทบต่อสิทธิของคุณอย่างมีนัยสำคัญ เราจะแจ้งให้ทราบตามที่กฎหมายกำหนด",
          ],
        },
        {
          heading: "ติดต่อเรา",
          content: [
            "สำหรับคำถามด้านความเป็นส่วนตัวหรือการใช้สิทธิข้อมูล โปรดติดต่อเจ้าหน้าที่ความเป็นส่วนตัวของเราที่ support@polaris.dpath.ai",
          ],
        },
      ],
    },
    medical: {
      title: "คำแถลงข้อจำกัดทางการแพทย์",
      description:
        "ข้อจำกัดที่สำคัญเกี่ยวกับข้อมูลทางการแพทย์และข้อมูลเชิงลึกที่สร้างโดย AI ซึ่ง Polaris จัดหาให้",
      sections: [
        {
          heading: "ไม่ใช่คำแนะนำทางการแพทย์",
          content: [
            "Polaris เป็นเครื่องมือจัดการสุขภาพ ไม่ใช่ผู้ให้บริการทางการแพทย์ เนื้อหาทั้งหมด รวมถึงสรุปที่สร้างโดย AI การจับคู่แนวทาง NCCN ข้อเสนอแนะการทดลองทางคลินิก และการดึงข้อมูลจากเส้นเวลา มีไว้เพื่อข้อมูลและการศึกษาเท่านั้น",
            "การใช้ Polaris ไม่ได้สร้างความสัมพันธ์ระหว่างแพทย์กับผู้ป่วย ข้อมูลที่ให้มาไม่ใช่การทดแทนคำแนะนำ การวินิจฉัย หรือการรักษาจากแพทย์",
          ],
        },
        {
          heading: "ข้อจำกัดและความแม่นยำของ AI",
          content: [
            "แพลตฟอร์มของเราใช้ปัญญาประดิษฐ์ขั้นสูง (AI) เพื่อประมวลผลเอกสารทางการแพทย์ แม้เราจะพยายามรักษาความถูกต้อง แต่โมเดล AI อาจเกิดข้อผิดพลาด (“ภาพหลอน”) หรือแปลความข้อมูลที่ซับซ้อนได้ไม่ถูกต้อง",
            "คุณต้องตรวจสอบข้อมูลเชิงลึกที่ได้จาก AI ไบโอมาร์กเกอร์ที่ถูกดึง และเหตุการณ์บนไทม์ไลน์กับเวชระเบียนต้นฉบับ และปรึกษาผู้ให้บริการด้านสุขภาพก่อนตัดสินใจใด ๆ",
          ],
        },
        {
          heading: "แนวทางคลินิกและการทดลอง",
          content: [
            "ข้อมูลเกี่ยวกับแนวทาง NCCN และการทดลองทางคลินิกมาจากแหล่งข้อมูลที่ซับซ้อน การจับคู่ที่แพลตฟอร์มแสดงเป็นเพียงข้อเสนอแนะจากข้อมูลที่มีอยู่ และอาจไม่สะท้อนโปรโตคอลล่าสุดหรือข้อมูลทางคลินิกทั้งหมดของคุณ โปรดปรึกษาแพทย์ผู้เชี่ยวชาญด้านมะเร็งก่อนเสมอ",
          ],
        },
        {
          heading: "กรณีฉุกเฉิน",
          content: [
            "Polaris ไม่ได้ออกแบบมาสำหรับการใช้งานในกรณีฉุกเฉิน และเราไม่เฝ้าติดตามแพลตฟอร์มเพื่อปัญหาทางการแพทย์เร่งด่วน หากคุณมีเหตุฉุกเฉินทางการแพทย์ โปรดโทรไปยังหมายเลขฉุกเฉินในพื้นที่ของคุณ (เช่น 1669 ในไทยหรือ 911 ในสหรัฐฯ) หรือไปยังห้องฉุกเฉินที่ใกล้ที่สุดทันที",
          ],
        },
        {
          heading: "ปรึกษาแพทย์ของคุณ",
          content: [
            "ควรปรึกษาแพทย์หรือผู้เชี่ยวชาญด้านสุขภาพที่มีใบอนุญาตทุกครั้งเมื่อมีคำถามเกี่ยวกับอาการเจ็บป่วย ห้ามละเลยหรือชะลอคำแนะนำทางการแพทย์เพราะข้อมูลที่อ่านจาก Polaris",
          ],
        },
      ],
    },
    security: {
      title: "ความปลอดภัย",
      description:
        "Polaris ปกป้องข้อมูลสุขภาพที่ละเอียดอ่อนของคุณอย่างไรผ่านแนวทางปฏิบัติด้านความปลอดภัยและโครงสร้างพื้นฐานชั้นนำของอุตสาหกรรม",
      sections: [
        {
          heading: "การเข้ารหัสข้อมูล",
          content: [
            "ข้อมูลทั้งหมดที่ส่งไปยังและจาก Polaris ถูกเข้ารหัสโดยใช้ TLS (Transport Layer Security) บันทึกสุขภาพและข้อมูลส่วนบุคคลของคุณถูกเข้ารหัสขณะจัดเก็บโดยใช้การเข้ารหัส AES-GCM รวมถึงการตอบกลับ AI ที่แคชไว้",
            "คีย์การเข้ารหัสได้รับการจัดการอย่างปลอดภัยและหมุนเวียนเป็นประจำเพื่อรักษาระดับการป้องกันสูงสุดสำหรับข้อมูลที่ละเอียดอ่อนของคุณ",
          ],
        },
        {
          heading: "การยืนยันตัวตนและการควบคุมการเข้าถึง",
          content: [
            "Polaris ใช้การยืนยันตัวตนแบบ header-based ที่ชัดเจนเพื่อตรวจสอบทุกคำขอ เราสนับสนุนวิธีการลงชื่อเข้าใช้ที่ปลอดภัย รวมถึงอีเมล/รหัสผ่านและ Google OAuth",
            "การควบคุมการเข้าถึงตามบทบาทช่วยให้มั่นใจว่าเฉพาะผู้ใช้ที่ได้รับอนุญาตเท่านั้นที่สามารถเข้าถึงข้อมูลเฉพาะได้ คุณควบคุมว่าใครสามารถดูหรือจัดการข้อมูลสุขภาพของคุณผ่านการตั้งค่าสิทธิ์แบบละเอียด",
          ],
        },
        {
          heading: "ความปลอดภัยของโครงสร้างพื้นฐาน",
          content: [
            "แพลตฟอร์มของเราทำงานบนเครือข่าย edge ทั่วโลกของ Cloudflare ให้ความปลอดภัยระดับองค์กร การป้องกัน DDoS และความพร้อมใช้งานสูง ข้อมูลถูกประมวลผลในสภาพแวดล้อมที่ปลอดภัยและแยกออกจากกัน",
            "เราใช้นโยบายความปลอดภัยเครือข่ายที่เข้มงวด การตรวจสอบความปลอดภัยเป็นประจำ และการตรวจสอบอย่างต่อเนื่องเพื่อตรวจจับและตอบสนองต่อภัยคุกคามที่อาจเกิดขึ้น",
          ],
        },
        {
          heading: "การบันทึกการตรวจสอบ",
          content: [
            "การเข้าถึงข้อมูลผู้ป่วยทั้งหมดถูกบันทึกในเส้นทางการตรวจสอบที่ไม่สามารถเปลี่ยนแปลงได้ ซึ่งรวมถึงใครเข้าถึงข้อมูลอะไร เมื่อไหร่ และดำเนินการอะไร",
            "บันทึกการตรวจสอบช่วยให้มั่นใจในความรับผิดชอบและช่วยให้คุณตรวจสอบกิจกรรมในบัญชีของคุณได้ตลอดเวลา",
          ],
        },
        {
          heading: "การปฏิบัติตามข้อกำหนดและมาตรฐาน",
          content: [
            "Polaris ได้รับการออกแบบโดยคำนึงถึงการปฏิบัติตามข้อกำหนดด้านการดูแลสุขภาพ เราใช้การควบคุมความปลอดภัยที่สอดคล้องกับข้อกำหนด HIPAA สำหรับการปกป้องข้อมูลสุขภาพที่ได้รับการคุ้มครอง (PHI)",
            "แนวทางปฏิบัติด้านความปลอดภัยของเราเป็นไปตามมาตรฐานอุตสาหกรรมและแนวทางปฏิบัติที่ดีที่สุดสำหรับการปกป้องข้อมูลด้านสุขภาพ",
            "นอกจากนี้ Polaris ปฏิบัติตามพระราชบัญญัติคุ้มครองข้อมูลส่วนบุคคล พ.ศ. 2562 (PDPA) ของประเทศไทย ซึ่งกำกับดูแลการเก็บรวบรวม ใช้ เปิดเผย และคุ้มครองข้อมูลส่วนบุคคลในประเทศไทย",
          ],
        },
        {
          heading: "การพัฒนาที่ปลอดภัย",
          content: [
            "ทีมพัฒนาของเราปฏิบัติตามแนวทางการเขียนโค้ดที่ปลอดภัย รวมถึงการตรวจสอบโค้ดเป็นประจำ การทดสอบความปลอดภัยอัตโนมัติ และการสแกนช่องโหว่",
            "เราใช้การเปรียบเทียบแบบ timing-safe สำหรับการดำเนินการที่ละเอียดอ่อนและใช้การป้องกันช่องโหว่เว็บทั่วไป (OWASP Top 10)",
          ],
        },
        {
          heading: "การตอบสนองต่อเหตุการณ์",
          content: [
            "เรามีแผนการตอบสนองต่อเหตุการณ์เพื่อจัดการกับเหตุการณ์ด้านความปลอดภัยอย่างรวดเร็ว ในกรณีที่ไม่น่าจะเกิดขึ้นของการละเมิดข้อมูล เราจะแจ้งผู้ใช้ที่ได้รับผลกระทบตามที่กฎหมายที่เกี่ยวข้องกำหนด",
            "หากคุณพบช่องโหว่ด้านความปลอดภัย โปรดรายงานไปที่ security@polaris.dpath.ai",
          ],
        },
      ],
    },
  },
  vi: {
    terms: {
      title: "Điều Khoản Dịch Vụ",
      description:
        "Những điều khoản này điều chỉnh việc bạn truy cập và sử dụng nền tảng Polaris, bao gồm ứng dụng web, giao diện di động và các dịch vụ được hỗ trợ bởi AI.",
      sections: [
        {
          heading: "Chấp nhận điều khoản",
          content: [
            "Khi truy cập hoặc sử dụng Polaris, bạn đồng ý với Điều khoản Dịch vụ này và Chính sách Quyền riêng tư của chúng tôi. Polaris là sản phẩm của DPATH PTE. LTD., một công ty Singapore. Polaris là nền tảng phối hợp chăm sóc và quản lý hồ sơ sức khỏe nhằm giúp bệnh nhân và người chăm sóc được ủy quyền sắp xếp thông tin và hợp tác với các nhóm lâm sàng và hỗ trợ. Nếu bạn không đồng ý, vui lòng không sử dụng Dịch vụ.",
          ],
        },
        {
          heading: "Điều kiện sử dụng và tuân thủ pháp luật địa phương",
          content: [
            "Bạn phải từ 18 tuổi trở lên (hoặc độ tuổi thành niên tại nơi bạn sinh sống) để tạo tài khoản. Nếu bạn là người chưa thành niên, cha/mẹ hoặc người giám hộ hợp pháp phải tạo và giám sát tài khoản.",
            "Bạn chỉ được sử dụng Polaris tại các khu vực mà việc sử dụng là hợp pháp và phải tuân thủ mọi luật và quy định địa phương áp dụng, bao gồm các quy định về quyền riêng tư thông tin sức khỏe và xuất khẩu/chuyển dữ liệu.",
          ],
        },
        {
          heading: "Sử dụng dịch vụ",
          content: [
            "Bạn đồng ý sử dụng Polaris chỉ cho các mục đích hợp pháp và theo các điều khoản này. Không tải lên hoặc chia sẻ thông tin sức khỏe của người khác nếu không có sự cho phép rõ ràng của họ. Bạn có trách nhiệm bảo vệ quyền riêng tư của Thông tin Sức khỏe Được Bảo vệ (PHI) và tôn trọng quyền của các thành viên trong nhóm chăm sóc của bạn.",
            "Nền tảng sử dụng các công nghệ tiên tiến, bao gồm các mô hình AI Google Gemini do Google cung cấp, để xử lý tài liệu và cung cấp thông tin chuyên sâu. Nội dung do AI tạo ra chỉ nhằm mục đích thông tin, có thể không đầy đủ hoặc không chính xác và phải được bạn và các chuyên gia y tế của bạn xem xét, xác minh.",
            "Bạn không được lạm dụng Dịch vụ, bao gồm cố gắng truy cập dữ liệu không được phép, can thiệp vào nền tảng hoặc đảo ngược kỹ thuật/thu thập tự động phần mềm, trừ khi pháp luật cho phép.",
          ],
        },
        {
          heading: "Tài khoản người dùng & bảo mật",
          content: [
            "Bạn chịu trách nhiệm giữ bí mật thông tin đăng nhập và mọi hoạt động diễn ra trong tài khoản. Chúng tôi áp dụng các biện pháp bảo mật nghiêm ngặt, bao gồm xác thực dựa trên tiêu đề yêu cầu và mã hóa, nhằm bảo vệ tài khoản của bạn.",
            "Hãy thông báo ngay cho bộ phận hỗ trợ Polaris nếu có sử dụng trái phép hoặc nghi ngờ vi phạm bảo mật. Chúng tôi có quyền tạm ngưng tài khoản có hoạt động bất thường hoặc vi phạm chính sách bảo mật.",
          ],
        },
        {
          heading: "Hợp tác với đội hỗ trợ",
          content: [
            "Polaris cho phép bạn mời người thân, bạn bè hoặc chuyên gia vào “Đội Hỗ Trợ” của mình. Bạn kiểm soát các quyền hạn của từng thành viên, bao gồm quyền truy cập tài liệu, chỉ số sinh học hoặc nhắn tin.",
            "Mọi hành động của thành viên Đội Hỗ Trợ trong Không Gian Hỗ Trợ đều được ghi lại trong nhật ký kiểm toán không thể chỉnh sửa nhằm đáp ứng yêu cầu tuân thủ và bảo mật. Bạn chịu trách nhiệm quản lý những người có thể truy cập dữ liệu sức khỏe của mình.",
          ],
        },
        {
          heading: "Thanh toán & phần thưởng",
          content: [
            "Một số tính năng hoặc dịch vụ cao cấp có thể được tính phí thông qua bộ xử lý thanh toán của chúng tôi, Stripe. Phí, thuế và điều khoản thanh toán sẽ được hiển thị khi mua. Tất cả các khoản phí không được hoàn lại trừ khi pháp luật yêu cầu khác.",
            "Polaris có thể triển khai chương trình phần thưởng cung cấp ưu đãi như thẻ quà tặng Amazon để khuyến khích người dùng. Phần thưởng được xử lý qua API của nhà cung cấp bên thứ ba và tuân theo điều khoản của từng đơn vị phát hành.",
          ],
        },
        {
          heading: "Quyền sở hữu dữ liệu & giấy phép",
          content: [
            "Bạn giữ toàn quyền sở hữu đối với các tài liệu y tế và thông tin sức khỏe cá nhân tải lên Polaris. Khi tải nội dung lên, bạn cấp cho chúng tôi giấy phép có giới hạn, không độc quyền để lưu trữ, xử lý, mã hóa và hiển thị thông tin này nhằm cung cấp dịch vụ Polaris cho bạn và đội ngũ chăm sóc được chỉ định.",
          ],
        },
        {
          heading: "Tính sẵn có của dịch vụ và thay đổi",
          content: [
            "Nền tảng của chúng tôi được xây dựng trên kiến trúc edge phân tán (Cloudflare Workers) nhằm đạt tính sẵn có cao. Tuy nhiên, chúng tôi không đảm bảo hoạt động liên tục hoặc không lỗi, và dịch vụ có thể bị gián đoạn tạm thời để bảo trì, cập nhật hoặc do các yếu tố ngoài tầm kiểm soát.",
            "Chúng tôi có thể sửa đổi, tạm ngừng hoặc ngừng một phần Dịch vụ, hoặc cập nhật các điều khoản này theo thời gian. Nếu thay đổi ảnh hưởng đáng kể đến quyền của bạn, chúng tôi sẽ thông báo hợp lý theo yêu cầu của pháp luật.",
          ],
        },
        {
          heading: "Chấm dứt",
          content: [
            "Chúng tôi có thể đình chỉ hoặc chấm dứt quyền truy cập Polaris bất kỳ lúc nào nếu bạn vi phạm điều khoản, sử dụng sai mục đích nền tảng hoặc theo yêu cầu pháp lý. Bạn có thể đóng tài khoản bất cứ lúc nào trong phần cài đặt.",
            "Sau khi chấm dứt, quyền truy cập của bạn sẽ kết thúc. Chúng tôi sẽ lưu giữ và xóa dữ liệu theo Chính sách Quyền riêng tư và pháp luật áp dụng.",
          ],
        },
        {
          heading: "Từ chối bảo đảm và giới hạn trách nhiệm",
          content: [
            "Polaris được cung cấp theo dạng “nguyên trạng” và “có sẵn”. Trong phạm vi tối đa mà pháp luật cho phép, chúng tôi từ chối mọi bảo đảm, dù rõ ràng hay ngụ ý, bao gồm bảo đảm về khả năng thương mại, phù hợp cho mục đích cụ thể và không vi phạm.",
            "Trong phạm vi tối đa mà pháp luật cho phép, Polaris và các công ty liên kết không chịu trách nhiệm đối với bất kỳ thiệt hại gián tiếp, ngẫu nhiên, đặc biệt, hệ quả hoặc trừng phạt nào, cũng như mất dữ liệu, lợi nhuận hoặc doanh thu. Tổng trách nhiệm của chúng tôi đối với bất kỳ khiếu nại nào liên quan đến Dịch vụ sẽ không vượt quá số tiền bạn đã trả cho Polaris trong 12 tháng trước sự kiện dẫn đến khiếu nại, trừ khi pháp luật yêu cầu mức trách nhiệm cao hơn.",
          ],
        },
        {
          heading: "Luật áp dụng và quyền tài phán",
          content: [
            "Điều Khoản Dịch Vụ này và mọi tranh chấp phát sinh từ hoặc liên quan đến chúng sẽ được điều chỉnh và giải thích theo luật pháp của Cộng hòa Singapore, không tính đến các quy định xung đột pháp luật.",
            "Bạn đồng ý rằng tòa án của Cộng hòa Singapore có thẩm quyền xét xử độc quyền để giải quyết mọi tranh chấp hoặc khiếu nại phát sinh từ hoặc liên quan đến các Điều khoản này.",
          ],
        },
        {
          heading: "Liên hệ",
          content: [
            "Nếu có thắc mắc về Điều Khoản Dịch Vụ, vui lòng liên hệ support@polaris.dpath.ai.",
          ],
        },
      ],
    },
    privacy: {
      title: "Chính Sách Bảo Mật",
      description:
        "Chúng tôi coi trọng quyền riêng tư của bạn. Chính sách này mô tả cách Polaris thu thập, bảo vệ, sử dụng và chia sẻ dữ liệu sức khỏe nhạy cảm của bạn.",
      sections: [
        {
          heading: "Thông tin chúng tôi thu thập",
          content: [
            "Chúng tôi chỉ thu thập thông tin cần thiết để cung cấp dịch vụ, bao gồm:",
            "• Thông tin tài khoản: tên, email, thông tin xác thực.",
            "• Dữ liệu sức khỏe: tài liệu y tế, chỉ số sinh học, sự kiện trên dòng thời gian và các triệu chứng do bạn tự báo cáo.",
            "• Dữ liệu sử dụng: tương tác với nền tảng, truy vấn trợ lý AI và hoạt động của đội hỗ trợ (được ghi lại để kiểm toán).",
            "• Dữ liệu thiết bị: thông tin kỹ thuật như loại trình duyệt và định danh thiết bị nhằm phục vụ an ninh và phân tích.",
          ],
        },
        {
          heading: "Cách chúng tôi sử dụng thông tin",
          content: [
            "Chúng tôi sử dụng dữ liệu của bạn để:",
            "• Cung cấp dịch vụ cốt lõi: lưu trữ tài liệu, xây dựng dòng thời gian sức khỏe và hỗ trợ nhắn tin giữa đội chăm sóc.",
            "• Xử lý bằng AI: sử dụng các mô hình AI Google Gemini (do Google cung cấp) để trích xuất dữ liệu có cấu trúc từ tài liệu và cung cấp thông tin lâm sàng. Dữ liệu gửi đến các mô hình này được xử lý an toàn.",
            "• Cải thiện dịch vụ: dữ liệu tổng hợp và ẩn danh giúp tối ưu hóa hiệu năng nền tảng và trải nghiệm người dùng.",
            "• Tuân thủ quy định: đáp ứng yêu cầu pháp lý, bao gồm nhật ký kiểm tra HIPAA.",
          ],
        },
        {
          heading: "Cơ sở pháp lý và sự đồng ý",
          content: [
            "Chúng tôi xử lý thông tin cá nhân của bạn để cung cấp Dịch vụ, tuân thủ nghĩa vụ pháp lý và khi cần thiết dựa trên sự đồng ý của bạn. Dữ liệu sức khỏe chỉ được xử lý với sự đồng ý rõ ràng của bạn hoặc khi pháp luật cho phép.",
            "Bạn có thể rút lại sự đồng ý bất cứ lúc nào trong phần cài đặt tài khoản hoặc bằng cách liên hệ với chúng tôi, nhưng việc đó có thể hạn chế một số tính năng.",
            "Việc xử lý dữ liệu cá nhân của chúng tôi cũng tuân theo Nghị định 13/2023/NĐ-CP của Việt Nam về bảo vệ dữ liệu cá nhân, quy định các nghĩa vụ về thu thập, sử dụng và tiết lộ dữ liệu cá nhân.",
          ],
        },
        {
          heading: "Chia sẻ & tiết lộ dữ liệu",
          content: [
            "Chúng tôi hạn chế nghiêm ngặt việc chia sẻ dữ liệu với:",
            "• Đội chăm sóc của bạn: thông tin chỉ được chia sẻ với các thành viên Đội Hỗ Trợ và bác sĩ mà bạn mời và cấp quyền.",
            "• Nhà cung cấp dịch vụ: chúng tôi hợp tác với các bên thứ ba đáng tin cậy (ví dụ Cloudflare, Google, Stripe) được ràng buộc hợp đồng để bảo vệ PHI.",
            "• Yêu cầu pháp lý: chúng tôi có thể tiết lộ thông tin nếu luật pháp yêu cầu hoặc để bảo vệ an toàn của người dùng.",
            "• Dữ liệu đã được ẩn danh/tổng hợp: chúng tôi có thể chia sẻ hoặc công bố thông tin đã được ẩn danh hoặc tổng hợp mà không thể nhận dạng bạn một cách hợp lý.",
            "Chúng tôi không bán dữ liệu sức khỏe cá nhân của bạn và không chia sẻ cho mục đích tiếp thị.",
          ],
        },
        {
          heading: "Lưu giữ và xóa dữ liệu",
          content: [
            "Chúng tôi lưu giữ dữ liệu cá nhân và dữ liệu sức khỏe của bạn trong thời gian cần thiết để cung cấp Dịch vụ và đáp ứng các yêu cầu pháp lý, quy định. Thời hạn lưu giữ khác nhau tùy theo loại dữ liệu và khu vực của bạn.",
            "Khi bạn xóa tài khoản, chúng tôi sẽ xóa hoặc ẩn danh dữ liệu của bạn trong thời gian hợp lý, trừ khi cần lưu giữ vì lý do pháp lý, an ninh hoặc kiểm toán.",
          ],
        },
        {
          heading: "Chuyển dữ liệu quốc tế",
          content: [
            "Polaris được lưu trữ trên hạ tầng toàn cầu. Nếu bạn sử dụng Dịch vụ ngoài quốc gia nơi máy chủ của chúng tôi đặt, dữ liệu của bạn có thể được chuyển và xử lý tại các quốc gia khác.",
            "Chúng tôi áp dụng các biện pháp bảo vệ phù hợp cho việc chuyển dữ liệu theo yêu cầu của pháp luật (ví dụ, các điều khoản hợp đồng tiêu chuẩn cho người dùng EEA/Vương quốc Anh).",
          ],
        },
        {
          heading: "Bảo mật dữ liệu",
          content: [
            "Polaris áp dụng các biện pháp an ninh hàng đầu trong ngành:",
            "• Mã hóa: dữ liệu được mã hóa khi truyền (TLS) và khi lưu trữ (AES-GCM), bao gồm phản hồi AI được lưu trong bộ nhớ đệm.",
            "• Kiểm soát truy cập: cơ chế dựa trên vai trò đảm bảo chỉ người dùng được cấp quyền mới truy cập dữ liệu cụ thể.",
            "• Hạ tầng: nền tảng vận hành trên hạ tầng edge an toàn, sẵn sàng đáp ứng HIPAA với mức cách ly nghiêm ngặt.",
          ],
        },
        {
          heading: "Quyền riêng tư của trẻ em",
          content: [
            "Polaris không hướng đến trẻ em dưới 13 tuổi (hoặc độ tuổi tối thiểu khác theo luật địa phương) và chúng tôi không cố ý thu thập dữ liệu cá nhân của trẻ nếu không có sự đồng ý của cha/mẹ.",
            "Nếu bạn cho rằng một trẻ em đã cung cấp dữ liệu cho chúng tôi mà không có sự đồng ý phù hợp, hãy liên hệ để chúng tôi xử lý.",
          ],
        },
        {
          heading: "Quyền và lựa chọn của bạn",
          content: [
            "Bạn có quyền:",
            "• Truy cập và xuất dữ liệu sức khỏe của mình.",
            "• Cập nhật hoặc chỉnh sửa thông tin cá nhân.",
            "• Thu hồi quyền truy cập của thành viên Đội Hỗ Trợ bất cứ lúc nào.",
            "• Xóa tài khoản và dữ liệu liên quan, tuân theo thời gian lưu trữ bắt buộc theo luật.",
            "• Yêu cầu hạn chế hoặc phản đối một số hình thức xử lý và yêu cầu chuyển dữ liệu khi luật địa phương cho phép.",
            "• Khi phù hợp, gửi khiếu nại tới cơ quan bảo vệ dữ liệu tại địa phương của bạn.",
            "Tùy thuộc vào khu vực pháp lý của bạn, bạn có thể có các quyền bổ sung theo luật bảo vệ dữ liệu địa phương, chẳng hạn như quyền xóa dữ liệu, chuyển dữ liệu, hạn chế xử lý hoặc phản đối việc ra quyết định tự động.",
          ],
        },
        {
          heading: "Thay đổi đối với chính sách này",
          content: [
            "Chúng tôi có thể cập nhật Chính sách Quyền riêng tư này theo thời gian. Chúng tôi sẽ đăng phiên bản cập nhật trong Polaris và, nếu có, cập nhật ngày có hiệu lực. Nếu thay đổi ảnh hưởng đáng kể đến quyền của bạn, chúng tôi sẽ thông báo theo yêu cầu của pháp luật.",
          ],
        },
        {
          heading: "Liên hệ",
          content: [
            "Để đặt câu hỏi về quyền riêng tư hoặc thực thi quyền dữ liệu, vui lòng liên hệ Officer phụ trách bảo mật tại support@polaris.dpath.ai.",
          ],
        },
      ],
    },
    medical: {
      title: "Tuyên Bố Miễn Trừ Trách Nhiệm Y Tế",
      description:
        "Những giới hạn quan trọng liên quan đến thông tin y tế và các phân tích do AI tạo ra mà Polaris cung cấp.",
      sections: [
        {
          heading: "Không phải là tư vấn y tế",
          content: [
            "Polaris là công cụ quản lý sức khỏe, không phải nhà cung cấp dịch vụ y tế. Nội dung, bao gồm tóm tắt AI, đối chiếu hướng dẫn NCCN, gợi ý thử nghiệm lâm sàng và dữ liệu dòng thời gian, chỉ nhằm mục đích thông tin và giáo dục.",
            "Việc sử dụng Polaris không hình thành mối quan hệ bác sĩ - bệnh nhân. Thông tin được cung cấp không thể thay thế lời khuyên, chẩn đoán hoặc điều trị y tế chuyên nghiệp.",
          ],
        },
        {
          heading: "Hạn chế và độ chính xác của AI",
          content: [
            "Nền tảng sử dụng Trí tuệ Nhân tạo tiên tiến (AI) để xử lý tài liệu y tế. Dù chúng tôi nỗ lực đảm bảo độ chính xác, mô hình AI có thể mắc lỗi (“ảo giác”) hoặc diễn giải sai dữ liệu lâm sàng phức tạp.",
            "Bạn phải xác minh mọi thông tin do AI tạo ra, các chỉ số sinh học và sự kiện dòng thời gian với hồ sơ y tế gốc, đồng thời tham khảo ý kiến bác sĩ trước khi đưa ra quyết định.",
          ],
        },
        {
          heading: "Hướng dẫn lâm sàng & thử nghiệm",
          content: [
            "Thông tin về hướng dẫn NCCN và thử nghiệm lâm sàng được tổng hợp từ nhiều nguồn dữ liệu phức tạp. Các gợi ý mà nền tảng đưa ra chỉ dựa trên dữ liệu sẵn có và có thể chưa phản ánh phác đồ mới nhất hoặc toàn bộ bức tranh lâm sàng của bạn. Hãy luôn thảo luận với bác sĩ chuyên khoa ung bướu.",
          ],
        },
        {
          heading: "Tình huống khẩn cấp",
          content: [
            "Polaris không được thiết kế để sử dụng trong tình huống khẩn cấp và chúng tôi không theo dõi nền tảng cho các vấn đề y tế khẩn cấp. Nếu bạn gặp tình huống cấp cứu y tế, hãy gọi số khẩn cấp tại địa phương (ví dụ 115 ở Việt Nam hoặc 911 ở Hoa Kỳ) hoặc đến khoa cấp cứu gần nhất ngay lập tức.",
          ],
        },
        {
          heading: "Trao đổi với bác sĩ",
          content: [
            "Hãy luôn hỏi ý kiến bác sĩ hoặc chuyên gia y tế đủ thẩm quyền về các câu hỏi liên quan đến tình trạng sức khỏe của bạn. Đừng bỏ qua hoặc trì hoãn việc tìm kiếm lời khuyên y tế chuyên nghiệp vì những gì bạn đọc trên Polaris.",
          ],
        },
      ],
    },
    security: {
      title: "Bảo mật",
      description:
        "Cách Polaris bảo vệ thông tin sức khỏe nhạy cảm của bạn thông qua các phương pháp bảo mật và cơ sở hạ tầng hàng đầu trong ngành.",
      sections: [
        {
          heading: "Mã hóa dữ liệu",
          content: [
            "Tất cả dữ liệu được truyền đến và từ Polaris đều được mã hóa bằng TLS (Transport Layer Security). Hồ sơ sức khỏe và thông tin cá nhân của bạn được mã hóa khi lưu trữ bằng mã hóa AES-GCM, bao gồm cả các phản hồi AI được lưu trong bộ nhớ đệm.",
            "Các khóa mã hóa được quản lý an toàn và được xoay vòng thường xuyên để duy trì mức độ bảo vệ cao nhất cho dữ liệu nhạy cảm của bạn.",
          ],
        },
        {
          heading: "Xác thực và kiểm soát truy cập",
          content: [
            "Polaris sử dụng xác thực dựa trên header rõ ràng để xác minh mọi yêu cầu. Chúng tôi hỗ trợ các phương thức đăng nhập an toàn bao gồm email/mật khẩu và Google OAuth.",
            "Kiểm soát truy cập dựa trên vai trò đảm bảo chỉ những người dùng được ủy quyền mới có thể truy cập dữ liệu cụ thể. Bạn kiểm soát ai có thể xem hoặc quản lý thông tin sức khỏe của mình thông qua cài đặt quyền chi tiết.",
          ],
        },
        {
          heading: "Bảo mật cơ sở hạ tầng",
          content: [
            "Nền tảng của chúng tôi chạy trên mạng edge toàn cầu của Cloudflare, cung cấp bảo mật cấp doanh nghiệp, bảo vệ DDoS và tính khả dụng cao. Dữ liệu được xử lý trong môi trường an toàn, cách ly.",
            "Chúng tôi áp dụng các chính sách bảo mật mạng nghiêm ngặt, kiểm tra bảo mật thường xuyên và giám sát liên tục để phát hiện và ứng phó với các mối đe dọa tiềm ẩn.",
          ],
        },
        {
          heading: "Ghi nhật ký kiểm toán",
          content: [
            "Tất cả quyền truy cập vào dữ liệu bệnh nhân đều được ghi lại trong nhật ký kiểm toán không thể thay đổi. Điều này bao gồm ai đã truy cập dữ liệu gì, khi nào và những hành động nào đã được thực hiện.",
            "Nhật ký kiểm toán giúp đảm bảo trách nhiệm giải trình và cho phép bạn xem xét hoạt động trên tài khoản của mình bất cứ lúc nào.",
          ],
        },
        {
          heading: "Tuân thủ và tiêu chuẩn",
          content: [
            "Polaris được thiết kế với việc tuân thủ quy định y tế trong tâm trí. Chúng tôi triển khai các biện pháp kiểm soát bảo mật phù hợp với yêu cầu HIPAA để bảo vệ Thông tin Sức khỏe được Bảo vệ (PHI).",
            "Các phương pháp bảo mật của chúng tôi tuân theo các tiêu chuẩn ngành và các phương pháp tốt nhất để bảo vệ dữ liệu y tế.",
            "Ngoài ra, Polaris tuân thủ Nghị định 13/2023/NĐ-CP của Việt Nam về bảo vệ dữ liệu cá nhân, quy định việc thu thập, sử dụng, tiết lộ và bảo vệ dữ liệu cá nhân tại Việt Nam.",
          ],
        },
        {
          heading: "Phát triển an toàn",
          content: [
            "Đội ngũ phát triển của chúng tôi tuân theo các phương pháp lập trình an toàn, bao gồm đánh giá mã thường xuyên, kiểm tra bảo mật tự động và quét lỗ hổng.",
            "Chúng tôi sử dụng so sánh an toàn về thời gian cho các hoạt động nhạy cảm và triển khai các biện pháp bảo vệ chống lại các lỗ hổng web phổ biến (OWASP Top 10).",
          ],
        },
        {
          heading: "Ứng phó sự cố",
          content: [
            "Chúng tôi duy trì kế hoạch ứng phó sự cố để nhanh chóng xử lý bất kỳ sự kiện bảo mật nào. Trong trường hợp không mong muốn xảy ra vi phạm dữ liệu, chúng tôi sẽ thông báo cho người dùng bị ảnh hưởng theo yêu cầu của pháp luật hiện hành.",
            "Nếu bạn phát hiện lỗ hổng bảo mật, vui lòng báo cáo tại security@polaris.dpath.ai.",
          ],
        },
      ],
    },
  },
  ar: {
    terms: {
      title: "شروط الخدمة",
      description:
        "تحكم هذه الشروط وصولك إلى منصة بولاريس واستخدامك لها، بما في ذلك تطبيق الويب وواجهات الأجهزة المحمولة والخدمات المدعومة بالذكاء الاصطناعي.",
      sections: [
        {
          heading: "الموافقة على الشروط",
          content: [
            "من خلال الوصول إلى بولاريس أو استخدامها، فإنك توافق على شروط الخدمة هذه وعلى سياسة الخصوصية الخاصة بنا. Polaris هو منتج لشركة DPATH PTE. LTD.، وهي شركة سنغافورية. بولاريس منصة لتنسيق الرعاية وإدارة السجلات الصحية تساعد المرضى ومقدمي الرعاية المصرح لهم على تنظيم المعلومات والتعاون مع الفرق السريرية وفرق الدعم. إذا لم توافق، فلا تستخدم الخدمة.",
          ],
        },
        {
          heading: "الأهلية والامتثال للقوانين المحلية",
          content: [
            "يجب أن يكون عمرك 18 عامًا على الأقل (أو سن الرشد في مكان إقامتك) لإنشاء حساب. إذا كنت قاصرًا، فيجب على أحد الوالدين أو الوصي القانوني إنشاء الحساب والإشراف عليه.",
            "لا يجوز لك استخدام بولاريس إلا في الولايات القضائية التي يكون فيها الاستخدام قانونيًا، وعليك الامتثال لجميع القوانين واللوائح المحلية السارية، بما في ذلك تلك المتعلقة بخصوصية معلومات الصحة وتصدير البيانات.",
          ],
        },
        {
          heading: "استخدام الخدمات",
          content: [
            "توافق على استخدام بولاريس للأغراض القانونية فقط ووفقًا لهذه الشروط. لا تقم بتحميل أو مشاركة معلومات صحية عن شخص آخر ما لم تحصل على إذنه الصريح. أنت مسؤول عن حماية خصوصية المعلومات الصحية المحمية (PHI) واحترام حقوق أعضاء فريق الرعاية.",
            "تستخدم المنصة تقنيات متقدمة، بما في ذلك نماذج الذكاء الاصطناعي Google Gemini المقدمة من Google، لمعالجة المستندات وتقديم رؤى. المحتوى الذي ينشئه الذكاء الاصطناعي مخصص لأغراض معلوماتية فقط، وقد يكون غير كامل أو غير دقيق، ويجب مراجعته والتحقق منه من قبلك وبواسطة مقدمي الرعاية الصحية.",
            "يُحظر إساءة استخدام الخدمة، بما في ذلك محاولة الوصول إلى بيانات غير مصرح لك بها، أو تعطيل المنصة، أو إجراء هندسة عكسية أو جمع آلي للبرمجيات، إلا إذا سمح القانون بذلك.",
          ],
        },
        {
          heading: "حسابات المستخدم والأمان",
          content: [
            "أنت مسؤول عن الحفاظ على سرية بيانات تسجيل الدخول وعن جميع الأنشطة التي تتم عبر حسابك. نطبق تدابير أمان صارمة، بما في ذلك المصادقة الصريحة المعتمدة على الرؤوس والتشفير لحماية حسابك.",
            "يجب عليك إبلاغ دعم بولاريس فوراً عند حدوث استخدام غير مصرّح به أو الاشتباه في خرق أمني. نحتفظ بالحق في إيقاف الحسابات التي تُظهر نشاطاً مريباً أو تنتهك سياسات الأمان.",
          ],
        },
        {
          heading: "التعاون مع فريق الدعم",
          content: [
            'تتيح لك بولاريس دعوة العائلة أو الأصدقاء أو المهنيين إلى "فريق الدعم" الخاص بك. تتحكم في الأذونات الممنوحة لكل عضو مثل الاطلاع على المستندات أو المؤشرات الحيوية أو المراسلة.',
            "يتم تسجيل كل إجراء يقوم به أعضاء فريق الدعم داخل مساحة العمل في سجل تدقيق غير قابل للتغيير بغرض الامتثال والمتابعة الأمنية. تقع عليك مسؤولية تحديد من يمكنه الوصول إلى بياناتك الصحية.",
          ],
        },
        {
          heading: "المدفوعات والمكافآت",
          content: [
            "قد يتم تحصيل رسوم بعض الميزات أو الخدمات المميزة عبر معالج الدفع لدينا، Stripe. سيتم الإفصاح عن الرسوم والضرائب وشروط الفوترة عند الشراء. جميع الرسوم غير قابلة للاسترداد ما لم يقتضِ القانون خلاف ذلك.",
            "قد تقدم بولاريس برامج مكافآت توزع حوافز مثل بطاقات هدايا Amazon مقابل المشاركة. تتم معالجة هذه المكافآت عبر واجهات برمجة تطبيقات مقدّمي الخدمة الخارجيين وتخضع لشروط وأحكام الجهات المصدّرة.",
          ],
        },
        {
          heading: "ملكية البيانات والترخيص",
          content: [
            "تحتفظ بالملكية الكاملة للمستندات الطبية والمعلومات الصحية الشخصية التي ترفعها إلى بولاريس. عند تحميل المحتوى فإنك تمنحنا ترخيصاً محدوداً وغير حصري لاستضافة هذه المعلومات ومعالجتها وتشفيرها وعرضها حصراً لتقديم خدمات بولاريس لك ولأعضاء فريق رعايتك المعتمدين.",
          ],
        },
        {
          heading: "توافر الخدمة والتغييرات",
          content: [
            "تم بناء منصتنا على بنية طرفية موزعة (Cloudflare Workers) لتحقيق توافر عالٍ. ومع ذلك، لا نضمن تشغيلًا دون انقطاع أو خالٍ من الأخطاء، وقد يتعطل الوصول مؤقتًا بسبب الصيانة أو التحديثات أو عوامل خارج سيطرتنا.",
            "قد نقوم بتعديل أو تعليق أو إيقاف أجزاء من الخدمة، أو تحديث هذه الشروط، من وقت لآخر. إذا أثرت التغييرات بشكل جوهري على حقوقك، فسنقدم إشعارًا معقولًا وفقًا لما يقتضيه القانون.",
          ],
        },
        {
          heading: "إنهاء الخدمة",
          content: [
            "يجوز لنا تعليق أو إنهاء وصولك إلى بولاريس في أي وقت عند انتهاك الشروط، أو إساءة استخدام المنصة، أو استجابة لمتطلبات قانونية. يمكنك إغلاق حسابك في أي وقت من الإعدادات.",
            "عند الإنهاء، سيتوقف وصولك إلى الخدمة. سنحتفظ بالبيانات ونحذفها وفقًا لسياسة الخصوصية والقانون الساري.",
          ],
        },
        {
          heading: "إخلاء الضمانات وتحديد المسؤولية",
          content: [
            "يتم توفير بولاريس «كما هي» و«كما تتوفر». إلى أقصى حد يسمح به القانون الساري، نخلي مسؤوليتنا عن جميع الضمانات الصريحة أو الضمنية، بما في ذلك ضمانات القابلية للتسويق والملاءمة لغرض معين وعدم الانتهاك.",
            "إلى أقصى حد يسمح به القانون الساري، لا تتحمل بولاريس أو الشركات التابعة لها مسؤولية أي أضرار غير مباشرة أو عرضية أو خاصة أو تبعية أو عقابية، أو عن فقدان البيانات أو الأرباح أو الإيرادات. لن تتجاوز مسؤوليتنا الإجمالية عن أي مطالبة تتعلق بالخدمة المبالغ التي دفعتها لبولاريس خلال الاثني عشر (12) شهرًا السابقة للحدث الذي أدى إلى المطالبة، ما لم يتطلب القانون مسؤولية أعلى.",
          ],
        },
        {
          heading: "القانون الحاكم والاختصاص القضائي",
          content: [
            "تخضع شروط الخدمة هذه وأي نزاع ينشأ عنها أو يتعلق بها لقوانين جمهورية سنغافورة وتُفسَّر وفقاً لها، دون مراعاة أحكام تنازع القوانين.",
            "توافق على أن محاكم جمهورية سنغافورة تتمتع بالاختصاص القضائي الحصري لتسوية أي نزاع أو مطالبة تنشأ عن هذه الشروط أو تتعلق بها.",
          ],
        },
        {
          heading: "تواصل معنا",
          content: [
            "لأية استفسارات حول شروط الخدمة، يرجى التواصل عبر support@polaris.dpath.ai.",
          ],
        },
      ],
    },
    privacy: {
      title: "سياسة الخصوصية",
      description:
        "نولي خصوصيتك أقصى درجات الأهمية. توضح هذه السياسة كيفية جمع بولاريس لبياناتك الصحية الحساسة وحمايتها واستخدامها ومشاركتها.",
      sections: [
        {
          heading: "المعلومات التي نجمعها",
          content: [
            "نجمع فقط المعلومات اللازمة لتقديم خدماتنا، وتتضمن:",
            "• معلومات الحساب: الاسم والبريد الإلكتروني وبيانات الاعتماد.",
            "• البيانات الصحية: المستندات الطبية وقراءات المؤشرات الحيوية والأحداث الزمنية والأعراض التي تدونها بنفسك.",
            "• بيانات الاستخدام: تفاعلك مع المنصة واستفسارات المساعد الذكي ونشاط فريق الدعم (يُسجل لأغراض التدقيق).",
            "• بيانات الجهاز: معلومات تقنية مثل نوع المتصفح ومعرّفات الأجهزة لأغراض الأمان والتحليلات.",
          ],
        },
        {
          heading: "كيفية استخدامنا لبياناتك",
          content: [
            "نستخدم بياناتك من أجل:",
            "• تقديم الخدمات الأساسية: تخزين المستندات وإنشاء المخططات الزمنية للصحة وتسهيل مراسلات فريق الرعاية.",
            "• المعالجة بالذكاء الاصطناعي: نستخدم نماذج الذكاء الاصطناعي Google Gemini (المقدمة من Google) لاستخراج بيانات منظمة من مستنداتك وتوفير رؤى سريرية، وتُعالج البيانات المرسلة إلى هذه النماذج بأمان.",
            "• تحسين الخدمات: تساعد البيانات المجمعة والمجهولة الهوية في تحسين أداء المنصة وتجربة المستخدم.",
            "• الالتزام بالمتطلبات التنظيمية: بما في ذلك سجلات التدقيق المطلوبة من HIPAA.",
          ],
        },
        {
          heading: "الأساس القانوني والموافقة",
          content: [
            "نعالج معلوماتك الشخصية لتقديم الخدمة والامتثال للالتزامات القانونية، وبموافقتك عندما يكون ذلك مطلوبًا. تتم معالجة بيانات الصحة فقط بموافقتك الصريحة أو كما يسمح به القانون الساري.",
            "يمكنك سحب موافقتك في أي وقت عبر إعدادات الحساب أو من خلال التواصل معنا، لكن ذلك قد يحد من قدرتك على استخدام بعض الميزات.",
            "تخضع معالجتنا للبيانات الشخصية أيضاً للمرسوم بقانون اتحادي رقم 45 لسنة 2021 بشأن حماية البيانات الشخصية في دولة الإمارات العربية المتحدة، الذي ينظم جمع البيانات الشخصية واستخدامها والإفصاح عنها.",
          ],
        },
        {
          heading: "مشاركة البيانات والإفصاح عنها",
          content: [
            "نقصر مشاركة البيانات على:",
            "• فريق رعايتك: لا تُشارك المعلومات إلا مع أعضاء فريق الدعم والأطباء الذين تدعوهم وتمنحهم الإذن.",
            "• مزودي الخدمات: نعتمد على جهات موثوقة مثل Cloudflare وGoogle وStripe المُلزمين تعاقدياً بحماية معلوماتك الصحية.",
            "• المتطلبات القانونية: قد نُفصح عن المعلومات إذا أوجب القانون ذلك أو لحماية سلامة المستخدمين.",
            "• البيانات المجهولة/المجمعة: قد نشارك أو ننشر معلومات مجهولة أو مجمعة لا يمكنها التعرف عليك بشكل معقول.",
            "نحن لا نبيع بياناتك الصحية الشخصية ولا نشاركها لأغراض تسويقية.",
          ],
        },
        {
          heading: "الاحتفاظ بالبيانات وحذفها",
          content: [
            "نحتفظ ببياناتك الشخصية وبياناتك الصحية طالما كان ذلك ضروريًا لتقديم الخدمة والوفاء بالمتطلبات القانونية والتنظيمية. تختلف فترات الاحتفاظ حسب نوع البيانات وولايتك القضائية.",
            "عند حذف حسابك، سنحذف بياناتك أو نجعلها مجهولة خلال فترة زمنية معقولة، باستثناء ما يجب الاحتفاظ به لأسباب قانونية أو أمنية أو تدقيق.",
          ],
        },
        {
          heading: "التحويلات الدولية",
          content: [
            "تستضيف بولاريس بياناتها على بنية تحتية عالمية. إذا استخدمت الخدمة من خارج البلد الذي توجد فيه خوادمنا، فقد يتم نقل بياناتك ومعالجتها في بلدان أخرى.",
            "نستخدم ضمانات مناسبة لهذه التحويلات كما يقتضي القانون الساري (مثل البنود التعاقدية القياسية لمستخدمي المنطقة الاقتصادية الأوروبية/المملكة المتحدة).",
          ],
        },
        {
          heading: "أمان البيانات",
          content: [
            "تعتمد بولاريس إجراءات أمان رائدة في القطاع:",
            "• التشفير: تُشفّر البيانات أثناء النقل (TLS) وعند التخزين (AES-GCM)، وتشمل الردود التي يُنشئها الذكاء الاصطناعي والمحفوظة مؤقتاً.",
            "• التحكم في الوصول: تضمن ضوابط الوصول المعتمدة على الأدوار أن المستخدمين المصرح لهم فقط يمكنهم الاطلاع على البيانات الحساسة.",
            "• البنية التحتية: نُشغل المنصة على بنية طرفية آمنة ومتوافقة مع HIPAA مع عزلة صارمة.",
          ],
        },
        {
          heading: "خصوصية الأطفال",
          content: [
            "لا تستهدف بولاريس الأطفال دون سن 13 عامًا (أو أي حد عمري آخر يحدده القانون المحلي)، ولا نجمع بياناتهم الشخصية عن علم دون موافقة الوالدين.",
            "إذا اعتقدت أن طفلًا قدم لنا بيانات دون الموافقة المناسبة، فتواصل معنا لنتمكن من اتخاذ الإجراء الملائم.",
          ],
        },
        {
          heading: "حقوقك وخياراتك",
          content: [
            "يحق لك:",
            "• الوصول إلى بياناتك الصحية وتصديرها.",
            "• تحديث معلوماتك الشخصية أو تصحيحها.",
            "• إلغاء صلاحيات أعضاء فريق الدعم في أي وقت.",
            "• حذف حسابك والبيانات المرتبطة به، مع الالتزام بفترات الاحتفاظ القانونية.",
            "• طلب تقييد أو الاعتراض على بعض عمليات المعالجة وطلب قابلية نقل البيانات عندما يتيح القانون المحلي ذلك.",
            "• تقديم شكوى إلى سلطة حماية البيانات المحلية لديك، حيثما ينطبق ذلك.",
            "بحسب نطاق اختصاصك القضائي، قد تكون لديك حقوق إضافية بموجب قوانين حماية البيانات المحلية، مثل الحق في المحو ونقل البيانات وتقييد المعالجة أو الاعتراض على اتخاذ القرارات الآلية.",
          ],
        },
        {
          heading: "تغييرات هذه السياسة",
          content: [
            "قد نقوم بتحديث سياسة الخصوصية هذه من وقت لآخر. سننشر النسخة المحدثة في بولاريس ونحدّث تاريخ السريان عند الاقتضاء. إذا أثرت التغييرات بشكل جوهري على حقوقك، فسنقدم إشعارًا كما يقتضي القانون.",
          ],
        },
        {
          heading: "تواصل معنا",
          content: [
            "للاستفسارات المتعلقة بالخصوصية أو لممارسة حقوقك، راسل مسؤول الخصوصية لدينا عبر support@polaris.dpath.ai.",
          ],
        },
      ],
    },
    medical: {
      title: "إخلاء المسؤولية الطبية",
      description:
        "قيود مهمة تتعلق بالمعلومات الطبية والرؤى المولدة بواسطة الذكاء الاصطناعي التي توفرها بولاريس.",
      sections: [
        {
          heading: "ليست نصيحة طبية",
          content: [
            "بولاريس أداة لإدارة الصحة وليست مقدّم رعاية طبية. المحتوى، بما في ذلك الملخصات التي ينشئها الذكاء الاصطناعي، ومطابقة إرشادات NCCN، والتوصيات الخاصة بالتجارب السريرية، وبيانات الخط الزمني، مخصص للأغراض المعلوماتية والتعليمية فقط.",
            "استخدام بولاريس لا ينشئ علاقة طبيب بمريض. المعلومات المقدمة لا تُعد بديلاً عن الاستشارة أو التشخيص أو العلاج الطبي المتخصص.",
          ],
        },
        {
          heading: "حدود ودقة الذكاء الاصطناعي",
          content: [
            "تستخدم منصتنا ذكاءً اصطناعياً متقدماً (AI) لمعالجة المستندات الطبية، ومع ذلك قد تُخطئ النماذج أو تسئ تفسير بيانات سريرية معقدة.",
            "يجب عليك التحقق من كل الرؤى التي ينتجها الذكاء الاصطناعي والمؤشرات الحيوية المستخرجة وأحداث الخط الزمني بالرجوع إلى سجلاتك الأصلية، واستشارة مقدم الرعاية الصحية قبل اتخاذ أي قرارات.",
          ],
        },
        {
          heading: "الإرشادات السريرية والتجارب",
          content: [
            "يُستمدّ المحتوى المتعلق بإرشادات NCCN والتجارب السريرية من مصادر بيانات معقدة. ما تقدمه المنصة من تطابقات مجرد اقتراحات بناءً على البيانات المتاحة وقد لا تعكس البروتوكولات الأحدث أو حالتك السريرية بالكامل. ناقش هذه الخيارات دائماً مع طبيب أورام مختص.",
          ],
        },
        {
          heading: "حالات الطوارئ",
          content: [
            "لم تُصمم بولاريس للاستخدام في حالات الطوارئ ولا نراقب المنصة للمشكلات الطبية العاجلة. إذا كنت تواجه حالة طبية طارئة، فاتصل برقم الطوارئ المحلي لديك (مثل 998 أو 999 في منطقتك أو 911 في الولايات المتحدة) أو توجّه فورًا إلى أقرب قسم طوارئ.",
          ],
        },
        {
          heading: "Shauriana na Daktari Wako",
          content: [
            "Kila mara tafuta ushauri wa daktari wako au mtoa huduma mwingine wa afya aliyeidhinishwa kwa maswali yoyote uliyo nayo kuhusu hali ya matibabu. Usidharau kamwe ushauri wa kitaalamu wa matibabu au kuchelewa kuutafuta kwa sababu ya kitu ulichosoma kwenye Polaris.",
          ],
        },
      ],
    },
    security: {
      title: "الأمان",
      description:
        "كيف تحمي بولاريس معلوماتك الصحية الحساسة من خلال ممارسات أمنية رائدة في الصناعة وبنية تحتية متطورة.",
      sections: [
        {
          heading: "تشفير البيانات",
          content: [
            "جميع البيانات المنقولة من وإلى بولاريس مشفرة باستخدام TLS (أمان طبقة النقل). يتم تشفير سجلاتك الصحية ومعلوماتك الشخصية أثناء التخزين باستخدام تشفير AES-GCM، بما في ذلك استجابات الذكاء الاصطناعي المخزنة مؤقتاً.",
            "تُدار مفاتيح التشفير بشكل آمن ويتم تدويرها بانتظام للحفاظ على أعلى مستوى من الحماية لبياناتك الحساسة.",
          ],
        },
        {
          heading: "المصادقة والتحكم في الوصول",
          content: [
            "تستخدم بولاريس مصادقة صريحة قائمة على الرؤوس للتحقق من كل طلب. ندعم طرق تسجيل دخول آمنة بما في ذلك البريد الإلكتروني/كلمة المرور وGoogle OAuth.",
            "تضمن عناصر التحكم في الوصول القائمة على الأدوار أن المستخدمين المصرح لهم فقط يمكنهم الوصول إلى بيانات محددة. أنت تتحكم في من يمكنه عرض أو إدارة معلوماتك الصحية من خلال إعدادات الأذونات التفصيلية.",
          ],
        },
        {
          heading: "أمان البنية التحتية",
          content: [
            "تعمل منصتنا على شبكة Cloudflare العالمية الطرفية، مما يوفر أماناً على مستوى المؤسسات وحماية من هجمات DDoS وتوافراً عالياً. تتم معالجة البيانات في بيئات آمنة ومعزولة.",
            "نطبق سياسات أمان شبكة صارمة وعمليات تدقيق أمني منتظمة ومراقبة مستمرة لاكتشاف التهديدات المحتملة والاستجابة لها.",
          ],
        },
        {
          heading: "تسجيل التدقيق",
          content: [
            "يتم تسجيل جميع عمليات الوصول إلى بيانات المرضى في سجل تدقيق غير قابل للتغيير. يشمل ذلك من وصل إلى أي بيانات ومتى وما هي الإجراءات التي تم اتخاذها.",
            "تساعد سجلات التدقيق في ضمان المساءلة وتمكنك من مراجعة النشاط على حسابك في أي وقت.",
          ],
        },
        {
          heading: "الامتثال والمعايير",
          content: [
            "صُممت بولاريس مع مراعاة الامتثال للرعاية الصحية. نطبق ضوابط أمنية متوافقة مع متطلبات HIPAA لحماية المعلومات الصحية المحمية (PHI).",
            "تتبع ممارساتنا الأمنية معايير الصناعة وأفضل الممارسات لحماية البيانات الصحية.",
            "بالإضافة إلى ذلك، تلتزم بولاريس بالمرسوم بقانون اتحادي رقم 45 لسنة 2021 بشأن حماية البيانات الشخصية في دولة الإمارات العربية المتحدة، الذي يحكم جمع البيانات الشخصية واستخدامها والإفصاح عنها وحمايتها.",
          ],
        },
        {
          heading: "التطوير الآمن",
          content: [
            "يتبع فريق التطوير لدينا ممارسات البرمجة الآمنة، بما في ذلك مراجعات الكود المنتظمة واختبارات الأمان الآلية وفحص الثغرات الأمنية.",
            "نستخدم المقارنة الآمنة زمنياً للعمليات الحساسة وننفذ حماية ضد ثغرات الويب الشائعة (OWASP Top 10).",
          ],
        },
        {
          heading: "الاستجابة للحوادث",
          content: [
            "نحتفظ بخطة استجابة للحوادث لمعالجة أي أحداث أمنية بسرعة. في حالة حدوث خرق للبيانات وهو أمر غير مرجح، سنقوم بإخطار المستخدمين المتأثرين وفقاً لما يقتضيه القانون المعمول به.",
            "إذا اكتشفت ثغرة أمنية، يرجى الإبلاغ عنها إلى security@polaris.dpath.ai.",
          ],
        },
      ],
    },
  },
  sw: {
    terms: {
      title: "Masharti ya Huduma",
      description:
        "Masharti haya yanaongoza ufikiaji wako na utumiaji wa jukwaa la Polaris, ikijumuisha programu yetu ya wavuti, violesura vya rununu, na huduma zinazoendeshwa na AI.",
      sections: [
        {
          heading: "Kukubaliana na Masharti",
          content: [
            "Kwa kufikia au kutumia Polaris, unakubali kufuata Masharti haya ya Huduma na Sera yetu ya Faragha. Polaris ni bidhaa ya DPATH PTE. LTD., kampuni ya Singapore. Polaris ni jukwaa la uratibu wa huduma za afya na usimamizi wa kumbukumbu za afya inayokusudiwa kusaidia wagonjwa na walezi wao walioidhinishwa kupanga habari na kushirikiana na timu za kliniki na usaidizi. Ikiwa hukubaliani na masharti haya, umepigwa marufuku kabisa kutumia Huduma.",
          ],
        },
        {
          heading: "Uhalali na Uzingatiaji wa Sheria za Kijimbo",
          content: [
            "Kwa kuunda akaunti, unawakilisha na kuhakikisha kuwa una angalau umri wa miaka 18 (au umri wa watu wazima katika eneo lako la kisheria). Ikiwa wewe ni mdogo, mzazi au mlezi wa kisheria lazima aunde na kusimamia akaunti hiyo.",
            "Unaweza kutumia Polaris tu katika maeneo ya kisheria ambapo ni halali kufanya hivyo na kwa kuzingatia sheria na kanuni zote za kijimbo zinazotumika, ikijumuisha zile zinazohusu faragha ya habari za afya na usafirishaji wa data.",
          ],
        },
        {
          heading: "Matumizi ya Huduma",
          content: [
            "Unakubali kutumia Polaris kwa madhumuni halali tu na kwa mujibu wa masharti haya. Usipakie au kushiriki habari za afya kuhusu mtu mwingine isipokuwa uwe na idhini yake ya wazi. Unawajibika kulinda faragha ya Habari za Afya Zinazolindwa (PHI) na kuheshimu haki za washiriki wa timu yako ya utunzaji.",
            "Jukwaa linatumia teknolojia za kisasa, ikijumuisha mifano ya Google Gemini AI inayotolewa na Google, kusindika hati na kutoa maarifa. Maudhui yanayotokana na AI yanatolewa kwa madhumuni ya habari tu, yanaweza kuwa hayajakamilika au yasiyo sahihi, na lazima yakaguliwe na kuthibitishwa na wewe na wataalamu wako wa afya.",
            "Haupaswi kutumia Huduma vibaya, ikijumuisha kwa kujaribu kupata data ambayo haujaidhinishwa kuiona, kuingilia jukwaa, au kubadilisha uhandisi au kufuta programu, isipokuwa kama inaruhusiwa na sheria.",
          ],
        },
        {
          heading: "Akaunti za Watumiaji na Usalama",
          content: [
            "Unawajibika kudumisha usiri wa vitambulisho vya akaunti yako na kwa shughuli zote zinazotokea chini ya akaunti yako. Tunatumia hatua kali za usalama, ikijumuisha uthibitishaji wa wazi wa kichwa na usimbaji fiche, ili kulinda akaunti yako.",
            "Lazima ujulishe Usaidizi wa Polaris mara moja juu ya matumizi yoyote yasiyoidhinishwa au ukiukaji wa usalama unaoshukiwa. Tuna haki ya kusitisha akaunti zinazoonyesha shughuli za kutiliwa shaka au kukiuka sera zetu za usalama.",
          ],
        },
        {
          heading: "Ushirikiano wa Timu ya Usaidizi",
          content: [
            "Polaris hukuruhusu kualika familia, marafiki, au wataalamu kwenye 'Timu yako ya Usaidizi'. Unadhibiti ruhusa maalum zilizotolewa kwa kila mwanachama, kama vile ufikiaji wa hati, alama za kibaolojia, au ujumbe.",
            "Vitendo vyote vilivyochukuliwa na washiriki wa Timu ya Usaidizi ndani ya Eneo la Kazi la Usaidizi vinarekodiwa katika logi ya ukaguzi isiyobadilika kwa uzingatiaji na ufuatiliaji wa usalama. Unawajibika kusimamia nani ana ufikiaji wa data yako ya afya.",
          ],
        },
        {
          heading: "Malipo na Tuzo",
          content: [
            "Vipengele au huduma fulani za malipo zinaweza kutozwa kupitia kichakataji chetu cha malipo, Stripe. Ada, kodi, na masharti ya malipo yatafichuliwa wakati wa ununuzi. Ada zote hazirudishwi isipokuwa kama inavyotakiwa na sheria.",
            "Polaris inaweza kutoa programu za tuzo ambazo husambaza vivutio, kama vile kadi za zawadi za Amazon, kwa ushiriki. Tuzo hizi zinasindikwa kupitia API za watoa huduma wa nje na zinategemea masharti ya watoa huduma husika.",
          ],
        },
        {
          heading: "Umiliki wa Data na Leseni",
          content: [
            "Unahifadhi umiliki kamili wa hati za matibabu na habari za kibinafsi za afya unazopakia Polaris. Kwa kupakia maudhui, unatupa leseni ndogo, isiyo ya kipekee, ya ulimwenguni kote ya kuhifadhi, kusindika, kusimba, na kuonyesha habari hii kwa madhumuni ya kukupa huduma za Polaris kwako na timu yako ya utunzaji iliyoteuliwa.",
          ],
        },
        {
          heading: "Upatikanaji wa Huduma na Mabadiliko",
          content: [
            "Jukwaa letu limejengwa kwenye muundo wa makali uliosambazwa (Cloudflare Workers) iliyoundwa kwa upatikanaji wa juu. Walakini, hatuhakikishii operesheni isiyoingiliwa au isiyo na makosa, na huduma inaweza kusitishwa kwa muda kwa matengenezo, sasisho, au kwa sababu ya mambo yaliyo nje ya uwezo wetu.",
            "Tunaweza kurekebisha, kusitisha, au kukatisha sehemu za Huduma, au kusasisha Masharti haya, mara kwa mara. Ikiwa mabadiliko yanaathiri haki zako, tutatoa notisi inayofaa kama inavyotakiwa na sheria.",
          ],
        },
        {
          heading: "Kusitisha",
          content: [
            "Tunaweza kusitisha au kukatisha ufikiaji wako wa Polaris wakati wowote kwa ukiukaji wa masharti haya, matumizi mabaya ya jukwaa, au mahitaji ya kisheria. Unaweza kukatisha akaunti yako wakati wowote kupitia mipangilio ya akaunti yako.",
            "Baada ya kusitisha, ufikiaji wako utakoma. Tutahifadhi na kufuta data kwa mujibu na Sera yetu ya Faragha na sheria zinazotumika.",
          ],
        },
        {
          heading: "Kanusho na Ukomo wa Dhima",
          content: [
            'POLARIS IMETOLEWA "KAMA ILIVYO" NA "KAMA INAVYOPATIKANA". KWA KIWANGO CHA JUU KINACHORUHUSIWA NA SHERIA INAYOTUMIKA, TUNAKANUSHA DHAMANA ZOTE, ZA WAZI AU ZA MAANA, IKIWEMO DHAMANA ZA UUZAJI, KUFAA KWA MADHUMUNI FULANI, NA KUTOKIUKA.',
            "KWA KIWANGO CHA JUU KINACHORUHUSIWA NA SHERIA INAYOTUMIKA, POLARIS NA WASHIRIKA WAKE HAWATAWAJIBIKA KWA UHARIBIFU WOWOTE WA KIROHO, WA KIBIGIRIZA, MAALUM, WA MATOKEO, AU WA ADHABU, AU KWA KUPOTEZA DATA, FAIDA, AU MAPATO. DHIMA YETU YOTE KWA DAI LOLOTE LINALOHUSU HUDUMA HAITAZIDI KIWANGO ULICHOLIPIA POLARIS KATIKA MIEZI 12 KABLA YA TUKIO LILILOPELEKEA DAI HILO, ISIPOKUWA DHIMA YA JUU INAHITAJIKA NA SHERIA.",
          ],
        },
        {
          heading: "Sheria Inayotumika na Mamlaka ya Kisheria",
          content: [
            "Masharti haya ya Huduma na mzozo wowote unaotokana nayo au unaohusiana nayo utatawaliwana kutafsiriwa kwa mujibu wa sheria za Jamhuri ya Singapore, bila kuzingatia masharti yake ya migogoro ya sheria.",
            "Unakubali kwamba mahakama za Jamhuri ya Singapore zina mamlaka ya kipekee ya kutatua mzozo wowote au dai lolote linalotokana na au kuhusiana na Masharti haya.",
          ],
        },
        {
          heading: "Wasiliana Nasi",
          content: [
            "Ikiwa una maswali kuhusu Masharti haya ya Huduma, tafadhali wasiliana nasi kupitia support@polaris.dpath.ai.",
          ],
        },
      ],
    },
    privacy: {
      title: "Sera ya Faragha",
      description:
        "Faragha yako ni muhimu sana. Sera hii inaelezea jinsi Polaris inakusanya, kulinda, kutumia, na kushiriki data yako nyeti ya afya.",
      sections: [
        {
          heading: "Habari Tunazokusanya",
          content: [
            "Tunakusanya habari muhimu ili kutoa huduma zetu, ikijumuisha:",
            "• Habari za Akaunti: Jina, barua pepe, na vitambulisho vya uthibitishaji.",
            "• Data ya Afya: Hati za matibabu, vipimo vya alama za kibaolojia, matukio ya ratiba, na dalili zilizoripotiwa na wewe.",
            "• Data ya Matumizi: Maingiliano na jukwaa, maswali ya msaidizi wa AI, na shughuli za timu ya usaidizi (zilizorekodiwa kwa madhumuni ya ukaguzi).",
            "• Data ya Kifaa: Habari za kiufundi kama vile aina ya kivinjari na vitambulisho vya kifaa kwa usalama na uchanganuzi.",
          ],
        },
        {
          heading: "Jinsi Tunavyotumia Habari Zako",
          content: [
            "Tunatumia data yako kwa:",
            "• Kutoa Huduma za Msingi: Kuhifadhi hati, kutoa ratiba za afya, na kuwezesha ujumbe wa timu ya utunzaji.",
            "• Usindikaji wa AI: Tunatumia mifano ya Google Gemini AI (zinazotolewa na Google) kutoa data iliyopangwa kutoka kwa hati zako na kutoa maarifa ya kliniki. Data inayotumwa kwa mifano hii inasindikwa kwa usalama.",
            "• Kuboresha Huduma: Data iliyokusanywa na isiyojulikana inatusaidia kuboresha utendaji wa jukwaa na uzoefu wa mtumiaji.",
            "• Uzingatiaji: Kutimiza mahitaji ya kisheria, ikijumuisha ukaguzi wa HIPAA.",
          ],
        },
        {
          heading: "Msingi wa Kisheria na Idhini",
          content: [
            "Tunashughulikia habari zako za kibinafsi ili kutoa Huduma, kufuata majukumu ya kisheria, na kwa idhini yako pale inapohitajika. Data ya afya inashughulikiwa tu kwa idhini yako ya wazi au kama inaruhusiwa vinginevyo na sheria inayotumika.",
            "Unaweza kuondoa idhini wakati wowote kupitia mipangilio ya akaunti yako au kwa kuwasiliana nasi, lakini hii inaweza kuzuia uwezo wako wa kutumia vipengele fulani.",
            "Usindikaji wetu wa data binafsi pia unategemea Sheria ya Ulinzi wa Data ya Kenya ya 2019, ambayo inaweka wajibu wa ukusanyaji, matumizi na ufichuaji wa data binafsi.",
          ],
        },
        {
          heading: "Ushiriki wa Data na Ufichuaji",
          content: [
            "Tunazuia kabisa ushiriki wa data kwa:",
            "• Timu yako ya Utunzaji: Habari inashirikiwa tu na washiriki maalum wa Timu ya Usaidizi na wauguzi ambao unawaalika na kuwaidhinisha waziwazi.",
            "• Watoa Huduma: Tunatumia wasindikaji wa watu wa tatu wanaoaminika (kama vile Cloudflare, Google, Stripe) ambao hufanya kazi kama Washirika wa Biashara na wamefungwa kwa mkataba kulinda PHI yako.",
            "• Mahitaji ya Kisheria: Tunaweza kufichua habari ikiwa inahitajika na sheria au kulinda usalama wa watumiaji wetu.",
            "• Data Isiyojulikana/Iliyokusanywa: Tunaweza kushiriki au kuchapisha habari isiyojulikana au iliyokusanywa ambayo haiwezi kukutambua kwa njia inayofaa.",
            "Hatuzi habari zako za kibinafsi za afya au kuzishiriki kwa madhumuni ya uuzaji.",
          ],
        },
        {
          heading: "Uhifadhi wa Data na Ufutaji",
          content: [
            "Tunahifadhi data yako ya kibinafsi na ya afya kwa muda mrefu kama inavyohitajika kutoa Huduma na kutimiza mahitaji ya kisheria na kikanuni. Vipindi vya uhifadhi hutofautiana kulingana na aina ya data na eneo lako la kisheria.",
            "Unapofuta akaunti yako, tutafuta au kuondoa utambulisho wa data yako ndani ya muda unaofaa, isipokuwa pale tunapopaswa kuihifadhi kwa madhumuni ya kisheria, usalama, au ukaguzi.",
          ],
        },
        {
          heading: "Uhamisho wa Kimataifa",
          content: [
            "Polaris inahifadhiwa kwenye miundombinu ya kimataifa. Ikiwa unatumia Huduma kutoka nje ya nchi ambapo seva zetu zipo, data yako inaweza kuhamishwa na kusindikwa katika nchi zingine.",
            "Tunatumia kinga zinazofaa kwa uhamisho huo kama inavyotakiwa na sheria inayotumika (kwa mfano, vifungu vya mkataba wa kawaida kwa watumiaji wa EEA/UK).",
          ],
        },
        {
          heading: "Usalama wa Data",
          content: [
            "Polaris inatumia hatua za usalama zinazoongoza katika tasnia:",
            "• Usimbaji fiche: Data imesimbwa wakati wa usafirishaji (TLS) na inapopumzika (AES-GCM), ikijumuisha majibu ya AI yaliyohifadhiwa.",
            "• Udhibiti wa Ufikiaji: Udhibiti wa ufikiaji unaozingatia majukumu unahakikisha watumiaji walioidhinishwa tu wanaweza kupata data maalum.",
            "• Miundombinu: Jukwaa letu linaendesha miundombinu ya makali salama, iliyo tayari kwa HIPAA na utengano mkali.",
          ],
        },
        {
          heading: "Faragha ya Watoto",
          content: [
            "Polaris haielekezwi kwa watoto walio chini ya umri wa miaka 13 (au kizingiti kingine cha umri chini ya sheria ya kijimbo) na hatukusanyi data zao za kibinafsi kwa makusudi bila idhini ya wazazi.",
            "Ikiwa unaamini mtoto ametupa data bila idhini inayofaa, wasiliana nasi ili tuweze kuchukua hatua inayofaa.",
          ],
        },
        {
          heading: "Haki na Chaguzi Zako",
          content: [
            "Una haki ya:",
            "• Kufikia na kusafirisha data yako ya afya.",
            "• Kusasisha au kusahihisha habari zako za kibinafsi.",
            "• Kuondoa ufikiaji kwa washiriki wa Timu ya Usaidizi wakati wowote.",
            "• Kufuta akaunti yako na data inayohusiana, kulingana na uhifadhi unaohitajika na sheria.",
            "• Kuomba kizuizi au pingamizi kwa usindikaji fulani, na uwezo wa kuhamisha data, pale inapotolewa na sheria ya kijimbo.",
            "• Kuwasilisha malalamiko kwa mamlaka yako ya kijimbo ya kulinda data, pale inapohusika.",
            "Kulingana na eneo lako la kisheria, unaweza kuwa na haki za ziada chini ya sheria za kijimbo za ulinzi wa data, kama vile haki ya kufutwa, uhamishaji wa data, kizuizi cha usindikaji, au kupinga maamuzi ya kiotomatiki.",
          ],
        },
        {
          heading: "Mabadiliko ya Sera Hii",
          content: [
            "Tunaweza kusasisha Sera hii ya Faragha mara kwa mara. Tutachapisha toleo lililosasishwa katika Polaris na kusasisha tarehe yoyote ya kuanza kutumika ikiwa imejumuishwa. Ikiwa mabadiliko yanaathiri haki zako, tutatoa notisi kama inavyotakiwa na sheria.",
          ],
        },
        {
          heading: "Wasiliana Nasi",
          content: [
            "Kwa maswali yanayohusiana na faragha au kutumia haki zako za data, tafadhali wasiliana na Ofisa wetu wa Faragha kwa support@polaris.dpath.ai.",
          ],
        },
      ],
    },
    medical: {
      title: "Kanusho la Matibabu",
      description:
        "Ukomo muhimu kuhusu habari za matibabu na maarifa yanayotokana na AI yanayotolewa na Polaris.",
      sections: [
        {
          heading: "Si Ushauri wa Matibabu",
          content: [
            "Polaris ni chombo cha usimamizi wa afya, si mtoa huduma wa matibabu. Maudhui, ikijumuisha muhtasari unaotokana na AI, ulinganifu wa mwongozo wa NCCN, ulinganifu wa majaribio ya kliniki, na uchimbaji wa ratiba, ni kwa madhumuni ya habari na elimu tu.",
            "Matumizi ya Polaris hauleti uhusiano wa daktari na mgonjwa. Habari iliyotolewa si mbadala wa ushauri wa kitaalamu wa matibabu, utambuzi, au matibabu.",
          ],
        },
        {
          heading: "Ukomo wa AI na Usahihi",
          content: [
            "Jukwaa letu linatumia Akili Bandia (AI) ya kisasa kusindika hati za matibabu. Wakati tunajitahidi kwa usahihi, mifano ya AI inaweza kufanya makosa ('hallucinations') au kutafsiri vibaya data tata za kliniki.",
            "Lazima uthibitishe maarifa yote yanayotokana na AI, alama za kibaolojia zilizotolewa, na matukio ya ratiba na kumbumbuku zako za asili za matibabu na kushauriana na mtoa huduma wako wa afya kabla ya kufanya maamuzi yoyote kulingana na data hii.",
          ],
        },
        {
          heading: "Miongozo ya Kliniki na Majaribio",
          content: [
            "Habari kuhusu miongozo ya NCCN na majaribio ya kliniki imetokana na vyanzo tata vya data. Ulinganifu unaotolewa na jukwaa ni mapendekezo kulingana na data inayopatikana na inaweza isionyeshe itifaki za sasa zaidi au picha yako kamili ya kliniki. Kila mara kagua chaguzi hizi na daktari bingwa wa saratani aliyeidhinishwa.",
          ],
        },
        {
          heading: "Hali za Dharura",
          content: [
            "Polaris haijatengenezwa kwa matumizi ya dharura na hatufuatilii jukwaa kwa masuala ya dharura ya matibabu. Ikiwa unakabiliwa na dharura ya matibabu, piga simu namba yako ya dharura ya kijimbo (kwa mfano, 911 nchini Marekani) au nenda kwenye idara ya dharura iliyo karibu nawe mara moja.",
          ],
        },
        {
          heading: "Shauriana na Daktari Wako",
          content: [
            "Kila mara tafuta ushauri wa daktari wako au mtoa huduma mwingine wa afya aliyeidhinishwa kwa maswali yoyote uliyo nayo kuhusu hali ya matibabu. Usidharau kamwe ushauri wa kitaalamu wa matibabu au kuchelewa kuutafuta kwa sababu ya kitu ulichosoma kwenye Polaris.",
          ],
        },
      ],
    },
    security: {
      title: "Usalama",
      description:
        "Jinsi Polaris inavyolinda habari zako nyeti za afya kupitia mazoea ya usalama na miundombinu inayoongoza katika sekta.",
      sections: [
        {
          heading: "Usimbaji wa Data",
          content: [
            "Data zote zinazotumwa kwenda na kutoka Polaris zimesimbwa kwa kutumia TLS (Transport Layer Security). Rekodi zako za afya na habari za kibinafsi zimesimbwa wakati wa kuhifadhiwa kwa kutumia usimbaji wa AES-GCM, ikijumuisha majibu ya AI yaliyohifadhiwa.",
            "Funguo za usimbaji zinasimamiwa kwa usalama na kubadilishwa mara kwa mara ili kudumisha kiwango cha juu cha ulinzi kwa data zako nyeti.",
          ],
        },
        {
          heading: "Uthibitishaji na Udhibiti wa Ufikiaji",
          content: [
            "Polaris inatumia uthibitishaji wa wazi unaotegemea vichwa vya habari kuthibitisha kila ombi. Tunasaidia njia salama za kuingia ikijumuisha barua pepe/nenosiri na Google OAuth.",
            "Udhibiti wa ufikiaji unaozingatia majukumu unahakikisha watumiaji walioidhinishwa tu wanaweza kupata data maalum. Unadhibiti ni nani anayeweza kuona au kusimamia habari zako za afya kupitia mipangilio ya ruhusa ya kina.",
          ],
        },
        {
          heading: "Usalama wa Miundombinu",
          content: [
            "Jukwaa letu linaendesha kwenye mtandao wa makali wa kimataifa wa Cloudflare, ukitoa usalama wa kiwango cha biashara, ulinzi wa DDoS, na upatikanaji wa juu. Data inachakatwa katika mazingira salama na yaliyotengwa.",
            "Tunatumia sera kali za usalama wa mtandao, ukaguzi wa usalama wa mara kwa mara, na ufuatiliaji unaoendelea kugundua na kujibu vitisho vinavyoweza kutokea.",
          ],
        },
        {
          heading: "Uandikaji wa Ukaguzi",
          content: [
            "Ufikiaji wote wa data ya wagonjwa unaandikwa katika njia ya ukaguzi isiyoweza kubadilishwa. Hii inajumuisha ni nani aliyefikia data gani, lini, na hatua gani zilichukuliwa.",
            "Kumbukumbu za ukaguzi husaidia kuhakikisha uwajibikaji na kukuwezesha kukagua shughuli kwenye akaunti yako wakati wowote.",
          ],
        },
        {
          heading: "Uzingatiaji na Viwango",
          content: [
            "Polaris imeundwa kwa kuzingatia uzingatiaji wa huduma za afya. Tunatekeleza udhibiti wa usalama unaooana na mahitaji ya HIPAA ya kulinda Habari za Afya Zilizolindwa (PHI).",
            "Mazoea yetu ya usalama yanafuata viwango vya sekta na mazoea bora ya ulinzi wa data ya afya.",
            "Zaidi ya hayo, Polaris inazingatia Sheria ya Ulinzi wa Data ya Kenya ya 2019, ambayo inasimamia ukusanyaji, matumizi, ufichuaji na ulinzi wa data binafsi nchini Kenya.",
          ],
        },
        {
          heading: "Maendeleo Salama",
          content: [
            "Timu yetu ya maendeleo inafuata mazoea salama ya kuandika msimbo, ikijumuisha ukaguzi wa msimbo wa mara kwa mara, majaribio ya usalama ya kiotomatiki, na uchunguzi wa udhaifu.",
            "Tunatumia ulinganisho salama wa wakati kwa shughuli nyeti na kutekeleza ulinzi dhidi ya udhaifu wa kawaida wa wavuti (OWASP Top 10).",
          ],
        },
        {
          heading: "Majibu ya Tukio",
          content: [
            "Tunadumisha mpango wa majibu ya tukio kushughulikia haraka matukio yoyote ya usalama. Katika tukio lisilowezekana la uvunjaji wa data, tutawaarifu watumiaji walioathiriwa kama inavyotakiwa na sheria inayotumika.",
            "Ukigundua udhaifu wa usalama, tafadhali ripoti kwa security@polaris.dpath.ai.",
          ],
        },
      ],
    },
  },
} satisfies Record<LanguageCode, LegalDocumentsContent>;
