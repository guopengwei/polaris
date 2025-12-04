import type { LanguageCode, TranslationDictionary } from "./types";

type LegalDocumentsContent = TranslationDictionary["legal"]["documents"];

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
  },
  es: {
    terms: {
      title: "Términos del Servicio",
      description:
        "Estos términos regulan tu acceso y uso de la plataforma Polaris, incluida nuestra aplicación web, interfaces móviles y servicios impulsados por IA.",
      sections: [
        {
          heading: "Aceptación de los Términos",
          content: [
            "Al acceder o usar Polaris, aceptas quedar sujeto a estos Términos del Servicio. Polaris es una plataforma integral de gestión de pacientes diseñada para coordinar la atención, administrar historiales médicos y facilitar la colaboración con equipos de apoyo. Si no aceptas estos términos, no puedes usar el servicio.",
          ],
        },
        {
          heading: "Uso de los Servicios",
          content: [
            "Te comprometes a usar Polaris solo para fines legales y de acuerdo con estos términos. Eres responsable de proteger la privacidad de la Información de Salud Protegida (PHI) y de respetar los derechos de los miembros de tu equipo de atención.",
            "La plataforma utiliza tecnologías avanzadas, incluido Google Gemini AI, para el procesamiento de documentos y la generación de información. Al usar estas funciones, reconoces que el contenido generado por IA tiene fines informativos y requiere verificación humana.",
          ],
        },
        {
          heading: "Cuentas de Usuario y Seguridad",
          content: [
            "Eres responsable de mantener la confidencialidad de tus credenciales y de todas las actividades que ocurran en tu cuenta. Empleamos estrictas medidas de seguridad, incluida la autenticación explícita basada en encabezados y el cifrado, para proteger tu cuenta.",
            "Debes notificar inmediatamente al soporte de Polaris cualquier uso no autorizado o sospecha de violación de seguridad. Nos reservamos el derecho de suspender cuentas que muestren actividad sospechosa o violen nuestras políticas de seguridad.",
          ],
        },
        {
          heading: "Colaboración con el Equipo de Apoyo",
          content: [
            "Polaris te permite invitar a familiares, amigos o profesionales a tu «Equipo de Apoyo». Controlas los permisos específicos que recibe cada miembro, como acceso a documentos, biomarcadores o mensajería.",
            "Todas las acciones realizadas por los miembros del Equipo de Apoyo en el Espacio de Trabajo de Apoyo se registran en un registro de auditoría inmutable para fines de cumplimiento y seguridad. Eres responsable de gestionar quién puede acceder a tus datos de salud.",
          ],
        },
        {
          heading: "Pagos y Recompensas",
          content: [
            "Algunas funciones o servicios premium pueden facturarse a través de nuestro procesador de pagos, Stripe. Todas las tarifas son no reembolsables salvo que la ley exija lo contrario.",
            "Polaris puede ofrecer programas de recompensas que distribuyen incentivos, como tarjetas de regalo de Amazon, por participación. Estas recompensas se procesan mediante APIs de proveedores externos y están sujetas a los términos y condiciones de los emisores respectivos.",
          ],
        },
        {
          heading: "Propiedad de los Datos y Licencia",
          content: [
            "Conservas la propiedad completa de los documentos médicos y la información de salud personal que subes a Polaris. Al cargar contenido, nos concedes una licencia limitada y no exclusiva para alojar, procesar, cifrar y mostrar esta información únicamente con el fin de brindarte los servicios de Polaris a ti y a tu equipo de atención designado.",
          ],
        },
        {
          heading: "Disponibilidad del Servicio",
          content: [
            "Nuestra plataforma está construida sobre una arquitectura distribuida en el perímetro (Cloudflare Workers) diseñada para alta disponibilidad. Sin embargo, no garantizamos un tiempo de actividad del 100 %. El servicio puede interrumpirse temporalmente por mantenimiento, actualizaciones o factores fuera de nuestro control.",
          ],
        },
        {
          heading: "Terminación",
          content: [
            "Podemos suspender o terminar tu acceso a Polaris en cualquier momento por violación de estos términos, uso indebido de la plataforma o requisitos legales. Puedes cerrar tu cuenta en cualquier momento desde la configuración.",
          ],
        },
        {
          heading: "Contáctanos",
          content: [
            "Si tienes preguntas sobre estos Términos del Servicio, comunícate con nosotros en support@polaris.health.",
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
            "• Procesamiento con IA: utilizamos Google Gemini para extraer datos estructurados de tus documentos y ofrecer información clínica. Los datos enviados a los modelos de IA se procesan de forma segura.",
            "• Mejorar servicios: los datos agregados y anonimizados nos ayudan a optimizar el rendimiento y la experiencia de la plataforma.",
            "• Cumplimiento: cumplir requisitos regulatorios, incluido el registro de auditoría HIPAA.",
          ],
        },
        {
          heading: "Compartición y divulgación de datos",
          content: [
            "Limitamos estrictamente el intercambio de datos a:",
            "• Tu equipo de atención: la información se comparte solo con los miembros del Equipo de Apoyo y los clínicos que invites y autorices explícitamente.",
            "• Proveedores de servicios: utilizamos procesadores externos de confianza (p. ej., Cloudflare, Google, Stripe) que actúan como asociados comerciales y están contractualmente obligados a proteger tu PHI.",
            "• Requisitos legales: podemos divulgar información si la ley lo exige o para proteger la seguridad de nuestros usuarios.",
            "No vendemos tu información de salud personal ni la compartimos con fines de marketing.",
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
          heading: "Tus derechos y opciones",
          content: [
            "Tienes derecho a:",
            "• Acceder y exportar tus datos de salud.",
            "• Actualizar o corregir tu información personal.",
            "• Revocar el acceso de los miembros del Equipo de Apoyo en cualquier momento.",
            "• Eliminar tu cuenta y los datos asociados, sujeto a los periodos de retención requeridos por ley.",
          ],
        },
        {
          heading: "Contáctanos",
          content: [
            "Para consultas relacionadas con la privacidad o para ejercer tus derechos sobre los datos, comunícate con nuestro Oficial de Privacidad en privacy@polaris.health.",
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
            "Nuestra plataforma utiliza Inteligencia Artificial avanzada (Google Gemini) para procesar documentos médicos. Aunque buscamos precisión, los modelos de IA pueden cometer errores («alucinaciones») o interpretar de forma incorrecta datos clínicos complejos.",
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
            "Polaris no está diseñado para situaciones de emergencia. No monitoreamos la plataforma en busca de problemas médicos urgentes. Si experimentas una emergencia médica, llama al 911 o acude a la sala de emergencias más cercana de inmediato.",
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
  },
  zh: {
    terms: {
      title: "服务条款",
      description:
        "这些条款约束你对 Polaris 平台的访问和使用，包括我们的 Web 应用、移动界面以及由 AI 驱动的服务。",
      sections: [
        {
          heading: "条款接受",
          content: [
            "访问或使用 Polaris 即表示你同意遵守本服务条款。Polaris 是一套完整的医疗患者管理平台，用于协调护理、管理健康记录，并促进与支持团队的协作。如果你不同意这些条款，则不得使用本服务。",
          ],
        },
        {
          heading: "服务使用",
          content: [
            "你同意仅出于合法目的并依照本条款使用 Polaris。你有责任保护受保护健康信息 (PHI) 的隐私，并尊重护理团队成员的权利。",
            "平台使用包括 Google Gemini AI 在内的先进技术来处理文档并提供洞察。使用这些功能即表示你理解 AI 生成的内容仅供参考，必须经过人工核实。",
          ],
        },
        {
          heading: "用户账户与安全",
          content: [
            "你有责任保管账户凭证，并对账户下发生的所有活动负责。我们采用严格的安全措施，包括显式的基于请求头的身份验证和加密，以保护你的账户。",
            "如发现未经授权的使用或疑似安全漏洞，你必须立即通知 Polaris 支持。我们保留暂停存在可疑活动或违反安全策略账户的权利。",
          ],
        },
        {
          heading: "支持团队协作",
          content: [
            "Polaris 允许你邀请家人、朋友或专业人士加入你的“支持团队”。你可以为每位成员分配特定权限，例如访问文档、生物标记或消息功能。",
            "支持团队成员在支持工作区内的所有操作都会记录在不可篡改的审计日志中，以满足合规和安全监控需求。你负责管理谁可以访问你的健康数据。",
          ],
        },
        {
          heading: "支付与奖励",
          content: [
            "某些高级功能或服务可能通过我们的支付处理方 Stripe 计费。除法律另有规定外，所有费用均不予退还。",
            "Polaris 可能提供奖励计划，通过外部供应商 API 发放如亚马逊礼品卡等激励。这些奖励受各发行方的条款与条件约束。",
          ],
        },
        {
          heading: "数据所有权与许可",
          content: [
            "你保留上传至 Polaris 的医疗文件和个人健康信息的全部所有权。上传内容即表示你授予我们有限的、非排他性的许可，仅用于为你及指定的护理团队提供 Polaris 服务，以托管、处理、加密和展示这些信息。",
          ],
        },
        {
          heading: "服务可用性",
          content: [
            "我们的平台构建在分布式边缘架构（Cloudflare Workers）之上，以实现高可用性。但我们不保证 100% 的正常运行时间。服务可能因维护、更新或不可控因素而临时中断。",
          ],
        },
        {
          heading: "终止",
          content: [
            "若你违反条款、滥用平台或因法律要求，我们可随时暂停或终止你对 Polaris 的访问。你可以随时在账户设置中关闭账户。",
          ],
        },
        {
          heading: "联系我们",
          content: [
            "如对本服务条款有任何疑问，请联系 support@polaris.health。",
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
            "• AI 处理：我们使用 Google Gemini 从文档中提取结构化数据并提供临床洞察。发送到 AI 模型的数据会被安全处理。",
            "• 改进服务：汇总和匿名化数据帮助我们优化平台性能和用户体验。",
            "• 合规：履行包括 HIPAA 审计日志在内的监管要求。",
          ],
        },
        {
          heading: "数据共享与披露",
          content: [
            "我们严格限制数据共享范围：",
            "• 你的护理团队：信息仅与您明确邀请并授权的支持团队成员及临床人员共享。",
            "• 服务提供商：我们使用可信赖的第三方处理方（如 Cloudflare、Google、Stripe），他们作为业务合作伙伴受合同约束以保护你的 PHI。",
            "• 法律要求：如法律要求或为保护用户安全，我们可能披露信息。",
            "我们绝不会出售你的个人健康信息或将其用于营销用途。",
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
          heading: "你的权利与选择",
          content: [
            "你有权：",
            "• 访问并导出你的健康数据。",
            "• 更新或更正你的个人信息。",
            "• 随时撤销支持团队成员的访问权限。",
            "• 删除你的账户及相关数据，但需遵守法律要求的保留期限。",
          ],
        },
        {
          heading: "联系我们",
          content: [
            "如有隐私相关问题或希望行使你的数据权利，请联系 privacy@polaris.health。",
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
            "我们的平台使用先进的人工智能（Google Gemini）处理医疗文档。尽管我们追求准确性，AI 模型可能会出现错误（“幻觉”）或误解复杂的临床数据。",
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
            "Polaris 并非为紧急用途而设计。我们不会监测平台以发现紧急医疗问题。如遇医疗紧急情况，请立即拨打当地急救电话或前往最近的急诊室。",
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
  },
  "zh-Hant": {
    terms: {
      title: "服務條款",
      description:
        "這些條款規範你對 Polaris 平台的存取與使用，包括我們的網頁應用程式、行動介面以及由 AI 驅動的服務。",
      sections: [
        {
          heading: "同意條款",
          content: [
            "當你存取或使用 Polaris，即表示同意遵守本服務條款。Polaris 是一套完整的醫療病患管理平台，旨在協調照護、管理健康紀錄，並促進與支援團隊的協作。若你不同意這些條款，即不得使用本服務。",
          ],
        },
        {
          heading: "服務使用",
          content: [
            "你同意僅為合法目的並依本條款使用 Polaris。你有責任保護受保護健康資訊 (PHI) 的隱私，並尊重照護團隊成員的權利。",
            "平台運用包括 Google Gemini AI 在內的先進技術來處理文件與提供洞察。使用這些功能即表示你了解 AI 產生的內容僅供參考，且需經人工核實。",
          ],
        },
        {
          heading: "使用者帳戶與安全",
          content: [
            "你須對帳戶憑證保密，並對帳戶底下的所有活動負責。我們採取嚴格的安全措施，包括明確的標頭式驗證與加密，以保護你的帳戶。",
            "若發現未經授權的使用或疑似安全漏洞，必須立即通知 Polaris 支援。對於出現可疑活動或違反安全政策的帳戶，我們保留暫停的權利。",
          ],
        },
        {
          heading: "支援團隊協作",
          content: [
            "Polaris 允許你邀請家人、朋友或專業人士加入你的「支援團隊」。你可以為每位成員設定特定權限，例如存取文件、生物標記或訊息功能。",
            "支援團隊成員在支援工作區內的所有操作，皆會記錄於不可竄改的稽核日誌，以符合法規與安全監控。你負責管理誰能存取你的健康資料。",
          ],
        },
        {
          heading: "付款與獎勵",
          content: [
            "某些進階功能或服務可能透過我們的金流處理商 Stripe 計費。除法律另有規定外，所有費用恕不退還。",
            "Polaris 可能提供獎勵計畫，透過外部供應商 API 發放如 Amazon 禮物卡等激勵。獎勵須遵守各發行方的條款與條件。",
          ],
        },
        {
          heading: "資料所有權與授權",
          content: [
            "你保有上傳至 Polaris 的醫療文件與個人健康資訊的全部所有權。上傳內容即代表你授予我們有限且非專屬的授權，只為向你與指定照護團隊提供 Polaris 服務而進行託管、處理、加密與展示。",
          ],
        },
        {
          heading: "服務可用性",
          content: [
            "我們的平台建立在分散式邊緣架構（Cloudflare Workers）上，以確保高可用性。但我們無法保證 100% 正常運作。服務可能因維護、更新或無法控制的因素而暫時中斷。",
          ],
        },
        {
          heading: "終止",
          content: [
            "若你違反條款、濫用平台或因法律要求，我們可隨時暫停或終止你對 Polaris 的存取。你也可隨時在帳戶設定中關閉帳戶。",
          ],
        },
        {
          heading: "聯絡我們",
          content: [
            "若你對本服務條款有任何疑問，請聯絡 support@polaris.health。",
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
            "• AI 處理：我們使用 Google Gemini 從文件中擷取結構化資料並提供臨床洞察。傳送至 AI 模型的資料會被安全處理。",
            "• 改善服務：匯總與匿名化的資料能協助優化平台效能與使用體驗。",
            "• 合規：滿足包括 HIPAA 稽核記錄在內的法規要求。",
          ],
        },
        {
          heading: "資料分享與揭露",
          content: [
            "我們嚴格限制資料分享範圍：",
            "• 你的照護團隊：資訊僅與你明確邀請與授權的支援團隊成員及臨床人員共享。",
            "• 服務供應商：我們使用值得信任的第三方處理商（如 Cloudflare、Google、Stripe），他們以商業夥伴身分受契約約束以保護你的 PHI。",
            "• 法律要求：若法律要求或為保護使用者安全，我們可能揭露資訊。",
            "我們絕不出售你的個人健康資訊，也不會將其用於行銷用途。",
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
          heading: "你的權利與選擇",
          content: [
            "你擁有以下權利：",
            "• 存取並匯出你的健康資料。",
            "• 更新或更正個人資訊。",
            "• 隨時撤銷支援團隊成員的存取權限。",
            "• 刪除帳戶與相關資料，但須遵守法律規定的保留期間。",
          ],
        },
        {
          heading: "聯絡我們",
          content: [
            "若有隱私相關問題或欲行使資料權利，請聯絡 privacy@polaris.health。",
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
            "平台使用先進的人工智慧（Google Gemini）處理醫療文件。儘管我們追求準確，AI 模型仍可能出現錯誤（「幻覺」）或誤判複雜臨床資料。",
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
            "Polaris 並非為緊急用途設計。我們不會監控平台以處理緊急醫療狀況。如發生醫療緊急情況，請立即撥打當地緊急電話或前往就近急診室。",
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
            "En accédant ou en utilisant Polaris, vous acceptez d’être lié par les présentes Conditions d’utilisation. Polaris est une plateforme complète de gestion des patients qui permet de coordonner les soins, de gérer les dossiers médicaux et de faciliter la collaboration avec les équipes de soutien. Si vous n’acceptez pas ces conditions, vous ne pouvez pas utiliser le service.",
          ],
        },
        {
          heading: "Utilisation des services",
          content: [
            "Vous vous engagez à utiliser Polaris uniquement à des fins légales et conformément aux présentes conditions. Il vous incombe de protéger la confidentialité des Informations de santé protégées (PHI) et de respecter les droits des membres de votre équipe de soins.",
            "La plateforme utilise des technologies avancées, notamment Google Gemini AI, pour le traitement des documents et la génération d’informations. En utilisant ces fonctionnalités, vous reconnaissez que le contenu généré par l’IA est fourni à titre informatif et nécessite une vérification humaine.",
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
            "Certaines fonctionnalités premium ou certains services peuvent être facturés via notre prestataire de paiement Stripe. Tous les frais sont non remboursables, sauf obligation légale contraire.",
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
          heading: "Disponibilité du service",
          content: [
            "Notre plateforme repose sur une architecture distribuée en périphérie (Cloudflare Workers) conçue pour assurer une haute disponibilité. Cependant, nous ne garantissons pas un temps de fonctionnement de 100 %. Le service peut être temporairement interrompu pour maintenance, mises à jour ou circonstances indépendantes de notre volonté.",
          ],
        },
        {
          heading: "Résiliation",
          content: [
            "Nous pouvons suspendre ou mettre fin à votre accès à Polaris à tout moment en cas de violation des présentes conditions, de mauvaise utilisation de la plateforme ou d’obligation légale. Vous pouvez supprimer votre compte à tout moment depuis vos paramètres.",
          ],
        },
        {
          heading: "Contactez-nous",
          content: [
            "Pour toute question concernant ces Conditions d’utilisation, contactez-nous à l’adresse support@polaris.health.",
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
            "• Traitement par IA : nous utilisons Google Gemini pour extraire des données structurées de vos documents et fournir des informations cliniques. Les données transmises aux modèles d’IA sont traitées de manière sécurisée.",
            "• Améliorer les services : les données agrégées et anonymisées nous aident à optimiser les performances et l’expérience utilisateur de la plateforme.",
            "• Conformité : satisfaire aux exigences réglementaires, y compris le journal d’audit HIPAA.",
          ],
        },
        {
          heading: "Partage et divulgation des données",
          content: [
            "Nous limitons strictement le partage de données à :",
            "• Votre équipe de soins : les informations ne sont partagées qu’avec les membres de l’équipe de soutien et les cliniciens que vous invitez et autorisez explicitement.",
            "• Prestataires de services : nous faisons appel à des sous-traitants de confiance (par ex. Cloudflare, Google, Stripe) qui agissent comme partenaires commerciaux et sont contractuellement tenus de protéger votre PHI.",
            "• Obligations légales : nous pouvons divulguer des informations si la loi l’exige ou pour protéger la sécurité de nos utilisateurs.",
            "Nous ne vendons jamais vos informations de santé personnelles et ne les partageons pas à des fins marketing.",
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
          heading: "Vos droits et choix",
          content: [
            "Vous avez le droit de :",
            "• Accéder à vos données de santé et les exporter.",
            "• Mettre à jour ou corriger vos informations personnelles.",
            "• Révoquer l’accès des membres de l’équipe de soutien à tout moment.",
            "• Supprimer votre compte et les données associées, sous réserve des obligations légales de conservation.",
          ],
        },
        {
          heading: "Contactez-nous",
          content: [
            "Pour toute question relative à la confidentialité ou pour exercer vos droits, contactez notre Responsable de la confidentialité à privacy@polaris.health.",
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
            "Notre plateforme utilise une intelligence artificielle avancée (Google Gemini) pour traiter les documents médicaux. Malgré tous nos efforts, les modèles d’IA peuvent commettre des erreurs (« hallucinations ») ou mal interpréter des données cliniques complexes.",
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
            "Polaris n’est pas destiné aux situations d’urgence. Nous ne surveillons pas la plateforme pour détecter des problèmes médicaux urgents. En cas d’urgence médicale, appelez immédiatement les services d’urgence ou rendez-vous aux urgences les plus proches.",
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
  },
  de: {
    terms: {
      title: "Nutzungsbedingungen",
      description:
        "Diese Bedingungen regeln deinen Zugriff auf die Polaris-Plattform und deren Nutzung, einschließlich unserer Webanwendung, mobiler Oberflächen und KI-gestützter Dienste.",
      sections: [
        {
          heading: "Annahme der Bedingungen",
          content: [
            "Mit dem Zugriff auf Polaris oder der Nutzung erklärst du dich mit diesen Nutzungsbedingungen einverstanden. Polaris ist eine umfassende Plattform für das Patientenmanagement, die bei der Koordination von Behandlungen, der Verwaltung von Gesundheitsakten und der Zusammenarbeit mit Supportteams hilft. Wenn du diesen Bedingungen nicht zustimmst, darfst du den Dienst nicht verwenden.",
          ],
        },
        {
          heading: "Nutzung der Dienste",
          content: [
            "Du verpflichtest dich, Polaris nur zu rechtmäßigen Zwecken und im Einklang mit diesen Bedingungen zu nutzen. Du bist dafür verantwortlich, die Privatsphäre geschützter Gesundheitsinformationen (PHI) zu wahren und die Rechte deines Betreuungsteams zu respektieren.",
            "Die Plattform verwendet fortschrittliche Technologien, darunter Google Gemini AI, um Dokumente zu verarbeiten und Erkenntnisse bereitzustellen. Durch die Nutzung dieser Funktionen erkennst du an, dass von der KI erzeugte Inhalte nur informativen Charakter haben und menschlich überprüft werden müssen.",
          ],
        },
        {
          heading: "Benutzerkonten & Sicherheit",
          content: [
            "Du bist dafür verantwortlich, deine Zugangsdaten vertraulich zu behandeln und alle Aktivitäten zu überwachen, die über dein Konto erfolgen. Wir setzen strenge Sicherheitsmaßnahmen ein, einschließlich expliziter headerbasierter Authentifizierung und Verschlüsselung, um dein Konto zu schützen.",
            "Du musst den Polaris-Support umgehend über jede unbefugte Nutzung oder vermutete Sicherheitsverletzung informieren. Wir behalten uns das Recht vor, Konten zu suspendieren, die verdächtige Aktivitäten aufweisen oder unsere Sicherheitsrichtlinien verletzen.",
          ],
        },
        {
          heading: "Zusammenarbeit mit dem Supportteam",
          content: [
            "Polaris ermöglicht dir, Familienmitglieder, Freunde oder Fachpersonen in dein „Supportteam“ einzuladen. Du bestimmst die jeweiligen Berechtigungen, wie Zugriff auf Dokumente, Biomarker oder Nachrichten.",
            "Alle Aktionen von Supportteam-Mitgliedern im Support-Workspace werden in einem unveränderlichen Audit-Log für Compliance- und Sicherheitszwecke aufgezeichnet. Du bist dafür verantwortlich, wer auf deine Gesundheitsdaten zugreifen darf.",
          ],
        },
        {
          heading: "Zahlungen & Prämien",
          content: [
            "Bestimmte Premiumfunktionen oder Dienste können über unseren Zahlungsabwickler Stripe berechnet werden. Sämtliche Gebühren sind nicht erstattungsfähig, sofern dies nicht gesetzlich vorgeschrieben ist.",
            "Polaris kann Prämienprogramme anbieten, die Anreize wie Amazon-Geschenkkarten für Engagement vergeben. Diese Prämien werden über APIs externer Anbieter verarbeitet und unterliegen den Geschäftsbedingungen der jeweiligen Herausgeber.",
          ],
        },
        {
          heading: "Dateneigentum & Lizenz",
          content: [
            "Du behältst das volle Eigentum an den medizinischen Dokumenten und persönlichen Gesundheitsinformationen, die du bei Polaris hochlädst. Durch das Hochladen erteilst du uns eine eingeschränkte, nicht exklusive Lizenz, diese Informationen ausschließlich zur Bereitstellung der Polaris-Dienste für dich und dein Betreuungsteam zu hosten, zu verarbeiten, zu verschlüsseln und anzuzeigen.",
          ],
        },
        {
          heading: "Verfügbarkeit des Dienstes",
          content: [
            "Unsere Plattform basiert auf einer verteilten Edge-Architektur (Cloudflare Workers), die auf hohe Verfügbarkeit ausgelegt ist. Wir garantieren jedoch keine 100%ige Verfügbarkeit. Der Dienst kann vorübergehend für Wartungen, Updates oder aufgrund von Faktoren außerhalb unserer Kontrolle unterbrochen werden.",
          ],
        },
        {
          heading: "Beendigung",
          content: [
            "Wir können deinen Zugriff auf Polaris jederzeit aussetzen oder beenden, wenn du diese Bedingungen verletzt, die Plattform missbrauchst oder gesetzliche Anforderungen dies verlangen. Du kannst dein Konto jederzeit in den Einstellungen schließen.",
          ],
        },
        {
          heading: "Kontakt",
          content: [
            "Wenn du Fragen zu diesen Nutzungsbedingungen hast, kontaktiere uns unter support@polaris.health.",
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
            "• KI-Verarbeitung durchzuführen: Wir nutzen Google Gemini, um strukturierte Daten aus deinen Dokumenten zu extrahieren und klinische Erkenntnisse zu liefern. An die KI gesendete Daten werden sicher verarbeitet.",
            "• Dienste zu verbessern: Aggregierte und anonymisierte Daten helfen uns, die Leistung der Plattform und das Nutzererlebnis zu optimieren.",
            "• Vorschriften einzuhalten: die Erfüllung regulatorischer Anforderungen, einschließlich HIPAA-Audit-Logs.",
          ],
        },
        {
          heading: "Datenteilung und Offenlegung",
          content: [
            "Wir beschränken die Weitergabe von Daten strikt auf:",
            "• Dein Betreuungsteam: Informationen werden nur mit den Supportteam-Mitgliedern und Kliniker*innen geteilt, die du ausdrücklich einlädst und autorisierst.",
            "• Dienstleister: Wir setzen vertrauenswürdige Drittanbieter (z. B. Cloudflare, Google, Stripe) ein, die als Business Associates vertraglich verpflichtet sind, deine PHI zu schützen.",
            "• Gesetzliche Anforderungen: Wir können Informationen offenlegen, wenn dies gesetzlich vorgeschrieben ist oder die Sicherheit unserer Nutzer*innen geschützt werden muss.",
            "Wir verkaufen deine persönlichen Gesundheitsdaten nicht und geben sie auch nicht zu Marketingzwecken weiter.",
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
          heading: "Deine Rechte und Wahlmöglichkeiten",
          content: [
            "Du hast das Recht:",
            "• auf deine Gesundheitsdaten zuzugreifen und sie zu exportieren,",
            "• deine persönlichen Informationen zu aktualisieren oder zu korrigieren,",
            "• den Zugriff für Supportteam-Mitglieder jederzeit zu widerrufen,",
            "• dein Konto und zugehörige Daten zu löschen, vorbehaltlich gesetzlicher Aufbewahrungspflichten.",
          ],
        },
        {
          heading: "Kontakt",
          content: [
            "Für Fragen zum Datenschutz oder zur Ausübung deiner Rechte kontaktiere unseren Privacy Officer unter privacy@polaris.health.",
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
            "Unsere Plattform verwendet fortschrittliche künstliche Intelligenz (Google Gemini), um medizinische Dokumente zu verarbeiten. Trotz größter Sorgfalt können KI-Modelle Fehler („Halluzinationen“) machen oder komplexe klinische Daten falsch interpretieren.",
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
            "Polaris ist nicht für den Einsatz in Notfallsituationen vorgesehen. Wir überwachen die Plattform nicht auf dringende medizinische Probleme. Wende dich bei einem medizinischen Notfall sofort an den Rettungsdienst oder die nächstgelegene Notaufnahme.",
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
            "Polaris にアクセスまたは利用することで、本利用規約に同意したものとみなされます。Polaris は、ケアの調整、健康記録の管理、サポートチームとの連携を支援する包括的な患者管理プラットフォームです。本規約に同意いただけない場合は、本サービスをご利用いただけません。",
          ],
        },
        {
          heading: "サービスの利用",
          content: [
            "Polaris は合法的な目的でのみ、本規約に従って利用するものとします。保護対象医療情報（PHI）のプライバシーを守り、ケアチームのメンバーの権利を尊重する責任があります。",
            "本プラットフォームは、Google Gemini AI などの高度な技術を用いてドキュメントを処理し、インサイトを提供します。これらの機能を利用することで、AI が生成するコンテンツは情報提供のみを目的としており、人間による検証が必要であることに同意するものとします。",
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
            "一部のプレミアム機能やサービスは、決済処理業者の Stripe を通じて請求される場合があります。法律により義務付けられる場合を除き、料金は返金されません。",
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
          heading: "サービスの可用性",
          content: [
            "当社は高可用性を実現するため、分散型エッジアーキテクチャ（Cloudflare Workers）を採用しています。しかし、100% の稼働率を保証するものではありません。保守や更新、その他不可抗力により、一時的にサービスが中断される場合があります。",
          ],
        },
        {
          heading: "利用停止",
          content: [
            "本規約違反、プラットフォームの誤用、または法令要件に応じて、当社はあなたの Polaris アクセスをいつでも停止または終了できるものとします。アカウントは設定画面からいつでも削除できます。",
          ],
        },
        {
          heading: "お問い合わせ",
          content: [
            "本利用規約についてご質問がある場合は、support@polaris.health までご連絡ください。",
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
            "• AI 処理：Google Gemini を使ってドキュメントから構造化データを抽出し、臨床的な洞察を提供します。AI へ送信されるデータは安全に処理されます。",
            "• サービス改善：集計・匿名化されたデータをもとに、プラットフォームのパフォーマンスやユーザー体験を最適化します。",
            "• コンプライアンス：HIPAA 監査ログを含む法規制要件を満たします。",
          ],
        },
        {
          heading: "データの共有と開示",
          content: [
            "データ共有は厳格に制限されます：",
            "• ケアチーム：情報は、あなたが招待し承認したサポートチームメンバーや臨床医とだけ共有されます。",
            "• サービスプロバイダー：Cloudflare、Google、Stripe など信頼できる外部委託先を利用し、彼らはビジネスアソシエイトとして契約上 PHI を保護する義務を負います。",
            "• 法的要件：法律で求められる場合、またはユーザーの安全を守るために情報を開示することがあります。",
            "あなたの個人健康情報を販売したり、マーケティング目的で共有したりすることはありません。",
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
          heading: "権利と選択肢",
          content: [
            "あなたには以下の権利があります：",
            "• 健康データへのアクセスおよびエクスポート。",
            "• 個人情報の更新・修正。",
            "• いつでもサポートチームメンバーのアクセス権を取り消すこと。",
            "• 法律で定められた保存期間に従いつつ、アカウントおよび関連データを削除すること。",
          ],
        },
        {
          heading: "お問い合わせ",
          content: [
            "プライバシーに関するご質問やデータ権利の行使は、privacy@polaris.health までご連絡ください。",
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
            "本プラットフォームは高度な人工知能（Google Gemini）を使用して医療文書を処理していますが、AI モデルは誤り（「ハルシネーション」）を犯したり、複雑な臨床データを誤解したりする可能性があります。",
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
            "Polaris は緊急対応を目的としたツールではありません。緊急の医療問題を監視していないため、救急の際はただちに 911 へ電話するか、最寄りの救急外来を受診してください。",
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
            "Polaris에 접속하거나 서비스를 이용하면 본 이용 약관에 동의한 것으로 간주됩니다. Polaris는 케어 조정, 건강 기록 관리, 지원 팀 협업을 돕는 종합 의료 관리 플랫폼입니다. 약관에 동의하지 않는 경우 서비스를 사용할 수 없습니다.",
          ],
        },
        {
          heading: "서비스 이용",
          content: [
            "Polaris는 합법적인 목적에 한하여 본 약관에 따라 이용해야 합니다. 보호 건강 정보(PHI)의 프라이버시를 지키고 케어 팀 구성원의 권리를 존중할 책임이 있습니다.",
            "이 플랫폼은 Google Gemini AI 등 첨단 기술을 활용해 문서를 처리하고 인사이트를 제공합니다. 해당 기능을 사용할 경우, AI가 생성한 콘텐츠가 참고용이며 반드시 사람의 검증이 필요하다는 점에 동의하게 됩니다.",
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
            "일부 프리미엄 기능이나 서비스는 결제 대행사 Stripe를 통해 청구될 수 있습니다. 법적 의무가 있는 경우를 제외하고 모든 요금은 환불되지 않습니다.",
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
          heading: "서비스 가용성",
          content: [
            "플랫폼은 높은 가용성을 위해 분산형 엣지 아키텍처(Cloudflare Workers)로 구축되어 있습니다. 그러나 100% 가동 시간을 보장하지는 않으며, 유지보수나 업데이트, 통제할 수 없는 요인으로 인해 일시적으로 중단될 수 있습니다.",
          ],
        },
        {
          heading: "서비스 종료",
          content: [
            "약관 위반, 플랫폼 남용, 법적 요구 사항 등이 있는 경우 Polaris 접근을 언제든지 중단하거나 종료할 수 있습니다. 계정은 설정에서 언제든지 삭제할 수 있습니다.",
          ],
        },
        {
          heading: "문의하기",
          content: [
            "본 이용 약관에 대한 문의는 support@polaris.health 로 연락해 주십시오.",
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
            "• AI 처리: Google Gemini를 사용해 문서를 구조화된 데이터로 추출하고 임상 통찰을 제공합니다. 모델에 전달된 데이터는 안전하게 처리됩니다.",
            "• 서비스 개선: 집계·익명화된 데이터를 통해 플랫폼 성능과 사용자 경험을 최적화합니다.",
            "• 규정 준수: HIPAA 감사를 포함한 법적 요구 사항을 충족합니다.",
          ],
        },
        {
          heading: "데이터 공유 및 공개",
          content: [
            "데이터 공유 범위는 엄격히 제한됩니다:",
            "• 케어 팀: 사용자가 초대·승인한 지원 팀 구성원과 임상의에게만 정보가 공유됩니다.",
            "• 서비스 제공업체: Cloudflare, Google, Stripe 등 신뢰할 수 있는 외부 처리업체를 사용하며, 이들은 비즈니스 파트너로서 계약상 PHI를 보호할 의무가 있습니다.",
            "• 법적 요구: 법률상 필요하거나 사용자 안전을 보호하기 위해 정보 공개가 요구될 수 있습니다.",
            "우리는 개인 건강 정보를 판매하거나 마케팅 목적으로 공유하지 않습니다.",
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
          heading: "권리와 선택",
          content: [
            "사용자는 다음 권리를 가집니다:",
            "• 건강 데이터에 접근하고 내보내기.",
            "• 개인 정보를 업데이트하거나 수정하기.",
            "• 언제든 지원 팀 구성원의 접근 권한을 취소하기.",
            "• 법적 보관 기간을 준수하면서 계정과 관련 데이터를 삭제하기.",
          ],
        },
        {
          heading: "문의",
          content: [
            "개인정보 관련 문의 또는 권리 행사를 원하시면 privacy@polaris.health 로 연락해 주세요.",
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
            "본 플랫폼은 구글 Gemini와 같은 첨단 AI 로 의료 문서를 처리합니다. 하지만 AI 모델은 오류(“환각”)를 범하거나 복잡한 임상 데이터를 잘못 해석할 수 있습니다.",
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
            "Polaris 는 응급 상황용 서비스가 아닙니다. 긴급 의료 문제를 모니터링하지 않으므로, 긴급 상황에서는 즉시 119 또는 지역 응급 번호로 전화하거나 가까운 응급실을 방문해야 합니다.",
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
            "Dengan mengakses atau menggunakan Polaris, Anda setuju untuk terikat oleh Ketentuan Layanan ini. Polaris adalah platform manajemen pasien yang komprehensif untuk membantu mengoordinasikan perawatan, mengelola catatan kesehatan, dan memfasilitasi kolaborasi dengan tim pendukung. Jika Anda tidak setuju dengan ketentuan ini, Anda tidak boleh menggunakan layanan ini.",
          ],
        },
        {
          heading: "Penggunaan Layanan",
          content: [
            "Anda setuju untuk menggunakan Polaris hanya untuk tujuan yang sah dan sesuai dengan ketentuan ini. Anda bertanggung jawab melindungi privasi Informasi Kesehatan yang Dilindungi (PHI) dan menghormati hak anggota tim perawatan Anda.",
            "Platform ini menggunakan teknologi canggih, termasuk Google Gemini AI, untuk memproses dokumen dan memberikan wawasan. Dengan menggunakan fitur tersebut, Anda memahami bahwa konten yang dihasilkan AI bersifat informatif dan memerlukan verifikasi manusia.",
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
            "Beberapa fitur atau layanan premium dapat ditagihkan melalui pemroses pembayaran kami, Stripe. Semua biaya tidak dapat dikembalikan kecuali diwajibkan oleh hukum.",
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
          heading: "Ketersediaan Layanan",
          content: [
            "Platform kami dibangun di atas arsitektur edge terdistribusi (Cloudflare Workers) yang dirancang untuk ketersediaan tinggi. Namun kami tidak menjamin waktu aktif 100%. Layanan dapat terhenti sementara karena pemeliharaan, pembaruan, atau faktor di luar kendali kami.",
          ],
        },
        {
          heading: "Penghentian",
          content: [
            "Kami dapat menangguhkan atau menghentikan akses Anda ke Polaris kapan saja jika terjadi pelanggaran ketentuan ini, penyalahgunaan platform, atau karena persyaratan hukum. Anda dapat menutup akun kapan saja melalui pengaturan.",
          ],
        },
        {
          heading: "Hubungi Kami",
          content: [
            "Jika ada pertanyaan mengenai Ketentuan Layanan ini, hubungi kami di support@polaris.health.",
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
            "• Pemrosesan AI: kami menggunakan Google Gemini untuk mengekstrak data terstruktur dari dokumen dan memberikan wawasan klinis. Data yang dikirim ke model AI diproses dengan aman.",
            "• Meningkatkan layanan: data yang diagregasi dan dianonimkan membantu kami mengoptimalkan kinerja platform dan pengalaman pengguna.",
            "• Kepatuhan: memenuhi persyaratan regulasi, termasuk pencatatan audit HIPAA.",
          ],
        },
        {
          heading: "Berbagi & Pengungkapan Data",
          content: [
            "Kami membatasi berbagi data hanya kepada:",
            "• Tim perawatan Anda: informasi dibagikan hanya dengan anggota Tim Pendukung dan klinisi yang Anda undang serta beri otorisasi.",
            "• Penyedia layanan: kami bekerja sama dengan pemroses pihak ketiga tepercaya (misalnya Cloudflare, Google, Stripe) yang terikat kontrak untuk melindungi PHI Anda.",
            "• Persyaratan hukum: kami dapat mengungkapkan informasi bila diwajibkan oleh hukum atau demi keselamatan pengguna.",
            "Kami tidak menjual informasi kesehatan pribadi Anda maupun membagikannya untuk tujuan pemasaran.",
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
          heading: "Hak & Pilihan Anda",
          content: [
            "Anda memiliki hak untuk:",
            "• Mengakses dan mengekspor data kesehatan Anda.",
            "• Memperbarui atau memperbaiki informasi pribadi Anda.",
            "• Mencabut akses anggota Tim Pendukung kapan pun.",
            "• Menghapus akun dan data terkait, sesuai dengan aturan retensi yang diwajibkan hukum.",
          ],
        },
        {
          heading: "Hubungi Kami",
          content: [
            "Untuk pertanyaan privasi atau permintaan hak data, hubungi Petugas Privasi kami di privacy@polaris.health.",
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
            'Platform kami menggunakan Kecerdasan Buatan tingkat lanjut (Google Gemini) untuk memproses dokumen medis. Meski kami berupaya akurat, model AI bisa saja salah ("halusinasi") atau salah menafsirkan data klinis yang kompleks.',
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
            "Polaris tidak dirancang untuk keadaan darurat. Kami tidak memantau platform untuk masalah medis mendesak. Jika mengalami keadaan darurat, segera hubungi layanan darurat setempat atau pergi ke unit gawat darurat terdekat.",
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
            "Dengan mengakses atau menggunakan Polaris, anda bersetuju untuk terikat dengan Terma Perkhidmatan ini. Polaris ialah platform pengurusan pesakit yang menyeluruh untuk menyelaras penjagaan, mengurus rekod kesihatan dan memudahkan kerjasama dengan pasukan sokongan. Jika anda tidak bersetuju dengan terma ini, anda tidak boleh menggunakan perkhidmatan ini.",
          ],
        },
        {
          heading: "Penggunaan Perkhidmatan",
          content: [
            "Anda bersetuju untuk menggunakan Polaris hanya bagi tujuan yang sah dan selaras dengan terma ini. Anda bertanggungjawab melindungi privasi Maklumat Kesihatan Terpelihara (PHI) dan menghormati hak ahli pasukan penjagaan anda.",
            "Platform ini menggunakan teknologi canggih, termasuk Google Gemini AI, untuk memproses dokumen dan memberikan pandangan. Dengan menggunakan ciri ini, anda mengakui bahawa kandungan yang dijana AI hanya untuk tujuan maklumat dan memerlukan pengesahan manusia.",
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
            "Sesetengah ciri atau perkhidmatan premium mungkin dibilkan melalui pemproses pembayaran kami, Stripe. Semua bayaran tidak akan dikembalikan kecuali diwajibkan oleh undang-undang.",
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
          heading: "Ketersediaan Perkhidmatan",
          content: [
            "Platform kami dibina di atas seni bina edge teragih (Cloudflare Workers) yang direka untuk ketersediaan tinggi. Walau bagaimanapun, kami tidak menjamin masa operasi 100%. Perkhidmatan mungkin tergendala sementara bagi tujuan penyelenggaraan, kemas kini atau faktor di luar kawalan kami.",
          ],
        },
        {
          heading: "Penamatan",
          content: [
            "Kami boleh menggantung atau menamatkan akses anda ke Polaris pada bila-bila masa kerana pelanggaran terma ini, penyalahgunaan platform atau keperluan undang-undang. Anda boleh menutup akaun bila-bila masa melalui tetapan.",
          ],
        },
        {
          heading: "Hubungi Kami",
          content: [
            "Jika anda mempunyai soalan mengenai Terma Perkhidmatan ini, sila hubungi kami di support@polaris.health.",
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
            "• Pemprosesan AI: kami menggunakan Google Gemini untuk mengekstrak data berstruktur daripada dokumen dan menawarkan pandangan klinikal. Data yang dihantar ke model AI diproses secara selamat.",
            "• Menambah baik perkhidmatan: data yang diagregat dan dianonimkan membantu mengoptimumkan prestasi platform serta pengalaman pengguna.",
            "• Pematuhan: memenuhi keperluan peraturan, termasuk log audit HIPAA.",
          ],
        },
        {
          heading: "Perkongsian & Pendedahan Data",
          content: [
            "Kami mengehadkan perkongsian data kepada:",
            "• Pasukan penjagaan anda: maklumat hanya dikongsi dengan ahli Pasukan Sokongan dan klinikal yang anda jemput serta beri kebenaran.",
            "• Penyedia perkhidmatan: kami menggunakan pemproses pihak ketiga yang dipercayai (contohnya Cloudflare, Google, Stripe) yang terikat kontrak untuk melindungi PHI anda.",
            "• Keperluan undang-undang: kami boleh mendedahkan maklumat jika dikehendaki undang-undang atau untuk melindungi keselamatan pengguna.",
            "Kami tidak menjual maklumat kesihatan peribadi anda atau berkongsi untuk tujuan pemasaran.",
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
          heading: "Hak & Pilihan Anda",
          content: [
            "Anda berhak untuk:",
            "• Mengakses dan mengeksport data kesihatan anda.",
            "• Mengemas kini atau membetulkan maklumat peribadi.",
            "• Menarik semula akses ahli Pasukan Sokongan pada bila-bila masa.",
            "• Memadam akaun serta data berkaitan, tertakluk kepada tempoh retensi yang diwajibkan undang-undang.",
          ],
        },
        {
          heading: "Hubungi Kami",
          content: [
            "Untuk pertanyaan privasi atau permintaan berkaitan data, hubungi Pegawai Privasi kami di privacy@polaris.health.",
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
            "Platform kami menggunakan Kecerdasan Buatan lanjutan (Google Gemini) untuk memproses dokumen perubatan. Walaupun kami berusaha memastikan ketepatan, model AI boleh melakukan kesilapan (“halusinasi”) atau tersalah tafsir data klinikal yang kompleks.",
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
            "Polaris tidak direka untuk penggunaan kecemasan. Kami tidak memantau platform untuk isu perubatan mendesak. Jika berlaku kecemasan, hubungi talian kecemasan tempatan atau pergi ke jabatan kecemasan terdekat dengan segera.",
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
            "เมื่อคุณเข้าถึงหรือใช้ Polaris ถือว่าคุณยอมรับข้อกำหนดการให้บริการนี้ Polaris เป็นแพลตฟอร์มบริหารจัดการผู้ป่วยแบบครบวงจรที่ช่วยประสานงานการดูแล จัดการเวชระเบียน และอำนวยความร่วมมือกับทีมสนับสนุน หากคุณไม่ยอมรับข้อกำหนดนี้ โปรดงดใช้บริการ",
          ],
        },
        {
          heading: "การใช้งานบริการ",
          content: [
            "คุณตกลงว่าจะใช้ Polaris เพื่อวัตถุประสงค์ที่ชอบด้วยกฎหมายเท่านั้น และเป็นไปตามข้อกำหนดนี้ คุณมีหน้าที่ปกป้องความเป็นส่วนตัวของข้อมูลสุขภาพที่ได้รับการคุ้มครอง (PHI) และเคารพสิทธิของสมาชิกทีมดูแล",
            "แพลตฟอร์มใช้เทคโนโลยีล้ำสมัย รวมถึง Google Gemini AI ในการประมวลผลเอกสารและสร้างข้อมูลเชิงลึก การใช้คุณสมบัติเหล่านี้ถือว่าคุณรับทราบว่าข้อมูลที่สร้างโดย AI มีไว้เพื่อการให้ข้อมูลและจำเป็นต้องได้รับการตรวจสอบโดยมนุษย์",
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
            "ฟีเจอร์หรือบริการระดับพรีเมียมบางรายการอาจเรียกเก็บผ่านผู้ประมวลผลการชำระเงิน Stripe ค่าธรรมเนียมทั้งหมดไม่สามารถขอคืนได้ เว้นแต่กฎหมายกำหนด",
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
          heading: "ความพร้อมใช้งานของบริการ",
          content: [
            "แพลตฟอร์มของเราสร้างบนสถาปัตยกรรม edge แบบกระจาย (Cloudflare Workers) เพื่อความพร้อมใช้งานสูง อย่างไรก็ตาม เราไม่รับประกันเวลาออนไลน์ 100% บริการอาจหยุดชั่วคราวเพื่อบำรุงรักษา อัปเดต หรือเหตุสุดวิสัย",
          ],
        },
        {
          heading: "การยุติการให้บริการ",
          content: [
            "เราสามารถระงับหรือยุติการเข้าถึง Polaris ของคุณได้ทุกเมื่อ หากคุณละเมิดข้อกำหนด ใช้งานแพลตฟอร์มในทางที่ผิด หรือเมื่อกฎหมายกำหนด คุณสามารถปิดบัญชีได้ทุกเมื่อในหน้าการตั้งค่า",
          ],
        },
        {
          heading: "ติดต่อเรา",
          content: [
            "หากมีข้อสงสัยเกี่ยวกับข้อกำหนดการให้บริการ โปรดติดต่อ support@polaris.health",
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
            "• ประมวลผลด้วย AI: ใช้ Google Gemini เพื่อดึงข้อมูลเชิงโครงสร้างจากเอกสารและให้ข้อมูลทางคลินิก ข้อมูลที่ส่งไปยังโมเดล AI จะถูกประมวลผลอย่างปลอดภัย",
            "• ปรับปรุงบริการ: ข้อมูลที่ถูกรวมและระบุตัวตนไม่ได้ช่วยให้เราปรับปรุงประสิทธิภาพและประสบการณ์ใช้งานแพลตฟอร์ม",
            "• การปฏิบัติตามกฎระเบียบ: รักษาบันทึกตรวจสอบตามข้อกำหนด HIPAA และข้อบังคับอื่น",
          ],
        },
        {
          heading: "การแบ่งปันและเปิดเผยข้อมูล",
          content: [
            "เราจำกัดการแบ่งปันข้อมูลอย่างเข้มงวด โดยเฉพาะ:",
            "• ทีมดูแลของคุณ: ข้อมูลจะแชร์เฉพาะกับสมาชิกทีมสนับสนุนและบุคลากรทางการแพทย์ที่คุณเชิญและอนุญาต",
            "• ผู้ให้บริการ: เราทำงานร่วมกับผู้ประมวลผลบุคคลที่สามที่เชื่อถือได้ (เช่น Cloudflare, Google, Stripe) ซึ่งมีข้อผูกพันตามสัญญาในการปกป้อง PHI",
            "• ข้อกำหนดทางกฎหมาย: หากกฎหมายบังคับหรือเพื่อปกป้องความปลอดภัยของผู้ใช้ เราอาจเปิดเผยข้อมูลได้",
            "เราจะไม่ขายข้อมูลสุขภาพส่วนบุคคลของคุณหรือแบ่งปันเพื่อการตลาด",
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
          heading: "สิทธิและตัวเลือกของคุณ",
          content: [
            "คุณมีสิทธิในการ:",
            "• เข้าถึงและดาวน์โหลดข้อมูลสุขภาพของคุณ",
            "• แก้ไขหรืออัปเดตข้อมูลส่วนบุคคล",
            "• ยกเลิกสิทธิ์การเข้าถึงของสมาชิกทีมสนับสนุนเมื่อใดก็ได้",
            "• ลบบัญชีและข้อมูลที่เกี่ยวข้อง ภายใต้ข้อกำหนดการเก็บรักษาตามกฎหมาย",
          ],
        },
        {
          heading: "ติดต่อเรา",
          content: [
            "สำหรับคำถามด้านความเป็นส่วนตัวหรือการใช้สิทธิข้อมูล โปรดติดต่อเจ้าหน้าที่ความเป็นส่วนตัวของเราที่ privacy@polaris.health",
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
            "แพลตฟอร์มของเราใช้ปัญญาประดิษฐ์ขั้นสูง (Google Gemini) เพื่อประมวลผลเอกสารทางการแพทย์ แม้เราจะพยายามรักษาความถูกต้อง แต่โมเดล AI อาจเกิดข้อผิดพลาด (“ภาพหลอน”) หรือแปลความข้อมูลที่ซับซ้อนได้ไม่ถูกต้อง",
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
            "Polaris ไม่ได้ออกแบบมาเพื่อใช้ในภาวะฉุกเฉิน เราไม่ได้ติดตามแพลตฟอร์มเพื่อปัญหาทางการแพทย์เร่งด่วน หากเกิดเหตุฉุกเฉิน โปรดโทรแจ้งบริการฉุกเฉินหรือไปที่ห้องฉุกเฉินใกล้บ้านทันที",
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
            "Khi truy cập hoặc sử dụng Polaris, bạn đồng ý bị ràng buộc bởi Điều Khoản Dịch Vụ này. Polaris là nền tảng quản lý bệnh nhân toàn diện giúp điều phối chăm sóc, quản lý hồ sơ sức khỏe và hỗ trợ làm việc với đội ngũ hỗ trợ. Nếu không đồng ý với các điều khoản này, bạn không được sử dụng dịch vụ.",
          ],
        },
        {
          heading: "Sử dụng dịch vụ",
          content: [
            "Bạn cam kết chỉ sử dụng Polaris cho các mục đích hợp pháp và tuân thủ điều khoản này. Bạn chịu trách nhiệm bảo vệ quyền riêng tư của Thông Tin Sức Khỏe Được Bảo Vệ (PHI) và tôn trọng quyền của các thành viên trong đội chăm sóc.",
            "Nền tảng sử dụng công nghệ tiên tiến, bao gồm Google Gemini AI, để xử lý tài liệu và cung cấp thông tin. Khi sử dụng các tính năng này, bạn thừa nhận rằng nội dung do AI tạo ra chỉ mang tính tham khảo và cần được con người xác minh.",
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
            "Một số tính năng hoặc dịch vụ cao cấp có thể được thanh toán thông qua nhà cung cấp Stripe. Mọi khoản phí đều không được hoàn lại trừ khi pháp luật yêu cầu.",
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
          heading: "Tính sẵn sàng của dịch vụ",
          content: [
            "Nền tảng của chúng tôi được xây dựng trên kiến trúc edge phân tán (Cloudflare Workers) để đảm bảo tính sẵn sàng cao. Tuy nhiên, chúng tôi không đảm bảo thời gian hoạt động 100%. Dịch vụ có thể bị gián đoạn tạm thời do bảo trì, cập nhật hoặc các yếu tố ngoài tầm kiểm soát.",
          ],
        },
        {
          heading: "Chấm dứt",
          content: [
            "Chúng tôi có thể đình chỉ hoặc chấm dứt quyền truy cập Polaris bất kỳ lúc nào nếu bạn vi phạm điều khoản, sử dụng sai mục đích nền tảng hoặc theo yêu cầu pháp lý. Bạn có thể đóng tài khoản bất cứ lúc nào trong phần cài đặt.",
          ],
        },
        {
          heading: "Liên hệ",
          content: [
            "Nếu có thắc mắc về Điều Khoản Dịch Vụ, vui lòng liên hệ support@polaris.health.",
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
            "• Xử lý bằng AI: sử dụng Google Gemini để trích xuất dữ liệu có cấu trúc từ tài liệu và cung cấp thông tin lâm sàng. Dữ liệu gửi đến mô hình AI được xử lý an toàn.",
            "• Cải thiện dịch vụ: dữ liệu tổng hợp và ẩn danh giúp tối ưu hóa hiệu năng nền tảng và trải nghiệm người dùng.",
            "• Tuân thủ quy định: đáp ứng yêu cầu pháp lý, bao gồm nhật ký kiểm tra HIPAA.",
          ],
        },
        {
          heading: "Chia sẻ & tiết lộ dữ liệu",
          content: [
            "Chúng tôi hạn chế nghiêm ngặt việc chia sẻ dữ liệu với:",
            "• Đội chăm sóc của bạn: thông tin chỉ được chia sẻ với các thành viên Đội Hỗ Trợ và bác sĩ mà bạn mời và cấp quyền.",
            "• Nhà cung cấp dịch vụ: chúng tôi hợp tác với các bên thứ ba đáng tin cậy (ví dụ Cloudflare, Google, Stripe) được ràng buộc hợp đồng để bảo vệ PHI.",
            "• Yêu cầu pháp lý: chúng tôi có thể tiết lộ thông tin nếu luật pháp yêu cầu hoặc để bảo vệ an toàn của người dùng.",
            "Chúng tôi không bán dữ liệu sức khỏe cá nhân của bạn và không chia sẻ cho mục đích tiếp thị.",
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
          heading: "Quyền và lựa chọn của bạn",
          content: [
            "Bạn có quyền:",
            "• Truy cập và xuất dữ liệu sức khỏe của mình.",
            "• Cập nhật hoặc chỉnh sửa thông tin cá nhân.",
            "• Thu hồi quyền truy cập của thành viên Đội Hỗ Trợ bất cứ lúc nào.",
            "• Xóa tài khoản và dữ liệu liên quan, tuân theo thời gian lưu trữ bắt buộc theo luật.",
          ],
        },
        {
          heading: "Liên hệ",
          content: [
            "Để đặt câu hỏi về quyền riêng tư hoặc thực thi quyền dữ liệu, vui lòng liên hệ Officer phụ trách bảo mật tại privacy@polaris.health.",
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
            "Nền tảng sử dụng Trí tuệ Nhân tạo tiên tiến (Google Gemini) để xử lý tài liệu y tế. Dù chúng tôi nỗ lực đảm bảo độ chính xác, mô hình AI có thể mắc lỗi (“ảo giác”) hoặc diễn giải sai dữ liệu lâm sàng phức tạp.",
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
            "Polaris không được thiết kế cho các tình huống khẩn cấp. Chúng tôi không giám sát nền tảng nhằm phát hiện vấn đề y tế cấp bách. Nếu gặp khẩn cấp, hãy gọi dịch vụ cấp cứu hoặc đến phòng cấp cứu gần nhất ngay lập tức.",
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
            "بدخولك إلى بولاريس أو استخدامك لها، فإنك توافق على الالتزام بهذه الشروط. بولاريس منصة شاملة لإدارة المرضى تساعد في تنسيق الرعاية، وإدارة السجلات الصحية، وتسهيل التعاون مع فرق الدعم. إذا لم توافق على هذه الشروط فلا يجوز لك استخدام الخدمة.",
          ],
        },
        {
          heading: "استخدام الخدمات",
          content: [
            "تلتزم باستخدام بولاريس لأغراض قانونية فقط ووفقاً لهذه الشروط. تقع عليك مسؤولية حماية خصوصية معلوماتك الصحية المحمية (PHI) واحترام حقوق أعضاء فريق الرعاية الخاص بك.",
            "تستخدم المنصة تقنيات متقدمة، بما في ذلك Google Gemini AI، لمعالجة المستندات واستخلاص الرؤى. باستخدام هذه الميزات فإنك تقر بأن المحتوى الذي تنتجه الذكاء الاصطناعي لأغراض معلوماتية فقط ويتطلب التحقق البشري.",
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
            "قد تُفرض رسوم على بعض الميزات أو الخدمات المميزة عبر معالج الدفع Stripe. جميع الرسوم غير قابلة للاسترداد إلا إذا تطلب القانون خلاف ذلك.",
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
          heading: "توفر الخدمة",
          content: [
            "بُنيت منصتنا على بنية طرفية موزعة (Cloudflare Workers) لتحقيق توفر عالٍ، إلا أننا لا نضمن وقت تشغيل بنسبة 100%. قد تنقطع الخدمة مؤقتاً لأعمال الصيانة أو التحديثات أو لأسباب خارج سيطرتنا.",
          ],
        },
        {
          heading: "إنهاء الخدمة",
          content: [
            "يجوز لنا تعليق أو إنهاء وصولك إلى بولاريس في أي وقت عند انتهاك الشروط، أو إساءة استخدام المنصة، أو استجابة لمتطلبات قانونية. يمكنك إغلاق حسابك في أي وقت من الإعدادات.",
          ],
        },
        {
          heading: "تواصل معنا",
          content: [
            "لأية استفسارات حول شروط الخدمة، يرجى التواصل عبر support@polaris.health.",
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
            "• المعالجة بالذكاء الاصطناعي: نستخدم Google Gemini لاستخراج بيانات منظمة من مستنداتك وتوفير رؤى سريرية، وتُعالج البيانات المرسلة إلى النماذج بأمان.",
            "• تحسين الخدمات: تساعد البيانات المجمعة والمجهولة الهوية في تحسين أداء المنصة وتجربة المستخدم.",
            "• الالتزام بالمتطلبات التنظيمية: بما في ذلك سجلات التدقيق المطلوبة من HIPAA.",
          ],
        },
        {
          heading: "مشاركة البيانات والإفصاح عنها",
          content: [
            "نقصر مشاركة البيانات على:",
            "• فريق رعايتك: لا تُشارك المعلومات إلا مع أعضاء فريق الدعم والأطباء الذين تدعوهم وتمنحهم الإذن.",
            "• مزودي الخدمات: نعتمد على جهات موثوقة مثل Cloudflare وGoogle وStripe المُلزمين تعاقدياً بحماية معلوماتك الصحية.",
            "• المتطلبات القانونية: قد نُفصح عن المعلومات إذا أوجب القانون ذلك أو لحماية سلامة المستخدمين.",
            "نحن لا نبيع بياناتك الصحية الشخصية ولا نشاركها لأغراض تسويقية.",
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
          heading: "حقوقك وخياراتك",
          content: [
            "يحق لك:",
            "• الوصول إلى بياناتك الصحية وتصديرها.",
            "• تحديث معلوماتك الشخصية أو تصحيحها.",
            "• إلغاء صلاحيات أعضاء فريق الدعم في أي وقت.",
            "• حذف حسابك والبيانات المرتبطة به، مع الالتزام بفترات الاحتفاظ القانونية.",
          ],
        },
        {
          heading: "تواصل معنا",
          content: [
            "للاستفسارات المتعلقة بالخصوصية أو لممارسة حقوقك، راسل مسؤول الخصوصية لدينا عبر privacy@polaris.health.",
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
            "تستخدم منصتنا ذكاءً اصطناعياً متقدماً (Google Gemini) لمعالجة المستندات الطبية، ومع ذلك قد تُخطئ النماذج أو تسئ تفسير بيانات سريرية معقدة.",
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
            "لم تُصمم بولاريس للتعامل مع الحالات الطارئة. لا نراقب المنصة بحثاً عن مشكلات طبية عاجلة. إذا واجهت حالة طبية طارئة فاتصل فوراً بخدمات الطوارئ أو توجّه إلى أقرب قسم إسعاف.",
          ],
        },
        {
          heading: "استشر طبيبك",
          content: [
            "اطلب دوماً نصيحة طبيبك أو مقدم رعاية صحية مؤهل لأي استفسار مرضي. لا تتجاهل أو تؤخر الحصول على المشورة الطبية المهنية بسبب ما تقرأه على بولاريس.",
          ],
        },
      ],
    },
  },
} satisfies Record<LanguageCode, LegalDocumentsContent>;
