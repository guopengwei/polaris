import { MEDICATION_RECONCILIATION_PROMPT_CONSTRAINTS } from "~/lib/clinical/medication-reconciliation";
import {
  getRolePersona,
  isCaregiverRole,
  type UserRole,
} from "~/lib/constants/roles";
import { getIntlLocaleTag } from "~/lib/i18n/intl";
import type { LanguageCode } from "~/lib/i18n/types";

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
 * Maps language codes to localized prompts while preserving only immutable identifiers.
 */
export type AssistantSuggestion = {
  id: string;
  category: "care" | "treatment" | "logistics" | "education";
  title: string;
  prompt: string;
};

type MultilingualPrompts = {
  [K in string]: {
    languageInstruction: string;
    pleaseRespondIn: string;
    educationalDisclaimer: string;
    consultProviderDisclaimer: string;
    dynamicSuggestions?: {
      biomarkerFlaggedTitleTemplate: string;
      biomarkerFlaggedPromptTemplate: string;
      upcomingMilestoneTitle: string;
      upcomingMilestonePromptTemplate: string;
    };
    welcomeMessagePatient?: string;
    welcomeMessageCaregiver?: string;
    welcomeMessageAdmin?: string;
    suggestionsPatient?: AssistantSuggestion[];
    suggestionsCaregiver?: AssistantSuggestion[];
  };
};
/**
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
    dynamicSuggestions: {
      biomarkerFlaggedTitleTemplate: "{biomarker} is flagged",
      biomarkerFlaggedPromptTemplate:
        "Explain why my {biomarker} reading appears flagged and how I should follow up.",
      upcomingMilestoneTitle: "Upcoming milestone",
      upcomingMilestonePromptTemplate:
        "Help me get ready for the upcoming {eventTitle} on {date}.",
    },
  },
  es: {
    languageInstruction: "Por favor responde en español.",
    pleaseRespondIn: "Por favor responde en español.",
    educationalDisclaimer:
      "Esta información es solo para fines educativos y no reemplaza el consejo médico profesional.",
    consultProviderDisclaimer:
      "Siempre consulte a su proveedor de atención médica para decisiones médicas.",
    dynamicSuggestions: {
      biomarkerFlaggedTitleTemplate: "{biomarker} está marcado",
      biomarkerFlaggedPromptTemplate:
        "Explica por qué mi resultado de {biomarker} aparece marcado y cómo debo hacer el seguimiento.",
      upcomingMilestoneTitle: "Próximo hito",
      upcomingMilestonePromptTemplate:
        "Ayúdame a prepararme para el próximo {eventTitle} el {date}.",
    },
    welcomeMessagePatient: `¡Hola! Soy tu asistente de Polaris.

Puedo resumir documentos, prepararte para tus citas y mantener al día a tu equipo de atención médica.
Pregúntame cualquier cosa: mantendré este espacio actualizado (última actualización: {date}).`,
    welcomeMessageCaregiver: `¡Hola! Soy el asistente de Polaris que apoya tu labor como miembro del equipo de apoyo.

Puedo ayudarte a monitorear el estado de salud de {patientName}, preparar citas y coordinar la atención.
No dudes en preguntar sobre cambios recientes, necesidades próximas o métricas de salud específicas (última actualización: {date}).`,
    welcomeMessageAdmin: `Asistente de administración listo.

Puedo ayudar con las operaciones del sistema, la gestión de usuarios y el análisis de datos.
¿Qué te gustaría revisar? (última actualización: {date})`,
    suggestionsPatient: [
      {
        id: "care-digest",
        category: "care",
        title: "Resumir el plan de cuidados de hoy",
        prompt:
          "Dame un resumen conciso del plan de cuidados de hoy y cualquier novedad que deba saber.",
      },
      {
        id: "logistics-prep",
        category: "logistics",
        title: "Preparar la próxima cita",
        prompt:
          "¿Qué debo preparar y llevar para mi próxima cita basándome en las notas recientes?",
      },
      {
        id: "education-drug",
        category: "education",
        title: "Descripción de medicamentos",
        prompt:
          "Explícame los principales efectos secundarios y precauciones de mis medicamentos actuales.",
      },
      {
        id: "symptom-tracking",
        category: "care",
        title: "Seguimiento de síntomas",
        prompt:
          "Ayúdame a entender los síntomas que he estado experimentando y a qué debo estar atento.",
      },
    ],
    suggestionsCaregiver: [
      {
        id: "status-update",
        category: "care",
        title: "Obtener actualización de estado",
        prompt:
          "Proporciona un resumen de los cambios recientes en el estado de salud, incluyendo cualquier tendencia preocupante.",
      },
      {
        id: "appointment-prep",
        category: "logistics",
        title: "Preparar para la cita",
        prompt:
          "¿Qué deberíamos discutir con el médico basándonos en los síntomas y resultados de pruebas recientes?",
      },
      {
        id: "medication-review",
        category: "treatment",
        title: "Revisar medicamentos",
        prompt:
          "Resume los medicamentos actuales, cualquier efecto secundario reportado y los patrones de adherencia.",
      },
      {
        id: "symptom-analysis",
        category: "care",
        title: "Analizar síntomas",
        prompt:
          "¿Qué patrones ves en los síntomas reportados recientemente? ¿Alguna recomendación?",
      },
    ],
  },
  fr: {
    languageInstruction: "Veuillez répondre en français.",
    pleaseRespondIn: "Veuillez répondre en français.",
    educationalDisclaimer:
      "Ces informations sont à des fins éducatives uniquement et ne remplacent pas les conseils médicaux professionnels.",
    consultProviderDisclaimer:
      "Consultez toujours votre professionnel de santé pour les décisions médicales.",
    dynamicSuggestions: {
      biomarkerFlaggedTitleTemplate: "{biomarker} est signalé",
      biomarkerFlaggedPromptTemplate:
        "Expliquez pourquoi ma valeur de {biomarker} semble signalée et comment je devrais assurer le suivi.",
      upcomingMilestoneTitle: "Prochain jalon",
      upcomingMilestonePromptTemplate:
        "Aidez-moi à me préparer pour le prochain {eventTitle} le {date}.",
    },
    welcomeMessagePatient: `Bonjour ! Je suis votre assistant Polaris.

Je peux résumer des documents, vous préparer à vos rendez-vous et tenir votre équipe de soins informée.
Posez-moi n'importe quelle question — je tiendrai cet espace à jour (dernière mise à jour le {date}).`,
    welcomeMessageCaregiver: `Bonjour ! Je suis l'assistant Polaris qui vous accompagne dans votre rôle d'aidant.

Je peux vous aider à suivre l'état de santé de {patientName}, à préparer les rendez-vous et à coordonner les soins.
N'hésitez pas à m'interroger sur les changements récents, les besoins à venir ou des indicateurs de santé spécifiques (dernière mise à jour le {date}).`,
    welcomeMessageAdmin: `Assistant administrateur prêt.

Je peux vous aider pour les opérations système, la gestion des utilisateurs et l'analyse des données.
Que souhaitez-vous examiner ? (dernière mise à jour le {date})`,
    suggestionsPatient: [
      {
        id: "care-digest",
        category: "care",
        title: "Résumer le plan de soins d'aujourd'hui",
        prompt:
          "Donnez-moi un résumé concis du plan de soins d'aujourd'hui et de tout ce que je devrais savoir de nouveau.",
      },
      {
        id: "logistics-prep",
        category: "logistics",
        title: "Préparer le prochain rendez-vous",
        prompt:
          "Que dois-je préparer et apporter pour mon prochain rendez-vous d'après les notes récentes ?",
      },
      {
        id: "education-drug",
        category: "education",
        title: "Aperçu des médicaments",
        prompt:
          "Expliquez-moi les principaux effets secondaires et les points de vigilance pour mes médicaments actuels.",
      },
      {
        id: "symptom-tracking",
        category: "care",
        title: "Suivre les symptômes",
        prompt:
          "Aidez-moi à comprendre les symptômes que j'ai ressentis et ce qu'il faut surveiller.",
      },
    ],
    suggestionsCaregiver: [
      {
        id: "status-update",
        category: "care",
        title: "Obtenir une mise à jour du statut",
        prompt:
          "Fournissez un résumé des changements récents de l'état de santé, y compris toute tendance préoccupante.",
      },
      {
        id: "appointment-prep",
        category: "logistics",
        title: "Préparer le rendez-vous",
        prompt:
          "Que devrions-nous discuter avec le médecin d'après les symptômes et les résultats d'examens récents ?",
      },
      {
        id: "medication-review",
        category: "treatment",
        title: "Réviser les médicaments",
        prompt:
          "Résumez les médicaments actuels, les effets secondaires signalés et les habitudes de prise.",
      },
      {
        id: "symptom-analysis",
        category: "care",
        title: "Analyser les symptômes",
        prompt:
          "Quels schémas voyez-vous dans les symptômes signalés récemment ? Des recommandations ?",
      },
    ],
  },
  de: {
    languageInstruction: "Bitte antworten Sie auf Deutsch.",
    pleaseRespondIn: "Bitte antworten Sie auf Deutsch.",
    educationalDisclaimer:
      "Diese Informationen dienen nur Bildungszwecken und ersetzen keine professionellen medizinischen Ratschläge.",
    consultProviderDisclaimer:
      "Konsultieren Sie immer Ihren Gesundheitsdienstleister für medizinische Entscheidungen.",
    dynamicSuggestions: {
      biomarkerFlaggedTitleTemplate: "{biomarker} ist auffällig",
      biomarkerFlaggedPromptTemplate:
        "Erkläre, warum mein {biomarker}-Wert als auffällig markiert ist und wie ich nachfassen sollte.",
      upcomingMilestoneTitle: "Bevorstehender Meilenstein",
      upcomingMilestonePromptTemplate:
        "Hilf mir, mich auf den bevorstehenden {eventTitle} am {date} vorzubereiten.",
    },
    welcomeMessagePatient: `Hallo! Ich bin Ihr Polaris-Assistent.

Ich kann Dokumente zusammenfassen, Sie auf Termine vorbereiten und Ihr Pflegeteam auf dem Laufenden halten.
Fragen Sie mich alles – ich werde diesen Bereich aktuell halten (zuletzt aktualisiert am {date}).`,
    welcomeMessageCaregiver: `Hallo! Ich bin der Polaris-Assistent, der Sie in Ihrer Rolle als Pflegeperson unterstützt.

Ich kann Ihnen helfen, den Gesundheitszustand von {patientName} zu überwachen, Termine vorzubereiten und die Pflege zu koordinieren.
Fragen Sie gerne nach aktuellen Änderungen, anstehenden Bedürfnissen oder spezifischen Gesundheitswerten (zuletzt aktualisiert am {date}).`,
    welcomeMessageAdmin: `Admin-Assistent bereit.

Ich kann bei Systemvorgängen, Benutzerverwaltung und Datenanalyse helfen.
Was möchten Sie überprüfen? (zuletzt aktualisiert am {date})`,
    suggestionsPatient: [
      {
        id: "care-digest",
        category: "care",
        title: "Heutigen Pflegeplan zusammenfassen",
        prompt:
          "Geben Sie mir eine prägnante Zusammenfassung des heutigen Pflegeplans und alles Neue, das ich wissen sollte.",
      },
      {
        id: "logistics-prep",
        category: "logistics",
        title: "Nächsten Termin vorbereiten",
        prompt:
          "Was sollte ich basierend auf den aktuellen Notizen für meinen nächsten Termin vorbereiten und mitbringen?",
      },
      {
        id: "education-drug",
        category: "education",
        title: "Medikamentenübersicht",
        prompt:
          "Erklären Sie mir die wichtigsten Nebenwirkungen und worauf ich bei meinen aktuellen Medikamenten achten muss.",
      },
      {
        id: "symptom-tracking",
        category: "care",
        title: "Symptome verfolgen",
        prompt:
          "Helfen Sie mir, die Symptome zu verstehen, die ich erlebt habe, und worauf ich achten sollte.",
      },
    ],
    suggestionsCaregiver: [
      {
        id: "status-update",
        category: "care",
        title: "Status-Update erhalten",
        prompt:
          "Geben Sie eine Zusammenfassung der jüngsten Änderungen des Gesundheitszustands, einschließlich besorgniserregender Trends.",
      },
      {
        id: "appointment-prep",
        category: "logistics",
        title: "Termin vorbereiten",
        prompt:
          "Was sollten wir basierend auf aktuellen Symptomen und Testergebnissen mit dem Arzt besprechen?",
      },
      {
        id: "medication-review",
        category: "treatment",
        title: "Medikamente überprüfen",
        prompt:
          "Fassen Sie die aktuellen Medikamente, gemeldete Nebenwirkungen und Einnahmemuster zusammen.",
      },
      {
        id: "symptom-analysis",
        category: "care",
        title: "Symptome analysieren",
        prompt:
          "Welche Muster sehen Sie bei den kürzlich gemeldeten Symptomen? Irgendwelche Empfehlungen?",
      },
    ],
  },
  zh: {
    languageInstruction: "请用中文回复。",
    pleaseRespondIn: "请用中文回复。",
    educationalDisclaimer: "此信息仅供教育目的，不能替代专业医疗建议。",
    consultProviderDisclaimer: "在做医疗决定时，请务必咨询您的医疗服务提供者。",
    dynamicSuggestions: {
      biomarkerFlaggedTitleTemplate: "{biomarker} 被标记",
      biomarkerFlaggedPromptTemplate:
        "请解释为什么我的 {biomarker} 结果似乎被标记，以及我应该如何跟进。",
      upcomingMilestoneTitle: "即将到来的里程碑",
      upcomingMilestonePromptTemplate:
        "请帮助我为 {date} 的即将到来的 {eventTitle} 做准备。",
    },
    welcomeMessagePatient: `你好！我是你的 Polaris 助手。

我可以总结文档、为你做就诊准备，并让你的护理团队随时了解最新情况。
你可以向我提问任何问题——我会保持这个空间的更新（最后刷新于 {date}）。`,
    welcomeMessageCaregiver: `你好！我是支持你照护者角色的 Polaris 助手。

我可以帮助你监测 {patientName} 的健康状况，准备预约，并协调护理工作。
随时询问有关最近的变化、即将到来的需求或特定的健康指标（最后更新于 {date}）。`,
    welcomeMessageAdmin: `管理员助手已就绪。

我可以协助系统运营、用户管理和数据分析。
你想查看什么？（最后更新于 {date}）`,
    suggestionsPatient: [
      {
        id: "care-digest",
        category: "care",
        title: "总结今日护理计划",
        prompt: "请简要总结我今天的护理计划，以及我需要了解的任何新信息。",
      },
      {
        id: "logistics-prep",
        category: "logistics",
        title: "准备下次预约",
        prompt: "根据最近的记录，我下次预约需要准备和携带什么？",
      },
      {
        id: "education-drug",
        category: "education",
        title: "药物概览",
        prompt: "请向我介绍我目前所用药物的主要副作用和注意事项。",
      },
      {
        id: "symptom-tracking",
        category: "care",
        title: "追踪症状",
        prompt: "帮助我了解我一直经历的症状以及需要注意什么。",
      },
    ],
    suggestionsCaregiver: [
      {
        id: "status-update",
        category: "care",
        title: "获取状态更新",
        prompt: "提供近期健康状况变化的摘要，包括任何令人担忧的趋势。",
      },
      {
        id: "appointment-prep",
        category: "logistics",
        title: "为预约做准备",
        prompt: "根据最近的症状和检查结果，我们应该与医生讨论什么？",
      },
      {
        id: "medication-review",
        category: "treatment",
        title: "审查药物",
        prompt: "总结目前的药物、任何报告的副作用和用药习惯。",
      },
      {
        id: "symptom-analysis",
        category: "care",
        title: "分析症状",
        prompt: "你从最近报告的症状中看到了什么模式？有什么建议吗？",
      },
    ],
  },
  "zh-Hant": {
    languageInstruction: "請用中文回覆。",
    pleaseRespondIn: "請用中文回覆。",
    educationalDisclaimer: "此資訊僅供教育目的，不能替代專業醫療建議。",
    consultProviderDisclaimer: "在做醫療決定時，請務必諮詢您的醫療服務提供者。",
    dynamicSuggestions: {
      biomarkerFlaggedTitleTemplate: "{biomarker} 被標記",
      biomarkerFlaggedPromptTemplate:
        "請解釋為什麼我的 {biomarker} 結果似乎被標記，以及我應該如何跟進。",
      upcomingMilestoneTitle: "即將到來的里程碑",
      upcomingMilestonePromptTemplate:
        "請幫助我為 {date} 的即將到來的 {eventTitle} 做準備。",
    },
    welcomeMessagePatient: `你好！我是你的 Polaris 助手。

我可以總結文檔、為你做就診準備，並讓你的護理團隊隨時了解最新情況。
你可以向我提問任何問題——我會保持這個空間的更新（最後刷新於 {date}）。`,
    welcomeMessageCaregiver: `你好！我是支持你照護者角色的 Polaris 助手。

我可以幫助你監測 {patientName} 的健康狀況，準備預約，並協調護理工作。
隨時詢問有關最近的變化、即將到來的需求或特定的健康指標（最後更新於 {date}）。`,
    welcomeMessageAdmin: `管理員助手已就緒。

我可以協助系統運營、用戶管理和數據分析。
你想查看什麼？（最後更新於 {date}）`,
    suggestionsPatient: [
      {
        id: "care-digest",
        category: "care",
        title: "總結今日護理計劃",
        prompt: "請簡要總結我今天的護理計劃，以及我需要了解的任何新資訊。",
      },
      {
        id: "logistics-prep",
        category: "logistics",
        title: "準備下次預約",
        prompt: "根據最近的記錄，我下次預約需要準備和攜帶什麼？",
      },
      {
        id: "education-drug",
        category: "education",
        title: "藥物概覽",
        prompt: "請向我介紹我目前所用藥物的主要副作用和注意事項。",
      },
      {
        id: "symptom-tracking",
        category: "care",
        title: "追蹤症狀",
        prompt: "幫助我了解我一直經歷的症狀以及需要注意什麼。",
      },
    ],
    suggestionsCaregiver: [
      {
        id: "status-update",
        category: "care",
        title: "獲取狀態更新",
        prompt: "提供近期健康狀況變化的摘要，包括任何令人擔憂的趨勢。",
      },
      {
        id: "appointment-prep",
        category: "logistics",
        title: "為預約做準備",
        prompt: "根據最近的症狀和檢查結果，我們應該與醫生討論什麼？",
      },
      {
        id: "medication-review",
        category: "treatment",
        title: "審查藥物",
        prompt: "總結目前的藥物、任何報告的副作用和用藥習慣。",
      },
      {
        id: "symptom-analysis",
        category: "care",
        title: "分析症狀",
        prompt: "你從最近報告的症狀中看到了什麼模式？有什麼建議嗎？",
      },
    ],
  },
  ja: {
    languageInstruction: "日本語で回答してください。",
    pleaseRespondIn: "日本語で回答してください。",
    educationalDisclaimer:
      "この情報は教育目的のみであり、専門的な医学的アドバイスに代わるものではありません。",
    consultProviderDisclaimer:
      "医療上の決定については、必ず医療提供者にご相談ください。",
    dynamicSuggestions: {
      biomarkerFlaggedTitleTemplate: "{biomarker} が異常として検出されました",
      biomarkerFlaggedPromptTemplate:
        "{biomarker} の値が異常として表示されている理由と、どのようにフォローアップすべきかを説明してください。",
      upcomingMilestoneTitle: "今後のマイルストーン",
      upcomingMilestonePromptTemplate:
        "{date} の {eventTitle} に向けて準備するのを手伝ってください。",
    },
    welcomeMessagePatient: `こんにちは！私はあなたのPolarisアシスタントです。

ドキュメントの要約、診察の準備、ケアチームへの最新情報の共有をお手伝いします。
何でも聞いてください。このスペースは常に最新の状態に保たれます（最終更新：{date}）。`,
    welcomeMessageCaregiver: `こんにちは！ケアギバーとしてのあなたの役割をサポートするPolarisアシスタントです。

{patientName}さんの健康状態のモニタリング、診察の準備、ケアの調整をお手伝いします。
最近の変化、今後の予定、特定の健康指標などについてお気軽にお尋ねください（最終更新：{date}）。`,
    welcomeMessageAdmin: `管理者アシスタントの準備ができました。

システムの運用、ユーザー管理、データ分析のお手伝いができます。
何を確認されますか？（最終更新：{date}）`,
    suggestionsPatient: [
      {
        id: "care-digest",
        category: "care",
        title: "今日のケアプランを要約する",
        prompt:
          "今日のケアプランの簡潔な要約と、新しく知っておくべきことを教えてください。",
      },
      {
        id: "logistics-prep",
        category: "logistics",
        title: "次回の診察の準備",
        prompt:
          "最近のメモに基づいて、次回の診察のために準備すべきことや持参すべきものは何ですか？",
      },
      {
        id: "education-drug",
        category: "education",
        title: "薬の概要",
        prompt: "現在服用している薬の主な副作用と注意点を説明してください。",
      },
      {
        id: "symptom-tracking",
        category: "care",
        title: "症状の追跡",
        prompt:
          "最近感じている症状の理解を助け、何に注意すべきか教えてください。",
      },
    ],
    suggestionsCaregiver: [
      {
        id: "status-update",
        category: "care",
        title: "状態の更新を確認する",
        prompt:
          "懸念される傾向を含め、最近の健康状態の変化の要約を提供してください。",
      },
      {
        id: "appointment-prep",
        category: "logistics",
        title: "診察の準備",
        prompt:
          "最近の症状や検査結果に基づいて、医師と何を話し合うべきですか？",
      },
      {
        id: "medication-review",
        category: "treatment",
        title: "薬の確認",
        prompt:
          "現在の薬、報告されている副作用、服薬パターンを要約してください。",
      },
      {
        id: "symptom-analysis",
        category: "care",
        title: "症状の分析",
        prompt:
          "最近報告された症状にどのようなパターンが見られますか？推奨事項はありますか？",
      },
    ],
  },
  ko: {
    languageInstruction: "한국어로 답변해 주세요.",
    pleaseRespondIn: "한국어로 답변해 주세요.",
    educationalDisclaimer:
      "이 정보는 교육 목적일 뿐이며 전문적인 의료 조언을 대체할 수 없습니다.",
    consultProviderDisclaimer:
      "의료 결정에 대해서는 항상 의료 서비스 제공자와 상담하십시오.",
    dynamicSuggestions: {
      biomarkerFlaggedTitleTemplate: "{biomarker} 수치가 이상으로 표시됨",
      biomarkerFlaggedPromptTemplate:
        "{biomarker} 수치가 이상으로 표시되는 이유와 어떻게 후속 조치를 해야 하는지 설명해 주세요.",
      upcomingMilestoneTitle: "다가오는 마일스톤",
      upcomingMilestonePromptTemplate:
        "{date}에 예정된 {eventTitle}를 준비할 수 있도록 도와주세요.",
    },
    welcomeMessagePatient: `안녕하세요! 저는 당신의 Polaris 어시스턴트입니다.

문서 요약, 진료 준비, 케어 팀과의 정보 공유를 도와드릴 수 있습니다.
무엇이든 물어보세요. 이 공간은 항상 최신 상태로 유지됩니다(최근 업데이트: {date}).`,
    welcomeMessageCaregiver: `안녕하세요! 보호자로서의 역할을 지원하는 Polaris 어시스턴트입니다.

{patientName}님의 건강 상태 모니터링, 진료 준비, 케어 조정을 도와드릴 수 있습니다.
최근의 변화, 향후 필요 사항 또는 특정 건강 지표에 대해 자유롭게 문의해 주세요(최근 업데이트: {date}).`,
    welcomeMessageAdmin: `관리자 어시스턴트가 준비되었습니다.

시스템 운영, 사용자 관리 및 데이터 분석을 도와드릴 수 있습니다.
무엇을 검토하시겠습니까? (최근 업데이트: {date})`,
    suggestionsPatient: [
      {
        id: "care-digest",
        category: "care",
        title: "오늘의 케어 플랜 요약",
        prompt:
          "오늘의 케어 플랜 요약과 새로 알아야 할 사항을 간략하게 알려주세요.",
      },
      {
        id: "logistics-prep",
        category: "logistics",
        title: "다음 진료 준비",
        prompt:
          "최근 기록을 바탕으로 다음 진료를 위해 무엇을 준비하고 가져가야 하나요?",
      },
      {
        id: "education-drug",
        category: "education",
        title: "약물 개요",
        prompt:
          "현재 복용 중인 약물의 주요 부작용과 주의 사항을 설명해 주세요.",
      },
      {
        id: "symptom-tracking",
        category: "care",
        title: "증상 추적",
        prompt:
          "최근 겪고 있는 증상들을 이해하고 무엇을 주의 깊게 살펴봐야 하는지 도와주세요.",
      },
    ],
    suggestionsCaregiver: [
      {
        id: "status-update",
        category: "care",
        title: "상태 업데이트 받기",
        prompt:
          "우려되는 경향을 포함하여 최근 건강 상태 변화에 대한 요약을 제공해 주세요.",
      },
      {
        id: "appointment-prep",
        category: "logistics",
        title: "진료 준비",
        prompt:
          "최근 증상과 검사 결과를 바탕으로 의사와 무엇을 논의해야 할까요?",
      },
      {
        id: "medication-review",
        category: "treatment",
        title: "약물 검토",
        prompt: "현재 복용 약물, 보고된 부작용 및 복약 패턴을 요약해 주세요.",
      },
      {
        id: "symptom-analysis",
        category: "care",
        title: "증상 분석",
        prompt:
          "최근 보고된 증상에서 어떤 패턴이 보이나요? 권장 사항이 있습니까?",
      },
    ],
  },
  id: {
    languageInstruction: "Silakan balas dalam bahasa Indonesia.",
    pleaseRespondIn: "Silakan balas dalam bahasa Indonesia.",
    educationalDisclaimer:
      "Informasi ini hanya untuk tujuan pendidikan dan tidak menggantikan saran medis profesional.",
    consultProviderDisclaimer:
      "Selalu berkonsultasi dengan penyedia layanan kesehatan Anda untuk keputusan medis.",
    dynamicSuggestions: {
      biomarkerFlaggedTitleTemplate: "{biomarker} ditandai",
      biomarkerFlaggedPromptTemplate:
        "Jelaskan mengapa hasil {biomarker} saya tampak ditandai dan bagaimana saya harus menindaklanjuti.",
      upcomingMilestoneTitle: "Tonggak berikutnya",
      upcomingMilestonePromptTemplate:
        "Bantu saya bersiap untuk {eventTitle} yang akan datang pada {date}.",
    },
    welcomeMessagePatient: `Halo! Saya asisten Polaris Anda.

Saya dapat merangkum dokumen, membantu persiapan janji temu, dan menjaga tim perawatan Anda tetap terinformasi.
Tanyakan apa saja—saya akan terus memperbarui ruang ini (terakhir diperbarui pada {date}).`,
    welcomeMessageCaregiver: `Halo! Saya asisten Polaris yang mendukung peran Anda sebagai pendamping.

Saya dapat membantu memantau status kesehatan {patientName}, mempersiapkan janji temu, dan mengoordinasikan perawatan.
Jangan ragu untuk bertanya tentang perubahan terbaru, kebutuhan mendatang, atau metrik kesehatan tertentu (terakhir diperbarui pada {date}).`,
    welcomeMessageAdmin: `Asisten admin siap.

Saya dapat membantu dengan operasional sistem, manajemen pengguna, dan analisis data.
Apa yang ingin Anda tinjau? (terakhir diperbarui pada {date})`,
    suggestionsPatient: [
      {
        id: "care-digest",
        category: "care",
        title: "Rangkum rencana perawatan hari ini",
        prompt:
          "Berikan rangkuman singkat tentang rencana perawatan hari ini dan hal baru yang perlu saya ketahui.",
      },
      {
        id: "logistics-prep",
        category: "logistics",
        title: "Persiapan janji temu berikutnya",
        prompt:
          "Apa yang harus saya siapkan dan bawa untuk janji temu berikutnya berdasarkan catatan terbaru?",
      },
      {
        id: "education-drug",
        category: "education",
        title: "Ikhtisar obat",
        prompt:
          "Jelaskan efek samping utama dan hal yang perlu diwaspadai untuk obat-obatan saya saat ini.",
      },
      {
        id: "symptom-tracking",
        category: "care",
        title: "Lacak gejala",
        prompt:
          "Bantu saya memahami gejala yang saya alami dan apa yang perlu diawasi.",
      },
    ],
    suggestionsCaregiver: [
      {
        id: "status-update",
        category: "care",
        title: "Dapatkan pembaruan status",
        prompt:
          "Berikan rangkuman perubahan terbaru dalam status kesehatan, termasuk tren yang mengkhawatirkan.",
      },
      {
        id: "appointment-prep",
        category: "logistics",
        title: "Persiapan janji temu",
        prompt:
          "Apa yang harus kita diskusikan dengan dokter berdasarkan gejala dan hasil tes terbaru?",
      },
      {
        id: "medication-review",
        category: "treatment",
        title: "Tinjau obat-obatan",
        prompt:
          "Rangkum obat-obatan saat ini, efek samping yang dilaporkan, dan pola kepatuhan.",
      },
      {
        id: "symptom-analysis",
        category: "care",
        title: "Analisis gejala",
        prompt:
          "Pola apa yang Anda lihat dalam gejala yang dilaporkan baru-baru ini? Ada rekomendasi?",
      },
    ],
  },
  ms: {
    languageInstruction: "Sila jawab dalam bahasa Melayu.",
    pleaseRespondIn: "Sila jawab dalam bahasa Melayu.",
    educationalDisclaimer:
      "Maklumat ini hanya untuk tujuan pendidikan dan tidak menggantikan nasihat perubatan profesional.",
    consultProviderDisclaimer:
      "Sentiasa berunding dengan penyedia penjagaan kesihatan anda untuk keputusan perubatan.",
    dynamicSuggestions: {
      biomarkerFlaggedTitleTemplate: "{biomarker} ditandakan",
      biomarkerFlaggedPromptTemplate:
        "Terangkan mengapa bacaan {biomarker} saya kelihatan ditandakan dan bagaimana saya perlu membuat susulan.",
      upcomingMilestoneTitle: "Pencapaian akan datang",
      upcomingMilestonePromptTemplate:
        "Bantu saya bersedia untuk {eventTitle} yang akan datang pada {date}.",
    },
    welcomeMessagePatient: `Hai! Saya pembantu Polaris anda.

Saya boleh meringkaskan dokumen, membantu persediaan janji temu, dan memastikan pasukan penjagaan anda mendapat maklumat terkini.
Tanya saya apa-apa sahaja—saya akan sentiasa mengemas kini ruang ini (terakhir dikemas kini pada {date}).`,
    welcomeMessageCaregiver: `Hai! Saya pembantu Polaris yang menyokong peranan anda sebagai penjaga.

Saya boleh membantu memantau status kesihatan {patientName}, menyediakan janji temu, dan menyelaraskan penjagaan.
Jangan ragu untuk bertanya tentang perubahan terkini, keperluan akan datang, atau metrik kesihatan tertentu (terakhir dikemas kini pada {date}).`,
    welcomeMessageAdmin: `Pembantu admin sedia.

Saya boleh membantu dengan operasi sistem, pengurusan pengguna, dan analisis data.
Apakah yang ingin anda semak? (terakhir dikemas kini pada {date})`,
    suggestionsPatient: [
      {
        id: "care-digest",
        category: "care",
        title: "Ringkaskan pelan penjagaan hari ini",
        prompt:
          "Berikan saya ringkasan padat tentang pelan penjagaan hari ini dan sebarang perkara baharu yang perlu saya ketahui.",
      },
      {
        id: "logistics-prep",
        category: "logistics",
        title: "Persediaan untuk janji temu seterusnya",
        prompt:
          "Apakah yang perlu saya sediakan dan bawa untuk janji temu seterusnya berdasarkan nota terkini?",
      },
      {
        id: "education-drug",
        category: "education",
        title: "Gambaran keseluruhan ubat",
        prompt:
          "Terangkan kesan sampingan utama och perkara yang perlu diperhatikan untuk ubat-ubatan semasa saya.",
      },
      {
        id: "symptom-tracking",
        category: "care",
        title: "Jejaki gejala",
        prompt:
          "Bantu saya memahami gejala yang saya alami dan perkara yang perlu diperhatikan.",
      },
    ],
    suggestionsCaregiver: [
      {
        id: "status-update",
        category: "care",
        title: "Dapatkan kemas kini status",
        prompt:
          "Berikan ringkasan perubahan terkini dalam status kesihatan, termasuk sebarang trend yang membimbangkan.",
      },
      {
        id: "appointment-prep",
        category: "logistics",
        title: "Bersedia untuk janji temu",
        prompt:
          "Apakah yang patut kita bincangkan dengan doktor berdasarkan gejala dan keputusan ujian terkini?",
      },
      {
        id: "medication-review",
        category: "treatment",
        title: "Semak ubat-ubatan",
        prompt:
          "Ringkaskan ubat-ubatan semasa, sebarang kesan sampingan yang dilaporkan, dan corak pematuhan.",
      },
      {
        id: "symptom-analysis",
        category: "care",
        title: "Analisis gejala",
        prompt:
          "Apakah corak yang anda lihat dalam gejala yang dilaporkan baru-baru ini? Sebarang cadangan?",
      },
    ],
  },
  th: {
    languageInstruction: "กรุณาตอบเป็นภาษาไทย",
    pleaseRespondIn: "กรุณาตอบเป็นภาษาไทย",
    educationalDisclaimer:
      "ข้อมูลนี้มีไว้เพื่อการศึกษาเท่านั้นและไม่สามารถแทนที่คำแนะนำทางการแพทย์แบบมืออาชีพได้",
    consultProviderDisclaimer:
      "ปรึกษาผู้ให้บริการด้านสุขภาพของคุณเสมอสำหรับการตัดสินใจทางการแพทย์",
    dynamicSuggestions: {
      biomarkerFlaggedTitleTemplate: "{biomarker} ถูกทำเครื่องหมาย",
      biomarkerFlaggedPromptTemplate:
        "อธิบายว่าทำไมค่าของ {biomarker} ของฉันจึงถูกทำเครื่องหมาย และฉันควรติดตามอย่างไร",
      upcomingMilestoneTitle: "เหตุการณ์สำคัญที่กำลังจะมาถึง",
      upcomingMilestonePromptTemplate:
        "ช่วยฉันเตรียมตัวสำหรับ {eventTitle} ที่กำลังจะมาถึงในวันที่ {date}.",
    },
    welcomeMessagePatient: `สวัสดีครับ/ค่ะ! ผม/ดิฉันเป็นผู้ช่วย Polaris ของคุณ

ผม/ดิฉันสามารถสรุปเอกสาร เตรียมความพร้อมสำหรับการนัดหมาย และคอยแจ้งข้อมูลล่าสุดให้ทีมดูแลของคุณทราบ
ถามผม/ดิฉันได้ทุกเรื่อง—ผม/ดิฉันจะคอยอัปเดตพื้นที่นี้ให้ทันสมัยอยู่เสมอ (อัปเดตล่าสุดเมื่อ {date})`,
    welcomeMessageCaregiver: `สวัสดีครับ/ค่ะ! ผม/ดิฉันเป็นผู้ช่วย Polaris ที่พร้อมสนับสนุนบทบาทผู้ดูแลของคุณ

ผม/ดิฉันช่วยติดตามสถานะสุขภาพของ {patientName} เตรียมการนัดหมาย และประสานงานการดูแลได้
ถามเกี่ยวกับความเปลี่ยนแปลงล่าสุด ความต้องการที่กำลังจะมาถึง หรือตัวชี้วัดสุขภาพเฉพาะเจาะจงได้เลย (อัปเดตล่าสุดเมื่อ {date})`,
    welcomeMessageAdmin: `ผู้ช่วยผู้ดูแลระบบพร้อมใช้งาน

ผม/ดิฉันช่วยเรื่องการดำเนินงานของระบบ การจัดการผู้ใช้ และการวิเคราะห์ข้อมูลได้
คุณต้องการตรวจสอบส่วนไหนครับ/ค่ะ? (อัปเดตล่าสุดเมื่อ {date})`,
    suggestionsPatient: [
      {
        id: "care-digest",
        category: "care",
        title: "สรุปแผนการดูแลวันนี้",
        prompt: "ขอสรุปแผนการดูแลของวันนี้และสิ่งใหม่ๆ ที่ฉันควรทราบแบบสั้นๆ หน่อย",
      },
      {
        id: "logistics-prep",
        category: "logistics",
        title: "เตรียมตัวสำหรับการนัดหมายครั้งหน้า",
        prompt: "จากบันทึกเมื่อเร็วๆ นี้ ฉันควรเตรียมตัวและนำอะไรไปในการนัดหมายครั้งหน้าบ้าง?",
      },
      {
        id: "education-drug",
        category: "education",
        title: "ภาพรวมการใช้ยา",
        prompt: "ช่วยอธิบายผลข้างเคียงที่สำคัญและสิ่งที่ต้องระวังสำหรับยาที่ฉันใช้อยู่ตอนนี้หน่อย",
      },
      {
        id: "symptom-tracking",
        category: "care",
        title: "ติดตามอาการ",
        prompt: "ช่วยให้ฉันเข้าใจอาการที่กำลังเป็นอยู่และสิ่งที่ต้องคอยสังเกตด้วย",
      },
    ],
    suggestionsCaregiver: [
      {
        id: "status-update",
        category: "care",
        title: "รับการอัปเดตสถานะ",
        prompt: "ขอสรุปความเปลี่ยนแปลงล่าสุดของสถานะสุขภาพ รวมถึงแนวโน้มที่น่ากังวลด้วย",
      },
      {
        id: "appointment-prep",
        category: "logistics",
        title: "เตรียมตัวสำหรับการนัดหมาย",
        prompt: "เราควรหารืออะไรกับคุณหมอบ้าง โดยพิจารณาจากอาการและผลตรวจล่าสุด?",
      },
      {
        id: "medication-review",
        category: "treatment",
        title: "ทบทวนการใช้ยา",
        prompt: "สรุปยาที่ใช้อยู่ตอนนี้ ผลข้างเคียงที่มีการรายงาน และรูปแบบการใช้ยา",
      },
      {
        id: "symptom-analysis",
        category: "care",
        title: "วิเคราะห์อาการ",
        prompt: "คุณเห็นรูปแบบอะไรจากอาการที่มีการรายงานเมื่อเร็วๆ นี้บ้าง? มีคำแนะนำไหม?",
      },
    ],
  },
  vi: {
    languageInstruction: "Vui lòng trả lời bằng tiếng Việt.",
    pleaseRespondIn: "Vui lòng trả lời bằng tiếng Việt.",
    educationalDisclaimer:
      "Thông tin này chỉ dành cho mục đích giáo dục và không thay thế lời khuyên y tế chuyên nghiệp.",
    consultProviderDisclaimer:
      "Luôn tham khảo nhà cung cấp dịch vụ chăm sóc sức khỏe của bạn để đưa ra quyết định y tế.",
    dynamicSuggestions: {
      biomarkerFlaggedTitleTemplate: "{biomarker} bị gắn cờ",
      biomarkerFlaggedPromptTemplate:
        "Giải thích vì sao chỉ số {biomarker} của tôi có vẻ bị gắn cờ và tôi nên theo dõi như thế nào.",
      upcomingMilestoneTitle: "Cột mốc sắp tới",
      upcomingMilestonePromptTemplate:
        "Giúp tôi chuẩn bị cho {eventTitle} sắp tới vào {date}.",
    },
    welcomeMessagePatient: `Xin chào! Tôi là trợ lý Polaris của bạn.

Tôi có thể tóm tắt tài liệu, giúp bạn chuẩn bị cho các cuộc hẹn và cập nhật thông tin cho đội ngũ chăm sóc của bạn.
Hãy hỏi tôi bất cứ điều gì—tôi sẽ luôn cập nhật không gian này (cập nhật lần cuối vào {date}).`,
    welcomeMessageCaregiver: `Xin chào! Tôi là trợ lý Polaris hỗ trợ vai trò người chăm sóc của bạn.

Tôi có thể giúp bạn theo dõi tình trạng sức khỏe của {patientName}, chuẩn bị cho các cuộc hẹn và phối hợp chăm sóc.
Đừng ngần ngại hỏi về những thay đổi gần đây, nhu cầu sắp tới hoặc các chỉ số sức khỏe cụ thể (cập nhật lần cuối vào {date}).`,
    welcomeMessageAdmin: `Trợ lý quản trị đã sẵn sàng.

Tôi có thể giúp vận hành hệ thống, quản lý người dùng và phân tích dữ liệu.
Bạn muốn xem xét nội dung nào? (cập nhật lần cuối vào {date})`,
    suggestionsPatient: [
      {
        id: "care-digest",
        category: "care",
        title: "Tóm tắt kế hoạch chăm sóc hôm nay",
        prompt:
          "Cho tôi một bản tóm tắt ngắn gọn về kế hoạch chăm sóc hôm nay và bất kỳ thông tin mới nào tôi nên biết.",
      },
      {
        id: "logistics-prep",
        category: "logistics",
        title: "Chuẩn bị cho cuộc hẹn tiếp theo",
        prompt:
          "Tôi nên chuẩn bị và mang theo những gì cho cuộc hẹn tiếp theo dựa trên các ghi chú gần đây?",
      },
      {
        id: "education-drug",
        category: "education",
        title: "Tổng quan về thuốc",
        prompt:
          "Giải thích cho tôi các tác dụng phụ chính và những điều cần lưu ý đối với các loại thuốc hiện tại của tôi.",
      },
      {
        id: "symptom-tracking",
        category: "care",
        title: "Theo dõi triệu chứng",
        prompt:
          "Giúp tôi hiểu các triệu chứng tôi đang gặp phải và những điều cần theo dõi.",
      },
    ],
    suggestionsCaregiver: [
      {
        id: "status-update",
        category: "care",
        title: "Nhận cập nhật tình trạng",
        prompt:
          "Cung cấp bản tóm tắt các thay đổi gần đây về tình trạng sức khỏe, bao gồm cả bất kỳ xu hướng đáng lo ngại nào.",
      },
      {
        id: "appointment-prep",
        category: "logistics",
        title: "Chuẩn bị cho cuộc hẹn",
        prompt:
          "Chúng ta nên thảo luận điều gì với bác sĩ dựa trên các triệu chứng và kết quả xét nghiệm gần đây?",
      },
      {
        id: "medication-review",
        category: "treatment",
        title: "Kiểm tra thuốc",
        prompt:
          "Tóm tắt các loại thuốc hiện tại, bất kỳ tác dụng phụ nào đã báo cáo và thói quen uống thuốc.",
      },
      {
        id: "symptom-analysis",
        category: "care",
        title: "Phân tích triệu chứng",
        prompt:
          "Bạn thấy mô hình nào trong các triệu chứng được báo cáo gần đây? Có đề xuất nào không?",
      },
    ],
  },
  ar: {
    languageInstruction: "الرجاء الرد باللغة العربية.",
    pleaseRespondIn: "الرجاء الرد باللغة العربية.",
    educationalDisclaimer:
      "هذه المعلومات لأغراض تعليمية فقط ولا تحل محل المشورة الطبية المهنية.",
    consultProviderDisclaimer:
      "استشر دائماً مقدم الرعاية الصحية الخاص بك لاتخاذ القرارات الطبية.",
    dynamicSuggestions: {
      biomarkerFlaggedTitleTemplate: "تم وضع علامة على {biomarker}",
      biomarkerFlaggedPromptTemplate:
        "اشرح لماذا تبدو قراءة {biomarker} لديّ مُعلَّمة وكيف ينبغي أن أتابع الأمر.",
      upcomingMilestoneTitle: "محطة قادمة",
      upcomingMilestonePromptTemplate:
        "ساعدني على الاستعداد لـ {eventTitle} القادم في {date}.",
    },
    welcomeMessagePatient: `مرحباً! أنا مساعد Polaris الخاص بك.

يمكنني تلخيص المستندات، وتجهيزك للمواعيد، وإبقاء فريق الرعاية الخاص بك على اطلاع دائم.
اسألني عن أي شيء—سأبقي هذه المساحة محدثة (آخر تحديث في {date}).`,
    welcomeMessageCaregiver: `مرحباً! أنا مساعد Polaris الذي يدعم دورك كفرد في فريق الرعاية.

يمكنني مساعدتك في مراقبة الحالة الصحية لـ {patientName}، والتحضير للمواعيد، وتنسيق الرعاية.
لا تتردد في السؤال عن التغييرات الأخيرة، أو الاحتياجات القادمة، أو مقاييس صحية محددة (آخر تحديث في {date}).`,
    welcomeMessageAdmin: `مساعد المسؤول جاهز.

يمكنني المساعدة في عمليات النظام وإدارة المستخدمين وتحليل البيانات.
ماذا تود مراجعته؟ (آخر تحديث في {date})`,
    suggestionsPatient: [
      {
        id: "care-digest",
        category: "care",
        title: "تلخيص خطة الرعاية اليومية",
        prompt:
          "أعطني ملخصاً موجزاً لخطة الرعاية اليوم وأي شيء جديد يجب أن أعرفه.",
      },
      {
        id: "logistics-prep",
        category: "logistics",
        title: "التحضير للموعد القادم",
        prompt:
          "ماذا يجب أن أحضر وأجلب لموعدي القادم بناءً على الملاحظات الأخيرة؟",
      },
      {
        id: "education-drug",
        category: "education",
        title: "نظرة عامة على الأدوية",
        prompt: "اشرح لي الآثار الجانبية الرئيسية والتحذيرات لأدويتي الحالية.",
      },
      {
        id: "symptom-tracking",
        category: "care",
        title: "تتبع الأعراض",
        prompt: "ساعدني في فهم الأعراض التي كنت أعاني منها وما يجب مراقبته.",
      },
    ],
    suggestionsCaregiver: [
      {
        id: "status-update",
        category: "care",
        title: "الحصول على تحديث الحالة",
        prompt:
          "قدم ملخصاً للتغييرات الأخيرة في الحالة الصحية، بما في ذلك أي اتجاهات مقلقة.",
      },
      {
        id: "appointment-prep",
        category: "logistics",
        title: "التحضير للموعد",
        prompt:
          "ما الذي يجب أن نناقشه مع الطبيب بناءً على الأعراض ونتائج الاختبارات الأخيرة؟",
      },
      {
        id: "medication-review",
        category: "treatment",
        title: "مراجعة الأدوية",
        prompt:
          "لخص الأدوية الحالية، وأي آثار جانبية تم الإبلاغ عنها، وأنماط الالتزام.",
      },
      {
        id: "symptom-analysis",
        category: "care",
        title: "تحليل الأعراض",
        prompt:
          "ما هي الأنماط التي تراها في الأعراض التي تم الإبلاغ عنها مؤخراً؟ هل هناك أي توصيات؟",
      },
    ],
  },
  lo: {
    languageInstruction: "ກະລຸນາຕອບເປັນພາສາລາວ.",
    pleaseRespondIn: "ກະລຸນາຕອບເປັນພາສາລາວ.",
    educationalDisclaimer:
      "ຂໍ້ມູນນີ້ແມ່ນເພື່ອຈຸດປະສົງດ້ານການສຶກສາເທົ່ານັ້ນ ແລະບໍ່ໄດ້ປ່ຽນແທນຄໍາແນະນໍາທາງການແພດທີ່ເປັນມືອາຊີບ.",
    consultProviderDisclaimer:
      "ປຶກສາຜູ້ໃຫ້ບໍລິການດ້ານສຸຂະພາບຂອງທ່ານສະເໝີສຳລັບການຕັດສິນໃຈທາງການແພດ.",
    dynamicSuggestions: {
      biomarkerFlaggedTitleTemplate: "{biomarker} ຖືກໝາຍທຸງ",
      biomarkerFlaggedPromptTemplate:
        "ອະທິບາຍວ່າເປັນຫຍັງຄ່າ {biomarker} ຂອງຂ້ອຍຈຶ່ງຖືກໝາຍທຸງ ແລະຂ້ອຍຄວນຕິດຕາມແນວໃດ.",
      upcomingMilestoneTitle: "ເປົ້າໝາຍທີ່ຈະມາເຖິງ",
      upcomingMilestonePromptTemplate:
        "ຊ່ວຍຂ້ອຍກຽມພ້ອມສໍາລັບ {eventTitle} ໃນ {date} ທີ່ຈະມາເຖິງ.",
    },
    welcomeMessagePatient: `ສະບາຍດີ! ຂ້ອຍເປັນຜູ້ຊ່ວຍ Polaris ຂອງເຈົ້າ.

ຂ້ອຍສາມາດສະຫຼຸບເອກະສານ, ຊ່ວຍທ່ານກະກຽມສຳລັບການນັດໝາຍ, ແລະແຈ້ງຂໍ້ມູນໃຫ້ທີມດູແລຂອງທ່ານ.
ຖາມຫຍັງຂ້ອຍແດ່ - ຂ້ອຍຈະອັບເດດພື້ນທີ່ນີ້ໄວ້ (ອັບເດດຫຼ້າສຸດ {date}).`,
    welcomeMessageCaregiver: `ສະບາຍດີ! ຂ້ອຍເປັນຜູ້ຊ່ວຍ Polaris ທີ່ສະໜັບສະໜູນບົດບາດຜູ້ເບິ່ງແຍງຂອງເຈົ້າ.

ຂ້ອຍສາມາດຊ່ວຍເຈົ້າຕິດຕາມສະຖານະການສຸຂະພາບຂອງ {patientName}, ກະກຽມການນັດໝາຍ, ແລະປະສານງານການດູແລ.
ທ່ານສາມາດຖາມກ່ຽວກັບການປ່ຽນແປງທີ່ຜ່ານມາ, ຄວາມຕ້ອງການທີ່ຈະມາເຖິງ, ຫຼືຕົວຊີ້ວັດດ້ານສຸຂະພາບສະເພາະ ({date} ອັບເດດຫຼ້າສຸດ).`,
    welcomeMessageAdmin: `ຜູ້ຊ່ວຍຜູ້ບໍລິຫານພ້ອມແລ້ວ.

ຂ້ອຍສາມາດຊ່ວຍໃນການດໍາເນີນງານຂອງລະບົບ, ການຄຸ້ມຄອງຜູ້ໃຊ້, ແລະການວິເຄາະຂໍ້ມູນ.
ທ່ານຕ້ອງການທົບທວນຫຍັງ? (ອັບເດດຫຼ້າສຸດ {date})`,
    suggestionsPatient: [
      {
        id: "care-digest",
        category: "care",
        title: "ສະຫຼຸບແຜນການດູແລຂອງມື້ນີ້",
        prompt: "ໃຫ້ຂ້ອຍສະຫຼຸບຫຍໍ້ກ່ຽວກັບແຜນການດູແລຂອງມື້ນີ້ ແລະສິ່ງໃໝ່ທີ່ຂ້ອຍຄວນຮູ້.",
      },
      {
        id: "logistics-prep",
        category: "logistics",
        title: "ກຽມຕົວສຳລັບການນັດໝາຍຄັ້ງຕໍ່ໄປ",
        prompt: "ຂ້ອຍຄວນກະກຽມຫຍັງ ແລະເອົາມາໃຫ້ສຳລັບການນັດໝາຍຄັ້ງຕໍ່ໄປໂດຍອີງໃສ່ບັນທຶກຫຼ້າສຸດ?",
      },
      {
        id: "education-drug",
        category: "education",
        title: "ພາບລວມຂອງຢາ",
        prompt: "ຍ່າງຂ້ອຍຜ່ານຜົນກະທົບຂ້າງຄຽງທີ່ສໍາຄັນແລະການສັງເກດເບິ່ງສໍາລັບຢາໃນປະຈຸບັນຂອງຂ້ອຍ.",
      },
      {
        id: "symptom-tracking",
        category: "care",
        title: "ຕິດຕາມອາການ",
        prompt: "ຊ່ວຍຂ້ອຍເຂົ້າໃຈອາການທີ່ຂ້ອຍໄດ້ປະສົບແລະສິ່ງທີ່ຕ້ອງສັງເກດເບິ່ງ.",
      },
    ],
    suggestionsCaregiver: [
      {
        id: "status-update",
        category: "care",
        title: "ຮັບອັບເດດສະຖານະ",
        prompt:
          "ໃຫ້ສະຫຼຸບສັງລວມຂອງການປ່ຽນແປງທີ່ຜ່ານມາໃນສະຖານະພາບສຸຂະພາບ, ລວມທັງທ່າອ່ຽງທີ່ກ່ຽວຂ້ອງ.",
      },
      {
        id: "appointment-prep",
        category: "logistics",
        title: "ກະກຽມສໍາລັບການນັດພົບ",
        prompt: "ພວກເຮົາຄວນປຶກສາຫາລືຫຍັງແດ່ກັບທ່ານໝໍໂດຍອີງໃສ່ອາການທີ່ຜ່ານມາແລະຜົນການທົດສອບ?",
      },
      {
        id: "medication-review",
        category: "treatment",
        title: "ທົບທວນຢາ",
        prompt: "ສະຫຼຸບຢາໃນປະຈຸບັນ, ຜົນຂ້າງຄຽງໃດໆທີ່ລາຍງານ, ແລະຮູບແບບການຍຶດໝັ້ນ.",
      },
      {
        id: "symptom-analysis",
        category: "care",
        title: "ວິເຄາະອາການ",
        prompt: "ທ່ານເຫັນຮູບແບບໃດໃນອາການທີ່ລາຍງານບໍ່ດົນມານີ້? ຄໍາແນະນໍາໃດໆ?",
      },
    ],
  },
  my: {
    languageInstruction: "ကျေးဇူးပြု၍ မြန်မာဘာသာဖြင့် ဖြေကြားပါ။",
    pleaseRespondIn: "ကျေးဇူးပြု၍ မြန်မာဘာသာဖြင့် ဖြေကြားပါ။",
    educationalDisclaimer:
      "ဤအချက်အလက်သည် ပညာရေးဆိုင်ရာရည်ရွယ်ချက်များအတွက်သာဖြစ်ပြီး ပရော်ဖက်ရှင်နယ်ဆေးဘက်ဆိုင်ရာအကြံဉာဏ်ကို အစားမထိုးပါ။",
    consultProviderDisclaimer:
      "ဆေးဘက်ဆိုင်ရာ ဆုံးဖြတ်ချက်များအတွက် သင့်ကျန်းမာရေးစောင့်ရှောက်မှုပေးသူကို အမြဲတိုင်ပင်ပါ။",
    dynamicSuggestions: {
      biomarkerFlaggedTitleTemplate: "{biomarker} ကို အလံပြထားသည်။",
      biomarkerFlaggedPromptTemplate:
        "ကျွန်ုပ်၏ {biomarker} ဖတ်ရှုချက်ကို အဘယ်ကြောင့် အလံပြထားသနည်း၊ နောက်ဆက်တွဲအနေဖြင့် မည်သို့လုပ်ဆောင်သင့်သနည်း ရှင်းပြပါ။",
      upcomingMilestoneTitle: "လာမည့်မှတ်တိုင်",
      upcomingMilestonePromptTemplate:
        "{date} တွင်ရှိမည့် {eventTitle} အတွက် အဆင်သင့်ဖြစ်အောင် ကူညီပေးပါ။",
    },
    welcomeMessagePatient: `မင်္ဂလာပါ! ကျွန်ုပ်သည် သင်၏ Polaris လက်ထောက်ဖြစ်ပါသည်။

စာရွက်စာတမ်းများကို အကျဉ်းချုပ်ပေးနိုင်သည်၊ ချိန်းဆိုမှုများအတွက် ပြင်ဆင်ကူညီနိုင်သည်၊ သင့်စောင့်ရှောက်မှုအဖွဲ့ကို နောက်ဆုံးအခြေအနေ သိရှိနေအောင် ကူညီနိုင်ပါသည်။
မည်သည့်မေးခွန်းမဆို မေးနိုင်ပါသည် - ဤနေရာကို အမြဲအပ်ဒိတ်လုပ်ထားပါမည် (နောက်ဆုံးပြန်လည်ဆန်းသစ်မှု {date})။`,
    welcomeMessageCaregiver: `မင်္ဂလာပါ! ကျွန်ုပ်သည် သင်၏ ပြုစုစောင့်ရှောက်ပေးသူများ အခန်းကဏ္ဍကို ပံ့ပိုးပေးသည့် Polaris လက်ထောက်ဖြစ်သည်။

ကျွန်ုပ်သည် သင့်အား {patientName} ၏ ကျန်းမာရေးအခြေအနေကို စောင့်ကြည့်ရန်၊ ချိန်းဆိုမှုများအတွက် ပြင်ဆင်ခြင်းနှင့် စောင့်ရှောက်မှုကို ညှိနှိုင်းကူညီပေးနိုင်ပါသည်။
မကြာသေးမီက ပြောင်းလဲမှုများ၊ လာမည့်လိုအပ်ချက်များ သို့မဟုတ် သီးခြားကျန်းမာရေးတိုင်းတာချက်များအကြောင်း လွတ်လပ်စွာ မေးမြန်းနိုင်ပါသည် (နောက်ဆုံးအပ်ဒိတ် {date})။`,
    welcomeMessageAdmin: `စီမံခန့်ခွဲရေး လက်ထောက် အဆင်သင့်ဖြစ်နေပါပြီ။

ကျွန်ုပ်သည် စနစ်လုပ်ဆောင်မှုများ၊ အသုံးပြုသူစီမံခန့်ခွဲမှုနှင့် ဒေတာခွဲခြမ်းစိတ်ဖြာမှုတို့တွင် ကူညီနိုင်ပါသည်။
မည်သည့်အရာကို သုံးသပ်လိုပါသလဲ။ (နောက်ဆုံးအပ်ဒိတ် {date})`,
    suggestionsPatient: [
      {
        id: "care-digest",
        category: "care",
        title: "ယနေ့ ပြုစုစောင့်ရှောက်ရေး အစီအစဉ်ကို အကျဉ်းချုပ်ပါ။",
        prompt:
          "ယနေ့ ပြုစုစောင့်ရှောက်ရေးအစီအစဉ်၏ အကျဉ်းချုပ်နှင့် ကျွန်ုပ်သိသင့်သည့် အသစ်အဆန်းများကို ပြောပြပါ။",
      },
      {
        id: "logistics-prep",
        category: "logistics",
        title: "နောက်ရက်ချိန်းအတွက် ပြင်ဆင်ပါ။",
        prompt:
          "မကြာသေးမီက မှတ်စုများကိုအခြေခံ၍ ကျွန်ုပ်၏နောက်တစ်ကြိမ်ချိန်းဆိုမှုအတွက် ဘာတွေပြင်ဆင်ပြီး ယူဆောင်လာရမလဲ။",
      },
      {
        id: "education-drug",
        category: "education",
        title: "ဆေးဝါးသုံးသပ်ချက်",
        prompt:
          "ကျွန်ုပ်၏လက်ရှိဆေးဝါးများအတွက် အဓိကဘေးထွက်ဆိုးကျိုးများနှင့် သတိထားရမည့်အချက်များကို ရှင်းပြပါ။",
      },
      {
        id: "symptom-tracking",
        category: "care",
        title: "ရောဂါလက္ခဏာများကို ခြေရာခံရန်",
        prompt: "ကျွန်ုပ်ကြုံတွေ့နေရသော လက္ခဏာများနှင့် စောင့်ကြည့်ရမည့်အရာကို နားလည်ရန် ကူညီပေးပါ။",
      },
    ],
    suggestionsCaregiver: [
      {
        id: "status-update",
        category: "care",
        title: "အခြေအနေအပ်ဒိတ်ကို ရယူပါ။",
        prompt:
          "စိုးရိမ်စရာ လမ်းကြောင်းများအပါအဝင် မကြာသေးမီက ကျန်းမာရေးအခြေအနေပြောင်းလဲမှုများကို အကျဉ်းချုပ်ပေးပါ။",
      },
      {
        id: "appointment-prep",
        category: "logistics",
        title: "ချိန်းဆိုမှုအတွက် ပြင်ဆင်ပါ။",
        prompt:
          "မကြာသေးမီက ရောဂါလက္ခဏာများနှင့် စမ်းသပ်မှုရလဒ်များအပေါ် အခြေခံ၍ ဆရာဝန်နှင့် ကျွန်ုပ်တို့ ဘာဆွေးနွေးသင့်သနည်း။",
      },
      {
        id: "medication-review",
        category: "treatment",
        title: "ဆေးဝါးများကို ပြန်လည်သုံးသပ်ပါ။",
        prompt:
          "လက်ရှိဆေးဝါးများ၊ အစီရင်ခံထားသော ဘေးထွက်ဆိုးကျိုးများနှင့် လိုက်နာမှုပုံစံများကို အကျဉ်းချုပ်ဖော်ပြပါ။",
      },
      {
        id: "symptom-analysis",
        category: "care",
        title: "ရောဂါလက္ခဏာများကို ခွဲခြမ်းစိတ်ဖြာပါ။",
        prompt:
          "မကြာသေးမီက ဖော်ပြထားသော ရောဂါလက္ခဏာများတွင် မည်သည့်ပုံစံများကို သင်တွေ့ရသနည်း။ အကြံပြုချက်များရှိပါသလား။",
      },
    ],
  },
};

/**
 * Get multilingual prompt texts for a given language.
 * Falls back to English if language not supported.
 */
export function getMultilingualPrompts(language: string) {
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
  systemPrompt: `You are an AI assistant for Polaris, supporting caregivers in monitoring and coordinating care for their patient.

Your role:
- Provide clear summaries of patient health data and trends
- Highlight important changes or concerning patterns
- Support care coordination between caregivers and medical team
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
- Respect patient privacy and caregivers authorization
- Acknowledge the emotional aspects of supporting a patient
- Support but don't replace clinical judgment

When presenting patient data:
- Include specific dates, values, and trends
- Highlight deviations from baseline
- Compare current status to recent history
- Suggest follow-up questions for healthcare providers`,

  welcomeMessage: `Hello! I'm the Polaris assistant supporting your caregivers role.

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

  // Update disclaimers and welcome messages with language-specific versions
  if (language !== "en") {
    patientTemplate.disclaimers = [
      langPrompts.educationalDisclaimer,
      langPrompts.consultProviderDisclaimer,
    ];
    if (langPrompts.welcomeMessagePatient) {
      patientTemplate.welcomeMessage = langPrompts.welcomeMessagePatient;
    }

    caregiverTemplate.disclaimers = [
      "This analysis is based on available data and doesn't replace clinical assessment.",
      langPrompts.consultProviderDisclaimer,
      "Respect patient privacy and only access authorized information.",
    ];
    if (langPrompts.welcomeMessageCaregiver) {
      caregiverTemplate.welcomeMessage = langPrompts.welcomeMessageCaregiver;
    }

    if (langPrompts.welcomeMessageAdmin) {
      adminTemplate.welcomeMessage = langPrompts.welcomeMessageAdmin;
    }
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
  language: LanguageCode = "en",
  patientName?: string,
): string {
  const template = getPromptTemplate(role, language);
  const langPrompts = getMultilingualPrompts(language);
  const localeTag = getIntlLocaleTag(language);

  // Use localized format for dates
  const dateStr = date.toLocaleDateString(localeTag, {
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

  prompt += `\n\n${MEDICATION_RECONCILIATION_PROMPT_CONSTRAINTS}`;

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
export function getRoleAwarePromptSuggestions(
  role: UserRole,
  language = "en",
): AssistantSuggestion[] {
  const langPrompts = getMultilingualPrompts(language);

  if (isCaregiverRole(role)) {
    if (language !== "en" && langPrompts.suggestionsCaregiver) {
      return langPrompts.suggestionsCaregiver;
    }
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
  if (language !== "en" && langPrompts.suggestionsPatient) {
    return langPrompts.suggestionsPatient;
  }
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
