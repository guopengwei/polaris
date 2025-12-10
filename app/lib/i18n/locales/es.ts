import { legalDocuments } from "../legal-documents";
import type { TranslationDictionary } from "../types";

export const es: TranslationDictionary = {
  languageName: "Español",
  common: {
    home: "Inicio",
    actions: {
      signIn: "Iniciar sesión",
      signUp: "Crear cuenta",
      getStarted: "Comenzar gratis",
      startFreeToday: "Empieza gratis hoy",
      seeHowItWorks: "Ver cómo funciona",
    },
    languageSwitcher: {
      label: "Idioma",
      placeholder: "Selecciona un idioma",
    },
    passwordField: {
      show: "Mostrar contraseña",
      hide: "Ocultar contraseña",
    },
    assistant: {
      breadcrumb: "Asistente",
      heroTitle: "Espacio de Trabajo del Asistente IA",
      heroDescription:
        "Continúa conversaciones, usa indicaciones rápidas y transmite respuestas de IA en tiempo real con conciencia contextual inteligente.",
      sidebar: {
        title: "Conversaciones",
        description: "Vuelve a un hilo anterior o comienza uno nuevo.",
        newChatAria: "Iniciar un nuevo chat",
        empty:
          "Aún no hay conversaciones. Inicia un nuevo chat para comenzar tu viaje con IA.",
      },
      header: {
        newConversation: "Nueva conversación",
        updatedAgo: "Actualizado {distance}",
        readyFirstMessage: "Listo para tu primer mensaje",
        messagesCount: "{count} mensajes",
      },
      input: {
        placeholder:
          "Pide al asistente resúmenes, próximos pasos o seguimientos…",
      },
      toasts: {
        sendFailed:
          "Error al enviar el mensaje. Por favor, inténtalo de nuevo.",
        selectConversation:
          "Selecciona una conversación antes de enviar un mensaje.",
        waitStreaming: "Por favor, espera a que termine la respuesta actual.",
      },
      stats: {
        online: "En línea y listo",
        idle: "Inactivo",
        prompts: "Indicaciones",
        responses: "Respuestas",
        thisWeek: "esta semana",
        flagged: "Marcados",
        biomarkers: "biomarcadores",
        latestDoc: "Último doc:",
        untitled: "Sin título",
        nextEvent: "Próximo evento:",
        onDate: "el",
      },
      empty: {
        title: "Inicia tu conversación",
        description:
          "Pregunta sobre tus documentos, prepárate para próximas citas o solicita resúmenes listos para tu equipo de apoyo. Tu asistente de IA está aquí para ayudarte en cada paso.",
        features: {
          documentAnalysis: "Análisis de documentos",
          visitPreparation: "Preparación de citas",
          healthSummaries: "Resúmenes de salud",
          biomarkerInsights: "Información de biomarcadores",
        },
      },
    },
  },
  landing: {
    hero: {
      badge: "Orientación en investigación y ensayos clínicos",
      title: "Navega tu viaje de salud con confianza",
      highlight: "Tu viaje, tus decisiones, nuestro apoyo",
      description:
        "Polaris está aquí para apoyarte a ti y a tus seres queridos. Nuestra IA compasiva ofrece información clara y personalizada, empoderándote para tomar decisiones informadas y seguras sobre tu salud, en cada paso del camino.",
      primaryCta: "Comienza tu viaje",
      secondaryCta: "Descubre cómo ayudamos",
      trustBadges: [
        "Siempre gratis para empezar",
        "No se requiere tarjeta de crédito",
        "Tu privacidad es nuestra prioridad",
      ],
    },
    patients: {
      badge: "Para pacientes y familias",
      heading: "Descubriendo mejores opciones de tratamiento, juntos.",
      description:
        "Combinando análisis avanzado de IA con la calidez de tu red de apoyo, Polaris es tu compañero desde la comprensión de un diagnóstico hasta la exploración de ensayos clínicos que traen nueva esperanza.",
      cta: "Comienza tu viaje como paciente",
      features: {
        aiCompanion: {
          title: "Tu compañero personal de salud con IA",
          description:
            "Tu compañero de IA está aquí para escuchar y entender tu historial de salud completo. Ayuda a clarificar la investigación, explicar resultados de pruebas, prepararte para citas y guiarte suavemente hacia opciones de tratamiento personalizadas y ensayos clínicos.",
        },
        supportTeam: {
          title: "Tu círculo de apoyo, siempre cerca",
          description:
            "Nunca estás solo en este viaje. Invita fácilmente a familiares y amigos para ayudar a gestionar citas, seguir tu progreso y tomar decisiones importantes contigo, juntos.",
        },
        documentHub: {
          title: "Tu centro de documentos seguro",
          description:
            "Un lugar seguro y sencillo para subir, organizar y compartir tus documentos médicos. Desde resultados de laboratorio hasta informes de imágenes, todo está organizado y accesible cuando lo necesites.",
        },
      },
    },
    caregivers: {
      badge: "Para tu equipo de apoyo",
      heading: "Apoya a tus seres queridos con claridad y confianza.",
      description:
        "Ya seas familiar, amigo o cuidador profesional, Polaris te proporciona las herramientas y la información que necesitas para ofrecer el mejor apoyo posible.",
      cta: "Únete a un equipo de apoyo",
      features: {
        monitor: {
          title: "Una visión clara de su viaje",
          description:
            "Un panel de control único y compartido te muestra el estado de cada paciente que te ha invitado, para que puedas mantenerte informado de un vistazo sin necesidad de llamar o enviar mensajes.",
        },
        coordinate: {
          title: "Coordinación de cuidados sin interrupciones",
          description:
            "Comunícate directa y de forma segura con los pacientes. Recibe actualizaciones en tiempo real sobre síntomas, medicamentos y citas, todo en un solo lugar.",
        },
        assistant: {
          title: "Un asistente de IA para tu equipo",
          description:
            "Recibe información basada en datos y análisis de tendencias para preparar las visitas al médico. Siéntete seguro sabiendo qué preguntas hacer y cómo apoyarles mejor.",
        },
      },
    },
    howItWorks: {
      heading: "Empezar es sencillo",
      description:
        "No se necesita configuración ni capacitación complicada. Solo unos pocos pasos sencillos para comenzar a coordinar la atención.",
      steps: {
        create: {
          step: "1",
          title: "Crea tu cuenta",
          description:
            "Registrarse como paciente o miembro de un equipo de apoyo es rápido y fácil—toma menos de dos minutos.",
        },
        connect: {
          step: "2",
          title: "Conecta tu círculo de cuidado",
          description:
            "Los pacientes pueden invitar a familiares, amigos o cuidadores a unirse a su círculo. Los miembros del equipo de apoyo simplemente aceptan la invitación para conectarse.",
        },
        manage: {
          step: "3",
          title: "Gestiona tu viaje de salud, juntos",
          description:
            "Comienza a subir documentos, rastrear síntomas, enviar mensajes de forma segura y recibir información útil impulsada por la IA.",
        },
      },
    },
    testimonials: {
      heading: "Historias reales de esperanza y empoderamiento",
      description:
        "Escucha a pacientes y familias que han encontrado nuevos caminos con Polaris.",
      list: {
        sarah: {
          quote:
            "Polaris encontró un ensayo clínico que nunca habría descubierto por mi cuenta. La IA me ayudó a entender cómo podría ayudar a mi situación específica, y mi familia estuvo ahí para apoyar mi decisión. Nos trajo mucha esperanza.",
          author: "Sarah M.",
          role: "Paciente",
        },
        david: {
          quote:
            "El análisis de IA descubrió un nuevo enfoque de tratamiento que el médico de mi madre no había considerado. Llevamos la información a su próxima cita, y condujo a un cambio positivo en su plan de tratamiento.",
          author: "David L.",
          role: "Hijo y partidario",
        },
        jennifer: {
          quote:
            "Cada semana, Polaris proporciona la última investigación relevante para la condición de mi padre. Nos sentimos mucho más empoderados sabiendo que no nos estamos perdiendo opciones que potencialmente cambian la vida. El panel de control mantiene a toda nuestra familia en la misma sintonía.",
          author: "Jennifer K.",
          role: "Hija y coordinadora de cuidados",
        },
      },
    },
    cta: {
      heading: "Comienza hoy tu viaje hacia mejores opciones de tratamiento.",
      description:
        "Únete a una comunidad de pacientes que encuentran nueva esperanza a través de la investigación impulsada por IA y la búsqueda de ensayos clínicos, todo mientras estás rodeado del amor y apoyo de familiares y amigos.",
      primaryCta: "Inicia tu viaje gratis",
      secondaryCta: "Inicia sesión en tu cuenta",
      footnote:
        "Gratis para empezar • No se necesita tarjeta de crédito • Tú tienes el control",
    },
    footer: {
      description:
        "Ayudándote a ti y a tus seres queridos a navegar el camino hacia una mejor salud con IA compasiva y apoyo comunitario.",
      product: {
        title: "Producto",
        links: {
          patients: "Para pacientes y familias",
          support: "Para equipos de apoyo",
          features: "Características",
          pricing: "Precios",
        },
      },
      company: {
        title: "Empresa",
        links: {
          about: "Sobre nosotros",
          privacy: "Política de privacidad",
          terms: "Términos de servicio",
          security: "Seguridad",
        },
      },
      support: {
        title: "Soporte",
        links: {
          docs: "Documentación",
          help: "Centro de ayuda",
          contact: "Contáctanos",
        },
      },
      legal:
        "© {year} {app}. Todos los derechos reservados. Este servicio es solo para fines informativos y no sustituye el asesoramiento médico profesional, el diagnóstico o el tratamiento. Busca siempre el consejo de tu médico u otro proveedor de salud calificado si tienes alguna pregunta sobre una condición médica.",
    },
  },
  legal: {
    documents: legalDocuments.es,
  },
  auth: {
    common: {
      emailLabel: "Correo electrónico",
      passwordLabel: "Contraseña",
      nameLabel: "Nombre completo",
      newPasswordLabel: "Nueva contraseña",
      confirmPasswordLabel: "Confirmar nueva contraseña",
      emailPlaceholder: "tu.email@ejemplo.com",
      passwordPlaceholder: "Introduce tu contraseña",
      namePlaceholder: "Introduce tu nombre completo",
      forgotPasswordLink: "¿Olvidaste tu contraseña?",
      backToSignIn: "Volver a iniciar sesión",
      orContinue: "O continuar con",
      socialLoginWith: "Continuar con {provider}",
      sessionExpired:
        "Por tu seguridad, tu sesión ha expirado. Por favor, inicia sesión de nuevo para continuar.",
    },
    signIn: {
      title: "Bienvenido de nuevo",
      description: "Inicia sesión en tu cuenta para continuar tu viaje.",
      button: "Iniciar sesión",
      buttonLoading: "Iniciando sesión...",
      noAccount: "¿No tienes una cuenta?",
      noAccountCta: "Crea una ahora",
    },
    signUp: {
      title: "Crea tu cuenta",
      description:
        "Únete a nuestra comunidad para obtener información de salud personalizada y apoyo. Es gratis para empezar.",
      roleLegend: "¿Cómo te unes hoy?",
      roleHelper:
        "Esto nos ayuda a personalizar tu experiencia. 'Equipo de apoyo' incluye familiares, amigos y cualquier persona que ayude con el cuidado.",
      roles: {
        patient: {
          label: "Soy paciente o familiar",
          description:
            "Estoy navegando un viaje de salud para mí o un ser querido.",
        },
        caregiver_support: {
          label: "Soy miembro de un equipo de apoyo",
          description: "Estoy ayudando a alguien brindando cuidado y apoyo.",
        },
      },
      button: "Crear cuenta",
      buttonLoading: "Creando cuenta...",
      terms: {
        template: "Al continuar, aceptas nuestros {terms} y {privacy}.",
        agreement:
          "He leído y acepto los {terms} y la {privacy}, y reconozco el {medicalDisclaimer}.",
        termsLabel: "Términos de servicio",
        privacyLabel: "Política de privacidad",
        medicalDisclaimerLabel: "Descargo de responsabilidad médica",
      },
      hasAccount: "¿Ya tienes una cuenta?",
      hasAccountCta: "Inicia sesión aquí",
    },
    forgotPassword: {
      title: "¿Olvidaste tu contraseña?",
      description:
        "No hay problema. Introduce tu dirección de correo electrónico a continuación y te enviaremos un enlace para restablecerla.",
      placeholder: "Introduce tu dirección de correo electrónico",
      button: "Enviar enlace de restablecimiento",
      buttonLoading: "Enviando...",
    },
    resetPassword: {
      title: "Establece una nueva contraseña",
      description:
        "Crea una contraseña nueva y segura para tu cuenta. Debe tener al menos 8 caracteres.",
      button: "Restablecer contraseña",
      buttonLoading: "Restableciendo...",
    },
    completeProfile: {
      titleTemplate: "¡Bienvenido, {name}! Configuremos tu perfil.",
      description:
        "Algunos detalles más nos ayudarán a adaptar tu experiencia y conectarte con los recursos adecuados.",
      roleLegend: "¿Cuál es tu rol principal?",
      roleHelper:
        "Esto nos ayuda a entender cómo usarás Polaris. Siempre puedes cambiar esto más tarde.",
      button: "Completar perfil",
      buttonLoading: "Guardando...",
    },
  },
  notFound: {
    message: "¡Vaya! No encontramos esa página.",
    detail:
      "Parece que la página que buscas no existe o puede haber sido movida. Vamos a ponerte de nuevo en camino.",
  },
  todos: {
    title: "Tareas",
    addTask: "Agregar tarea",
    createTaskTitle: "Crear nueva tarea",
    createTaskDescription:
      "Agrega una nueva tarea con detalles, prioridad y fecha de vencimiento.",
    noTasksFound: "No se encontraron tareas",
    noTasksFoundDetail: "Intenta ajustar tus filtros o crea una nueva tarea.",
    filters: {
      allTasks: "Todas las tareas",
      overdue: "Vencidas",
      dueToday: "Vencen hoy",
      thisWeek: "Esta semana",
      completed: "Completadas",
      allPriorities: "Todas las prioridades",
      urgent: "Urgente",
      high: "Alta",
      normal: "Normal",
      low: "Baja",
      allCategories: "Todas las categorías",
      medication: "Medicación",
      appointment: "Cita",
      exercise: "Ejercicio",
      diet: "Dieta",
      labWork: "Laboratorio",
      other: "Otro",
    },
    form: {
      taskTitle: "Título de la tarea",
      taskTitlePlaceholder: "Ingresa la descripción de la tarea",
      priority: "Prioridad",
      selectPriority: "Seleccionar prioridad",
      category: "Categoría",
      selectCategory: "Seleccionar categoría",
      dueDate: "Fecha de vencimiento (opcional)",
      notes: "Notas (opcional)",
      notesPlaceholder: "Agrega detalles o instrucciones adicionales",
      addTask: "Agregar tarea",
      addingTask: "Agregando...",
    },
    item: {
      overdueBy: "Vencida por",
      due: "Vence",
    },
  },
  userNav: {
    homePage: "Página de inicio",
    accountSettings: "Configuración de cuenta",
    adminPanel: "Panel de administración",
    logout: "Cerrar sesión",
    avatarAlt: "Avatar de usuario",
  },
  admin: {
    nav: {
      dashboard: "Panel de control",
      users: "Usuarios",
      patients: "Pacientes",
      systemSettings: "Configuración del sistema",
      roles: "Roles",
      permissions: "Permisos",
      settings: "Configuraciones",
      cache: "Gestión de caché",
    },
    userMenu: {
      accountSettings: "Configuración de cuenta",
      logout: "Cerrar sesión",
      avatarAlt: "Avatar de usuario",
    },
    dashboard: {
      metaTitle: "Panel de control",
      breadcrumb: "Panel de control",
      greetingTemplate: "👋 Hola, {name}",
      description:
        "Supervisa las operaciones del marketplace, campañas, exportaciones y pagos.",
      metrics: {
        totalCampaigns: {
          title: "Total de campañas",
          helper: "Programas del marketplace rastreados",
        },
        activeConsents: {
          title: "Consentimientos activos",
          helper: "Aprobaciones de pacientes en campañas",
        },
        pendingExports: {
          title: "Exportaciones pendientes",
          helper: "Trabajos en cola o en proceso",
        },
        pendingPayouts: {
          title: "Pagos pendientes",
          helper: "Asientos en espera de procesamiento",
        },
      },
      campaignManagement: {
        title: "Gestión de campañas",
        description:
          "Revisa estado, salud de consentimientos y activa pagos por campaña.",
        headers: {
          campaign: "Campaña",
          reward: "Recompensa",
          consents: "Consentimientos",
          pending: "Pendientes",
          lastExport: "Última exportación",
          status: "Estado",
          actions: "Acciones",
        },
        rewardTypeFallback: "tarjeta de regalo",
        consentsActive: "activos",
        consentsRevoked: "revocados",
        pendingExportsLabel: "Exportaciones",
        pendingRewardsLabel: "Recompensas",
        lastExportEmpty: "Sin exportaciones",
        statusSelectLabel: "Selecciona estado de campaña",
        queuePayouts: {
          idle: "Encolar pagos",
          pending: "Encolando…",
        },
      },
      recentConsents: {
        title: "Consentimientos recientes",
        description:
          "Revisa aprobaciones de pacientes y lanza exportaciones manuales.",
        headers: {
          patient: "Paciente",
          campaign: "Campaña",
          status: "Estado",
          updated: "Actualizado",
          export: "Exportar",
        },
        statusActive: "Activo",
        statusRevoked: "Revocado",
        patientUnknown: "Desconocido",
        emailUnknown: "Sin correo",
        exportButtons: {
          idle: "Solicitar exportación",
          pending: "Solicitando…",
        },
      },
      audit: {
        title: "Actividad de auditoría",
        description: "Últimos eventos del marketplace",
        realtime: "En tiempo real",
        empty: "Aún no hay entradas de auditoría.",
        actorSystem: "Sistema",
        viewFullLog: "Ver registro completo",
      },
      exportJobs: {
        title: "Trabajos de exportación",
        description: "Exportaciones de campaña en cola o en proceso",
        empty: "No se encontraron trabajos de exportación.",
        requestedByTemplate: "Solicitado por {name}",
        created: "Creado",
        completed: "Completado",
        notAvailable: "—",
      },
      paymentBatches: {
        title: "Lotes de pago",
        description: "Envíos de pago recientes",
        empty: "Aún no se han creado lotes de pago.",
        batchLabelTemplate: "Lote {id}",
        itemCountTemplate: "{count} elementos",
        submitted: "Enviado",
        notes: "Notas",
        noNotes: "—",
      },
      toasts: {
        statusUpdated: "Estado de campaña actualizado",
        statusUpdateFailed: "No se pudo actualizar el estado",
        payoutQueued: "Lote de pago encolado",
        payoutQueueFailed: "No se pudo encolar el pago",
        exportRequested: "Solicitud de exportación enviada",
        exportRequestFailed: "No se pudo solicitar la exportación",
      },
    },
  },
  supportWorkspace: {
    assistant: {
      bannerTitle: "Conversaciones del asistente de IA (solo lectura)",
      bannerDescription:
        "Estás viendo el historial de conversaciones del asistente del paciente. El equipo de apoyo no puede enviar mensajes en su nombre.",
      cardTitle: "Asistente de IA",
      cardDescription:
        "Consulta las conversaciones del paciente con el asistente de IA.",
      empty:
        "El paciente aún no ha iniciado conversaciones con el asistente de IA.",
      sidebarTitle: "Conversaciones",
      threadFallbackTitle: "Conversación sin título",
      startedTemplate: "Iniciada hace {distance}",
      selectThread: "Selecciona una conversación para ver mensajes",
      noMessages: "No hay mensajes en esta conversación.",
      readOnlyNote:
        "Vista solo de lectura. El equipo de apoyo no puede enviar mensajes en este hilo.",
    },
    messages: {
      noThreadTitle: "Hilo de mensajes",
      noThreadDescription:
        "Aún no existe un hilo con este paciente. Se creará cuando envíes tu primer mensaje.",
      conversationTitleTemplate: "Conversación con {name}",
      unreadBadgeTemplate: "{count} sin leer",
      emptyState: "Sin mensajes. Inicia la conversación abajo.",
      senderLabels: {
        patient: "Paciente",
        you: "Tú",
      },
      statusLabels: {
        read: "Leído",
        sent: "Enviado",
      },
      selectThreadPrompt: "Elige una conversación para ver mensajes",
      quickRepliesLabel: "Respuestas rápidas:",
      quickRepliesPlaceholder: "Seleccionar plantilla",
      textareaPlaceholder: "Escribe tu mensaje...",
      send: "Enviar",
      sending: "Enviando...",
      cannedResponses: {
        followUp: {
          label: "Se requiere seguimiento",
          content:
            "Hola, noté que esto requiere seguimiento. ¿Podrías dar más detalles?",
        },
        documentsReviewed: {
          label: "Documentos revisados",
          content:
            "He revisado tus documentos y todo se ve bien. Avísame si tienes preguntas.",
        },
        appointmentReminder: {
          label: "Recordatorio de cita",
          content:
            "Recordatorio de tu próxima cita. Confirma si podrás asistir.",
        },
        thankYou: {
          label: "Gracias",
          content:
            "Gracias por compartir esta información. La revisaré y te responderé pronto.",
        },
      },
      formatRelativeFallbacks: {
        unknown: "desconocido",
        recently: "recientemente",
      },
      threadStartedTemplate: "Iniciada hace {distance}",
      noConversationSelected: "Selecciona una conversación para ver mensajes",
    },
  },
  dashboard: {
    title: "Panel de control",
    uploadDocument: "Subir documento",
    reviewTimeline: "Revisar línea de tiempo",
    inviteSupportTeam: "Invitar miembro del equipo de apoyo",
    getSecondOpinion: "Segunda opinión",
    greeting: "¡Hola, {preferredName}!",
    sidebar: {
      patientHub: "Centro del paciente",
      carePlanVersionTemplate: "Plan de cuidados v{version}",
      items: {
        overview: "Resumen",
        supportTeam: "Equipo de apoyo",
        documents: "Centro de documentos",
        selfReports: "Auto-reportes",
        todos: "Lista de tareas",
        timeline: "Línea de tiempo",
        biomarkers: "Biomarcadores",
        guidelines: "Guías",
        deepSearch: "Búsqueda profunda",
        trials: "Ensayos",
        assistant: "Asistente",
        marketplace: "Contribución a I+D",
      },
    },
    sidebarCaregiver: {
      supportHub: "Centro del equipo de apoyo",
      patientsCountTemplate: "Pacientes ({count})",
      items: {
        overview: "Resumen",
        myPatients: "Mis pacientes",
        todos: "Lista de tareas",
        messages: "Mensajes",
      },
      roleCard: {
        title: "Rol del equipo de apoyo",
        description:
          "Tienes acceso a los datos de salud del paciente y puedes comunicarte de forma segura a través de mensajes.",
      },
    },
    overview: {
      title: "Tu panel de control",
      breadcrumb: "Resumen",
      welcomeBack: "Bienvenido de nuevo",
      healthSummary: "Aquí está tu resumen de salud actual.",
      pendingReviews: "Próximas tareas",
      document: "documento",
      documents: "documentos",
      upcomingEvents: "Próximos eventos",
      none: "Ninguno",
      assistantStatus: "Estado del análisis de guías",
      ready: "Listo",
      wakingUp: "Despertando",
      totalDocuments: "Total de documentos",
      timelineEventsTracked: "Eventos de línea de tiempo rastreados",
      biomarkersTracked: "Biomarcadores rastreados",
      selfReportsThisWeek: "Auto-reportes esta semana",
      latestDocuments: "Últimos documentos",
      latestDocumentsDescription: "Tus documentos más recientes y su estado.",
      buildYourHealthRecord: "Construye tu historial de salud",
      buildYourHealthRecordDescription:
        "Comienza subiendo tu primer registro médico. Polaris lo organizará automáticamente y generará resúmenes y entradas de línea de tiempo para ti.",
      uploadDocumentAction: "Subir documento",
      autoExtractTip:
        "Polaris extrae automáticamente diagnósticos, medicamentos y biomarcadores para que aparezcan en el centro en segundos.",
      untitledDocument: "Documento sin título",
      uploaded: "Subido",
      recentTimelineEvents: "Eventos recientes de la línea de tiempo",
      recentTimelineEventsDescription:
        "Hitos clave y actividades de tu viaje de salud.",
      timelineStartsHere: "Tu línea de tiempo de salud comienza aquí",
      timelineStartsHereDescription:
        "A medida que agregues documentos, los hitos clave aparecerán automáticamente. También puedes agregar tus propios eventos, como citas o tratamientos.",
      openTimeline: "Abrir línea de tiempo",
      visitBrief: "¿Necesitas un resumen de visita?",
      visitBriefDescription:
        "Inicia una entrada de línea de tiempo para generar un resumen imprimible para tu próxima cita.",
      createTimelineEntry: "Crear entrada de línea de tiempo",
      biomarkerHighlights: "Destacados de biomarcadores",
      biomarkerHighlightsDescription:
        "Tus últimos resultados de laboratorio e información impulsada por IA.",
      trackedBiomarker: "biomarcador rastreado",
      trackedBiomarkers: "biomarcadores rastreados",
      flaggedValue: "valor marcado",
      flaggedValues: "valores marcados",
      trackFirstBiomarker: "Rastrea tu primer biomarcador",
      trackFirstBiomarkerDescription:
        "Los documentos que agregues ahora poblarán automáticamente los laboratorios aquí. Registra una lectura manualmente si quieres capturar algo que aún no está en tu historial.",
      logBiomarker: "Registrar biomarcador",
      baselineLabsTip:
        "Trae laboratorios de referencia de los últimos 90 días—Polaris resaltará los valores fuera de rango al instante.",
      observed: "Observado",
      range: "Rango",
      selfReportedNotes: "Notas auto-reportadas",
      selfReportedNotesDescription:
        "Tus entradas recientes de síntomas y notas.",
      entryLogged: "entrada registrada",
      entriesLogged: "entradas registradas",
      categoryTracked: "categoría rastreada",
      categoriesTracked: "categorías rastreadas",
      highSeverityNote: "nota de alta severidad",
      highSeverityNotes: "notas de alta severidad",
      captureHowYouFeel: "Captura cómo te sientes",
      captureHowYouFeelDescription:
        "Notas diarias cortas ayudan a tu equipo de cuidado a ver qué funciona. Comienza con síntomas, estado de ánimo o efectos de medicamentos.",
      addSelfReport: "Agregar auto-reporte",
      sharingPatternTip:
        "¿Compartiendo un patrón con tu equipo de apoyo? Etiqueta tu nota para que reciban la actualización en su resumen.",
      symptom: "Síntoma:",
      unableToLoadDashboard: "No se pudo cargar el panel de control",
      unableToLoadDashboardDescription:
        "Por favor, actualiza la página o inténtalo de nuevo en unos momentos.",
      workflowIllustrations: {
        title: "Tu viaje en Polaris",
        description:
          "Transforma los registros médicos sin procesar en una línea de tiempo estructurada, un panel de biomarcadores y una guía clínica clara en tres pasos.",
        cta: "Comenzar",
        steps: {
          uploadRecords: {
            title: "Sube tus registros",
            description:
              "Carga imágenes, notas e informes de laboratorio. Polaris estructura cada página y extrae automáticamente biomarcadores, medicamentos y contexto de visita.",
            badge: "Documentos",
          },
          seeTimeline: {
            title: "Revisa tu línea de tiempo",
            description:
              "Cada documento alimenta la línea de tiempo de Polaris, resalta hitos y biomarcadores para que puedas seguir tendencias sin hojas de cálculo.",
            badge: "Línea de tiempo",
          },
          reviewGuidelines: {
            title: "Revisa las guías",
            description:
              "Una guía integral al estilo NCCN/ESMO destila lo que aplica para ti, destaca estudios pendientes y te prepara para conversaciones informadas.",
            badge: "Guías",
          },
        },
        advanced: {
          title: "Herramientas avanzadas",
          badge: "Funciones Pro",
          description:
            "Copilotos para investigaciones más profundas y planificación del cuidado.",
          tools: {
            secondOpinion: {
              title: "Resumen para segunda opinión",
              description:
                "Empaqueta tu registro de Polaris en un resumen listo para el clínico que resalta biomarcadores clave, preguntas y seguimientos sugeridos.",
              tag: "Revisión clínica",
              highlights: [
                "Resúmenes de visita",
                "Preguntas para especialistas",
              ],
            },
            deepSearch: {
              title: "Espacio de trabajo Deep Search",
              description:
                "Formula preguntas complejas sobre tus documentos, la investigación más reciente y conjuntos de referencia—Polaris cita cada respuesta que entrega.",
              tag: "Investigación",
              highlights: ["Respuestas entre documentos", "Ideas guardadas"],
            },
            trialMatching: {
              title: "Coincidencia de ensayos",
              description:
                "Explora al instante ensayos de medicina de precisión que coincidan con tus biomarcadores, diagnóstico, ubicación y línea de tratamiento.",
              tag: "Nuevas opciones",
              highlights: [
                "Filtros de elegibilidad",
                "Seguimiento con un clic",
              ],
            },
          },
        },
      },
    },
    caregiver: {
      title: "Panel del equipo de apoyo",
      breadcrumb: "Resumen",
      welcomeBack: "¡Bienvenido de nuevo, {name}!",
      supportingPatient: "Estás apoyando a {count} paciente.",
      supportingPatients: "Estás apoyando a {count} pacientes.",
      description:
        "Este es tu espacio para gestionar invitaciones, revisar actualizaciones y comunicarte de forma segura.",
      activePatients: "Pacientes activos",
      secureAccess: "Tienes acceso seguro",
      pendingInvitations: "Invitaciones pendientes",
      waitingResponse: "Esperando tu respuesta",
      unreadThreads: "Hilos no leídos",
      newMessages: "Nuevos mensajes para revisar",
      activePatientsCount: "Pacientes activos ({count})",
      secureAccessDescription:
        "Tienes acceso seguro a los siguientes pacientes.",
      readyToSupport: "Listo para apoyar",
      readyToSupportDescription:
        "Una vez que un paciente acepte tu invitación para unirse a su equipo de cuidado, aparecerá aquí.",
      pendingInvitationsCount: "Invitaciones pendientes ({count})",
      acceptInvitations:
        "Acepta estas invitaciones para comenzar a colaborar en su viaje de salud.",
      allCaughtUp: "Todo al día",
      noPendingInvitations: "No tienes invitaciones pendientes ahora mismo.",
      relationship: "Relación:",
      unreadMessages: "Mensajes no leídos",
      upToDate: "Al día",
      joined: "Se unió",
      invited: "Invitado",
      viewMessages: "Ver mensajes",
      manageAccess: "Gestionar acceso",
      invitationPending: "Invitación pendiente",
      reviewInvitation: "Revisar invitación",
      justNow: "justo ahora",
    },
    documents: {
      title: "Centro de documentos",
      breadcrumb: "Documentos",
      pageTitle: "Tu centro de documentos",
      pageDescription:
        "Este es tu espacio central para todos los registros de salud. Rastrea su estado y ve información impulsada por IA a medida que se genera.",
      upload: {
        dragDrop: "Arrastra y suelta documentos aquí, o ",
        browse: "busca archivos",
        acceptsTemplate: "Acepta PDF, JPEG, PNG · hasta {size}MB cada uno",
        features: {
          triage: {
            title: "Clasificación inteligente",
            description:
              "Los documentos se ponen en cola para extracción de IA inmediatamente después de subirlos.",
          },
          storage: {
            title: "Almacenamiento seguro",
            description:
              "Los archivos están encriptados en reposo y nunca salen de tu región de Cloudflare.",
          },
        },
        messages: {
          invalidTypeTemplate: "{file} no es un tipo de archivo admitido.",
          tooLargeTemplate: "{file} supera el límite de {size}MB.",
          successTemplate: "{file} se cargó correctamente.",
          unexpectedResponse: "Respuesta del servidor inesperada.",
          uploadFailed:
            "Error al cargar el archivo. Por favor, inténtalo de nuevo.",
          unreachable: "No se pudo conectar con el servidor.",
        },
      },
      detail: {
        metaTitle: "Documento",
        metaTitleDocument: "Documentos",
        breadcrumb: "Documentos",
        breadcrumbDocument: "Detalle del documento",
        backToDocuments: "Volver a documentos",
        document: "Documento",
        documentDetail: "Detalle del documento",
        uploaded: "Subido",
        source: "Fuente",
        assistantQuickTake: "Resumen rápido del asistente",
        notSummarized:
          "Este documento aún no ha sido resumido. Reintenta la ingesta para generar una vista narrativa.",
        tokensProcessed: "{count} tokens procesados",
        highlightedFindings: "Hallazgos destacados",
        fullText: "Texto completo",
        clinicalNotes: "Notas clínicas",
        original: "Original",
        inlineViewer: "Visor en línea",
        structuredTextNotAvailable:
          "El texto estructurado aún no está disponible para este documento. Reintenta la ingesta una vez que el OCR haya completado.",
        reviewTab: "Revisar",
        reviewInstructions:
          "Edita el resumen en markdown a continuación. Los cambios reemplazarán la salida de Gemini mostrada en la pestaña de texto completo.",
        reviewPlaceholder:
          "Agrega el markdown limpio que quieres que lean los pacientes y asistentes.",
        markAsReviewed: "Marcar como revisado",
        reviewOptionalLabel: "Paso opcional",
        notReviewedYet: "Aún no revisado.",
        reviewStatusNotReviewed: "No revisado",
        reviewedByCareTeam: "Revisado por el equipo de cuidado",
        reprocessWithGemini: "Reprocesar con Gemini",
        reprocessing: "Reprocesando…",
        extractionDetails: "Detalles de extracción",
        extractionModelLabel: "Modelo",
        extractionLatencyLabel: "Latencia",
        extractionFileSizeLabel: "Tamaño del archivo",
        extractionStrategyLabel: "Estrategia",
        extractionReviewedLabel: "Revisado",
        manualReviewLabel: "Revisión manual",
        geminiPdfLabel: "Gemini PDF",
        geminiImageLabel: "Gemini Imagen",
        downloadOriginal: "Descargar original",
        addNotePlaceholder: "Agrega una nota u observación…",
        contextOptional: "Contexto (opcional)",
        useSelectedText: "Usar texto seleccionado",
        pasteExcerptPlaceholder:
          "Pega un extracto relevante o deja que Polaris capture un destacado.",
        maxCharacters:
          "Máximo 500 caracteres. La selección se guarda con tu nota.",
        saving: "Guardando…",
        saveNote: "Guardar nota",
        notesAndHighlights: "Notas y destacados",
        noAnnotations:
          "Aún no hay anotaciones. Captura conclusiones o preguntas para discutir con tu equipo de cuidado.",
        added: "Agregado",
        documentMetadata: "Metadatos del documento",
        operationalDetails: "Detalles operacionales y seguimiento.",
        priority: "prioridad",
        version: "v{version}",
        uploadedLabel: "Subido",
        checksum: "Suma de verificación",
        lastUpdate: "Última actualización",
        archived: "Archivado",
        downloadOriginalButton: "Descargar original",
        openInNewTab: "Abrir en nueva pestaña",
        documentDetails: "Detalles del documento",
        titleLabel: "Título",
        titlePlaceholder: "ej. Informe de resonancia",
        documentTypeLabel: "Tipo de documento",
        documentTypePlaceholder:
          "Resultado de laboratorio, imagen, referencia…",
        saveChanges: "Guardar cambios",
        retryIngestion: "Reintentar ingesta",
        jobStatus: {
          completed: "Completado",
          failed: "Fallido",
          canceled: "Cancelado",
          needsManualReview: "Revisión manual",
          queued: "En cola",
          processing: "Procesando...",
          contentIngestion: "Ingesta de contenido...",
          geminiExtraction: "Extracción Gemini...",
          structuredExtraction: "Extracción estructurada...",
          entityPersistence: "Persistencia de entidades...",
        },
        requeuing: "Volviendo a poner en cola…",
        retryIngestionDescription:
          "Reenvía este documento a la cola de ingesta. Úsalo si está atascado en procesamiento o falló recientemente.",
        returnToStandardPriority: "Volver a prioridad estándar",
        escalateToHighPriority: "Escalar a alta prioridad",
        standardPriorityDescription:
          "La prioridad estándar enruta el documento a través de la cola de lotes habitual.",
        highPriorityDescription:
          "La alta prioridad mueve el documento a la cola acelerada.",
        updating: "Actualizando…",
        dangerZone: "Zona de peligro",
        dangerZoneDescription:
          "Eliminar remueve este documento y los insights asociados.",
        deleteDocument: "Eliminar documento",
        deleteDocumentTitle: "¿Eliminar este documento?",
        deleteDocumentDescription:
          "Esta acción no se puede deshacer. El archivo original, anotaciones e insights de IA serán eliminados.",
        cancel: "Cancelar",
        delete: "Eliminar",
        deleting: "Eliminando…",
        aiInsight: "Insight de IA",
        summariesGenerated:
          "Resúmenes generados del contenido enriquecido del documento.",
        notProcessed:
          "Este documento aún no ha sido procesado por el asistente.",
        tokensProcessedLabel: "Tokens procesados: {count}",
        processingHistory: "Historial de procesamiento",
        queueAttempts: "Intentos de cola, reintentos e información de errores.",
        noJobs: "Aún no se han registrado trabajos para este documento.",
        queued: "En cola",
        status: "Estado",
        attempts: "Intentos",
        completed: "Completado",
        error: "Error",
        extractedEntities: "Entidades extraídas",
        structuredValues:
          "Valores estructurados capturados durante el análisis.",
        noEntities: "No se extrajeron entidades estructuradas.",
        type: "Tipo",
        value: "Valor",
        confidence: "Confianza",
        revisionHistory: "Historial de revisiones",
        loggedActions:
          "Acciones registradas y eventos de versión para este documento.",
        exportAudit: "Exportar auditoría (CSV)",
        noRevisions: "Aún no se han registrado eventos de revisión.",
      },
      list: {
        error: {
          title: "Se produjo un problema al cargar tus documentos.",
          retryLabel: "Intentar de nuevo",
        },
        filters: {
          all: "Todos",
          pending: "Pendientes",
          processing: "En proceso",
          manual_review: "Revisión manual",
          ready: "Listos",
          failed: "Fallidos",
          archived: "Archivados",
        },
        table: {
          document: "Documento",
          status: "Estado",
          priority: "Prioridad",
          uploaded: "Fecha de subida",
          queueStatus: "Estado en cola",
          summary: "Resumen",
          aiStatus: "Estado de la IA",
          queueStatusNoJobs: "No hay tareas pendientes",
          queueStatusWaitingTemplate: "En espera de análisis desde {time}",
          queueStatusNotAvailable: "n/d",
          summaryAwaiting: "A la espera del resumen de IA",
          aiInsight: "Insight de IA",
          documentUntitled: "Documento sin título",
          documentUnknownType: "Tipo desconocido",
          mobileViewDetails: "Ver detalles",
          mobileDownload: "Descargar",
          mobileShowingTemplate: "Mostrando {count} documento(s)",
        },
        empty: {
          message:
            "Ningún documento coincide con el filtro actual. Prueba a seleccionar otro estado.",
        },
        rowActions: {
          ariaLabel: "Abrir acciones del documento",
          viewDetails: "Ver detalles",
          downloadOriginal: "Descargar original",
          delete: "Eliminar",
          confirmTitle: "¿Eliminar documento?",
          confirmDescription:
            "Esta acción eliminará el documento y todos los datos asociados, incluidos eventos de la línea de tiempo, biomarcadores, insights de IA, anotaciones y resúmenes en caché. Esta acción no se puede deshacer.",
          confirmCancel: "Cancelar",
          confirmDelete: "Eliminar",
          confirmDeleting: "Eliminando…",
          toastDeleted: "Documento eliminado.",
        },
      },
    },
    assistant: {
      breadcrumb: "Asistente",
      heroTitle: "Espacio de trabajo del asistente IA",
      heroDescription:
        "Continúa conversaciones, usa indicaciones rápidas y transmite respuestas de IA en tiempo real con conciencia contextual inteligente.",
      sidebar: {
        title: "Conversaciones",
        description: "Vuelve a un hilo anterior o comienza uno nuevo.",
        newChatAria: "Iniciar un nuevo chat",
        empty:
          "Aún no hay conversaciones. Inicia un nuevo chat para comenzar tu viaje con IA.",
      },
      header: {
        newConversation: "Nueva conversación",
        updatedAgo: "Actualizado {distance}",
        readyFirstMessage: "Listo para tu primer mensaje",
        messagesCount: "{count} mensajes",
      },
      input: {
        placeholder:
          "Pide al asistente resúmenes, próximos pasos o seguimientos…",
      },
      toasts: {
        sendFailed:
          "Error al enviar el mensaje. Por favor, inténtalo de nuevo.",
        selectConversation:
          "Selecciona una conversación antes de enviar un mensaje.",
        waitStreaming: "Por favor, espera a que termine la respuesta actual.",
      },
      stats: {
        online: "En línea y listo",
        idle: "Inactivo",
        prompts: "Indicaciones",
        responses: "Respuestas",
        thisWeek: "esta semana",
        flagged: "Marcados",
        biomarkers: "biomarcadores",
        latestDoc: "Último doc:",
        untitled: "Sin título",
        nextEvent: "Próximo evento:",
        onDate: "el",
      },
      empty: {
        title: "Inicia tu conversación",
        description:
          "Pregunta sobre tus documentos, prepárate para próximas citas o solicita resúmenes listos para tu equipo de apoyo. Tu asistente de IA está aquí para ayudarte en cada paso.",
        features: {
          documentAnalysis: "Análisis de documentos",
          visitPreparation: "Preparación de citas",
          healthSummaries: "Resúmenes de salud",
          biomarkerInsights: "Información de biomarcadores",
        },
      },
    },
    messages: {
      breadcrumb: "Mensajes",
      pageTitle: "Mensajería segura",
      pageDescriptionPatient:
        "Comunícate de forma segura con tu equipo de apoyo.",
      pageDescriptionCaregiver: "Comunícate de forma segura con tus pacientes.",
      threadsTitle: "Conversaciones",
      emptyThreads: {
        title: "Aún no hay conversaciones",
        descriptionPatient:
          "Comienza invitando a un miembro del equipo de apoyo a tu círculo de cuidado.",
        descriptionCaregiver:
          "Espera a que un paciente te invite a su equipo de apoyo.",
      },
      selectThread: {
        title: "Selecciona una conversación",
        description:
          "Elige una conversación de la lista para ver los mensajes.",
      },
      threadItem: {
        noMessages: "Aún no hay mensajes",
      },
      input: {
        label: "Escribe tu mensaje",
        placeholder: "Escribe tu mensaje... (Cmd/Ctrl + Enter para enviar)",
        shortcutHint: "Presiona Cmd/Ctrl + Enter para enviar",
        sendAria: "Enviar mensaje",
      },
      toasts: {
        sent: "Mensaje enviado",
        sentLive: "Mensaje enviado exitosamente",
        sendFailed: "Error al enviar el mensaje",
      },
    },
    caregivers: {
      breadcrumb: "Equipo de apoyo",
      pageTitle: "Mi equipo de apoyo",
      pageDescriptionTemplate:
        "{name}, invita a familiares o amigos para acceder a tus datos de salud de forma segura. Tú controlas quién ve qué y puedes revocar el acceso en cualquier momento.",
      invite: {
        title: "Invitar a un miembro del equipo de apoyo",
        description:
          "Envía un correo de invitación. Necesitarán crear una cuenta o iniciar sesión para aceptar.",
        form: {
          emailLabel: "Correo electrónico",
          emailPlaceholder: "apoyo@ejemplo.com",
          relationshipLabel: "Relación (opcional)",
          relationshipPlaceholder: "Mamá, esposo/a, amigo/a…",
          sendButton: "Enviar invitación",
        },
      },
      empty: {
        title: "Aún no hay miembros en el equipo de apoyo",
        description:
          "Invita a alguien para que te apoye compartiendo tus datos de salud de forma segura.",
      },
      active: {
        title: "Equipo de apoyo activo ({count})",
        description:
          "Estos miembros del equipo de apoyo han aceptado y pueden acceder a tus datos.",
      },
      pending: {
        title: "Invitaciones pendientes ({count})",
        description:
          "Esperando que los miembros del equipo de apoyo acepten sus invitaciones.",
      },
      revoked: {
        title: "Acceso revocado ({count})",
        description: "Estos miembros del equipo de apoyo ya no tienen acceso.",
      },
      card: {
        access: {
          canEditTitle: "Puede editar datos",
          canEditDescription:
            "Este miembro puede agregar o modificar tus datos.",
          viewOnlyTitle: "Acceso de solo lectura",
          viewOnlyDescription:
            "Este miembro puede ver actualizaciones pero no puede editarlas.",
          editToggleLabel: "Derechos de edición",
          editToggleAriaEnable: "Habilitar derechos de edición para {name}",
          editToggleAriaDisable: "Deshabilitar derechos de edición para {name}",
        },
        meta: {
          invited: "Invitado {time}",
          accepted: "Aceptado {time}",
          revoked: "Revocado {time}",
        },
        revokeButton: "Revocar acceso",
        sendingInvitation: "Enviando invitación...",
        pending: "pendiente",
        status: {
          pending: "Pendiente",
          accepted: "Aceptado",
          revoked: "Revocado",
        },
      },
      toasts: {
        inviteSent: "Invitación enviada",
        accessRevoked: "Acceso revocado",
        permissionsUpdated: "Permisos del equipo de apoyo actualizados",
      },
    },
    patients: {
      breadcrumb: "Mis pacientes",
      pageTitle: "Mis pacientes",
      pageDescriptionTemplate:
        "{name}, tienes acceso seguro a los datos de salud de los pacientes que te han invitado. Puedes ver sus registros de salud y comunicarte a través de mensajería segura.",
      empty: {
        title: "Aún no hay pacientes",
        description:
          "Espera a que un paciente te invite a su equipo de apoyo. Una vez que acepten, los verás aquí.",
      },
      active: {
        title: "Pacientes activos ({count})",
        description:
          "Tienes acceso a los datos de salud y mensajería de estos pacientes.",
      },
      pending: {
        title: "Invitaciones pendientes ({count})",
        description:
          "Estos pacientes te han invitado pero aún no has aceptado.",
      },
      card: {
        relationshipPrefix: "Relación: {relationship}",
        status: {
          pending: "Pendiente",
          accepted: "Aceptado",
          revoked: "Revocado",
        },
        meta: {
          invited: "Invitado {time}",
          accepted: "Aceptado {time}",
        },
        actions: {
          message: "Mensaje",
          acceptInvitation: "Aceptar invitación",
        },
        pending: "pendiente",
      },
    },
    timeline: {
      breadcrumb: "Línea de tiempo",
      pageTitle: "Tu línea de tiempo de salud",
      pageDescription:
        "Cada documento procesado se convierte en un hito fechado automáticamente. Filtra, exporta o agrega tus propios eventos cuando necesites más detalle.",
      dateRange: {
        all: "Todo el tiempo",
        last3m: "Últimos 3 meses",
        last6m: "Últimos 6 meses",
        last1y: "Último año",
      },
      dateAgo: {
        today: "Hoy",
        daysAgoTemplate: "hace {count} días",
      },
      moreEventsTemplate: "+{count} eventos más",
      eventTypes: {
        milestone: "Hito",
        document: "Documento",
        biomarker: "Biomarcador",
        appointment: "Cita",
        treatment: "Tratamiento",
        alert: "Alerta",
        medication: "Medicación",
        diagnosis: "Diagnóstico",
        test: "Prueba",
        scan: "Escaneo",
        consultation: "Consulta",
        surgery: "Cirugía",
      },
      status: {
        completed: "Completado",
        pending: "Pendiente",
        cancelled: "Cancelado",
        upcoming: "Próximo",
      },
      severity: {
        low: "Baja",
        medium: "Media",
        high: "Alta",
      },
      filters: {
        label: "Filtrar eventos de línea de tiempo",
        placeholder: "Filtrar por tipo de evento",
        allEvents: "Todos los eventos",
      },
      views: {
        enhanced: "Vista mejorada",
        classic: "Vista clásica",
      },
      showingCount: "Mostrando {filtered} de {total} eventos.",
      actions: {
        print: "Imprimir línea de tiempo",
        exportCsv: "Exportar CSV",
      },
      empty:
        "Ningún evento coincide con este filtro. Polaris continúa agregando entradas en el momento en que nuevos documentos terminan de procesarse.",
      group: {
        unscheduled: "Sin programar",
      },
      event: {
        sourceLinked: "Fuente: Documento vinculado",
      },
      csv: {
        headers: {
          date: "Fecha",
          type: "Tipo",
          title: "Título",
          description: "Descripción",
          documentId: "ID del documento",
          status: "Estado",
        },
      },
    },
    selfReports: {
      breadcrumb: "Auto-reportes",
      pageTitle: "Notas auto-reportadas",
      pageDescription:
        "Síntomas diarios, actualizaciones de bienestar y notas ingresadas por el paciente.",
      filter: {
        label: "Filtrar auto-reportes",
        placeholder: "Filtrar por categoría",
        all: "Todas las categorías",
      },
      empty:
        "No hay auto-reportes disponibles para este filtro. Agrega una nueva nota para mantener al asistente informado.",
      list: {
        symptom: "Síntoma: {value}",
        severity: "Severidad: {value}",
      },
      dialog: {
        trigger: "Agregar nota",
        title: "Agregar auto-reporte",
        description:
          "Registra una actualización rápida para que el asistente y tu equipo de cuidado puedan monitorear tendencias entre visitas.",
        form: {
          categoryLabel: "Categoría",
          categoryPlaceholder: "ej. síntoma, estado de ánimo",
          categorySuggestionsLabel: "Categorías sugeridas",
          categorySuggestions: {
            symptom: "Síntoma",
            mood: "Estado de ánimo",
            medication: "Medicación",
            treatment: "Tratamiento",
            sleep: "Sueño",
            energy: "Energía",
          },
          recordedLabel: "Registrado el",
          symptomLabel: "Síntoma (opcional)",
          symptomPlaceholder: "¿Qué cambió?",
          severityLabel: "Severidad",
          severityPlaceholder: "Seleccionar severidad",
          notesLabel: "Notas",
          notesPlaceholder:
            "Comparte lo que notaste, cómo te sientes o cualquier cosa que valga la pena señalar.",
          saveButton: "Guardar nota",
          saving: "Guardando...",
          cancel: "Cancelar",
        },
      },
      toasts: {
        saved: "Auto-reporte capturado.",
        saveError:
          "No pudimos guardar esa nota. Por favor, inténtalo de nuevo.",
        invalid: "Revisa los campos resaltados e inténtalo de nuevo.",
      },
    },
    trials: {
      breadcrumb: "Ensayos",
      pageTitle: "Descubrimiento de ensayos clínicos",
      pageDescriptionTemplate:
        "{name}, estas coincidencias combinan recomendaciones de Polaris con investigación profunda. Revisa la elegibilidad, aplica filtros y crea un resumen que puedes compartir con confianza.",
      matching: {
        title: "Motor de coincidencias de ensayos",
        statusLabels: {
          pending: "Pendiente",
          queued: "En cola",
          processing: "Procesando",
          completed: "Completado",
          failed: "Error",
          idle: "Emparejamiento no iniciado",
        },
        descriptions: {
          recently: "hace poco",
          completed: "Última ejecución completada {time}.",
          failed: "El último intento {time} falló.",
          failedWithError: "El último intento {time} falló: {error}",
          processing:
            "El emparejamiento está en curso; puede tardar unos minutos.",
          queued:
            "Esperando a que la cola ejecute la solicitud de emparejamiento más reciente.",
          idle: "Ejecuta el emparejamiento de ensayos para generar recomendaciones.",
        },
        matches: {
          singular: "{count} ensayo guardado de la última ejecución.",
          plural: "{count} ensayos guardados de la última ejecución.",
          none: "Aún no se han guardado ensayos.",
        },
        updatedLabel: "Actualizado {time}",
        assessment: {
          label: "Profundidad del análisis",
          descriptionTemplate:
            "Revisaremos en profundidad los primeros {limit} ensayos (hasta {max}). {hint}",
          selectAria: "Selector de profundidad de análisis",
          placeholder: "Selecciona profundidad",
          optionTemplate: "Primeros {count} ensayos",
          hints: {
            fastest: "Ejecución más rápida (~15 s).",
            balanced: "Profundidad equilibrada (~30-45 s).",
            deeper: "Revisión más profunda (~1 min).",
            thorough: "Revisión exhaustiva (~2+ min).",
          },
        },
        buttons: {
          running: "Emparejamiento en curso...",
          rerun: "Volver a ejecutar",
          start: "Iniciar emparejamiento",
        },
        paymentRequiredToast:
          "Añade créditos para ejecutar la búsqueda de ensayos o evaluaciones.",
      },
      empty: {
        title: "Encontrando tus coincidencias de ensayos",
        description:
          "A medida que Polaris analiza tus registros de salud, los posibles ensayos clínicos que coincidan con tu perfil único aparecerán aquí.",
        ctaLabel: "Volver a documentos",
      },
      wizard: {
        eligibility: {
          title: "Evaluar elegibilidad",
          description:
            "Revisa tus mejores coincidencias y ve cómo tu perfil se alinea.",
        },
        filters: {
          title: "Filtrar y preseleccionar",
          description:
            "Usa filtros como ubicación y fase del ensayo para reducir tu lista.",
        },
        share: {
          title: "Compartir resumen",
          description:
            "Genera un resumen compartible para tu médico o equipo de apoyo.",
        },
      },
      hero: {
        title: "Asistente de descubrimiento de ensayos clínicos",
        descriptionTemplate:
          "{name}, estas coincidencias combinan recomendaciones de Polaris con investigación profunda. Revisa la elegibilidad, aplica filtros y crea un resumen que puedas compartir con confianza.",
      },
      eligibility: {
        headerTitle: "Tus mejores coincidencias",
        headerDescriptionTemplate:
          "Polaris analizó {total} ensayos y destacó estas fuertes coincidencias basadas en tu perfil de salud único.",
        continueToFilters: "Continuar a filtros",
        labels: {
          location: "Ubicación",
          score: "Puntuación",
          matchedCriteria: "Criterios coincidentes",
          noCriteria: "Sin criterios listados",
          nextSteps: "Próximos pasos / Info faltante",
          nothingOutstanding: "Nada pendiente",
          matchedOn: "Coincidió {time}",
        },
        infoTitle: "Cómo Polaris puntúa tus coincidencias",
        infoDescription:
          "Nuestra puntuación considera tus biomarcadores, etapa de la condición, terapias previas y ubicación. Los ensayos con puntuación alta suelen ser una buena opción y pueden requerir solo algunos detalles más para confirmar la elegibilidad.",
        badge: {
          recommendation: "Recomendación de Polaris",
          research: "Investigación profunda",
        },
        statusUnknown: "Estado desconocido",
      },
      filterBar: {
        country: "País",
        decision: "Decisión",
        phase: "Fase",
        copySelected: "Copiar seleccionados ({count})",
        showingTemplate: "{count} ensayos",
      },
      grouping: {
        targeted: "Terapia dirigida",
        immunotherapy: "Inmunoterapia",
        cell: "Terapia celular",
        other: "Otros ensayos",
      },
      filters: {
        headerTitle: "Filtrar y preseleccionar",
        subtextTemplate:
          "Mostrando {shown} de {total} coincidencias. Selecciona los ensayos que quieres incluir en tu resumen compartible.",
        recruitingFocus:
          "Enfocándonos en {count} ensayos que actualmente reclutan.",
        recruitingDisabled:
          "Mostrando todos los estados, incluidos los ensayos cerrados.",
        actions: {
          selectAllFiltered: "Seleccionar todos los filtrados",
          clearSelection: "Limpiar selección",
          continueToShare: "Continuar a compartir",
        },
        groups: {
          location: "Ubicación",
          decision: "Decisión",
          status: "Estado",
          all: "Todos",
          recruiting: "Reclutando ahora",
          statusHint:
            "El filtro de reclutamiento muestra primero los ensayos que están inscribiendo participantes.",
        },
        card: {
          sourceRecommendation: "Recomendación",
          sourceResearch: "Investigación profunda",
          statusUnknown: "Estado desconocido",
          phasePrefix: "Fase {phase}",
          remote: "Remoto",
          scoreLabel: "Puntuación {score}",
          lastAssessed: "Última evaluación {time}",
          origin: "Fuente: {origin}",
          includeInSummary: "Incluir en resumen",
          selected: "Seleccionado",
          addToSummary: "Agregar al resumen",
        },
        empty:
          "Ningún ensayo coincide con los filtros actuales. Intenta ampliar los criterios.",
      },
      share: {
        headerTitle: "Resumen compartible",
        headerDescription:
          "Selecciona qué ensayos destacar y genera un resumen listo para copiar para miembros del equipo de apoyo o médicos.",
        actions: {
          back: "Atrás",
          preparing: "Preparando…",
          copySummary: "Copiar resumen ({count})",
        },
        info: {
          title: "¿Por qué compartir este resumen?",
          description:
            "Este resumen agrupa destacados de ensayos, puntuaciones de elegibilidad y detalles clave para que tu equipo de cuidado pueda actuar rápidamente. También puedes dar este resumen al Asistente de Polaris para obtener ayuda con los próximos pasos.",
          openAssistant: "Abrir espacio de trabajo del asistente",
        },
        selectedTrials: "Ensayos seleccionados",
        adjustFilters:
          "Ajusta los filtros para ver ensayos que puedes incluir en el resumen.",
        summaryPreview: "Vista previa del resumen",
        readyBadge: "Listo para compartir",
        placeholder:
          'Selecciona ensayos y elige "Copiar resumen" para generar un briefing compartible.',
        toasts: {
          copied: "Resumen copiado al portapapeles.",
          readyTitle: "Resumen listo",
          readyDescription:
            "Copia manualmente desde la vista previa a continuación.",
          selectAtLeastOne: "Selecciona al menos un ensayo para incluir.",
        },
      },
      detailModal: {
        title: "Detalles del ensayo",
        viewOnCtGov: "Ver en ClinicalTrials.gov",
        close: "Cerrar",
        sections: {
          overview: "Resumen",
          eligibility: "Evaluación de elegibilidad",
          criteria: "Criterios coincidentes",
          missingInfo: "Información faltante",
          whyFit: "Por qué puede encajar",
          doubleCheck: "Qué revisar",
          participation: "Aspectos básicos de participación",
          nextSteps: "Próximos pasos",
        },
        labels: {
          nctId: "ID NCT",
          title: "Título",
          status: "Estado",
          phase: "Fase",
          location: "Ubicación",
          sponsor: "Patrocinador",
          decision: "Decisión",
          rationale: "Justificación",
          matchLevel: "Nivel de coincidencia",
          score: "Puntuación",
          matchedOn: "Coincidió el",
          source: "Fuente",
          origin: "Coincidencia mediante",
          none: "Ninguno",
          notSpecified: "No especificado",
          matchedCriteria: "Criterios coincidentes",
          therapyFocus: "Enfoque de terapia",
          therapyFocusUnknown: "Enfoque de terapia no identificado",
          needsClarification: "Requiere aclaración",
          matchStrength: "Fuerza de la coincidencia",
          matchedUnknown: "Momento de coincidencia no disponible",
        },
        summary: {
          title: "Resumen",
          description: "Datos clave para compartir con cuidadores o clínicos.",
        },
        buttons: {
          rerun: "Volver a evaluar",
          assessing: "Evaluando...",
        },
        notes: {
          safety:
            "Estos detalles son informativos. Confirma elegibilidad y logística con tu equipo médico y el coordinador del ensayo.",
          focus:
            "Priorizamos ensayos de terapia dirigida, inmunoterapia y terapia celular. Vuelve a ejecutar el emparejamiento si hay nuevos registros o biomarcadores.",
        },
        fallbacks: {
          rationale:
            "El resumen de elegibilidad aparecerá aquí cuando se complete la evaluación.",
          noMissing:
            "No se marcaron vacíos. Tu equipo médico puede confirmar la elegibilidad final.",
        },
        therapyFocus: {
          targeted: "Enfoque en terapia dirigida",
          immunotherapy: "Enfoque en inmunoterapia",
          cell: "Enfoque en terapia celular",
        },
      },
    },
    deepSearch: {
      breadcrumb: "Búsqueda profunda",
      pageTitle: "Investigación de búsqueda profunda",
      pageDescription:
        "Ejecuta un flujo de trabajo iterativo con Gemini + Búsqueda de Google para encontrar opciones de tratamiento frescas, evidencia clínica y citas adaptadas a tu perfil.",
      newSearch: {
        label: "¿Qué deberíamos investigar?",
        title: "Iniciar una nueva búsqueda",
        description:
          "Describe la pregunta clínica o decisión que estás explorando.",
        placeholder:
          "Ejemplo: Investigar terapias dirigidas y estrategias de combinación para cáncer de mama ER+/HER2- metastásico después de progresión con CDK4/6.",
        button: "Iniciar búsqueda profunda",
        buttonLoading: "Iniciando búsqueda profunda…",
        helper:
          "Ejecutaremos una búsqueda profunda de 3 rondas con Gemini usando Google Search: comenzar amplio, profundizar en pistas prometedoras, luego validar con estudios de caso y ensayos.",
        badges: {
          geminiWithSearch: "Gemini 3.0 + Google Search",
          rounds: "Rondas: 3",
          references: "Referencias: citas en línea + fuentes curadas",
        },
        toastSuccess:
          "Búsqueda profunda en cola. Te notificaremos cuando se complete.",
        toastError:
          "No se pudo iniciar la búsqueda profunda. Por favor, inténtalo de nuevo.",
        paymentRequiredToast:
          "Añade créditos para iniciar una búsqueda profunda.",
      },
      previousSearches: {
        title: "Búsquedas anteriores",
        description:
          "Selecciona un informe para ver resultados completos, desglose de rondas y referencias.",
        empty:
          "Aún no hay búsquedas. Inicia tu primera búsqueda profunda arriba.",
      },
      reportViewer: {
        disclaimer:
          "La búsqueda profunda actualmente ejecuta tres rondas de investigación automatizadas. Los resultados no sustituyen el consejo médico.",
        emptyTitle: "Informe de búsqueda profunda",
        emptyDescription:
          "Selecciona una búsqueda anterior para revisar los resultados.",
        emptyHelper:
          "Inicia una nueva búsqueda profunda para generar un informe de investigación personalizado con citas en línea.",
        headerTitle: "Búsqueda profunda Gemini",
        status: {
          completed: "Completado",
          failed: "Fallido",
          researching: "Investigando",
          queued: "En cola",
          round1: "Ronda 1: Escaneo del panorama (Amplio)",
          round2: "Ronda 2: Inmersión profunda",
          round3: "Ronda 3: Validación",
          generating: "Generando informe final...",
        },
        progressLabel: "Progreso de rondas",
        patientContext: {
          title: "Contexto del paciente",
          description:
            "Instantánea + biomarcadores compartidos con el trabajador de investigación.",
          contextTitle: "Instantánea de contexto",
          contextEmpty: "No hay instantánea de contexto disponible.",
          biomarkerTitle: "Resumen de biomarcadores",
          biomarkerEmpty: "No se proporcionaron datos de biomarcadores.",
        },
        rounds: {
          title: "Rondas de investigación",
          description:
            "Cada ronda se basa en la anterior para encontrar evidencia de mayor calidad.",
          awaitingFirst: "Esperando los primeros resultados de la ronda…",
          queuedTemplate: "{count} ronda(s) aún en cola.",
          badgeTemplate: "Ronda {n}",
          inProgress: "En progreso",
          toggleDetails: "Alternar detalles de la ronda",
          queryPrefix: "Consulta:",
          keyFindings: "Hallazgos clave",
          recommendationsTitle: "Próximos pasos sugeridos",
        },
        mainReport: {
          title: "Informe principal",
          description:
            "Exportación en Markdown generada después de que todas las rondas terminen. Incluye citas en línea.",
          pending:
            "El informe final aparecerá una vez que todas las rondas estén completas.",
        },
        references: {
          title: "Referencias",
          description:
            "Las citas en línea corresponden a la lista de fuentes a continuación.",
        },
      },
      reportCard: {
        status: {
          queued: "En cola",
          processing: "Procesando",
          completed: "Completado",
          failed: "Fallido",
        },
        inProgress: "En progreso",
        citationsLabel: "citas",
        readyLabel: "Informe listo",
        roundProgressTemplate: "Progreso de rondas {done} / {total}",
      },
      citations: {
        empty:
          "Las citas aparecerán aquí una vez que al menos una ronda se complete.",
        viewSource: "Ver fuente",
        publishedPrefix: "Publicado ",
        accessedPrefix: "Accedido ",
      },
    },
    guidelines: {
      breadcrumb: "Guías",
      pageTitle: "Análisis de guías",
      pageDescription:
        "Polaris traduce las guías clínicas establecidas (de fuentes como NCCN) en tarjetas de puntuación accionables. Esto te ayuda a ver cómo tu plan de cuidado se alinea y dónde podrías necesitar hacer seguimiento con tu médico.",
      empty: {
        title: "Análisis de guías en progreso",
        description:
          "Comparamos automáticamente tus terapias documentadas contra las vías NCCN tan pronto como nuevos documentos terminan de procesarse. Subir registros adicionales afina las tarjetas de puntuación.",
        cta: "Abrir documentos",
      },
      header: {
        badgePending: "insight pendiente",
        updated: "Actualizado {time}",
        ringAverageLabel: "Alineación promedio",
        ringAverageCaption: "Puntuación promedio para todos: {avg}/100",
        aligned: "alineados",
        partial: "progreso parcial",
        needsAttention: "necesitan atención",
      },
      howItWorks: {
        title: "Cómo funciona este análisis",
        description:
          "Comparamos tus terapias documentadas, biomarcadores y planes de seguimiento contra la vía clínica establecida para tu condición. Las tarjetas de puntuación destacan qué está en camino, qué está parcialmente completo y qué partes de la guía pueden requerir una discusión con tu médico.",
        badges: {
          nccn: "Referenciado por NCCN",
          sourced: "Basado en documentos",
          readyToShare: "Listo para compartir",
        },
        actions: {
          askAssistant: "Preguntar al asistente",
          askAssistantToastTitle: "Asistente listo",
          askAssistantToastDesc:
            "Dile al asistente en qué guía profundizar y redactará puntos de conversación.",
          reviewDocuments: "Revisar documentos fuente",
          restart: "Reiniciar análisis de guías",
          restartPending: "Reiniciando...",
          restartToastTitle: "Reinicio solicitado",
          restartToastDescription:
            "Estamos reconstruyendo las tarjetas de puntuación NCCN. Actualiza esta página en un momento para ver resultados actualizados.",
          restartToastErrorTitle: "Error al reiniciar",
          restartToastErrorDescription:
            "No pudimos reiniciar el análisis de guías. Inténtalo de nuevo en un minuto o contacta a soporte.",
          analyzeToastTitle: "Análisis de guías iniciado",
          analyzeToastDescription:
            "Reconstruyendo alineación NCCN ahora. Actualiza pronto para ver resultados.",
          analyzeToastErrorTitle: "No se pudo iniciar el análisis",
          analyzeToastErrorDescription:
            "Por favor, inténtalo de nuevo o contacta a soporte.",
        },
      },
      card: {
        alignmentLabel: "Alineación con guías",
        updated: "Actualizado {time}",
        noSummary: "No hay resumen disponible.",
        sections: {
          summary: "Resumen",
          recommendations: "Recomendaciones",
          gaps: "Brechas a abordar",
          education: "Educación",
        },
        statusPending: "estado pendiente",
        status: {
          analysisFailed: "Análisis fallido",
          initializing: "Inicializando...",
          loadingContext: "Cargando contexto del paciente...",
          analyzingCompliance: "Analizando cumplimiento...",
          pending: "Pendiente...",
        },
        alignmentScore: "Puntuación de alineación: {score} / 100",
      },
      selection: {
        step1Title: "Paso 1: Seleccionar una guía",
        step1Description:
          "Elige una guía clínica de NCCN para analizar tu plan de cuidado.",
        getSuggestions: "Obtener sugerencias de IA",
        getSuggestionsLoading: "Obteniendo sugerencias de IA...",
        dividerLabel: "o",
        browseAllLabelTemplate: "Explorar todas las guías ({count})",
        previousAnalysesTitle: "Análisis anteriores",
        previousAnalysesAnalyzedTemplate: "Analizado {time}",
        selectedGuidelineTitle: "Guía seleccionada",
        changeButtonLabel: "Cambiar",
        step2Title: "Paso 2: Ejecutar análisis",
        step2DescriptionTemplate:
          "Analiza tu plan de cuidado en relación con las guías NCCN {guideline}.",
        runAnalysis: "▶ Ejecutar análisis",
        runAnalysisLoading: "Iniciando análisis...",
        dialog: {
          title: "Guías sugeridas por IA",
          description: "Basado en tus documentos médicos y perfil de salud",
          analyzing: "Analizando tus datos de salud...",
          errorHint:
            "Sube un documento médico o espera a que termine el procesamiento y vuelve a intentarlo.",
          confidenceLabel: "Confianza:",
          select: "Seleccionar",
          cancel: "Cancelar",
          browseAll: "Explorar todas las guías",
          emptyLoading: "Generando sugerencias de IA...",
          emptyNoSuggestions:
            "No hay sugerencias disponibles. Primero sube documentos médicos.",
          paymentRequiredToast:
            "Añade créditos para seguir usando las sugerencias de la IA.",
          paymentRequiredMessage:
            "Necesitas créditos para recibir sugerencias de la IA.",
        },
        toasts: {
          guidelineSelectedTemplate: "Seleccionado: {guideline}",
        },
      },
      analysis: {
        inProgressTitle: "Análisis en progreso",
        inProgressDescriptionFallback: "Procesando tu análisis de guías...",
        reportTitle: "Informe estratégico 360°",
        reportDescriptionTemplate: "{guideline} • {time}",
        rerunButton: "🔄 Volver a ejecutar análisis",
        tabs: {
          overview: "Resumen general",
          diagnosis: "Diagnóstico",
          treatment: "Tratamiento",
          toxicity: "Seguridad",
          holistic: "Estilo de vida",
          questions: "Preguntas",
        },
        legacyBannerTitle: "Se detectó un formato de análisis antiguo",
        legacyBannerDescription:
          'Este análisis se creó con un formato anterior. Haz clic en "Volver a ejecutar análisis" arriba para generar un informe estratégico integral 360°, con secciones detalladas sobre diagnóstico, tratamiento, seguridad y más.',
        legacyBannerUpgradeButton: "Actualizar a informe integral",
      },
      progress: {
        title: "Análisis de directrices",
        stageLabel: "Progreso de la etapa",
        estimatedTime: "Esto suele tardar entre 30 y 60 segundos.",
        takingLonger: "Está tardando más de lo habitual. Por favor espera...",
        canLeave:
          "Aún procesando. Puedes salir de esta página de forma segura.",
        retryAttemptTemplate: "Intento {current} de {max}",
        stages: {
          queued: {
            title: "En cola",
            description: "Tu análisis comenzará en breve...",
          },
          preparing: {
            title: "Preparando",
            description:
              "Cargando contexto del paciente y registros médicos...",
          },
          analyzing: {
            title: "Analizando",
            description:
              "Comparando plan de atención con las directrices NCCN...",
          },
          completed: {
            title: "Completado",
            description: "Tu informe estratégico 360° está listo.",
          },
          failed: {
            title: "Fallido",
            description:
              "No se pudo completar el análisis. Por favor inténtalo de nuevo.",
          },
        },
        errors: {
          generic:
            "Análisis fallido. Por favor inténtalo de nuevo o contacta con soporte si continúa.",
        },
      },
    },
    secondOpinionPage: {
      title: "Segunda opinión independiente",
      description:
        "Solicita una segunda opinión franca basada en NCCN que revise la certeza diagnóstica, detecte brechas en el tratamiento y resuma los próximos pasos específicos para tu caso.",
      emptyTitle: "Todavía no hay análisis de guías",
      emptyDescription:
        "Ejecuta primero un análisis de guías para desbloquear las segundas opiniones.",
      section: {
        latestAnalysisTemplate: "Último análisis {time}",
        inProgressTitle: "Segunda opinión en progreso",
        inProgressDescriptionFallback: "Procesando tu segunda opinión...",
        summaryHeading: "Resumen de la guía",
        defaultQuestionsHeading: "Preguntas clínicas predeterminadas",
        defaultQuestionsIntro:
          "Nuestra segunda opinión integral aborda automáticamente:",
        defaultQuestionsItems: {
          diagnostic: {
            title: "Certeza diagnóstica:",
            description:
              "¿Hay brechas en el estudio diagnóstico o pruebas adicionales que deberían considerarse?",
          },
          treatment: {
            title: "Alineación del tratamiento:",
            description:
              "¿El plan de tratamiento actual se alinea con las últimas guías NCCN y la evidencia clínica?",
          },
          alternatives: {
            title: "Opciones alternativas:",
            description:
              "¿Existen otras terapias recomendadas por guías o ensayos clínicos que deberían explorarse?",
          },
          biomarkers: {
            title: "Oportunidades basadas en biomarcadores:",
            description:
              "Según los biomarcadores disponibles, ¿hay terapias dirigidas o enfoques de medicina de precisión a considerar?",
          },
          gaps: {
            title: "Brechas críticas:",
            description:
              "¿Cuáles son los próximos pasos más importantes o las lagunas de información que deben abordarse?",
          },
        },
      },
      form: {
        summaryToggleLabel:
          "Agregar una pregunta específica de enfoque (opcional)",
        questionLabel: "Tu pregunta específica",
        counterTemplate: "{count} / 500 caracteres",
        placeholder:
          "p. ej. ¿Deberíamos considerar cambiar a una terapia combinada dados los resultados recientes de la imagen?",
        helper:
          "Esto se abordará además de las preguntas clínicas predeterminadas anteriores.",
        submitLabel: "Solicitar segunda opinión",
        submitQueuedLabel: "En cola",
        queuedHelper:
          "Te enviaremos una notificación cuando el informe esté listo (normalmente en 2–5 minutos).",
      },
      list: {
        noOpinionYet:
          "Aún no se ha generado una segunda opinión para esta guía.",
      },
      toasts: {
        queuedTitle: "Segunda opinión solicitada",
        queuedDescriptionTemplate:
          "{guideline} se actualizará en unos minutos.",
        errorTitle: "No se pudo poner en cola la segunda opinión",
        paymentRequired: "Añade créditos para solicitar una segunda opinión.",
      },
      jobs: {
        title: "Trabajos recientes de segunda opinión",
        description: "Historial de procesamiento de las últimas 10 solicitudes",
        columns: {
          guideline: "Guía",
          status: "Estado",
          attempts: "Intentos",
          queued: "En cola",
          completed: "Completado",
          error: "Error",
        },
      },
      progress: {
        title: "Análisis de segunda opinión",
        stageLabel: "Progreso de etapa",
        estimatedTime: "Esto típicamente toma 1–2 minutos.",
        takingLonger:
          "Esto está tomando más tiempo de lo habitual. Por favor espera...",
        canLeave:
          "Aún en procesamiento. Puedes salir de esta página de forma segura.",
        retryAttemptTemplate: "Intento de reintento {current} de {max}",
        unknownGuideline: "Análisis de guía",
        stages: {
          queued: {
            title: "En cola",
            description:
              "Tu análisis de segunda opinión comenzará muy pronto...",
          },
          loadingAnalysis: {
            title: "Cargando análisis",
            description: "Cargando análisis de guía y contexto del paciente...",
          },
          generatingOpinion: {
            title: "Generando opinión",
            description:
              "Analizando plan de tratamiento y generando evaluación clínica independiente...",
          },
          completed: {
            title: "Completado",
            description: "Tu informe de segunda opinión está listo.",
          },
          failed: {
            title: "Falló",
            description:
              "No se pudo completar el análisis. Por favor intenta de nuevo.",
          },
        },
        errors: {
          generic:
            "El análisis falló. Por favor intenta de nuevo o contacta con soporte si esto continúa.",
        },
      },
    },
    marketplace: {
      breadcrumb: "Mercado de datos",
      pageTitle: "Mercado de contribución de datos",
      pageDescriptionTemplate:
        "{name}, Polaris te permite participar en investigación en tus términos. Revisa campañas, controla el consentimiento y rastrea los pagos en un solo lugar.",
      summaryCards: {
        earnings: {
          title: "Ganancias totales",
          helper:
            "Recompensas totales de pagos reconciliados en todas las campañas.",
        },
        consents: {
          title: "Consentimientos activos",
          valueTemplate: "{active} / {total}",
          helper:
            "Rastrea cuántas campañas reciben actualmente tus datos anonimizados.",
          activeLabel: "Activos",
        },
        privacy: {
          title: "Garantías de privacidad",
          helper:
            "Heredamos las mismas garantías del mercado heredado de Polaris.",
          bullets: {
            encrypt:
              "Las exportaciones están encriptadas con enlaces de descarga que expiran.",
            audit:
              "El historial de consentimiento, pago y exportación se registra por campaña.",
            revoke:
              "Las revocaciones se propagan instantáneamente a investigadores y socios.",
          },
        },
      },
      empty: {
        title: "No hay campañas de contribución disponibles",
        description:
          "Verás campañas de investigación elegibles aquí una vez que Polaris tenga suficientes datos estructurados para emparejarte.",
        cta: "Revisar documentos",
      },
      header: {
        matches: "{count} coincidencias activas",
      },
      safety: {
        title: "Seguridad en tres pasos",
        bullets: {
          consent: "El panel de consentimiento controla cada compartición.",
          payout: "Estados de pago transparentes.",
          exports: "Historial completo de exportaciones y rastro de auditoría.",
        },
      },
      protection: {
        title: "Cómo protegemos tus datos",
        description:
          "Cada campaña publica la organización, recompensa, tipos de datos solicitados y cronograma de procesamiento. Puedes revocar el consentimiento instantáneamente y enviamos actualizaciones de pago a la cola de pagos una vez que los lotes se reconcilian.",
        badges: {
          consentLogged: "Consentimiento registrado",
          payoutTracked: "Pago rastreado",
          exportAudited: "Exportación auditada",
        },
        assistant: {
          button:
            "Pedir al asistente de Polaris que revise el texto de consentimiento",
          toastTitle: "¿Necesitas ayuda?",
          toastDescription:
            "El asistente puede redactar preguntas para el coordinador de investigación.",
        },
      },
      cohortMatches: {
        title: "Coincidencias de cohorte",
        description:
          "La automatización nocturna compara los filtros de cohorte con tus últimos registros. Revisa las coincidencias a continuación antes de otorgar consentimiento.",
        empty:
          "Aún no hay coincidencias de cohorte. Sube nuevos registros o vuelve después de la próxima actualización.",
        table: {
          campaign: "Campaña",
          reason: "Razón",
          matchedAt: "Coincidió",
        },
        unknownCampaign: "Campaña desconocida",
        reasonFallback: "Cumple los criterios de cohorte",
      },
      campaigns: {
        title: "Campañas",
        description:
          "Explora programas elegibles, luego activa el consentimiento cuando lo necesites.",
        organizationFallback: "Estudio independiente",
        badge: {
          consented: "Consentido",
          review: "Revisar",
        },
        rewardLabel: "Recompensa {amount}",
      },
      consent: {
        title: "Panel de consentimiento",
        description:
          "Otorga, revisa o revoca el acceso para la campaña seleccionada. Los cambios surten efecto inmediatamente.",
        toggleLabel:
          "Permitir que Polaris comparta datos anonimizados para esta campaña.",
        toggleHelper:
          "Puedes revocar el consentimiento instantáneamente. Revocar detiene futuras exportaciones y cancela pagos pendientes.",
        emptyState:
          "Selecciona una campaña para gestionar el consentimiento y revisar los pagos.",
        status: {
          pending: "Pendiente de revisión",
          active: "Consentimiento activo",
          revoked: "Revocado",
        },
        revocationDialog: {
          title: "Revocar consentimiento",
          description:
            "Cuéntanos por qué estás revocando el consentimiento. Registramos esto junto con el historial de pago y exportación para cumplimiento.",
          reasonLabel: "Razón (opcional)",
          reasonPlaceholder:
            "Comparte la razón para revocar el consentimiento…",
          recentReferences: "Referencias de pago recientes",
          noReferences:
            "Aún no hay referencias de pago. Aún puedes revocar instantáneamente—los cambios se aplican inmediatamente.",
          cancel: "Cancelar",
          submit: "Revocar consentimiento",
          submitting: "Revocando…",
        },
        rewardLedger: {
          title: "Registro de recompensas",
          empty:
            "Aún no se han registrado pagos. A medida que los lotes se reconcilien, las entradas aparecerán aquí.",
          table: {
            amount: "Monto",
            type: "Tipo",
            status: "Estado",
            notes: "Notas",
          },
        },
        exports: {
          title: "Línea de tiempo de transparencia",
          empty:
            "Aún no se han realizado exportaciones. Una vez que se compartan datos, verás registros con referencias de pago.",
          caption: "Historial de exportaciones para la campaña seleccionada",
          table: {
            exported: "Exportado",
            dataTypes: "Tipos de datos",
            records: "Registros",
            paymentStatus: "Estado de pago",
            reference: "Referencia",
            download: "Descargar",
          },
          actions: {
            generate: "Generar exportación",
            generating: "Generando…",
            download: "Descargar",
            downloadAria: "Descargar exportación {format}",
            expired: "Enlace expirado",
            unavailable: "No disponible aún",
            expiresLabel: "El enlace expira {date}",
          },
        },
        batches: {
          title: "Lotes de pago",
          description:
            "Los pagos fluyen a través de la cola de pagos de Polaris. Puedes revisar los últimos lotes a continuación.",
          caption: "Lotes de pago recientes enviados para pagos del mercado",
          table: {
            batch: "Lote",
            processor: "Procesador",
            items: "Artículos",
            submitted: "Enviado",
            status: "Estado",
          },
        },
        payoutReferences: {
          title: "Referencias de pago recientes",
          description:
            "Los recibos de exportación con referencias aparecen aquí después de que los lotes se reconcilien.",
          copied: "Referencia copiada al portapapeles.",
          copiedBadge: "Copiado",
          copyLabel: "Copiar referencia de pago {reference}",
          copyError: "No pudimos copiar esa referencia. Inténtalo de nuevo.",
        },
      },
      tips: {
        title: "Consejos del mercado",
        description: "Mantén el control con estos recordatorios rápidos.",
        entries: {
          reviewConsent: {
            title: "Revisar PDFs de consentimiento",
            description:
              "Cada campaña enlaza a su texto de consentimiento legalmente vinculante. Polaris almacena cada versión para preparación de auditoría.",
          },
          trackPayouts: {
            title: "Rastrear pagos",
            description:
              "Los pagos pendientes pasan a enviados una vez que el trabajador de pagos pone en cola el lote. Te notificamos en el panel del asistente.",
          },
          controlExports: {
            title: "Controlar exportaciones",
            description:
              "Puedes descargar tu propio historial de exportaciones o revocar la compartición en cualquier momento. Polaris actualiza a todos los socios automáticamente.",
          },
        },
      },
    },
    biomarkers: {
      breadcrumb: "Biomarcadores",
      pageTitle: "Seguimiento de biomarcadores",
      pageDescription:
        "Los laboratorios extraídos de tus documentos procesados llegan aquí automáticamente para que puedas monitorear tendencias, comparar con rangos de referencia y recibir alertas. Agrega una lectura manual en cualquier momento.",
      header: {
        showingTemplate:
          "Mostrando {biomarkers} biomarcador(es) · {readings} lecturas totales · {flagged} fuera de rango",
        toggleAll: "Mostrar todos",
        toggleFlaggedOnly: "Solo fuera de rango",
      },
      empty:
        "No hay resultados para este filtro. Los documentos recientes poblarán esta tabla automáticamente—registra una lectura manualmente si necesitas algo más pronto.",
      table: {
        biomarker: "Biomarcador",
        trend: "Tendencia",
        latestValue: "Último valor",
        referenceRange: "Rango de referencia",
        date: "Fecha",
        status: "Estado",
      },
      card: {
        readingsCount: "{count} lectura(s)",
        trendAria: "Tendencia del biomarcador para {biomarker}",
        latestValue: "Último valor",
        referenceRange: "Rango de referencia",
        date: "Fecha",
        status: "Estado",
      },
      status: {
        noRange: "Sin rango establecido",
        noRangeHelper: "Rango de referencia no proporcionado",
        above: "Por encima del rango",
        aboveHelper: "Objetivo ≤ {max}",
        below: "Por debajo del rango",
        belowHelper: "Objetivo ≥ {min}",
        within: "Dentro del rango",
        withinHelper: "En objetivo",
        qualitative: "Cualitativo",
        qualitativeHelper: "Resultado no numérico",
      },
      dialog: {
        trigger: "Agregar lectura",
        title: "Agregar lectura de biomarcador",
        description:
          "Registra un nuevo resultado de laboratorio para mantener tus tendencias actualizadas y obtener retroalimentación inmediata sobre cómo se compara con los rangos de referencia.",
        form: {
          biomarkerLabel: "Biomarcador",
          biomarkerPlaceholder: "ej. CA-125",
          valueLabel: "Valor",
          unitLabel: "Unidad",
          unitPlaceholder: "mg/dL",
          refMinLabel: "Rango de referencia (mín)",
          refMaxLabel: "Rango de referencia (máx)",
          optionalPlaceholder: "Opcional",
          observedLabel: "Observado el",
          saveButton: "Guardar lectura",
          saving: "Guardando...",
          cancel: "Cancelar",
        },
      },
      toasts: {
        saved: "Lectura de biomarcador guardada.",
        saveError:
          "No pudimos guardar esa lectura de biomarcador. Inténtalo de nuevo.",
        invalid: "Por favor, revisa los campos resaltados.",
      },
      categories: {
        trendable: {
          title: "Marcadores tumorales y analíticas",
          description:
            "Valores numéricos que podemos seguir en el tiempo frente a un rango de referencia.",
        },
        molecular: {
          title: "Hallazgos moleculares y genómicos",
          description:
            "Hallazgos cualitativos como mutaciones, fusiones o marcadores IHQ.",
        },
        other: {
          title: "Otros biomarcadores",
          description: "Lecturas que no encajan en las categorías anteriores.",
        },
      },
      historyDialog: {
        titleTemplate: "Historial de {biomarker}",
        descriptionTemplate: "Viendo {count} lectura(s) a lo largo del tiempo",
        empty: "No hay datos disponibles",
        close: "Cerrar",
      },
    },
    settings: {
      menu: {
        account: "Cuenta",
        appearance: "Apariencia",
        language: "Idioma",
        connections: "Conexiones",
        notifications: "Notificaciones",
        sessions: "Sesiones",
        password: "Contraseña",
      },
      pages: {
        account: {
          title: "Cuenta",
          avatar: "Avatar",
          clickToChange:
            "Haz clic en el avatar para cambiar la foto de perfil.",
          nameEmail: "Nombre y correo electrónico",
          currentSignIn: "Sesión actual",
          signedInAs: "Has iniciado sesión como {email}",
          deleteAccount: "Eliminar cuenta",
          deleteDescription: "Eliminar permanentemente tu cuenta.",
        },
        appearance: {
          title: "Apariencia",
          description:
            "Personaliza la apariencia de la aplicación. Cambia automáticamente entre temas diurno y nocturno.",
        },
        language: {
          title: "Idioma",
          description:
            "Establece tu idioma preferido para el contenido generado por IA y los resúmenes.",
          hint: "Esta configuración determina el idioma para el contenido generado por IA y los resúmenes.",
          save: "Guardar preferencia",
          saving: "Guardando...",
        },
        connections: {
          title: "Conexiones",
          description:
            "Puedes conectar tu cuenta a servicios de terceros a continuación.",
        },
        notifications: {
          title: "Notificaciones",
          description:
            "Elige cómo Polaris debe recordarte sobre actualizaciones de cuidado.",
          form: {
            cardTitle: "Preferencias de recordatorios",
            cardDescription:
              "Configura la frecuencia, canales de entrega y horarios de recordatorio.",
            enableLabel: "Habilitar recordatorios",
            enableDescription:
              "Los recordatorios incluyen resúmenes diarios de documentos, resúmenes de IA y coincidencias de ensayos.",
            cadenceLabel: "Frecuencia",
            sendTimeLabel: "Hora del recordatorio (UTC)",
            timezoneLabel: "Zona horaria",
            timezoneFootnote:
              "La selección de zona horaria se almacena para futura localización.",
            channelsLabel: "Canales de entrega",
            cadenceOptions: {
              daily: "Diario",
              weekly: "Semanal",
              monthly: "Mensual",
            },
            channelNames: {
              email: "Correo electrónico",
              sms: "SMS",
              push: "Push",
            },
            save: "Guardar preferencias",
            saving: "Guardando...",
          },
          upcoming: {
            title: "Próximo horario",
            description:
              "Rastrea el próximo envío planificado y entregas recientes.",
            nextReminder: "Próximo recordatorio",
            disabled: "Los recordatorios están actualmente deshabilitados.",
            recentTitle: "Entregas recientes",
            recentEmpty: "Aún no se han registrado entregas de recordatorios.",
          },
          components: {
            stats: {
              errorTitle: "Error",
              errorDescription:
                "Error al cargar las estadísticas de notificaciones.",
              cards: {
                totalTitle: "Total enviados",
                totalSubtitle: "Notificaciones de correo de todos los tiempos",
                deliveredTitle: "Entregados",
                deliveredSubtitle: "{rate}% tasa de éxito",
                failedTitle: "Fallidos",
                failedSubtitle: "{rate}% tasa de fallo",
                pendingTitle: "Pendientes",
                pendingSubtitle: "Esperando entrega",
              },
              activity: {
                title: "Actividad reciente",
                description:
                  "Actividad de notificaciones por correo en los últimos 7 días",
                legendDaily: "Actividad diaria",
                legendSent: "Enviados",
                legendFailed: "Fallidos",
                emptyTitle: "Sin actividad reciente",
                emptySubtitle: "Tu actividad de notificaciones aparecerá aquí",
              },
              quick: {
                title: "Métricas de rendimiento",
                description: "Indicadores de rendimiento de entrega de correo",
                successRate: "Tasa de éxito de entrega",
                avgDaily: "Correos diarios promedio",
                perDaySuffix: "/día",
                systemHealth: "Salud del sistema",
                healthGood: "Bueno",
                healthNeedsAttention: "Necesita atención",
              },
            },
            history: {
              errorTitle: "Error",
              errorDescription:
                "Error al cargar el historial de notificaciones.",
              headerTitle: "Historial de correos",
              headerDescription:
                "Ve tu historial de notificaciones por correo y estado de entrega",
              totalTemplate: "{count} notificaciones totales",
              searchPlaceholder: "Buscar notificaciones...",
              statusPlaceholder: "Filtrar por estado",
              filterAll: "Todos los estados",
              filterSent: "Enviados",
              filterFailed: "Fallidos",
              filterPending: "Pendientes",
              filterCancelled: "Cancelados",
              emptyTitle: "No se encontraron notificaciones",
              emptyAdjustFilters: "Intenta ajustar tus filtros",
              emptyWillAppear:
                "Verás tus notificaciones por correo aquí una vez que se envíen",
              loadMore: "Cargar más (próximamente)",
              item: {
                toPrefix: "Para: ",
                sentTemplate: "Enviado {date}",
                createdTemplate: "Creado {date}",
                showMore: "Mostrar más",
                showLess: "Mostrar menos",
                idLabel: "ID de notificación:",
                errorLabel: "Error:",
                templateLabel: "Plantilla:",
              },
            },
          },
        },
        email: {
          title: "Notificaciones por correo",
          description:
            "Gestiona tus preferencias de notificación por correo y suscripción.",
          cardTitle: "Configuración de correo",
          cardDescription:
            "Configura cómo y cuándo recibes notificaciones por correo.",
          save: "Guardar preferencias",
          saving: "Guardando...",
          enableLabel: "Habilitar notificaciones por correo",
          enableDescription: "Recibir notificaciones por correo de Polaris",
          frequencyLabel: "Frecuencia de notificaciones",
          frequencyHelp:
            "Elige con qué frecuencia quieres recibir notificaciones",
          digestTimeLabel: "Hora del resumen",
          digestTimeHelp: "¿A qué hora te gustaría recibir tu resumen?",
          categoriesLabel: "Categorías de notificaciones",
          categoriesDescription:
            "Elige qué tipos de notificaciones quieres recibir.",
          frequencyOptions: {
            instant: "Inmediato",
            daily: "Diario",
            weekly: "Semanal",
            never: "Nunca",
          },
          categories: {
            appointments: {
              name: "Citas",
              description: "Recibir notificaciones sobre próximas citas",
            },
            documents: {
              name: "Documentos",
              description:
                "Recibir notificaciones cuando se suban nuevos documentos",
            },
            messages: {
              name: "Mensajes",
              description: "Alertas de nuevos mensajes de tu equipo de cuidado",
            },
            biomarkers: {
              name: "Biomarcadores",
              description:
                "Notificaciones de resultados y alertas de biomarcadores",
            },
            tasks: {
              name: "Tareas y recordatorios",
              description: "Recordatorios de tareas y fechas de vencimiento",
            },
            system: {
              name: "Notificaciones del sistema",
              description:
                "Actualizaciones importantes del sistema y notificaciones de cuenta",
            },
            marketing: {
              name: "Marketing y actualizaciones",
              description: "Actualizaciones de producto, consejos y boletines",
            },
          },
        },
        password: {
          title: "Contraseña",
          changeTitle: "Cambiar tu contraseña",
          changeDescription:
            "Si ya has establecido tu contraseña, puedes actualizarla aquí. Si has olvidado tu contraseña, por favor restablécela a continuación.",
          resetTitle: "Restablecer tu contraseña",
          resetDescription:
            "Si has olvidado tu contraseña, puedes restablecerla aquí. Alternativamente, si te has registrado a través de Github / Google y más, puedes establecer tu contraseña aquí también.",
          resetCta: "Restablecer contraseña ↗",
        },
        sessions: {
          title: "Sesiones",
          description:
            "Si es necesario, puedes cerrar sesión en todas las otras sesiones del navegador. Algunas de tus sesiones recientes se listan a continuación, pero esta lista puede no estar completa. Si crees que tu cuenta ha sido comprometida, también deberías actualizar tu contraseña.",
        },
      },
    },
  },
};
