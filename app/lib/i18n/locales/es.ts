import { trialProgressCopy } from "../trial-progress-copy";
import type { TranslationDictionary } from "../types";
import { esAttention, esUserNav } from "../workspace-copy/es";

export const es: TranslationDictionary = {
  attention: esAttention,
  languageName: "Español",
  common: {
    home: "Inicio",
    accessibility: {
      skipToMainContent: "Ir al contenido principal",
    },
    aiFallbacks: {
      guidelineKeywordOverlap:
        "Recomendación de respaldo basada en la coincidencia de palabras clave del resumen del paciente.",
      guidelineRelevanceUnknown:
        "No es posible determinar la relevancia a partir del resumen del paciente.",
      manualReviewRequired: "Se requiere revisión manual.",
      manualReviewRequiredTemplate: "Se requiere revisión manual: {reasons}",
      eligibilityUnavailable:
        "No es posible evaluar la elegibilidad automáticamente.",
      rationaleUnavailable: "No se proporcionó ninguna justificación.",
      trialSiteVerificationTemplate:
        "El centro del ensayo debe verificar: {criterion}",
    },
    labels: {
      patient: "Paciente",
      you: "Tú",
      features: "Funcionalidades",
      security: "Seguridad",
    },
    reports: {
      tagline:
        "Confidencial • Generado por IA • No constituye asesoramiento médico",
      anonymousPatient: "Anónimo",
      url: "https://polaris.dpath.ai",
      fields: {
        patient: "Paciente",
        generated: "Generado",
        reference: "Referencia",
        guideline: "Guía",
        language: "Idioma",
        model: "Modelo",
        citations: "Citas",
        trials: "Ensayos clínicos",
        status: "Estado",
        agent: "Agente",
        assessment: "Evaluación",
        complianceScore: "Puntuación de cumplimiento",
        overallConfidence: "Confianza general",
      },
      markdown: {
        disclaimer:
          "**DESCARGO DE RESPONSABILIDAD:** Este informe fue generado por Polaris AI. Es solo para fines informativos y no constituye asesoramiento médico, diagnóstico ni tratamiento. Consulte siempre a un profesional de la salud calificado.",
      },
      medicalDisclaimer: {
        label: "DESCARGO DE RESPONSABILIDAD MÉDICA:",
        text: "Este informe ha sido generado por un sistema de inteligencia artificial (Polaris) y está destinado únicamente a fines informativos y educativos. No constituye asesoramiento médico, diagnóstico ni tratamiento. El contenido aquí proporcionado no debe utilizarse como sustituto del asesoramiento, diagnóstico o tratamiento médico profesional. Consulte siempre a su médico u otro profesional de la salud calificado ante cualquier pregunta que tenga sobre una condición médica. Nunca ignore el asesoramiento médico profesional ni retrase la búsqueda de atención médica por algo que haya leído en este informe.",
      },
    },
    sources: {
      clinicalTrialsGov: "ClinicalTrials.gov",
      nccn: "NCCN",
    },
    roles: {
      patient: "Paciente o familiar",
      caregiver_support: "Equipo de cuidadores",
      caregiver_family_doctor: "Médico de cabecera",
      caregiver_oncologist: "Oncólogo",
      apply_as_clinician: "Solicitar acceso como profesional clínico",
      admin: "Administrador",
    },
    recommendations: {
      avoid: "Evitar",
      use_with_caution: "Usar con precaución",
      acceptable: "Aceptable",
    },
    actions: {
      contactSupport: "Contactar con soporte",
      signIn: "Iniciar sesión",
      signUp: "Crear cuenta",
      getStarted: "Comenzar gratis",
      startFreeToday: "Empieza gratis hoy",
      seeHowItWorks: "Descubre cómo funciona",
      signOut: "Cerrar sesión",
      save: "Guardar",
      cancel: "Cancelar",
      delete: "Eliminar",
      deleteConfirmation:
        "¿Estás seguro de que quieres eliminar este elemento?",
      edit: "Editar",
      view: "Ver",
      download: "Descargar",
      upload: "Subir",
      search: "Buscar",
      filter: "Filtrar",
      sort: "Ordenar",
      addFilter: "Agregar filtro",
      export: "Exportar",
      remove: "Quitar",
      clear: "Limpiar",
      more: "Más",
      close: "Cerrar",
      confirm: "Confirmar",
      submit: "Enviar",
      continue: "Continuar",
      back: "Atrás",
      backToHome: "Volver a inicio",
      goHome: "Ir al inicio",
      reloadPage: "Recargar página",
      scrollToTop: "Ir arriba",
      scrollToBottom: "Ir abajo",
    },
    reportPdfActions: {
      downloadPdf: "Descargar PDF",
      emailReport: "Enviar informe por correo",
      printFallback: "Imprimir",
      generatingPdf: "Generando PDF...",
      pdfUnavailable: "PDF no disponible",
      menuAriaLabel: "Acciones del informe",
      emailDialog: {
        title: "Enviar PDF del informe por correo",
        description:
          "Envíe una copia segura de este informe en PDF a una dirección de correo electrónico.",
        emailLabel: "Correo del destinatario",
        emailPlaceholder: "doctor@example.com",
        cancel: "Cancelar",
        send: "Enviar correo",
        sending: "Enviando...",
        success: "Correo del informe en cola con éxito.",
        errors: {
          invalidEmail: "Por favor, introduzca una dirección de correo válida.",
          rateLimited:
            "Demasiadas solicitudes de correo para este informe. Por favor, inténtelo de nuevo más tarde.",
          reportNotFound: "Informe no encontrado.",
          pdfGenerating:
            "El PDF todavía se está generando. Por favor, espere y vuelva a intentarlo pronto.",
          pdfUnavailable: "El PDF no está disponible para este informe.",
          queueUnavailable:
            "La entrega por correo no está disponible temporalmente. Por favor, inténtelo de nuevo más tarde.",
          generic: "No se puede enviar el informe por correo en este momento.",
        },
      },
    },
    a11y: {
      breadcrumb: "Ruta de navegación",
      analysisProgress: "Progreso del análisis",
      secondOpinionAnalysisProgress: "Progreso del análisis de segunda opinión",
    },
    languageSwitcher: {
      label: "Idioma",
      placeholder: "Selecciona un idioma",
    },
    localeAvailability: {
      title: "Disponibilidad de idiomas",
      unavailableTemplate:
        "{language} está guardado como su preferencia, pero aún no está disponible. Polaris mostrará la experiencia completa en inglés hasta que se revisen sus traducciones.",
      unsupportedTemplate:
        'El idioma solicitado "{language}" no es compatible. Polaris mostrará la experiencia completa en inglés.',
      dictionaryLoadFailed:
        "No se pudo cargar el idioma seleccionado. Polaris mostrará la experiencia completa en inglés y ha registrado el error.",
      emailNoticeTemplate:
        "Su preferencia de idioma guardada es {language}. Este mensaje está en inglés porque dicha configuración regional aún no está disponible.",
      pdfOriginalArtifactNoticeTemplate:
        "Se solicitó {language}, pero dicha configuración regional aún no está disponible. Las etiquetas del contenedor están en inglés. El cuerpo del informe a continuación es el archivo original guardado y no se ha traducido.",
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
      tagline: "Empoderando a los pacientes",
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
    fileUpload: {
      errors: {
        invalidTypeTemplate: 'El archivo "{file}" no es un tipo aceptado.',
        maxFilesTemplate: "Solo puedes subir un máximo de {maxFiles} archivos.",
        someFilesTooLargeTemplate:
          "Algunos archivos exceden el tamaño máximo de {maxSize}.",
        fileTooLargeTemplateSingle:
          "El archivo excede el tamaño máximo de {maxSize}.",
      },
    },
    aiTipBadge: {
      label: "Consejo de Polaris",
    },
    status: {
      loading: "Cargando…",
      loadingIndicator: "Cargando…",
      saving: "Guardando…",
      deleting: "Eliminando…",
      signingOut: "Cerrando sesión…",
      processing: "Procesando…",
      reprocessing: "Reprocesando…",
      updating: "Actualizando…",
      creating: "Creando…",
      success: "Éxito",
      error: "Error",
      warning: "Advertencia",
      info: "Información",
      pending: "Pendiente",
      ready: "Listo",
      failed: "Fallido",
      archived: "Archivado",
      open: "Abierto",
      snoozed: "Pospuesto",
      cleared: "Borrado",
    },
    priorities: {
      low: "Baja",
      normal: "Normal",
      standard: "Estándar",
      medium: "Media",
      high: "Alta",
      urgent: "Urgente",
      critical: "Crítica",
    },
    messages: {
      pleaseTryAgain: "Por favor, inténtalo de nuevo",
      noResultsFound: "No se encontraron resultados",
      invalidRequest: "Solicitud inválida",
      failedToLoadImage: "No se pudo cargar la imagen",
      unknown: "Desconocido",
      unauthorized: "No autorizado",
      forbidden: "Prohibido",
      profileIncomplete: "Perfil incompleto",
      tooManyRequests: "Demasiadas solicitudes",
      internalServerError: "Error interno del servidor",
      methodNotAllowed: "Método no permitido",
      invalidJsonPayload: "Carga útil JSON inválida",
      invalidJsonBody: "Cuerpo JSON inválido",
      templateRequired: "Se requiere una plantilla",
      patientIdRequired: "Se requiere el ID del paciente.",
      validationFailed: "La validación falló",
      invalidIntent: "Intención inválida",
      invalidAction: "Acción inválida.",
      invalidColorScheme: "Esquema de color inválido",
      invalidTextSize: "Preferencia de tamaño de texto no válida",
    },
    trialAssessmentApiErrors: {
      patientIdentifierRequired: "Se requiere el identificador del paciente",
      assessmentIdentifierRequired:
        "Se requiere el identificador de la evaluación",
      methodNotAllowed: "Método no permitido",
      applicationJsonRequired: "Se requiere una solicitud application/json",
      invalidGenerationInput:
        "Datos de entrada no válidos para la generación de la evaluación",
      assessmentAlreadyExists: "La evaluación ya existe",
      clinicianAuthorizationRequired: "Se requiere la autorización del médico",
      dispositionFieldsRequired:
        "Se requieren la disposición, el motivo y la clave de idempotencia",
      validCorrectionRequired:
        "Se requiere una carga útil de corrección válida",
    },
    pageFeedback: {
      ariaLabel: "Comentarios de la página",
      title: "¿Fue útil?",
      description:
        "Tus comentarios nos ayudan a mejorar Polaris. Por favor, evita compartir datos médicos personales.",
      thanks: "Gracias — esto nos ayuda a mejorar.",
      reasonPrompt: "¿Cuál fue el problema?",
      actions: {
        yes: "Sí",
        no: "No",
        skip: "Omitir",
      },
      reasons: {
        notSureNext: "No sé qué hacer después",
        tooConfusing: "Confuso",
        tooTechnical: "Demasiado técnico",
        missingInfo: "Falta información",
        bug: "Algo no funcionó",
        other: "Otro",
      },
    },
    auditLog: {
      descriptions: {
        viewedWorkspace: "Vio el espacio de trabajo del paciente",
        viewedSummary: "Vio el resumen del paciente",
        viewedDocumentsTab: "Vio la pestaña de documentos",
        viewedMessagesTab: "Vio la pestaña de mensajes",
        viewedTasksTab: "Vio la pestaña de tareas",
        viewedAccessTab: "Vio la pestaña de acceso",
        viewedDocument: "Vio el documento",
        viewedDocumentWithTitle: "Vio el documento: {title}",
        uploadedDocument: "Subió un documento",
        uploadedDocumentWithTitle: "Subió un documento: {title}",
        approvedExtraction: "Aprobó la extracción de IA",
        approvedExtractionWithTitle: "Aprobó la extracción de IA para: {title}",
        sentMessage: "Envió un mensaje",
        markedMessagesRead: "Marcó los mensajes como leídos",
        markedMessagesReadWithCount: "Marcó {count} mensajes como leídos",
        createdTask: "Creó una tarea",
        createdTaskWithTitle: "Creó una tarea: {title}",
        updatedTask: "Actualizó la tarea",
        updatedTaskWithTitle: "Actualizó la tarea: {title}",
        updatedTaskFieldWithTitle: "Actualizó {field} de la tarea: {title}",
        movedTask: "Movió una tarea",
        movedTaskWithDetails: 'Movió la tarea "{title}" de {from} a {to}',
        changedAccessWithLevels: "Cambió el acceso de {prev} a {newLevel}",
        updatedPermissions: "Actualizó los permisos",
        requestedManageAccess: "Solicitó acceso de gestión",
        approvedManageAccessRequest: "Aprobó la solicitud de acceso de gestión",
        deniedManageAccessRequest: "Rechazó la solicitud de acceso de gestión",
        adjustedCredits: "Ajustó los créditos",
        adjustedCreditsWithAmount: "Ajustó los créditos en {amount}",
      },
      csvHeaders: {
        id: "ID",
        timestamp: "Marca de tiempo",
        actorName: "Nombre del actor",
        actorEmail: "Correo del actor",
        actorRole: "Rol del actor",
        patientName: "Nombre del paciente",
        patientEmail: "Correo del paciente",
        action: "Acción",
        resourceType: "Tipo de recurso",
        resourceId: "ID del recurso",
        description: "Descripción",
      },
    },
    patientContextSnapshot: {
      headings: {
        snapshot: "# Instantánea del contexto del paciente",
        patientDemographics: "## Datos demográficos del paciente",
        clinicalEntities: "## Entidades clínicas (de los documentos)",
        documentSummaries: "## Resúmenes de documentos",
        selfReports: "## Autorreportes",
        labResults: "## Resultados de laboratorio",
        cancerBiomarkers: "## Biomarcadores oncológicos",
        biomarkers: "## Biomarcadores",
        timeline: "## Línea de tiempo",
        careTasks: "## Tareas de cuidado",
        patientQuestions: "## Preguntas del paciente",
      },
      tables: {
        selfReports: {
          headers: {
            date: "Fecha",
            category: "Categoría",
            symptom: "Síntoma",
            severity: "Gravedad",
            notes: "Notas",
          },
        },
        biomarkers: {
          headers: {
            biomarker: "Biomarcador",
            value: "Valor",
            range: "Rango",
            flagged: "Marcado",
            observed: "Observado",
          },
        },
        labResults: {
          headers: {
            test: "Prueba",
            value: "Valor",
            range: "Rango",
            category: "Categoría",
            relevance: "Relevancia",
            flagged: "Marcado",
            observed: "Observado",
          },
        },
        timeline: {
          headers: {
            date: "Fecha",
            type: "Tipo",
            title: "Título",
            description: "Descripción",
          },
        },
        careTasks: {
          headers: {
            status: "Estado",
            category: "Categoría",
            priority: "Prioridad",
            title: "Título",
            due: "Vence",
          },
        },
      },
      defaults: {
        notReported: "No reportado",
        unknown: "desconocido",
        unknownDate: "una fecha desconocida",
        symptomCategory: "síntoma",
        unknownBiomarker: "Biomarcador desconocido",
        yes: "sí",
        no: "no",
        eventType: "evento",
        untitledEvent: "Evento sin título",
        done: "hecho",
        open: "abierto",
        other: "otro",
        normalPriority: "normal",
        untitledTask: "Tarea sin título",
        dash: "—",
        recent: "reciente",
        sourceChat: "chat del asistente",
        sourceDeepSearch: "búsqueda profunda",
        lowConfidenceUploadDateTemplate:
          "Fecha desconocida (guardada con la fecha de carga {date} para revisión)",
      },
      profile: {
        primaryDiagnosis: "Diagnóstico principal",
        stage: "Estadio",
        dateOfBirth: "Fecha de nacimiento",
        careFacility: "Centro de atención",
        oncologyLead: "Oncólogo principal",
      },
      entities: {
        diagnoses: "Diagnósticos",
        treatments: "Tratamientos",
        medications: "Medicamentos",
      },
      labels: {
        clinicalImplications: "Implicaciones clínicas",
      },
      documentSummaryUnavailableTemplate:
        "El resumen aún no está disponible para el documento {id}",
      updatedTemplate: " _(actualizado {date})_",
    },
    tables: {
      defaults: {
        notReported: "No reportado",
        untitledSource: "Fuente sin título",
      },
      biomarkers: {
        headers: {
          observed: "Observado",
        },
      },
    },
    shortcuts: {
      heading: "Atajos de teclado",
      descriptions: {
        goToDashboard: "Ir a inicio",
        goToDocuments: "Ir a documentos",
        goToMessages: "Ir a mensajes",
        goToSettings: "Ir a ajustes",
        search: "Buscar",
        newDocument: "Nuevo documento",
        toggleTheme: "Cambiar tema",
        showHelp: "Mostrar ayuda",
        formSubmit: "Enviar formulario",
        formCancel: "Cancelar",
        formReset: "Restablecer formulario",
        table: {
          next: "Fila siguiente",
          previous: "Fila anterior",
          first: "Primera fila",
          last: "Última fila",
          select: "Seleccionar fila",
          open: "Abrir fila",
        },
      },
    },
    pagination: {
      ariaLabel: "Paginación",
      pageOfTemplate: "Página {page} de {total}",
      previous: "Anterior",
      next: "Siguiente",
      goToPrevious: "Ir a la página anterior",
      goToNext: "Ir a la página siguiente",
      morePages: "Más páginas",
    },
    sidebar: {
      title: "Barra lateral",
      mobileDescription: "Muestra la barra lateral móvil.",
      toggleLabel: "Alternar barra lateral",
    },
    workspace: {
      viewModeLegend: "Modo de vista del espacio de trabajo",
    },
    reportViewMode: {
      legend: "Modo de vista del informe",
      modes: {
        simple: {
          label: "En palabras sencillas",
          description: "Resumen y próximos pasos",
        },
        clinical: {
          label: "Detalles clínicos",
          description: "Informe completo y detalles técnicos",
        },
      },
    },
    analysisReportWorkspace: {
      simpleView: "Vista sencilla",
      clinicalView: "Detalle clínico",
      overview: "Resumen",
      bottomLine: "Conclusión principal",
      keyFindings: "Hallazgos clave",
      priority: "Prioridad",
      certainty: "Certeza",
      urgentDiscussion: "Temas urgentes para conversar",
      dataCompleteness: "Integridad de los datos",
      limitations: "Limitaciones",
      evidence: "Evidencia y fuentes",
      gaps: "Datos faltantes",
      discussionItems: "Preguntas y acciones",
      provenance: "Procedencia",
      generated: "Generado",
      engine: "Motor",
      promptVersion: "Versión de instrucciones",
      schemaVersion: "Versión del esquema",
      inputSnapshot: "Instantánea de entrada",
      current: "Informe actual",
      outdated: "Informe desactualizado",
      unsupported: "Versión de informe no compatible",
      newerData: "Hay datos más recientes del paciente",
      upgradeTitle: "Este informe usa un formato de análisis anterior",
      upgradeDescription:
        "El contenido anterior no se muestra, copia, envía ni exporta aquí. Ejecute la actualización gratuita, única y auditable para crear un informe actual con la última instantánea autorizada.",
      upgradeAction: "Ejecutar actualización gratuita",
      upgradeError:
        "La actualización aún no está lista. Inténtalo de nuevo en breve o contacta con soporte.",
      unsupportedTitle: "Este informe se creó con un formato más reciente",
      unsupportedDescription:
        "El visor actual no puede mostrar esta versión de forma segura.",
      sectionSelector: "Sección del informe",
      openSource: "Abrir detalles de la fuente",
      insufficientEvidence: "Evidencia verificada insuficiente",
    },
    aiDataQuality: {
      title: "Sobre estos resultados",
      description:
        "Una revisión rápida de lo que se usó para crear este informe.",
      fields: {
        updated: "Actualizado",
        records: "Tus registros usados",
        sources: "Fuentes de investigación",
        missing: "Información faltante",
        confidence: "Confianza",
      },
      values: {
        unknown: "Desconocido",
        recordsTemplate: "{count} registros",
        sourcesTemplate: "{count} fuentes",
        missingNone: "Nada señalado",
        missingTemplate: "{count} elementos",
      },
      warnings: {
        newerDataTitle: "Hay información nueva",
        newerDataDescription:
          "Tienes registros más recientes desde que se creó esto. Considera ejecutarlo de nuevo.",
      },
      actions: {
        addRecords: "Agregar más registros",
      },
      caveat:
        "No es asesoramiento médico. La IA puede equivocarse. Usa esto como punto de partida y confírmalo con tu equipo médico.",
    },
    brand: {
      polarisIconAlt: "Icono de Polaris",
      polarisWordmarkAlt: "Logotipo de Polaris",
      google: "Google",
      github: "GitHub",
    },
    form: {
      name: "Nombre",
      email: "Correo electrónico",
      password: "Contraseña",
      confirmPassword: "Confirmar contraseña",
      description: "Descripción",
    },
    search: {
      quickPlaceholder: "Búsqueda rápida…",
      recent: "Reciente",
    },
    commandPalette: {
      title: "Paleta de comandos",
      description: "Busca un comando para ejecutar…",
    },
    assistant: {
      breadcrumb: "Asistente",
      heroTitle: "Espacio de trabajo del asistente de IA",
      heroDescription:
        "Continúa conversaciones, usa sugerencias rápidas y recibe respuestas de IA en tiempo real con reconocimiento inteligente del contexto.",
      sidebar: {
        title: "Conversaciones",
        description: "Retoma un tema anterior o comienza uno nuevo.",
        newChatAria: "Iniciar un nuevo chat",
        empty:
          "Aún no hay conversaciones. Inicia un nuevo chat para comenzar tu recorrido con IA.",
      },
      header: {
        newConversation: "Nueva conversación",
        updatedAgo: "Actualizado {distance}",
        readyFirstMessage: "Listo para tu primer mensaje",
        messagesCount: "{count} mensajes",
      },
      conversation: {
        emptyState: {
          title: "Aún no hay mensajes",
          description: "Inicia una conversación para ver los mensajes aquí",
        },
      },
      input: {
        placeholder:
          "Pide al asistente resúmenes, próximos pasos o seguimientos…",
        placeholderGeneric: "¿Qué te gustaría saber?",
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
          "Pregunta sobre tus documentos, prepárate para tus citas o pide resúmenes para tu equipo de cuidadores. Tu asistente de IA está aquí para ayudarte en cada paso.",
        features: {
          documentAnalysis: "Análisis de documentos",
          visitPreparation: "Preparación para citas",
          healthSummaries: "Resúmenes de salud",
          biomarkerInsights: "Análisis de biomarcadores",
        },
      },
      summaryCard: {
        title: "Resumen del asistente",
        online: "En línea",
        idle: "Inactivo",
        updated: "Actualizado {relative}",
        updatedFallback: "Actualizado hace un momento",
      },
      ui: {
        quickPrompts: "Sugerencias rápidas",
        thinking: "Pensando…",
        thoughtShort: "Pensó durante unos segundos",
        thoughtDuration: "Pensó durante {seconds} segundos",
        usedSourcesTemplate: "Se usaron {count} fuentes",
        send: "Enviar mensaje",
        previousBranch: "Rama anterior",
        nextBranch: "Siguiente rama",
        branchPageTemplate: "{current} de {total}",
      },
      attachments: {
        addPhotosOrFiles: "Añadir fotos o archivos",
        uploadFiles: "Subir archivos",
        imageLabel: "Imagen",
        fileLabel: "Adjunto",
        altFallback: "adjunto",
        removeAttachmentAria: "Eliminar adjunto",
        errors: {
          accept: "Ningún archivo coincide con los tipos permitidos.",
          maxFileSize: "Todos los archivos superan el tamaño máximo.",
          maxFiles: "Demasiados archivos. Algunos no se añadieron.",
        },
      },
    },
  },
  publicUpload: {
    metaTitle: "Subir registros médicos",
    title: "Subir registros médicos",
    subtitle:
      "{caregiverName} te invitó a subir registros a tu espacio de atención de Polaris. Este enlace seguro caduca en un plazo de 24 horas y permite un solo envío.",
    acceptedNotice: "El acuerdo de carga se aplica solo a este envío.",
    paymentRequired:
      "El cuidador debe agregar créditos antes de que se puedan procesar estos registros. Ponte en contacto con esa persona e inténtalo de nuevo más tarde.",
    unavailable: {
      title: "Este enlace de carga no está disponible",
      message:
        "Es posible que el enlace haya caducado, ya se haya usado, se haya revocado o se haya introducido incorrectamente. Pide al cuidador un nuevo enlace de carga.",
    },
    agreement: {
      title: "Acuerdo de carga",
      description:
        "Revisa y acepta antes de subir documentos mediante este enlace.",
      checkboxLabel:
        "Confirmo que tengo autorización para enviar estos documentos y acepto que Polaris pueda almacenarlos y analizarlos solo cuando sea necesario para el espacio de atención de este paciente. Este acuerdo se aplica solo a este envío y no autoriza su uso para investigación ni mejora de modelos.",
      requiredMessage: "Acepta el acuerdo de carga antes de agregar archivos.",
    },
  },
  landing: {
    meta: {
      titleTemplate:
        "{app} | Asistente de salud con IA para pacientes y cuidadores",
      description:
        "Empodera tu recorrido de salud con {app}. Orientación de cuidados, coincidencia con ensayos clínicos, segundas opiniones dirigidas por cuidadores, investigación profunda y apoyo de comité molecular de tumores.",
      keywords:
        "IA en salud, orientación de cuidados, ensayos clínicos, segunda opinión, investigación profunda, comité molecular de tumores, organizador de registros médicos, apoyo al cuidador, Polaris Health",
    },
    hero: {
      badge: "Todo lo que necesitas saber",
      title: "Análisis clínico individualizado impulsado por IA",
      highlight: "Tus decisiones, respaldadas por nuestro apoyo.",
      description:
        "Polaris ayuda a pacientes y familias a organizar historiales, entender la orientación de cuidados, encontrar ensayos clínicos y trabajar con cuidadores que pueden ejecutar revisiones avanzadas como Segunda opinión, Investigación profunda y Comité molecular de tumores.",
      primaryCta: "Empieza tu camino",
      secondaryCta: "Cómo podemos ayudarte",
      trustBadges: [
        "Comienza sin costo",
        "Créditos gratis al unirte",
        "Controles de privacidad y seguridad con opciones transparentes de uso de datos",
        "Contribución opcional a I+D (compensación disponible)",
      ],
    },
    patients: {
      badge: "Para Pacientes y Familias",
      heading:
        "Empieza con las herramientas que los pacientes pueden usar directamente.",
      description:
        "Los pacientes obtienen un camino más claro mediante orientación de cuidados, coincidencia con ensayos clínicos y programas opcionales de contribución a la investigación. Las herramientas clínicas avanzadas siguen disponibles a través de cuidadores invitados.",
      cta: "Inicia tu camino como paciente",
      features: {
        aiCompanion: {
          title: "Orientación de cuidados",
          description:
            "Compara tus registros con rutas de guías basadas en evidencia, ve qué información se utilizó y convierte el resultado en preguntas para tu equipo de atención.",
        },
        supportTeam: {
          title: "Ensayos clínicos",
          description:
            "Encuentra estudios en reclutamiento que puedan ser relevantes para tu diagnóstico, biomarcadores, ubicación e historial de tratamiento; luego revisa con tu médico el panorama de preselección y los criterios que debe verificar el centro del ensayo.",
        },
        documentHub: {
          title: "Contribución a la investigación",
          description:
            "Opta por compartir datos desidentificados con programas de investigación aprobados, controla tu consentimiento y haz seguimiento de la compensación cuando haya una campaña disponible.",
        },
      },
    },
    caregivers: {
      badge: "Herramientas clínicas solo para cuidadores",
      heading:
        "El análisis para cuidadores conecta el plan oncológico con el apoyo diario.",
      description:
        "Familiares, personas de apoyo y cuidadores profesionales pueden revisar el contexto de las guías tumorales NCCN junto con la guía de cuidados de apoyo para cuidadores, y preparar con el paciente preguntas y acciones de cuidado más seguras.",
      cta: "Únete a un equipo de cuidadores",
      features: {
        guidelineAnalysis: {
          title: "Análisis de guías para cuidadores",
          description:
            "Consulta diagnóstico, estadificación, biomarcadores, rutas de tratamiento y cronograma junto con listas de vigilancia basadas en la guía de cuidados, pasos de preparación y preguntas para cuidadores.",
        },
        monitor: {
          title: "Segunda opinión",
          description:
            "Revisa el expediente del paciente, el contexto de las guías y el plan de tratamiento actual para identificar alternativas, detalles pasados por alto y puntos de conversación para el equipo tratante.",
        },
        coordinate: {
          title: "Investigación profunda",
          description:
            "Ejecuta una investigación enfocada sobre una pregunta clínica y recibe una síntesis con fuentes que los cuidadores pueden usar para preparar citas o conversaciones con especialistas.",
        },
        assistant: {
          title: "Comité molecular de tumores",
          description:
            "Combina hallazgos patológicos y genómicos en una revisión estructurada de biomarcadores, terapias, ensayos y evidencia que podrían ser relevantes para el caso.",
        },
        clinicalTrialMatching: {
          title: "Coincidencia con ensayos clínicos",
          description:
            "Compara el diagnóstico, los biomarcadores, la ubicación y el historial de tratamiento del paciente con estudios en reclutamiento; luego revisa con el equipo clínico la relevancia clínica, el panorama de preselección y los criterios que debe verificar el centro del ensayo.",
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
            "Registrarse como paciente o miembro del equipo de cuidadores es rápido y fácil: te tomará menos de dos minutos.",
        },
        connect: {
          step: "2",
          title: "Conecta tu círculo de cuidado",
          description:
            "Como paciente, puedes invitar a familiares, amigos o miembros del equipo de cuidadores a tu círculo. El equipo de cuidadores solo debe aceptar la invitación para conectarse.",
        },
        manage: {
          step: "3",
          title: "Gestionen juntos el camino hacia la salud",
          description:
            "Suban documentos, registren síntomas, envíen mensajes seguros y reciban información útil impulsada por la IA.",
        },
      },
    },
    cta: {
      heading: "Empieza hoy a organizar tu recorrido asistencial.",
      description:
        "Usa Polaris para ordenar registros, preparar preguntas y explorar información sobre ensayos clínicos que deberás verificar con tu equipo asistencial y los centros de los ensayos.",
      primaryCta: "Inicia tu camino gratis",
      secondaryCta: "Inicia sesión en tu cuenta",
      footnote:
        "Gratis para empezar • Sin tarjeta de crédito • Tú tienes el control",
    },
    footer: {
      description:
        "Te ayudamos a ti y a tus seres queridos a organizar información de salud, preparar preguntas y coordinar el seguimiento con el equipo asistencial.",
      product: {
        title: "Producto",
        links: {
          patients: "Para pacientes y familias",
          support: "Para cuidadores",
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
          help: "Centro de ayuda",
          contact: "Contáctanos",
        },
      },
      legal:
        "© {year} {app}. Polaris es un producto de DPATH PTE. LTD., una empresa de Singapur. Todos los derechos reservados. Este servicio es solo para fines informativos y no sustituye el asesoramiento médico profesional, diagnóstico o tratamiento. Consulta siempre a tu médico u otro profesional de la salud cualificado si tienes preguntas sobre una condición médica.",
    },
  },
  staticPages: {
    about: {
      meta: {
        title: "Acerca de nosotros | {app}",
        description:
          "Conoce Polaris y nuestra misión de empoderar a pacientes y cuidadores con herramientas de gestión de salud impulsadas por IA.",
      },
      hero: {
        title: "Acerca de Polaris",
        description:
          "Empoderando a pacientes y cuidadores para navegar el camino de la salud con confianza.",
      },
      mission: {
        title: "Nuestra misión",
        content:
          "Polaris fue fundada con una misión simple pero poderosa: ayudar a los pacientes y sus seres queridos a tomar el control de su camino de salud. Creemos que todos merecen acceso a herramientas que faciliten la gestión de la información de salud, de manera más organizada y menos abrumadora.",
      },
      story: {
        title: "Nuestra historia",
        content:
          "Nacida de experiencias personales al navegar sistemas de salud complejos, Polaris fue creada para cerrar la brecha entre pacientes, cuidadores y profesionales médicos. Entendemos los desafíos de gestionar expedientes médicos, coordinar la atención y tomar decisiones informadas en momentos difíciles.",
      },
      values: {
        title: "Nuestros valores",
        items: [
          {
            title: "Centrado en el paciente",
            description:
              "Todo lo que construimos comienza con el paciente. Sus necesidades, su privacidad y su bienestar están en el centro de cada decisión que tomamos.",
          },
          {
            title: "La privacidad es lo primero",
            description:
              "Sus datos de salud son sagrados. Empleamos medidas de seguridad líderes en la industria y nunca vendemos ni compartimos su información personal.",
          },
          {
            title: "Innovación accesible",
            description:
              "Aprovechamos la tecnología de IA de vanguardia para que la información de salud compleja sea comprensible y procesable para todos.",
          },
          {
            title: "Soporte compasivo",
            description:
              "Sabemos que la atención médica puede ser abrumadora. Nuestra plataforma está diseñada para reducir el estrés y brindar claridad cuando más lo necesita.",
          },
        ],
      },
      team: {
        title: "Nuestro equipo",
        content:
          "Polaris está construida por un equipo dedicado de profesionales de la salud, ingenieros y diseñadores que comparten la pasión por mejorar los resultados de los pacientes a través de la tecnología.",
      },
      cta: {
        title: "Únete al camino",
        description:
          "Comienza a gestionar tu información de salud con confianza hoy.",
        button: "Comenzar gratis",
      },
    },
    contact: {
      meta: {
        title: "Contáctanos | {app}",
        description:
          "Ponte en contacto con el equipo de Polaris. Estamos aquí para ayudarte con preguntas, comentarios y soporte.",
      },
      hero: {
        title: "Contáctanos",
        description:
          "¿Tienes preguntas o comentarios? Nos encantaría saber de ti.",
      },
      email: {
        title: "Soporte por correo electrónico",
        description: "Para consultas generales y soporte",
        address: "support@polaris.dpath.ai",
      },
      security: {
        title: "Problemas de seguridad",
        description: "Reportar vulnerabilidades de seguridad",
        address: "security@polaris.dpath.ai",
      },
      response: {
        title: "Tiempo de respuesta",
        description:
          "Normalmente respondemos a las consultas dentro de 24 a 48 horas hábiles. Para asuntos urgentes, indícalo en el asunto de tu mensaje.",
      },
      company: {
        title: "Información de la empresa",
        name: "DPATH PTE. LTD.",
        location: "Singapur",
      },
    },
    help: {
      meta: {
        title: "Centro de ayuda | {app}",
        description:
          "Encuentra respuestas a preguntas frecuentes sobre el uso de Polaris para la gestión de expedientes médicos y coordinación de atención.",
      },
      hero: {
        title: "Centro de ayuda",
        description:
          "Encuentra respuestas a preguntas frecuentes y aprende a aprovechar Polaris al máximo.",
      },
      categories: {
        all: "Todos",
        gettingStarted: "Primeros pasos",
        documents: "Documentos y expedientes",
        caregivers: "Cuidadores",
        aiFeatures: "Funciones de IA",
        privacy: "Privacidad y seguridad",
        account: "Gestión de cuenta",
      },
      faqs: [
        {
          category: "gettingStarted",
          question: "¿Qué es Polaris?",
          answer:
            "Polaris es una plataforma de gestión de la salud que ayuda a los pacientes y cuidadores a organizar registros médicos, coordinar la atención y obtener información de los documentos de salud utilizando tecnología de IA.",
        },
        {
          category: "gettingStarted",
          question: "¿Cómo creo una cuenta?",
          answer:
            "Haz clic en 'Comenzar gratis' en nuestra página de inicio, luego regístrate usando tu dirección de correo electrónico o tu cuenta de Google. Deberás verificar tu correo electrónico y completar tu perfil para comenzar.",
        },
        {
          category: "gettingStarted",
          question: "¿Polaris es de uso gratuito?",
          answer:
            "Polaris ofrece un nivel gratuito con funciones esenciales. Las funciones premium y los créditos de análisis de IA adicionales están disponibles a través de nuestros planes de pago.",
        },
        {
          category: "documents",
          question: "¿Qué tipo de documentos puedo subir?",
          answer:
            "Puedes subir varios documentos médicos, incluidos resultados de laboratorio, informes de imágenes, informes de patología, notas clínicas y más. Admitimos PDF, imágenes (JPG, PNG) y formatos de documentos comunes.",
        },
        {
          category: "documents",
          question: "¿Cómo procesa Polaris mi documentación?",
          answer:
            "Nuestra IA analiza tus documentos subidos para extraer información clave como biomarcadores, diagnósticos y detalles del tratamiento. Esta información se organiza en tu cronograma de salud para una fácil referencia.",
        },
        {
          category: "caregivers",
          question: "¿Cómo invito a cuidadores a mi cuenta?",
          answer:
            "Ve a tu panel de control, navega a la sección de Cuidadores y haz clic en 'Invitar cuidador'. Ingresa su dirección de correo electrónico y selecciona su nivel de permiso. Recibirán una invitación para unirse a tu equipo de atención.",
        },
        {
          category: "caregivers",
          question: "¿Qué permisos puedo dar a los cuidadores?",
          answer:
            "Puedes otorgar acceso de solo lectura (para ver tus registros) o acceso de gestión (para subir documentos y gestionar tareas). Tú controlas exactamente lo que cada cuidador puede ver y hacer.",
        },
        {
          category: "aiFeatures",
          question: "¿Qué funciones de IA ofrece Polaris?",
          answer:
            "Polaris utiliza IA para extraer información de documentos, buscar guías clínicas, encontrar ensayos clínicos relevantes, proporcionar segundas opiniones y responder preguntas sobre tus registros de salud a través de nuestro asistente de IA.",
        },
        {
          category: "aiFeatures",
          question: "¿Qué tan preciso es el análisis de la IA?",
          answer:
            "Si bien nuestra IA es altamente capaz, está diseñada para ayudar, no para reemplazar, a los profesionales médicos. Siempre verifica la información generada por la IA con tu proveedor de atención médica y los registros médicos originales.",
        },
        {
          category: "privacy",
          question: "¿Cómo se protegen mis datos de salud?",
          answer:
            "Utilizamos medidas de seguridad líderes en la industria, incluyendo cifrado en reposo y en tránsito, controles de acceso basados en roles y registros de auditoría completos. Tus datos nunca se venden ni se comparten con fines de marketing.",
        },
        {
          category: "privacy",
          question: "¿Quién puede ver mi información de salud?",
          answer:
            "Solo tú y los cuidadores que invites explícitamente pueden acceder a tu información de salud. Tienes control total sobre los permisos y puedes revocar el acceso en cualquier momento.",
        },
        {
          category: "account",
          question: "¿Cómo elimino mi cuenta?",
          answer:
            "Puedes eliminar tu cuenta desde la página de Configuración. Esto eliminará permanentemente tus datos de nuestros sistemas, sujeto a cualquier requisito legal de retención.",
        },
        {
          category: "account",
          question: "¿Puedo exportar mi información?",
          answer:
            "Sí, puedes exportar tus registros y datos de salud desde la página de Configuración. Admitimos varios formatos de exportación para garantizar que siempre tengas acceso a tu información.",
        },
      ],
      contact: {
        title: "¿Aún necesitas ayuda?",
        description:
          "Si no encontraste la respuesta que buscas, nuestro equipo de soporte está aquí para ayudarte.",
        button: "Contactar soporte",
      },
    },
    features: {
      meta: {
        title: "Funcionalidades de la plataforma | {app}",
        description:
          "Explore las funciones avanzadas de gestión de salud de Polaris, desde la extracción de registros con IA hasta el emparejamiento con ensayos clínicos.",
      },
      hero: {
        title: "Herramientas poderosas para una mejor salud",
        description:
          "Polaris combina IA de vanguardia con un diseño intuitivo para ayudarlo a usted y a sus cuidadores a gestionar cada aspecto de su trayectoria de salud.",
      },
      sections: [
        {
          id: "health-records",
          title: "Registros de salud inteligentes",
          description:
            "Transforme documentos médicos dispersos en un historial de salud estructurado y fácil de buscar.",
          items: [
            {
              title: "Extracción inteligente con IA",
              description:
                "Extraiga automáticamente diagnósticos, tratamientos y fechas de informes de archivos PDF e imágenes en campos estructurados para su revisión.",
            },
            {
              title: "Seguimiento de biomarcadores",
              description:
                "Visualice los resultados de laboratorio a lo largo del tiempo con estandarización automática de unidades y alertas de rangos de referencia.",
            },
            {
              title: "Línea de tiempo unificada",
              description:
                "Vea todo su historial médico en una vista única y cronológica reconstruida a partir de sus registros.",
            },
          ],
        },
        {
          id: "ai-insights",
          title: "Apoyo a la decisión clínica",
          description:
            "Aproveche la IA avanzada para comprender su diagnóstico y explorar opciones de tratamiento.",
          items: [
            {
              title: "Emparejamiento con guías NCCN",
              description:
                "Vea cómo su perfil se alinea con los protocolos de tratamiento estándar de la National Comprehensive Cancer Network.",
            },
            {
              title: "Comité molecular de tumores",
              description:
                "Análisis profundo de informes de patología y genómica con fundamentación en Búsqueda de Google para las últimas investigaciones.",
            },
            {
              title: "Segunda opinión por IA",
              description:
                "Obtenga una revisión exhaustiva de sus registros para identificar perspectivas pasadas por alto u opciones alternativas.",
            },
          ],
        },
        {
          id: "collaboration",
          title: "Colaboración del equipo de cuidado",
          description:
            "Manténgase conectado con quienes más importan en su trayectoria de atención médica.",
          items: [
            {
              title: "Mensajería con control de acceso",
              description:
                "Conversaciones por hilos en el portal con tu círculo de atención autorizado; las notificaciones por correo electrónico no incluyen el contenido de los mensajes.",
            },
            {
              title: "Círculo de cuidado",
              description:
                "Invite a familiares y amigos para ver registros, gestionar tareas y coordinar la atención en tiempo real.",
            },
            {
              title: "Coordinación de tareas",
              description:
                "Recordatorios de medicación compartidos, seguimiento de citas y planes de cuidado coordinados.",
            },
          ],
        },
        {
          id: "research",
          title: "Investigación y ensayos",
          description:
            "Acceda a los últimos avances médicos y oportunidades de investigación clínica.",
          items: [
            {
              title: "Emparejamiento de ensayos",
              description:
                "Cribado automático contra ClinicalTrials.gov para encontrar ensayos relevantes para su perfil.",
            },
            {
              title: "Búsqueda profunda",
              description:
                "Flujos de trabajo de investigación agénticos que sintetizan literatura médica para responder preguntas de salud complejas.",
            },
            {
              title: "Programas de recompensas",
              description:
                "Contribuya con datos anonimizados a la investigación y gane recompensas mientras ayuda a avanzar la ciencia médica.",
            },
          ],
        },
      ],
      security: {
        title: "Seguridad en la que puede confiar",
        description:
          "Sus datos de salud son sensibles y los tratamos con los más altos estándares de protección.",
        items: [
          {
            title: "Controles de procesamiento con IA",
            description:
              "El procesamiento externo de documentos con IA está deshabilitado a menos que el despliegue haya aprobado explícitamente sus controles de privacidad y de proveedores.",
          },
          {
            title: "Cifrado",
            description:
              "TLS protege el transporte por red; la protección del almacenamiento depende de la infraestructura configurada y debe validarse en cada despliegue.",
          },
          {
            title: "Registros de auditoría",
            description:
              "Se registran las acciones clínicas compatibles y sensibles para la seguridad; la cobertura de auditoría debe verificarse para cada flujo de trabajo desplegado.",
          },
        ],
      },
      cta: {
        title: "¿Listo para tomar el control?",
        description:
          "Usa Polaris para organizar registros y preparar preguntas vinculadas a fuentes para tu equipo de atención.",
        button: "Comenzar ahora",
      },
    },
    pricing: {
      meta: {
        title: "Precios | {app}",
        description:
          "Consulta con claridad cuántos créditos cobra Polaris por funciones básicas y avanzadas.",
      },
      hero: {
        badge: "Precios por créditos",
        title: "Costos claros por función",
        description:
          "Sabrás lo que se cobrará antes de ejecutar flujos básicos o avanzados.",
      },
      summary: {
        title: "Valor del crédito",
        pricePerCreditTemplate: "1 crédito = {price}",
        advancedRunTemplate:
          "{credits} créditos (ejecución avanzada) = {price}",
        bullets: {
          cached: "Ver resultados en caché siempre es gratis",
          refund: "Reembolso completo si el análisis falla",
          neverExpire: "Los créditos comprados no vencen",
        },
      },
      labels: {
        credits: {
          singular: "1 crédito",
          pluralTemplate: "{count} créditos",
        },
        estimatedCostTemplate: "Costo estimado: {price} ({unit})",
      },
      tiers: {
        basic: {
          title: "Funciones básicas",
          description:
            "Flujos de ingestión principales para organizar tus registros.",
          items: {
            documentUpload: {
              title: "Carga y procesamiento de documentos",
              description:
                "Se cobra una vez por cada documento que entra a extracción con IA.",
              unit: "por documento",
            },
          },
        },
        advanced: {
          title: "Funciones avanzadas",
          description:
            "Servicios de IA de mayor contexto para planificación y búsqueda clínica.",
          items: {
            guidelineAnalysis: {
              title: "Análisis de guías",
              description:
                "Ejecuta una interpretación de guías con tus registros más recientes.",
              unit: "por ejecución",
            },
            guidelineSuggestions: {
              title: "Sugerencias de guías",
              description: "Genera siguientes pasos con IA según tu perfil.",
              unit: "por ejecución",
            },
            secondOpinion: {
              title: "Segunda opinión",
              description:
                "Crea un informe de segunda opinión para tu plan actual.",
              unit: "por informe",
            },
            trialMatching: {
              title: "Emparejamiento o evaluación de ensayos",
              description:
                "Busca ensayos compatibles y evalúa el ajuste de un ensayo elegido.",
              unit: "por ejecución",
            },
            deepSearch: {
              title: "Búsqueda profunda",
              description:
                "Realiza investigación médica en varios pasos sobre registros y evidencia.",
              unit: "por informe",
            },
            molecularTumorBoard: {
              title: "Comité molecular de tumores",
              description:
                "Genera un informe de interpretación molecular/patológica.",
              unit: "por informe",
            },
          },
        },
      },
      cta: {
        title: "¿Listo para empezar?",
        description:
          "Crea una cuenta, usa primero los créditos de prueba y agrega más cuando quieras.",
        primary: "Comenzar",
        secondary: "Contactar soporte",
      },
    },
  },
  emails: {
    testSubjectTemplate: "Prueba: {subject}",
    testPlaceholder: "ejemplo",
    footerCopyright: "© 2025 Polaris. Todos los derechos reservados.",
    verification: {
      subject: "Verifica tu cuenta de Polaris",
      heroTitle: "Bienvenido a Polaris",
      heroSubtitle: "Tu camino hacia la salud comienza aquí",
      heading: "Verifica tu dirección de correo electrónico",
      greeting: "Hola {name},",
      intro:
        "¡Gracias por registrarte en Polaris! Para completar tu registro y comenzar a gestionar tu información de salud, por favor verifica tu dirección de correo electrónico haciendo clic en el botón de abajo.",
      action: "Verificar dirección de correo electrónico",
      copyInstruction: "O copia y pega este enlace en tu navegador:",
      expiryLabel: "Importante:",
      expiryDetail:
        "Este enlace de verificación caducará en 24 horas por tu seguridad.",
      ignore:
        "Si no has creado una cuenta en Polaris, por favor ignora este correo electrónico.",
    },
    passwordReset: {
      subject: "Restablece tu contraseña de Polaris",
      heroTitle: "Restablecimiento de contraseña",
      heroSubtitle: "Asegura tu cuenta",
      heading: "Restablece tu contraseña",
      greeting: "Hola {name},",
      intro:
        "Recibimos una solicitud para restablecer la contraseña de tu cuenta de Polaris. Si realizaste esta solicitud, por favor haz clic en el botón de abajo para crear una nueva contraseña.",
      action: "Restablecer contraseña",
      copyInstruction: "O copia y pega este enlace en tu navegador:",
      expiryLabel: "Aviso de seguridad:",
      expiryDetail:
        "Este enlace de restablecimiento de contraseña caducará en 1 hora para tu protección.",
      ignore:
        "Si no solicitaste un restablecimiento de contraseña, por favor ignora este correo electrónico. Tu cuenta permanece segura.",
      supportNote:
        "Si necesitas más ayuda, por favor contacta a nuestro equipo de soporte.",
    },
    taskReminder: {
      common: {
        greeting: "Hola {name},",
        labels: {
          task: "Tarea",
          due: "Vencimiento",
          priority: "Prioridad",
          category: "Categoría",
          notes: "Notas",
          createdBy: "Creado por",
        },
        cta: "Ver tareas",
        signature: "Atentamente,\nEl equipo de Polaris",
      },
      created: {
        subject: "Nueva tarea: {title}",
        heading: "Nueva tarea añadida",
        intro: "Se ha añadido una nueva tarea:",
        introWithCreator: "Se ha añadido una nueva tarea por {creator}:",
        closing: "Puedes ver y gestionar esta tarea en cualquier momento.",
      },
      dueSoon: {
        subject: "Recordatorio: {title} vence en 24 horas",
        heading: "Tarea por vencer pronto",
        intro:
          "Este es un recordatorio de que la siguiente tarea vence en 24 horas:",
        closing: "¡No olvides completar esta tarea antes de la fecha límite!",
      },
      dueUrgent: {
        subject: "Urgente: {title} vence en 1 hora",
        heading: "Recordatorio de tarea urgente",
        intro: "Esta tarea vence en 1 hora:",
        closing: "¡Por favor, completa esta tarea lo antes posible!",
      },
    },
    templates: {
      appointment_reminder: {
        subject: "Recordatorio de cita: {{title}} el {{date}}",
        html: "<div><h2>Recordatorio de cita</h2><p>Hola, {{firstName}}:</p><p>Este es un recordatorio sobre su próxima cita.</p><p><strong>{{title}}</strong></p><p>Fecha: {{date}}</p><p>Hora: {{time}}</p><p>Ubicación: {{location}}</p><p>Profesional de la salud: {{provider}}</p></div>",
        text: "Recordatorio de cita\n\nHola, {{firstName}}:\n\n{{title}}\nFecha: {{date}}\nHora: {{time}}\nUbicación: {{location}}\nProfesional de la salud: {{provider}}",
      },
      document_uploaded: {
        subject: "Nuevo documento disponible: {{documentTitle}}",
        html: '<div><h2>Nuevo documento disponible</h2><p>Hola, {{firstName}}:</p><p>Se agregó {{documentTitle}} a su expediente médico.</p><p>Tipo: {{documentType}}</p><p>Fecha de carga: {{uploadDate}}</p><p>Cargado por: {{uploadedBy}}</p><p><a href="{{loginUrl}}">Ver documento</a></p></div>',
        text: "Nuevo documento disponible\n\nHola, {{firstName}}:\n\n{{documentTitle}}\nTipo: {{documentType}}\nFecha de carga: {{uploadDate}}\nCargado por: {{uploadedBy}}\nVer: {{loginUrl}}",
      },
      biomarker_alert: {
        subject:
          "Alerta de biomarcador: {{biomarkerName}} - {{value}} {{unit}}",
        html: '<div><h2>Alerta de biomarcador</h2><p>Hola, {{firstName}}:</p><p>{{biomarkerName}}: {{value}} {{unit}}</p><p>Rango de referencia: {{normalRange}}</p><p>Fecha de la prueba: {{testDate}}</p><p>{{recommendation}}</p><p><a href="{{loginUrl}}">Ver resultados</a></p></div>',
        text: "Alerta de biomarcador\n\nHola, {{firstName}}:\n\n{{biomarkerName}}: {{value}} {{unit}}\nRango de referencia: {{normalRange}}\nFecha de la prueba: {{testDate}}\n{{recommendation}}\nVer: {{loginUrl}}",
      },
      weekly_digest: {
        subject: "Su resumen de salud semanal: semana del {{weekOf}}",
        html: '<div><h2>Su resumen de salud semanal</h2><p>Hola, {{firstName}}:</p><p>Revise su actividad de salud para la semana del {{weekOf}}.</p><p><a href="{{dashboardUrl}}">Ver panel completo</a></p></div>',
        text: "Su resumen de salud semanal\n\nHola, {{firstName}}:\n\nRevise su actividad de salud para la semana del {{weekOf}}.\nPanel: {{dashboardUrl}}",
      },
      message_received: {
        subject: "Nuevo mensaje seguro en Polaris",
        html: '<div><p>Hay un nuevo mensaje seguro esperándote en Polaris.</p><p><strong>Enviado:</strong> {{sentTime}}</p><p>Por privacidad, el contenido del mensaje solo está disponible después de iniciar sesión.</p><p><a href="{{messageUrl}}">Ver mensaje seguro</a></p><p>Atentamente,<br/>El equipo de Polaris</p></div>',
        text: "Hay un nuevo mensaje seguro esperándote en Polaris (enviado {{sentTime}}).\nPor privacidad, el contenido del mensaje solo está disponible después de iniciar sesión.\nVer mensaje seguro: {{messageUrl}}\n\nAtentamente,\nEl equipo de Polaris",
      },
      caregiver_invitation_sent: {
        subject:
          "{{patientName}} te ha invitado a unirte a su equipo de cuidadores",
        html: '<div><p>Hola {{caregiverName}},</p><p>{{patientName}} te ha invitado a unirte a su equipo de cuidadores en Polaris.</p><p>Rol: {{relationship}}</p><p>La invitación caduca el: {{expirationDate}}</p><p><a href="{{acceptInvitationUrl}}">Aceptar invitación</a></p><p>Atentamente,<br/>El equipo de Polaris</p></div>',
        text: "Hola {{caregiverName}},\n{{patientName}} te ha invitado a unirte a su equipo de cuidadores.\nRol: {{relationship}}\nLa invitación caduca el: {{expirationDate}}\nAceptar: {{acceptInvitationUrl}}\n\nAtentamente,\nEl equipo de Polaris",
      },
      caregiver_invitation_accepted: {
        subject: "{{caregiverName}} ha aceptado tu invitación",
        html: '<div><p>Hola {{patientName}},</p><p>{{caregiverName}} ha aceptado tu invitación.</p><p>Correo electrónico: {{caregiverEmail}}</p><p>Relación: {{relationship}}</p><p><a href="{{caregiversUrl}}">Gestionar equipo de cuidadores</a></p><p>Atentamente,<br/>El equipo de Polaris</p></div>',
        text: "Hola {{patientName}},\n{{caregiverName}} ha aceptado tu invitación.\nCorreo electrónico: {{caregiverEmail}}\nRelación: {{relationship}}\nGestionar: {{caregiversUrl}}\n\nAtentamente,\nEl equipo de Polaris",
      },
      caregiver_invitation_cancelled: {
        subject: "{{patientName}} ha cancelado tu invitación",
        html: "<div><p>Hola {{caregiverName}},</p><p>{{patientName}} ha cancelado su invitación para que te unas a su equipo de cuidadores.</p><p>Si esto parece inesperado, por favor contacta con la persona directamente.</p><p>Atentamente,<br/>El equipo de Polaris</p></div>",
        text: "Hola {{caregiverName}},\n{{patientName}} ha cancelado su invitación para que te unas a su equipo de cuidadores.\nSi esto parece inesperado, por favor contacta con la persona directamente.\n\nAtentamente,\nEl equipo de Polaris",
      },
      caregiver_invitation_resent: {
        subject:
          "Recordatorio: {{patientName}} te ha invitado a su equipo de cuidadores",
        html: '<div><p>Hola {{caregiverName}},</p><p>Este es un recordatorio de que {{patientName}} te ha invitado a su equipo de cuidadores.</p><p>Rol: {{relationship}}</p><p>La invitación caduca el: {{newExpirationDate}}</p><p><a href="{{acceptInvitationUrl}}">Aceptar invitación</a></p><p>Atentamente,<br/>El equipo de Polaris</p></div>',
        text: "Hola {{caregiverName}},\nRecordatorio: {{patientName}} te ha invitado a su equipo de cuidadores.\nRol: {{relationship}}\nLa invitación caduca el: {{newExpirationDate}}\nAceptar: {{acceptInvitationUrl}}\n\nAtentamente,\nEl equipo de Polaris",
      },
      caregiver_permission_updated: {
        subject: "Tus permisos para {{patientName}} han sido actualizados",
        html: '<div><p>Hola {{caregiverName}},</p><p>{{patientName}} ha actualizado tus permisos.</p><p>Anterior: {{previousPermission}}</p><p>Nuevo: {{newPermission}}</p><p><a href="{{supportWorkspaceUrl}}">Abrir espacio de trabajo de apoyo</a></p><p>Atentamente,<br/>El equipo de Polaris</p></div>',
        text: "Hola {{caregiverName}},\n{{patientName}} ha actualizado tus permisos.\nAnterior: {{previousPermission}}\nNuevo: {{newPermission}}\nAbrir espacio de trabajo: {{supportWorkspaceUrl}}\n\nAtentamente,\nEl equipo de Polaris",
      },
      caregiver_access_revoked: {
        subject: "Tu acceso a {{patientName}} ha sido revocado",
        html: "<div><p>Hola {{caregiverName}},</p><p>{{patientName}} ha revocado tu acceso a su información de salud.</p><p>Si esto es inesperado, por favor contacta con la persona directamente.</p><p>Atentamente,<br/>El equipo de Polaris</p></div>",
        text: "Hola {{caregiverName}},\n{{patientName}} ha revocado tu acceso a su información de salud.\nSi esto es inesperado, por favor contacta con la persona directamente.\n\nAtentamente,\nEl equipo de Polaris",
      },
      caregiver_manage_access_approved: {
        subject:
          "{{patientName}} ha aprobado tu solicitud de acceso de gestión",
        html: '<div><p>Hola {{caregiverName}},</p><p>{{patientName}} ha aprobado tu solicitud de acceso de gestión. Ahora puedes gestionar documentos, mensajes y tareas.</p><p><a href="{{supportWorkspaceUrl}}">Abrir espacio de trabajo de apoyo</a></p><p>Atentamente,<br/>El equipo de Polaris</p></div>',
        text: "Hola {{caregiverName}},\n{{patientName}} ha aprobado tu solicitud de acceso de gestión. Ahora puedes gestionar documentos, mensajes y tareas.\nAbrir espacio de trabajo: {{supportWorkspaceUrl}}\n\nAtentamente,\nEl equipo de Polaris",
      },
      caregiver_manage_access_denied: {
        subject:
          "{{patientName}} ha rechazado tu solicitud de acceso de gestión",
        html: '<div><p>Hola {{caregiverName}},</p><p>{{patientName}} ha rechazado tu solicitud de acceso de gestión. Sigues teniendo acceso de solo lectura.</p><p><a href="{{supportWorkspaceUrl}}">Abrir espacio de trabajo de apoyo</a></p><p>Atentamente,<br/>El equipo de Polaris</p></div>',
        text: "Hola {{caregiverName}},\n{{patientName}} ha rechazado tu solicitud de acceso de gestión. Sigues teniendo acceso de solo lectura.\nAbrir espacio de trabajo: {{supportWorkspaceUrl}}\n\nAtentamente,\nEl equipo de Polaris",
      },
      manage_access_request_patient: {
        subject: "{{caregiverName}} ha solicitado acceso de gestión",
        html: '<div><p>Hola {{patientName}},</p><p>{{caregiverName}} ({{caregiverEmail}}) ha solicitado acceso a nivel de gestión para ayudar a clasificar documentos y tareas.</p><p><a href="{{dashboardUrl}}">Revisar solicitud</a></p><p>Si ya has respondido, puedes ignorar este correo electrónico.</p><p>Atentamente,<br/>El equipo de Polaris</p></div>',
        text: "Hola {{patientName}},\n{{caregiverName}} ({{caregiverEmail}}) ha solicitado acceso a nivel de gestión para ayudar a clasificar documentos y tareas.\nRevisar solicitud: {{dashboardUrl}}\nSi ya has respondido, puedes ignorar este correo electrónico.\n\nAtentamente,\nEl equipo de Polaris",
      },
      manage_access_request_decision: {
        subject: "Tu solicitud de acceso de gestión fue {{decision}}",
        html: '<div><p>Hola {{caregiverName}},</p><p>Tu solicitud de acceso de gestión para {{patientName}} fue {{decision}}.</p><p><a href="{{dashboardUrl}}">Abrir espacio de trabajo</a></p><p>Atentamente,<br/>El equipo de Polaris</p></div>',
        text: "Hola {{caregiverName}},\nTu solicitud de acceso de gestión para {{patientName}} fue {{decision}}.\nAbrir espacio de trabajo: {{dashboardUrl}}\n\nAtentamente,\nEl equipo de Polaris",
      },
    },
  },
  auth: {
    common: {
      emailLabel: "Correo electrónico",
      passwordLabel: "Contraseña",
      nameLabel: "Nombre completo",
      newPasswordLabel: "Nueva contraseña",
      confirmPasswordLabel: "Confirmar nueva contraseña",
      emailPlaceholder: "your.email@example.com",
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
      buttonLoading: "Iniciando sesión…",
      noAccount: "¿No tienes una cuenta?",
      noAccountCta: "Crea una ahora",
    },
    signUp: {
      title: "Crea tu cuenta",
      description:
        "Únete a nuestra comunidad para recibir apoyo y guía personalizada en salud. Empezar es gratis.",
      roleLegend: "¿Cómo te unes hoy?",
      roleHelper:
        "Esto nos ayuda a personalizar tu experiencia. 'Equipo de cuidadores' incluye familiares, amigos y cualquier persona que ayude con el cuidado.",
      roles: {
        patient: {
          label: "Soy paciente o familiar directo",
          description:
            "Estoy recorriendo un camino de salud para mí o un ser querido.",
        },
        caregiver_support: {
          label: "Soy miembro de un equipo de cuidadores",
          description: "Ayudo brindando cuidados y apoyo a alguien.",
        },
      },
      button: "Crear cuenta",
      buttonLoading: "Creando cuenta…",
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
      buttonLoading: "Enviando…",
      successToast: "¡Enlace de restablecimiento enviado a tu correo!",
    },
    resetPassword: {
      title: "Establece una nueva contraseña",
      description:
        "Crea una contraseña nueva y segura para tu cuenta. Debe tener al menos 8 caracteres.",
      emailLabel: "Dirección de correo electrónico",
      button: "Restablecer contraseña",
      buttonLoading: "Restableciendo…",
      successToast:
        "¡Contraseña restablecida correctamente! Inicia sesión de nuevo.",
    },
    betterError: {
      metaTitle: "Error de autenticación",
      title: "Error de autenticación",
      descriptionFallback:
        "Tuvimos un problema al procesar tu solicitud. Inténtalo de nuevo o contacta al propietario de la aplicación si el problema persiste.",
      actions: {
        signIn: "Ir a iniciar sesión",
        goHome: "Llévame al inicio",
      },
      errorCodeTemplate: "Código de error: {code}",
    },
    completeProfile: {
      titleTemplate: "Bienvenido/a, {name}. Vamos a configurar tu perfil.",
      title: "¡Bienvenido/a! Configuremos tu perfil.",
      description:
        "Unos detalles más nos ayudarán a personalizar tu experiencia y conectarte con los recursos adecuados.",
      roleLegend: "¿Cuál es tu rol principal?",
      roleHelper:
        "Esto nos ayuda a entender cómo usarás Polaris. Siempre puedes cambiarlo más tarde.",
      button: "Completar perfil",
      buttonLoading: "Guardando…",
      errors: {
        agreementRequired: "Debes aceptar los términos y condiciones.",
        saveFailed: "Aún no pudimos guardar tu rol. Inténtalo de nuevo.",
      },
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
      title: "Reenviar correo de verificación",
      description:
        "Introduce tu correo electrónico para recibir un nuevo enlace de verificación",
      emailLabel: "Correo electrónico",
      emailPlaceholder: "email@example.com",
      submit: "Enviar correo de verificación",
      submitting: "Enviando…",
      tipsTitle: "¿No recibiste el correo?",
      tips: [
        "Revisa tu carpeta de spam o correo no deseado",
        "Asegúrate de haber escrito el correo correcto",
        "Espera unos minutos a que llegue el correo",
      ],
      alreadyVerified: "¿Ya verificado?",
      signInCta: "Iniciar sesión",
      success:
        "¡Correo de verificación enviado! Revisa tu bandeja de entrada y spam.",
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
    operationFailed: "Operación fallida",
    serverConfiguration:
      "Error de configuración del servidor. Inténtalo de nuevo.",
    boundary: {
      title: "Vaya… algo salió mal",
      notFoundTitle: "Página no encontrada.",
      unexpectedDetail: "Ocurrió un error inesperado. Inténtalo de nuevo.",
      stackTrace: "Seguimiento de la pila",
    },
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
    email: {
      required: "Se requiere correo electrónico.",
      tooLong: "El correo electrónico debe tener menos de 190 caracteres.",
      invalid: "Dirección de correo electrónico no válida.",
    },
    token: {
      required: "Se requiere token.",
    },
    agreement: {
      required: "Debes aceptar los términos y condiciones.",
    },
    auth: {
      invalidProvider:
        "Se especificó un proveedor de inicio de sesión no válido.",
      passwordConfirmationMismatch:
        "La nueva contraseña y la confirmación no coinciden.",
    },
    todos: {
      titleRequired: "El título de la tarea es obligatorio.",
      titleMinLength:
        "El título de la tarea debe tener al menos 10 caracteres.",
      titleMaxLength:
        "El título de la tarea debe tener menos de 255 caracteres.",
      patientIdRequired: "Se requiere un ID de paciente válido.",
      dueDateFuture: "La fecha de vencimiento debe ser una fecha futura.",
    },
    patientInsights: {
      numberInvalid: "Introduce un número válido.",
      valueRequired: "El valor es obligatorio.",
      unitRequired: "La unidad es obligatoria para los resultados numéricos.",
      valueTooLong: "El valor es demasiado largo (máx. 500 caracteres).",
      observationDateRequired: "La fecha de observación es obligatoria.",
      dateInvalid: "Introduce una fecha válida.",
      biomarkerNameRequired: "Introduce un nombre de biomarcador.",
      biomarkerNameTooLong: "El nombre del biomarcador es demasiado largo.",
      unitTooLong: "La unidad debe tener 24 caracteres o menos.",
      minCannotExceedMax: "El mínimo no puede superar el máximo.",
      categoryRequired: "Elige una categoría.",
      categoryTooLong: "La categoría es demasiado larga.",
      symptomTooLong: "Mantén corto el nombre del síntoma.",
      severityInvalid: "Selecciona un nivel de gravedad.",
      noteTooLong: "Mantén la nota por debajo de 2000 caracteres.",
      noteOrSymptomRequired: "Incluye una nota o un síntoma para registrar.",
      idRequired: "El ID es obligatorio.",
      eventTypeInvalid: "Selecciona un tipo de evento válido.",
      titleRequired: "El título es obligatorio.",
      titleTooLong: "El título es demasiado largo (máx. 200 caracteres).",
      descriptionTooLong:
        "La descripción es demasiado larga (máx. 1000 caracteres).",
    },
    adminPatients: {
      patientNameRequired: "El nombre del paciente es obligatorio.",
      patientRequired: "El paciente es obligatorio.",
      patientIdRequired: "El ID del paciente es obligatorio.",
      supportConnectionRequired: "La conexión de soporte es obligatoria.",
      relationshipIdRequired: "El ID de relación es obligatorio.",
      keepUnder190: "Mantén esto por debajo de 190 caracteres.",
      languageTooLong: "El idioma debe tener menos de 80 caracteres.",
      dateFormatYyyyMmDd: "Usa el formato AAAA-MM-DD.",
      permissionLevelRequired: "Elige un nivel de permiso.",
      relationshipTooLong: "La relación debe tener menos de 120 caracteres.",
    },
    adminCaregivers: {
      caregiverNameRequired: "El nombre del cuidador es obligatorio.",
      caregiverRequired: "El cuidador es obligatorio.",
      caregiverIdRequired: "El ID del cuidador es obligatorio.",
      connectionRequired: "La conexión es obligatoria.",
      relationshipIdRequired: "El ID de conexión es obligatorio.",
      roleRequired: "Selecciona un rol.",
      permissionLevelRequired: "Selecciona un nivel de permisos.",
      relationshipTooLong: "La relación debe tener menos de 120 caracteres.",
    },
    adminUsers: {
      userIdRequired: "El ID de usuario es obligatorio.",
      amountRequired: "El monto es obligatorio.",
      amountInvalid: "Ingresa un número entero.",
      amountCannotBeZero: "El monto no puede ser cero.",
      amountTooLarge: "El monto es demasiado grande.",
      reasonRequired: "El motivo es obligatorio.",
      reasonTooLong: "El motivo debe tener menos de 190 caracteres.",
    },
    file: {
      required: "El archivo es obligatorio.",
    },
  },
  todos: {
    title: "Tareas",
    addTask: "Añadir tarea",
    viewAllTasks: "Ver todas las tareas",
    createTaskTitle: "Crear nueva tarea",
    createTaskDescription:
      "Añade una nueva tarea indicando detalles, prioridad y fecha límite.",
    assignedPatientRequired:
      "Necesitas un paciente asignado para crear tareas.",
    summary: {
      caughtUp: "Estás al día.",
      pendingTemplate: "Tareas abiertas: {pending}",
      pendingOverdueTemplate: "Abiertas: {pending} · Vencidas: {overdue}",
    },
    emptyState: {
      title: "Aún no hay tareas",
      description:
        "Añade una tarea para comenzar el seguimiento de tu plan de cuidados.",
    },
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
      patient: "Paciente",
      selectPatient: "Seleccionar paciente",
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
      addingTask: "Añadiendo…",
    },
    item: {
      overdueBy: "Vencida hace",
      due: "Vence",
      overdueByTemplate: "Vencida hace {distance}",
      dueToday: "Vence hoy",
      dueTemplate: "Vence {distance}",
    },
    errors: {
      patientRequired: "Selecciona un paciente.",
      todoNotFound: "Tarea no encontrada.",
      accessDenied: "Acceso denegado.",
    },
    apiErrors: {
      todoIdRequired: "Se requiere el ID de la tarea.",
    },
  },
  userNav: esUserNav,
  admin: {
    nav: {
      dashboard: "Inicio",
      auditLog: "Registro de auditoría",
      users: "Usuarios",
      patients: "Pacientes",
      caregivers: "Cuidadores",
      systemSettings: "Configuración del sistema",
      operations: "Operaciones",
      roles: "Roles",
      permissions: "Permisos",
      settings: "Configuraciones",
      cache: "Gestión de caché",
    },
    operations: {
      activeJobs: "Trabajos activos",
      pendingDispatches: "Envíos pendientes",
      failedJobs: "Trabajos fallidos",
      pendingEmails: "Correos pendientes",
      deadLetters: "Mensajes no procesados",
      activeRuns: "Ejecuciones activas",
      releaseState: "Estado de lanzamiento",
      unavailable: "No disponible",
    },
    userMenu: {
      accountSettings: "Configuración de cuenta",
      logout: "Cerrar sesión",
      avatarAlt: "Avatar de usuario",
    },
    cache: {
      description:
        "Gestiona y supervisa el rendimiento y el almacenamiento de la caché de LLM",
      actions: {
        refresh: "Actualizar",
        clearExpired: "Borrar expirados",
        clearAll: "Borrar todo",
      },
      dialogs: {
        clearExpired: {
          title: "¿Borrar entradas expiradas?",
          description:
            "Elimina las filas de caché que ya han superado su tiempo de expiración.",
        },
        clearAll: {
          title: "¿Borrar todas las entradas de caché?",
          description:
            "Elimina todas las entradas de caché de LLM. Esto puede aumentar la latencia y el coste hasta que la caché vuelva a calentarse.",
        },
        clearNamespace: {
          title: "¿Borrar el espacio de nombres?",
          descriptionTemplate:
            "Esto elimina todas las entradas de caché en {namespace}.",
        },
      },
      metrics: {
        namespaces: "Espacios de nombres",
        totalEntries: "Entradas totales",
        expiredEntries: "Entradas expiradas",
        totalSize: "Tamaño total",
      },
      table: {
        title: "Espacios de nombres de caché",
        headers: {
          namespace: "Espacio de nombres",
          entries: "Entradas",
          expired: "Expiradas",
          size: "Tamaño",
          lastUpdated: "Última actualización",
          nextExpiry: "Próxima expiración",
          actions: "Acciones",
        },
        empty: "No se encontraron entradas de caché.",
      },
    },
    patients: {
      pageTitle: "Pacientes",
      activeRecordsTemplate: {
        singular: "1 registro activo.",
        pluralTemplate: "{count} registros activos.",
      },
      toasts: {
        deleted: "Paciente eliminado.",
        deleteFailed: "No se pudo eliminar el paciente.",
      },
      apiErrors: {
        "email-already-exists":
          "Ya existe un usuario con ese correo electrónico.",
        "email-already-in-use": "Otro usuario ya usa ese correo electrónico.",
        "patient-delete-failed":
          "No se pudo eliminar al paciente. Inténtelo de nuevo o contacte con soporte.",
        "patient-load-failed":
          "No se pudieron cargar los datos del paciente. Inténtalo de nuevo.",
        "patient-not-found": "No se encontró el paciente.",
        "support-email-required":
          "El correo del equipo de cuidadores es obligatorio.",
        "support-email-not-caregiver":
          "Ese correo pertenece a una cuenta que no es miembro del equipo de cuidadores.",
        "support-member-create-failed":
          "No se pudo crear el miembro del equipo de cuidadores.",
        "support-connection-already-exists":
          "Este miembro del equipo de cuidadores ya tiene una conexión.",
        "support-connection-load-failed":
          "No se pudo cargar la conexión de apoyo.",
        "support-connection-not-found": "No se encontró la conexión de apoyo.",
      },
      detail: {
        joinedTemplate: "Se unió {relative}",
        lastUpdatedTemplate: "Última actualización {relative}",
        supportTeamDescription:
          "Gestiona el acceso y las invitaciones del equipo de cuidadores.",
        supportTeamEmpty: "Aún no hay miembros de apoyo.",
        deleteRecord: "Eliminar registro del paciente",
      },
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
        creating: "Creando paciente…",
        placeholders: {
          name: "Jordan Matthews",
          email: "patient@example.com",
          optional: "Opcional",
        },
        toasts: {
          added: "Paciente agregado.",
          saveFailed: "No se pudo guardar el paciente.",
        },
      },
      edit: {
        trigger: "Editar perfil",
        title: "Editar paciente",
        description:
          "Actualiza los datos del paciente. Los cambios serán visibles para sus cuidadores de inmediato.",
        save: "Guardar cambios",
        saving: "Guardando…",
        toasts: {
          updated: "Paciente actualizado.",
          updateFailed: "No se pudo actualizar el paciente.",
        },
      },
      table: {
        emptyMessage: "Aún no hay pacientes.",
        notAvailable: "—",
        search: {
          placeholder: "Buscar por nombre o correo electrónico",
          ariaLabel: "Buscar pacientes",
          clearFilterAriaLabel: "Limpiar filtro",
        },
        columns: {
          patient: "Paciente",
          diagnosis: "Diagnóstico",
          supportTeam: "Cuidadores",
          createdAt: "Creado",
          preferredTemplate: "Preferido: {name}",
        },
        supportTeam: {
          activeTemplate: "Activos: {count}",
          pendingTemplate: "Pendientes: {count}",
        },
        actions: {
          open: "Abrir",
          remove: "Eliminar",
        },
        deleteDialog: {
          title: "¿Eliminar registro del paciente?",
          description:
            "Esto eliminará al paciente, sus documentos y conexiones de apoyo. Esta acción no se puede deshacer.",
          cancel: "Cancelar",
          confirm: "Eliminar",
        },
      },
      support: {
        table: {
          headers: {
            supportMember: "Miembro de apoyo",
            relationship: "Relación",
            permissions: "Permisos",
            status: "Estado",
            invited: "Invitado",
            actions: "Acciones",
          },
          fallbackSupportMember: "Miembro de apoyo",
        },
        removeDialog: {
          title: "¿Eliminar miembro de apoyo?",
          description: "Perderá el acceso a este paciente de inmediato.",
        },
        toasts: {
          removed: "Miembro de apoyo eliminado.",
          removeFailed: "No se pudo eliminar el miembro.",
        },
        add: {
          trigger: "Agregar miembro de apoyo",
          title: "Invitar cuidadores",
          description:
            "Conecta cuidadores, familiares o médicos a este paciente.",
          fields: {
            relationship: "Relación (opcional)",
            permissions: "Permisos",
            status: "Estado",
          },
          placeholders: {
            email: "support@example.com",
            relationship: "ej. Hermana, Oncólogo",
            accessLevel: "Seleccionar nivel",
            status: "Seleccionar estado",
          },
          accessLevels: {
            view: "Solo lectura",
            edit: "Puede gestionar",
          },
          statuses: {
            pending: "Pendiente",
            accepted: "Aceptado",
            revoked: "Revocado",
          },
          actions: {
            invite: "Invitar apoyo",
            inviting: "Invitando…",
          },
          toasts: {
            added: "Miembro de apoyo agregado.",
            addFailed: "No se pudo agregar al miembro de apoyo.",
          },
        },
        edit: {
          title: "Editar acceso",
          descriptionTemplate: "Ajusta los permisos o el estado de {name}.",
          supportMemberFallback: "el miembro de apoyo",
          fields: {
            relationship: "Relación (opcional)",
            permissions: "Permisos",
            status: "Estado",
          },
          placeholders: {
            relationship: "ej. Hermana",
            accessLevel: "Seleccionar nivel",
            status: "Seleccionar estado",
          },
          accessLevels: {
            view: "Solo lectura",
            edit: "Puede gestionar",
          },
          statuses: {
            pending: "Pendiente",
            accepted: "Aceptado",
            revoked: "Revocado",
          },
          actions: {
            save: "Guardar",
            saving: "Guardando…",
          },
          toasts: {
            updated: "Miembro de apoyo actualizado.",
            updateFailed: "No se pudo actualizar al miembro de apoyo.",
          },
        },
      },
    },
    caregivers: {
      pageTitle: "Cuidadores",
      professional: "Profesional",
      professionalBadge: "Pro",
      notProfessional: "No profesional",
      activeRecordsTemplate: {
        singular: "1 cuidador.",
        pluralTemplate: "{count} cuidadores.",
      },
      toasts: {
        deleted: "Cuidador eliminado.",
        deleteFailed: "No se pudo eliminar al cuidador.",
      },
      apiErrors: {
        "email-already-exists":
          "Ya existe un usuario con ese correo electrónico.",
        "email-already-in-use":
          "Otro usuario ya utiliza ese correo electrónico.",
        "invalid-role": "Selecciona un rol de cuidador válido.",
        "caregiver-delete-failed":
          "No se pudo eliminar al cuidador. Inténtelo de nuevo o contacte con soporte.",
        "caregiver-load-failed":
          "No se pudieron cargar los detalles del cuidador. Inténtalo de nuevo.",
        "caregiver-not-found": "Cuidador no encontrado.",
        "patient-email-required":
          "El correo electrónico del paciente es obligatorio.",
        "patient-not-found": "Paciente no encontrado.",
        "patient-email-not-patient":
          "Ese correo electrónico pertenece a una cuenta que no es de paciente.",
        "connection-already-exists":
          "Este cuidador ya está conectado a ese paciente.",
        "connection-load-failed": "No se pudo cargar la conexión del paciente.",
        "connection-not-found": "Conexión de paciente no encontrada.",
      },
      detail: {
        joinedTemplate: "Se unió {relative}",
        lastUpdatedTemplate: "Última actualización {relative}",
        roleLabel: "Rol",
        professionalLabel: "Membresía",
        professionalGrantedByTemplate: "Otorgada por {name} el {date}",
        statusLabel: "Estado",
        statusActive: "Activo",
        statusBanned: "Suspendido",
        patientsDescription:
          "Administra a qué pacientes puede acceder este cuidador.",
        patientsEmpty: "Aún no hay pacientes conectados.",
        deleteAccount: "Eliminar cuenta del cuidador",
      },
      create: {
        title: "Nuevo cuidador",
        description: "Crear una nueva cuenta de cuidador",
        addCaregiver: "Agregar cuidador",
        fullName: "Nombre completo",
        email: "Correo electrónico",
        role: "Rol",
        create: "Crear cuidador",
        creating: "Creando cuidador…",
        placeholders: {
          name: "Alex Chen",
          email: "caregiver@example.com",
          role: "Seleccionar rol",
        },
        toasts: {
          added: "Cuidador agregado.",
          saveFailed: "No se pudo guardar el cuidador.",
        },
      },
      edit: {
        trigger: "Editar perfil",
        title: "Editar cuidador",
        description:
          "Actualiza los datos del cuidador. Los cambios se aplican a todos los pacientes conectados.",
        professionalMembership: "Membresía profesional",
        professionalMembershipDescription:
          "Otorga acceso a herramientas exclusivas para profesionales (exportación HIS/EMR e informes de educación para pacientes).",
        save: "Guardar cambios",
        saving: "Guardando…",
        toasts: {
          updated: "Cuidador actualizado.",
          updateFailed: "No se pudo actualizar el cuidador.",
        },
      },
      table: {
        emptyMessage: "Aún no hay cuidadores.",
        notAvailable: "—",
        search: {
          placeholder: "Buscar por nombre o correo electrónico",
          ariaLabel: "Buscar cuidadores",
          clearFilterAriaLabel: "Limpiar filtro",
        },
        columns: {
          caregiver: "Cuidador",
          professional: "Profesional",
          patients: "Pacientes",
          createdAt: "Creado",
        },
        filters: {
          professional: "Profesional",
          professionalBadge: "Pro",
          notProfessional: "No profesional",
        },
        patients: {
          activeTemplate: "Activos: {count}",
          pendingTemplate: "Pendientes: {count}",
        },
        actions: {
          open: "Abrir",
          remove: "Eliminar",
        },
        membershipDialog: {
          title: "¿Revocar la membresía profesional?",
          description:
            "Este cuidador perderá el acceso a las herramientas exclusivas para profesionales. Los datos existentes de los pacientes no cambiarán.",
          confirm: "Revocar membresía",
        },
        deleteDialog: {
          title: "¿Eliminar cuenta de cuidador?",
          description:
            "Esto eliminará al cuidador y sus conexiones con pacientes. Esta acción no se puede deshacer.",
          cancel: "Cancelar",
          confirm: "Eliminar",
        },
      },
      patients: {
        table: {
          headers: {
            patient: "Paciente",
            relationship: "Relación",
            permissions: "Permisos",
            status: "Estado",
            invited: "Invitado",
            actions: "Acciones",
          },
        },
        removeDialog: {
          title: "¿Eliminar conexión con el paciente?",
          description: "Perderá el acceso a este paciente de inmediato.",
        },
        toasts: {
          removed: "Conexión con el paciente eliminada.",
          removeFailed: "No se pudo eliminar la conexión.",
        },
        add: {
          trigger: "Agregar paciente",
          title: "Conectar paciente",
          description:
            "Otorga a este cuidador acceso al espacio de trabajo de un paciente.",
          fields: {
            relationship: "Relación (opcional)",
            permissions: "Permisos",
            status: "Estado",
          },
          placeholders: {
            email: "patient@example.com",
            relationship: "ej. Cuidador principal",
            accessLevel: "Seleccionar nivel",
            status: "Seleccionar estado",
          },
          accessLevels: {
            view: "Solo lectura",
            edit: "Puede gestionar",
          },
          statuses: {
            pending: "Pendiente",
            accepted: "Aceptado",
            revoked: "Revocado",
          },
          actions: {
            connect: "Conectar paciente",
            connecting: "Conectando…",
          },
          toasts: {
            added: "Paciente conectado.",
            addFailed: "No se pudo conectar al paciente.",
          },
        },
        edit: {
          title: "Editar acceso",
          descriptionTemplate: "Ajusta los permisos o el estado de {name}.",
          fields: {
            relationship: "Relación (opcional)",
            permissions: "Permisos",
            status: "Estado",
          },
          placeholders: {
            relationship: "ej. Cuidador principal",
            accessLevel: "Seleccionar nivel",
            status: "Seleccionar estado",
          },
          accessLevels: {
            view: "Solo lectura",
            edit: "Puede gestionar",
          },
          statuses: {
            pending: "Pendiente",
            accepted: "Aceptado",
            revoked: "Revocado",
          },
          actions: {
            save: "Guardar",
            saving: "Guardando…",
          },
          toasts: {
            updated: "Conexión actualizada.",
            updateFailed: "No se pudo actualizar la conexión.",
          },
        },
      },
    },
    users: {
      table: {
        emptyMessage: "No se encontraron usuarios.",
        selection: {
          selectAllAria: "Seleccionar todos",
          selectRowAria: "Seleccionar fila",
        },
        search: {
          placeholder: "Buscar por nombre",
          ariaLabel: "Buscar por nombre",
          clearFilterAriaLabel: "Limpiar filtro",
        },
        actions: {
          adjustCredits: "Ajustar créditos",
        },
        columns: {
          user: "Usuario",
          id: "ID",
          role: "Rol",
          proxyOwner: "Propietario del proxy",
          proxyStatus: "Estado del proxy",
          status: "Estado",
          emailVerified: "Correo verificado",
          createdAt: "Fecha de creación",
          credits: "Créditos",
          rowActions: "Acciones",
        },
        roles: {
          admin: "Administrador",
          user: "Usuario",
        },
        status: {
          active: "Activo",
          banned: "Suspendido",
        },
        proxy: {
          badge: "Representante",
          ownerLabel: "Propietario",
          noOwner: "Sin propietario",
          status: {
            proxy: "Representante",
            regular: "Normal",
          },
        },
        emailVerified: {
          verified: "Verificado",
          notVerified: "No verificado",
        },
        reservedTemplate: "{count} reservados",
        deleteDialog: {
          title: "¿Estás completamente seguro?",
          descriptionTemplate:
            "Esta acción no se puede deshacer. Se eliminarán permanentemente {count} usuario{suffix} seleccionado.",
          suffixPlural: "s",
        },
      },
      credits: {
        dialog: {
          titleTemplate: "Ajustar créditos de {name}",
          description:
            "Agrega o deduce créditos comprados. Esto no modifica los créditos de prueba gratuita.",
          currentBalance: "Saldo actual",
          reservedTemplate: "{count} reservados",
          amountLabel: "Monto del ajuste",
          amountHelper:
            "Usa un número positivo para agregar créditos o un número negativo para deducir.",
          reasonLabel: "Motivo",
          reasonPlaceholder:
            "ej. crédito de cortesía por tiempo de inactividad",
          submit: "Aplicar ajuste",
          submitting: "Aplicando…",
        },
        toasts: {
          updated: "Créditos actualizados.",
          updateFailed: "No se pudieron actualizar los créditos.",
        },
        apiErrors: {
          forbidden: "Prohibido",
          userNotFound: "Usuario no encontrado.",
          insufficientBalance: "No hay suficientes créditos para deducir.",
          unknown: "Algo salió mal.",
        },
      },
    },
    dashboard: {
      metaTitle: "Inicio",
      breadcrumb: "Inicio",
      greetingTemplate: "👋 Hola, {name}",
      description:
        "Supervisa el acceso a la plataforma y las operaciones de I+D reguladas desde un único espacio de trabajo.",
      sectionNavigationLabel: "Secciones del panel",
      platformOverview: {
        title: "Descripción general de la plataforma",
        description: "Estado de las cuentas y del acceso en Polaris.",
        totalAccounts: {
          title: "Total de cuentas",
          helper: "Todas las identidades registradas en Polaris",
        },
        patientAccounts: {
          title: "Cuentas de pacientes",
          helper: "Identidades de pacientes y pacientes gestionados",
        },
        caregiverAccounts: {
          title: "Cuentas de cuidadores",
          helper: "Identidades de cuidadores de apoyo y clínicos",
        },
        restrictedAccounts: {
          title: "Cuentas restringidas",
          helper: "Cuentas que requieren revisión de acceso",
        },
      },
      researchOperations: {
        title: "Operaciones de investigación",
        description:
          "Carga de trabajo de campañas, consentimientos, exportaciones y pagos.",
      },
      metrics: {
        totalCampaigns: {
          title: "Total de campañas",
          helper: "Programas de contribución a I+D rastreados",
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
        statuses: {
          draft: "Borrador",
          active: "Activa",
          paused: "Pausada",
          archived: "Archivada",
          completed: "Completada",
        },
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
        description: "Últimos eventos de contribución a I+D",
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
        statuses: {
          pending: "Pendiente",
          processing: "Procesando",
          completed: "Completado",
          failed: "Fallido",
        },
        errors: {
          export_section_required:
            "Se debe seleccionar al menos una sección de exportación.",
          consent_required:
            "Se requiere el consentimiento del paciente antes de exportar los datos de la campaña.",
          unexpected_error: "Error inesperado.",
        },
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
        statuses: {
          pending: "Pendiente",
          processing: "Procesando",
          completed: "Completado",
          failed: "Fallido",
        },
      },
      confirmations: {
        cancel: "Cancelar",
        status: {
          title: "¿Cambiar el estado de la campaña?",
          description:
            "Cambia {campaign} a {status}. Esto puede alterar la inscripción y las operaciones derivadas.",
          confirm: "Cambiar estado",
        },
        payout: {
          title: "¿Poner en cola los pagos de la campaña?",
          description:
            "Crea un lote de pago para {campaign} que contiene {count} recompensas pendientes.",
          confirm: "Poner pagos en cola",
        },
        export: {
          title: "¿Solicitar la exportación de datos del paciente?",
          description:
            "Exporta los documentos consentidos, biomarcadores y datos de la cronología para {patient} en {campaign}.",
          confirm: "Solicitar exportación",
        },
      },
      toasts: {
        statusUpdated: "Estado de campaña actualizado",
        statusUpdateFailed: "No se pudo actualizar el estado",
        payoutQueued: "Lote de pago encolado",
        payoutQueueFailed: "No se pudo encolar el pago",
        exportRequested: "Solicitud de exportación enviada",
        exportRequestFailed: "No se pudo solicitar la exportación",
      },
      apiErrors: {
        forbidden: "Prohibido",
        missingIntent: "Falta la intención.",
        campaignReferenceMissing: "Falta la referencia de la campaña.",
        invalidCampaignStatus: "Estado de campaña no válido.",
        campaignNotFound: "No se encontró la campaña.",
        statusRequired: "El estado es obligatorio.",
        patientReferenceMissing: "Falta la referencia del paciente.",
        patientConsentRequired:
          "El paciente no tiene un consentimiento activo para esta campaña.",
        noPendingRewards:
          "No hay recompensas pendientes disponibles para esta campaña.",
        unsupportedIntent: "Intención de administrador no admitida.",
        internalServerError: "Error interno del servidor.",
      },
    },
    auditLog: {
      metaTitle: "Registro de auditoría",
      breadcrumb: "Registro de auditoría",
      title: "Registro de auditoría",
      description:
        "Registro de auditoría completo para el monitoreo de cumplimiento y seguridad",
      stats: {
        totalEntries: "Total de entradas",
        last24Hours: "Últimas 24 horas",
        uniqueActors: "Actores únicos",
        uniquePatients: "Pacientes únicos",
      },
      export: {
        title: "Exportar",
        fields: {
          format: "Formato",
          actor: "Actor",
          action: "Acción",
          resourceType: "Tipo de recurso",
          startDate: "Fecha de inicio",
          endDate: "Fecha de fin",
        },
        formats: {
          csv: "CSV",
          json: "JSON",
        },
        download: "Descargar exportación",
      },
      common: {
        allActors: "Todos los actores",
        allActions: "Todas las acciones",
        allResourceTypes: "Todos los tipos",
      },
      filters: {
        title: "Filtros",
        actor: "Actor",
        action: "Acción",
        resourceType: "Tipo de recurso",
        patientId: "ID del paciente",
        patientIdPlaceholder: "Introduce el ID del paciente",
        clear: "Limpiar filtros",
      },
      entries: {
        titleTemplate: "Entradas de auditoría ({total} en total)",
        empty: "No hay entradas de auditoría que coincidan con tus filtros.",
        actorSystem: "Sistema",
        patientTemplate: "Paciente: {name} ({email})",
        resourceTemplate: "Recurso: {resourceId}",
        headers: {
          action: "Acción",
          actor: "Actor",
          patient: "Paciente",
          resource: "Recurso",
          date: "Fecha",
        },
      },
      relativeFallback: "recientemente",
    },
  },
  supportWorkspace: {
    queue: {
      metaTitle: "Espacio de apoyo",
      subtitle: {
        caughtUp: "Todo al día.",
        trackingTemplate:
          "Siguiendo a {count} pacientes que necesitan atención.",
      },
      welcomeTemplate: "Bienvenido de nuevo, {name}",
      welcomeFallbackName: "Equipo de cuidadores",
      severities: {
        critical: "Crítico",
        high: "Prioridad alta",
        medium: "Prioridad media",
        low: "Prioridad baja",
      },
      sla: {
        overdue: "SLA vencido",
        due: "SLA vence en {time}",
        remaining: "{time} restante",
      },
      stats: {
        patientsInView: {
          label: "Pacientes en vista",
          help: "Coincide con tus filtros",
        },
        highPriority: {
          label: "Alta prioridad",
          help: "Alertas altas o críticas",
        },
        unreadMessages: {
          label: "Mensajes sin leer",
          help: "Hilos esperando tu respuesta",
        },
        pendingInvites: {
          label: "Invitaciones pendientes",
          help: "Cambios de acceso por revisar",
        },
      },
      controls: {
        title: "Controles de la cola",
        description: "Ajusta filtros, busca pacientes y actualiza tu vista.",
        searchPlaceholder: "Buscar pacientes",
        searchAriaLabel: "Buscar pacientes",
        searchButton: "Buscar",
        sortAriaLabel: "Ordenar cola",
        sortPlaceholder: "Ordenar cola",
        sortOptions: {
          attention: "Orden predeterminado",
          severity: "Mayor gravedad",
          unread: "Más elementos sin leer",
          name: "Nombre A–Z",
        },
        refresh: "Actualizar cola",
        refreshing: "Actualizando…",
        configureAlerts: "Configurar alertas",
      },
      filters: {
        labels: {
          all: "Todos",
          unread: "Sin leer",
          high: "Alta prioridad",
          "pending-invite": "Invitaciones pendientes",
        },
        descriptions: {
          all: "Todos los pacientes con una señal de atención abierta.",
          unread: "Pacientes con mensajes de soporte sin leer.",
          high: "Mostrar solo alertas de gravedad alta/crítica.",
          "pending-invite":
            "Invitaciones no aceptadas o cambios de acceso por revisar.",
        },
      },
      empty: {
        title: "Ningún paciente necesita atención",
        description:
          "Cuando lleguen nuevos mensajes, tareas o documentos, aparecerán aquí automáticamente.",
      },
      pagination: {
        template: "Página {page} de {totalPages} · {total} {unit}",
        unitSingular: "paciente",
        unitPlural: "pacientes",
        previous: "Anterior",
        next: "Siguiente",
      },
      patientCard: {
        needsAttention: "Requiere atención",
        counts: {
          messages: "Mensajes",
          tasks: "Tareas",
          documents: "Documentos",
        },
        openWorkspace: "Abrir espacio",
        openWorkspaceAria: "Abrir espacio para {name}",
      },
      attentionSummary: {
        unread_message: {
          label: "Mensaje sin leer",
          singular: "1 mensaje sin leer",
          pluralTemplate: "{count} mensajes sin leer",
        },
        overdue_todo: {
          label: "Tarea vencida",
          singular: "1 tarea vencida",
          pluralTemplate: "{count} tareas vencidas",
        },
        due_soon_todo: {
          label: "Tarea próxima a vencer",
          singular: "1 tarea próxima a vencer",
          pluralTemplate: "{count} tareas próximas a vencer",
        },
        new_document: {
          label: "Nuevo documento",
          singular: "1 nuevo documento",
          pluralTemplate: "{count} nuevos documentos",
        },
        manual_review: {
          label: "Revisión manual",
        },
        pending_invite: {
          label: "Invitación pendiente",
        },
        guideline_alert: {
          label: "Alerta de interpretación de guías",
        },
        compliance_audit: {
          label: "Auditoría de cumplimiento",
        },
      },
      attentionReasons: {
        unread_message: "Mensaje sin leer",
        overdue_todo: "Tarea vencida",
        due_soon_todo: "Tarea próxima a vencer",
        new_document: "Nuevo documento",
        manual_review: "Revisión manual",
        pending_invite: "Invitación pendiente",
        guideline_alert: "Alerta de interpretación de guías",
        compliance_audit: "Auditoría de cumplimiento",
      },
      attentionReasonDescriptions: {
        unread_message:
          "Un paciente o cuidador envió un mensaje nuevo que aún no se ha reconocido.",
        overdue_todo:
          "Una tarea de apoyo asignada a este paciente está vencida.",
        due_soon_todo:
          "Una tarea se acerca a su fecha de vencimiento en las próximas 48 horas.",
        new_document:
          "Un documento subido recientemente requiere revisión o aprobación de extracción.",
        manual_review:
          "Un administrador o un proceso automatizado marcó a este paciente para revisión manual.",
        pending_invite:
          "Una invitación no ha sido aceptada y está por caducar.",
        guideline_alert:
          "Los hallazgos de guías o de una segunda opinión requieren atención.",
        compliance_audit:
          "Cumplimiento o seguridad detectó actividad inusual que debe investigarse.",
      },
    },
    layout: {
      metaTitle: "Espacio del paciente",
      backToPatients: "Volver a pacientes",
      overviewDescription:
        "Resumen y centro de colaboración para este paciente.",
      fallbackPatientName: "Paciente",
      idLabelTemplate: "ID · {id}",
      preferredNameLabel: "Nombre preferido",
      preferredNameFallback: "No establecido",
      signedInAsLabel: "Sesión iniciada como",
      signedInAsFallback: "Equipo de cuidadores",
      primaryDiagnosisLabel: "Diagnóstico principal",
      primaryDiagnosisFallback: "No registrado",
      contextPrompt: "¿Necesitas más contexto?",
      manageSupportTeam: "Gestionar equipo de cuidadores",
      shortcuts: {
        title: "Atajos del espacio",
        description: "Accede rápido a pestañas y herramientas frecuentes.",
      },
      categories: {
        overview: "Resumen",
        care: "Coordinación de cuidados",
        clinical: "Análisis clínico",
        aiTools: "Inteligencia de IA",
        settings: "Configuración",
        navigation: "Menú de espacio de trabajo",
        patientWorkspace: "Espacio de trabajo del paciente",
      },
      tabs: {
        summary: "Resumen",
        documents: "Documentos",
        messages: "Mensajes",
        tasks: "Tareas",
        access: "Acceso",
        "research-contribution": "Contribución a I+D",
        guidelines: "Interpretaciones de guías",
        trials: "Ensayos clínicos",
        biomarkers: "Biomarcadores",
        timeline: "Línea de tiempo",
        assistant: "Asistente de IA",
        "self-reports": "Autorreportes",
        "deep-search": "Búsqueda profunda",
        "second-opinion": "Segunda opinión",
        "molecular-tumor-board": "Interpretaciones de patología molecular",
      },
    },
    molecularTumorBoard: {
      cardTitle: "Interpretaciones de patología molecular",
      cardDescription:
        "Revisa las interpretaciones de patología molecular del paciente.",
      viewOnlyTitle: "Acceso solo lectura",
      viewOnlyDescription:
        "Tienes acceso de solo lectura a las interpretaciones de patología molecular de este paciente. No puedes generar ni actualizar informes.",
      sourcesTitle: "Informes requeridos",
      sourcesDescription:
        "Estos informes deben estar disponibles (y extraídos) antes de que se pueda generar una interpretación.",
      historyTitle: "Historial",
      historyDescription: "Interpretaciones previas de patología molecular.",
      empty: "Aún no hay interpretaciones de patología molecular.",
      reportTitle: "Informe",
      reportDescription:
        "Ver el estado y la interpretación generada del análisis de patología molecular más reciente.",
    },
    assistant: {
      bannerTitle:
        "Conversaciones del paciente con el asistente de IA (solo lectura)",
      bannerDescription:
        "Estás viendo el historial de conversaciones del paciente con el asistente de IA. Como miembro del equipo de cuidadores, no puedes enviar mensajes en nombre del paciente.",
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
        "Esta es una vista de solo lectura de la conversación del paciente. El equipo de cuidadores no puede enviar mensajes en este hilo.",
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
        sending: "Enviando",
        read: "Leído",
        sent: "Enviado",
        delivered: "Entregado",
      },
      statusAriaTemplate: "Mensaje {status}",
      errors: {
        "patient-id-required": "Se requiere el ID del paciente.",
        "invalid-request": "Solicitud inválida",
        "content-required": "El mensaje no puede estar vacío",
        "send-failed": "No se pudo enviar el mensaje",
        "invalid-action": "Acción inválida",
        "manage-required":
          "Permisos insuficientes. Se requiere acceso de gestión.",
      },
      selectThreadPrompt: "Elige una conversación para ver mensajes",
      quickRepliesLabel: "Respuestas rápidas:",
      quickRepliesPlaceholder: "Seleccionar plantilla",
      textareaPlaceholder: "Escribe tu mensaje…",
      send: "Enviar",
      sending: "Enviando…",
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
    guidelines: {
      viewOnlyTitle: "Acceso solo lectura",
      viewOnlyDescription:
        "Tienes acceso de solo lectura a las interpretaciones de guías de este paciente. No puedes iniciar nuevos análisis ni seleccionar interpretaciones.",
      cardTitle: "Análisis de interpretación de guías NCCN",
      cardDescription:
        "Consulta el análisis de interpretación de guías del paciente basado en las guías de práctica clínica de la NCCN.",
      languageToggle: {
        legend: "Idioma de visualización",
        modes: {
          patient: "Idioma del paciente",
          my: "Mi idioma",
        },
        translating: "Traduciendo…",
        automatedNotice:
          "Traducción automática (no verificada). Compara con el informe original en el idioma del paciente antes de tomar decisiones.",
        errors: {
          translationFailed:
            "No se pudo traducir el informe. Inténtalo de nuevo.",
        },
      },
      noReport: "No hay datos de informe completo disponibles.",
      generatedTemplate: "Generado {time}",
      unknownTime: "desconocido",
      caregiverReport: {
        summaryTitle: "Resumen de apoyo para cuidadores",
        readinessTemplate: "Preparación {score}%",
        tumorGuidelineTitle: "Análisis de guía tumoral NCCN",
        tumorGuidelineDescription:
          "Revisa el diagnóstico, la estadificación, los biomarcadores, las rutas de tratamiento y el calendario para que el apoyo del cuidador siga conectado con el plan oncológico.",
        clarifyTitle: "Aclara esto antes de que el cuidado se complique",
        clarifyWithCareTeam: "Aclarar con el equipo de atención",
        watchlistTitle: "Vigilancia y escalamiento",
        watchNow: "Vigilar ahora",
        trackOverTime: "Seguir con el tiempo",
        longerTermConcern: "Preocupación a más largo plazo",
        watchlistEmpty:
          "No se generó una lista de vigilancia específica. Revisa el plan de cuidado con el equipo de oncología antes de asumir que no hay necesidades de monitoreo.",
        careCadenceTitle: "Ritmo de cuidado y calendario de tratamiento",
        cadenceEmpty:
          "No se generó un ritmo de cuidado. Pregunta al equipo qué vigilar antes de las visitas, después del tratamiento y cuando cambien los síntomas.",
        coordinationTitle: "Plan de preparación y coordinación",
        coordinationEmpty:
          "No se generaron pasos de preparación. Pregunta al equipo de oncología qué debe organizarse antes de la próxima visita o tratamiento.",
        tasks: "Tareas",
        cautions: "Precauciones",
        whyItMatters: "Por qué importa",
        preparationSteps: "Pasos de preparación",
        questionsTitle: "Preguntas para el equipo de atención",
        supportTitle: "Apoyo para cuidadores",
        nutritionTitle: "Nutrición y comodidad",
        supportActions: "Acciones de apoyo",
        stressTitle: "Estrés y apoyo de respaldo",
      },
      toasts: {
        analysisStarted: "Análisis de interpretación de guías iniciado.",
      },
      emptyState: {
        noGuidelineSelected:
          "Aún no se ha seleccionado ninguna interpretación de guía.",
        selectGuidelineButton: "Seleccionar una interpretación de guía",
        noAnalysisYet:
          "Aún no hay análisis disponible para esta interpretación de guía.",
        runAnalysisButton: "Ejecutar análisis",
      },
      selectorDialog: {
        title: "Seleccionar una interpretación de guía",
        description:
          "Elige una interpretación de guía para ejecutar el análisis.",
      },
    },
    timeline: {
      cardTitle: "Línea de tiempo de salud del paciente",
      cardDescription:
        "Consulta eventos e hitos de salud a lo largo del tiempo.",
      viewOnly: {
        title: "Acceso solo lectura",
        description:
          "Tienes acceso de solo lectura a la línea de tiempo. No puedes añadir ni modificar eventos.",
      },
      filters: {
        eventTypeLabel: "Tipo de evento",
        viewLabel: "Vista",
      },
      empty: "No se encontraron eventos para este paciente.",
      mockEvents: {
        initialConsultation: {
          title: "Consulta inicial",
          description:
            "Primera cita para hablar de síntomas e historial médico",
        },
        bloodWorkResults: {
          title: "Resultados de análisis de sangre",
          description: "Hemograma completo y panel metabólico realizados",
        },
        mriScan: {
          title: "Resonancia magnética",
          description: "Resonancia para evaluar daño articular",
        },
        treatmentPlanStarted: {
          title: "Inicio del plan de tratamiento",
          description: "Se inició fisioterapia y régimen de medicación",
        },
        progressReview: {
          title: "Revisión de progreso",
          description:
            "Control mensual para monitorear el progreso del tratamiento",
        },
        biomarkerUpdate: {
          title: "Actualización de biomarcadores",
          description: "Los marcadores de inflamación muestran mejoría",
        },
        medicalDocumentUpload: {
          title: "Carga de documento médico",
          description: "Se subió el informe de derivación del especialista",
        },
        medicationInteractionAlert: {
          title: "Alerta: interacción de medicamentos",
          description:
            "Se detectó una posible interacción entre los medicamentos actuales",
        },
        followUpAppointment: {
          title: "Cita de seguimiento",
          description: "Revisión trimestral con el médico de atención primaria",
        },
        newPrescription: {
          title: "Nueva receta",
          description: "Receta de medicamento actualizada",
        },
      },
    },
    biomarkers: {
      cardTitle: "Biomarcadores del paciente",
      cardDescription:
        "Sigue y supervisa los resultados de laboratorio y los biomarcadores del paciente a lo largo del tiempo.",
      viewOnlyTitle: "Acceso solo lectura",
      viewOnlyDescription:
        "Tienes acceso de solo lectura a los biomarcadores. No puedes añadir nuevas lecturas.",
      empty: "No se encontraron lecturas de biomarcadores para este paciente.",
      recentReadings: "Lecturas recientes",
      trends: "Tendencias",
      trendsPanel: {
        empty: "Aún no hay tendencias de biomarcadores.",
        descriptionFallback: "No hay descripción disponible.",
      },
      metrics: {
        trackedSingular: "Biomarcador seguido",
        trackedPlural: "Biomarcadores seguidos",
        flaggedSingular: "Valor marcado",
        flaggedPlural: "Valores marcados",
      },
      table: {
        empty: "No hay lecturas disponibles.",
        headers: {
          biomarker: "Biomarcador",
          value: "Valor",
          referenceRange: "Rango de referencia",
          date: "Fecha",
          status: "Estado",
        },
        status: {
          outOfRange: "Fuera de rango",
          normal: "Normal",
          notAssessed: "No evaluado",
          qualitative: "Cualitativo",
        },
        referenceRangeNa: "N/D",
      },
    },
    selfReports: {
      addReport: {
        trigger: "Añadir informe",
        title: "Añadir entrada de autorreporte",
        description:
          "Registra una nueva entrada de autorreporte para este paciente.",
        fieldLabels: {
          category: "Categoría",
          categoryPlaceholder: "Seleccionar categoría",
          symptom: "Síntoma",
          symptomPlaceholder: "p. ej., dolor de cabeza leve",
          notes: "Notas (opcional)",
          notesPlaceholder: "Detalles adicionales",
          severity: "Gravedad",
          severityPlaceholder: "Seleccionar gravedad",
          recordedAt: "Fecha de registro",
        },
        actions: {
          cancel: "Cancelar",
          submit: "Añadir informe",
          submitting: "Añadiendo…",
        },
      },
      toasts: {
        success: "Entrada de autorreporte añadida correctamente",
        error: "No se pudo añadir el autorreporte",
      },
    },
    deepSearch: {
      viewOnly: {
        title: "Acceso solo lectura",
        description:
          "Tienes acceso de solo lectura a las búsquedas profundas. No puedes iniciar nuevas búsquedas.",
      },
      cardTitle: "Búsqueda profunda en literatura",
      cardDescription:
        "Busca en la literatura médica hallazgos específicos del paciente.",
      actions: {
        newSearch: "Nueva búsqueda",
      },
      history: {
        title: "Historial de búsquedas",
      },
      newSearch: {
        heading: "Iniciar nueva búsqueda",
      },
      messages: {
        manageRequired:
          "Necesitas permisos de gestión para iniciar nuevas búsquedas.",
        empty: "No se encontraron búsquedas. Inicia una para comenzar.",
        selectFromHistory:
          "Selecciona una búsqueda del historial para ver los resultados.",
      },
      toasts: {
        started: "Búsqueda profunda iniciada correctamente",
        failed: "No se pudo iniciar la búsqueda",
        permission: "Necesitas permisos de gestión para ejecutar búsquedas",
      },
      errors: {
        "query-required": "La consulta es obligatoria.",
        "start-failed": "No se pudo iniciar la búsqueda.",
      },
      failed: {
        title: "Búsqueda fallida",
        description: "La búsqueda tuvo un error. Inténtalo de nuevo.",
      },
    },
    marketplace: {
      overview: {
        title: "Supervisión de la contribución a I+D",
        descriptionTemplate:
          "Revisa invitaciones de campaña, consentimientos e historial de exportación para {name}.",
        stats: {
          eligibleCampaigns: "Campañas elegibles",
          eligibleHint: "Según filtros de cohorte",
          activeConsents: "Consentimientos activos",
          activeHint: "Se excluyen pendientes o revocados",
          exportsRecorded: "Exportaciones registradas",
          exportsHint: "Incluye en cola y completadas",
        },
      },
      matches: {
        title: "Coincidencias de cohorte",
        description:
          "La automatización de Polaris actualiza las coincidencias cada noche. Usa esta lista para guiar las conversaciones del equipo de cuidadores antes de iniciar exportaciones.",
        empty: "Aún no hay coincidencias de cohorte.",
        headers: {
          campaign: "Campaña",
          reason: "Motivo",
          matched: "Coincidencia",
        },
        reasonFallback: "Cumple filtros de cohorte",
      },
      campaigns: {
        title: "Invitaciones a campañas",
        description:
          "El paciente gestiona el consentimiento desde su inicio. El equipo de cuidadores puede activar exportaciones actualizadas abajo cuando el consentimiento está activo.",
        empty: "Aún no se han emitido campañas para este paciente.",
        headers: {
          campaign: "Campaña",
          organization: "Organización",
          consent: "Consentimiento",
          reward: "Recompensa",
          updated: "Actualizado",
          actions: "Acciones",
        },
        invitePending: "Invitación en curso",
        independent: "Independiente",
      },
      consentStatus: {
        pending: "Pendiente",
        active: "Activo",
        revoked: "Revocado",
      },
      exports: {
        title: "Registro de exportaciones",
        description:
          "Sigue exportaciones anonimizadas y el estado de pagos por campaña.",
        empty: "Aún no se han generado exportaciones.",
        headers: {
          campaign: "Campaña",
          exported: "Exportado",
          sections: "Secciones",
          records: "Registros",
          payment: "Pago",
          reference: "Referencia",
          download: "Descargar",
        },
        paymentStatus: {
          pending: "Pendiente",
          processing: "Procesando",
          paid: "Pagado",
          failed: "Fallido",
        },
        copyReference: "Copiar referencia de pago",
        copied: "Copiado",
        download: "Descargar",
        expiresLabel: "Caduca {datetime}",
        linkExpired: "Enlace caducado",
      },
      actions: {
        export: "Generar exportación",
        exporting: "Exportando…",
      },
      toasts: {
        exportCreated: "Exportación creada",
        exportQueued: "Exportación en cola. Revisa abajo para ver el progreso.",
        exportQueuedWithCount:
          "Se pusieron en cola {count} registros para su entrega. Revisa abajo para ver el progreso.",
        exportFailed: "No se pudo exportar la información",
        referenceCopied: "Referencia copiada",
        referenceCopyFailed: "No se pudo copiar la referencia",
        clipboardUnavailable: "Acceso al portapapeles no disponible",
      },
      common: {
        na: "N/D",
        notAvailable: "No disponible",
      },
    },
    documentsPreview: {
      errors: {
        "missing-context": "Falta el contexto del documento.",
        permission: "Solo editores pueden realizar esta acción.",
        "note-required": "La nota no puede estar vacía.",
        "note-failed": "No se pudo añadir la nota.",
        "invalid-action": "Acción rápida inválida.",
        "status-failed": "No se pudo actualizar el estado del documento.",
        "job-required": "Se requiere el ID del trabajo.",
        "extraction-failed": "No se pudo aprobar la extracción.",
        "unsupported-action": "Acción no compatible.",
      },
      success: {
        "note-added": "Nota añadida.",
        "status-ready": "Documento marcado como listo.",
        "status-flagged": "Documento marcado para seguimiento.",
        "extraction-approved": "Extracción de IA aprobada.",
      },
    },
    documents: {
      title: "Biblioteca de documentos",
      empty:
        "No hay documentos disponibles. Anima al paciente a subir registros.",
      goToWorkspace: "Ir al espacio completo de documentos",
      untitled: "Documento sin título",
      mobileSummary: {
        text: "Tu biblioteca segura de expedientes médicos. La IA extrae datos clave y resume cada carga automáticamente.",
        nextStep: "Revisar último resumen",
      },
      header: {
        uploadedTemplate: "Subido {relative} · {type}",
      },
      metadata: {
        title: "Metadatos",
        type: "Tipo",
        source: "Fuente",
        priority: "Prioridad",
        uploaded: "Subido",
        uncategorized: "Sin categorizar",
      },
      loading: "Cargando hallazgos del documento…",
      summary: {
        title: "Resumen de IA",
        pending: "Resumen pendiente.",
        approve: "Aprobar extracción de IA",
        approving: "Aprobando…",
        helper:
          "Revisa y aprueba el resumen y puntos clave generados por IA antes de finalizarlos.",
        approved: "Aprobado",
        reviewedTemplate: "Revisado {relative} por {team}",
        reviewedByTeam: "equipo de cuidadores",
      },
      processing: {
        title: "Estado de procesamiento",
        jobStatus: "Estado del trabajo",
        stage: "Etapa",
        queuedAt: "En cola",
        completedAt: "Completado",
        queued: "en cola",
        inProgress: "Procesando",
        lastError: "Último error: {error}",
      },
      notes: {
        title: "Notas internas",
        placeholder: "Añadir nota interna…",
        save: "Guardar nota",
        empty: "Aún no hay notas.",
        authorTemplate: "Autor: {author}",
        supportAuthor: "Equipo de cuidadores",
      },
      footer: {
        openDetails: "Abrir detalles completos",
        markReady: "Marcar como listo",
        flagFollowUp: "Marcar para seguimiento",
        readOnly:
          "Puedes inspeccionar este documento, pero solo editores pueden aprobar extracciones de IA o actualizar metadatos.",
      },
      common: {
        notAvailable: "—",
      },
    },
    secondOpinion: {
      viewOnly: {
        title: "Acceso solo lectura",
        description:
          "Tienes acceso de solo lectura a las segundas opiniones de este paciente. No puedes generar nuevos informes.",
      },
      cardTitle: "Segunda opinión de IA",
      cardDescription:
        "Consulta informes de segunda opinión generados por IA basados en los análisis de interpretación de guías del paciente.",
      languageToggle: {
        legend: "Idioma de visualización",
        modes: {
          patient: "Idioma del paciente",
          my: "Mi idioma",
        },
        translating: "Traduciendo…",
        automatedNotice:
          "Traducción automática (no verificada). Compara con el informe original en el idioma del paciente antes de tomar decisiones.",
        errors: {
          translationFailed:
            "No se pudo traducir el informe. Inténtalo de nuevo.",
        },
      },
      toasts: {
        started: "Generación de segunda opinión iniciada",
        alreadyLatest: "El último informe ya coincide con los datos actuales.",
        failed: "No se pudo generar el informe",
      },
      errors: {
        server_config:
          "Error de configuración del servidor. Inténtalo de nuevo.",
        unexpected_error: "Ocurrió un error inesperado.",
        unknown_intent: "Solicitud desconocida.",
        missing_guideline:
          "Se requiere un análisis de interpretación de guías.",
        missing_analysis_context: "Falta el contexto de análisis.",
      },
      messages: {
        noAnalyses:
          "No se encontraron análisis de interpretación de guías. Ejecuta primero un análisis de interpretación de guías antes de solicitar una segunda opinión.",
        manageRequired:
          "Necesitas permisos de gestión para generar nuevos informes de segunda opinión.",
      },
      form: {
        analysisLabel: "Seleccionar análisis de interpretación de guías",
        notAvailable: "N/D",
        questionLabel: "Pregunta opcional",
        questionPlaceholder:
          "Haz una pregunta específica para la segunda opinión…",
      },
      actions: {
        generate: "Generar segunda opinión",
      },
      report: {
        title: "Informe de segunda opinión",
        subtitleTemplate: "Basado en análisis de {guideline}",
        badge: "Generado",
      },
    },
    access: {
      permission: {
        title: "Tu nivel de permiso",
        labels: {
          admin: "Administrador",
          edit: "Puede gestionar",
          view: "Solo lectura",
          none: "Sin acceso directo",
        },
        status: {
          fullAccess: "Acceso completo",
          waiting: "Esperando aceptación de invitación",
        },
        request: {
          title: "¿Necesitas gestionar documentos o tareas?",
          description:
            "Solicita acceso elevado para que el paciente lo apruebe.",
          buttons: {
            default: "Solicitar acceso de gestión",
            requesting: "Solicitando…",
            sent: "Solicitud enviada",
          },
          success:
            "Solicitud enviada. El paciente recibirá una notificación para revisarla.",
          errorFallback: "No se pudo enviar la solicitud.",
          errors: {
            "patient-id-required": "Se requiere el ID del paciente.",
            "only-caregiver":
              "Solo los miembros del equipo de cuidadores pueden solicitar acceso de gestión.",
            "relationship-not-found": "No se encontró la relación de apoyo.",
            "caregiver-not-active":
              "Solo los cuidadores activos pueden solicitar acceso de gestión.",
            "already-has-manage-access": "Ya tienes acceso de gestión.",
            "request-failed": "No se pudo enviar la solicitud.",
            "unsupported-action": "Acción no compatible.",
          },
        },
      },
      caregivers: {
        title: "Acceso del equipo de cuidadores",
        empty:
          "No hay miembros del equipo de cuidadores conectados a este paciente.",
        pendingName: "Miembro de apoyo pendiente",
        pendingEmail: "Esperando aceptación",
        acceptedAtTemplate: "Aceptado {relative}",
        invitedAtTemplate: "Invitado {relative}",
      },
      audit: {
        title: "Actividad reciente",
        timeframeLabel: "Periodo",
        timeframePlaceholder: "Periodo",
        filterLabel: "Filtro",
        filterPlaceholder: "Toda la actividad",
        timeframes: {
          all: "Todo el tiempo",
          "24h": "Últimas 24 horas",
          "7d": "Últimos 7 días",
          "30d": "Últimos 30 días",
        },
        filters: {
          all: "Toda la actividad",
        },
        empty: {
          none: "Aún no se ha registrado actividad en el espacio de trabajo.",
          filtered: "No hay actividad que coincida con tu filtro.",
        },
        actorFallback: "Sistema",
        resourceIdLabel: "ID de recurso: {id}",
        actions: {
          showMore: "Mostrar más",
          showLess: "Mostrar menos",
        },
        roles: {
          admin: "Administrador",
          patient: "Paciente",
          supportTeam: "Cuidadores",
          unknown: "Desconocido",
        },
        resourceTypes: {
          patient_workspace: "Espacio del paciente",
          document: "Documento",
          message: "Mensaje",
          message_thread: "Hilo de mensajes",
          task: "Tarea",
          caregiver_access: "Acceso de cuidador",
          audit_log: "Registro de auditoría",
          data_campaign: "Campaña de datos",
          credits: "Créditos",
        },
      },
      relationshipStatus: {
        accepted: "Activo",
        pending: "Pendiente",
        revoked: "Revocado",
        unknown: "Desconocido",
      },
      relativeFallback: "recientemente",
    },
    summary: {
      overview: {
        label: "Resumen del paciente",
        diagnosisLabel: "Diagnóstico principal: {diagnosis}",
        buttons: {
          documents: "Documentos",
          tasks: "Tareas",
          messages: "Mensajes",
        },
      },
      clinicalSummary: {
        title: "Resumen clínico",
        regenerate: "Regenerar",
        regeneratingToast: "Regenerando resumen clínico…",
        generating: "Generando…",
        delayed: "Con demora; reintentando automáticamente…",
        failed: "No se pudo generar el resumen clínico.",
        queueFailed: "No se pudo poner en cola la tarea de resumen clínico.",
        regenerateFailed: "No se pudo regenerar el resumen clínico.",
        empty: "El resumen clínico aún no está disponible.",
        noSnapshot: "No hay contexto de instantánea del paciente disponible.",
      },
      insights: {
        guideline: {
          title: "Hallazgos de guías",
          empty:
            "Aún no se ha generado un análisis de guías para este paciente.",
          cta: "Ver guías",
        },
        secondOpinion: {
          title: "Segunda opinión",
          empty:
            "No se ha producido un informe de segunda opinión para este paciente.",
          cta: "Revisar informe",
        },
      },
      documents: {
        title: "Documentos recientes",
        empty: "Aún no se han subido documentos.",
        metaTemplate: "{status} • {relative}",
        viewAll: "Ver todos los documentos",
      },
      tasks: {
        title: "Tareas abiertas",
        empty: "No hay tareas del equipo de cuidadores abiertas.",
        dueTemplate: "Vence {relative}",
        noDueDate: "Sin fecha de vencimiento",
        viewAll: "Revisar todas las tareas",
        openMessages: "Abrir mensajes",
      },
      messages: {
        title: "Mensajes",
        unreadTemplate:
          "{count} mensaje{suffix} sin leer esperando tu respuesta.",
        unreadSuffixPlural: "s",
        caughtUp: "Todo al día: no hay mensajes sin leer.",
        recentEmpty:
          "Aún no hay conversaciones. Inicia un hilo desde la pestaña Mensajes.",
        viewAll: "Ver todos los mensajes",
      },
      insightCard: {
        updatedTemplate: "Actualizado {relative}",
        noActivity: "Sin actividad",
      },
      relativeFallbacks: {
        unknown: "desconocido",
        recently: "recientemente",
      },
    },
    trials: {
      viewOnlyTitle: "Acceso de solo lectura",
      viewOnlyDescription:
        "Tienes acceso de solo lectura a los ensayos clínicos de este paciente. No puedes iniciar una nueva búsqueda de coincidencias.",
      cardTitle: "Coincidencia de ensayos clínicos",
      toasts: {
        started: "Búsqueda de coincidencias de ensayos iniciada",
        failed: "No se pudo iniciar la búsqueda de coincidencias.",
      },
      status: {
        running: "Búsqueda de coincidencias en curso",
        lastRun: "Última ejecución",
        completedTemplate: "Completado {distance}",
        failed: "Falló el último intento",
        processing: "Procesando ensayos…",
      },
      matches: {
        none: "Aún no se encontraron ensayos.",
        singular: "1 ensayo guardado de la última ejecución.",
        plural: "{count} ensayos guardados de la última ejecución.",
      },
      assessment: {
        label: "Profundidad de evaluación",
        optionTemplate: "Top {count} ensayo{s}",
        description: "Revisaremos en detalle los primeros {limit} ensayos.",
      },
    },
    patientExperience: {
      landingContent: {
        hero: {
          title: "Un compañero más sereno para cada viaje contra el cáncer.",
          subtitle:
            "Polaris reúne tus registros, resalta lo que requiere atención y mantiene alineado a tu equipo de cuidadores para que las decisiones se sientan fundamentadas, no apresuradas.",
          primaryCta: {
            label: "Iniciar sesión",
            to: "/auth/sign-in",
          },
          secondaryCta: {
            label: "Explorar el recorrido",
            to: "#journey",
          },
          reassurance:
            "Acceso controlado por el paciente • Flujos vinculados a fuentes • Se recomienda revisión clínica",
        },
        promises: [
          {
            title: "Entiende cada documento",
            body: "Información en lenguaje claro y contexto clínico convierten notas de alta, informes de patología y resultados de laboratorio en próximos pasos que puedes tomar.",
          },
          {
            title: "Mantente al día en equipo",
            body: "Ve próximas citas, tareas y cambios en biomarcadores de un vistazo; luego comparte un resumen con quienes te acompañan.",
          },
          {
            title: "Pregunta con confianza",
            body: "El asistente de Polaris explica resultados, redacta puntos de conversación y recuerda lo que tu equipo habló para que nunca empieces de cero.",
          },
        ],
        journey: {
          heading: "Cómo Polaris camina a tu lado",
          lead: "Desde la primera carga hasta cada seguimiento, reducimos el ruido para que puedas respirar.",
          steps: [
            {
              stage: "01",
              title: "Reúne y organiza",
              description:
                "Sube PDFs, escaneos o fotos desde el correo. Polaris mantiene los originales seguros y crea un registro estructurado automáticamente.",
              helper:
                "Trae todo lo que ya tienes: no se requiere ingresar datos manualmente.",
            },
            {
              stage: "02",
              title: "Ve lo importante",
              description:
                "Valores clave de laboratorio, hitos de tratamiento y resúmenes de IA aparecen lado a lado para que siempre sepas lo más reciente.",
              helper:
                "La línea de tiempo, las tendencias de biomarcadores y los documentos se mantienen sincronizados para ti y tu equipo de cuidadores.",
            },
            {
              stage: "03",
              title: "Prepárate para las consultas",
              description:
                "Genera resúmenes de visita con preguntas para hacer, cambios para mencionar y guía alineada con NCCN para revisar.",
              helper:
                "Descarga o comparte el resumen de forma segura con quien asista a la cita.",
            },
            {
              stage: "04",
              title: "Comparte y decide en conjunto",
              description:
                "Invita a miembros del equipo de cuidadores a un espacio de trabajo controlado, o contribuye datos anonimizados a la investigación según tus condiciones.",
              helper:
                "Tú eliges quién ve qué: el consentimiento es granular, revocable y queda registrado.",
            },
          ],
        },
        careNetwork: {
          heading: "Apoyo también para tu equipo",
          lead: "El cáncer no le sucede a una sola persona. Polaris mantiene a todos alineados sin crearte más trabajo.",
          points: [
            {
              title: "Resúmenes compartidos",
              body: "Envía un resumen personalizado a familiares o amigos para que lleguen informados y listos para ayudar.",
            },
            {
              title: "Notas privadas",
              body: "Registra cómo te sientes, añade preguntas o anota consejos del médico; el equipo de cuidadores solo ve lo que compartes.",
            },
            {
              title: "Claridad en emergencias",
              body: "Imprime o exporta un resumen de tratamiento de una página para visitas urgentes o nuevos especialistas.",
            },
          ],
          note: "Cambia entre modo paciente y modo equipo de cuidadores en cualquier momento. Polaris adapta el lenguaje, las sugerencias y las alertas al rol en el que estés.",
        },
        metrics: [
          {
            label: "Minutos ahorrados antes de las citas",
            value: "36",
          },
          {
            label: "Documentos traducidos a lenguaje claro",
            value: "1,200+",
          },
          {
            label:
              "Miembros del equipo de cuidadores invitados a espacios de trabajo de Polaris",
            value: "900+",
          },
        ],
        trust: {
          heading: "Creado para ganarse tu confianza",
          lead: "Combinamos IA moderna con salvaguardas clínicas para que siempre sepas de dónde provienen los hallazgos.",
          badges: [
            {
              label: "Tus datos siguen siendo tuyos",
              body: "Almacenamiento propiedad del paciente con controles de consentimiento explícitos, cifrado en reposo y en tránsito.",
            },
            {
              label: "IA explicable",
              body: "Cada recomendación cita el documento fuente, la guía NCCN o los criterios de ensayos que la informaron.",
            },
            {
              label: "Alineado con expertos",
              body: "Desarrollado con expertos en oncología y alineado con los estándares NCCN para que las conversaciones se mantengan basadas en evidencia.",
            },
          ],
        },
        dataTransparency: {
          heading: "Tus datos, bajo tu control",
          description:
            "Diseñamos Polaris para que puedas ver exactamente cómo se usa tu información y cambiar de opinión en cualquier momento.",
          points: [
            {
              title: "Un panel de control de consentimiento",
              body: "Revisa cada solicitud de investigación, revoca el acceso al instante y consulta el estado de pago en tiempo real.",
            },
            {
              title: "Historial listo para auditoría",
              body: "Cada descarga de documentos, ejecución de IA y compartición con el equipo de cuidadores queda registrada para que puedas consultarla o exportarla después.",
            },
            {
              title: "Costos de IA transparentes",
              body: "Mostramos el uso de tokens y detalles de procesamiento para que entiendas dónde ayuda la automatización y cuánto cuesta.",
            },
          ],
        },
        testimonial: {
          quote:
            "Polaris convirtió una carpeta llena de archivos en una historia clara de mi atención. Mi hermana y yo por fin nos sentimos preparadas al entrar a cada consulta.",
          attribution:
            "Maya y Lina, navegando juntas un cáncer de mama en estadio II",
        },
        outro: {
          heading: "¿Listo para sentir más calma sobre lo que viene?",
          body: "Crea tu espacio de trabajo seguro, invita a quienes te apoyan y deja que Polaris se encargue de la organización.",
          primaryCta: {
            label: "Crear una cuenta",
            to: "/auth/sign-up",
          },
          secondaryCta: {
            label: "Iniciar sesión",
            to: "/auth/sign-in",
          },
          note: "No se requiere pago. Trae los registros que ya tienes: nos adaptamos a ti.",
        },
      },
      dashboardContent: {
        todaysBriefTitle: "Resumen de Polaris de hoy",
        todaysBriefLead:
          "Esto es lo último sobre tu papeleo, citas y señales de salud. Toma lo que necesites y vuelve cuando quieras.",
        assistantTagline:
          "El asistente de Polaris puede resumir documentos, explicar cambios en laboratorios y redactar puntos de conversación para tu próxima consulta.",
        metricLabels: {
          pendingDocuments: "Elementos pendientes de revisión",
          upcomingEvents: "Citas programadas",
          assistantStatus: "Estado del análisis de guías",
          totalDocuments: "Documentos organizados",
          careTeam: "Personas en tu círculo de apoyo",
          biomarkers: "Señales de salud rastreadas",
          assistantResponses: "Respuestas de IA esta semana",
        },
        aiSummaryCallToActions: [
          "Revisar documentos recientes",
          "Revisar tus señales de salud",
          "Registrar cómo te sientes",
        ],
        encouragement:
          "El progreso no es una línea recta. Polaris mantiene todo organizado para que puedas enfocarte en descansar cuando lo necesites.",
      },
      reminderContent: {
        title: "Mantente suavemente al día",
        description:
          "Define la cadencia y los canales que se sientan de apoyo: resúmenes por email, recordatorios por SMS o check-ins en la app.",
        cadenceLabels: {
          daily: "Check-in diario",
          weekly: "Resumen semanal",
          monthly: "Resumen mensual",
        },
        channelDescriptions: {
          email:
            "Los recordatorios por email reúnen nuevos documentos, próximas citas y aspectos destacados de laboratorio.",
          sms: "Los recordatorios por SMS llegan con suavidad cuando estás lejos de tu computadora.",
          push: "Las notificaciones push aparecen cuando has iniciado sesión en la web.",
        },
        previewHeading: "Ejemplo de recordatorio",
        previewBody:
          "¡Buenos días! Un nuevo resultado de laboratorio está listo para revisar. Mañana a las 2:30 p. m.: control de oncología en North Clinic. Toca para abrir tus documentos en Polaris.",
      },
    },
  },
  dashboard: {
    title: "Inicio",
    uploadDocument: "Subir registro",
    reviewTimeline: "Ver cronología",
    inviteSupportTeam: "Invitar a alguien",
    getSecondOpinion: "Segunda opinión",
    greeting: "¡Hola, {preferredName}!",
    greetingFallback: "¡Hola!",
    header: {
      assistant: {
        ready: "Asistente de IA listo",
        inactive: "Asistente de IA inactivo",
        lastSessionTemplate: "Última sesión {timestamp}",
        promptsTemplate: "Preguntas {count}",
        promptsThisWeekLabel: "Preguntas de esta semana",
        repliesTemplate: "Respuestas {count}",
      },
      careCircle: {
        label: "Círculo de cuidado",
        membersSingular: "{count} persona en el círculo de cuidado",
        membersPlural: "{count} personas en el círculo de cuidado",
      },
      quickActions: "Acciones rápidas",
    },
    sidebar: {
      patientHub: "Centro del paciente",
      carePlanVersionTemplate: "Plan de cuidados v{version}",
      items: {
        overview: "Inicio",
        supportTeam: "Círculo de cuidado",
        documents: "Mis registros",
        selfReports: "Notas de síntomas",
        todos: "Tareas",
        messages: "Mensajes",
        timeline: "Cronología",
        biomarkers: "Resultados de laboratorio",
        guidelines: "Guía de cuidado",
        deepSearch: "Investigación",
        molecularTumorBoard: "Ayuda con informe genómico",
        trials: "Ensayos clínicos",
        assistant: "Asistente",
        marketplace: "Contribución a la investigación",
        explore: "Explorar",
      },
    },
    bottomNav: {
      ariaLabel: "Navegación inferior",
      items: {
        home: "Inicio",
        assistant: "Asistente",
        documents: "Registros",
        todos: "Tareas",
        timeline: "Cronología",
        explore: "Explorar",
        messages: "Mensajes",
        patients: "Pacientes",
        more: "Más",
      },
    },
    explore: {
      breadcrumb: "Explorar",
      pageTitle: "Explorar herramientas",
      pageDescription:
        "Herramientas extra que puedes usar cuando estés listo para más detalle.",
      hisExport: "Entrada clínica para HIS/EMR",
      hisExportDescription:
        "Genera un borrador clínico vinculado a fuentes para la revisión por profesionales clínicos con licencia antes de su uso en HIS/EMR.",
      hisExportRequiresGuideline:
        "Ejecuta primero el análisis de guías para habilitar esta función.",
      hisExportUnavailable:
        "No disponible hasta que existan controles de verificación de fuentes y revisión por profesionales clínicos con licencia.",
      hisExportGuidelineDate: "Basado en el análisis de guías del {date}",
      patientEducation: "Informe de educación para el paciente",
      patientEducationDescription:
        "Genera un informe en lenguaje claro para que el paciente se lo lleve a casa.",
      proFeatureCost: "{credits} créditos",
      hisExportFields: {
        diagnosis: "Diagnóstico",
        staging: "Estadificación",
        treatmentPlan: "Plan de tratamiento",
        medications: "Medicamentos",
        biomarkers: "Biomarcadores",
        narrative: "Narrativa",
      },
      copyToClipboard: "Copiar al portapapeles",
      copiedToClipboard: "¡Copiado!",
      downloadPdf: "Descargar PDF",
      openTool: "Abrir",
      runAll: {
        title: "Ejecutar todos los análisis",
        description:
          "Inicia juntos los análisis de guías, segunda opinión, ensayos y moleculares.",
        button: "Ejecutar todos",
        running: "Iniciando...",
        earlierSnapshot:
          "Estos resultados usan una instantánea anterior del paciente. Inicia un nuevo análisis para incluir los registros más recientes.",
        noGuidelineNotice:
          "No se encontró una guía compatible para esta instantánea del paciente.",
        statuses: {
          notApplicable: "No aplicable",
          guidelineUnavailable: "No disponible — requiere una guía compatible",
        },
        secondOpinionErrors: {
          incomplete:
            "El informe terminó antes de completarse y no se publicó.",
          missingSections:
            "Al informe le faltaban secciones obligatorias y no se publicó.",
          diagnosticReview:
            "La revisión diagnóstica no pudo validarse de forma segura.",
          treatmentReview:
            "La revisión del tratamiento no pudo validarse de forma segura.",
          actionSections:
            "Las secciones de acciones no pudieron validarse de forma segura.",
          invalid: "El informe no pudo validarse de forma segura.",
          retry: "Reintentar",
        },
        conditionTieDescription:
          "Los registros contienen varios diagnósticos primarios posibles. Selecciona el diagnóstico confirmado por el equipo asistencial antes de ejecutar los análisis.",
        verificationReminder: {
          title: "Revisa la información extraída",
          description:
            "Los datos extraídos por IA pueden estar incompletos o ser incorrectos. Compáralos con el documento original antes de usar estos análisis.",
        },
        toasts: {
          started: "Los análisis están en curso.",
          partialFailureTemplate:
            "Iniciado con problemas. Error al iniciar: {tools}.",
          allFailedTemplate:
            "No se pudieron iniciar los análisis. Error al iniciar: {tools}.",
          noRecommendations:
            "Aún no hay recomendaciones de guías listas. Inténtalo de nuevo.",
          paymentRequired:
            "Créditos insuficientes para ejecutar todos los análisis.",
          failed: "No se pueden ejecutar todos los análisis en este momento.",
        },
      },
      tools: {
        guidelines: {
          description:
            "Compara tus registros con guías de cuidado y obtén preguntas para tu consulta.",
        },
        secondOpinion: {
          description:
            "Una revisión estructurada que resalta temas para hablar con tu médico.",
        },
        deepSearch: {
          description: "Busca y resume investigación médica con citas.",
        },
        trials: {
          description:
            "Explora ensayos clínicos que podrían coincidir con tu diagnóstico e historial.",
        },
        molecularTumorBoard: {
          description:
            "Entiende informes genómicos y de patología con un lenguaje más claro.",
        },
        selfReports: {
          description:
            "Registra síntomas, efectos secundarios y cómo te sientes con el tiempo.",
        },
        messages: {
          description:
            "Envía mensajes de forma segura a tu círculo de cuidado.",
        },
        marketplace: {
          description:
            "Opcionalmente contribuye datos a programas de investigación (con consentimiento).",
        },
      },
    },
    sidebarCaregiver: {
      sidebarTitle: "Equipo de apoyo",
      recentPatients: "Pacientes recientes",
      supportHub: "Centro de apoyo",
      proxyPatients: "Pacientes representados",
      proxyPatientsCountTemplate: "Pacientes representados ({count})",
      patientsCountTemplate: "Personas a las que apoyo ({count})",
      items: {
        overview: "Inicio",
        myPatients: "Personas a las que apoyo",
        todos: "Tareas",
        messages: "Mensajes",
      },
      roleCard: {
        title: "Rol de apoyo",
        description:
          "Puedes ver registros compartidos y enviar mensajes de forma segura, según el acceso que te otorgue cada persona.",
      },
    },
    access: {
      audit: {
        title: "Actividad reciente",
        timeframeLabel: "Período",
        timeframePlaceholder: "Período",
        filterLabel: "Filtrar",
        filterPlaceholder: "Toda la actividad",
        timeframes: {
          all: "Todo el tiempo",
          "24h": "Últimas 24 horas",
          "7d": "Últimos 7 días",
          "30d": "Últimos 30 días",
        },
        filters: {
          all: "Toda la actividad",
        },
        empty: {
          none: "Aún no se ha registrado actividad en el espacio de trabajo.",
          filtered: "Ninguna actividad coincide con tu filtro.",
        },
        actorFallback: "Sistema",
        actions: {
          showMore: "Mostrar más",
          showLess: "Mostrar menos",
        },
        roles: {
          admin: "Administrador",
          patient: "Paciente",
          supportTeam: "Cuidadores",
          unknown: "Desconocido",
        },
        resourceTypes: {
          patient_workspace: "Espacio del paciente",
          document: "Documento",
          message: "Mensaje",
          message_thread: "Hilo de mensajes",
          task: "Tarea",
          caregiver_access: "Acceso de cuidador",
          audit_log: "Registro de auditoría",
          data_campaign: "Campaña de datos",
          credits: "Créditos",
        },
      },
      relativeFallback: "recientemente",
    },
    overview: {
      title: "Tu inicio",
      breadcrumb: "Inicio",
      welcomeBack: "¡Qué alegría verte!",
      healthSummary: "Este es tu resumen de salud al día de hoy.",
      mobileSummary: {
        withFlaggedBiomarkers:
          "Tus resultados de laboratorio requieren atención: {count} señalados.",
        withTasks: "Tienes {count} tareas pendientes para revisar.",
        withDocuments: "Tus registros más recientes se están procesando.",
        allClear:
          "Todo se ve bien. Revisa tu línea de tiempo para ver actualizaciones.",
        nextStep: "Ver detalles",
      },
      nextSteps: {
        firstTimeTitle: "Empieza aquí",
        firstTimeDescription:
          "Sube tu primer registro y organizaremos los detalles clave por ti.",
        title: "Próximos pasos",
        description: "Una lista corta para ayudarte a sentirte más organizado.",
        allSetTitle: "Ya está todo listo",
        allSetDescription: "Elige qué te gustaría hacer a continuación.",
        progressTemplate: "{completed} de {total} completado",
        addTask: "Añadir una tarea",
        steps: {
          upload: "Subir un registro",
          reviewProcessed:
            "Esperar y revisar el contenido procesado del registro",
          invite: "Invita a alguien a tu círculo de cuidado",
          tasksOrNotes: "Añade una tarea o una nota de síntomas",
        },
      },
      pendingReviews: "Próximas tareas",
      document: "documento",
      documents: "documentos",
      upcomingEvents: "Próximos eventos",
      none: "Ninguno",
      assistantStatus: "Estado del análisis de guías",
      ready: "Listo",
      wakingUp: "Despertando",
      totalDocuments: "Total de documentos",
      timelineEventsTracked: "Eventos rastreados",
      biomarkersTracked: "Biomarcadores rastreados",
      selfReportsThisWeek: "Autorreportes esta semana",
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
      timelineStartsHere: "Tu línea de tiempo de salud comienza aquí",
      timelineStartsHereDescription:
        "Al subir documentos, los hitos clave aparecerán solos. También puedes añadir tus propios eventos, como citas o tratamientos.",
      openTimeline: "Abrir línea de tiempo",
      visitBrief: "¿Necesitas un resumen de visita?",
      visitBriefDescription:
        "Inicia una entrada en la línea de tiempo para generar un resumen imprimible para tu próxima cita.",
      createTimelineEntry: "Crear entrada",
      biomarkerHighlights: "Destacados de laboratorio",
      biomarkerHighlightsDescription:
        "Tus últimos resultados de laboratorio y análisis impulsado por IA.",
      trackedBiomarker: "biomarcador rastreado",
      trackedBiomarkers: "biomarcadores rastreados",
      flaggedValue: "valor marcado",
      flaggedValues: "valores marcados",
      trackFirstBiomarker: "Rastrea tu primer resultado de laboratorio",
      trackFirstBiomarkerDescription:
        "Los registros que añadas cargarán automáticamente los resultados de laboratorio aquí. Registra una lectura manualmente si quieres capturar algo que aún no esté en tu historial.",
      logBiomarker: "Registrar resultado de laboratorio",
      baselineLabsTip:
        "Sube análisis de referencia de los últimos 90 días: Polaris resaltará los valores fuera de rango al instante.",
      observed: "Observado",
      range: "Rango",
      selfReportedNotes: "Notas de síntomas",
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
      addSelfReport: "Agregar autorreporte",
      sharingPatternTip:
        "¿Compartes un patrón con tu equipo? Etiqueta tu nota para que reciban la actualización en su resumen.",
      symptom: "Síntoma:",
      unableToLoadDashboard: "No se pudo cargar el inicio",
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
              title: "Espacio de trabajo de búsqueda profunda",
              description:
                "Plantea preguntas complejas sobre tus documentos, la investigación más reciente y conjuntos de datos de referencia; Polaris cita las fuentes en cada respuesta.",
              tag: "Investigación",
              highlights: [
                "Respuestas entre documentos",
                "Hallazgos guardados",
              ],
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
      title: "Inicio del equipo de cuidadores",
      metaTitle: "Inicio del equipo de cuidadores",
      nameFallback: "Miembro del equipo de cuidadores",
      breadcrumb: "Inicio",
      goToQueue: "Ir a la cola",
      myPatients: "Mis pacientes",
      welcomeBack: "¡Hola de nuevo, {name}!",
      supportingPatient: "Estás cuidando a {count} paciente.",
      supportingPatients: "Estás cuidando a {count} pacientes.",
      description:
        "Este es tu espacio para gestionar invitaciones, revisar actualizaciones y comunicarte de forma segura.",
      professionalMembership: {
        title: "Membresía",
        enabledBadge: "Profesional",
        disabledBadge: "Estándar",
        enabledDescription:
          "La membresía profesional está activa. Puedes acceder al generador de entrada clínica HIS/EMR y a las herramientas de educación para pacientes desde este panel.",
        disabledDescription:
          "La membresía profesional aún no está activa en esta cuenta.",
      },
      uploadLinks: {
        title: "Enlace de subida para el paciente",
        description:
          "Comparte un enlace de un solo uso para que este paciente pueda subir registros sin iniciar sesión. El enlace caduca en 24 horas.",
        createButton: "Crear enlace de subida",
        creating: "Creando…",
        activeBadge: "Activo",
        revokedBadge: "No disponible",
        copyButton: "Copiar enlace",
        revokeButton: "Revocar enlace",
        revoking: "Revocando…",
        empty: "No se ha creado ningún enlace de subida para este paciente.",
        activeDescription:
          "Cualquier persona con esta URL puede realizar una subida para este paciente gestionado antes de que caduque el enlace.",
        revokedDescription:
          "Este enlace ha caducado, se ha utilizado o se ha revocado. Crea un nuevo enlace cuando vuelvas a necesitar realizar subidas.",
        agreementAcceptedTemplate: "Acuerdo aceptado el {date}",
        lastUsedTemplate: "Último uso el {date}",
        neverUsed: "Aún no utilizado",
        toasts: {
          created: "El enlace de subida está listo.",
          revoked: "Enlace de subida revocado.",
          copied: "Enlace de subida copiado.",
          copyFailed:
            "No se pudo copiar el enlace. Selecciónalo y cópialo manualmente.",
          failed: "Error en la acción del enlace de subida.",
        },
      },
      professionalTools: {
        title: "Herramientas profesionales",
        badge: "Profesional",
        description:
          "Inicia informes orientados a clínicos para pacientes representados directamente desde tu panel.",
        hisExportTitle: "Generador de entrada clínica HIS/EMR",
        hisExportDescription:
          "Genera entradas clínicas estructuradas y notas narrativas aptas para sistemas médicos.",
        patientEducationTitle: "Informe de educación para el paciente",
        patientEducationDescription:
          "Crea materiales educativos en lenguaje sencillo para que pacientes y familias se los lleven.",
        launchTitle: "Iniciar para un paciente representado",
        launchLabel: "Abrir Explorar de {name}",
        patientNameFallback: "paciente representado",
        noProxyPatients:
          "Crea un paciente representado para desbloquear estas herramientas en un espacio específico del paciente.",
      },
      activePatients: "Pacientes activos",
      secureAccess: "Acceso seguro",
      pendingInvitations: "Invitaciones pendientes",
      waitingResponse: "Esperando tu respuesta",
      unreadThreads: "Conversaciones no leídas",
      newMessages: "Nuevos mensajes para revisar",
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
      priorityInbox: {
        title: "Bandeja de prioridad",
        description: "Elementos urgentes que requieren tu atención inmediata.",
        viewAll: "Ver cola completa",
      },
      upcomingTasks: {
        title: "Tareas próximas",
        description: "Tareas programadas y plazos para tus pacientes.",
        empty: "No hay tareas próximas.",
        dueToday: "Vence hoy",
        overdueLabel: "Tareas vencidas",
      },
      quickActions: {
        openQueue: "Abrir cola",
        newMessage: "Nuevo mensaje",
        viewPatients: "Ver pacientes",
      },
      creditsCard: {
        title: "Créditos",
        unavailable: "Créditos no disponibles",
        cta: "Comprar créditos",
        analysesRemaining: {
          singular: "análisis restante",
          pluralTemplate: "análisis restantes",
        },
        balance: "Saldo",
        freeTrial: "Prueba gratuita",
        used: "Usados",
        freeTrialProgress:
          "{remaining} de {total} créditos gratuitos restantes",
      },
      proxy: {
        sectionTitle: "Pacientes representados",
        createButton: "Crear paciente representado",
        createTitle: "Crear paciente representado",
        createDescription:
          "Crea una cuenta de paciente que administras en su nombre.",
        creating: "Creando…",
        nameLabel: "Nombre completo",
        dateOfBirthLabel: "Fecha de nacimiento",
        primaryDiagnosisLabel: "Diagnóstico principal",
        diagnosisStageLabel: "Etapa del diagnóstico",
        namePlaceholder: "Nombre completo",
        diagnosisPlaceholder: "ej., Cáncer de mama",
        stagePlaceholder: "ej., Etapa II",
        emptyState:
          "Aún no hay pacientes representados. Crea uno para administrar los registros del paciente en su nombre.",
        managingBanner: "Administrando en nombre de {patientName}",
        scopeDescription:
          "Los registros, las tareas y los flujos aprobados están disponibles. La mensajería y el consentimiento de investigación no están disponibles.",
        backToOverview: "Volver al resumen",
        deleteConfirm:
          "¿Estás seguro de que deseas eliminar a este paciente representado? Sus datos ya no serán accesibles.",
        deleteButton: "Eliminar paciente representado",
        settings: "Abrir panel",
        settingsTitle: "Configuración del paciente",
        maxReached: "Has alcanzado el máximo de {max} pacientes representados.",
      },
      recentActivity: "Actividad reciente",
    },
    billing: {
      breadcrumb: "Facturación",
      pageTitle: "Facturación y créditos",
      pageDescription:
        "Gestiona tus créditos y consulta el historial de transacciones",
      stripeProduct: {
        name: "Créditos de análisis",
        descriptionTemplate:
          "Créditos para servicios de análisis impulsados por IA. {creditsPerAnalysis} créditos = 1 análisis.",
      },
      apiErrors: {
        paymentNotConfigured: "El procesamiento de pagos no está configurado",
        invalidJsonBody: "Cuerpo JSON no válido",
        invalidCreditsTemplate:
          "Los créditos deben ser un número entero mayor o igual que {minCredits}",
        checkoutFailed: "No se pudo crear la sesión de pago",
      },
      balance: {
        title: "Saldo de créditos",
        subtitle: "Usa créditos para ejecutar análisis con IA",
        availableLabel: "créditos disponibles",
        readyToUseTemplate: {
          singular: "1 crédito listo para usar",
          pluralTemplate: "{count} créditos listos para usar",
        },
        reservedSuffixTemplate:
          ", más {count} reservados para trabajos en curso",
        freeTrialRunsTemplate: {
          singular: "1 crédito gratis restante",
          pluralTemplate: "{count} créditos gratis restantes",
        },
        freeTrialCreditsTemplate: {
          singular: "1 crédito de prueba gratis disponible",
          pluralTemplate: "{count} créditos de prueba gratis disponibles",
        },
        lifetimePurchased: "Total histórico comprado",
        lifetimeUsed: "Total histórico usado",
        purchaseCta: "Comprar créditos",
        compactLabel: {
          singular: "1 crédito",
          pluralTemplate: "{count} créditos",
        },
        freeTrialBadge: {
          singular: "1 crédito gratis",
          pluralTemplate: "{count} créditos gratis",
        },
        creditDeductedToastTitle: "Créditos usados",
        creditDeductedToastMessage: {
          singular: "Se descontó 1 crédito",
          pluralTemplate: "Se descontaron {count} créditos",
        },
      },
      paymentRequired: {
        titles: {
          expired: "Prueba gratuita finalizada",
          insufficient: "Créditos requeridos",
        },
        descriptions: {
          expired:
            "Has usado todos tus créditos de prueba gratuita. Compra créditos para seguir usando {serviceName}.",
          insufficient:
            "No tienes suficientes créditos para ejecutar {serviceName}. Cada análisis cuesta {credits} créditos.",
        },
        serviceNameFallback: "este servicio",
        balanceLabel: {
          singular: "1 crédito disponible",
          pluralTemplate: "{count} créditos disponibles",
        },
        freeTrialRunsLabel: {
          singular: "1 ejecución gratis restante",
          pluralTemplate: "{count} ejecuciones gratis restantes",
        },
        freeTrialCreditsLabel: {
          singular: "1 crédito de prueba gratis",
          pluralTemplate: "{count} créditos de prueba gratis",
        },
        freeTrialLabel: "{runsLabel} ({creditsLabel})",
        actions: {
          purchase: "Comprar créditos",
          viewBilling: "Ver facturación",
        },
        banner: {
          title: "Se requieren créditos para ejecutar el análisis",
          purchase: "Comprar",
        },
      },
      purchaseDialog: {
        title: "Comprar créditos",
        descriptionTemplate:
          "{creditsPerAnalysis} créditos = 1 análisis. ${pricePerCredit} por crédito (${pricePerAnalysis} por análisis).",
        quickSelectLabel: "Selección rápida",
        popularBadge: "Popular",
        analysisCount: {
          singular: "1 análisis",
          pluralTemplate: "{count} análisis",
        },
        customAmountLabel: "O ingresa una cantidad personalizada",
        customAmountPlaceholder: "Mínimo {minCredits} créditos",
        customAmountError:
          "La compra mínima es {minCredits} créditos (1 análisis)",
        summaryLabel: "{count} créditos",
        summaryAnalysisTemplate: "= {analysisLabel}",
        submit: {
          defaultTemplate: "Comprar {credits} créditos por ${price}",
          processing: "Procesando…",
        },
        stripeNote: "Pago seguro impulsado por Stripe",
      },
      pricing: {
        title: "Precios",
        description: "Precios simples y transparentes para servicios de IA",
        perCredit: "Por crédito",
        perCreditHelperTemplate:
          "{creditsPerAnalysis} créditos = 1 análisis (${pricePerAnalysis} por análisis)",
        bullets: {
          cached: "Ver resultados en caché siempre es gratis",
          refund: "Reembolso completo si el análisis falla",
          neverExpire: "Los créditos no caducan",
        },
        purchaseCta: "Comprar créditos",
      },
      transactions: {
        title: "Historial de transacciones",
        description: "Tus transacciones recientes de créditos",
        empty: "Aún no hay transacciones",
        headers: {
          date: "Fecha",
          type: "Tipo",
          service: "Servicio",
          description: "Descripción",
          amount: "Importe",
        },
        badgeLabels: {
          purchase: "Compra",
          usage: "Usado",
          freeTrial: "Prueba gratis",
          refund: "Reembolso",
          reservation: "Reservado",
          release: "Liberado",
        },
        serviceLabels: {
          document_ingestion: "Carga y procesamiento de documentos",
          guideline_analysis: "Análisis de interpretación de guías",
          guideline_recommendation: "Recomendación de interpretación de guías",
          second_opinion: "Segunda opinión",
          deep_search: "Búsqueda profunda",
          trial_matcher: "Coincidencia de ensayos clínicos",
          molecular_tumor_board: "Interpretaciones de patología molecular",
          fallback: "{service}",
        },
      },
    },
    documents: {
      title: "Mis registros",
      breadcrumb: "Documentos",
      pageTitle: "Mis registros",
      pageDescription:
        "Sube y organiza tus registros de salud. Polaris resumirá y destacará los detalles clave a medida que se procesen.",
      mobileSummary: {
        text: "Sube y organiza tus registros de salud con resúmenes rápidos de IA.",
        nextStep: "Subir documento",
      },
      untitledDocument: "Documento sin título",
      upload: {
        dragDrop: "Arrastra y suelta documentos aquí, o ",
        browse: "busca archivos",
        acceptsTemplate: "Acepta PDF, JPEG, PNG · hasta {size}MB cada uno",
        modes: {
          single: "Documento único",
          multipage: "Informe multipágina",
        },
        recoveredReport: {
          title: "Informe multipágina",
          description: "Agrega fotos de las páginas en orden.",
          addPages: "Agregar páginas",
          fallbackName: "Informe recuperado",
          pageCountError:
            "Los informes de varias páginas deben incluir entre 2 y 15 páginas.",
          upload: "Subir informe recuperado",
          pageLabelTemplate: "Página {page}",
          removePage: "Quitar página",
          moveEarlier: "Mover antes",
          moveLater: "Mover después",
          minPagesMessage: "Agrega al menos 2 páginas.",
          maxPagesMessage: "Hasta 15 páginas por informe recuperado.",
          successTemplate: "{file} se subió como un informe recuperado.",
        },
        features: {
          triage: {
            title: "Clasificación inteligente",
            description:
              "Los documentos se procesan con IA inmediatamente después de subirlos.",
          },
          storage: {
            title: "Almacenamiento seguro",
            description:
              "Los archivos se almacenan en el bucket de Cloudflare configurado. El procesamiento opcional con IA puede utilizar los proveedores declarados únicamente cuando se habilita de forma explícita.",
          },
        },
        messages: {
          invalidTypeTemplate: "El archivo {file} no es compatible.",
          tooLargeTemplate: "{file} supera el límite de {size}MB.",
          successTemplate: "{file} se subió correctamente.",
          unexpectedResponse: "Respuesta inesperada del servidor.",
          unsupportedFileSignature: "Firma de archivo no compatible.",
          signatureNotRecognised:
            "No se reconoció la firma del archivo. Sube un archivo PDF, JPEG o PNG.",
          mimeMismatchWarningTemplate:
            "Se detectó contenido {detectedMime} aunque el archivo se declaró como {declaredMime}.",
          uploadFailed:
            "Error al subir el archivo. Por favor, inténtalo de nuevo.",
          uploadQueuedForRetry:
            "Documento subido, pero el procesamiento aún no pudo comenzar. Lo reintentaremos automáticamente.",
          paymentRequiredToast:
            "Agrega créditos para cargar y procesar documentos.",
          onlyPatientsCanUploadDocuments:
            "Solo los pacientes pueden subir documentos.",
          documentFileRequired: "Se requiere el archivo del documento.",
          processingStarted: "Documento subido. El procesamiento ha comenzado.",
          unreachable: "No se pudo conectar con el servidor.",
          duplicate: {
            alreadyUploadedToast: "Este archivo ya se subió.",
            alreadyUploadedInline: "Ya subido.",
            viewDocument: "Ver documento",
          },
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
        updatedTemplate: "Actualizado {relative}",
        source: "Fuente",
        notSummarized:
          "Este documento aún se está procesando. El resumen de IA aparecerá aquí una vez que esté listo.",
        tokensProcessed: "{count} tokens procesados",
        highlightedFindings: "Hallazgos destacados",
        fullText: "Texto completo",
        clinicalNotes: "Notas clínicas",
        original: "Original",
        inlineViewer: "Visor",
        structuredTextNotAvailable:
          "El texto estructurado aún no está disponible para este documento. Reintenta el procesamiento una vez que haya finalizado el OCR.",
        reviewTab: "Revisar",
        reviewInstructions:
          "Edita el resumen en Markdown a continuación. Los cambios reemplazarán la salida de la IA mostrada en la pestaña de texto completo.",
        reviewPlaceholder:
          "Agrega el contenido en Markdown depurado que deseas que lean los pacientes y los asistentes.",
        tabs: {
          summary: "Resumen",
          fullText: "Texto completo",
          original: "Original",
          review: "Revisar",
        },
        validation: {
          addMarkdownBeforeSave: "Agrega contenido Markdown antes de guardar.",
          addMarkdownBeforeReview:
            "Agrega contenido Markdown antes de marcar como revisado.",
        },
        actionMessages: {
          missingDocumentReference: "Falta la referencia del documento.",
          retryQueued: "Reintento en cola.",
          invalidPriority: "Prioridad inválida.",
          priorityUpdatedTemplate: "Prioridad actualizada a {priority}.",
          priorityAlreadySetTemplate:
            "El documento ya está configurado con prioridad {priority}.",
          noteRequired: "Se requiere una nota.",
          annotationAdded: "Nota añadida.",
          invalidAnnotationPayload: "Datos de anotación no válidos.",
          unsupportedAction: "Acción no compatible.",
          requestFailed: "La solicitud falló. Por favor, inténtalo de nuevo.",
          onlyPatientsCanManageDocuments:
            "Solo los pacientes pueden gestionar documentos.",
          documentDetailsUpdated: "Detalles del documento actualizados.",
          documentRemoved: "Documento eliminado.",
          onlyPatientsCanEditDocuments:
            "Solo los pacientes pueden editar documentos.",
          markdownContentRequired: "Se requiere contenido Markdown.",
          documentMarkdownUpdated: "Markdown del documento actualizado.",
          onlyPatientsCanReprocessDocuments:
            "Solo los pacientes pueden reprocesar documentos.",
          documentReprocessingRequested:
            "Se solicitó el reprocesamiento del documento.",
          documentNotFound: "Documento no encontrado.",
          documentDataUnavailable:
            "Los datos del documento no están disponibles.",
          documentQueueNotConfigured:
            "La cola de documentos no está configurada. Ponte en contacto con soporte.",
          documentTypeCannotBeReprocessedAutomatically:
            "Este tipo de documento no se puede reprocesar automáticamente.",
          noMetadataChangesDetected:
            "No se detectaron cambios en los metadatos.",
          documentNotProcessedYet:
            "El documento aún no se ha procesado. Inténtalo de nuevo más tarde.",
          structuredDataUpdateFailed:
            "Guardamos tu Markdown, pero no pudimos actualizar los datos estructurados. Por favor, inténtalo de nuevo.",
          unsupportedExportFormat: "Formato de exportación no compatible.",
        },
        status: {
          saving: "Guardando…",
          notReviewed: "No revisado",
          reviewedByCareTeam: " · Revisado por el equipo de cuidadores",
          reviewedTemplate: "Revisado {relative}{reviewer}",
        },
        processing: {
          completed: "Completado",
          failed: "Fallido",
          canceled: "Cancelado",
          manualReview: "Revisión manual",
          queued: "En cola",
          steps: {
            contentIngestion: "Ingesta de contenido…",
            geminiExtraction: "Extracción con IA…",
            structuredExtraction: "Extracción estructurada…",
            entityPersistence: "Guardando entidades…",
            processing: "Procesando…",
          },
        },
        markAsReviewed: "Marcar como revisado",
        saveChanges: "Guardar cambios",
        reviewOptionalLabel: "Paso opcional",
        notReviewedYet: "Aún no revisado.",
        reviewStatusNotReviewed: "No revisado",
        reviewedByCareTeam: "Revisado por el equipo de cuidadores",
        reprocessWithGemini: "Reprocesar con IA",
        reprocessing: "Reprocesando…",
        extractionDetails: "Detalles de extracción",
        extractionModelLabel: "Modelo",
        extractionLatencyLabel: "Latencia",
        extractionFileSizeLabel: "Tamaño",
        extractionStrategyLabel: "Estrategia",
        extractionReviewedLabel: "Revisado",
        manualReviewLabel: "Revisión manual",
        geminiPdfLabel: "PDF con IA",
        geminiImageLabel: "Imagen con IA",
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
          "Aún no hay anotaciones. Apunta conclusiones o preguntas para hablar con tu equipo de atención.",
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
          "Resultado de laboratorio, imagen, derivación…",
        retryIngestion: "Reintentar procesamiento",
        jobStatus: {
          completed: "Completado",
          failed: "Fallido",
          canceled: "Cancelado",
          needsManualReview: "Revisión manual",
          queued: "En cola",
          processing: "Procesando…",
          contentIngestion: "Ingesta de contenido…",
          geminiExtraction: "Extracción con IA…",
          structuredExtraction: "Extracción estructurada…",
          entityPersistence: "Guardando entidades…",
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
          "Este documento aún no ha sido procesado por el asistente de IA.",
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
          documentDate: "Fecha",
          documentDateMissing: "Establecer fecha",
          documentDateAwaitingExtraction: "Pendiente de extracción",
          documentDateTooltip: "Haz clic para editar la fecha del documento",
          documentDateUpdated: "Fecha del documento actualizada.",
          queueStatus: "Estado en cola",
          summary: "Resumen",
          viewSummaryAriaTemplate: "Ver resumen de {title}",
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
          mobileShowingTemplate: "Mostrando {count} documentos",
        },
        empty: {
          message:
            "Ningún documento coincide con el filtro. Prueba seleccionando otro estado.",
        },
        recoveredReport: {
          pageCountTemplate: "{count} páginas recuperadas",
        },
        rowActions: {
          ariaLabel: "Abrir acciones del documento",
          viewDetails: "Ver detalles",
          downloadOriginal: "Descargar original",
          delete: "Eliminar",
          confirmTitle: "¿Eliminar documento?",
          confirmDescription:
            "Esto eliminará permanentemente el documento y todos los datos asociados, incluidos los eventos de la cronología, biomarcadores, análisis de IA, anotaciones y resúmenes en caché. Esta acción no se puede deshacer.",
          confirmCancel: "Cancelar",
          confirmDelete: "Eliminar",
          confirmDeleting: "Eliminando…",
          toastDeleted: "Documento eliminado.",
        },
        actions: {
          loadMore: "Cargar más documentos",
          loadingMore: "Cargando…",
        },
      },
    },
    assistant: {
      metaTitle: "Espacio de trabajo del asistente",
      threadFallbackTitle: "Conversación sin título",
      sessionFromTemplate: "Sesión del {started}",
      actions: {
        missingSessionId: "Falta ID de sesión",
        unsupportedAction: "Acción no compatible",
      },
      apiErrors: {
        invalidRequestBody: "Cuerpo de solicitud inválido",
        missingMessages: "Faltan mensajes",
        missingSessionId: "Falta el ID de sesión",
        sessionNotFoundOrArchived: "Sesión no encontrada o archivada",
        emptyPrompt: "El mensaje está vacío",
        failedToProcessRequest: "No se pudo procesar la solicitud de chat",
      },
      breadcrumb: "Asistente",
      heroTitle: "Espacio de trabajo del asistente de IA",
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
      reliability: {
        inputLabel: "Enviar un mensaje al asistente de salud con IA",
        retry: "Reintentar",
        stop: "Detener",
        incompleteResponse:
          "La respuesta se interrumpió y puede estar incompleta. Revísala con atención o vuelve a intentarlo.",
        safetyNotice:
          "Polaris es un asistente de IA, no un profesional clínico, y este chat no está monitorizado. No sirve para emergencias. Si puede tratarse de una emergencia, contacta ahora con los servicios de emergencia locales.",
      },
      toasts: {
        sendFailed:
          "No pudimos enviar el mensaje. Por favor, inténtalo de nuevo.",
        selectConversation:
          "Selecciona una conversación antes de enviar un mensaje.",
        waitStreaming: "Por favor, espera a que termine la respuesta actual.",
      },
      stats: {
        online: "En línea y listo",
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
          "Pregunta sobre tus documentos, prepárate para citas o pide resúmenes para tu equipo de cuidadores. Tu asistente de IA está aquí para ayudarte.",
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
        "Comunícate de forma segura con tu equipo de cuidadores.",
      pageDescriptionCaregiver: "Comunícate de forma segura con tus pacientes.",
      threadsTitle: "Conversaciones",
      tabs: {
        all: "Todos",
        archived: "Archivados",
      },
      search: {
        placeholder: "Buscar conversaciones…",
        noMatches: "No se encontraron coincidencias",
        noConversations: "Aún no hay conversaciones",
      },
      dateSeparator: {
        today: "Hoy",
        yesterday: "Ayer",
      },
      newMessagesDivider: "Mensajes nuevos",
      actions: {
        messageActions: "Acciones del mensaje",
        copy: "Copiar texto",
        delete: "Eliminar mensaje",
        deleteConfirm: "¿Estás seguro de que quieres eliminar este mensaje?",
      },
      dropdown: {
        viewProfile: "Ver perfil",
        archiveThread: "Archivar conversación",
        blockUser: "Bloquear usuario",
      },
      archive: {
        button: "Archivar",
        unarchive: "Desarchivar",
        showArchived: "Mostrar archivados",
      },
      composer: {
        charCount: "{current}/{max}",
        charWarning: "Acercándose al límite de caracteres",
        attachFile: "Adjuntar archivo",
        attachFileComingSoon: "Adjuntar archivo (Próximamente)",
      },
      emptyThreads: {
        title: "Aún no hay conversaciones",
        descriptionPatient:
          "Comienza invitando a cuidadores a tu círculo de cuidado.",
        descriptionCaregiver:
          "Espera a que un paciente te invite a su equipo de cuidadores.",
      },
      selectThread: {
        title: "Selecciona una conversación",
        description:
          "Elige una conversación de la lista para ver los mensajes.",
      },
      threadItem: {
        noMessages: "Aún no hay mensajes",
      },
      threadEmptyState: {
        title: "Iniciar la conversación",
        description: "Envía el primer mensaje para empezar.",
      },
      statusLabels: {
        sending: "Enviando",
        sent: "Enviado",
        delivered: "Entregado",
        read: "Leído",
      },
      statusAriaTemplate: "Mensaje {status}",
      input: {
        label: "Escribe tu mensaje",
        placeholder: "Escribe tu mensaje… (Cmd/Ctrl + Enter para enviar)",
        shortcutHint: "Presiona Cmd/Ctrl + Enter para enviar",
        sendAria: "Enviar mensaje",
      },
      toasts: {
        sent: "Mensaje enviado",
        sentLive: "Mensaje enviado exitosamente",
        sendFailed: "Error al enviar el mensaje",
        deleted: "Mensaje eliminado",
        archived: "Conversación archivada",
        unarchived: "Conversación desarchivada",
        copied: "Mensaje copiado",
      },
      apiErrors: {
        failedToGetThread: "No se pudo obtener el hilo.",
        failedToGetMessages: "No se pudieron obtener los mensajes.",
        failedToGetThreads: "No se pudieron obtener los hilos.",
        threadIdAndContentRequired:
          "Se requieren el ID del hilo y el contenido.",
        contentRequired: "El mensaje no puede estar vacío.",
        contentTooLong:
          "El mensaje es demasiado largo (máx. 10.000 caracteres).",
        threadIdRequired: "Se requiere el ID del hilo.",
        messageIdRequired: "Se requiere el ID del mensaje.",
        invalidAction: "Acción inválida.",
        failedToSendMessage: "No se pudo enviar el mensaje.",
        failedToMarkRead: "No se pudieron marcar los mensajes como leídos.",
        failedToArchiveThread: "No se pudo archivar el hilo.",
        failedToDeleteMessage: "No se pudo eliminar el mensaje.",
      },
    },
    caregivers: {
      metaTitle: "Mi equipo de cuidadores",
      breadcrumb: "Equipo de cuidadores",
      patientNameFallback: "Paciente",
      actions: {
        inviteErrorRole:
          "Solo los pacientes pueden invitar a miembros del equipo de cuidadores.",
        emailRequired: "El correo electrónico es obligatorio.",
        maxInvitesError:
          "Has alcanzado el número máximo de invitaciones pendientes (10). Por favor, espera a que se acepten las invitaciones existentes o cancélalas antes de enviar más.",
        inviteErrorGeneric: "No se pudo enviar la invitación.",
        invalidRequest: "Solicitud inválida.",
        updateError:
          "No se pudieron actualizar los permisos del equipo de cuidadores.",
        revokeError: "No se pudo revocar el acceso.",
        respondErrorRole:
          "Solo los pacientes pueden resolver solicitudes de gestión de acceso.",
        respondErrorGeneric: "No se pudo actualizar esta solicitud de acceso.",
        resendErrorRole: "Solo los pacientes pueden reenviar invitaciones.",
        resendErrorGeneric: "No se pudo reenviar la invitación.",
        unsupportedAction: "Acción no admitida.",
        successInvite: "Invitación enviada",
        successAccessRevoked: "Acceso revocado",
        successPermissionsUpdated:
          "Permisos del equipo de cuidadores actualizados",
        successRequestUpdated: "Solicitud de acceso actualizada.",
        successResend: "Invitación reenviada correctamente",
        newRequestToast: "Solicitud de gestión de acceso recibida",
        newRequestDesc: "Revisar y responder a continuación.",
      },
      apiErrors: {
        acceptRoleRequired:
          "Solo los miembros del equipo de cuidadores pueden aceptar invitaciones.",
        relationshipIdRequired: "Se requiere el ID de la relación.",
        acceptFailed: "No se pudo aceptar la invitación.",
        revokeFailed: "No se pudo revocar el acceso.",
      },
      pageTitle: "Mi equipo de cuidadores",
      pageDescriptionTemplate:
        "{name}, invita a familiares o amigos para que te ayuden a organizarte. Tú controlas qué pueden ver y puedes revocar el acceso en cualquier momento.",
      invite: {
        title: "Invitar a un miembro del equipo de cuidadores",
        description:
          "Envía una invitación por correo. Necesitarán crear una cuenta o iniciar sesión para aceptar.",
        form: {
          emailLabel: "Correo electrónico",
          emailPlaceholder: "support@example.com",
          relationshipLabel: "Relación (opcional)",
          relationshipPlaceholder: "Mamá, esposo/a, amigo/a…",
          sendButton: "Enviar invitación",
        },
        validation: {
          alreadyInvited: "Esta persona ya tiene una invitación pendiente.",
          alreadyMember:
            "Esta persona ya forma parte de tu equipo de cuidadores.",
        },
      },
      empty: {
        title: "Aún no tienes miembros en tu equipo de cuidadores",
        description:
          "Invita a alguien para que te apoye compartiendo tus datos de salud de forma segura.",
      },
      active: {
        title: "Equipo de cuidadores activo ({count})",
        description:
          "Estos miembros han aceptado la invitación y pueden acceder a tus datos.",
      },
      pending: {
        title: "Invitaciones pendientes ({count})",
        description:
          "Esperando que los miembros del equipo de cuidadores acepten sus invitaciones.",
      },
      revoked: {
        title: "Acceso revocado ({count})",
        description: "Estos miembros ya no tienen acceso.",
      },
      activity: {
        title: "Actividad del equipo de cuidadores",
        emptyMessage:
          "Tu equipo de cuidadores aún no ha accedido a tu espacio de trabajo.",
      },
      manageRequests: {
        title: "Solicitudes de gestión de acceso",
        description:
          "Los miembros del equipo de cuidadores pueden solicitar permisos de nivel de gestión desde el espacio de apoyo. Aprueba o rechaza esas solicitudes abajo.",
        caregiverNameFallback: "Miembro del equipo de cuidadores",
        emailPending: "Correo pendiente",
        requestedTemplate: "Solicitado {time}",
        pendingReview: "Revisión pendiente",
        actions: {
          grant: "Conceder acceso de gestión",
          deny: "Rechazar solicitud",
        },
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
        invitationExpiry: {
          expiredTemplate: "La invitación expiró {time}",
          expiresTemplate: "La invitación expira {time}",
        },
        actions: {
          resendInvitation: "Reenviar invitación",
          cancelInvitation: "Cancelar invitación",
        },
        dialogs: {
          cancelInvitation: {
            title: "¿Cancelar invitación?",
            descriptionTemplate:
              "¿Seguro que quieres cancelar la invitación para {name}? Ya no podrá aceptar esta invitación.",
            cancel: "Conservar invitación",
            confirm: "Sí, cancelar invitación",
          },
          revokeAccess: {
            title: "¿Revocar acceso?",
            descriptionTemplate:
              "¿Seguro que quieres revocar el acceso de {name}? Perderá el acceso a tu información de salud de inmediato.",
            cancel: "Conservar acceso",
            confirm: "Sí, revocar acceso",
          },
        },
        permissionsSheet: {
          title: "Permisos",
          viewDetailsAria: "Ver detalles de permisos",
          descriptionTemplate: "Nivel de acceso: {level}",
          whatTheyCanDo: "Lo que puede hacer",
          levels: {
            manage: "Gestionar",
            view: "Solo ver",
          },
          items: {
            viewDocuments: {
              label: "Ver documentos",
              description: "Puede ver los documentos cargados",
            },
            uploadDocuments: {
              label: "Subir documentos",
              description: "Puede subir nuevos documentos",
            },
            readMessages: {
              label: "Leer mensajes",
              description: "Puede ver hilos de mensajes",
            },
            sendMessages: {
              label: "Enviar mensajes",
              description: "Puede enviarte mensajes a ti y a tu equipo",
            },
            viewTasks: {
              label: "Ver tareas",
              description: "Puede ver tu lista de tareas y pendientes",
            },
            manageTasks: {
              label: "Gestionar tareas",
              description: "Puede crear, editar y completar tareas",
            },
          },
        },
        revokeButton: "Revocar acceso",
        sendingInvitation: "Enviando invitación…",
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
        permissionsUpdated: "Permisos del equipo de cuidadores actualizados",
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
          "Espera a que un paciente te invite a su equipo de cuidadores. Una vez aceptes, aparecerán aquí.",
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
          viewWorkspace: "Ver espacio de trabajo",
          message: "Mensaje",
          acceptInvitation: "Aceptar invitación",
        },
        pending: "pendiente",
      },
      toasts: {
        invitationAccepted: "Invitación aceptada",
      },
    },
    timeline: {
      breadcrumb: "Línea de tiempo",
      pageTitle: "Tu línea de tiempo de salud",
      mobileSummary: {
        text: "Una línea de tiempo estructurada de tu camino de salud, generada automáticamente a partir de tus expedientes.",
        nextStep: "Ver eventos recientes",
      },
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
      dateUnknown: "Fecha desconocida",
      uploadedDateDetailTemplate: "Subido el {date}",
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
      mockEvents: {
        initialConsultation: {
          title: "Consulta inicial",
          description:
            "Primera cita para hablar de síntomas e historial médico",
        },
        bloodWorkResults: {
          title: "Resultados de análisis de sangre",
          description: "Hemograma completo y panel metabólico realizados",
        },
        mriScan: {
          title: "Resonancia magnética",
          description: "Resonancia para evaluar daño articular",
        },
        treatmentPlanStarted: {
          title: "Inicio del plan de tratamiento",
          description: "Se inició fisioterapia y régimen de medicación",
        },
        progressReview: {
          title: "Revisión de progreso",
          description:
            "Control mensual para monitorear el progreso del tratamiento",
        },
        biomarkerUpdate: {
          title: "Actualización de biomarcadores",
          description: "Los marcadores de inflamación muestran mejoría",
        },
        medicalDocumentUpload: {
          title: "Carga de documento médico",
          description: "Se subió el informe de derivación del especialista",
        },
        medicationInteractionAlert: {
          title: "Alerta: interacción de medicamentos",
          description:
            "Se detectó una posible interacción entre los medicamentos actuales",
        },
        followUpAppointment: {
          title: "Cita de seguimiento",
          description: "Revisión trimestral con el médico de atención primaria",
        },
        newPrescription: {
          title: "Nueva receta",
          description: "Receta de medicamento actualizada",
        },
      },
    },
    selfReports: {
      page: {
        cardTitle: "Autorreportes del paciente",
        cardDescription:
          "Consulta los síntomas, estado de ánimo y experiencias reportados por el paciente.",
        viewOnlyTitle: "Acceso de solo lectura",
        viewOnlyDescription:
          "Tienes acceso de solo lectura a los autorreportes de este paciente. No puedes agregar nuevas entradas.",
        filterLabel: "Categoría:",
        filterPlaceholder: "Filtrar por categoría",
        filterAll: "Todas las categorías",
        countTemplate: "{count} informe{s} encontrados",
        fallbackTitle: "Autorreporte",
        severityLabel: "Severidad {value}",
      },
      breadcrumb: "Notas de síntomas",
      pageTitle: "Mis notas y síntomas",
      pageDescription:
        "Un espacio para tus síntomas diarios, actualizaciones de bienestar y notas personales.",
      safetyNotice:
        "Polaris y tu equipo de atención no monitorizan estas notas de forma continua. No las uses para emergencias. Si los síntomas pueden ser urgentes, contacta ahora con los servicios de emergencia locales o con el equipo oncológico de guardia.",
      assistantSummary: {
        empty:
          "Aún no hay autorreportes. Añade una nota rápida para que el asistente detecte patrones para tu equipo de cuidado.",
        severityLabelTemplate: " ({severity})",
        symptomLabelTemplate: " sobre {symptom}",
        dateLabelTemplate: " registrado el {date}",
        summaryOneTemplate:
          "Último {category}{severityLabel}{symptomLabel}{dateLabel}. 1 nota registrada en total.",
        summaryManyTemplate:
          "Último {category}{severityLabel}{symptomLabel}{dateLabel}. {count} notas registradas en total.",
      },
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
        title: "Añadir autorreporte",
        description:
          "Guarda una nota de salud privada para tu expediente. Polaris y tu equipo de atención no la supervisan de forma continua.",
        urgent: {
          title: "Busca ayuda urgente ahora",
          acknowledge: "Lo entiendo",
        },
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
          severityOptions: {
            none: "Ninguna",
            mild: "Leve",
            moderate: "Moderada",
            severe: "Grave",
            critical: "Crítica",
          },
          notesLabel: "Notas",
          notesPlaceholder:
            "Comparte lo que has notado, cómo te sientes o cualquier detalle importante.",
          saveButton: "Guardar nota",
          saving: "Guardando…",
          cancel: "Cancelar",
        },
        dictation: {
          start: "Usar micrófono",
          startAria: "Usar el micrófono para dictar un autorreporte",
          disclosureTitle: "Antes de acceder al micrófono",
          disclosureDescription:
            "Si continúas, el audio del micrófono se transmitirá a Google para la transcripción en vivo hasta que detengas la grabación o salgas de esta página. Polaris no almacena la grabación de audio. No se añadirá nada a tu historial médico hasta que revises y guardes el autorreporte.",
          disclosureContinue: "Continuar con el micrófono",
          disclosureCancel: "Ahora no",
          stop: "Detener",
          cancel: "Cancelar dictado",
          listening:
            "Escuchando... habla con naturalidad y luego detente para revisar.",
          useTranscript: "Usar transcripción",
          drafting: "Creando borrador...",
          generated: "Generado a partir de la voz. Revísalo antes de guardar.",
          safetyReminder:
            "Esta nota menciona síntomas urgentes. Contacta a emergencias o a tu equipo de atención si podría ser una emergencia.",
          draftError:
            "No pudimos estructurar la voz automáticamente. La transcripción se colocó en notas para revisión.",
          apiErrors: {
            patientOnlyDraft:
              "Solo los pacientes pueden redactar autorreportes.",
            patientOnlyVoice:
              "Solo los pacientes pueden usar el dictado por voz.",
            methodNotAllowed: "Método no permitido.",
            transcriptRequired: "Se requiere la transcripción.",
            draftUnavailable: "El borrador por voz no está configurado.",
            voiceUnavailable: "El dictado por voz no está configurado.",
            tokenUnavailable: "No se emitió el token de dictado por voz.",
          },
          errors: {
            "microphone-unavailable":
              "El acceso al micrófono fue bloqueado o no está disponible. Aún puedes escribir la nota.",
            "token-unavailable":
              "El dictado por voz no está disponible ahora. Aún puedes escribir la nota.",
            "connection-failed":
              "El dictado por voz se desconectó. Puedes intentarlo de nuevo o escribir la nota.",
            "not-supported":
              "Este navegador no admite dictado con micrófono. Aún puedes escribir la nota.",
          },
        },
      },
      toasts: {
        saved: "Autorreporte guardado.",
        saveError: "No pudimos guardar la nota. Por favor, inténtalo de nuevo.",
        invalid: "Revisa los campos marcados e inténtalo de nuevo.",
      },
    },
    trials: {
      breadcrumb: "Ensayos clínicos",
      pageTitle: "Buscar ensayos clínicos",
      resultsExperience: {
        patientContextTemplate: "Resultados para {patient}",
        eyebrow: "Resultados de ensayos clínicos",
        title: "Ensayos candidatos",
        conditionTitleTemplate: "Ensayos candidatos para {condition}",
        snapshotTemplate: "Instantánea del paciente {id} · {date}",
        noCompletedSnapshot:
          "Aún no hay ninguna instantánea del paciente completada",
        reassess: "Reevaluar ensayos candidatos",
        refreshTrialResults: "Actualizar resultados de ensayos clínicos",
        runCurrentAssessment: "Ejecutar una evaluación actual",
        runAssessment: "Buscar ensayos candidatos",
        execution: {
          ...trialProgressCopy["es"],
          waiting: "En espera",
          running: "En ejecución",
          retrying: "Reintentando",
          complete: "Completado",
          needsAttention: "Requiere atención",
          attemptTemplate: "Intento {attempt}",
          priorSnapshotTemplate:
            "El resultado completado a continuación utiliza la instantánea del paciente anterior del {date} mientras se evalúan los registros más recientes.",
          failedWithPrior:
            "La última ejecución no pudo completarse. El último resultado válido sigue disponible.",
          failedWithoutPrior:
            "Los ensayos candidatos no están disponibles porque esta ejecución no pudo completarse. Puede intentarlo de nuevo.",
        },
        legacyWarning:
          "Evaluación histórica heredada. Este resultado no es comparable con las evaluaciones actuales.",
        filters: {
          regionLabel: "Filtrar ensayos candidatos",
          search: "Buscar por título o identificador NCT",
          recruitment: "Estado de reclutamiento",
          country: "País o ubicación",
          phase: "Fase del ensayo",
          criterionState: "Estado del criterio",
          all: "Todos",
          allCriterionStates: "Todos los estados de criterios",
          noKnownConflicts: "Sin conflictos conocidos",
          unresolved: "Criterios sin resolver",
          verifiedConflicts: "Conflictos verificados",
          countTemplate:
            "{filtered} de {total} ensayos candidatos · {shortlisted} preseleccionados",
          reset: "Restablecer filtros",
          empty: "Ningún ensayo candidato coincide con los filtros activos.",
          noCandidates:
            "Esta evaluación se completó, pero no se retuvo ningún ensayo candidato.",
          noResults:
            "Aún no hay resultados completados de ensayos candidatos disponibles.",
        },
        exports: {
          label: "Exportaciones de resultados",
          print: "Imprimir",
          pdf: "PDF",
          csv: "CSV",
          email: "Enviar preselección por correo electrónico",
          copyShortlist: "Copiar preselección ({count})",
          copied: "Preselección copiada de forma segura.",
          copyFailed: "No se pudo copiar la preselección.",
        },
        threeAnswer: {
          portfolioHeading: "Selección para revisión",
          portfolioDescription:
            "Un conjunto acotado de opciones viables y significativamente diferentes que conviene revisar primero.",
          completeHeading: "Conjunto completo de candidatos conservados",
          whyHeading: "Por qué podría ser adecuado",
          outlookHeading: "Perspectiva del cribado",
          siteHeading: "Centro de reclutamiento más cercano",
          confirmationHeading: "Qué falta por confirmar",
          reviewDetails: "Revisar los detalles del cribado",
          noConfirmation:
            "Esta política no registró ninguna necesidad importante de confirmación.",
          straightLine: "distancia en línea recta",
          siteUnavailable: "No se dispone de una proximidad fiable",
          sourceUpdated: "Fuente del registro actualizada",
          locationPrecision: "Precisión de la ubicación",
          remoteParticipation: "Participación a distancia",
          orderingHeading: "Motivo de este orden",
          candidateLabelTemplate: "Posición {rank}: {title} ({identifier})",
          distanceTemplate: "{distance} · {kind}",
          allOutlooks: "Todas las perspectivas de cribado",
          strongApparentFit: "Compatibilidad aparente alta",
          possibleFit: "Posible compatibilidad; se requiere confirmación",
          knownConflict: "Conflicto conocido",
          maximumDistance: "Distancia máxima al centro (km)",
          freshness: "Actualización del registro",
          allFreshness: "Todos los estados de actualización",
          loadFailed:
            "No se pudo cargar la página de candidatos. Vuelva a intentarlo sin cambiar su selección.",
          loading: "Cargando candidatos…",
          loadMore: "Cargar más",
          englishFallbackNotice:
            "Las etiquetas de las tres respuestas y de la revisión automática se han traducido automáticamente para la evaluación en fase de pruebas y aún no han sido revisadas por especialistas en traducción clínica.",
        },
        rankedTitle: "Ensayos candidatos clasificados",
        rankTemplate: "Posición {rank}",
        score: {
          label: "Puntuación de relevancia",
          valueTemplate: "Puntuación de relevancia {score}/100",
          unavailable: "No disponible en este formato de evaluación",
          explanation:
            "Valor de ordenación heurística, no una probabilidad de elegibilidad.",
        },
        metadata: {
          recruitmentUnavailable: "Estado de reclutamiento no informado",
          phaseUnavailable: "Fase no informada",
          locationUnavailable: "Ubicación no informada",
          reviewTierTemplate: "Nivel de revisión: {tier}",
          freshnessTemplate: "Actualización del registro: {freshness}",
          registryVersionTemplate: "Versión del registro: {version}",
        },
        evidence: {
          why: "Por qué se justifica la revisión por un profesional clínico",
          concern: "Motivo de preocupación importante",
          confirmation: "Lo que aún requiere confirmación",
          noConflict:
            "No hay ningún conflicto verificado registrado; la elegibilidad aún no está confirmada.",
          noneRecorded: "Ninguno registrado; esto no confirma la elegibilidad.",
          inclusion: "Criterios de inclusión",
          exclusion: "Criterios de exclusión",
          unspecified: "Criterios heredados (tipo no registrado)",
          inclusionCountsTemplate:
            "{met} Cumplidos · {notMet} No cumplidos · {unknown} Requieren revisión",
          exclusionCountsTemplate:
            "{met} Posibles exclusiones · {notMet} Descartadas · {unknown} Requieren revisión",
          unspecifiedCountsTemplate:
            "{met} Coincidentes · {notMet} No coincidentes · {unknown} Requieren revisión",
          inclusionNone:
            "No se evaluaron criterios de inclusión para este candidato a ensayo.",
          exclusionNone:
            "No se evaluaron criterios de exclusión para este candidato a ensayo.",
          inclusionKindUnavailable:
            "Este resultado histórico no registró qué hallazgos correspondían a criterios de inclusión. Ejecute una evaluación actual para clasificarlos.",
          exclusionKindUnavailable:
            "Este resultado histórico no registró qué hallazgos correspondían a criterios de exclusión. Ejecute una evaluación actual para clasificarlos.",
          unspecifiedNone:
            "No se evaluaron criterios heredados para este candidato a ensayo.",
          inclusionMet: "Respaldado",
          inclusionNotMet: "No respaldado",
          exclusionMet: "Posible exclusión",
          exclusionNotMet: "Descartado",
          needsReview: "Requiere revisión",
          reviewAllTemplate: "Revisar todos los hallazgos de {kind} ({count})",
          met: "Cumplido",
          notMet: "No cumplido",
          unknown: "Desconocido",
          missingTemplate: "Faltante: {items}",
          exclusionConcern:
            "Observación importante: este criterio de exclusión parece cumplirse y requiere una revisión calificada.",
          inclusionConcern:
            "Observación importante: este criterio de inclusión parece no cumplirse y requiere una revisión calificada.",
          exclusionConcernSummaryOne:
            "1 criterio de exclusión podría aplicarse. Revise los detalles con el equipo del ensayo.",
          exclusionConcernSummaryMany:
            "{count} criterios de exclusión podrían aplicarse. Revise los detalles con el equipo del ensayo.",
          inclusionConcernSummaryOne:
            "1 criterio de inclusión obligatorio podría no cumplirse. Revise los detalles con el equipo del ensayo.",
          inclusionConcernSummaryMany:
            "{count} criterios de inclusión obligatorios podrían no cumplirse. Revise los detalles con el equipo del ensayo.",
          exactCriterionTemplate: "Criterio exacto del registro · {criterion}",
          noPatientEvidence:
            "Evidencia del paciente: no se registró ninguna para este hallazgo.",
          patientEvidenceTemplate:
            "Evidencia del paciente: {value} · {verification} · {date}",
          restrictedEvidence:
            "Evidencia del paciente: restringida para este público.",
        },
        shortlist: "Preselección",
        details: {
          open: "Detalles del estudio y de logística",
          close: "Cerrar detalles del estudio",
          description: "Descripción del estudio",
          descriptionUnavailable:
            "No se registró la descripción del estudio en esta evaluación.",
          sponsor: "Patrocinador",
          sponsorUnavailable: "No informado",
          travel: "Información de traslado",
          travelUnavailable:
            "No se informaron la distancia de traslado ni la participación remota.",
          interventions: "Intervenciones",
          sites: "Centros y contactos",
          registry: "Metadatos del registro",
          contactFallback: "Contacto del registro",
        },
        latestAssessmentCard: {
          title: "Evaluación de candidatos para ensayos",
          description:
            "Abra la evaluación más reciente respaldada por evidencia, incluidos niveles de revisión, hallazgos de criterios, datos desconocidos, conflictos, centros, contactos y exportaciones de discusiones. Solo para apoyo en el cribado; no constituye una determinación de elegibilidad.",
          action: "Abrir la evaluación más reciente",
        },
      },
      assessmentPdf: {
        title: "Evaluación de candidatos para ensayos clínicos",
        lifecycle: "Ciclo de vida:",
        snapshotDate: "Fecha de la instantánea del paciente:",
        coverage: "Cobertura de fuentes",
        retainedFailures: "conservados; fallos:",
        candidates: "Candidatos",
        relevanceScore: "Puntuación de relevancia:",
        scoreUnavailable: "No disponible en este formato de evaluación",
        scoreTemplate:
          "{score}/100 (heurístico; no es una probabilidad de elegibilidad)",
        freshness: "actualización:",
        source: "Fuente:",
        unknowns: "Datos desconocidos:",
        conflicts: "Conflictos verificados:",
        criteria: "Evidencia y procedencia del criterio:",
        interventions: "Intervenciones:",
        sites: "Centros:",
        history: "Historial de revisión médica",
        noDispositions: "No se han registrado resoluciones de revisión.",
        rank: "Posición",
        whyRelevant: "Por qué este ensayo puede ser relevante:",
        correctionProposed:
          "Se propuso una corrección; el hallazgo automático inmutable no se modificó.",
        noneRecorded: "ninguno registrado",
        noneReported: "ninguno reportado",
        cityUnavailable: "ciudad no disponible",
        regionUnavailable: "región no disponible",
        countryUnavailable: "país no disponible",
        unavailable: "no disponible",
        roleUnavailable: "función no disponible",
        nameUnavailable: "nombre no disponible",
        detailsUnavailable: "detalles no disponibles",
        retrieved: "recuperado",
        checked: "verificado",
        notIndependentlyChecked: "no verificado de forma independiente",
        screeningNotice:
          "Polaris apoya el cribado y la deliberación. No confirma la elegibilidad, la inscripción, la disponibilidad del centro ni una cobertura global completa. El centro del ensayo responsable y el equipo de atención médica calificado deben verificar la inscripción.",
        legacyNotice:
          "Evaluación histórica heredada. No es comparable con las evaluaciones actuales y no se puede reevaluar ni utilizar como resultado de cribado actual.",
      },
      mobileSummary: {
        text: "Clasifica los ensayos clínicos actuales por relevancia heurística según tu diagnóstico e historial.",
        nextStep: "Iniciar emparejamiento",
      },
      pageDescriptionTemplate:
        "Explora ensayos clínicos clasificados por relevancia según tu diagnóstico e historial. Úsalo para crear una preselección para comentar con tu médico.",
      printHeader: {
        title: "Exportación de ensayos clínicos de Polaris",
        subtitle: "Lista de ensayos seleccionados",
      },
      matching: {
        title: "Motor de búsqueda de ensayos clínicos",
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
          idle: "Inicia la búsqueda de ensayos clínicos para recibir recomendaciones personalizadas.",
        },
        progressPhases: {
          waiting: "Preparando tu solicitud de búsqueda…",
          searching: "Buscando estudios relevantes en ClinicalTrials.gov…",
          analyzing: "Analizando {count} ensayos clínicos según tu perfil…",
          saving: "Finalizando resultados…",
          done: "Búsqueda completada.",
          error: "La búsqueda encontró un error.",
        },
        matches: {
          singular: "{count} ensayo clínico guardado de la última búsqueda.",
          plural: "{count} ensayos clínicos guardados de la última búsqueda.",
          none: "Aún no se han guardado ensayos clínicos.",
        },
        updatedLabel: "Actualizado {time}",
        assessment: {
          label: "Profundidad del análisis",
          descriptionTemplate:
            "Analizaremos a fondo los primeros {limit} ensayos clínicos (hasta {max}). {hint}",
          selectAria: "Selector de profundidad de análisis",
          placeholder: "Selecciona profundidad",
          optionTemplate: "Primeros {count} ensayos clínicos",
          hints: {
            fastest: "Análisis rápido (~15 s).",
            balanced: "Profundidad equilibrada (~30-45 s).",
            deeper: "Revisión más profunda (~1 min).",
            thorough: "Revisión exhaustiva (~2+ min).",
          },
        },
        buttons: {
          running: "Buscando coincidencias…",
          rerun: "Volver a buscar",
          start: "Iniciar búsqueda",
        },
        advancedSearch: {
          toggleSimple: "Simple",
          toggleAdvanced: "Avanzado",
          title: "Búsqueda avanzada",
          fields: {
            conditionLabel: "Condición",
            conditionPlaceholder: "p. ej., melanoma metastásico",
            locationLabel: "Ubicación",
            locationPlaceholder: "Ciudad/Estado/País",
            biomarkersLabel: "Biomarcadores",
            biomarkersPlaceholder: "p. ej., PD-L1 positivo, TMB alto, MSI-H",
            mutationsLabel: "Mutaciones",
            mutationsPlaceholder: "p. ej., KRAS G12C, BRAF V600E",
            keywordsLabel: "Palabras clave",
            keywordsPlaceholder:
              "Términos adicionales, sinónimos, información de estadio…",
            commaSeparatedHint: "Valores separados por comas",
          },
          therapyFocus: {
            label: "Enfoque terapéutico",
            placeholder: "Automático",
            autoRecommended: "Auto (recomendado)",
            targeted: "Terapia dirigida",
            immunotherapy: "Inmunoterapia",
            cell: "Terapia celular",
          },
          strictLocation: {
            ariaLabel: "Ubicación estricta",
            label: "Coincidencia estricta de ubicación",
          },
        },
        progressLabel: "Progreso del emparejamiento",
        paymentRequiredToast:
          "Añade créditos para realizar búsquedas de ensayos clínicos o evaluaciones.",
      },
      actions: {
        shareSummaryError:
          "Selecciona al menos un ensayo clínico para generar el resumen.",
        shareSummaryMismatch:
          "Los ensayos clínicos seleccionados ya no están disponibles. Actualiza e inténtalo de nuevo.",
        shareSummaryBuildError:
          "No pudimos generar tu resumen. Por favor, inténtalo de nuevo.",
        insufficientData:
          "Necesitamos al menos un documento o autorreporte para ejecutar la coincidencia de ensayos clínicos.",
        cloudflareError: "Entorno Cloudflare no disponible.",
        startMatchingError:
          "No se pudo iniciar la búsqueda de coincidencias de ensayos clínicos. Por favor, inténtalo de nuevo.",
        currentAssessmentUnavailable:
          "Las evaluaciones actuales no están disponibles temporalmente. Inténtalo de nuevo más tarde.",
        trialIdRequired: "Se requiere ID del ensayo clínico",
        nctIdRequired: "Se requiere ID NCT",
        trialNotFound: "Ensayo clínico no encontrado",
        assessError:
          "No se pudo evaluar el ensayo clínico. Por favor, inténtalo de nuevo.",
        unsupportedAction: "Acción no admitida.",
      },
      shareSummary: {
        titleTemplate: "Preselección de ensayos clínicos para {name}",
        trialLineTemplate: "• {title} (NCT {nctId}) — {details}",
        scoreTemplate: "Puntuación heurística de relevancia {score}/100",
        statusTemplate: "Estado: {status}.",
        locationTemplate: "Ubicación: {location}.",
        sponsorTemplate: "Patrocinador: {sponsor}.",
        matchedTemplate: "Datos del perfil considerados: {criteria}.",
        missingTemplate: "Criterios desconocidos o faltantes: {items}.",
        footer:
          "Polaris ordena estudios con una heurística; la puntuación no es una probabilidad de elegibilidad. El centro del ensayo y tu profesional clínico deben confirmarla con todos los criterios.",
      },
      toasts: {
        assessmentStarted:
          "Evaluación iniciada. Los resultados aparecerán en breve.",
        matchingStarted:
          "Búsqueda de ensayos clínicos iniciada. Actualizaremos los resultados en cuanto estén listos.",
      },
      payment: {
        creditsRequiredTitle: "Créditos necesarios",
        creditsRequiredDesc:
          "No tienes suficientes créditos para ejecutar la búsqueda de ensayos clínicos. Cada análisis cuesta {credits} créditos.",
        availableCredits: "{count} crédito{s} disponibles",
        freeRunsLeft:
          "Quedan {runs} crédito{s_runs} gratis ({credits} crédito{s} gratis)",
        purchaseButton: "Comprar créditos",
      },
      empty: {
        title: "Buscando coincidencias de ensayos clínicos",
        description:
          "A medida que Polaris analiza tus registros, aparecerán aquí los ensayos clínicos que mejor se ajusten a tu perfil único.",
        ctaLabel: "Volver a documentos",
      },
      wizard: {
        eligibility: {
          title: "Revisar relevancia",
          description:
            "Revisa los estudios clasificados y los datos del perfil utilizados para ordenarlos.",
        },
        filters: {
          title: "Filtrar y seleccionar",
          description:
            "Usa filtros como ubicación y fase del ensayo clínico para acotar tu lista.",
        },
        share: {
          title: "Compartir resumen",
          description:
            "Genera un resumen listo para compartir con tu médico o equipo de cuidadores.",
        },
      },
      hero: {
        title: "Asistente de descubrimiento de ensayos clínicos",
        descriptionTemplate:
          "{name}, estos resultados combinan las recomendaciones de Polaris con investigación profunda. Revisa por qué los estudios se posicionaron aquí, consulta los criterios desconocidos, aplica filtros y crea un resumen para tu equipo de atención.",
      },
      eligibility: {
        headerTitle: "Estudios ordenados por relevancia",
        headerDescriptionTemplate:
          "Polaris analizó {total} ensayos clínicos y los ordenó usando los datos disponibles de tu perfil de salud.",
        continueToFilters: "Continuar a filtros",
        labels: {
          location: "Ubicación",
          score: "Puntuación heurística de relevancia",
          matchedCriteria: "Datos del perfil considerados",
          noCriteria: "No se registraron datos del perfil",
          nextSteps: "Criterios desconocidos o faltantes",
          nothingOutstanding:
            "No se registraron criterios desconocidos; la elegibilidad sigue sin confirmar",
          matchedOn: "Coincidencia encontrada {time}",
        },
        infoTitle: "Polaris no determina la elegibilidad",
        infoDescription:
          "La puntuación de relevancia es una heurística para ordenar estudios con los datos disponibles, no una probabilidad de elegibilidad. Solo el centro del ensayo, junto con tu profesional clínico, puede confirmarla tras revisar todos los criterios de inclusión y exclusión.",
        badge: {
          recommendation: "Recomendado por Polaris",
          research: "Investigación profunda",
        },
        statusUnknown: "Estado desconocido",
      },
      csvHeaders: {
        nctId: "ID de NCT",
        title: "Título",
        phase: "Fase",
        location: "Ubicación",
        decision: "Etiqueta generada por el modelo",
        rationale: "Justificación",
        score: "Puntuación heurística de relevancia (/100)",
      },
      filterBar: {
        country: "País",
        decision: "Decisión",
        phase: "Fase",
        exportSelected: "Exportar ({count})",
        exportCsv: "Exportar CSV",
        exportPdf: "Exportar PDF",
        copySelected: "Copiar seleccionados ({count})",
        preparing: "Preparando…",
        showingTemplate: "{count} ensayos clínicos",
        all: "Todos",
      },
      grouping: {
        targeted: "Terapia dirigida",
        immunotherapy: "Inmunoterapia",
        cell: "Terapia celular",
        other: "Otros ensayos clínicos",
        trialCount: "{count} ensayo{s} clínicos",
      },
      card: {
        selectAria: "Seleccionar {title}",
        nctPrefix: "NCT",
        score: "Relevancia heurística {score}/100",
        recruiting: "Reclutando",
        analysis: "Por qué este estudio se posicionó aquí",
        assessNow: "Evaluar ahora",
        assessing: "Evaluando…",
        matchedCriteria: "Datos del perfil considerados",
        missingInfo: "Criterios desconocidos o faltantes",
        moreTemplate: "+{count} más",
      },
      filters: {
        headerTitle: "Filtrar y seleccionar",
        subtextTemplate:
          "Mostrando {shown} de {total} coincidencias. Selecciona los ensayos clínicos que quieres incluir en tu resumen compartible.",
        recruitingFocus:
          "Mostrando {count} ensayos clínicos que están reclutando actualmente.",
        recruitingDisabled:
          "Mostrando todos los estados, incluidos ensayos clínicos cerrados.",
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
            "El filtro de reclutamiento prioriza los ensayos clínicos que están aceptando participantes.",
        },
        card: {
          sourceRecommendation: "Recomendación",
          sourceResearch: "Investigación profunda",
          statusUnknown: "Estado desconocido",
          phasePrefix: "Fase {phase}",
          remote: "Remoto",
          scoreLabel: "Relevancia heurística {score}/100",
          lastAssessed: "Última evaluación {time}",
          origin: "Fuente: {origin}",
          includeInSummary: "Incluir en resumen",
          selected: "Seleccionado",
          addToSummary: "Agregar al resumen",
        },
        empty:
          "Ningún ensayo clínico coincide con tus filtros. Intenta ampliar los criterios.",
      },
      share: {
        headerTitle: "Resumen para compartir",
        headerDescription:
          "Elige qué ensayos clínicos destacar y genera un resumen listo para copiar y enviar a tu médico o equipo de cuidadores.",
        actions: {
          back: "Atrás",
          preparing: "Preparando…",
          copySummary: "Copiar resumen ({count})",
        },
        info: {
          title: "¿Por qué compartir este resumen?",
          description:
            "Este resumen agrupa aspectos destacados de los ensayos clínicos, puntuaciones heurísticas de relevancia, criterios desconocidos y detalles clave para la revisión del equipo de atención. También puedes facilitárselo al Asistente de IA de Polaris para que te ayude a preparar preguntas.",
          openAssistant: "Abrir espacio de trabajo del asistente de IA",
        },
        selectedTrials: "Ensayos clínicos seleccionados",
        adjustFilters:
          "Ajusta los filtros para ver los ensayos clínicos que puedes incluir en el resumen.",
        summaryPreview: "Vista previa del resumen",
        readyBadge: "Listo para compartir",
        placeholder:
          'Selecciona ensayos clínicos y haz clic en "Copiar resumen" para generar un informe compartible.',
        toasts: {
          copied: "Resumen copiado al portapapeles.",
          readyTitle: "Resumen listo",
          readyDescription:
            "Puedes copiarlo manualmente desde la vista previa.",
          selectAtLeastOne:
            "Selecciona al menos un ensayo clínico para incluir.",
        },
      },
      detailModal: {
        title: "Detalles del ensayo",
        viewOnCtGov: "Ver en ClinicalTrials.gov",
        close: "Cerrar",
        sections: {
          overview: "Resumen",
          eligibility: "Revisión de relevancia",
          criteria: "Datos del perfil considerados",
          missingInfo: "Criterios desconocidos o faltantes",
          whyFit: "Por qué este estudio se posicionó aquí",
          doubleCheck: "Criterios de elegibilidad por confirmar",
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
          decision: "Etiqueta generada por el modelo",
          rationale: "Justificación",
          matchLevel: "Relevancia heurística",
          score: "Puntuación heurística de relevancia",
          scoreValueTemplate: "{score}/100",
          matchedOn: "Coincidencia encontrada el",
          source: "Fuente",
          origin: "Coincidencia vía",
          none: "Ninguno",
          notSpecified: "No especificado",
          matchedCriteria: "Datos del perfil considerados",
          therapyFocus: "Enfoque terapéutico",
          therapyFocusUnknown: "Enfoque no identificado",
          needsClarification: "Criterios desconocidos o faltantes",
          matchStrength: "Puntuación heurística de relevancia",
          matchedUnknown: "Fecha de coincidencia no disponible",
          criteriaMet: "Cumplido",
          criteriaNotMet: "No cumplido",
          criteriaUnclear: "No está claro",
          registryUpdated: "Registro actualizado el {date}",
          scoreBreakdown: "Desglose de puntuación",
        },
        summary: {
          title: "Resumen",
          description: "Datos clave para compartir con tu médico o cuidadores.",
        },
        buttons: {
          rerun: "Volver a evaluar",
          assessing: "Evaluando…",
        },
        notes: {
          safety:
            "Polaris no determina la elegibilidad. La puntuación de relevancia no es una probabilidad de elegibilidad; el centro del ensayo y tu profesional clínico deben confirmar la elegibilidad y la logística según los criterios completos.",
          focus:
            "Priorizamos ensayos clínicos de terapia dirigida, inmunoterapia y terapia celular. Vuelve a buscar si tienes nuevos registros o biomarcadores.",
        },
        fallbacks: {
          rationale:
            "Aquí aparecerá una justificación de relevancia después de que Polaris revise los datos disponibles del perfil.",
          noMissing:
            "No se registraron criterios desconocidos o faltantes. Esto no significa que se cumplan todos los criterios; el centro del ensayo y tu profesional clínico deben revisar todos los criterios de inclusión y exclusión.",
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
      pageTitle: "Búsqueda Profunda",
      mobileSummary: {
        text: "Busca investigación médica y obtén resúmenes respaldados por fuentes basados en tus expedientes de salud.",
        nextStep: "Iniciar nueva investigación",
      },
      pageDescription:
        "Busca investigación médica y obtén un resumen con fuentes basado en tu pregunta y tus registros. Úsalo cuando quieras citas para conversar con tu equipo médico.",
      reportModal: {
        userQuestionLabel: "Pregunta del usuario",
        reportTitle: "Informe de búsqueda profunda de Polaris",
        reportSubtitle: "Búsqueda profunda en la literatura con citas",
        clinicalQuestionTitle: "Pregunta clínica",
      },
      newSearch: {
        label: "¿Qué te gustaría investigar hoy?",
        title: "Iniciar nueva búsqueda",
        description:
          "Cuéntanos qué decisión clínica o pregunta médica estás explorando.",
        placeholder:
          "Ejemplo: Investigar terapias dirigidas y estrategias combinadas para cáncer de mama ER+/HER2- metastásico tras progresión con CDK4/6.",
        button: "Iniciar Búsqueda Profunda",
        buttonLoading: "Iniciando investigación…",
        helper:
          "Ejecutaremos un flujo de trabajo de 3 rondas de IA + Google Search: comenzar de forma amplia, profundizar en las pistas prometedoras y luego validar con estudios de casos y ensayos clínicos.",
        suggestionsLabel: "¿Necesitas inspiración?",
        suggestions: [
          "¿Cuáles son las últimas opciones de tratamiento para mi tipo y etapa de cáncer?",
          "Compara los efectos secundarios y la eficacia de mis alternativas de tratamiento actuales.",
          "¿Qué significan los resultados de mis biomarcadores para mis opciones de tratamiento?",
          "Explora las opciones de inmunoterapia disponibles para mi condición.",
        ],
        placeholderTitle: "Inicia tu primera Búsqueda Profunda",
        placeholderDescription:
          "Dinos qué investigar y ejecutaremos un flujo de trabajo de 3 rondas con IA + Búsqueda de Google para ti.",
        badges: {
          geminiWithSearch: "IA + Búsqueda de Google",
          rounds: "Fases: 3",
          references: "Referencias: fuentes verificadas + citas en línea",
        },
        toastSuccess:
          "Tu Búsqueda Profunda está en cola. Te avisaremos en cuanto termine.",
        toastError:
          "No pudimos iniciar la búsqueda. Por favor, inténtalo de nuevo.",
        paymentRequiredToast:
          "Añade créditos para iniciar una búsqueda de investigación.",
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
        insufficientData:
          "Necesitamos al menos un documento o autorreporte para ejecutar una búsqueda profunda.",
        unknownAction: "Acción desconocida",
        roundSummaryFallback: "No se pudo generar un resumen para esta ronda.",
      },
      apiErrors: {
        reportIdRequired: "Se requiere el ID del informe",
        patientIdRequired: "Se requiere el ID del paciente",
        reportNotFound: "No se encontró el informe",
      },
      credits: {
        title: "Créditos requeridos",
        description:
          "No tienes suficientes créditos para realizar una búsqueda profunda. Cada análisis cuesta {credits} créditos.",
        available: "{count} crédito{s} disponible(s)",
        freeTrial:
          "{runs} crédito{s_runs} gratis restantes ({credits} crédito{s_credits} gratis)",
        purchase: "Comprar créditos",
      },
      reportViewer: {
        disclaimer:
          "Esta investigación se genera automáticamente en tres fases. Recuerda que los resultados son informativos y no sustituyen el consejo de tu médico.",
        tabs: {
          answer: "Respuesta",
          sources: "Fuentes",
          details: "Detalles",
        },
        actions: {
          copy: "Copiar",
          print: "Imprimir",
        },
        toasts: {
          copied: "Informe copiado al portapapeles.",
          copyFailed: "No se pudo copiar el informe.",
        },
        helpers: {
          queued: "Tu Búsqueda Profunda está en cola y comenzará pronto…",
          processing:
            "Investigando y analizando fuentes. Esto puede tardar unos minutos…",
          failed: "Algo salió mal durante la búsqueda. Inténtalo de nuevo.",
          groundingUnavailable:
            "No se pudieron verificar las fuentes tras varios intentos. No se utilizó ningún crédito. Inicia una nueva búsqueda para volver a intentarlo.",
          evidenceValidationFailed:
            "No se pudo validar de forma segura la evidencia tras varios intentos. No se utilizó ningún crédito. Inicia una nueva búsqueda para volver a intentarlo.",
        },
        emptyTitle: "Informe de Búsqueda Profunda",
        emptyDescription:
          "Selecciona una búsqueda anterior para ver los detalles.",
        emptyHelper:
          "Inicia una nueva búsqueda para obtener un informe personalizado con citas y referencias.",
        headerTitle: "Búsqueda Profunda con IA",
        answer: {
          keySourcesTitle: "Fuentes clave",
          keySourcesDescription: "Algunas fuentes que respaldan este resumen.",
          viewAllSources: "Ver todas las fuentes",
        },
        status: {
          completed: "Completada",
          failed: "Error",
          researching: "Investigando",
          queued: "En espera",
          round1: "Fase 1: Panorama general (Amplio)",
          round2: "Fase 2: Análisis profundo",
          round3: "Fase 3: Validación",
          generating: "Generando informe final…",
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
          awaitingFirst: "Esperando los primeros resultados…",
          queuedTemplate: "{count} fase(s) pendiente(s).",
          badgeTemplate: "Fase {n}",
          inProgress: "En curso",
          toggleDetails: "Ver detalles",
          queryPrefix: "Consulta:",
          keyFindings: "Hallazgos clave",
          recommendationsTitle: "Siguientes pasos sugeridos",
        },
        details: {
          technicalTitle: "Detalles técnicos",
          technicalDescription:
            "Salida sin procesar de cada fase de investigación (puede ser larga).",
          showTechnicalDetails: "Mostrar detalles técnicos",
          hideTechnicalDetails: "Ocultar detalles técnicos",
        },
        mainReport: {
          title: "Informe final",
          description: "",
          pending:
            "El informe final estará disponible cuando terminen todas las fases.",
        },
        references: {
          title: "Referencias",
          description:
            "Las citas integradas corresponden a la lista de fuentes a continuación.",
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
    molecularTumorBoard: {
      breadcrumb: "Ayuda con informe genómico",
      pageTitle: "Ayuda con informe genómico",
      mobileSummary: {
        text: "Obtén un resumen más claro de tus informes de patología y genómica para ayudarte a preparar tu próxima visita.",
        nextStep: "Generar informe",
      },
      title: "Ayuda con informe genómico",
      description:
        "Obtén un resumen más claro de tus informes de patología y genómica. Úsalo cuando estés revisando resultados o preparando preguntas para tu equipo médico.",
      printHeader: {
        title: "Informe del Comité de Tumores Moleculares de Polaris",
        subtitle:
          "Interpretación de oncología de precisión de patología y genómica",
      },
      actions: {
        generate: "Generar informe",
        refresh: "Actualizar estado",
        openDocuments: "Abrir documentos",
        recheckSources: "Volver a comprobar informes",
        creditCost: "Usa {credits} créditos por informe.",
        copy: "Copiar informe",
        retry: "Reintentar generación",
        print: "Imprimir informe",
      },
      requirements: {
        pathology: "Informe de patología",
        genomics: "Informe genético / de mutaciones",
        found: "Encontrado",
        missing: "Falta",
        updatedLabel: "Actualizado",
        missingPathology:
          "Sube un informe de patología (o marca un tipo de documento como “pathology”).",
        missingGenomics:
          "Sube un informe genómico/de mutaciones (o marca un tipo de documento como “genomic”, “mutation” o “NGS”).",
        hint: "Consejo: si los informes ya están cargados pero no se detectan, abre los detalles del documento (Documentos → Acciones → Ver detalles) y actualiza el título o el tipo de documento para incluir “pathology” y “genomic”.",
      },
      sections: {
        executive: "Resumen Clínico Ejecutivo",
        variants: "Análisis de Variantes y Significado Biológico",
        pathway: "Análisis de Vías",
        therapeutic: "Implicaciones Terapéuticas",
        immunotherapy: "Evaluación de Inmunoterapia",
        cellTherapy: "Evaluación de Terapia Celular",
        hereditary: "Riesgo de Cáncer Hereditario",
        references: "Referencias",
        patientBottomLine: "Conclusión en lenguaje sencillo",
        caseFacts: "Lo que leímos en tus informes (solo hechos)",
        keyTakeaways: "Puntos clave (lo más importante ahora)",
        variantInterpretation:
          "Interpretación variante por variante (por alteración)",
        trials: "Ensayos clínicos",
        nextSteps: "Próximos pasos sugeridos + preguntas para tu equipo médico",
        uncertainty: "Datos faltantes / incertidumbre",
      },
      sectionsShort: {
        executive: "Resumen",
        variants: "Variantes",
        pathway: "Vías",
        therapeutic: "Terapia",
        immunotherapy: "Inmunoterapia",
        cellTherapy: "Terapia celular",
        hereditary: "Hereditario",
        references: "Referencias",
        patientBottomLine: "Conclusión",
        caseFacts: "Hechos",
        keyTakeaways: "Claves",
        variantInterpretation: "Detalle variantes",
        trials: "Ensayos",
        nextSteps: "Próximos",
        uncertainty: "Incertidumbre",
      },
      patientOverview: {
        backToOverview: "Volver al resumen",
        disclaimerTitle: "Importante",
        disclaimerDescription:
          "Este informe es informativo y puede estar incompleto. Confirma los detalles en tus informes originales y coméntalo con tu equipo de atención.",
        summaryTitle: "En palabras sencillas",
        summaryDescription:
          "Un breve resumen basado en tus informes de patología y genómica.",
        summaryEmpty:
          "No encontramos una sección de resumen breve en este informe. Abre el informe completo para revisar los detalles.",
        factsTitle: "Lo que leímos en tus informes",
        factsDescription:
          "Hallazgos extraídos directamente del texto de tu patología/genómica.",
        factsEmpty:
          "No se encontró una sección explícita de solo hechos. Abre el informe completo para revisar detalles.",
        keyTakeawaysTitle: "Lo más importante ahora",
        keyTakeawaysDescription:
          "Hallazgos de alto impacto para comentar en tu próxima visita.",
        keyTakeawaysEmpty:
          "No se encontró una sección de puntos clave. Abre el informe completo para revisar detalles.",
        variantsTitle: "Cambios genéticos clave mencionados",
        variantsDescription:
          "Si algo parece incorrecto, confía en el informe genómico original (el OCR puede tener errores).",
        variantsEmpty:
          "Abre el informe completo para ver el desglose completo de genes/variantes.",
        openVariantDetails: "Abrir detalles de genes/variantes",
        nextStepsTitle: "Qué hacer a continuación",
        nextStepsDescription:
          "Algunas ideas para ayudarte a usar este informe de forma segura.",
        nextSteps: [
          "Lleva este informe a tu próxima cita (o compártelo con tu círculo de apoyo).",
          "Pregunta qué cambios genéticos importan más ahora y si alguno es incierto.",
          "Pregunta por terapias dirigidas, inmunoterapia y ensayos clínicos que puedan aplicar a tu situación.",
          "Pregunta si se recomienda asesoramiento genético para ti o tu familia.",
        ],
        uncertaintyTitle: "Qué es incierto o falta",
        uncertaintyDescription:
          "Vacíos de datos o ambigüedades que podrían cambiar la interpretación.",
        uncertaintyEmpty:
          "No se encontró una sección explícita de incertidumbre. Abre el informe completo para revisar detalles.",
        openReferences: "Ver referencias",
        openClinicalDetails: "Ver informe completo",
        questionsTitle: "Preguntas para hacer",
        questionsDescription:
          "Úsalas para guiar una conversación con tu equipo.",
        questions: [
          "¿Qué hallazgos son los más importantes para mis decisiones de tratamiento?",
          "¿Hay resultados inciertos o faltantes según mis informes?",
          "¿Algún hallazgo sugiere una terapia dirigida o un ensayo sobre el que debería preguntar?",
          "¿Es probable que la inmunoterapia me ayude en mi caso y por qué?",
          "¿Debería considerar asesoramiento genético por riesgo de cáncer hereditario?",
        ],
      },
      history: {
        title: "Historial",
        description: "Reabre interpretaciones previas de patología molecular.",
        empty: "Aún no hay interpretaciones de patología molecular.",
        runLabel: "Ejecución",
        reportReadyLabel: "Informe listo",
        runNumberTemplate: "Ejecución #{id}",
      },
      viewer: {
        title: "Informe",
        description:
          "Actualiza para obtener el estado más reciente del análisis molecular.",
        documentsLabel: "documentos",
        empty: "Selecciona una ejecución para ver el estado y los resultados.",
        emptyDescription:
          "Selecciona una ejecución del historial o inicia un nuevo análisis para ver los resultados aquí.",
        runCreated: "Creado",
        deepResearchAgent: "Comité de tumores moleculares con IA",
        processingHint:
          "El análisis molecular está en curso. Actualiza en un momento para recuperar el informe.",
        queuedHint: "En cola. Actualiza pronto para revisar el progreso.",
        failedHint:
          "La tarea de análisis falló. Puedes ejecutarla de nuevo después de verificar tus informes.",
        emptyReportHint:
          "Aún no hay informe disponible. Actualiza para comprobar si se completó.",
        references: {
          openSource: "Abrir fuente",
          empty:
            "No se pudieron analizar automáticamente las referencias numeradas. A continuación se muestra el Markdown de las referencias sin procesar.",
        },
      },
      status: {
        queued: "En cola",
        processing: "Investigando",
        completed: "Completado",
        failed: "Falló",
      },
      errors: {
        unknown_intent: "Acción desconocida.",
        missing_sources:
          "Sube tanto el informe de patología como el informe genómico/de mutaciones.",
        task_id_required: "Se requiere el ID de la tarea.",
        payment_required: "Añade créditos para generar un informe.",
        unknown_error: "Ocurrió un error desconocido.",
      },
      toasts: {
        started: "Se inició la interpretación de patología molecular.",
        refreshed: "Estado actualizado.",
        alreadyLatest: "El último informe ya coincide con los datos actuales.",
        failed: "Algo salió mal. Inténtalo nuevamente.",
        paymentRequired:
          "Añade créditos para generar un informe. Este análisis usa {credits} créditos.",
        copied: "Informe copiado al portapapeles.",
      },
    },
    guidelines: {
      versionTemplate: "Versión {version}",
      versionWithDateTemplate: "Versión {version} ({date})",
      printHeader: {
        title: "Informe de análisis de guías de Polaris",
        subtitle:
          "Análisis de cumplimiento de guías de tratamiento alineadas con NCCN",
      },
      markdown: {
        executiveSummary: "Resumen ejecutivo",
        diagnosis: "Diagnóstico",
        oneLineSummary: "Resumen en una línea",
        tnmStaging: "Estadificación TNM",
        molecularProfile: "Perfil molecular",
        criticalDataGaps: "Lagunas críticas de datos",
        treatmentStrategy: "Estrategia de tratamiento",
        treatmentPaths: "Rutas de tratamiento",
        suggestedTimeline: "Cronograma sugerido",
        clinicalTrialKeywords: "Palabras clave de ensayos clínicos",
        toxicitySafety: "Gestión de toxicidad y seguridad",
        sideEffectMatrix: "Matriz de efectos secundarios",
        prehabilitationPlan: "Plan de prehabilitación",
        holisticCare: "Cuidado holístico",
        nutritionStrategy: "Estrategia nutricional",
        supplementInteractions: "Interacciones con suplementos",
        psychosocial: "Apoyo psicosocial",
        labels: {
          tumor: "Tumor",
          nodes: "Ganglios",
          metastasis: "Metástasis",
          clinicalStage: "Estadio clínico",
          stageExplanation: "Explicación del estadio",
          visualImplication: "Implicación visual",
          prognosticImplication: "Implicación pronóstica",
          urgency: "Urgencia",
          mechanism: "Mecanismo",
          protocol: "Protocolo",
          contraindications: "Advertencias de contraindicación",
          estimatedDuration: "Duración estimada",
          description: "Descripción",
          phase: "Fase",
          keywords: "Palabras clave",
          acute: "Agudo",
          cumulative: "Acumulativo",
          longTerm: "A largo plazo",
          timing: "Momento de administración",
          rationale: "Justificación",
          dietaryApproach: "Enfoque dietético",
          recommendations: "Recomendaciones",
          biomarker: "Biomarcador",
          result: "Resultado",
          type: "Tipo",
          significance: "Significado",
          interaction: "Interacción",
          missingTest: "Prueba faltante",
          heritableRiskAnalysis: "Análisis de riesgo hereditario",
          familialPattern: "Patrón familiar",
          caregiverGuidance: "Guía para cuidadores",
          context: "Contexto",
          doctorDiscussionGuide: "Guía de discusión con el médico",
        },
      },
      components: {
        diagnosis: {
          summary: {
            title: "Resumen de Diagnóstico",
          },
          tnm: {
            title: "Análisis Profundo de Estadificación TNM",
            tumor: "T - Tumor",
            visualImplication: "Implicación Visual:",
            nodes: "N - Ganglios Linfáticos",
            prognosticImplication: "Implicación Pronóstica:",
            metastasis: "M - Metástasis",
            clinicalStage: "Grupo de Estadio Clínico",
            notAvailable: "Información de estadificación TNM no disponible",
            notAvailableDesc:
              "Los detalles de la estadificación no se encontraron en sus registros médicos. Por favor, consulte con su oncólogo para obtener la información completa de estadificación.",
          },
          molecular: {
            title: "Perfil Molecular y Biológico (La 'Huella Digital')",
            understanding: "Comprendiendo los Biomarcadores:",
            prognosticLabel: "Marcadores Pronósticos:",
            prognosticDesc: "Indican la agresividad de la enfermedad",
            predictiveLabel: "Marcadores Predictivos:",
            predictiveDesc: "Indican qué medicamentos funcionarán mejor",
            bothLabel: "Ambos:",
            bothDesc: "Marcadores que tienen valor pronóstico y predictivo",
          },
          gaps: {
            title: "Lagunas Críticas de Datos (Acción Requerida)",
            nextSteps: "Próximos Pasos:",
            requestTests:
              "Solicite estas pruebas inmediatamente a su oncólogo. Estas pruebas son requeridas por las guías NCCN para una planificación óptima del tratamiento.",
          },
        },
        doctorQuestions: {
          title: "Guía de Discusión con el Médico",
          howToUse: {
            title: "Cómo Usar Esta Guía:",
            description:
              "Estas preguntas están adaptadas a su situación médica específica y diseñadas para ayudarle a tener una conversación productiva con su oncólogo. Siéntase libre de copiarlas en sus notas o imprimir esta página para llevar a su cita.",
          },
          copyAll: "Copiar Todas las Preguntas",
          critical: {
            title: "Preguntas Críticas",
            description:
              "Estas preguntas abordan aspectos urgentes o cruciales de su atención que deben discutirse lo antes posible.",
          },
          important: {
            title: "Preguntas Importantes",
            description:
              "Estas preguntas le ayudarán a aclarar decisiones importantes sobre el tratamiento y a optimizar su plan de atención.",
          },
          helpful: {
            title: "Preguntas Útiles",
            description:
              "Estas preguntas pueden proporcionar información adicional y ayudarle a comprender mejor su condición y tratamiento.",
          },
          noQuestions:
            "No se identificaron preguntas específicas. Por favor, consulte su plan de tratamiento y cualquier duda con su oncólogo.",
          whyMatters: "Por qué esto importa:",
          copied: "¡Copiado!",
          copy: "Copiar",
          toasts: {
            questionCopied: "Pregunta copiada al portapapeles",
            allCopied: "Todas las preguntas copiadas al portapapeles",
          },
        },
        executiveSummary: {
          assessment: {
            compliant: "Conforme",
            partiallyCompliant: "Parcialmente Conforme",
            needsOptimization: "Necesita Optimización",
            criticalGaps: "Lagunas Críticas",
          },
          overallAssessment: {
            title: "Evaluación General",
            statusLabel: "Estado de Cumplimiento NCCN:",
            scoreLabel: "Puntuación de Cumplimiento:",
            scoreVisualization: "Visualización de Puntuación:",
          },
          summary: {
            title: "Resumen Ejecutivo",
          },
          insights: {
            title: "Contenido de Este Informe",
            diagnosis: {
              title: "Diagnóstico de Precisión",
              description:
                "Estadificación TNM, perfil molecular y lagunas de datos identificadas",
            },
            treatment: {
              title: "Estrategia de Tratamiento",
              description:
                "Opciones de tratamiento basadas en la evidencia, cronograma y ensayos clínicos",
            },
            toxicity: {
              title: "Gestión de Toxicidad",
              description:
                "Perfiles de efectos secundarios y pasos de preparación previos al tratamiento",
            },
            holistic: {
              title: "Atención Holística",
              description:
                "Estrategias de nutrición, interacciones con suplementos y consideraciones familiares",
            },
            questions: {
              title: "Preguntas para el Médico",
              description:
                "Preguntas priorizadas adaptadas a su situación específica",
            },
            trials: {
              title: "Ensayos Clínicos",
              keyword: "palabra clave de coincidencia de ensayo",
              keywordSingular: "palabra clave de coincidencia de ensayo",
              keywordPlural: "palabras clave de coincidencia de ensayos",
              identified: "identificado",
            },
          },
          disclaimer: {
            title: "📋 Este informe está diseñado para su empoderamiento",
            description:
              "Este análisis exhaustivo tiene como objetivo ayudarle a comprender su diagnóstico y opciones de tratamiento en profundidad. No sustituye el consejo médico profesional. Siempre discuta el contenido de este informe con su equipo oncológico antes de tomar cualquier decisión de tratamiento.",
          },
        },
        holistic: {
          patterns: {
            likelyFamilial: "Probablemente Familiar (Hereditario)",
            possiblyFamilial: "Posiblemente Familiar",
            likelySporadic: "Probablemente Esporádico (No Hereditario)",
          },
          nutritional: {
            title: "Precisión Nutricional",
            dietaryApproach: "Enfoque Dietético:",
            specificRecommendations: "Recomendaciones Específicas:",
            supplementInteractions: "Interacciones con Suplementos:",
            important: "Importante:",
            supplementWarning:
              "Algunos suplementos pueden interferir con su tratamiento. Revise esta lista con su oncólogo antes de tomar cualquier suplemento, hierba o vitamina.",
            notAvailable:
              "Información sobre estrategia nutricional no disponible",
            table: {
              supplement: "Suplemento",
              interaction: "Interacción",
              recommendation: "Recomendación",
            },
          },
          psychosocial: {
            title: "Consideraciones Psicosociales y Familiares",
            heritableRisk: "Análisis de Riesgo Hereditario:",
            geneticCounseling: "Asesoramiento Genético Recomendado:",
            geneticCounselingDesc:
              "Basado en el análisis, usted podría beneficiarse de asesoramiento y pruebas genéticas. Esto puede ayudar a identificar síndromes de cáncer hereditarios (como el síndrome de Lynch o mutaciones BRCA) que podrían afectar las decisiones de tratamiento y las recomendaciones de detección para los miembros de la familia.",
            caregiver: "Para sus cuidadores:",
          },
        },
        toxicity: {
          matrix: {
            title: "Matriz Personalizada de Efectos Secundarios",
            understanding: "Comprendiendo los Efectos Secundarios:",
            acuteLabel: "Agudos/Inmediatos:",
            acuteDesc:
              "Efectos secundarios que ocurren durante o poco después del tratamiento (p. ej., náuseas, reacciones a la infusión)",
            cumulativeLabel: "Acumulativos:",
            cumulativeDesc:
              "Efectos secundarios que empeoran o se acumulan con el tiempo con dosis repetidas (p. ej., neuropatía, fatiga, anemia)",
            longTermLabel: "A Largo Plazo/Latentes:",
            longTermDesc:
              "Efectos secundarios que pueden aparecer meses o años después del tratamiento (p. ej., toxicidad cardíaca, segunda neoplasia maligna)",
            importantNote: "Nota Importante:",
            importantNoteDesc:
              "Estos efectos secundarios corresponden a los medicamentos específicos de su plan de tratamiento propuesto. No todos los pacientes experimentan todos los efectos secundarios. Su equipo médico le monitorizará de cerca y le proporcionará atención de apoyo para manejar cualquier efecto secundario que ocurra.",
          },
          prehab: {
            title: "Plan de Prehabilitación",
            preparing: "Preparación para el Tratamiento:",
            preparingDesc:
              "Estas acciones deben tomarse antes de que comience el tratamiento para minimizar los riesgos y optimizar la preparación de su cuerpo para la terapia. Discuta cada elemento con su equipo de atención.",
            notAvailable:
              "No se identificaron recomendaciones específicas de prehabilitación en este momento.",
          },
        },
        treatmentStrategy: {
          decisionTree: {
            title: "Árbol de Decisión de Tratamiento",
            understanding: "Comprendiendo las Rutas de Tratamiento:",
            understandingDesc:
              "Las guías NCCN ofrecen múltiples enfoques de tratamiento. Cada ruta a continuación representa una estrategia de tratamiento válida con diferentes consideraciones. Discuta con su oncólogo qué ruta es la mejor para su situación específica.",
            notAvailable:
              "Árbol de decisión de tratamiento no disponible. Por favor, discuta las opciones de tratamiento con su oncólogo.",
          },
          timeline: {
            title: "Cronograma de Tratamiento",
            phases: "Fases del Tratamiento:",
            phasesDesc:
              "Este cronograma muestra la secuencia esperada de atención y la duración estimada para cada fase. Los cronogramas reales pueden variar según su respuesta al tratamiento y los efectos secundarios.",
            notAvailable: "Cronograma de tratamiento no disponible",
          },
          trials: {
            title: "Compatibilidad con Ensayos Clínicos",
            howToFind: "Cómo Encontrar Ensayos Relevantes:",
            howToFindDescPrefix: "Use estas palabras clave para buscar en ",
            howToFindDescSuffix:
              "o pregunte a su oncólogo sobre ensayos que coincidan con sus mutaciones específicas.",
            keywords: "Palabras Clave de Búsqueda:",
          },
        },
        utils: {
          priority: {
            critical: "Crítico",
            important: "Importante",
            helpful: "Útil",
            unknown: "Prioridad Desconocida",
          },
          urgency: {
            immediate: "Inmediata",
            high: "Alta",
            moderate: "Moderada",
            unknown: "Urgencia Desconocida",
          },
          markerType: {
            prognostic: "Pronóstico",
            predictive: "Predictivo",
            both: "Ambos",
            unknown: "Marcador Desconocido",
          },
          biomarkerTable: {
            empty: "No se identificaron marcadores moleculares",
            biomarker: "Biomarcador",
            result: "Resultado",
            significance: "Relevancia clínica",
          },
          timeline: {
            notAvailable: "Cronograma de tratamiento no disponible",
          },
          treatmentPath: {
            protocol: "Protocolo:",
            mechanism: "Mecanismo:",
            evidence: "Nivel de Evidencia:",
            contraindications: "Advertencias de Contraindicación",
          },
          sideEffectMatrix: {
            empty: "Información de efectos secundarios no disponible",
            drug: "Medicamento",
            acute: "Agudo (Inmediato)",
            cumulative: "Acumulativo (Con el Tiempo)",
            longTerm: "A Largo Plazo/Latente",
          },
          prehab: {
            empty: "Recomendaciones de prehabilitación no disponibles",
            timing: "Momento:",
          },
        },
      },
      common: {
        unknown: "desconocido",
      },
      breadcrumb: "Guías Clínicas",
      pageTitle: "Análisis de Guías Clínicas",
      mobileSummary: {
        text: "Análisis impulsado por IA de tus registros frente a guías de atención estándar para identificar vías de optimización.",
        nextStep: "Ejecutar análisis",
      },
      pageDescription:
        "Compara tus registros con guías de atención estándar (como NCCN) y obtén preguntas para hacerle a tu médico. Úsalo cuando te estés preparando para una cita o revisando tu plan.",
      empty: {
        title: "Análisis de guías en curso",
        description:
          "Comparamos automáticamente sus terapias documentadas con las vías NCCN tan pronto como los nuevos documentos terminan de procesarse. Subir registros adicionales afina las tarjetas de puntuación.",
        cta: "Abrir documentos",
      },
      secondOpinion: {
        title: "Segunda Opinión de IA",
        form: {
          placeholder: "¿Alguna pregunta o preocupación específica?",
          generate: "Generar informe",
          generating: "Generando informe…",
        },
        toasts: {
          draftedTitle: "Informe redactado",
          draftedDescription: "Se ha añadido una perspectiva clínica.",
          errorTitle: "Error",
          errorDescription: "Por favor, inténtelo de nuevo.",
        },
        display: {
          draftedAtTemplate: "Redactado {time}",
          recently: "justo ahora",
          clinicianOverview: "Resumen del clínico",
          keyFindings: "Hallazgos clave",
          concerns: "Preocupaciones",
          recommendedActions: "Acciones recomendadas",
          questionsForOncologist: "Preguntas para su oncólogo",
          promptedWithPrefix: "Su pregunta:",
        },
      },
      header: {
        badgePending: "información pendiente",
        updated: "Actualizado {time}",
        ringAverageLabel: "Alineación Media",
        ringAverageCaption: "Puntuación media para todos: {avg}/100",
        aligned: "alineado",
        partial: "progreso parcial",
        needsAttention: "necesita atención",
      },
      howItWorks: {
        title: "Cómo Funciona Este Análisis",
        description:
          "Comparamos sus terapias documentadas, biomarcadores y planes de seguimiento con la vía clínica establecida para su condición. Las tarjetas de puntuación resaltan lo que está en marcha, lo que está parcialmente completo y qué partes de la guía pueden requerir una discusión con su médico.",
        badges: {
          nccn: "Referenciado por NCCN",
          sourced: "Basado en documentos",
          readyToShare: "Listo para Compartir",
        },
        actions: {
          askAssistant: "Preguntar al asistente",
          askAssistantToastTitle: "Asistente listo",
          askAssistantToastDesc:
            "Dile al asistente de IA en qué guía profundizar y redactará puntos de conversación.",
          reviewDocuments: "Revisar documentos fuente",
          restart: "Reiniciar análisis de guía",
          restartPending: "Reiniciando…",
          restartToastTitle: "Reinicio solicitado",
          restartToastDescription:
            "Estamos reconstruyendo las tarjetas de puntuación NCCN. Actualice esta página en breve para ver los resultados actualizados.",
          restartToastErrorTitle: "Fallo al reiniciar",
          restartToastErrorDescription:
            "No pudimos reiniciar el análisis de guía. Inténtelo de nuevo en un minuto o contacte con soporte.",
          analyzeToastTitle: "Análisis de guía iniciado",
          analyzeToastDescription:
            "Reconstruyendo la alineación NCCN. Actualice en breve para ver los resultados.",
          analyzeToastErrorTitle: "No se pudo iniciar el análisis",
          analyzeToastErrorDescription:
            "Por favor, inténtelo de nuevo o contacte con soporte.",
        },
      },
      card: {
        alignmentLabel: "Alineación de Guías",
        updated: "Actualizado {time}",
        noSummary: "No hay resumen disponible.",
        sections: {
          summary: "Resumen",
          recommendations: "Recomendaciones",
          gaps: "Lagunas a abordar",
          education: "Educación",
        },
        statusPending: "estado pendiente",
        status: {
          analysisFailed: "Análisis Fallido",
          initializing: "Inicializando…",
          loadingContext: "Cargando Contexto del Paciente…",
          analyzingCompliance: "Analizando Cumplimiento…",
          pending: "Pendiente…",
        },
        alignmentScore: "Puntuación de Alineación: {score} / 100",
      },
      selection: {
        step1Title: "Paso 1: Seleccionar una Guía",
        step1Description:
          "Elija una interpretación de guía clínica de la NCCN con la que comparar su plan de atención.",
        getSuggestions: "Obtener Sugerencias de IA",
        getSuggestionsLoading: "Obteniendo Sugerencias de IA…",
        dividerLabel: "o",
        browseAllLabelTemplate: "Explorar Todas las Guías ({count})",
        previousAnalysesTitle: "Análisis Anteriores",
        previousAnalysesAnalyzedTemplate: "Analizado {time}",
        selectedGuidelineTitle: "Guía Seleccionada",
        changeButtonLabel: "Cambiar",
        analysisReportTitle: "Informe de análisis",
        step2DescriptionTemplate:
          "Analice su plan de atención con las guías NCCN {guideline}.",
        runAnalysis: "▶ Ejecutar Análisis",
        runAnalysisLoading: "Iniciando Análisis…",
        dialog: {
          title: "Guías Sugeridas por IA",
          description: "Basado en sus documentos médicos y perfil de salud",
          analyzing: "Analizando sus datos de salud…",
          errorHint:
            "Cargue un documento médico o espere a que termine el procesamiento, luego inténtelo de nuevo.",
          confidenceLabel: "Confianza:",
          select: "Seleccionar",
          cancel: "Cancelar",
          browseAll: "Explorar Todas las Guías",
          emptyLoading: "Generando sugerencias de IA…",
          emptyNoSuggestions:
            "No hay sugerencias disponibles. Por favor, cargue documentos médicos primero.",
          paymentRequiredToast:
            "Añada créditos para seguir usando las sugerencias de IA.",
          paymentRequiredMessage:
            "Necesita créditos para obtener sugerencias de IA.",
          snapshotMissingError:
            "No pudimos encontrar ningún documento procesado aún. Por favor, cargue un registro médico y espere a que termine de procesarse.",
          genericError:
            "Error al obtener sugerencias de IA. Por favor, inténtelo de nuevo.",
        },
        toasts: {
          guidelineSelectedTemplate: "Seleccionado: {guideline}",
        },
        languageMismatch: {
          title:
            "El idioma de análisis anteriores ya no coincide con tu cuenta",
          description:
            "El idioma de la cuenta es la única fuente de verdad. Algunos análisis/trabajos de guías antiguos se crearon en otro idioma, por eso se ocultan aquí.",
          regenerateButton: "Volver a generar en el idioma de la cuenta",
          selectHint:
            "Selecciona una guía y luego ejecuta un análisis nuevo para actualizar los resultados en el idioma actual de tu cuenta.",
        },
        creditsRequired: {
          title: "Créditos Requeridos",
          descriptionTemplate:
            "No tiene suficientes créditos para ejecutar este análisis. Cada análisis cuesta {credits} créditos.",
          button: "Comprar Créditos",
        },
        allGuidelines: {
          title: "Todas las Guías NCCN",
          description: "Seleccione la guía que mejor se adapte a su condición",
        },
      },
      analysis: {
        inProgressTitle: "Análisis en Curso",
        inProgressDescriptionFallback: "Procesando su análisis de guía…",
        reportTitle: "Informe Estratégico 360°",
        reportDescriptionTemplate: "{guideline} • {time}",
        patientOverview: {
          disclaimerTitle: "No es asesoramiento médico",
          disclaimerDescription:
            "Esto es solo informativo. Puede estar incompleto si faltan registros y no reemplaza la atención médica.",
          summaryTitle: "Lo que dice",
          summaryDescription:
            "Un resumen breve basado en los registros que has subido.",
          nextStepsTitle: "Qué hacer a continuación",
          nextStepsDescription:
            "Algunos puntos de conversación para ayudarte a prepararte para tu próxima cita.",
          nextStepsBringToVisit:
            "Lleva esto a tu próxima cita y revísalo con tu médico.",
          nextStepsUseQuestions:
            "Usa las preguntas de abajo para guiar la conversación.",
          missingInfoTitle: "Información faltante que podría ser importante",
          missingInfoNone: "No se marcaron pruebas faltantes en este informe.",
          openClinicalDetails: "Abrir detalles clínicos",
          showClinicalDetails: "Mostrar detalles clínicos",
          hideClinicalDetails: "Ocultar detalles clínicos",
          clinicalDetailsTitle: "Detalles clínicos (opcional)",
          clinicalDetailsDescription:
            "Secciones detalladas que puedes revisar con tu equipo de atención.",
          questionsTitle: "Preguntas para tu médico",
          questionsDescription:
            "Preguntas principales extraídas de este informe.",
          questionsEmpty:
            "No se generaron preguntas específicas. Añade más registros y vuelve a intentarlo, o pregúntale a tu médico en qué enfocarte a continuación.",
          viewAllQuestions: "Ver todas las preguntas",
        },
        toasts: {
          copied: "Informe copiado al portapapeles.",
          copyFailed: "No se pudo copiar el informe.",
        },
        actions: {
          copyFullReport: "Copiar informe completo",
          printReport: "Imprimir informe",
        },
        rerunButton: "🔄 Volver a Ejecutar Análisis",
        tabs: {
          overview: "Resumen",
          diagnosis: "Diagnóstico",
          treatment: "Tratamiento",
          toxicity: "Seguridad",
          holistic: "Estilo de vida",
          questions: "Preguntas",
        },
        legacyBannerTitle: "Formato de análisis anterior detectado",
        legacyBannerDescription:
          'Este análisis fue creado con un formato antiguo. Haga clic en "Volver a Ejecutar Análisis" arriba para generar un informe estratégico completo de 360 grados con secciones detalladas sobre diagnóstico, tratamiento, seguridad y más.',
        legacyBannerUpgradeButton: "Actualizar a Informe Completo",
      },
      progress: {
        title: "Análisis de Guía",
        stageLabel: "Progreso de la etapa",
        stageCounterTemplate: "{current}/{total}",
        progressAriaLabel: "Progreso del análisis",
        estimatedTime: "Esto suele tardar entre 30 y 60 segundos.",
        takingLonger:
          "Esto está tardando más de lo habitual. Por favor, espere…",
        canLeave:
          "Aún se está procesando. Puede salir de esta página de forma segura.",
        retryAttemptTemplate: "Reintento {current} de {max}",
        stages: {
          queued: {
            title: "En Cola",
            description: "Su análisis comenzará en breve…",
          },
          preparing: {
            title: "Preparando",
            description:
              "Cargando el contexto del paciente y los registros médicos…",
          },
          analyzing: {
            title: "Analizando",
            description: "Comparando el plan de atención con las guías NCCN…",
          },
          completed: {
            title: "Completo",
            description: "Su informe estratégico de 360 grados está listo.",
          },
          failed: {
            title: "Fallido",
            description:
              "No se pudo completar el análisis. Por favor, inténtelo de nuevo.",
          },
        },
        errors: {
          generic:
            "Fallo del análisis. Por favor, inténtelo de nuevo o contacte con soporte si esto continúa.",
        },
      },
    },
    secondOpinionPage: {
      breadcrumb: "Segunda opinión",
      metaTitle: "Segunda Opinión Independiente",
      title: "Segunda Opinión Independiente",
      description:
        "Obtén una revisión estructurada de tus registros que destaque preguntas para hacer y aspectos a verificar. Úsala cuando quieras una segunda revisión antes de tu próxima cita.",
      languageMismatch: {
        title: "El idioma de análisis anteriores ya no coincide con tu cuenta",
        description:
          "El idioma de la cuenta es la única fuente de verdad. Algunos análisis de guías/segundas opiniones antiguos se crearon en otro idioma, por eso se ocultan aquí.",
        regenerateButton: "Ir a Guías para volver a generar",
      },
      printHeader: {
        title: "Informe de segunda opinión de Polaris",
        subtitle:
          "Revisión independiente por IA del diagnóstico y plan de tratamiento",
      },
      reportActions: {
        copyFullReport: "Copiar informe completo",
        printReport: "Imprimir informe",
      },
      emptyTitle: "Aún no hay análisis de guías clínicas",
      emptyDescription:
        "Ejecuta primero un análisis de guías clínicas para desbloquear las segundas opiniones.",
      section: {
        latestAnalysisTemplate: "Último análisis: {time}",
        generatedTemplate: "Generado {time}",
        unknownTime: "desconocido",
        carePlanLabel: "Tu plan de atención",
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
        inProgressDescriptionFallback: "Estamos procesando tu solicitud…",
        summaryHeading: "Resumen de la guía",
        defaultQuestionsHeading: "Preguntas clínicas predeterminadas",
        defaultQuestionsIntro:
          "Nuestra segunda opinión integral aborda automáticamente:",
        defaultQuestionsItems: {
          diagnostic: {
            title: "Certeza diagnóstica:",
            description:
              "¿Existen lagunas en el estudio diagnóstico o pruebas adicionales que deberían considerarse?",
          },
          treatment: {
            title: "Alineación del tratamiento:",
            description:
              "¿El plan de tratamiento actual se alinea con las guías más recientes de la NCCN y la evidencia clínica?",
          },
          alternatives: {
            title: "Alternativas terapéuticas:",
            description:
              "¿Hay otras opciones recomendadas por las guías o ensayos clínicos que merezca la pena explorar?",
          },
          biomarkers: {
            title: "Oportunidades por biomarcadores:",
            description:
              "Según los biomarcadores disponibles, ¿existen terapias dirigidas o enfoques de medicina de precisión a considerar?",
          },
          gaps: {
            title: "Brechas críticas:",
            description:
              "¿Cuáles son los próximos pasos o las lagunas de información más importantes que deben abordarse?",
          },
        },
      },
      patientOverview: {
        disclaimerTitle: "No es asesoramiento médico",
        disclaimerDescription:
          "Esto es solo informativo. Puede estar incompleto si faltan registros y no reemplaza la atención médica.",
        summaryTitle: "Lo que dice",
        summaryDescription: "Un resumen breve basado en tus registros.",
        keyTakeawaysTitle: "Conclusiones clave",
        nextStepsTitle: "Qué hacer a continuación",
        nextStepsDescription:
          "Algunos próximos pasos sugeridos que puedes revisar con tu médico.",
        actionsEmpty:
          "No se incluyeron próximos pasos específicos en este informe.",
        viewActionPlan: "Ver el plan de acción completo",
        questionsTitle: "Preguntas para tu médico",
        questionsDescription:
          "Preguntas principales extraídas de este informe.",
        questionsEmpty:
          "No se generaron preguntas específicas. Añade más registros y vuelve a intentarlo, o pregúntale a tu médico en qué enfocarte a continuación.",
        viewAllQuestions: "Ver todas las preguntas",
        showClinicalDetails: "Mostrar detalles clínicos",
        hideClinicalDetails: "Ocultar detalles clínicos",
        clinicalDetailsTitle: "Detalles clínicos (opcional)",
        clinicalDetailsDescription:
          "Secciones detalladas que puedes revisar con tu equipo de atención.",
      },
      tabs: {
        overview: "Resumen",
        diagnosis: "Diagnóstico",
        treatment: "Tratamiento",
        critical: "Crítico",
        actions: "Acciones",
        candid: "Opinión directa",
      },
      report: {
        fallback: {
          executiveSummary:
            "No se pudieron cargar todos los detalles de esta segunda opinión. Vuelve a ejecutar el análisis si necesitas información actualizada.",
          diagnosticCertaintyExplanation:
            "Los detalles sobre la certeza diagnóstica no estaban disponibles en este informe.",
          diagnosticQuality:
            "No se proporcionaron notas sobre la calidad diagnóstica.",
          treatmentAssessment:
            "Faltaban los detalles de la evaluación del tratamiento en este informe.",
          alignmentWithStandards:
            "No se proporcionó la alineación con los estándares.",
          candidAssessment: "Evaluación directa no disponible.",
        },
        badges: {
          severity: {
            critical: "Crítico",
            high: "Alto",
            moderate: "Moderado",
          },
          priority: {
            critical: "Crítico",
            important: "Importante",
            helpful: "Útil",
          },
          urgency: {
            immediate: "Inmediato",
            high: "Alto",
            moderate: "Moderado",
            routine: "Rutina",
          },
          confidence: {
            high: "Confianza Alta",
            moderate: "Confianza Media",
            low: "Confianza Baja",
          },
        },
        likelihood: {
          unknown: "Desconocido",
        },
        executiveSummary: {
          headerTitle: "Segunda Opinión Independiente",
          labels: {
            overallConfidence: "Confianza General:",
            diagnosticCertainty: "Certeza Diagnóstica:",
          },
          sections: {
            executiveSummaryTitle: "Resumen Ejecutivo",
            keyTakeawaysTitle: "Puntos Clave",
            reportContainsTitle: "Contenido del Informe",
            diagnosticReviewTitle: "Revisión Diagnóstica",
            treatmentOptionsTitle: "Opciones de Tratamiento",
            criticalIssuesTitle: "Asuntos Críticos",
            actionableGuidanceTitle: "Guía de Acción",
          },
          stats: {
            diagnosticTemplate:
              "{differentials} diagnósticos diferenciales, {tests} pruebas recomendadas",
            treatmentTemplate:
              "{alternatives} tratamientos alternativos, {trials} ensayos clínicos encontrados",
            criticalTemplate:
              "{redFlags} alertas identificadas, {gaps} brechas de atención señaladas",
            actionableTemplate:
              "{questions} preguntas para el oncólogo, {actions} acciones del paciente",
          },
          disclaimer: {
            title: "📋 Esta es una Segunda Opinión Independiente",
            description:
              "Este análisis ofrece una perspectiva clínica fresca e independiente sobre tu caso. Está diseñado para ayudarte a hacer mejores preguntas y tomar decisiones más informadas con tu equipo de oncología. Siempre discute el contenido de este informe con tus médicos antes de realizar cambios en el tratamiento.",
          },
        },
        diagnosticReview: {
          assessment: {
            high: "Alta Certeza",
            moderate: "Certeza Moderada",
            needsVerification: "Necesita Verificación",
            unavailable: "Evaluación no disponible",
          },
          titles: {
            certaintyAssessment: "Evaluación de Certeza Diagnóstica",
            differentialDiagnoses: "Diagnósticos Diferenciales",
            recommendedTests: "Pruebas Adicionales Recomendadas",
            summary: "Resumen de Evaluación Diagnóstica",
          },
          labels: {
            assessment: "Evaluación:",
            confidence: "Nivel de Confianza:",
            explanation: "Explicación:",
            diagnosticDataQuality: "Calidad de Datos Diagnósticos:",
          },
          differentialDiagnoses: {
            calloutTitle: "Entendiendo los Diagnósticos Diferenciales:",
            calloutDescription:
              "Estas son condiciones alternativas que podrían explicar tus síntomas o hallazgos. La probabilidad indica qué tan posible es cada alternativa según los datos disponibles. Discute estos puntos con tu oncólogo si tienes dudas.",
            empty: "No se identificaron diagnósticos alternativos",
            columns: {
              condition: "Condición",
              clinicalReasoning: "Razonamiento clínico",
            },
          },
          recommendedTests: {
            calloutTitle: "Por qué importan las pruebas adicionales:",
            calloutDescription:
              "Estas pruebas podrían proporcionar mayor certeza diagnóstica, guiar la selección del tratamiento o descartar diagnósticos alternativos. Las pruebas se priorizan por urgencia. Consulta con tu oncólogo cuáles son apropiadas para ti.",
            empty: "No hay pruebas adicionales recomendadas en este momento",
            columns: {
              test: "Prueba",
              whyItHelps: "Cómo ayuda",
            },
          },
          summary: {
            goodTitle: "✓ Base Diagnóstica Sólida",
            goodDescription:
              "El diagnóstico parece bien establecido con alta certeza según los datos disponibles. No se identificaron diagnósticos alternativos significativos ni brechas en las pruebas.",
          },
        },
        treatmentOptions: {
          titles: {
            currentApproachAssessment:
              "Evaluación del Enfoque de Tratamiento Actual",
            alternativeOptions: "Opciones de Tratamiento Alternativas",
            clinicalTrials: "Oportunidades de Ensayos Clínicos",
            emergingTherapies: "Terapias Emergentes",
            summary: "Resumen de Evaluación de Tratamiento",
          },
          labels: {
            assessment: "Evaluación:",
            alignmentWithStandards: "Alineación con Estándares:",
            evidence: "Evidencia:",
            rationale: "Justificación:",
            tradeoffs: "Consideraciones:",
            relevantBiomarkers: "Biomarcadores Relevantes:",
            searchKeywords: "Palabras clave para ClinicalTrials.gov:",
          },
          alternativeOptions: {
            calloutTitle: "Entendiendo las Alternativas de Tratamiento:",
            calloutDescription:
              "Estas son opciones de tratamiento basadas en evidencia que vale la pena considerar según tu caso específico. Cada una incluye el nivel de evidencia y la categoría NCCN cuando corresponda. Discute estas alternativas con tu oncólogo para entender cuáles podrían ser adecuadas para ti.",
          },
          clinicalTrials: {
            calloutTitle: "Cómo encontrar ensayos relevantes:",
            calloutBeforeLink:
              "Usa las palabras clave proporcionadas para buscar en",
            calloutAfterLink:
              "o consulta con tu oncólogo sobre ensayos que coincidan con tu perfil de biomarcadores. Los ensayos clínicos pueden dar acceso a tratamientos de vanguardia que aún no están ampliamente disponibles.",
          },
          emergingTherapies: {
            calloutTitle: "Sobre las Terapias Emergentes:",
            calloutDescription:
              "Estos son tratamientos novedosos actualmente en desarrollo que resultan prometedores para tu afección. Aunque no son el estándar de atención, pueden estar disponibles a través de ensayos clínicos o programas de uso compasivo. Consulta con tu oncólogo si podrían ser relevantes para ti.",
          },
          summary: {
            goodTitle: "✓ El Enfoque Actual Parece Óptimo",
            goodDescription:
              "Según la evidencia actual y tu caso específico, no se identificaron opciones de tratamiento alternativas significativas ni oportunidades de ensayos clínicos que mejoren claramente el enfoque actual. Esto sugiere que el plan de tratamiento está bien alineado con las mejores prácticas.",
          },
        },
        actionPlan: {
          toasts: {
            copiedTitle: "Copiado al portapapeles",
            questionCopiedDescription: "Pregunta copiada",
            allCopiedDescription: "Todas las preguntas copiadas",
          },
          clipboard: {
            headerTitle:
              "Preguntas para mi Oncólogo (del Informe de Segunda Opinión)",
            contextLabel: "Contexto:",
            priorityLabels: {
              critical: "CRÍTICO",
              important: "IMPORTANTE",
              helpful: "ÚTIL",
            },
          },
          questions: {
            title: "Preguntas para tu Oncólogo",
            calloutTitle: "Cómo usar estas preguntas:",
            calloutDescription:
              "Estas preguntas están adaptadas a tu situación y priorizadas por importancia clínica. Las preguntas críticas podrían afectar las decisiones de tratamiento de inmediato, mientras que las importantes aclaran la estrategia y las útiles mejoran la comprensión. Copia preguntas individuales o la lista completa para llevarla a tu próxima cita.",
            copyAll: "Copiar Todas las Preguntas",
            whyThisMatters: "Por qué importa esto:",
            copyQuestion: "Copiar Pregunta",
          },
          patientActions: {
            title: "Acciones Recomendadas para el Paciente",
            calloutTitle: "Tomando Acción:",
            calloutDescription:
              "Estos son pasos concretos que puedes tomar para optimizar tu atención. Las acciones se priorizan por urgencia (Inmediato = en días, Alto = en 1-2 semanas, Moderado = próxima cita, Rutina = largo plazo). Marca las acciones a medida que las completes.",
          },
          prep: {
            title: "Preparándote para tu Próxima Cita",
            tipsTitle: "Consejos para una Discusión Productiva:",
            items: {
              shareTitle: "Comparte este informe:",
              shareDescription:
                "Lleva una copia de esta segunda opinión (o compártela digitalmente) con tu oncólogo antes o durante la cita.",
              startTitle: "Empieza con las preguntas críticas:",
              startDescription:
                "Aborda primero las preguntas de alta prioridad por si se acaba el tiempo.",
              notesTitle: "Toma notas:",
              notesDescription:
                "Escribe (o graba con permiso) las respuestas de tu médico para revisarlas después.",
              clarifyTitle: "Pide aclaraciones:",
              clarifyDescription:
                "Si las respuestas no son claras, pide a tu médico que te explique en términos más sencillos o que te dé recursos adicionales.",
              timeTitle: "Solicita tiempo para decidir:",
              timeDescription:
                "Si se discuten cambios importantes en el tratamiento, está bien pedir tiempo para pensar o buscar más información.",
            },
          },
          whyLabel: "Por qué: ",
        },
        criticalIssues: {
          noIssues: {
            title: "Evaluación de Atención",
            goodTitle: "✓ No se Identificaron Problemas Críticos",
            goodDescription:
              "No se identificaron alertas significativas ni brechas críticas en el enfoque de atención actual. Esto sugiere que la atención se está gestionando adecuadamente según la información disponible.",
          },
          redFlags: {
            title: "Alertas (Red Flags)",
            calloutTitle: "Entendiendo las Alertas:",
            calloutDescription:
              "Estos son patrones o problemas preocupantes que requieren atención inmediata. Las alertas se priorizan por gravedad (Crítico → Alto → Moderado). Discute estos hallazgos con tu oncólogo lo antes posible.",
          },
          gaps: {
            title: "Brechas en la Atención",
            calloutTitle: "Sobre las Brechas en la Atención:",
            calloutDescription:
              "Estos son elementos de la atención estándar que parecen faltar o estar incompletos según la información disponible. Las brechas se priorizan por urgencia (Inmediato → Alto → Moderado → Rutina). Abordar estas brechas podría mejorar los resultados o la calidad de la atención.",
            potentialImpactLabel: "Impacto Potencial:",
          },
          guidance: {
            title: "Cómo Abordar Estos Problemas",
            recommendedNextSteps: "Próximos Pasos Recomendados:",
            steps: {
              reviewTitle: "Revisa con tu Oncólogo:",
              reviewDescription:
                "Comparte este informe de segunda opinión con tu equipo de atención. Pídeles que aborden cada alerta y brecha identificada.",
              prioritizeTitle: "Prioriza por Gravedad/Urgencia:",
              prioritizeDescription:
                "Enfócate primero en los problemas críticos/inmediatos, luego trabaja en los de alta prioridad.",
              documentTitle: "Documenta las Respuestas:",
              documentDescription:
                "Lleva notas sobre cómo tu oncólogo aborda cada preocupación. Si las explicaciones no son claras, pide aclaraciones.",
              considerTitle: "Considera una Segunda Opinión Médica:",
              considerDescription:
                "Si tienes dudas sobre cómo se están abordando los problemas, podrías consultar a otro oncólogo en persona.",
            },
          },
        },
        candidAssessment: {
          title: "Evaluación Directa",
          calloutTitle: "Qué Proporciona esta Sección:",
          calloutDescription:
            "Esta es una evaluación directa y honesta de tu situación, como si fueras un familiar del oncólogo que proporciona esta segunda opinión. Sintetiza todos los hallazgos en una guía práctica y clara sobre las fortalezas de tu enfoque actual y las áreas de preocupación.",
          quickReference: {
            title: "Referencia Rápida: Dónde Enfocarse",
            items: {
              onlyOne: {
                title: "Si solo tienes tiempo para revisar una sección:",
                prefix: "Empieza con la pestaña",
                suffix:
                  "para identificar cualquier alerta o brecha que requiera atención inmediata.",
              },
              doctorVisit: {
                title: "Si te estás preparando para una cita médica:",
                prefix: "Enfócate en la pestaña",
                suffix:
                  ", que contiene preguntas priorizadas y una función de copiado para facilitar la preparación.",
              },
              treatmentOptions: {
                title: "Si quieres explorar opciones de tratamiento:",
                prefix: "Revisa la pestaña",
                suffix:
                  "para ver alternativas basadas en evidencia, ensayos clínicos y terapias emergentes relevantes para tu caso.",
              },
              diagnosisConcerns: {
                title: "Si tienes dudas sobre el diagnóstico:",
                prefix: "Consulta la pestaña",
                suffix:
                  "para ver la evaluación de la certeza diagnóstica, diagnósticos diferenciales y pruebas adicionales recomendadas.",
              },
            },
          },
          reminders: {
            title: "Recordatorios Importantes",
            disclaimerTitle:
              "Esta es una segunda opinión, no un reemplazo de tu equipo médico",
            disclaimerDescription:
              "Este análisis se basa en la documentación disponible y en las guías clínicas estándar. Tu oncólogo tiene contexto adicional (estado funcional, comorbilidades, preferencias personales, factores logísticos) que influye en las decisiones. Usa este informe como una herramienta de discusión, no como consejo médico definitivo.",
            nextSteps: "Siguientes Pasos:",
            items: {
              share:
                "Comparte este informe con tu oncólogo y equipo de atención",
              discuss:
                "Discute cualquier discrepancia entre esta evaluación y tu plan actual",
              ask: "Pide a tu médico que aborde preocupaciones o brechas específicas",
              consider:
                "Si sigues con dudas, considera una segunda opinión en persona con otro oncólogo",
              remember:
                "Recuerda: Es tu derecho entender tu tratamiento y hacer preguntas",
            },
          },
        },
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
          "{remaining} crédito{s_runs} gratis restantes ({total} crédito{s_credits} gratis)",
        purchaseButton: "Comprar créditos",
      },
      form: {
        summaryToggleLabel: "Añadir una pregunta específica (opcional)",
        questionLabel: "Tu pregunta",
        counterTemplate: "{count} / 500 caracteres",
        placeholder:
          "Ej.: ¿Deberíamos considerar cambiar a una terapia combinada dados los resultados recientes de las pruebas de imagen?",
        helper:
          "Esta pregunta se responderá además del análisis clínico estándar.",
        refreshingHelper:
          "Actualizando tu segunda opinión—normalmente 2–5 minutos.",
        submitLabel: "Solicitar Segunda Opinión",
        submitQueuedLabel: "En cola",
        queuedHelper:
          "Te notificaremos cuando el informe esté listo (generalmente en 2-5 minutos).",
      },
      list: {
        noOpinionYet:
          "Aún no se ha generado una segunda opinión para esta guía.",
      },
      toasts: {
        queuedTitle: "Segunda opinión solicitada",
        queuedDescriptionTemplate:
          "La segunda opinión para {guideline} estará lista en unos minutos.",
        errorTitle: "No se pudo solicitar la segunda opinión",
        alreadyLatest: "El último informe ya coincide con los datos actuales.",
        paymentRequired: "Añade créditos para solicitar una segunda opinión.",
        copied: "Informe copiado al portapapeles.",
        copyFailed: "No se pudo copiar el informe.",
      },
      statuses: {
        queued: "En cola",
        processing: "Procesando",
        completed: "Completado",
        failed: "Fallido",
        unknown: "Desconocido",
      },
      errors: {
        unknownIntent: "Solicitud inválida.",
        missingGuideline: "Falta seleccionar una guía.",
        serverConfiguration:
          "Error de configuración del servidor. Inténtalo de nuevo.",
        unexpected: "Algo salió mal. Inténtalo de nuevo.",
      },
      jobs: {
        title: "Solicitudes recientes de segunda opinión",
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
        title: "Análisis de Segunda Opinión",
        stageLabel: "Progreso de la etapa",
        stageCounterTemplate: "{current}/{total}",
        progressAriaLabel: "Progreso del análisis de segunda opinión",
        estimatedTime: "Esto suele tardar entre 1 y 2 minutos.",
        takingLonger: "Está tardando más de lo habitual. Por favor, espera…",
        canLeave:
          "Aún se está procesando. Puedes salir de esta página de forma segura.",
        retryAttemptTemplate: "Reintento {current} de {max}",
        unknownGuideline: "Análisis de interpretación de guías",
        stages: {
          queued: {
            title: "En cola",
            description: "Tu análisis de segunda opinión comenzará en breve…",
          },
          loadingAnalysis: {
            title: "Cargando análisis",
            description:
              "Cargando el análisis de interpretación de guías y el contexto del paciente…",
          },
          generatingOpinion: {
            title: "Generando opinión",
            description:
              "Analizando el plan de atención y generando una evaluación clínica independiente…",
          },
          completed: {
            title: "Completado",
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
            "El análisis falló. Inténtalo de nuevo o ponte en contacto con soporte si el problema persiste.",
        },
      },
    },
    marketplace: {
      breadcrumb: "Contribución a la investigación",
      pageTitle: "Contribución a la investigación",
      pageDescriptionTemplate:
        "{name}, contribuye a investigaciones aprobadas en tus propios términos. Participa por campaña, revoca el consentimiento en cualquier momento y haz el seguimiento de la compensación en un solo lugar.",
      nameFallback: "Paciente",
      summaryCards: {
        earnings: {
          title: "Ganancias totales",
          helper:
            "Compensación total de pagos conciliados y financiados por socios en todas las campañas.",
        },
        consents: {
          title: "Consentimientos activos",
          valueTemplate: "{active} / {total}",
          helper:
            "Haz un seguimiento de cuántas campañas pueden recibir tus datos anonimizados.",
          activeLabel: "Activos",
        },
        privacy: {
          title: "Garantías de privacidad",
          helper:
            "Mantienes el control con consentimiento por campaña, opciones de revocación e historial de exportaciones. La publicación permanece desactivada hasta que se apruebe la validación de privacidad.",
          bullets: {
            encrypt:
              "Las exportaciones están cifradas con enlaces de descarga que caducan.",
            audit:
              "El historial de consentimientos, pagos y exportaciones se registra por campaña.",
            revoke:
              "Revocar el consentimiento detiene el uso compartido futuro de inmediato.",
          },
        },
      },
      empty: {
        title: "No hay campañas de contribución disponibles",
        description:
          "Verás campañas de investigación elegibles aquí una vez que Polaris tenga suficientes datos estructurados para buscar coincidencias.",
        cta: "Revisar documentos",
      },
      header: {
        matches: "{count} coincidencias activas",
      },
      safety: {
        title: "Seguridad en tres pasos",
        bullets: {
          consent:
            "El consentimiento voluntario (opt-in) controla cada intercambio de datos.",
          payout:
            "Compensación transparente financiada por socios por cada exportación.",
          exports:
            "Historial completo de exportaciones y registro de auditoría.",
        },
      },
      protection: {
        title: "Cómo protegemos tus datos",
        description:
          "Cada campaña publica por adelantado la organización patrocinadora y los términos de compensación. Puedes revocar el consentimiento al instante y siempre podrás revisar el historial de exportaciones y el estado de los pagos por campaña.",
        rules: {
          title: "Reglas del programa",
          items: {
            rndOnly: "Solo para I+D aprobada, nunca para marketing.",
            internalTraining:
              "Sin entrenamiento de IA de terceros. Se permite el entrenamiento interno de modelos de Polaris.",
            compensation:
              "La compensación es financiada por el patrocinador por exportación, con seguimiento mediante referencias.",
            revocation:
              "Revoca en cualquier momento; la revocación cancela las exportaciones en cola de inmediato.",
          },
        },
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
          "La automatización nocturna compara los filtros de cohorte con tus registros más recientes. Revisa las coincidencias a continuación antes de otorgar el consentimiento.",
        empty:
          "Aún no hay coincidencias de cohorte. Sube nuevos registros o vuelve a consultar después de la próxima actualización.",
        table: {
          campaign: "Campaña",
          reason: "Motivo",
          matchedAt: "Fecha de coincidencia",
        },
        unknownCampaign: "Campaña no identificada",
        reasonFallback: "Cumple los criterios de la cohorte",
      },
      campaigns: {
        title: "Campañas",
        description:
          "Explora los programas elegibles y activa o desactiva el consentimiento cuando lo necesites.",
        organizationFallback: "Investigación independiente",
        badge: {
          consented: "Consentimiento otorgado",
          review: "Revisar",
        },
        rewardLabel: "Recompensa: {amount}",
        descriptionFallback: "No hay descripción disponible.",
      },
      consent: {
        title: "Panel de control de consentimiento",
        description:
          "Otorga, revisa o revoca el acceso para la campaña seleccionada. Los cambios surten efecto de inmediato.",
        toggleLabel:
          "Permitir que Polaris comparta datos anonimizados para esta campaña.",
        toggleHelper:
          "Puedes revocar el consentimiento al instante. La revocación detiene futuras exportaciones y cancela los trabajos de exportación en cola.",
        receipt: {
          title: "Recibo de consentimiento",
          description:
            "Para fines de auditoría, Polaris almacena un hash criptográfico del recibo por cada actualización del consentimiento (retenido indefinidamente).",
          hashLabel: "Hash del recibo",
          jsonTitle: "JSON del recibo",
          integrity: {
            verified: "Verificado",
            unverified: "No verificado",
          },
          readOnlyDescriptionTemplate: "Recibo de solo lectura para {name}",
          copy: "Copiar hash",
          copied: "Copiado",
          copyError: "No pudimos copiar ese hash. Inténtalo de nuevo.",
          unavailable: "Aún no disponible",
        },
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
            "Cuéntanos por qué revocas el consentimiento. Registramos esto junto con el historial de pagos y exportaciones por motivos de cumplimiento.",
          reasonLabel: "Motivo (opcional)",
          reasonPlaceholder:
            "Comparte el motivo para revocar el consentimiento…",
          recentReferences: "Referencias de pagos recientes",
          noReferences:
            "Aún no hay referencias de pago. Aún puedes revocar al instante; los cambios se aplican de inmediato.",
          cancel: "Cancelar",
          submit: "Revocar consentimiento",
          submitting: "Revocando…",
        },
        rewardLedger: {
          title: "Registro de recompensas",
          empty:
            "Aún no hay pagos registrados. A medida que se concilien los lotes, las entradas aparecerán aquí.",
          table: {
            amount: "Importe",
            type: "Tipo",
            status: "Estado",
            notes: "Notas",
          },
        },
        exports: {
          title: "Cronología de transparencia",
          empty:
            "Aún no se han realizado exportaciones. Una vez que se compartan los datos, verás los registros con las referencias de pago.",
          caption: "Historial de exportaciones para la campaña seleccionada",
          table: {
            exported: "Exportado",
            dataTypes: "Tipos de datos",
            records: "Registros",
            paymentStatus: "Estado del pago",
            reference: "Referencia",
            download: "Descargar",
          },
          actions: {
            generate: "Generar exportación",
            generating: "Generando…",
            download: "Descargar",
            downloadAria: "Descargar exportación {format}",
            expired: "Enlace caducado",
            unavailable: "Aún no disponible",
            expiresLabel: "El enlace caduca el {date}",
          },
        },
        batches: {
          title: "Lotes de pago",
          description:
            "Los pagos fluyen a través de la cola de pagos de Polaris. Puedes revisar los lotes más recientes a continuación.",
          empty: "Aún no hay lotes de pago registrados.",
          caption:
            "Lotes de pago recientes enviados para desembolsos por contribución",
          table: {
            batch: "Lote",
            processor: "Procesador",
            items: "Ítems",
            submitted: "Enviado",
            status: "Estado",
          },
        },
        payoutReferences: {
          title: "Referencias de pagos recientes",
          description:
            "Los recibos de exportación con referencias aparecen aquí después de que se concilien los lotes.",
          copied: "Referencia copiada al portapapeles.",
          copiedBadge: "Copiado",
          copyLabel: "Copiar referencia de pago {reference}",
          copyError: "No pudimos copiar esa referencia. Inténtalo de nuevo.",
        },
      },
      toasts: {
        consent: {
          grantedTitle: "Consentimiento otorgado",
          grantedDescription:
            "Polaris incluirá tus datos anonimizados en la próxima exportación.",
          revokedTitle: "Consentimiento revocado",
          revokedDescription:
            "Las futuras exportaciones se detendrán inmediatamente.",
          updateFailedTitle: "No se pudo actualizar el consentimiento",
        },
        exports: {
          queuedTitle: "Exportación en cola",
          queuedDescriptionTemplate:
            "{count} registros en cola para exportación.",
          queuedDescriptionFallback:
            "Trabajo de exportación puesto en cola. Revisa a continuación el estado de finalización.",
          failedTitle: "Error al exportar datos",
          queueNotConfigured: "La cola de exportación no está configurada.",
          releaseNotApproved:
            "La exportación para investigación está pausada hasta que se completen una validación independiente de desidentificación y la revisión de publicación.",
          sectionRequired: "Selecciona al menos una sección de exportación.",
          startFailed:
            "No pudimos iniciar esa exportación. Inténtalo de nuevo en breve.",
        },
      },
      apiErrors: {
        campaignNotFound: "No se encontró la campaña.",
        campaignNotAcceptingResponses:
          "Esta campaña no está aceptando respuestas en este momento.",
        consentChangeNotConfirmed:
          "No se pudo confirmar el cambio de consentimiento.",
      },
      tips: {
        title: "Consejos de contribución",
        description: "Mantén el control con estos recordatorios rápidos.",
        entries: {
          reviewConsent: {
            title: "Revisar los PDF de consentimiento",
            description:
              "Cada campaña enlaza a su texto de consentimiento jurídicamente vinculante. Polaris almacena cada versión para facilitar auditorías.",
          },
          trackPayouts: {
            title: "Sigue tus pagos",
            description:
              "Los pagos pendientes pasan a enviados una vez que el procesador de pagos pone en cola el lote. Te avisaremos en la página de inicio del asistente.",
          },
          controlExports: {
            title: "Controlar exportaciones",
            description:
              "Puedes descargar tu propio historial de exportaciones o revocar el uso compartido en cualquier momento. Polaris actualiza a todos los socios automáticamente.",
          },
        },
      },
    },
    biomarkers: {
      metaTitle: "Resultados de laboratorio",
      breadcrumb: "Resultados de laboratorio",
      pageTitle: "Resultados de laboratorio",
      mobileSummary: {
        text: "Rastrea tus resultados de laboratorio a lo largo del tiempo con análisis de tendencias y comparaciones con rangos de referencia.",
        nextStep: "Agregar nueva lectura",
      },
      pageDescription:
        "Los resultados de laboratorio extraídos de tus registros aparecen aquí automáticamente para que puedas hacer un seguimiento de las tendencias y compararlos con los rangos de referencia. Añade una lectura manual en cualquier momento.",
      header: {
        showingTemplate:
          "Mostrando {results} resultados · {readings} lecturas en total · {flagged} fuera de rango",
        toggleAll: "Ver todos",
        toggleFlaggedOnly: "Solo fuera de rango",
      },
      empty:
        "No hay resultados para este filtro. Los documentos recientes completarán esta tabla automáticamente; registra una lectura manualmente si necesitas algo antes.",
      table: {
        test: "Prueba",
        biomarker: "Biomarcador",
        trend: "Tendencia",
        latestValue: "Último valor",
        referenceRange: "Rango de referencia",
        date: "Fecha",
        status: "Estado",
      },
      dateUnknown: "Fecha desconocida",
      uploadedDateDetailTemplate: "Subido el {date}",
      card: {
        readingsCount: "{count} lecturas",
        trendAria: "Gráfico de tendencia de {biomarker}",
        viewDescriptionAria: "Ver descripción de {biomarker}",
        latestValue: "Último valor",
        referenceRange: "Rango de referencia",
        date: "Fecha",
        status: "Estado",
      },
      assistantSummary: {
        emptyNoNumeric:
          "No hay tendencias numéricas de resultados de laboratorio para mostrar. Añade un valor de laboratorio numérico para ver tendencias.",
        emptyNoReadings:
          "Aún no se han capturado lecturas de resultados de laboratorio. Añade tu primer valor de laboratorio para que el asistente pueda mostrar tendencias y alertas.",
        dateLabelTemplate: " el {date}",
        flaggedOneTemplate:
          "Polaris marcó 1 resultado de laboratorio. {biomarker} se midió en {value}{unit}{dateLabel}.",
        flaggedManyTemplate:
          "Polaris marcó {count} resultados de laboratorio. {biomarker} se midió en {value}{unit}{dateLabel}.",
        inRangeOneTemplate:
          "Este resultado de laboratorio muestra una tendencia dentro del rango. El último valor registrado de {biomarker} fue {value}{unit}{dateLabel}.",
        inRangeManyTemplate:
          "Los {count} resultados numéricos de laboratorio muestran una tendencia dentro del rango. El último valor registrado de {biomarker} fue {value}{unit}{dateLabel}.",
        notAssessedOneTemplate:
          "La fuente no proporcionó un rango de referencia, por lo que Polaris no evaluó si {biomarker} está dentro del rango. Último valor: {value}{unit}{dateLabel}.",
        notAssessedManyTemplate:
          "No se proporcionaron rangos de referencia para {count} resultados, por lo que Polaris no evaluó si están dentro del rango. Último {biomarker}: {value}{unit}{dateLabel}.",
      },
      statusLegend:
        "El estado compara únicamente el último valor con el rango de referencia registrado por la fuente. El color rojo significa fuera de rango o marcado por la fuente.",
      status: {
        noRange: "Sin rango definido",
        noRangeHelper: "No se proporcionó un rango de referencia",
        notAssessed: "No evaluado",
        notAssessedHelper: "La fuente no proporcionó un rango de referencia",
        flagged: "Marcado por la fuente",
        flaggedHelper: "La fuente marcó este resultado como anormal",
        above: "Por encima del rango",
        aboveHelper: "Objetivo ≤ {max}",
        below: "Por debajo del rango",
        belowHelper: "Objetivo ≥ {min}",
        within: "Dentro del rango",
        withinHelper: "Dentro del objetivo",
        qualitative: "Cualitativo",
        qualitativeHelper: "Resultado no numérico",
      },
      dialog: {
        trigger: "Añadir lectura",
        title: "Añadir resultado de laboratorio",
        description:
          "Registra un resultado de laboratorio para mantener las tendencias actualizadas y compararlo con los rangos de referencia.",
        form: {
          biomarkerLabel: "Prueba",
          biomarkerPlaceholder: "Ej.: hemoglobina o CA 125",
          valueLabel: "Valor",
          unitLabel: "Unidad",
          unitPlaceholder: "mg/dL",
          refMinLabel: "Rango de referencia (mín.)",
          refMaxLabel: "Rango de referencia (máx.)",
          optionalPlaceholder: "Opcional",
          observedLabel: "Observado el",
          saveButton: "Guardar lectura",
          saving: "Guardando…",
          cancel: "Cancelar",
        },
      },
      toasts: {
        saved: "Resultado de laboratorio guardado.",
        saveError:
          "No pudimos guardar ese resultado de laboratorio. Inténtalo de nuevo.",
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
        needsAttention: {
          title: "Requieren atención",
          description:
            "Resultados fuera de rango o marcados como anormales en el informe de origen.",
        },
        cancerBiomarkers: {
          title: "Biomarcadores oncológicos",
          description:
            "Marcadores tumorales, hallazgos moleculares, IHQ, MSI/MMR/TMB, PD-L1 y resultados de cáncer germinales o somáticos.",
        },
        treatmentMonitoring: {
          title: "Seguimiento del tratamiento",
          description:
            "Hemogramas, pruebas renales, hepáticas, electrolitos, tiroides, coagulación y otros análisis de laboratorio seguidos habitualmente durante la atención oncológica.",
        },
        otherRelevant: {
          title: "Otros resultados relevantes",
          description:
            "Resultados anormales o relevantes para la atención médica que no encajan en las secciones principales.",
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
        title: "Ajustes",
        account: "Cuenta",
        credits: "Créditos",
        appearance: "Apariencia",
        language: "Idioma",
        connections: "Conexiones",
        notifications: "Notificaciones",
        email: "Correo electrónico",
        sessions: "Sesiones activas",
        password: "Contraseña",
      },
      pages: {
        account: {
          title: "Cuenta",
          avatar: "Avatar",
          clickToChange:
            "Haz clic en el avatar para cambiar tu foto de perfil.",
          nameEmail: "Nombre y correo electrónico",
          nameEmailTemplate: "{name}, {email}",
          currentSignIn: "Inicio de sesión actual",
          signedInAs: "Sesión iniciada como {email}",
          deleteAccount: "Eliminar cuenta",
          deleteDescription: "Eliminar permanentemente tu cuenta.",
          deleteDialog: {
            title: "Confirmación final",
            descriptionTemplate:
              "Esta acción no se puede deshacer. Para confirmar, introduce la dirección de correo electrónico {email}.",
            placeholderTemplate: "Escribe {email} para confirmar",
          },
          errors: {
            invalidFormData: "Datos del formulario no válidos.",
            adminAccountCannotDelete:
              "La cuenta de administrador no se puede eliminar.",
            accountDeleted: "Cuenta eliminada.",
            noAvatarToDelete: "No hay avatar para eliminar.",
            avatarDeleted: "Avatar eliminado.",
            avatarUpdated: "Avatar actualizado.",
            invalidIntent: "Intención no válida.",
            unexpectedError: "Ocurrió un error inesperado.",
          },
        },
        credits: {
          title: "Créditos",
          description:
            "Consulta tu saldo, añade créditos y revisa el uso reciente.",
          addCredits: {
            title: "Añadir créditos",
            description: "El pago se procesa de forma segura con {provider}.",
            helper:
              "Los créditos nunca caducan y se pueden utilizar para análisis impulsados por IA.",
            cta: "Añadir créditos con Stripe",
          },
          history: {
            title: "Transacciones recientes",
            description: "Tus últimos 10 movimientos de crédito.",
            empty: "Aún no hay transacciones registradas.",
            headers: {
              date: "Fecha",
              type: "Tipo",
              description: "Descripción",
              amount: "Importe",
            },
          },
        },
        appearance: {
          title: "Apariencia",
          description:
            "Personaliza la apariencia de la aplicación. Cambia automáticamente entre los temas de día y de noche.",
          largeText: {
            title: "Texto grande",
            description:
              "Aumenta el tamaño de fuente y el espaciado en toda la aplicación.",
          },
        },
        language: {
          title: "Idioma",
          description:
            "Establece tu idioma preferido para el contenido y los resúmenes generados por IA.",
          hint: "Esta configuración determina el idioma del contenido y los resúmenes generados por IA.",
          save: "Guardar preferencia",
          saving: "Guardando…",
          toasts: {
            invalidSelection: "Selección de idioma no válida.",
            updated: "Preferencia de idioma actualizada.",
          },
        },
        connections: {
          title: "Conexiones",
          description:
            "Puedes conectar tu cuenta con servicios de terceros a continuación.",
          status: {
            connectedOnTemplate: "Conectado el {date}",
            notConnected: "No conectado",
          },
          actions: {
            connect: "Conectar",
            disconnect: "Desconectar",
            connecting: "Conectando…",
            disconnecting: "Desconectando…",
          },
          toasts: {
            connectFailed: "No se pudo conectar.",
            disconnectFailed: "No se pudo desconectar.",
          },
        },
        notifications: {
          title: "Notificaciones",
          description:
            "Elige cómo Polaris debe recordarte las actualizaciones de tu atención médica.",
          toasts: {
            unsupportedAction: "Acción no compatible",
            channelsRequired: "Selecciona al menos un canal de entrega.",
            updateFailed:
              "No se pudieron actualizar las preferencias de recordatorios.",
            updated: "Preferencias de recordatorios actualizadas.",
          },
          form: {
            cardTitle: "Preferencias de recordatorios",
            cardDescription:
              "Configura la frecuencia, los canales de entrega y los horarios de los recordatorios.",
            enableLabel: "Activar recordatorios",
            enableDescription:
              "Los recordatorios incluyen resúmenes diarios de documentos, resúmenes de IA y coincidencias de ensayos clínicos.",
            cadenceLabel: "Frecuencia",
            sendTimeLabel: "Hora del recordatorio (UTC)",
            timezoneLabel: "Zona horaria",
            timezoneFootnote:
              "La selección de la zona horaria se guarda para futuras localizaciones.",
            channelsLabel: "Canales de entrega",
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
            saving: "Guardando…",
          },
          upcoming: {
            title: "Programación próxima",
            description:
              "Haz un seguimiento del próximo envío programado y de las entregas recientes.",
            nextReminder: "Siguiente recordatorio",
            disabled: "Los recordatorios están actualmente desactivados.",
            recentTitle: "Envíos recientes",
            recentEmpty: "Aún no se han registrado entregas de recordatorios.",
            table: {
              headers: {
                scheduled: "Programado",
                channel: "Canal",
                status: "Estado",
                sent: "Enviado",
              },
              statuses: {
                sent: "Enviado",
                failed: "Fallido",
                pending: "Pendiente",
              },
              notAvailable: "—",
            },
          },
          components: {
            stats: {
              errorTitle: "Error",
              errorDescription:
                "Error al cargar las estadísticas de notificaciones.",
              cards: {
                totalTitle: "Total enviados",
                totalSubtitle:
                  "Histórico total de notificaciones por correo electrónico",
                deliveredTitle: "Entregados",
                deliveredSubtitle: "{rate}% tasa de éxito",
                failedTitle: "Fallidos",
                failedSubtitle: "{rate}% tasa de error",
                pendingTitle: "Pendientes",
                pendingSubtitle: "En espera de entrega",
              },
              activity: {
                title: "Actividad reciente",
                description:
                  "Actividad de notificaciones por correo electrónico durante los últimos 7 días",
                legendDaily: "Actividad diaria",
                legendSent: "Enviados",
                legendFailed: "Fallidos",
                emptyTitle: "Sin actividad reciente",
                emptySubtitle: "Tu actividad de notificaciones aparecerá aquí",
              },
              quick: {
                title: "Métricas de rendimiento",
                description:
                  "Indicadores de rendimiento de entrega de correos electrónicos",
                successRate: "Tasa de éxito de entrega",
                avgDaily: "Promedio diario de correos electrónicos",
                perDaySuffix: "/día",
                systemHealth: "Estado del sistema",
                healthGood: "Óptimo",
                healthNeedsAttention: "Requiere atención",
              },
            },
            history: {
              errorTitle: "Error",
              errorDescription:
                "Error al cargar el historial de notificaciones.",
              headerTitle: "Historial de correos electrónicos",
              headerDescription:
                "Consulta tu historial de notificaciones por correo electrónico y el estado de entrega",
              totalTemplate: "{count} notificaciones en total",
              searchPlaceholder: "Buscar notificaciones…",
              statusPlaceholder: "Filtrar por estado",
              filterAll: "Todos los estados",
              filterSent: "Enviados",
              filterFailed: "Fallidos",
              filterPending: "Pendientes",
              filterCancelled: "Cancelados",
              emptyTitle: "No se encontraron notificaciones",
              emptyAdjustFilters: "Intenta ajustar tus filtros",
              emptyWillAppear:
                "Verás tus notificaciones por correo electrónico aquí una vez que se envíen",
              loadMore: "Cargar más (próximamente)",
              item: {
                toPrefix: "Para: ",
                sentTemplate: "Enviado {date}",
                createdTemplate: "Creado {date}",
                showMore: "Ver más",
                showLess: "Ver menos",
                idLabel: "ID de notificación:",
                errorLabel: "Error:",
                templateLabel: "Plantilla:",
              },
            },
          },
        },
        email: {
          title: "Notificaciones por correo electrónico",
          description:
            "Gestiona tus preferencias de notificaciones por correo electrónico y suscripción.",
          cardTitle: "Configuración de correo electrónico",
          cardDescription:
            "Configura cómo y cuándo recibes notificaciones por correo electrónico.",
          save: "Guardar preferencias",
          saving: "Guardando…",
          unsavedChanges: "Tienes cambios sin guardar",
          toasts: {
            saveSuccess:
              "Preferencias de notificaciones actualizadas correctamente.",
            saveError: "No se pudieron actualizar las preferencias.",
          },
          enableLabel: "Habilitar notificaciones por correo electrónico",
          enableDescription:
            "Recibir notificaciones por correo electrónico de Polaris",
          enableDescriptionTemplate:
            "Recibe notificaciones por correo electrónico en {email}",
          frequencyLabel: "Frecuencia de notificaciones",
          frequencyHelp:
            "Elige con qué frecuencia deseas recibir notificaciones",
          digestTimeLabel: "Hora del resumen",
          digestTimeHelp: "¿A qué hora prefieres recibir tu resumen?",
          categoriesLabel: "Categorías de notificaciones",
          categoriesDescription:
            "Elige qué tipos de notificaciones deseas recibir.",
          testEmail: {
            button: "Correo de prueba",
            sendingLabel: "Enviando…",
            firstNameFallback: "Usuario de prueba",
            successToast: "Correo de prueba enviado correctamente.",
            errorToast: "No se pudo enviar el correo de prueba.",
          },
          frequencyOptions: {
            instant: "Inmediata",
            daily: "Diaria",
            weekly: "Semanal",
            never: "Nunca",
          },
          categories: {
            appointments: {
              name: "Citas",
              description: "Recibe notificaciones sobre próximas citas",
            },
            documents: {
              name: "Documentos",
              description:
                "Recibe una notificación cuando se suban nuevos documentos",
            },
            messages: {
              name: "Mensajes",
              description:
                "Alertas sobre nuevos mensajes de tu equipo de atención",
            },
            biomarkers: {
              name: "Biomarcadores",
              description:
                "Notificaciones de resultados de biomarcadores y alertas",
            },
            tasks: {
              name: "Tareas y recordatorios",
              description: "Recordatorios de tareas y fechas límite",
            },
            system: {
              name: "Notificaciones del sistema",
              description:
                "Actualizaciones importantes del sistema y notificaciones de la cuenta",
            },
            marketing: {
              name: "Marketing y actualizaciones",
              description: "Actualizaciones de productos, consejos y boletines",
            },
          },
        },
        password: {
          title: "Contraseña",
          changeTitle: "Cambiar contraseña",
          changeDescription:
            "Si ya has establecido tu contraseña, puedes actualizarla aquí. Si has olvidado tu contraseña, restablécela a continuación.",
          resetTitle: "Restablecer contraseña",
          resetDescription:
            "Si has olvidado tu contraseña, puedes restablecerla aquí. Como alternativa, si te has registrado a través de GitHub / Google y más, también puedes establecer tu contraseña aquí.",
          resetCta: "Restablecer contraseña ↗",
          dialog: {
            trigger: "Cambiar contraseña",
            title: "Cambiar contraseña",
            description:
              "Realiza cambios a tu contraseña aquí. Puedes cambiar tu contraseña y establecer una nueva.",
            fields: {
              currentPassword: "Contraseña actual",
              newPassword: "Nueva contraseña",
              confirmNewPassword: "Confirmar nueva contraseña",
            },
            actions: {
              save: "Guardar cambios",
              saving: "Guardando…",
            },
            toasts: {
              success:
                "Contraseña cambiada con éxito. Se cerraron las demás sesiones.",
              error: "Ocurrió un error inesperado.",
            },
          },
        },
        sessions: {
          title: "Sesiones",
          description:
            "Si es necesario, puedes cerrar sesión en todas las demás sesiones del navegador. Abajo se muestran algunas de tus sesiones recientes, pero esta lista puede no estar completa. Si crees que tu cuenta ha sido comprometida, también deberías cambiar tu contraseña.",
          errorLoading: "Error al cargar las sesiones.",
          refresh: "Actualizar",
          empty: "No se encontraron sesiones.",
          toastSuccess: "Se cerró sesión en otras sesiones correctamente.",
          toastError: "Ocurrió un error inesperado.",
          revoke: {
            trigger: "Cerrar sesión en las demás sesiones",
            title: "¿Estás seguro?",
            description:
              "¿Estás seguro de que deseas cerrar sesión en las demás sesiones? Esto cerrará todas las sesiones excepto la actual.",
            cancel: "Cancelar",
            confirm: "Cerrar sesión",
            confirming: "Cerrando sesión…",
          },
          labels: {
            currentDevice: "Dispositivo actual",
            ipAddress: "Dirección IP: {address}",
            unknownIp: "IP desconocida",
            unknownSystem: "Sistema desconocido",
            unknownBrowser: "Navegador desconocido",
            lastActive: "Última actividad: {timestamp}",
          },
        },
      },
    },
    support: {
      taskBoard: {
        addTask: "Añadir tarea",
        addTaskDisabled: "Solo los gestores pueden añadir nuevas tareas.",
        adding: "Añadiendo…",
        add: "Añadir tarea",
        addPlaceholder: "Añadir a {column}",
        viewDetails: "Ver detalles",
        moveUp: "Mover arriba",
        moveDown: "Mover abajo",
        toPreviousColumn: "A la columna anterior",
        toNextColumn: "A la columna siguiente",
        dragHandleDescription: "Asa de arrastre",
        caregiver: "Cuidadores",
        unassigned: "Sin asignar",
        noDueDate: "Sin fecha límite",
        due: "Vence {date}",
        empty: {
          manage:
            "Aún no hay tareas. Añade una para mantener el trabajo visible.",
          view: "No hay tareas en esta columna.",
        },
        reorderAriaLabel: "Reordenar tarea {title}",
        normal: "Normal",
        priority: {
          low: "Baja",
          normal: "Normal",
          high: "Alta",
          urgent: "Urgente",
        },
        keyboardInstructions: {
          grab: "Enfoca el asa de arrastre y pulsa Enter o Espacio para agarrar esta tarea, luego usa las flechas para moverla. Pulsa Escape para cancelar.",
          grabbed:
            "Tarea agarrada. Usa las flechas para moverla dentro de la columna o entre columnas. Pulsa Enter para soltar o Escape para cancelar.",
        },
        form: {
          title: "Detalles de la tarea",
          currentlyIn: "Actualmente en {column}",
          titleLabel: "Título",
          priorityLabel: "Prioridad",
          dueDateLabel: "Fecha límite",
          descriptionLabel: "Descripción",
          selectPriorityPlaceholder: "Seleccionar prioridad",
          saveChanges: "Guardar cambios",
          saving: "Guardando…",
          saveDueDate: "Guardar fecha límite",
          savingDueDate: "Guardando…",
          clearDueDate: "Borrar fecha",
          descriptionPlaceholder:
            "Añade más contexto o próximos pasos para esta tarea.",
        },
        lanes: {
          tasks: "Tareas",
          todo: "Por hacer",
          inProgress: "En progreso",
          review: "Revisión",
          done: "Hecho",
          notSet: "Sin definir",
        },
        laneDescriptions: {
          todo: "Trabajo de apoyo nuevo o sin asignar.",
          inProgress:
            "Los miembros del equipo de atención están trabajando activamente en estas tareas.",
          done: "Esfuerzos y seguimientos completados recientemente.",
        },
        summary: {
          lane: "Columna",
          assignee: "Asignado a",
          dueDate: "Fecha límite",
          priority: "Prioridad",
          notSet: "Sin definir",
        },
        activity: {
          title: "Historial de actividad",
          loading: "Cargando actividad…",
          empty: "Aún no hay actividad registrada.",
        },
        assignSelf: "Asignarme",
        clearAssignee: "Quitar asignación",
        readOnly: {
          titleLabel: "Título",
          descriptionLabel: "Descripción",
          noDetails: "Aún no hay detalles adicionales.",
          notice:
            "Puedes ver esta tarea, pero solo los miembros del equipo de cuidadores con acceso de gestión pueden editarla.",
        },
        errors: {
          "patient-id-required": "Se requiere el ID del paciente.",
          "permission-denied": "No tienes permisos para gestionar tareas.",
          "title-required": "El título de la tarea es obligatorio.",
          "invalid-column": "Columna inválida.",
          "invalid-due-date": "Fecha límite inválida.",
          "invalid-assignment": "Cambio de asignación inválido.",
          "task-id-required": "Se requiere el ID de la tarea.",
          "invalid-description": "Descripción inválida.",
          "invalid-priority": "Prioridad inválida.",
          "no-changes": "No se enviaron cambios.",
          "unsupported-action": "Acción no compatible.",
        },
        relativeFallback: "pronto",
      },
    },
  },
};
