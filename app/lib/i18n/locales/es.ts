import { legalDocuments } from "../legal-documents";
import type { TranslationDictionaryOverride } from "../types";

export const es: TranslationDictionaryOverride = {
  languageName: "Español",
  common: {
    home: "Inicio",
    actions: {
      signIn: "Iniciar sesión",
      signUp: "Crear cuenta",
      getStarted: "Comenzar gratis",
      startFreeToday: "Empieza gratis hoy",
      seeHowItWorks: "Descubre cómo funciona",
      save: "Guardar",
      cancel: "Cancelar",
      delete: "Eliminar",
      edit: "Editar",
      view: "Ver",
      download: "Descargar",
      upload: "Subir",
      search: "Buscar",
      filter: "Filtrar",
      export: "Exportar",
      close: "Cerrar",
      confirm: "Confirmar",
      submit: "Enviar",
      continue: "Continuar",
      back: "Atrás",
      backToHome: "Volver a inicio",
    },
    languageSwitcher: {
      label: "Idioma",
      placeholder: "Selecciona un idioma",
    },
    passwordField: {
      show: "Mostrar contraseña",
      hide: "Ocultar contraseña",
    },
    colorSchemeToggle: {
      toggleLabel: "Alternar tema de color",
      lightTheme: "Claro",
      darkTheme: "Oscuro",
      systemTheme: "Sistema",
    },
    appLogo: {
      tagline: "Impulsado por el paciente",
    },
    avatarCropper: {
      changeImage: "Cambiar imagen",
      uploadImage: "Subir imagen",
      userAvatar: "Avatar de usuario",
      defaultAvatar: "Avatar predeterminado",
      removeImage: "Eliminar imagen",
      uploadImageFile: "Subir archivo de imagen",
      avatarCropperTitle: "Recortador de avatar",
      avatarCropperDescription: "Diálogo de recortador de avatar",
      zoomSlider: "Control deslizante de zoom",
      cancel: "Cancelar",
      setAvatar: "Establecer avatar",
    },
    avatarSelector: {
      currentAvatarAlt: "Avatar actual",
      fileSizeError: "El tamaño del archivo debe ser inferior a {maxSize}.",
      fileTypeError: "Solo se admiten los formatos .jpg, .jpeg, .png y .webp.",
      changeAvatar: "Cambiar avatar",
      deleteAvatar: "Eliminar avatar",
      addAvatar: "Añadir avatar",
    },
    status: {
      loading: "Cargando…",
      saving: "Guardando…",
      deleting: "Eliminando…",
      processing: "Procesando…",
      reprocessing: "Reprocesando…",
      updating: "Actualizando…",
      creating: "Creando…",
      success: "Éxito",
      error: "Error",
      warning: "Advertencia",
      info: "Información",
    },
    messages: {
      pleaseTryAgain: "Por favor, inténtalo de nuevo",
      noResultsFound: "No se encontraron resultados",
      invalidRequest: "Solicitud inválida",
    },
    form: {
      name: "Nombre",
      email: "Correo electrónico",
      password: "Contraseña",
      confirmPassword: "Confirmar contraseña",
      description: "Descripción",
    },
    assistant: {
      breadcrumb: "Asistente",
      heroTitle: "Tu Asistente Personal de IA",
      heroDescription:
        "Continúa tus conversaciones, recibe sugerencias útiles y obtén respuestas de la IA al instante, siempre con el contexto completo de tu historia médica.",
      sidebar: {
        title: "Conversaciones",
        description: "Retoma un tema anterior o comienza uno nuevo.",
        newChatAria: "Iniciar un nuevo chat",
        empty:
          "Aún no tienes conversaciones. Inicia un chat y deja que la IA te acompañe en este proceso.",
      },
      header: {
        newConversation: "Nueva conversación",
        updatedAgo: "Actualizado {distance}",
        readyFirstMessage: "Estoy listo para escucharte",
        messagesCount: "{count} mensajes",
      },
      input: {
        placeholder:
          "Solicita resúmenes, averigua tus próximos pasos o resuelve tus dudas…",
      },
      toasts: {
        sendFailed:
          "No pudimos enviar el mensaje. Por favor, inténtalo de nuevo.",
        selectConversation:
          "Selecciona una conversación antes de enviar tu mensaje.",
        waitStreaming: "Por favor, espera a que termine la respuesta.",
      },
      stats: {
        online: "En línea y listo",
        idle: "Inactivo",
        prompts: "Sugerencias",
        responses: "Respuestas",
        thisWeek: "esta semana",
        flagged: "Marcados",
        biomarkers: "biomarcadores",
        latestDoc: "Último documento:",
        untitled: "Sin título",
        nextEvent: "Próximo evento:",
        onDate: "el",
      },
      empty: {
        title: "Inicia tu conversación",
        description:
          "Pregunta sobre tus documentos, prepárate para tus citas o pide resúmenes para tu equipo de apoyo. Tu asistente de IA está aquí para ayudarte en cada paso.",
        features: {
          documentAnalysis: "Análisis de documentos",
          visitPreparation: "Preparación para citas",
          healthSummaries: "Resúmenes de salud",
          biomarkerInsights: "Análisis de biomarcadores",
        },
      },
    },
  },
  landing: {
    hero: {
      badge: "Tu guía en investigación y ensayos clínicos",
      title: "Navega tu salud con confianza",
      highlight: "Tu camino, tus decisiones, nuestro apoyo",
      description:
        "Polaris está aquí para ti y los tuyos. Nuestra IA empática te brinda información clara y a tu medida, para que tomes decisiones sobre tu salud con seguridad y tranquilidad en cada paso.",
      primaryCta: "Comienza tu camino",
      secondaryCta: "Descubre cómo ayudamos",
      trustBadges: [
        "Empieza gratis siempre",
        "Sin tarjeta de crédito",
        "Tu privacidad es nuestra prioridad",
      ],
    },
    patients: {
      badge: "Para pacientes y familias",
      heading: "Juntos, descubramos mejores opciones de tratamiento.",
      description:
        "Uniendo el análisis avanzado de IA con la calidez de tu red de apoyo, Polaris te acompaña desde el momento del diagnóstico hasta la exploración de ensayos clínicos que traen nueva esperanza.",
      cta: "Comienza tu camino como paciente",
      features: {
        aiCompanion: {
          title: "Tu compañero de salud personal con IA",
          description:
            "Tu compañero de IA te escucha y comprende tu historial médico completo. Te ayuda a entender investigaciones complejas, interpretar resultados y prepararte para tus citas, guiándote con calidez hacia opciones personalizadas y ensayos clínicos.",
        },
        supportTeam: {
          title: "Tu círculo de apoyo, siempre cerca",
          description:
            "No estás solo en este camino. Invita fácilmente a familiares y amigos para que te ayuden a gestionar citas, seguir tu progreso y tomar decisiones importantes contigo.",
        },
        documentHub: {
          title: "Tu centro seguro de documentos",
          description:
            "Un espacio seguro y sencillo para subir, organizar y compartir tus informes médicos. Desde resultados de laboratorio hasta imágenes, todo organizado y accesible cuando lo necesites.",
        },
      },
    },
    caregivers: {
      badge: "Para tu equipo de apoyo",
      heading: "Brinda apoyo a tus seres queridos con claridad y confianza.",
      description:
        "Ya seas familiar, amigo o cuidador profesional, Polaris te ofrece las herramientas y la información que necesitas para dar el mejor apoyo posible.",
      cta: "Únete a un equipo de apoyo",
      features: {
        monitor: {
          title: "Una visión clara de su situación",
          description:
            "Un panel compartido te muestra el estado de cada paciente que te ha invitado, manteniéndote informado de un vistazo sin necesidad de llamadas o mensajes constantes.",
        },
        coordinate: {
          title: "Coordinación de cuidados fluida",
          description:
            "Comunícate de forma directa y segura con los pacientes. Recibe actualizaciones en tiempo real sobre síntomas, medicamentos y citas, todo en un solo lugar.",
        },
        assistant: {
          title: "Un asistente de IA para el equipo",
          description:
            "Obtén información basada en datos y análisis de tendencias para preparar las visitas médicas. Siente la seguridad de saber qué preguntar y cómo apoyar mejor.",
        },
      },
    },
    howItWorks: {
      heading: "Empezar es muy sencillo",
      description:
        "Olvídate de configuraciones complejas. Solo unos pasos simples para comenzar a coordinar el cuidado.",
      steps: {
        create: {
          step: "1",
          title: "Crea tu cuenta",
          description:
            "Registrarse como paciente o miembro del equipo de apoyo es rápido y fácil: te tomará menos de dos minutos.",
        },
        connect: {
          step: "2",
          title: "Conecta tu círculo de cuidado",
          description:
            "Como paciente, puedes invitar a familiares o amigos a tu círculo. El equipo de apoyo solo debe aceptar la invitación para conectarse.",
        },
        manage: {
          step: "3",
          title: "Gestionen juntos el camino hacia la salud",
          description:
            "Suban documentos, registren síntomas, envíen mensajes seguros y reciban información útil impulsada por la IA.",
        },
      },
    },
    testimonials: {
      heading: "Historias reales de esperanza y fortaleza",
      description:
        "Escucha a pacientes y familias que han encontrado nuevos caminos gracias a Polaris.",
      list: {
        sarah: {
          quote:
            "Polaris encontró un ensayo clínico que jamás habría descubierto por mi cuenta. La IA me ayudó a entender cómo podía beneficiarme, y mi familia me apoyó en la decisión. Nos devolvió la esperanza.",
          author: "Sarah M.",
          role: "Paciente",
        },
        david: {
          quote:
            "El análisis de la IA descubrió un enfoque de tratamiento que el médico de mi madre no había considerado. Presentamos esa información en la consulta y logramos un cambio positivo en su plan.",
          author: "David L.",
          role: "Hijo y cuidador",
        },
        jennifer: {
          quote:
            "Cada semana, Polaris me entrega la última investigación relevante para la condición de mi padre. Nos sentimos mucho más capaces sabiendo que no pasamos por alto opciones vitales. El panel mantiene a toda la familia alineada.",
          author: "Jennifer K.",
          role: "Hija y coordinadora de cuidados",
        },
      },
    },
    cta: {
      heading: "Comienza hoy tu camino hacia mejores opciones de tratamiento.",
      description:
        "Únete a una comunidad de pacientes que encuentran nueva esperanza a través de la investigación con IA y la búsqueda de ensayos clínicos, rodeados del amor y apoyo de los suyos.",
      primaryCta: "Inicia tu camino gratis",
      secondaryCta: "Inicia sesión en tu cuenta",
      footnote:
        "Gratis para empezar • Sin tarjeta de crédito • Tú tienes el control",
    },
    footer: {
      description:
        "Ayudándote a ti y a tus seres queridos a navegar el camino hacia una mejor salud con una IA empática y el apoyo de la comunidad.",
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
        "© {year} {app}. Todos los derechos reservados. Este servicio es solo para fines informativos y no sustituye el asesoramiento médico profesional, diagnóstico o tratamiento. Consulta siempre a tu médico u otro profesional de la salud cualificado si tienes preguntas sobre una condición médica.",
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
        "Por seguridad, tu sesión ha caducado. Por favor, inicia sesión de nuevo para continuar.",
    },
    signIn: {
      title: "¡Qué bueno verte de nuevo!",
      description: "Ingresa a tu cuenta para continuar tu camino.",
      button: "Iniciar sesión",
      buttonLoading: "Iniciando sesión...",
      noAccount: "¿No tienes una cuenta?",
      noAccountCta: "Crea una ahora",
    },
    signUp: {
      title: "Crea tu cuenta",
      description:
        "Únete a nuestra comunidad para recibir apoyo y guía personalizada en salud. Empezar es gratis.",
      roleLegend: "¿Cómo te unes hoy?",
      roleHelper:
        "Esto nos ayuda a personalizar tu experiencia. 'Equipo de apoyo' incluye familiares, amigos y cualquier persona que ayude con el cuidado.",
      roles: {
        patient: {
          label: "Soy paciente o familiar directo",
          description:
            "Estoy recorriendo un camino de salud para mí o un ser querido.",
        },
        caregiver_support: {
          label: "Soy miembro de un equipo de apoyo",
          description: "Ayudo brindando cuidados y apoyo a alguien.",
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
        "No hay problema. Introduce tu correo electrónico y te enviaremos un enlace para restablecerla.",
      placeholder: "Introduce tu correo electrónico",
      button: "Enviar enlace de restablecimiento",
      buttonLoading: "Enviando...",
    },
    resetPassword: {
      title: "Establece una nueva contraseña",
      description:
        "Crea una contraseña nueva y segura para tu cuenta. Debe tener al menos 8 caracteres.",
      emailLabel: "Dirección de correo electrónico",
      button: "Restablecer contraseña",
      buttonLoading: "Restableciendo...",
    },
    completeProfile: {
      titleTemplate: "Bienvenido/a, {name}. Vamos a configurar tu perfil.",
      description:
        "Unos detalles más nos ayudarán a personalizar tu experiencia y conectarte con los recursos adecuados.",
      roleLegend: "¿Cuál es tu rol principal?",
      roleHelper:
        "Esto nos ayuda a entender cómo usarás Polaris. Siempre puedes cambiarlo más tarde.",
      button: "Completar perfil",
      buttonLoading: "Guardando...",
    },
    errors: {
      invalidFormData: "Datos del formulario no válidos.",
      verifyEmailBeforeSignIn:
        "Verifica tu correo electrónico antes de iniciar sesión.",
      resendEmail: "Reenviar correo",
      signInFailed: "No se pudo iniciar sesión.",
      invalidLoginMethod: "Método de inicio de sesión no válido.",
      unexpectedError: "Ocurrió un error inesperado.",
      signUpSuccessful:
        "Registro exitoso. Revisa tu correo para el enlace de verificación.",
      didntReceiveIt: "¿No lo recibiste?",
    },
    pageTitles: {
      signIn: "Iniciar sesión",
      signUp: "Crear cuenta",
    },
    resendVerification: {
      invalidEmail: "Introduce un correo electrónico válido",
      failedToSend:
        "No se pudo enviar el correo de verificación. Inténtalo de nuevo.",
    },
  },
  notFound: {
    title: "No encontrado",
    message: "¡Vaya! No encontramos esa página.",
    content: "No encontrado",
    detail:
      "Parece que la página que buscas no existe o se ha movido. Vamos a ponerte de nuevo en camino.",
    pageNotFoundDetail: "La página solicitada no pudo ser encontrada.",
  },
  errors: {
    unexpected: "Ocurrió un error inesperado.",
    notFound404: "404 No encontrado",
    error: "Error",
    generic: "Ocurrió un error",
  },
  validation: {
    password: {
      required: "Se requiere contraseña.",
      minLength: "La contraseña debe tener al menos 8 caracteres.",
      maxLength: "La contraseña debe tener menos de 32 caracteres.",
    },
    name: {
      required: "Se requiere nombre.",
      minLength: "El nombre debe tener al menos 3 caracteres.",
    },
    adminName: {
      minLength: "El nombre debe tener al menos 2 caracteres.",
      maxLength: "El nombre debe tener menos de 120 caracteres.",
    },
  },
  todos: {
    title: "Mis tareas",
    addTask: "Añadir tarea",
    createTaskTitle: "Crear nueva tarea",
    createTaskDescription:
      "Añade una nueva tarea indicando detalles, prioridad y fecha límite.",
    noTasksFound: "No se encontraron tareas",
    noTasksFoundDetail: "Prueba ajustando los filtros o crea una tarea nueva.",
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
      taskTitlePlaceholder: "Describe brevemente la tarea",
      priority: "Prioridad",
      selectPriority: "Seleccionar prioridad",
      category: "Categoría",
      selectCategory: "Seleccionar categoría",
      dueDate: "Fecha límite (opcional)",
      notes: "Notas (opcional)",
      notesPlaceholder: "Añade detalles o instrucciones adicionales",
      addTask: "Añadir tarea",
      addingTask: "Añadiendo...",
    },
    item: {
      overdueBy: "Vencida por",
      due: "Vence",
    },
  },
  userNav: {
    homePage: "Inicio",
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
    patients: {
      create: {
        title: "Nuevo paciente",
        description: "Crear un nuevo registro de paciente",
        addPatient: "Añadir paciente",
        fullName: "Nombre completo",
        email: "Correo electrónico",
        preferredName: "Nombre preferido",
        preferredLanguage: "Idioma preferido",
        primaryDiagnosis: "Diagnóstico principal",
        diagnosisStage: "Etapa del diagnóstico",
        careFacility: "Centro de atención",
        oncologyLead: "Oncólogo/a responsable",
        dateOfBirth: "Fecha de nacimiento",
        cancel: "Cancelar",
        create: "Crear paciente",
        creating: "Creando paciente...",
      },
      edit: {
        title: "Editar paciente",
        description: "Actualizar la información del paciente",
        save: "Guardar cambios",
        saving: "Guardando...",
      },
    },
    dashboard: {
      metaTitle: "Panel de control",
      breadcrumb: "Panel de control",
      greetingTemplate: "👋 Hola, {name}",
      description: "Supervisa operaciones, campañas, exportaciones y pagos.",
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
        rewardTypeFallback: "Tarjeta de regalo",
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
          export: "Exportación",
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
        "Estás viendo el historial de conversaciones del asistente. Como miembro del equipo de apoyo, no puedes enviar mensajes en nombre del paciente.",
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
        "Aún no tienes mensajes con este paciente. La conversación se abrirá en cuanto envíes el primer mensaje.",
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
      quickRepliesLabel: "Plantillas de respuesta:",
      quickRepliesPlaceholder: "Seleccionar plantilla",
      textareaPlaceholder: "Escribe tu mensaje...",
      send: "Enviar",
      sending: "Enviando...",
      cannedResponses: {
        followUp: {
          label: "Se requiere seguimiento",
          content:
            "Hola, noté que esto requiere seguimiento. ¿Podrías contarme más?",
        },
        documentsReviewed: {
          label: "Documentos revisados",
          content:
            "Revisé tus documentos y todo se ve bien. Avísame si tienes dudas.",
        },
        appointmentReminder: {
          label: "Recordatorio de cita",
          content:
            "Te recuerdo tu próxima cita. ¿Me confirmas si podrás asistir?",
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
    title: "Mi panel",
    uploadDocument: "Subir documento",
    reviewTimeline: "Revisar línea de tiempo",
    inviteSupportTeam: "Invitar a mi equipo de apoyo",
    getSecondOpinion: "Segunda opinión",
    greeting: "Hola, {preferredName}",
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
      welcomeBack: "¡Qué alegría verte!",
      healthSummary: "Este es tu resumen de salud al día de hoy.",
      pendingReviews: "Próximas tareas",
      document: "documento",
      documents: "documentos",
      upcomingEvents: "Próximos eventos",
      none: "Ninguno",
      assistantStatus: "Estado del análisis",
      ready: "Listo",
      wakingUp: "Despertando",
      totalDocuments: "Total de documentos",
      timelineEventsTracked: "Eventos rastreados",
      biomarkersTracked: "Biomarcadores",
      selfReportsThisWeek: "Auto-reportes esta semana",
      latestDocuments: "Últimos documentos",
      latestDocumentsDescription: "Tus documentos más recientes y su estado.",
      buildYourHealthRecord: "Construye tu historial de salud",
      buildYourHealthRecordDescription:
        "Sube tu primer registro médico. Polaris lo organizará, creará resúmenes y armará tu línea de tiempo automáticamente.",
      uploadDocumentAction: "Subir documento",
      autoExtractTip:
        "Polaris detecta automáticamente diagnósticos, medicamentos y biomarcadores para mostrártelos aquí en segundos.",
      untitledDocument: "Documento sin título",
      uploaded: "Subido",
      recentTimelineEvents: "Eventos recientes",
      recentTimelineEventsDescription:
        "Hitos clave y actividades de tu camino de salud.",
      timelineStartsHere: "Tu línea de tiempo comienza aquí",
      timelineStartsHereDescription:
        "Al subir documentos, los hitos clave aparecerán solos. También puedes añadir tus propios eventos, como citas o tratamientos.",
      openTimeline: "Abrir línea de tiempo",
      visitBrief: "¿Necesitas un resumen de visita?",
      visitBriefDescription:
        "Inicia una entrada en la línea de tiempo para generar un resumen imprimible para tu próxima cita.",
      createTimelineEntry: "Crear entrada",
      biomarkerHighlights: "Destacados de biomarcadores",
      biomarkerHighlightsDescription:
        "Tus últimos resultados de laboratorio y análisis impulsado por IA.",
      trackedBiomarker: "biomarcador rastreado",
      trackedBiomarkers: "biomarcadores rastreados",
      flaggedValue: "valor marcado",
      flaggedValues: "valores marcados",
      trackFirstBiomarker: "Rastrea tu primer biomarcador",
      trackFirstBiomarkerDescription:
        "Los documentos que añadas poblarán automáticamente los laboratorios. Registra una lectura manualmente si quieres capturar algo que aún no está en tu historial.",
      logBiomarker: "Registrar biomarcador",
      baselineLabsTip:
        "Sube análisis de referencia de los últimos 90 días: Polaris resaltará los valores fuera de rango al instante.",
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
        "Notas diarias cortas ayudan a tu equipo a entender qué te funciona mejor. Empieza registrando síntomas, tu estado de ánimo o efectos de la medicación.",
      addSelfReport: "Agregar auto-reporte",
      sharingPatternTip:
        "¿Compartes un patrón con tu equipo? Etiqueta tu nota para que reciban la actualización en su resumen.",
      symptom: "Síntoma:",
      unableToLoadDashboard: "No se pudo cargar el panel de control",
      unableToLoadDashboardDescription:
        "Por favor, actualiza la página o inténtalo de nuevo en unos momentos.",
      workflowIllustrations: {
        title: "Tu experiencia con Polaris",
        description:
          "Transforma tus registros médicos en una línea de tiempo estructurada, un panel de biomarcadores y una guía clínica clara en tres pasos.",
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
              "Cada documento alimenta la línea de tiempo de Polaris, destacando hitos y biomarcadores para que puedas seguir tendencias sin hojas de cálculo.",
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
      metaTitle: "Panel del equipo de apoyo",
      breadcrumb: "Resumen",
      welcomeBack: "¡Hola de nuevo, {name}!",
      supportingPatient: "Estás cuidando a {count} paciente.",
      supportingPatients: "Estás cuidando a {count} pacientes.",
      description:
        "Este es tu espacio para gestionar invitaciones, revisar actualizaciones y comunicarte de forma segura.",
      activePatients: "Pacientes activos",
      secureAccess: "Acceso seguro",
      pendingInvitations: "Invitaciones pendientes",
      waitingResponse: "Esperando tu respuesta",
      unreadThreads: "Conversaciones no leídas",
      newMessages: "Nuevos mensajes",
      activePatientsCount: "Pacientes activos ({count})",
      secureAccessDescription:
        "Tienes acceso seguro a los siguientes pacientes.",
      readyToSupport: "Listo para apoyar",
      readyToSupportDescription:
        "Cuando un paciente acepte tu invitación para unirse a su equipo, aparecerá aquí.",
      pendingInvitationsCount: "Invitaciones pendientes ({count})",
      acceptInvitations:
        "Acepta estas invitaciones para comenzar a colaborar en su camino de salud.",
      allCaughtUp: "Todo al día",
      noPendingInvitations:
        "No tienes invitaciones pendientes en este momento.",
      relationship: "Relación:",
      unreadMessages: "Mensajes no leídos",
      upToDate: "Al día",
      joined: "Se unió",
      invited: "Invitado",
      viewMessages: "Ver mensajes",
      manageAccess: "Gestionar acceso",
      invitationPending: "Invitación pendiente",
      reviewInvitation: "Revisar invitación",
      justNow: "ahora mismo",
    },
    documents: {
      title: "Centro de documentos",
      breadcrumb: "Documentos",
      pageTitle: "Tu centro de documentos",
      pageDescription:
        "Este es el espacio central para todos tus registros de salud. Rastrea su estado y consulta la información generada por IA tan pronto como esté disponible.",
      untitledDocument: "Documento sin título",
      upload: {
        dragDrop: "Arrastra y suelta documentos aquí, o ",
        browse: "busca archivos",
        acceptsTemplate: "Acepta PDF, JPEG, PNG · hasta {size}MB cada uno",
        features: {
          triage: {
            title: "Clasificación inteligente",
            description:
              "Los documentos se procesan con IA inmediatamente después de subirlos.",
          },
          storage: {
            title: "Almacenamiento seguro",
            description:
              "Los archivos se cifran en reposo y nunca salen de tu región segura.",
          },
        },
        messages: {
          invalidTypeTemplate: "El archivo {file} no es compatible.",
          tooLargeTemplate: "{file} supera el límite de {size}MB.",
          successTemplate: "{file} se subió correctamente.",
          unexpectedResponse: "Respuesta inesperada del servidor.",
          uploadFailed:
            "Error al subir el archivo. Por favor, inténtalo de nuevo.",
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
          "Este documento aún no ha sido resumido. Reintenta el procesamiento para generar una vista detallada.",
        tokensProcessed: "{count} tokens procesados",
        highlightedFindings: "Hallazgos destacados",
        fullText: "Texto completo",
        clinicalNotes: "Notas clínicas",
        original: "Original",
        inlineViewer: "Visor",
        structuredTextNotAvailable:
          "El texto estructurado aún no está disponible. Reintenta el procesamiento cuando el OCR haya terminado.",
        reviewTab: "Revisar",
        reviewInstructions:
          "Edita el resumen a continuación. Los cambios reemplazarán la salida de la IA mostrada en la pestaña de texto completo.",
        reviewPlaceholder:
          "Escribe el resumen claro que quieres que lean los pacientes y el equipo.",
        tabs: {
          quickTake: "Resumen rápido",
          fullText: "Texto completo",
          original: "Original",
          review: "Revisar",
        },
        validation: {
          addMarkdownBeforeSave:
            "Agrega contenido en markdown antes de guardar.",
          addMarkdownBeforeReview:
            "Agrega contenido en markdown antes de marcar como revisado.",
        },
        status: {
          saving: "Guardando…",
          notReviewed: "No revisado",
          reviewedByCareTeam: " · Revisado por el equipo de cuidado",
        },
        processing: {
          completed: "Completado",
          failed: "Fallido",
          canceled: "Cancelado",
          manualReview: "Revisión manual",
          queued: "En cola",
          steps: {
            contentIngestion: "Ingesta de contenido...",
            geminiExtraction: "Extracción con IA...",
            structuredExtraction: "Extracción estructurada...",
            entityPersistence: "Guardando entidades...",
            processing: "Procesando...",
          },
        },
        markAsReviewed: "Marcar como revisado",
        reviewOptionalLabel: "Paso opcional",
        notReviewedYet: "Aún no revisado.",
        reviewStatusNotReviewed: "No revisado",
        reviewedByCareTeam: "Revisado por el equipo de cuidado",
        reprocessWithGemini: "Reprocesar con IA",
        reprocessing: "Reprocesando…",
        extractionDetails: "Detalles de extracción",
        extractionModelLabel: "Modelo",
        extractionLatencyLabel: "Latencia",
        extractionFileSizeLabel: "Tamaño",
        extractionStrategyLabel: "Estrategia",
        extractionReviewedLabel: "Revisado",
        manualReviewLabel: "Revisión manual",
        geminiPdfLabel: "Gemini PDF",
        geminiImageLabel: "Gemini Imagen",
        downloadOriginal: "Descargar original",
        addNotePlaceholder: "Añade una nota u observación…",
        contextOptional: "Contexto (opcional)",
        useSelectedText: "Usar texto seleccionado",
        pasteExcerptPlaceholder:
          "Pega un extracto relevante o deja que Polaris capture lo importante.",
        maxCharacters:
          "Máximo 500 caracteres. La selección se guarda con tu nota.",
        saving: "Guardando…",
        saveNote: "Guardar nota",
        notesAndHighlights: "Notas y destacados",
        noAnnotations:
          "Aún no hay anotaciones. Apunta conclusiones o preguntas para hablar con tu equipo.",
        added: "Añadido",
        documentMetadata: "Metadatos del documento",
        operationalDetails: "Detalles operativos y seguimiento.",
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
        retryIngestion: "Reintentar procesamiento",
        jobStatus: {
          completed: "Completado",
          failed: "Fallido",
          canceled: "Cancelado",
          needsManualReview: "Revisión manual",
          queued: "En cola",
          processing: "Procesando...",
          contentIngestion: "Ingesta de contenido...",
          geminiExtraction: "Extracción con IA...",
          structuredExtraction: "Extracción estructurada...",
          entityPersistence: "Guardando entidades...",
        },
        requeuing: "Volviendo a poner en cola…",
        retryIngestionDescription:
          "Reenvía este documento a la cola de procesamiento. Úsalo si se ha atascado o ha fallado.",
        returnToStandardPriority: "Volver a prioridad estándar",
        escalateToHighPriority: "Escalar a alta prioridad",
        standardPriorityDescription:
          "La prioridad estándar usa la cola de procesamiento habitual.",
        highPriorityDescription:
          "La alta prioridad mueve el documento a la cola rápida.",
        updating: "Actualizando…",
        dangerZone: "Zona de peligro",
        dangerZoneDescription:
          "Eliminar borra este documento y todos los análisis asociados.",
        deleteDocument: "Eliminar documento",
        deleteDocumentTitle: "¿Eliminar este documento?",
        deleteDocumentDescription:
          "Esta acción no se puede deshacer. El archivo original, las anotaciones y los análisis de IA se eliminarán permanentemente.",
        cancel: "Cancelar",
        delete: "Eliminar",
        deleting: "Eliminando…",
        aiInsight: "Análisis de IA",
        summariesGenerated:
          "Resúmenes generados a partir del contenido del documento.",
        notProcessed:
          "Este documento aún no ha sido procesado por el asistente.",
        tokensProcessedLabel: "Tokens procesados: {count}",
        processingHistory: "Historial de procesamiento",
        queueAttempts: "Intentos de cola, reintentos e información de errores.",
        noJobs: "No hay tareas registradas para este documento.",
        queued: "En cola",
        statusLabel: "Estado",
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
        loggedActions: "Acciones registradas y versiones de este documento.",
        exportAudit: "Exportar auditoría (CSV)",
        noRevisions: "No hay revisiones registradas.",
      },
      list: {
        error: {
          title: "Hubo un problema al cargar tus documentos.",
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
          queueStatusNoJobs: "Sin tareas pendientes",
          queueStatusWaitingTemplate: "Esperando análisis desde {time}",
          queueStatusNotAvailable: "n/d",
          summaryAwaiting: "Esperando resumen de IA",
          aiInsight: "Análisis de IA",
          documentUntitled: "Documento sin título",
          documentUnknownType: "Tipo desconocido",
          mobileViewDetails: "Ver detalles",
          mobileDownload: "Descargar",
          mobileShowingTemplate: "Mostrando {count} documento(s)",
        },
        empty: {
          message:
            "Ningún documento coincide con el filtro. Prueba seleccionando otro estado.",
        },
        rowActions: {
          ariaLabel: "Abrir acciones del documento",
          viewDetails: "Ver detalles",
          downloadOriginal: "Descargar original",
          delete: "Eliminar",
          confirmTitle: "¿Eliminar documento?",
          confirmDescription:
            "Esta acción eliminará el documento y todos sus datos: eventos de la línea de tiempo, biomarcadores, análisis de IA y anotaciones. No se puede deshacer.",
          confirmCancel: "Cancelar",
          confirmDelete: "Eliminar",
          confirmDeleting: "Eliminando…",
          toastDeleted: "Documento eliminado.",
        },
      },
    },
    assistant: {
      metaTitle: "Espacio de trabajo del asistente",
      actions: {
        missingSessionId: "Falta ID de sesión",
        unsupportedAction: "Acción no soportada",
      },
      breadcrumb: "Asistente",
      heroTitle: "Tu Asistente de IA",
      heroDescription:
        "Retoma conversaciones, usa sugerencias rápidas y recibe respuestas en tiempo real con todo el contexto de tu historial.",
      sidebar: {
        title: "Conversaciones",
        description: "Vuelve a un chat anterior o empieza uno nuevo.",
        newChatAria: "Iniciar un nuevo chat",
        empty:
          "Aún no hay conversaciones. Inicia un nuevo chat para comenzar tu experiencia con la IA.",
      },
      header: {
        newConversation: "Nueva conversación",
        updatedAgo: "Actualizado {distance}",
        readyFirstMessage: "Listo para tu primer mensaje",
        messagesCount: "{count} mensajes",
      },
      input: {
        placeholder:
          "Pide resúmenes, próximos pasos o ayuda con el seguimiento…",
      },
      toasts: {
        sendFailed:
          "No pudimos enviar el mensaje. Por favor, inténtalo de nuevo.",
        selectConversation:
          "Selecciona una conversación antes de enviar un mensaje.",
        waitStreaming: "Por favor, espera a que termine la respuesta actual.",
      },
      stats: {
        online: "En línea",
        idle: "Inactivo",
        prompts: "Sugerencias",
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
          "Pregunta sobre tus documentos, prepárate para citas o pide resúmenes para tu equipo de apoyo. Tu asistente de IA está aquí para ayudarte.",
        features: {
          documentAnalysis: "Análisis de documentos",
          visitPreparation: "Preparación de citas",
          healthSummaries: "Resúmenes de salud",
          biomarkerInsights: "Análisis de biomarcadores",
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
      metaTitle: "Mi equipo de apoyo",
      breadcrumb: "Equipo de apoyo",
      actions: {
        inviteErrorRole:
          "Solo los pacientes pueden invitar a miembros del equipo de apoyo.",
        emailRequired: "El correo electrónico es obligatorio.",
        maxInvitesError:
          "Has alcanzado el número máximo de invitaciones pendientes (10). Por favor, espera a que se acepten las invitaciones existentes o cancélalas antes de enviar más.",
        inviteErrorGeneric: "No se pudo enviar la invitación.",
        invalidRequest: "Solicitud inválida.",
        updateError:
          "No se pudieron actualizar los permisos del equipo de apoyo.",
        revokeError: "No se pudo revocar el acceso.",
        respondErrorRole:
          "Solo los pacientes pueden resolver solicitudes de gestión de acceso.",
        respondErrorGeneric: "No se pudo actualizar esta solicitud de acceso.",
        resendErrorRole: "Solo los pacientes pueden reenviar invitaciones.",
        resendErrorGeneric: "No se pudo reenviar la invitación.",
        unsupportedAction: "Acción no soportada.",
        successInvite: "Invitación enviada",
        successAccessRevoked: "Acceso revocado",
        successPermissionsUpdated: "Permisos del equipo de apoyo actualizados",
        successRequestUpdated: "Solicitud de acceso actualizada.",
        successResend: "Invitación reenviada correctamente",
        newRequestToast: "Solicitud de gestión de acceso recibida",
        newRequestDesc: "Revisar y responder a continuación.",
      },
      pageTitle: "Mi equipo de apoyo",
      pageDescriptionTemplate:
        "{name}, invita a familiares o amigos para que accedan a tus datos de salud de forma segura. Tú controlas qué pueden ver y puedes revocar el acceso en cualquier momento.",
      invite: {
        title: "Invitar a un miembro del equipo de apoyo",
        description:
          "Envía una invitación por correo. Necesitarán crear una cuenta o iniciar sesión para aceptar.",
        form: {
          emailLabel: "Correo electrónico",
          emailPlaceholder: "apoyo@ejemplo.com",
          relationshipLabel: "Relación (opcional)",
          relationshipPlaceholder: "Mamá, esposo/a, amigo/a…",
          sendButton: "Enviar invitación",
        },
      },
      empty: {
        title: "Aún no tienes miembros en tu equipo de apoyo",
        description:
          "Invita a alguien para que te apoye compartiendo tus datos de salud de forma segura.",
      },
      active: {
        title: "Equipo de apoyo activo ({count})",
        description:
          "Estos miembros han aceptado la invitación y pueden acceder a tus datos.",
      },
      pending: {
        title: "Invitaciones pendientes ({count})",
        description:
          "Esperando que los miembros del equipo de apoyo acepten sus invitaciones.",
      },
      revoked: {
        title: "Acceso revocado ({count})",
        description: "Estos miembros ya no tienen acceso.",
      },
      card: {
        access: {
          canEditTitle: "Puede editar datos",
          canEditDescription:
            "Este miembro puede agregar o modificar tus datos.",
          viewOnlyTitle: "Acceso de solo lectura",
          viewOnlyDescription:
            "Este miembro puede ver actualizaciones pero no editar nada.",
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
        permissionsUpdated: "Permisos actualizados",
      },
    },
    patients: {
      breadcrumb: "Mis pacientes",
      pageTitle: "Mis pacientes",
      pageDescriptionTemplate:
        "{name}, tienes acceso seguro a los datos de los pacientes que te han invitado. Puedes consultar sus registros y comunicarte mediante mensajería segura.",
      empty: {
        title: "Aún no tienes pacientes asignados",
        description:
          "Espera a que un paciente te invite a su equipo de apoyo. Una vez aceptes, aparecerán aquí.",
      },
      active: {
        title: "Pacientes activos ({count})",
        description:
          "Tienes acceso a los datos de salud y mensajería de estos pacientes.",
      },
      pending: {
        title: "Invitaciones pendientes ({count})",
        description:
          "Estos pacientes te han invitado, pero aún no has aceptado.",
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
        "Cada documento procesado se convierte automáticamente en un hito en tu historia. Filtra, exporta o añade tus propios eventos cuando quieras agregar más detalles.",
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
        label: "Filtrar eventos",
        placeholder: "Filtrar por tipo",
        allEvents: "Todos los eventos",
      },
      views: {
        enhanced: "Vista detallada",
        classic: "Vista clásica",
      },
      showingCount: "Mostrando {filtered} de {total} eventos.",
      actions: {
        print: "Imprimir línea de tiempo",
        exportCsv: "Exportar a CSV",
      },
      empty:
        "No encontramos eventos con este filtro. Polaris seguirá añadiendo entradas a medida que se procesen nuevos documentos.",
      group: {
        unscheduled: "Sin fecha",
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
      pageTitle: "Mis notas y síntomas",
      pageDescription:
        "Un espacio para tus síntomas diarios, actualizaciones de bienestar y notas personales.",
      filter: {
        label: "Filtrar notas",
        placeholder: "Filtrar por categoría",
        all: "Todas las categorías",
      },
      empty:
        "No hay notas para este filtro. Añade una nueva para mantener informado a tu asistente.",
      list: {
        symptom: "Síntoma: {value}",
        severity: "Severidad: {value}",
      },
      dialog: {
        trigger: "Añadir nota",
        title: "Añadir auto-reporte",
        description:
          "Registra una actualización rápida. Esto ayuda a tu asistente y equipo de cuidado a seguir tu evolución entre visitas.",
        form: {
          categoryLabel: "Categoría",
          categoryPlaceholder: "ej. síntoma, estado de ánimo",
          categorySuggestionsLabel: "Sugerencias",
          categorySuggestions: {
            symptom: "Síntoma",
            mood: "Estado de ánimo",
            medication: "Medicación",
            treatment: "Tratamiento",
            sleep: "Sueño",
            energy: "Energía",
          },
          recordedLabel: "Fecha de registro",
          symptomLabel: "Síntoma (opcional)",
          symptomPlaceholder: "¿Qué ha cambiado?",
          severityLabel: "Severidad",
          severityPlaceholder: "Selecciona el nivel",
          notesLabel: "Notas",
          notesPlaceholder:
            "Comparte lo que has notado, cómo te sientes o cualquier detalle importante.",
          saveButton: "Guardar nota",
          saving: "Guardando...",
          cancel: "Cancelar",
        },
      },
      toasts: {
        saved: "Auto-reporte guardado.",
        saveError: "No pudimos guardar la nota. Por favor, inténtalo de nuevo.",
        invalid: "Revisa los campos marcados e inténtalo de nuevo.",
      },
    },
    trials: {
      breadcrumb: "Ensayos",
      pageTitle: "Descubrimiento de ensayos clínicos",
      pageDescriptionTemplate:
        "{name}, estas coincidencias unen las recomendaciones de Polaris con una investigación profunda. Revisa tu elegibilidad, aplica filtros y genera un resumen para compartir con total confianza.",
      matching: {
        title: "Motor de búsqueda de ensayos",
        statusLabels: {
          pending: "Pendiente",
          queued: "En cola",
          processing: "Procesando",
          completed: "Completado",
          failed: "Error",
          idle: "Búsqueda no iniciada",
        },
        descriptions: {
          recently: "hace un momento",
          completed: "Última búsqueda completada {time}.",
          failed: "El último intento {time} falló.",
          failedWithError: "El último intento {time} falló: {error}",
          processing:
            "Estamos buscando coincidencias; esto puede tomar unos minutos.",
          queued:
            "Esperando turno para ejecutar tu solicitud de búsqueda más reciente.",
          idle: "Inicia la búsqueda de ensayos para recibir recomendaciones personalizadas.",
        },
        matches: {
          singular: "{count} ensayo encontrado en la última búsqueda.",
          plural: "{count} ensayos encontrados en la última búsqueda.",
          none: "Aún no se han guardado ensayos.",
        },
        updatedLabel: "Actualizado {time}",
        assessment: {
          label: "Profundidad del análisis",
          descriptionTemplate:
            "Analizaremos a fondo los primeros {limit} ensayos (hasta {max}). {hint}",
          selectAria: "Selector de profundidad de análisis",
          placeholder: "Selecciona profundidad",
          optionTemplate: "Primeros {count} ensayos",
          hints: {
            fastest: "Análisis rápido (~15 s).",
            balanced: "Profundidad equilibrada (~30-45 s).",
            deeper: "Revisión más profunda (~1 min).",
            thorough: "Revisión exhaustiva (~2+ min).",
          },
        },
        buttons: {
          running: "Buscando coincidencias...",
          rerun: "Volver a buscar",
          start: "Iniciar búsqueda",
        },
        paymentRequiredToast:
          "Añade créditos para realizar búsquedas de ensayos o evaluaciones.",
      },
      empty: {
        title: "Buscando tus ensayos ideales",
        description:
          "A medida que Polaris analiza tus registros, aparecerán aquí los ensayos clínicos que mejor se ajusten a tu perfil único.",
        ctaLabel: "Volver a documentos",
      },
      wizard: {
        eligibility: {
          title: "Evaluar elegibilidad",
          description:
            "Revisa tus mejores opciones y comprueba cómo se alinean con tu perfil.",
        },
        filters: {
          title: "Filtrar y seleccionar",
          description:
            "Usa filtros como ubicación y fase del ensayo para acotar tu lista.",
        },
        share: {
          title: "Compartir resumen",
          description:
            "Genera un resumen listo para compartir con tu médico o equipo de apoyo.",
        },
      },
      hero: {
        title: "Asistente de descubrimiento de ensayos clínicos",
        descriptionTemplate:
          "{name}, estas coincidencias unen las recomendaciones de Polaris con una investigación profunda. Revisa tu elegibilidad, aplica filtros y genera un resumen para compartir con total confianza.",
      },
      eligibility: {
        headerTitle: "Tus mejores opciones",
        headerDescriptionTemplate:
          "Polaris analizó {total} ensayos y destacó estas opciones sólidas basándose en tu perfil de salud.",
        continueToFilters: "Continuar a filtros",
        labels: {
          location: "Ubicación",
          score: "Puntuación",
          matchedCriteria: "Criterios coincidentes",
          noCriteria: "Sin criterios listados",
          nextSteps: "Próximos pasos / Info faltante",
          nothingOutstanding: "Todo claro",
          matchedOn: "Coincidencia encontrada {time}",
        },
        infoTitle: "Cómo Polaris puntúa tus opciones",
        infoDescription:
          "Nuestra puntuación tiene en cuenta tus biomarcadores, la etapa de tu condición, terapias previas y ubicación. Los ensayos con puntuación alta suelen ser muy prometedores y pueden requerir solo algunos detalles más para confirmar tu elegibilidad.",
        badge: {
          recommendation: "Recomendado por Polaris",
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
        all: "Todos",
        preparing: "Preparando...",
      },
      grouping: {
        targeted: "Terapia dirigida",
        immunotherapy: "Inmunoterapia",
        cell: "Terapia celular",
        other: "Otros ensayos",
        trialCount: "{count} ensayo{s}",
      },
      card: {
        selectAria: "Seleccionar {title}",
        score: "Puntuación {score}",
        recruiting: "Reclutando",
        assessNow: "Evaluar ahora",
        assessing: "Evaluando...",
        matchedCriteria: "Criterios coincidentes",
        missingInfo: "Información faltante",
        moreTemplate: "+{count} más",
      },
      actions: {
        shareSummaryError:
          "Selecciona al menos un ensayo para generar el resumen.",
        shareSummaryMismatch:
          "Los ensayos seleccionados ya no están disponibles. Actualiza e inténtalo de nuevo.",
        shareSummaryBuildError:
          "No pudimos generar tu resumen. Por favor, inténtalo de nuevo.",
        cloudflareError: "Entorno Cloudflare no disponible.",
        startMatchingError:
          "No se pudo iniciar la búsqueda de coincidencias. Por favor, inténtalo de nuevo.",
        trialIdRequired: "Se requiere ID del ensayo",
        nctIdRequired: "Se requiere ID NCT",
        trialNotFound: "Ensayo no encontrado",
        assessError:
          "No se pudo evaluar el ensayo. Por favor, inténtalo de nuevo.",
        unsupportedAction: "Acción no soportada.",
      },
      toasts: {
        assessmentStarted:
          "Evaluación iniciada. Los resultados aparecerán en breve.",
        matchingStarted:
          "Búsqueda iniciada. Actualizaremos los resultados en cuanto estén listos.",
      },
      payment: {
        creditsRequiredTitle: "Créditos necesarios",
        creditsRequiredDesc:
          "No tienes suficientes créditos para ejecutar la búsqueda. Cada análisis cuesta {credits} créditos.",
        availableCredits: "{count} crédito{s} disponible{s}",
        freeRunsLeft:
          "Te queda{n} {runs} ejecución{es} gratis ({credits} crédito{s} de prueba)",
        purchaseButton: "Comprar créditos",
      },
      filters: {
        headerTitle: "Filtrar y seleccionar",
        subtextTemplate:
          "Mostrando {shown} de {total} coincidencias. Selecciona los ensayos que quieres incluir en tu resumen compartible.",
        recruitingFocus:
          "Mostrando {count} ensayos que están reclutando actualmente.",
        recruitingDisabled:
          "Mostrando todos los estados, incluidos ensayos cerrados.",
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
            "El filtro de reclutamiento prioriza los ensayos que están aceptando participantes.",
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
          "Ningún ensayo coincide con tus filtros. Intenta ampliar los criterios.",
      },
      share: {
        headerTitle: "Resumen para compartir",
        headerDescription:
          "Elige qué ensayos destacar y genera un resumen listo para copiar y enviar a tu médico o equipo de apoyo.",
        actions: {
          back: "Atrás",
          preparing: "Preparando…",
          copySummary: "Copiar resumen ({count})",
        },
        info: {
          title: "¿Por qué compartir este resumen?",
          description:
            "Este resumen agrupa los puntos clave, puntuaciones de elegibilidad y detalles importantes para que tu equipo médico pueda actuar con rapidez. También puedes compartirlo con el Asistente de Polaris para recibir orientación sobre los siguientes pasos.",
          openAssistant: "Abrir espacio de trabajo del asistente",
        },
        selectedTrials: "Ensayos seleccionados",
        adjustFilters:
          "Ajusta los filtros para ver más ensayos que podrías incluir.",
        summaryPreview: "Vista previa del resumen",
        readyBadge: "Listo para compartir",
        placeholder:
          'Selecciona ensayos y haz clic en "Copiar resumen" para generar un informe compartible.',
        toasts: {
          copied: "Resumen copiado al portapapeles.",
          readyTitle: "Resumen listo",
          readyDescription:
            "Puedes copiarlo manualmente desde la vista previa.",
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
          whyFit: "Por qué podría ser para ti",
          doubleCheck: "Puntos a revisar",
          participation: "Detalles de participación",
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
          matchedOn: "Coincidencia encontrada el",
          source: "Fuente",
          origin: "Coincidencia vía",
          none: "Ninguno",
          notSpecified: "No especificado",
          matchedCriteria: "Criterios coincidentes",
          therapyFocus: "Enfoque terapéutico",
          therapyFocusUnknown: "Enfoque no identificado",
          needsClarification: "Requiere aclaración",
          matchStrength: "Fuerza de la coincidencia",
          matchedUnknown: "Fecha de coincidencia no disponible",
        },
        summary: {
          title: "Resumen",
          description: "Datos clave para compartir con tu médico o cuidadores.",
        },
        buttons: {
          rerun: "Volver a evaluar",
          assessing: "Evaluando...",
        },
        notes: {
          safety:
            "Estos detalles son informativos. Confirma siempre la elegibilidad y logística con tu equipo médico y el coordinador del ensayo.",
          focus:
            "Priorizamos ensayos de terapia dirigida, inmunoterapia y terapia celular. Vuelve a buscar si tienes nuevos registros o biomarcadores.",
        },
        fallbacks: {
          rationale:
            "El resumen de elegibilidad aparecerá aquí cuando termine la evaluación.",
          noMissing:
            "No se detectaron faltantes. Tu equipo médico confirmará la elegibilidad final.",
        },
        therapyFocus: {
          targeted: "Enfoque en terapia dirigida",
          immunotherapy: "Enfoque en inmunoterapia",
          cell: "Enfoque en terapia celular",
        },
      },
    },
    deepSearch: {
      breadcrumb: "Búsqueda Profunda",
      pageTitle: "Investigación con Búsqueda Profunda",
      pageDescription:
        "Utiliza la potencia combinada de Gemini y la Búsqueda de Google para descubrir nuevas opciones de tratamiento, evidencia clínica relevante y citas adaptadas específicamente a tu perfil.",
      newSearch: {
        label: "¿Qué te gustaría investigar hoy?",
        title: "Iniciar nueva búsqueda",
        description:
          "Cuéntanos qué decisión clínica o pregunta médica estás explorando.",
        placeholder:
          "Ejemplo: Investigar terapias dirigidas y estrategias combinadas para cáncer de mama ER+/HER2- metastásico tras progresión con CDK4/6.",
        button: "Iniciar Búsqueda Profunda",
        buttonLoading: "Iniciando investigación...",
        helper:
          "Realizaremos una investigación en 3 fases: primero un panorama general, luego profundizaremos en las pistas más prometedoras y finalmente validaremos con estudios de caso y ensayos clínicos.",
        suggestionsLabel: "¿Necesitas inspiración?",
        suggestions: [
          "¿Cuáles son las últimas opciones de tratamiento para mi tipo y etapa de cáncer?",
          "Compara los efectos secundarios y la eficacia de mis alternativas de tratamiento actuales.",
          "¿Qué significan los resultados de mis biomarcadores para mis opciones de tratamiento?",
          "Explora las opciones de inmunoterapia disponibles para mi condición.",
        ],
        placeholderTitle: "Inicia tu primera Búsqueda Profunda",
        placeholderDescription:
          "Dinos qué investigar y ejecutaremos un flujo de trabajo de 3 rondas con Gemini + Búsqueda de Google para ti.",
        badges: {
          geminiWithSearch: "Gemini 3.0 + Google Search",
          rounds: "Fases: 3",
          references: "Referencias: fuentes verificadas + citas en línea",
        },
        toastSuccess:
          "Tu Búsqueda Profunda está en cola. Te avisaremos en cuanto termine.",
        toastError:
          "No pudimos iniciar la búsqueda. Por favor, inténtalo de nuevo.",
        paymentRequiredToast:
          "Necesitas créditos para iniciar una Búsqueda Profunda.",
      },
      previousSearches: {
        title: "Búsquedas anteriores",
        description:
          "Consulta tus informes pasados para ver resultados detallados, el desglose por fases y todas las referencias.",
        empty:
          "Aún no tienes búsquedas guardadas. ¡Anímate a iniciar la primera arriba!",
        filterPlaceholder: "Filtrar por diagnóstico, biomarcador o tratamiento",
        clearFilter: "Borrar",
        noMatches: "Ninguna búsqueda coincide con tu filtro.",
        placeholderTitle: "Selecciona un informe para ver los resultados",
        placeholderDescription:
          "Usa el panel de la izquierda para volver a abrir un informe o crear una nueva consulta.",
        viewLatest: "Ver último informe",
      },
      errors: {
        queryTooShort: "Dinos qué investigar (al menos 8 caracteres).",
        unknownAction: "Acción desconocida",
        roundSummaryFallback: "No se pudo generar un resumen para esta ronda.",
      },
      credits: {
        title: "Créditos requeridos",
        description:
          "No tienes suficientes créditos para realizar una búsqueda profunda. Cada análisis cuesta {credits} créditos.",
        available: "{count} crédito{s} disponible(s)",
        freeTrial:
          "Quedan {runs} ejecución{s_runs} gratuita(s) ({credits} crédito{s_credits} de prueba gratuita)",
        purchase: "Comprar créditos",
      },
      reportViewer: {
        disclaimer:
          "Esta investigación se genera automáticamente en tres fases. Recuerda que los resultados son informativos y no sustituyen el consejo de tu médico.",
        emptyTitle: "Informe de Búsqueda Profunda",
        emptyDescription:
          "Selecciona una búsqueda anterior para ver los detalles.",
        emptyHelper:
          "Inicia una nueva búsqueda para obtener un informe personalizado con citas y referencias.",
        headerTitle: "Búsqueda Profunda con Gemini",
        status: {
          completed: "Completada",
          failed: "Error",
          researching: "Investigando",
          queued: "En espera",
          round1: "Fase 1: Panorama general (Amplio)",
          round2: "Fase 2: Análisis profundo",
          round3: "Fase 3: Validación clínica",
          generating: "Generando informe final...",
        },
        progressLabel: "Progreso de la investigación",
        patientContext: {
          title: "Contexto del paciente",
          description:
            "Resumen clínico y biomarcadores utilizados para esta investigación.",
          contextTitle: "Resumen clínico",
          contextEmpty: "No hay resumen de contexto disponible.",
          biomarkerTitle: "Biomarcadores",
          biomarkerEmpty: "No se proporcionaron datos de biomarcadores.",
        },
        rounds: {
          title: "Fases de investigación",
          description:
            "Cada fase se construye sobre la anterior para asegurar la mayor calidad y relevancia.",
          awaitingFirst: "Esperando los primeros resultados...",
          queuedTemplate: "{count} fase(s) pendiente(s).",
          badgeTemplate: "Fase {n}",
          inProgress: "En curso",
          toggleDetails: "Ver detalles",
          queryPrefix: "Consulta:",
          keyFindings: "Hallazgos clave",
          recommendationsTitle: "Siguientes pasos sugeridos",
        },
        mainReport: {
          title: "Informe final",
          description:
            "Informe completo generado tras finalizar todas las fases. Incluye citas y fuentes.",
          pending:
            "El informe final estará disponible cuando terminen todas las fases.",
        },
        references: {
          title: "Referencias",
          description:
            "Todas las afirmaciones están respaldadas por las siguientes fuentes.",
        },
      },
      reportCard: {
        status: {
          queued: "En espera",
          processing: "Procesando",
          completed: "Listo",
          failed: "Error",
        },
        inProgress: "En curso",
        citationsLabel: "citas",
        readyLabel: "Informe listo",
        roundProgressTemplate: "Progreso: {done} de {total}",
      },
      citations: {
        empty:
          "Las citas aparecerán aquí cuando se complete al menos una fase.",
        viewSource: "Ver fuente",
        publishedPrefix: "Publicado: ",
        accessedPrefix: "Consultado: ",
      },
    },
    guidelines: {
      breadcrumb: "Guías Clínicas",
      pageTitle: "Análisis de Guías Clínicas",
      pageDescription:
        "Polaris traduce guías complejas (como NCCN) en tarjetas de puntuación claras. Esto te ayuda a ver qué tan alineado está tu tratamiento y qué temas podrías comentar con tu médico.",
      empty: {
        title: "Análisis en curso",
        description:
          "Estamos comparando tus datos con las guías NCCN. Este proceso es automático y se afina cada vez que subes nuevos documentos.",
        cta: "Ir a Documentos",
      },
      header: {
        badgePending: "Análisis pendiente",
        updated: "Actualizado {time}",
        ringAverageLabel: "Alineación promedio",
        ringAverageCaption: "Puntuación global: {avg}/100",
        aligned: "Alineado",
        partial: "Parcial",
        needsAttention: "Revisar",
      },
      howItWorks: {
        title: "¿Cómo funciona este análisis?",
        description:
          "Cruzamos tu historial, biomarcadores y planes de seguimiento con las guías clínicas oficiales para tu condición. Las tarjetas te muestran qué partes de tu cuidado siguen las recomendaciones estándar, cuáles están en proceso y cuáles podrían requerir una conversación con tu equipo médico.",
        badges: {
          nccn: "Basado en NCCN",
          sourced: "Basado en tus documentos",
          readyToShare: "Listo para compartir",
        },
        actions: {
          askAssistant: "Preguntar al Asistente",
          askAssistantToastTitle: "Asistente preparado",
          askAssistantToastDesc:
            "Dile al asistente qué guía te interesa y te preparará puntos clave para tu consulta.",
          reviewDocuments: "Ver documentos fuente",
          restart: "Reiniciar análisis",
          restartPending: "Reiniciando...",
          restartToastTitle: "Reinicio solicitado",
          restartToastDescription:
            "Estamos volviendo a generar las tarjetas de puntuación. Actualiza la página en unos instantes.",
          restartToastErrorTitle: "Error al reiniciar",
          restartToastErrorDescription:
            "No pudimos reiniciar el análisis. Por favor, inténtalo de nuevo o contacta a soporte.",
          analyzeToastTitle: "Análisis iniciado",
          analyzeToastDescription:
            "Reconstruyendo alineación con NCCN. Los resultados estarán listos pronto.",
          analyzeToastErrorTitle: "No se pudo iniciar",
          analyzeToastErrorDescription:
            "Por favor, inténtalo de nuevo o contacta a soporte.",
        },
      },
      card: {
        alignmentLabel: "Alineación con guías",
        updated: "Actualizado {time}",
        noSummary: "Resumen no disponible.",
        sections: {
          summary: "Resumen",
          recommendations: "Recomendaciones",
          gaps: "Puntos a revisar",
          education: "Información educativa",
        },
        statusPending: "Pendiente",
        status: {
          analysisFailed: "Análisis fallido",
          initializing: "Iniciando...",
          loadingContext: "Cargando contexto...",
          analyzingCompliance: "Verificando cumplimiento...",
          pending: "Pendiente...",
        },
        alignmentScore: "Nivel de alineación: {score} / 100",
      },
      selection: {
        step1Title: "Paso 1: Elige una guía",
        step1Description:
          "Selecciona la guía clínica (ej. NCCN) contra la cual quieres comparar tu plan.",
        getSuggestions: "Sugerencias de IA",
        getSuggestionsLoading: "Buscando sugerencias...",
        dividerLabel: "o",
        browseAllLabelTemplate: "Ver todas ({count})",
        previousAnalysesTitle: "Análisis anteriores",
        previousAnalysesAnalyzedTemplate: "Analizado {time}",
        selectedGuidelineTitle: "Guía seleccionada",
        changeButtonLabel: "Cambiar",
        step2Title: "Paso 2: Iniciar análisis",
        step2DescriptionTemplate:
          "Compara tu plan de cuidado con la guía {guideline}.",
        runAnalysis: "▶ Ejecutar análisis",
        runAnalysisLoading: "Iniciando...",
        dialog: {
          title: "Guías sugeridas para ti",
          description: "Basadas en tu perfil y documentos médicos",
          analyzing: "Analizando tu información...",
          errorHint:
            "Sube un documento médico o espera a que termine el procesamiento para ver sugerencias.",
          confidenceLabel: "Confianza:",
          select: "Seleccionar",
          cancel: "Cancelar",
          browseAll: "Ver todas las guías",
          emptyLoading: "Generando sugerencias...",
          emptyNoSuggestions:
            "No encontramos sugerencias. Sube documentos médicos para comenzar.",
          paymentRequiredToast:
            "Necesitas créditos para usar las sugerencias de IA.",
          paymentRequiredMessage:
            "Se requieren créditos para recibir sugerencias de la IA.",

          snapshotMissingError:
            "We couldn't find any processed documents yet. Please upload a medical record and wait for it to finish processing.",
          genericError: "Failed to get AI suggestions. Please try again.",
        },
        toasts: {
          guidelineSelectedTemplate: "Seleccionaste: {guideline}",
        },

        creditsRequired: {
          title: "Credits Required",
          descriptionTemplate:
            "You don't have enough credits to run this analysis. Each analysis costs {credits} credits.",
          button: "Purchase Credits",
        },
        allGuidelines: {
          title: "All NCCN Guidelines",
          description: "Select the guideline that best matches your condition",
        },
      },
      analysis: {
        inProgressTitle: "Análisis en curso",
        inProgressDescriptionFallback: "Estamos procesando tu análisis...",
        reportTitle: "Informe Estratégico 360°",
        reportDescriptionTemplate: "{guideline} • {time}",
        rerunButton: "🔄 Volver a analizar",
        tabs: {
          overview: "Visión general",
          diagnosis: "Diagnóstico",
          treatment: "Tratamiento",
          toxicity: "Seguridad",
          holistic: "Estilo de vida",
          questions: "Preguntas clave",
        },
        legacyBannerTitle: "Formato de análisis antiguo",
        legacyBannerDescription:
          'Este análisis usa un formato anterior. Haz clic en "Volver a analizar" para obtener el nuevo Informe Estratégico 360°, mucho más completo y detallado.',
        legacyBannerUpgradeButton: "Actualizar informe",
      },
      progress: {
        title: "Progreso del análisis",
        stageLabel: "Etapa actual",
        estimatedTime: "Suele tardar entre 30 y 60 segundos.",
        takingLonger: "Está tardando un poco más de lo normal...",
        canLeave:
          "Puedes salir de esta página; el proceso continuará en segundo plano.",
        retryAttemptTemplate: "Intento {current} de {max}",
        stages: {
          queued: {
            title: "En cola",
            description: "Tu análisis comenzará en breve...",
          },
          preparing: {
            title: "Preparando",
            description: "Reuniendo tu contexto y registros médicos...",
          },
          analyzing: {
            title: "Analizando",
            description: "Comparando tu plan con las guías NCCN...",
          },
          completed: {
            title: "¡Listo!",
            description: "Tu Informe Estratégico 360° está disponible.",
          },
          failed: {
            title: "Error",
            description: "No se pudo completar. Por favor, inténtalo de nuevo.",
          },
        },
        errors: {
          generic:
            "El análisis falló. Inténtalo de nuevo o contacta a soporte.",
        },
      },
    },
    secondOpinionPage: {
      title: "Segunda Opinión Independiente",
      description:
        "Solicita una revisión objetiva basada en NCCN. Analizaremos la certeza de tu diagnóstico, identificaremos posibles brechas en el tratamiento y te propondremos los siguientes pasos específicos para tu caso.",
      emptyTitle: "Primero necesitamos un análisis de guías",
      emptyDescription:
        "Para poder generar una segunda opinión, primero debes ejecutar un análisis de guías clínicas.",
      section: {
        latestAnalysisTemplate: "Último análisis: {time}",
        currentPlanDescription:
          "Usamos automáticamente tu contexto médico más reciente; no es necesario seleccionar una guía.",
        latestRecordsTitle:
          "Usando tus registros más recientes; no se requiere análisis previo.",
        latestRecordsSubtitle:
          "Vinculado automáticamente a tus registros más recientes.",
        viewDefaultQuestions: "Ver preguntas predeterminadas",
        cardTitle: "Segunda Opinión Independiente",
        noReportData: "Datos del informe no disponibles.",
        inProgressTitle: "Generando segunda opinión",
        inProgressDescriptionFallback: "Estamos procesando tu solicitud...",
        summaryHeading: "Resumen ejecutivo",
        defaultQuestionsHeading: "Análisis clínico estándar",
        defaultQuestionsIntro:
          "Nuestra evaluación integral cubre automáticamente los siguientes puntos:",
        defaultQuestionsItems: {
          diagnostic: {
            title: "Certeza diagnóstica:",
            description:
              "¿Existen dudas sobre el diagnóstico o pruebas adicionales que deberían realizarse para confirmarlo?",
          },
          treatment: {
            title: "Alineación del tratamiento:",
            description:
              "¿El plan actual sigue las recomendaciones más recientes de la NCCN y la evidencia clínica disponible?",
          },
          alternatives: {
            title: "Alternativas terapéuticas:",
            description:
              "¿Hay otras opciones recomendadas por las guías o ensayos clínicos que merezca la pena explorar?",
          },
          biomarkers: {
            title: "Oportunidades por biomarcadores:",
            description:
              "Basándonos en tus biomarcadores, ¿existen terapias dirigidas o enfoques de medicina de precisión aplicables?",
          },
          gaps: {
            title: "Brechas críticas:",
            description:
              "¿Qué información falta o qué pasos importantes se han omitido y deben abordarse?",
          },
        },
      },
      tabs: {
        overview: "Resumen",
        diagnosis: "Diagnóstico",
        treatment: "Tratamiento",
        critical: "Crítico",
        actions: "Acciones",
        candid: "Franco",
      },
      credits: {
        reserveError:
          "Añade créditos para continuar. No pudimos reservar créditos para esta solicitud.",
        creditsRequiredTitle: "Créditos requeridos",
        notEnoughCredits:
          "No hay suficientes créditos. Cada análisis cuesta {credits} créditos.",
        couldNotReserve:
          "No pudimos reservar créditos para esta solicitud. Añade créditos e inténtalo de nuevo.",
        availableBalance: "{balance} crédito{s} disponible(s)",
        freeTrialRemaining:
          "Quedan {remaining} ejecución{s_runs} gratuita(s) ({total} crédito{s_credits} de prueba gratuita)",
        purchaseButton: "Comprar créditos",
      },
      form: {
        summaryToggleLabel: "Añadir una pregunta específica (opcional)",
        questionLabel: "Tu pregunta",
        counterTemplate: "{count} / 500 caracteres",
        placeholder:
          "Ej: ¿Deberíamos considerar cambiar a una terapia combinada dados los resultados recientes de la imagen?",
        helper:
          "Esta pregunta se responderá además del análisis clínico estándar.",
        submitLabel: "Solicitar Segunda Opinión",
        submitQueuedLabel: "En cola",
        queuedHelper:
          "Te notificaremos cuando el informe esté listo (generalmente en 2-5 minutos).",
      },
      list: {
        noOpinionYet:
          "Aún no has solicitado una segunda opinión para esta guía.",
      },
      toasts: {
        queuedTitle: "Solicitud recibida",
        queuedDescriptionTemplate:
          "La segunda opinión para {guideline} estará lista en unos minutos.",
        errorTitle: "Error al solicitar",
        paymentRequired:
          "Necesitas créditos para solicitar una segunda opinión.",
      },
      jobs: {
        title: "Solicitudes recientes",
        description:
          "Historial de tus últimas 10 solicitudes de segunda opinión.",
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
        title: "Procesando Segunda Opinión",
        stageLabel: "Etapa",
        estimatedTime: "Tiempo estimado: 1-2 minutos.",
        takingLonger:
          "Está tardando un poco más de lo habitual. Gracias por tu paciencia...",
        canLeave:
          "Puedes salir de esta página; te avisaremos cuando esté listo.",
        retryAttemptTemplate: "Reintento {current} de {max}",
        unknownGuideline: "Análisis de guía",
        stages: {
          queued: {
            title: "En cola",
            description: "Tu análisis comenzará en breve...",
          },
          loadingAnalysis: {
            title: "Cargando contexto",
            description: "Recuperando análisis previos y datos del paciente...",
          },
          generatingOpinion: {
            title: "Generando opinión",
            description:
              "Evaluando el plan de tratamiento y redactando el informe clínico...",
          },
          completed: {
            title: "¡Listo!",
            description: "Tu informe de segunda opinión ya está disponible.",
          },
          failed: {
            title: "Error",
            description:
              "No se pudo completar el análisis. Por favor, inténtalo de nuevo.",
          },
        },
        errors: {
          generic:
            "Ocurrió un error. Inténtalo de nuevo o contacta a soporte si el problema persiste.",
        },
      },
    },
    marketplace: {
      breadcrumb: "Mercado de Datos",
      pageTitle: "Mercado de Contribución de Datos",
      pageDescriptionTemplate:
        "{name}, con Polaris puedes participar en investigación médica bajo tus propios términos. Explora campañas, decide qué compartir y gestiona tus recompensas en un solo lugar.",
      summaryCards: {
        earnings: {
          title: "Ganancias totales",
          helper:
            "Total de recompensas obtenidas por tu participación en campañas.",
        },
        consents: {
          title: "Consentimientos activos",
          valueTemplate: "{active} / {total}",
          helper:
            "Campañas a las que has decidido contribuir con tus datos anonimizados.",
          activeLabel: "Activos",
        },
        privacy: {
          title: "Tu privacidad es lo primero",
          helper:
            "Mantenemos los más altos estándares de seguridad y privacidad.",
          bullets: {
            encrypt: "Datos encriptados y enlaces de descarga seguros.",
            audit:
              "Registro detallado de cada consentimiento, pago y exportación.",
            revoke:
              "Si cambias de opinión, la revocación es instantánea para todos los socios.",
          },
        },
      },
      empty: {
        title: "No hay campañas disponibles por el momento",
        description:
          "A medida que Polaris estructure más datos de tu perfil, te mostraremos campañas de investigación para las que seas elegible.",
        cta: "Revisar mis documentos",
      },
      header: {
        matches: "{count} oportunidades activas",
      },
      safety: {
        title: "Seguridad en 3 niveles",
        bullets: {
          consent: "Tú tienes el control total sobre qué compartes.",
          payout: "Transparencia absoluta en los pagos.",
          exports: "Historial completo y auditable de tus datos.",
        },
      },
      protection: {
        title: "Protección de datos",
        description:
          "Cada campaña detalla claramente quién investiga, la recompensa, qué datos necesita y cómo se procesarán. Puedes retirar tu permiso al instante. Te notificaremos sobre tus pagos en cuanto se procesen.",
        badges: {
          consentLogged: "Consentimiento registrado",
          payoutTracked: "Pago rastreado",
          exportAudited: "Exportación auditada",
        },
        assistant: {
          button: "Preguntar al Asistente sobre el consentimiento",
          toastTitle: "¿Dudas?",
          toastDescription:
            "El asistente puede ayudarte a entender mejor los términos o redactar preguntas para los investigadores.",
        },
      },
      cohortMatches: {
        title: "Oportunidades coincidentes",
        description:
          "Analizamos tu perfil cada noche para encontrar nuevas oportunidades. Revisa estas coincidencias antes de decidir participar.",
        empty:
          "Aún no hay coincidencias. Sube más registros médicos o vuelve a consultar mañana.",
        table: {
          campaign: "Campaña",
          reason: "Motivo",
          matchedAt: "Fecha de coincidencia",
        },
        unknownCampaign: "Campaña no identificada",
        reasonFallback: "Cumples con los criterios del estudio",
      },
      campaigns: {
        title: "Campañas disponibles",
        description:
          "Explora los estudios para los que eres elegible y decide si quieres participar.",
        organizationFallback: "Investigación independiente",
        badge: {
          consented: "Participando",
          review: "Revisar",
        },
        rewardLabel: "Recompensa: {amount}",
      },
      consent: {
        title: "Gestión de Consentimiento",
        description:
          "Otorga, revisa o retira tu permiso para esta campaña. Tus decisiones se aplican de inmediato.",
        toggleLabel:
          "Autorizar a Polaris a compartir datos anonimizados para este estudio.",
        toggleHelper:
          "Puedes cancelar tu participación en cualquier momento. Esto detendrá futuras exportaciones y pagos pendientes.",
        emptyState:
          "Selecciona una campaña para ver los detalles y gestionar tu participación.",
        status: {
          pending: "Pendiente de revisión",
          active: "Participación activa",
          revoked: "Participación cancelada",
        },
        revocationDialog: {
          title: "Cancelar participación",
          description:
            "Por favor, indícanos por qué deseas retirarte. Esta información nos ayuda a mejorar y queda registrada por motivos de cumplimiento.",
          reasonLabel: "Motivo (opcional)",
          reasonPlaceholder: "Comparte la razón de tu decisión...",
          recentReferences: "Pagos recientes",
          noReferences:
            "No hay pagos recientes. Puedes cancelar tu participación inmediatamente.",
          cancel: "Volver",
          submit: "Confirmar cancelación",
          submitting: "Procesando...",
        },
        rewardLedger: {
          title: "Historial de Recompensas",
          empty:
            "Aún no hay pagos registrados. Aparecerán aquí a medida que se procesen.",
          table: {
            amount: "Importe",
            type: "Tipo",
            status: "Estado",
            notes: "Notas",
          },
        },
        exports: {
          title: "Registro de Transparencia",
          empty:
            "Aún no se han compartido datos. Cuando ocurra, verás los detalles aquí.",
          caption: "Historial de datos compartidos para esta campaña",
          table: {
            exported: "Fecha",
            dataTypes: "Datos compartidos",
            records: "Registros",
            paymentStatus: "Estado del pago",
            reference: "Referencia",
            download: "Descargar copia",
          },
          actions: {
            generate: "Generar reporte",
            generating: "Procesando...",
            download: "Descargar",
            downloadAria: "Descargar reporte en formato {format}",
            expired: "Enlace caducado",
            unavailable: "No disponible",
            expiresLabel: "Expira el {date}",
          },
        },
        batches: {
          title: "Lotes de Pagos",
          description: "Detalle de los lotes de pago procesados por Polaris.",
          caption: "Lotes de pago recientes enviados",
          table: {
            batch: "Lote",
            processor: "Procesador",
            items: "Ítems",
            submitted: "Enviado",
            status: "Estado",
          },
        },
        payoutReferences: {
          title: "Referencias de Pago",
          description:
            "Aquí encontrarás los recibos y referencias de tus pagos procesados.",
          copied: "Referencia copiada.",
          copiedBadge: "Copiado",
          copyLabel: "Copiar referencia {reference}",
          copyError: "Error al copiar. Inténtalo de nuevo.",
        },
      },
      tips: {
        title: "Consejos útiles",
        description: "Información clave para gestionar tu participación.",
        entries: {
          reviewConsent: {
            title: "Lee los documentos",
            description:
              "Cada campaña tiene un documento de consentimiento legal. Polaris guarda todas las versiones para tu seguridad.",
          },
          trackPayouts: {
            title: "Sigue tus pagos",
            description:
              "Te notificaremos cuando un pago pase de pendiente a enviado.",
          },
          controlExports: {
            title: "Control total",
            description:
              "Puedes descargar un historial de lo que has compartido o cancelar tu participación cuando quieras.",
          },
        },
      },
    },
    biomarkers: {
      metaTitle: "Seguimiento de biomarcadores",
      breadcrumb: "Biomarcadores",
      pageTitle: "Seguimiento de biomarcadores",
      pageDescription:
        "Tus resultados de laboratorio se extraen automáticamente de los documentos que subes. Aquí puedes ver tendencias, comparar valores con rangos de referencia y recibir alertas. También puedes añadir resultados manualmente.",
      header: {
        showingTemplate:
          "Mostrando {biomarkers} biomarcador(es) · {readings} lecturas en total · {flagged} fuera de rango",
        toggleAll: "Ver todos",
        toggleFlaggedOnly: "Solo fuera de rango",
      },
      empty:
        "No hay resultados con este filtro. Sube documentos recientes para poblar esta tabla automáticamente o añade una lectura manualmente.",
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
        trendAria: "Tendencia para {biomarker}",
        latestValue: "Último valor",
        referenceRange: "Rango de referencia",
        date: "Fecha",
        status: "Estado",
      },
      status: {
        noRange: "Sin rango definido",
        noRangeHelper: "No se proporcionó un rango de referencia",
        above: "Alto",
        aboveHelper: "Objetivo ≤ {max}",
        below: "Bajo",
        belowHelper: "Objetivo ≥ {min}",
        within: "Normal",
        withinHelper: "Dentro del objetivo",
        qualitative: "Cualitativo",
        qualitativeHelper: "Resultado no numérico",
      },
      dialog: {
        trigger: "Añadir lectura",
        title: "Añadir lectura de biomarcador",
        description:
          "Registra un nuevo resultado para mantener tus tendencias al día y recibir feedback inmediato sobre cómo se compara con los rangos de referencia.",
        form: {
          biomarkerLabel: "Biomarcador",
          biomarkerPlaceholder: "Ej: CA-125",
          valueLabel: "Valor",
          unitLabel: "Unidad",
          unitPlaceholder: "mg/dL",
          refMinLabel: "Mínimo de referencia",
          refMaxLabel: "Máximo de referencia",
          optionalPlaceholder: "Opcional",
          observedLabel: "Fecha de la prueba",
          saveButton: "Guardar lectura",
          saving: "Guardando...",
          cancel: "Cancelar",
        },
      },
      toasts: {
        saved: "Lectura guardada correctamente.",
        saveError:
          "No pudimos guardar la lectura. Por favor, inténtalo de nuevo.",
        invalid: "Revisa los campos marcados.",
      },
      categories: {
        trendable: {
          title: "Marcadores tumorales y analíticas",
          description:
            "Valores numéricos que permiten seguir una tendencia frente a un rango de referencia.",
        },
        molecular: {
          title: "Hallazgos moleculares y genómicos",
          description:
            "Resultados cualitativos como mutaciones, fusiones o marcadores IHQ.",
        },
        other: {
          title: "Otros biomarcadores",
          description: "Lecturas que no encajan en las categorías anteriores.",
        },
      },
      historyDialog: {
        titleTemplate: "Historial de {biomarker}",
        descriptionTemplate:
          "Visualizando {count} lectura(s) a lo largo del tiempo",
        empty: "No hay datos disponibles",
        close: "Cerrar",
      },
    },
    settings: {
      menu: {
        account: "Mi Cuenta",
        appearance: "Apariencia",
        language: "Idioma",
        connections: "Conexiones",
        notifications: "Notificaciones",
        sessions: "Sesiones activas",
        password: "Contraseña",
      },
      pages: {
        account: {
          title: "Mi Cuenta",
          avatar: "Foto de perfil",
          clickToChange: "Haz clic para actualizar tu foto.",
          nameEmail: "Datos personales",
          currentSignIn: "Sesión actual",
          signedInAs: "Sesión iniciada como {email}",
          deleteAccount: "Eliminar cuenta",
          deleteDescription:
            "Esta acción borrará permanentemente tu cuenta y todos tus datos.",
        },
        appearance: {
          title: "Apariencia",
          description:
            "Personaliza cómo se ve Polaris. Puedes elegir entre modo claro, oscuro o sincronizarlo con tu sistema.",
        },
        language: {
          title: "Idioma",
          description: "Elige el idioma en el que prefieres que te hablemos.",
          hint: "Esto afectará a la interfaz, los resúmenes generados por IA y las notificaciones.",
          save: "Guardar cambios",
          saving: "Guardando...",
        },
        connections: {
          title: "Conexiones",
          description:
            "Gestiona las cuentas de terceros (como Google o GitHub) vinculadas a tu perfil.",
        },
        notifications: {
          title: "Notificaciones",
          description:
            "Personaliza cómo y cuándo quieres recibir actualizaciones sobre tu salud.",
          form: {
            cardTitle: "Preferencias de recordatorios",
            cardDescription:
              "Configura la frecuencia y el horario de tus avisos.",
            enableLabel: "Activar recordatorios",
            enableDescription:
              "Incluye resúmenes diarios, actualizaciones de IA y alertas de nuevos ensayos clínicos.",
            cadenceLabel: "Frecuencia",
            sendTimeLabel: "Hora de envío (UTC)",
            timezoneLabel: "Zona horaria",
            timezoneFootnote:
              "Usaremos esta zona horaria para enviarte las notificaciones en el momento adecuado.",
            channelsLabel: "Canales",
            cadenceOptions: {
              daily: "Diaria",
              weekly: "Semanal",
              monthly: "Mensual",
            },
            channelNames: {
              email: "Correo electrónico",
              sms: "SMS",
              push: "Notificación push",
            },
            save: "Guardar preferencias",
            saving: "Guardando...",
          },
          upcoming: {
            title: "Próximos envíos",
            description:
              "Consulta cuándo recibirás tu próximo recordatorio y el historial reciente.",
            nextReminder: "Siguiente recordatorio",
            disabled: "Los recordatorios están desactivados.",
            recentTitle: "Envíos recientes",
            recentEmpty: "No hay envíos recientes registrados.",
          },
          components: {
            stats: {
              errorTitle: "Error",
              errorDescription: "No pudimos cargar las estadísticas.",
              cards: {
                totalTitle: "Total enviados",
                totalSubtitle: "Histórico completo",
                deliveredTitle: "Entregados",
                deliveredSubtitle: "{rate}% tasa de éxito",
                failedTitle: "Fallidos",
                failedSubtitle: "{rate}% tasa de error",
                pendingTitle: "Pendientes",
                pendingSubtitle: "En cola de envío",
              },
              activity: {
                title: "Actividad reciente",
                description: "Notificaciones enviadas en los últimos 7 días",
                legendDaily: "Por día",
                legendSent: "Enviados",
                legendFailed: "Fallidos",
                emptyTitle: "Sin actividad",
                emptySubtitle: "Aquí verás la actividad de tus notificaciones.",
              },
              quick: {
                title: "Rendimiento",
                description: "Métricas de entrega de correo",
                successRate: "Tasa de entrega",
                avgDaily: "Promedio diario",
                perDaySuffix: "/día",
                systemHealth: "Estado del sistema",
                healthGood: "Óptimo",
                healthNeedsAttention: "Requiere atención",
              },
            },
            history: {
              errorTitle: "Error",
              errorDescription: "No pudimos cargar el historial.",
              headerTitle: "Historial de correos",
              headerDescription:
                "Registro detallado de todas las notificaciones enviadas.",
              totalTemplate: "{count} notificaciones",
              searchPlaceholder: "Buscar...",
              statusPlaceholder: "Filtrar por estado",
              filterAll: "Todos",
              filterSent: "Enviados",
              filterFailed: "Fallidos",
              filterPending: "Pendientes",
              filterCancelled: "Cancelados",
              emptyTitle: "No se encontraron notificaciones",
              emptyAdjustFilters: "Prueba con otros filtros",
              emptyWillAppear:
                "Tus notificaciones aparecerán aquí una vez enviadas.",
              loadMore: "Cargar más",
              item: {
                toPrefix: "Para: ",
                sentTemplate: "Enviado: {date}",
                createdTemplate: "Creado: {date}",
                showMore: "Ver más",
                showLess: "Ver menos",
                idLabel: "ID:",
                errorLabel: "Error:",
                templateLabel: "Plantilla:",
              },
            },
          },
        },
        email: {
          title: "Configuración de correo",
          description: "Elige qué tipo de correos quieres recibir de Polaris.",
          cardTitle: "Preferencias de correo",
          cardDescription: "Ajusta tus suscripciones y frecuencias.",
          save: "Guardar cambios",
          saving: "Guardando...",
          enableLabel: "Recibir correos",
          enableDescription:
            "Permitir que Polaris me envíe notificaciones por correo.",
          frequencyLabel: "Frecuencia",
          frequencyHelp: "¿Con qué frecuencia deseas recibir actualizaciones?",
          digestTimeLabel: "Hora del resumen",
          digestTimeHelp: "¿A qué hora prefieres recibir tu resumen?",
          categoriesLabel: "Categorías",
          categoriesDescription: "Selecciona los temas que te interesan.",
          frequencyOptions: {
            instant: "Inmediata",
            daily: "Diaria",
            weekly: "Semanal",
            never: "Nunca",
          },
          categories: {
            appointments: {
              name: "Citas",
              description: "Recordatorios de tus próximas visitas médicas",
            },
            documents: {
              name: "Documentos",
              description: "Avisos cuando se procesen nuevos documentos",
            },
            messages: {
              name: "Mensajes",
              description: "Alertas de mensajes de tu equipo de apoyo",
            },
            biomarkers: {
              name: "Biomarcadores",
              description:
                "Actualizaciones sobre nuevos resultados y tendencias",
            },
            tasks: {
              name: "Tareas",
              description: "Recordatorios de tus pendientes y fechas límite",
            },
            system: {
              name: "Sistema",
              description: "Avisos importantes sobre tu cuenta y seguridad",
            },
            marketing: {
              name: "Novedades",
              description: "Noticias sobre Polaris, consejos y actualizaciones",
            },
          },
        },
        password: {
          title: "Contraseña",
          changeTitle: "Cambiar contraseña",
          changeDescription: "Actualiza tu contraseña actual por una nueva.",
          resetTitle: "Restablecer contraseña",
          resetDescription:
            "Si olvidaste tu contraseña o ingresaste con una cuenta social (Google, GitHub), puedes crear una contraseña aquí.",
          resetCta: "Crear o restablecer contraseña ↗",
        },
        sessions: {
          title: "Sesiones activas",
          description:
            "Revisa los dispositivos donde has iniciado sesión. Si ves algo sospechoso, puedes cerrar sesión en otros dispositivos y te recomendamos cambiar tu contraseña.",
        },
      },
    },
  },
};
