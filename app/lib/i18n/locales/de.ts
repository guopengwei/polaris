import { legalDocuments } from "../legal-documents";
import type { TranslationDictionary } from "../types";

export const de: TranslationDictionary = {
  languageName: "Deutsch",
  common: {
    home: "Startseite",
    actions: {
      signIn: "Anmelden",
      signUp: "Registrieren",
      getStarted: "Kostenlos starten",
      startFreeToday: "Heute kostenlos starten",
      seeHowItWorks: "So funktioniert es",
    },
    languageSwitcher: {
      label: "Sprache",
      placeholder: "Sprache wählen",
    },
    passwordField: {
      show: "Passwort anzeigen",
      hide: "Passwort ausblenden",
    },
    assistant: {
      breadcrumb: "Assistent",
      heroTitle: "Arbeitsbereich des KI‑Assistenten",
      heroDescription:
        "Führen Sie Gespräche fort, nutzen Sie Schnell‑Prompts und erhalten Sie KI‑Antworten in Echtzeit, die Ihre Situation berücksichtigen.",
      sidebar: {
        title: "Unterhaltungen",
        description:
          "Springen Sie in einen früheren Verlauf zurück oder starten Sie eine neue Unterhaltung.",
        newChatAria: "Neuen Chat starten",
        empty:
          "Noch keine Unterhaltungen. Starten Sie einen neuen Chat, um Ihre Reise mit der KI zu beginnen.",
      },
      header: {
        newConversation: "Neue Unterhaltung",
        updatedAgo: "Aktualisiert vor {distance}",
        readyFirstMessage: "Bereit für Ihre erste Nachricht",
        messagesCount: "{count} Nachrichten",
      },
      input: {
        placeholder:
          "Bitten Sie den Assistenten um Zusammenfassungen, nächste Schritte oder Nachfragen…",
      },
      toasts: {
        sendFailed:
          "Nachricht konnte nicht gesendet werden. Bitte versuchen Sie es erneut.",
        selectConversation:
          "Wählen Sie eine Unterhaltung aus, bevor Sie eine Nachricht senden.",
        waitStreaming:
          "Bitte warten Sie, bis die aktuelle Antwort vollständig geladen ist.",
      },
      stats: {
        online: "Online & bereit",
        idle: "Inaktiv",
        prompts: "Prompts",
        responses: "Antworten",
        thisWeek: "diese Woche",
        flagged: "Markiert",
        biomarkers: "Biomarker",
        latestDoc: "Letztes Dokument:",
        untitled: "Ohne Titel",
        nextEvent: "Nächster Termin:",
        onDate: "am",
      },
      empty: {
        title: "Beginnen Sie Ihre Unterhaltung",
        description:
          "Stellen Sie Fragen zu Ihren Dokumenten, bereiten Sie sich auf kommende Termine vor oder lassen Sie sich Zusammenfassungen erstellen, die Sie mit Ihrem Unterstützer‑Team teilen können. Ihr KI‑Assistent begleitet Sie bei jedem Schritt.",
        features: {
          documentAnalysis: "Dokumentanalyse",
          visitPreparation: "Vorbereitung auf Termine",
          healthSummaries: "Gesundheitszusammenfassungen",
          biomarkerInsights: "Biomarker‑Einblicke",
        },
      },
    },
  },
  landing: {
    hero: {
      badge: "Anleitung durch Forschung & klinische Studien",
      title: "Navigieren Sie Ihre Gesundheitsreise mit Zuversicht",
      highlight: "Ihre Reise, Ihre Entscheidungen, unsere Unterstützung",
      description:
        "Polaris ist hier, um Sie und Ihre Lieben zu unterstützen. Unsere mitfühlende KI bietet klare, personalisierte Einblicke und befähigt Sie, informierte und zuversichtliche Entscheidungen über Ihre Gesundheit zu treffen, bei jedem Schritt des Weges.",
      primaryCta: "Beginnen Sie Ihre Reise",
      secondaryCta: "Erfahren Sie, wie wir helfen",
      trustBadges: [
        "Immer kostenlos starten",
        "Keine Kreditkarte erforderlich",
        "Ihre Privatsphäre ist unsere Priorität",
      ],
    },
    patients: {
      badge: "Für Patienten & Familien",
      heading: "Gemeinsam bessere Behandlungsoptionen entdecken.",
      description:
        "Durch die Kombination fortschrittlicher KI-Analyse mit der Wärme Ihres Unterstützungsnetzwerks ist Polaris Ihr Partner vom Verständnis einer Diagnose bis zur Erkundung klinischer Studien, die neue Hoffnung bringen.",
      cta: "Starten Sie Ihre Patientenreise",
      features: {
        aiCompanion: {
          title: "Ihr persönlicher KI-Gesundheitsbegleiter",
          description:
            "Ihr KI-Begleiter ist hier, um Ihre vollständige Gesundheitsgeschichte anzuhören und zu verstehen. Er hilft, Forschung zu klären, Testergebnisse zu erklären, Sie auf Termine vorzubereiten und Sie sanft zu personalisierten Behandlungsoptionen und klinischen Studien zu führen.",
        },
        supportTeam: {
          title: "Ihr Unterstützungskreis, immer nah",
          description:
            "Sie sind auf dieser Reise nie allein. Laden Sie einfach Familie und Freunde ein, Ihnen bei der Verwaltung von Terminen, der Verfolgung Ihres Fortschritts und dem Treffen wichtiger Entscheidungen zu helfen, gemeinsam.",
        },
        documentHub: {
          title: "Ihr sicherer Dokumenten-Hub",
          description:
            "Ein sicherer und einfacher Ort zum Hochladen, Organisieren und Teilen Ihrer medizinischen Dokumente. Von Laborergebnissen bis zu Bildgebungsberichten ist alles organisiert und jederzeit zugänglich, wenn Sie es brauchen.",
        },
      },
    },
    caregivers: {
      badge: "Für Ihr Support-Team",
      heading: "Unterstützen Sie Ihre Lieben mit Klarheit und Zuversicht.",
      description:
        "Ob Sie ein Familienmitglied, Freund oder professioneller Betreuer sind, Polaris bietet die Werkzeuge und Einblicke, die Sie benötigen, um die bestmögliche Unterstützung zu bieten.",
      cta: "Einem Support-Team beitreten",
      features: {
        monitor: {
          title: "Ein klarer Blick auf ihre Reise",
          description:
            "Ein einziges, gemeinsames Dashboard zeigt Ihnen den Status jedes Patienten, der Sie eingeladen hat, sodass Sie auf einen Blick informiert bleiben, ohne anrufen oder eine SMS schreiben zu müssen.",
        },
        coordinate: {
          title: "Nahtlose Pflegekoordination",
          description:
            "Kommunizieren Sie direkt und sicher mit Patienten. Erhalten Sie Echtzeit-Updates zu Symptomen, Medikamenten und Terminen, alles an einem Ort.",
        },
        assistant: {
          title: "Ein KI-Assistent für Ihr Team",
          description:
            "Erhalten Sie datengesteuerte Einblicke und Trendanalysen, um sich auf Arztbesuche vorzubereiten. Fühlen Sie sich sicher, weil Sie wissen, welche Fragen Sie stellen und wie Sie sie am besten unterstützen können.",
        },
      },
    },
    howItWorks: {
      heading: "Der Einstieg ist einfach",
      description:
        "Keine komplizierte Einrichtung oder Schulung erforderlich. Nur ein paar einfache Schritte, um mit der Koordination der Pflege zu beginnen.",
      steps: {
        create: {
          step: "1",
          title: "Erstellen Sie Ihr Konto",
          description:
            "Die Anmeldung als Patient oder Support-Team-Mitglied ist schnell und einfach – es dauert weniger als zwei Minuten.",
        },
        connect: {
          step: "2",
          title: "Verbinden Sie Ihren Pflegekreis",
          description:
            "Patienten können Familie, Freunde oder Betreuer einladen, ihrem Kreis beizutreten. Support-Team-Mitglieder nehmen die Einladung einfach an, um sich zu verbinden.",
        },
        manage: {
          step: "3",
          title: "Managen Sie Ihre Gesundheitsreise gemeinsam",
          description:
            "Beginnen Sie mit dem Hochladen von Dokumenten, dem Verfolgen von Symptomen, dem sicheren Versenden von Nachrichten und dem Erhalt hilfreicher, KI-gestützter Einblicke.",
        },
      },
    },
    testimonials: {
      heading: "Wahre Geschichten von Hoffnung und Ermächtigung",
      description:
        "Hören Sie von Patienten und Familien, die mit Polaris neue Wege nach vorne gefunden haben.",
      list: {
        sarah: {
          quote:
            "Polaris hat eine klinische Studie für mich gefunden, die ich alleine nie entdeckt hätte. Die KI hat mir geholfen zu verstehen, wie sie meiner spezifischen Situation helfen könnte, und meine Familie war da, um meine Entscheidung zu unterstützen. Es hat uns so viel Hoffnung gebracht.",
          author: "Sarah M.",
          role: "Patientin",
        },
        david: {
          quote:
            "Die KI-Analyse deckte einen neuen Behandlungsansatz auf, den der Arzt meiner Mutter nicht in Betracht gezogen hatte. Wir brachten die Informationen zu ihrem nächsten Termin mit, und es führte zu einer positiven Veränderung in ihrem Behandlungsplan.",
          author: "David L.",
          role: "Sohn & Unterstützer",
        },
        jennifer: {
          quote:
            "Jede Woche liefert Polaris die neuesten Forschungsergebnisse, die für den Zustand meines Vaters relevant sind. Wir fühlen uns so viel selbstbewusster, weil wir wissen, dass wir keine potenziell lebensverändernden Optionen verpassen. Das Dashboard hält unsere ganze Familie auf dem gleichen Stand.",
          author: "Jennifer K.",
          role: "Tochter & Pflegekoordinatorin",
        },
      },
    },
    cta: {
      heading:
        "Beginnen Sie noch heute Ihre Reise zu besseren Behandlungsoptionen.",
      description:
        "Treten Sie einer Gemeinschaft von Patienten bei, die durch KI-gestützte Forschung und die Vermittlung klinischer Studien neue Hoffnung finden, umgeben von der Liebe und Unterstützung von Familie und Freunden.",
      primaryCta: "Starten Sie Ihre Reise kostenlos",
      secondaryCta: "Melden Sie sich bei Ihrem Konto an",
      footnote:
        "Kostenlos starten • Keine Kreditkarte erforderlich • Sie haben die Kontrolle",
    },
    footer: {
      description:
        "Wir helfen Ihnen und Ihren Lieben, den Weg zu besserer Gesundheit mit mitfühlender KI und Gemeinschaftsunterstützung zu finden.",
      product: {
        title: "Produkt",
        links: {
          patients: "Für Patienten & Familien",
          support: "Für Support-Teams",
          features: "Funktionen",
          pricing: "Preise",
        },
      },
      company: {
        title: "Unternehmen",
        links: {
          about: "Über uns",
          privacy: "Datenschutz",
          terms: "Nutzungsbedingungen",
          security: "Sicherheit",
        },
      },
      support: {
        title: "Unterstützung",
        links: {
          docs: "Dokumentation",
          help: "Hilfezentrum",
          contact: "Kontaktieren Sie uns",
        },
      },
      legal:
        "© {year} {app}. Alle Rechte vorbehalten. Dieser Dienst dient nur zu Informationszwecken und ist kein Ersatz für professionelle medizinische Beratung, Diagnose oder Behandlung. Holen Sie bei Fragen zu einer Erkrankung immer den Rat Ihres Arztes oder eines anderen qualifizierten Gesundheitsdienstleisters ein.",
    },
  },
  legal: {
    documents: legalDocuments.de,
  },
  auth: {
    common: {
      emailLabel: "E-Mail",
      passwordLabel: "Passwort",
      nameLabel: "Vollständiger Name",
      newPasswordLabel: "Neues Passwort",
      confirmPasswordLabel: "Neues Passwort bestätigen",
      emailPlaceholder: "deine.email@example.com",
      passwordPlaceholder: "Geben Sie Ihr Passwort ein",
      namePlaceholder: "Geben Sie Ihren vollständigen Namen ein",
      forgotPasswordLink: "Passwort vergessen?",
      backToSignIn: "Zurück zum Anmelden",
      orContinue: "Oder weiter mit",
      socialLoginWith: "Weiter mit {provider}",
      sessionExpired:
        "Zu Ihrer Sicherheit ist Ihre Sitzung abgelaufen. Bitte melden Sie sich erneut an, um fortzufahren.",
    },
    signIn: {
      title: "Willkommen zurück",
      description:
        "Melden Sie sich bei Ihrem Konto an, um Ihre Reise fortzusetzen.",
      button: "Anmelden",
      buttonLoading: "Anmelden...",
      noAccount: "Sie haben noch kein Konto?",
      noAccountCta: "Jetzt eines erstellen",
    },
    signUp: {
      title: "Erstellen Sie Ihr Konto",
      description:
        "Treten Sie unserer Community bei, um personalisierte Gesundheitsinformationen und Unterstützung zu erhalten. Der Einstieg ist kostenlos.",
      roleLegend: "Wie treten Sie uns heute bei?",
      roleHelper:
        "Dies hilft uns, Ihre Erfahrung zu personalisieren. „Support-Team“ umfasst Familie, Freunde und alle, die bei der Pflege helfen.",
      roles: {
        patient: {
          label: "Ich bin Patient oder Familienmitglied",
          description:
            "Ich navigiere eine Gesundheitsreise für mich selbst oder einen geliebten Menschen.",
        },
        caregiver_support: {
          label: "Ich bin Mitglied eines Support-Teams",
          description:
            "Ich helfe jemandem, indem ich Pflege und Unterstützung biete.",
        },
      },
      button: "Konto erstellen",
      buttonLoading: "Konto wird erstellt...",
      terms: {
        template:
          "Indem Sie fortfahren, stimmen Sie unseren {terms} und {privacy} zu.",
        agreement:
          "Ich habe die {terms} und die {privacy} gelesen und stimme ihnen zu und bestätige die {medicalDisclaimer}.",
        termsLabel: "Nutzungsbedingungen",
        privacyLabel: "Datenschutzrichtlinie",
        medicalDisclaimerLabel: "Medizinischer Haftungsausschluss",
      },
      hasAccount: "Sie haben bereits ein Konto?",
      hasAccountCta: "Hier anmelden",
    },
    forgotPassword: {
      title: "Passwort vergessen?",
      description:
        "Kein Problem. Geben Sie unten Ihre E-Mail-Adresse ein und wir senden Ihnen einen Link zum Zurücksetzen.",
      placeholder: "Geben Sie Ihre E-Mail-Adresse ein",
      button: "Link zum Zurücksetzen senden",
      buttonLoading: "Wird gesendet...",
    },
    resetPassword: {
      title: "Neues Passwort festlegen",
      description:
        "Erstellen Sie ein neues, sicheres Passwort für Ihr Konto. Es muss mindestens 8 Zeichen lang sein.",
      button: "Passwort zurücksetzen",
      buttonLoading: "Wird zurückgesetzt...",
    },
    completeProfile: {
      titleTemplate:
        "Willkommen, {name}! Lassen Sie uns Ihr Profil einrichten.",
      description:
        "Einige weitere Details helfen uns, Ihre Erfahrung anzupassen und Sie mit den richtigen Ressourcen zu verbinden.",
      roleLegend: "Was ist Ihre Hauptrolle?",
      roleHelper:
        "Dies hilft uns zu verstehen, wie Sie Polaris verwenden werden. Sie können dies jederzeit später ändern.",
      button: "Profil vervollständigen",
      buttonLoading: "Wird gespeichert...",
    },
  },
  notFound: {
    message: "Hoppla! Wir können diese Seite nicht finden.",
    detail:
      "Es sieht so aus, als ob die von Ihnen gesuchte Seite nicht existiert oder verschoben wurde. Lassen Sie uns Ihnen wieder auf den richtigen Weg helfen.",
  },
  todos: {
    title: "Aufgaben",
    addTask: "Aufgabe hinzufügen",
    createTaskTitle: "Neue Aufgabe erstellen",
    createTaskDescription:
      "Fügen Sie eine neue Aufgabe mit Details, Priorität und Fälligkeitsdatum hinzu.",
    noTasksFound: "Keine Aufgaben gefunden",
    noTasksFoundDetail:
      "Versuchen Sie, Ihre Filter anzupassen oder eine neue Aufgabe zu erstellen.",
    filters: {
      allTasks: "Alle Aufgaben",
      overdue: "Überfällig",
      dueToday: "Heute fällig",
      thisWeek: "Diese Woche",
      completed: "Abgeschlossen",
      allPriorities: "Alle Prioritäten",
      urgent: "Dringend",
      high: "Hoch",
      normal: "Normal",
      low: "Niedrig",
      allCategories: "Alle Kategorien",
      medication: "Medikamente",
      appointment: "Termin",
      exercise: "Übung",
      diet: "Diät",
      labWork: "Laborarbeit",
      other: "Andere",
    },
    form: {
      taskTitle: "Aufgabentitel",
      taskTitlePlaceholder: "Aufgabenbeschreibung eingeben",
      priority: "Priorität",
      selectPriority: "Priorität auswählen",
      category: "Kategorie",
      selectCategory: "Kategorie auswählen",
      dueDate: "Fälligkeitsdatum (optional)",
      notes: "Notizen (optional)",
      notesPlaceholder: "Zusätzliche Details oder Anweisungen hinzufügen",
      addTask: "Aufgabe hinzufügen",
      addingTask: "Wird hinzugefügt...",
    },
    item: {
      overdueBy: "Überfällig seit",
      due: "Fällig",
    },
  },
  userNav: {
    homePage: "Startseite",
    accountSettings: "Kontoeinstellungen",
    adminPanel: "Admin-Panel",
    logout: "Abmelden",
    avatarAlt: "Benutzeravatar",
  },
  admin: {
    nav: {
      dashboard: "Dashboard",
      users: "Nutzer",
      patients: "Patienten",
      systemSettings: "Systemeinstellungen",
      roles: "Rollen",
      permissions: "Berechtigungen",
      settings: "Einstellungen",
      cache: "Cache-Verwaltung",
    },
    userMenu: {
      accountSettings: "Kontoeinstellungen",
      logout: "Abmelden",
      avatarAlt: "Benutzeravatar",
    },
    dashboard: {
      metaTitle: "Dashboard",
      breadcrumb: "Dashboard",
      greetingTemplate: "👋 Hallo, {name}",
      description:
        "Überwache Marketplace-Operationen, Kampagnen, Exporte und Auszahlungen.",
      metrics: {
        totalCampaigns: {
          title: "Gesamt Kampagnen",
          helper: "Verfolgte Marketplace-Programme",
        },
        activeConsents: {
          title: "Aktive Einwilligungen",
          helper: "Patientenzustimmungen über Kampagnen",
        },
        pendingExports: {
          title: "Ausstehende Exporte",
          helper: "Aufträge in Warteschlange oder Verarbeitung",
        },
        pendingPayouts: {
          title: "Ausstehende Auszahlungen",
          helper: "Buchungen, die verarbeitet werden müssen",
        },
      },
      campaignManagement: {
        title: "Kampagnenverwaltung",
        description:
          "Status prüfen, Einwilligungen bewerten und Auszahlungen pro Kampagne auslösen.",
        headers: {
          campaign: "Kampagne",
          reward: "Belohnung",
          consents: "Einwilligungen",
          pending: "Offen",
          lastExport: "Letzter Export",
          status: "Status",
          actions: "Aktionen",
        },
        rewardTypeFallback: "Geschenkkarte",
        consentsActive: "aktiv",
        consentsRevoked: "widerrufen",
        pendingExportsLabel: "Exporte",
        pendingRewardsLabel: "Belohnungen",
        lastExportEmpty: "Keine Exporte",
        statusSelectLabel: "Kampagnenstatus auswählen",
        queuePayouts: {
          idle: "Auszahlungen einreihen",
          pending: "Wird eingereiht…",
        },
      },
      recentConsents: {
        title: "Aktuelle Einwilligungen",
        description: "Patientenfreigaben prüfen und manuelle Exporte auslösen.",
        headers: {
          patient: "Patient",
          campaign: "Kampagne",
          status: "Status",
          updated: "Aktualisiert",
          export: "Export",
        },
        statusActive: "Aktiv",
        statusRevoked: "Widerrufen",
        patientUnknown: "Unbekannt",
        emailUnknown: "Keine E-Mail",
        exportButtons: {
          idle: "Export anfordern",
          pending: "Anforderung…",
        },
      },
      audit: {
        title: "Audit-Aktivität",
        description: "Neueste Marketplace-Ereignisse",
        realtime: "Echtzeit",
        empty: "Noch keine Auditeinträge.",
        actorSystem: "System",
        viewFullLog: "Vollständiges Protokoll anzeigen",
      },
      exportJobs: {
        title: "Exportaufträge",
        description: "Kampagnenexporte in Warteschlange oder Verarbeitung",
        empty: "Keine Exportaufträge gefunden.",
        requestedByTemplate: "Angefordert von {name}",
        created: "Erstellt",
        completed: "Abgeschlossen",
        notAvailable: "—",
      },
      paymentBatches: {
        title: "Zahlungsbatches",
        description: "Letzte Auszahlungseinreichungen",
        empty: "Es wurden noch keine Batches erstellt.",
        batchLabelTemplate: "Batch {id}",
        itemCountTemplate: "{count} Positionen",
        submitted: "Eingereicht",
        notes: "Notizen",
        noNotes: "—",
      },
      toasts: {
        statusUpdated: "Kampagnenstatus aktualisiert",
        statusUpdateFailed: "Status konnte nicht aktualisiert werden",
        payoutQueued: "Auszahlung eingereiht",
        payoutQueueFailed: "Auszahlung konnte nicht eingereiht werden",
        exportRequested: "Exportanforderung gesendet",
        exportRequestFailed: "Export konnte nicht angefordert werden",
      },
    },
  },
  supportWorkspace: {
    assistant: {
      bannerTitle: "KI-Assistenten-Chats (Nur Lesen)",
      bannerDescription:
        "Du siehst den Gesprächsverlauf des Patienten. Unterstützer können keine Nachrichten im Namen des Patienten senden.",
      cardTitle: "KI-Assistent",
      cardDescription:
        "Sieh dir die Gespräche des Patienten mit dem Assistenten an.",
      empty:
        "Der Patient hat noch keine Gespräche mit dem Assistenten begonnen.",
      sidebarTitle: "Konversationen",
      threadFallbackTitle: "Gespräch ohne Titel",
      startedTemplate: "Gestartet {distance}",
      selectThread: "Wähle eine Konversation, um Nachrichten zu sehen",
      noMessages: "Keine Nachrichten in diesem Gespräch.",
      readOnlyNote:
        "Nur Lesezugriff. Unterstützer können in diesem Thread nicht schreiben.",
    },
    messages: {
      noThreadTitle: "Nachrichten-Thread",
      noThreadDescription:
        "Es existiert noch kein Thread mit diesem Patienten. Er wird erstellt, wenn du die erste Nachricht sendest.",
      conversationTitleTemplate: "Konversation mit {name}",
      unreadBadgeTemplate: "{count} ungelesen",
      emptyState: "Keine Nachrichten. Starte die Unterhaltung unten.",
      senderLabels: {
        patient: "Patient",
        you: "Du",
      },
      statusLabels: {
        read: "Gelesen",
        sent: "Gesendet",
      },
      selectThreadPrompt: "Wähle eine Konversation, um Nachrichten zu sehen",
      quickRepliesLabel: "Schnellantworten:",
      quickRepliesPlaceholder: "Vorlage wählen",
      textareaPlaceholder: "Schreibe deine Nachricht...",
      send: "Senden",
      sending: "Senden...",
      cannedResponses: {
        followUp: {
          label: "Nachverfolgung nötig",
          content:
            "Hallo, ich habe gesehen, dass hier Nachverfolgung nötig ist. Kannst du mehr Details geben?",
        },
        documentsReviewed: {
          label: "Dokumente geprüft",
          content:
            "Ich habe deine Dokumente geprüft und alles sieht gut aus. Sag Bescheid, falls du Fragen hast.",
        },
        appointmentReminder: {
          label: "Terminerinnerung",
          content:
            "Erinnerung an deinen kommenden Termin. Bitte bestätige, ob du teilnehmen kannst.",
        },
        thankYou: {
          label: "Danke",
          content:
            "Danke für die Informationen. Ich prüfe sie und melde mich bald.",
        },
      },
      formatRelativeFallbacks: {
        unknown: "unbekannt",
        recently: "kürzlich",
      },
      threadStartedTemplate: "Gestartet {distance}",
      noConversationSelected:
        "Wähle eine Konversation, um Nachrichten zu sehen",
    },
  },
  dashboard: {
    title: "Dashboard",
    uploadDocument: "Dokument hochladen",
    reviewTimeline: "Zeitleiste überprüfen",
    inviteSupportTeam: "Support-Teammitglied einladen",
    getSecondOpinion: "Zweitmeinung",
    greeting: "Hallo, {preferredName}!",
    sidebar: {
      patientHub: "Patientenbereich",
      carePlanVersionTemplate: "Versorgungsplan v{version}",
      items: {
        overview: "Übersicht",
        supportTeam: "Support‑Team",
        documents: "Dokumenten‑Hub",
        selfReports: "Selbstberichte",
        todos: "Aufgabenliste",
        timeline: "Zeitachse",
        biomarkers: "Biomarker",
        guidelines: "Leitlinien",
        deepSearch: "Tiefensuche",
        trials: "Studien",
        assistant: "Assistent",
        marketplace: "F&E‑Beitrag",
      },
    },
    sidebarCaregiver: {
      supportHub: "Team‑Hub",
      patientsCountTemplate: "Patienten ({count})",
      items: {
        overview: "Übersicht",
        myPatients: "Meine Patienten",
        todos: "Aufgabenliste",
        messages: "Nachrichten",
      },
      roleCard: {
        title: "Rolle im Support‑Team",
        description:
          "Sie haben Zugriff auf Patientendaten und können sicher per Nachrichten kommunizieren.",
      },
    },
    overview: {
      title: "Ihr Dashboard",
      breadcrumb: "Übersicht",
      welcomeBack: "Willkommen zurück",
      healthSummary: "Hier ist Ihre aktuelle Gesundheitsübersicht.",
      pendingReviews: "Bevorstehende Aufgaben",
      document: "Dokument",
      documents: "Dokumente",
      upcomingEvents: "Anstehende Termine",
      none: "Keine",
      assistantStatus: "Status der Leitlinienanalyse",
      ready: "Bereit",
      wakingUp: "Wird geweckt",
      totalDocuments: "Dokumente insgesamt",
      timelineEventsTracked: "Verfolgte Zeitachsenereignisse",
      biomarkersTracked: "Verfolgte Biomarker",
      selfReportsThisWeek: "Selbstberichte diese Woche",
      latestDocuments: "Neueste Dokumente",
      latestDocumentsDescription:
        "Ihre zuletzt hinzugefügten Dokumente und deren Status.",
      buildYourHealthRecord: "Erstellen Sie Ihre Gesundheitsakte",
      buildYourHealthRecordDescription:
        "Beginnen Sie mit dem Hochladen Ihrer ersten medizinischen Akte. Polaris wird sie automatisch organisieren und Zusammenfassungen sowie Zeitachseneinträge für Sie erstellen.",
      uploadDocumentAction: "Dokument hochladen",
      autoExtractTip:
        "Polaris extrahiert Diagnosen, Medikamente und Biomarker automatisch, sodass sie innerhalb von Sekunden im gesamten Hub erscheinen.",
      untitledDocument: "Unbenanntes Dokument",
      uploaded: "Hochgeladen",
      recentTimelineEvents: "Letzte Zeitachsenereignisse",
      recentTimelineEventsDescription:
        "Wichtige Meilensteine und Aktivitäten aus Ihrer Gesundheitsreise.",
      timelineStartsHere: "Ihre Gesundheitszeitleiste beginnt hier",
      timelineStartsHereDescription:
        "Wenn Sie Dokumente hinzufügen, werden wichtige Meilensteine automatisch angezeigt. Sie können auch Ihre eigenen Ereignisse wie Termine oder Behandlungen hinzufügen.",
      openTimeline: "Zeitleiste öffnen",
      visitBrief: "Benötigen Sie eine Besuchszusammenfassung?",
      visitBriefDescription:
        "Starten Sie einen Zeitachseneintrag, um eine druckbare Zusammenfassung für Ihren nächsten Termin zu erstellen.",
      createTimelineEntry: "Zeitachseneintrag erstellen",
      biomarkerHighlights: "Biomarker-Highlights",
      biomarkerHighlightsDescription:
        "Ihre neuesten Laborergebnisse und KI-gestützten Erkenntnisse.",
      trackedBiomarker: "verfolgter Biomarker",
      trackedBiomarkers: "verfolgte Biomarker",
      flaggedValue: "markierter Wert",
      flaggedValues: "markierte Werte",
      trackFirstBiomarker: "Verfolgen Sie Ihren ersten Biomarker",
      trackFirstBiomarkerDescription:
        "Protokollieren Sie ein aktuelles Laborergebnis, um Trends zu verfolgen und KI-gestützte Warnungen bei wichtigen Änderungen zu erhalten.",
      logBiomarker: "Biomarker protokollieren",
      baselineLabsTip:
        "Bringen Sie Basislaborwerte der letzten 90 Tage mit – Polaris hebt Werte außerhalb des Normbereichs sofort hervor.",
      observed: "Beobachtet",
      range: "Bereich",
      selfReportedNotes: "Selbst gemeldete Notizen",
      selfReportedNotesDescription: "Ihre letzten Symptomeinträge und Notizen.",
      entryLogged: "Eintrag protokolliert",
      entriesLogged: "Einträge protokolliert",
      categoryTracked: "Kategorie verfolgt",
      categoriesTracked: "Kategorien verfolgt",
      highSeverityNote: "Hinweis mit hoher Priorität",
      highSeverityNotes: "Hinweise mit hoher Priorität",
      captureHowYouFeel: "Erfassen Sie, wie Sie sich fühlen",
      captureHowYouFeelDescription:
        "Kurze tägliche Notizen helfen Ihrem Pflegeteam zu sehen, was funktioniert. Beginnen Sie mit Symptomen, Stimmung oder Medikamentenwirkungen.",
      addSelfReport: "Selbstbericht hinzufügen",
      sharingPatternTip:
        "Teilen Sie ein Muster mit Ihrem Support-Team? Markieren Sie Ihre Notiz, damit sie das Update in ihrem Briefing erhalten.",
      symptom: "Symptom:",
      unableToLoadDashboard: "Dashboard konnte nicht geladen werden",
      unableToLoadDashboardDescription:
        "Bitte aktualisieren Sie die Seite oder versuchen Sie es in einigen Augenblicken erneut.",
      workflowIllustrations: {
        title: "Deine Polaris-Reise",
        description:
          "Verwandle rohe medizinische Unterlagen in drei Schritten in eine strukturierte Zeitlinie, ein Biomarker-Dashboard und klare klinische Empfehlungen.",
        cta: "Loslegen",
        steps: {
          uploadRecords: {
            title: "Lade deine Unterlagen hoch",
            description:
              "Ziehe Bildgebung, Notizen und Laborberichte hierher. Polaris strukturiert jede Seite und extrahiert automatisch Biomarker, Medikamente und Besuchskontext.",
            badge: "Dokumente",
          },
          seeTimeline: {
            title: "Sieh dir deine Zeitlinie an",
            description:
              "Jedes Dokument speist die Polaris-Zeitlinie, hebt Meilensteine sowie Biomarker hervor und lässt dich Trends ohne Tabellen verfolgen.",
            badge: "Zeitlinie",
          },
          reviewGuidelines: {
            title: "Leitlinien prüfen",
            description:
              "Umfassende Leitlinien im NCCN/ESMO-Stil destillieren, was für dich gilt, markieren fehlende Abklärungen und bereiten dich auf informierte Gespräche vor.",
            badge: "Leitlinien",
          },
        },
        advanced: {
          title: "Erweiterte Tools",
          badge: "Pro-Funktionen",
          description:
            "Copiloten für tiefere Recherche und die Planung deiner Versorgung.",
          tools: {
            secondOpinion: {
              title: "Kurzbrief für Zweitmeinung",
              description:
                "Packe deine Polaris-Akte in eine klinikfertige Zusammenfassung, die wichtige Biomarker, Fragen und empfohlene Follow-ups hervorhebt.",
              tag: "Versorgungsreview",
              highlights: ["Besuchsbriefe", "Fragen für Spezialisten"],
            },
            deepSearch: {
              title: "Deep-Search-Arbeitsbereich",
              description:
                "Stelle komplexe Fragen zu deinen Dokumenten, aktueller Forschung und Referenzdaten—Polaris belegt jede Antwort mit Zitaten.",
              tag: "Recherche",
              highlights: [
                "Antworten über Dokumente hinweg",
                "Gespeicherte Insights",
              ],
            },
            trialMatching: {
              title: "Studienabgleich",
              description:
                "Scanne sofort Studien der Präzisionsmedizin, die zu deinen Biomarkern, Diagnosen, Regionen und Therapielinien passen.",
              tag: "Neue Optionen",
              highlights: ["Eignungsfilter", "Follow-up mit einem Klick"],
            },
          },
        },
      },
    },
    caregiver: {
      title: "Dashboard des Support-Teams",
      breadcrumb: "Übersicht",
      welcomeBack: "Willkommen zurück, {name}!",
      supportingPatient: "Sie unterstützen {count} Patienten.",
      supportingPatients: "Sie unterstützen {count} Patienten.",
      description:
        "Dies ist Ihr Bereich, um Einladungen zu verwalten, Aktualisierungen zu überprüfen und sicher zu kommunizieren.",
      activePatients: "Aktive Patienten",
      secureAccess: "Sie haben sicheren Zugriff",
      pendingInvitations: "Ausstehende Einladungen",
      waitingResponse: "Warten auf Ihre Antwort",
      unreadThreads: "Ungelesene Threads",
      newMessages: "Neue Nachrichten zum Überprüfen",
      activePatientsCount: "Aktive Patienten ({count})",
      secureAccessDescription:
        "Sie haben sicheren Zugriff auf die folgenden Patienten.",
      readyToSupport: "Bereit zur Unterstützung",
      readyToSupportDescription:
        "Sobald ein Patient Ihre Einladung zur Teilnahme an seinem Pflegeteam annimmt, wird er hier angezeigt.",
      pendingInvitationsCount: "Ausstehende Einladungen ({count})",
      acceptInvitations:
        "Nehmen Sie diese Einladungen an, um an ihrer Gesundheitsreise mitzuwirken.",
      allCaughtUp: "Alles erledigt",
      noPendingInvitations:
        "Sie haben im Moment keine ausstehenden Einladungen.",
      relationship: "Beziehung:",
      unreadMessages: "Ungelesene Nachrichten",
      upToDate: "Auf dem neuesten Stand",
      joined: "Beigetreten",
      invited: "Eingeladen",
      viewMessages: "Nachrichten anzeigen",
      manageAccess: "Zugriff verwalten",
      invitationPending: "Einladung ausstehend",
      reviewInvitation: "Einladung überprüfen",
      justNow: "soeben",
    },
    documents: {
      title: "Dokumenten-Hub",
      breadcrumb: "Dokumente",
      pageTitle: "Ihr Dokumenten-Hub",
      pageDescription:
        "Dies ist Ihr zentraler Ort für alle Gesundheitsakten. Verfolgen Sie deren Status und sehen Sie KI-gestützte Einblicke, sobald sie generiert werden.",
      upload: {
        dragDrop: "Dokumente hierher ziehen und ablegen oder ",
        browse: "Dateien durchsuchen",
        acceptsTemplate:
          "Unterstützt PDF, JPEG, PNG · jeweils bis zu {size} MB",
        features: {
          triage: {
            title: "Intelligente Triage",
            description:
              "Dokumente werden unmittelbar nach dem Upload für die KI-Extraktion in die Warteschlange gestellt.",
          },
          storage: {
            title: "Sichere Speicherung",
            description:
              "Dateien werden im Ruhezustand verschlüsselt und verlassen Ihre Cloudflare-Region nie.",
          },
        },
        messages: {
          invalidTypeTemplate: "{file} ist kein unterstützter Dateityp.",
          tooLargeTemplate: "{file} überschreitet das Limit von {size} MB.",
          successTemplate: "{file} wurde erfolgreich hochgeladen.",
          unexpectedResponse: "Unerwartete Serverantwort.",
          uploadFailed: "Upload fehlgeschlagen. Bitte versuchen Sie es erneut.",
          unreachable: "Server konnte nicht erreicht werden.",
        },
      },
      detail: {
        metaTitle: "Dokument",
        metaTitleDocument: "Dokumente",
        breadcrumb: "Dokumente",
        breadcrumbDocument: "Dokumentendetail",
        backToDocuments: "Zurück zu den Dokumenten",
        document: "Dokument",
        documentDetail: "Dokumentendetail",
        uploaded: "Hochgeladen",
        source: "Quelle",
        assistantQuickTake: "Kurzinfo des Assistenten",
        notSummarized:
          "Dieses Dokument wurde noch nicht zusammengefasst. Versuchen Sie die Erfassung erneut, um eine narrative Ansicht zu generieren.",
        tokensProcessed: "{count} Token verarbeitet",
        highlightedFindings: "Hervorgehobene Befunde",
        fullText: "Volltext",
        clinicalNotes: "Klinische Notizen",
        original: "Original",
        inlineViewer: "Inline-Viewer",
        structuredTextNotAvailable:
          "Strukturierter Text ist für dieses Dokument noch nicht verfügbar. Versuchen Sie die Erfassung erneut, sobald die OCR abgeschlossen ist.",
        reviewTab: "Überprüfung",
        reviewInstructions:
          'Bearbeiten Sie unten die Markdown-Zusammenfassung. Änderungen ersetzen die im Tab "Volltext" angezeigte Gemini-Ausgabe.',
        reviewPlaceholder:
          "Fügen Sie das bereinigte Markdown hinzu, das Patient:innen und der Assistent sehen sollen.",
        markAsReviewed: "Als geprüft markieren",
        reviewOptionalLabel: "Optionaler Schritt",
        notReviewedYet: "Noch nicht geprüft.",
        reviewStatusNotReviewed: "Nicht geprüft",
        reviewedByCareTeam: "Vom Pflegeteam geprüft",
        reprocessWithGemini: "Mit Gemini erneut verarbeiten",
        reprocessing: "Wird erneut verarbeitet…",
        extractionDetails: "Extraktionsdetails",
        extractionModelLabel: "Modell",
        extractionLatencyLabel: "Latenz",
        extractionFileSizeLabel: "Dateigröße",
        extractionStrategyLabel: "Strategie",
        extractionReviewedLabel: "Geprüft",
        manualReviewLabel: "Manuelle Prüfung",
        geminiPdfLabel: "Gemini PDF",
        geminiImageLabel: "Gemini Bild",
        downloadOriginal: "Original herunterladen",
        addNotePlaceholder: "Fügen Sie eine Notiz oder Beobachtung hinzu...",
        contextOptional: "Kontext (optional)",
        useSelectedText: "Ausgewählten Text verwenden",
        pasteExcerptPlaceholder:
          "Fügen Sie einen relevanten Auszug ein oder lassen Sie Polaris eine Markierung erfassen.",
        maxCharacters:
          "Max. 500 Zeichen. Die Auswahl wird mit Ihrer Notiz gespeichert.",
        saving: "Speichern...",
        saveNote: "Notiz speichern",
        notesAndHighlights: "Notizen & Markierungen",
        noAnnotations:
          "Noch keine Anmerkungen. Erfassen Sie Erkenntnisse oder Fragen, um sie mit Ihrem Pflegeteam zu besprechen.",
        added: "Hinzugefügt",
        documentMetadata: "Dokumentenmetadaten",
        operationalDetails: "Betriebsdetails und Nachverfolgung.",
        priority: "Priorität",
        version: "v{version}",
        uploadedLabel: "Hochgeladen",
        checksum: "Prüfsumme",
        lastUpdate: "Letzte Aktualisierung",
        archived: "Archiviert",
        downloadOriginalButton: "Original herunterladen",
        openInNewTab: "In neuem Tab öffnen",
        documentDetails: "Dokumentendetails",
        titleLabel: "Titel",
        titlePlaceholder: "z.B. MRT-Bericht",
        documentTypeLabel: "Dokumententyp",
        documentTypePlaceholder: "Laborergebnis, Bildgebung, Überweisung...",
        saveChanges: "Änderungen speichern",
        retryIngestion: "Erfassung wiederholen",
        jobStatus: {
          completed: "Abgeschlossen",
          failed: "Fehlgeschlagen",
          canceled: "Abgebrochen",
          needsManualReview: "Manuelle Überprüfung erforderlich",
          queued: "In Warteschlange",
          processing: "Wird verarbeitet...",
          contentIngestion: "Inhaltserfassung...",
          geminiExtraction: "Gemini-Extraktion...",
          structuredExtraction: "Strukturierte Extraktion...",
          entityPersistence: "Entitätsspeicherung...",
        },
        requeuing: "Wird erneut in die Warteschlange gestellt...",
        retryIngestionDescription:
          "Sendet dieses Dokument erneut an die Erfassungswarteschlange. Verwenden Sie dies, wenn es bei der Verarbeitung hängen bleibt oder kürzlich fehlgeschlagen ist.",
        returnToStandardPriority: "Zurück zur Standardpriorität",
        escalateToHighPriority: "Auf hohe Priorität hochstufen",
        standardPriorityDescription:
          "Standardpriorität leitet das Dokument durch die übliche Stapelverarbeitungswarteschlange.",
        highPriorityDescription:
          "Hohe Priorität verschiebt das Dokument in die beschleunigte Warteschlange.",
        updating: "Aktualisieren...",
        dangerZone: "Gefahrenzone",
        dangerZoneDescription:
          "Durch das Löschen werden dieses Dokument und die zugehörigen Erkenntnisse entfernt.",
        deleteDocument: "Dokument löschen",
        deleteDocumentTitle: "Dieses Dokument löschen?",
        deleteDocumentDescription:
          "Diese Aktion kann nicht rückgängig gemacht werden. Die Originaldatei, Anmerkungen und KI-Erkenntnisse werden entfernt.",
        cancel: "Abbrechen",
        delete: "Löschen",
        deleting: "Wird gelöscht...",
        aiInsight: "KI-Einblick",
        summariesGenerated:
          "Zusammenfassungen, die aus den angereicherten Dokumenteninhalten generiert wurden.",
        notProcessed:
          "Dieses Dokument wurde noch nicht vom Assistenten verarbeitet.",
        tokensProcessedLabel: "Verarbeitete Token: {count}",
        processingHistory: "Verarbeitungsverlauf",
        queueAttempts:
          "Warteschlangenversuche, Wiederholungen und Fehlerinformationen.",
        noJobs: "Für dieses Dokument wurden noch keine Aufträge erfasst.",
        queued: "In Warteschlange",
        status: "Status",
        attempts: "Versuche",
        completed: "Abgeschlossen",
        error: "Fehler",
        extractedEntities: "Extrahierte Entitäten",
        structuredValues:
          "Strukturierte Werte, die während der Analyse erfasst wurden.",
        noEntities: "Es wurden keine strukturierten Entitäten extrahiert.",
        type: "Typ",
        value: "Wert",
        confidence: "Konfidenz",
        revisionHistory: "Revisionsverlauf",
        loggedActions:
          "Protokollierte Aktionen und Versionsereignisse für dieses Dokument.",
        exportAudit: "Audit exportieren (CSV)",
        noRevisions: "Noch keine Revisionsereignisse erfasst.",
      },
      list: {
        error: {
          title: "Beim Laden Ihrer Dokumente ist ein Fehler aufgetreten.",
          retryLabel: "Erneut versuchen",
        },
        filters: {
          all: "Alle",
          pending: "Ausstehend",
          processing: "Wird verarbeitet",
          manual_review: "Manuelle Prüfung",
          ready: "Bereit",
          failed: "Fehlgeschlagen",
          archived: "Archiviert",
        },
        table: {
          document: "Dokument",
          status: "Status",
          priority: "Priorität",
          uploaded: "Hochgeladen",
          queueStatus: "Warteschlangenstatus",
          summary: "Zusammenfassung",
          aiStatus: "KI-Status",
          queueStatusNoJobs: "Keine ausstehenden Aufträge",
          queueStatusWaitingTemplate: "Wartet auf Analyse seit {time}",
          queueStatusNotAvailable: "k. A.",
          summaryAwaiting: "Wartet auf KI-Zusammenfassung",
          aiInsight: "KI-Einblick",
          documentUntitled: "Unbenanntes Dokument",
          documentUnknownType: "Unbekannter Typ",
          mobileViewDetails: "Details anzeigen",
          mobileDownload: "Herunterladen",
          mobileShowingTemplate: "{count} Dokument(e) werden angezeigt",
        },
        empty: {
          message:
            "Keine Dokumente entsprechen dem aktuellen Filter. Wählen Sie einen anderen Status.",
        },
        rowActions: {
          ariaLabel: "Dokumentenaktionen öffnen",
          viewDetails: "Details anzeigen",
          downloadOriginal: "Original herunterladen",
          delete: "Löschen",
          confirmTitle: "Dokument löschen?",
          confirmDescription:
            "Dadurch werden das Dokument und alle zugehörigen Daten entfernt, einschließlich Timeline-Ereignissen, Biomarkern, KI-Einblicken, Anmerkungen und zwischengespeicherten Zusammenfassungen. Diese Aktion kann nicht rückgängig gemacht werden.",
          confirmCancel: "Abbrechen",
          confirmDelete: "Löschen",
          confirmDeleting: "Wird gelöscht…",
          toastDeleted: "Dokument gelöscht.",
        },
      },
    },
    assistant: {
      breadcrumb: "Assistent",
      heroTitle: "Arbeitsbereich des KI‑Assistenten",
      heroDescription:
        "Führen Sie Gespräche fort, nutzen Sie Schnell‑Prompts und erhalten Sie KI‑Antworten in Echtzeit, die Ihre Situation berücksichtigen.",
      sidebar: {
        title: "Unterhaltungen",
        description:
          "Springen Sie in eine frühere Unterhaltung zurück oder starten Sie eine neue.",
        newChatAria: "Neuen Chat starten",
        empty:
          "Noch keine Unterhaltungen. Starten Sie einen neuen Chat, um Ihre Reise mit der KI zu beginnen.",
      },
      header: {
        newConversation: "Neue Unterhaltung",
        updatedAgo: "Aktualisiert vor {distance}",
        readyFirstMessage: "Bereit für Ihre erste Nachricht",
        messagesCount: "{count} Nachrichten",
      },
      input: {
        placeholder:
          "Bitten Sie den Assistenten um Zusammenfassungen, nächste Schritte oder Nachfragen…",
      },
      toasts: {
        sendFailed:
          "Nachricht konnte nicht gesendet werden. Bitte versuchen Sie es erneut.",
        selectConversation:
          "Wählen Sie eine Unterhaltung aus, bevor Sie eine Nachricht senden.",
        waitStreaming:
          "Bitte warten Sie, bis die aktuelle Antwort vollständig geladen ist.",
      },
      stats: {
        online: "Online & bereit",
        idle: "Inaktiv",
        prompts: "Prompts",
        responses: "Antworten",
        thisWeek: "diese Woche",
        flagged: "Markiert",
        biomarkers: "Biomarker",
        latestDoc: "Letztes Dokument:",
        untitled: "Ohne Titel",
        nextEvent: "Nächster Termin:",
        onDate: "am",
      },
      empty: {
        title: "Beginnen Sie Ihre Unterhaltung",
        description:
          "Stellen Sie Fragen zu Ihren Dokumenten, bereiten Sie sich auf kommende Termine vor oder lassen Sie sich Zusammenfassungen erstellen, die Sie mit Ihrem Unterstützer‑Team teilen können. Ihr KI‑Assistent begleitet Sie bei jedem Schritt.",
        features: {
          documentAnalysis: "Dokumentanalyse",
          visitPreparation: "Vorbereitung auf Termine",
          healthSummaries: "Gesundheitszusammenfassungen",
          biomarkerInsights: "Biomarker‑Einblicke",
        },
      },
    },
    messages: {
      breadcrumb: "Nachrichten",
      pageTitle: "Sichere Nachrichten",
      pageDescriptionPatient:
        "Kommunizieren Sie sicher mit Ihrem Unterstützer-Team.",
      pageDescriptionCaregiver:
        "Kommunizieren Sie sicher mit Ihren Patientinnen und Patienten.",
      threadsTitle: "Unterhaltungen",
      emptyThreads: {
        title: "Noch keine Unterhaltungen",
        descriptionPatient:
          "Laden Sie zuerst ein Mitglied Ihres Unterstützer-Teams in Ihren Betreuungskreis ein.",
        descriptionCaregiver:
          "Warten Sie, bis eine Patientin oder ein Patient Sie in das Unterstützer-Team einlädt.",
      },
      selectThread: {
        title: "Unterhaltung auswählen",
        description:
          "Wählen Sie eine Unterhaltung aus der Liste, um die Nachrichten zu sehen.",
      },
      threadItem: {
        noMessages: "Noch keine Nachrichten",
      },
      input: {
        label: "Nachricht eingeben",
        placeholder: "Nachricht eingeben … (Cmd/Ctrl + Enter zum Senden)",
        shortcutHint: "Cmd/Ctrl + Enter zum Senden drücken",
        sendAria: "Nachricht senden",
      },
      toasts: {
        sent: "Nachricht gesendet",
        sentLive: "Nachricht erfolgreich gesendet",
        sendFailed: "Nachricht konnte nicht gesendet werden",
      },
    },
    caregivers: {
      breadcrumb: "Unterstützer-Team",
      pageTitle: "Mein Unterstützer-Team",
      pageDescriptionTemplate:
        "{name}, laden Sie Familienmitglieder oder Freund:innen ein, sicher auf Ihre Gesundheitsdaten zuzugreifen. Sie bestimmen, wer was sehen darf und können den Zugriff jederzeit widerrufen.",
      invite: {
        title: "Mitglied des Unterstützer-Teams einladen",
        description:
          "Senden Sie eine Einladung per E-Mail. Die Person muss ein Konto erstellen oder sich anmelden, um zu akzeptieren.",
        form: {
          emailLabel: "E-Mail",
          emailPlaceholder: "support@example.com",
          relationshipLabel: "Beziehung (optional)",
          relationshipPlaceholder: "Mutter, Partner, Freund…",
          sendButton: "Einladung senden",
        },
      },
      empty: {
        title: "Noch kein Unterstützer-Team",
        description:
          "Laden Sie eine vertraute Person ein, Sie zu unterstützen und Ihre Gesundheitsdaten sicher zu teilen.",
      },
      active: {
        title: "Aktives Unterstützer-Team ({count})",
        description:
          "Diese Personen haben akzeptiert und können Ihre Daten einsehen.",
      },
      pending: {
        title: "Ausstehende Einladungen ({count})",
        description:
          "Wir warten noch darauf, dass diese Personen ihre Einladung annehmen.",
      },
      revoked: {
        title: "Widerrufene Zugriffe ({count})",
        description: "Diese Personen haben keinen Zugriff mehr auf Ihre Daten.",
      },
      card: {
        access: {
          canEditTitle: "Daten bearbeiten erlaubt",
          canEditDescription:
            "Diese Person darf Ihre Daten hinzufügen oder bearbeiten.",
          viewOnlyTitle: "Nur Lesezugriff",
          viewOnlyDescription:
            "Diese Person kann Aktualisierungen sehen, aber nichts bearbeiten.",
          editToggleLabel: "Bearbeitungsrechte",
          editToggleAriaEnable: "Bearbeitungsrechte für {name} aktivieren",
          editToggleAriaDisable: "Bearbeitungsrechte für {name} deaktivieren",
        },
        meta: {
          invited: "Eingeladen am {time}",
          accepted: "Akzeptiert am {time}",
          revoked: "Zugriff widerrufen am {time}",
        },
        revokeButton: "Zugriff widerrufen",
        sendingInvitation: "Einladung wird gesendet…",
        pending: "ausstehend",
        status: {
          pending: "Ausstehend",
          accepted: "Akzeptiert",
          revoked: "Widerrufen",
        },
      },
      toasts: {
        inviteSent: "Einladung gesendet",
        accessRevoked: "Zugriff widerrufen",
        permissionsUpdated:
          "Berechtigungen des Unterstützer-Teams aktualisiert",
      },
    },
    patients: {
      breadcrumb: "Meine Patient:innen",
      pageTitle: "Meine Patient:innen",
      pageDescriptionTemplate:
        "{name}, Sie haben sicheren Zugriff auf die Gesundheitsdaten der Patient:innen, die Sie in ihr Unterstützer-Team eingeladen haben. Sie können ihre Unterlagen einsehen und über sichere Nachrichten mit ihnen kommunizieren.",
      empty: {
        title: "Noch keine Patient:innen",
        description:
          "Warten Sie, bis eine Patientin oder ein Patient Sie in das Unterstützer-Team einlädt. Sobald Sie die Einladung annehmen, erscheinen sie hier.",
      },
      active: {
        title: "Aktive Patient:innen ({count})",
        description:
          "Sie haben Zugriff auf die Gesundheitsdaten und Nachrichten dieser Patient:innen.",
      },
      pending: {
        title: "Ausstehende Einladungen ({count})",
        description:
          "Diese Patient:innen haben Sie eingeladen, aber Sie haben noch nicht akzeptiert.",
      },
      card: {
        relationshipPrefix: "Beziehung: {relationship}",
        status: {
          pending: "Ausstehend",
          accepted: "Akzeptiert",
          revoked: "Widerrufen",
        },
        meta: {
          invited: "Eingeladen am {time}",
          accepted: "Akzeptiert am {time}",
        },
        actions: {
          message: "Nachricht senden",
          acceptInvitation: "Einladung annehmen",
        },
        pending: "ausstehend",
      },
    },
    timeline: {
      breadcrumb: "Verlauf",
      pageTitle: "Ihr Gesundheitsverlauf",
      pageDescription:
        "Jedes verarbeitete Dokument wird automatisch zu einem datierten Meilenstein. Sie können Ereignisse filtern, exportieren oder eigene Einträge hinzufügen, wenn Sie mehr Details benötigen.",
      dateRange: {
        all: "Gesamter Zeitraum",
        last3m: "Letzte 3 Monate",
        last6m: "Letzte 6 Monate",
        last1y: "Letztes Jahr",
      },
      dateAgo: {
        today: "Heute",
        daysAgoTemplate: "vor {count} Tagen",
      },
      moreEventsTemplate: "+{count} weitere Ereignisse",
      eventTypes: {
        milestone: "Meilenstein",
        document: "Dokument",
        biomarker: "Biomarker",
        appointment: "Termin",
        treatment: "Behandlung",
        alert: "Hinweis",
        medication: "Medikation",
        diagnosis: "Diagnose",
        test: "Untersuchung",
        scan: "Bildgebung",
        consultation: "Konsultation",
        surgery: "Operation",
      },
      status: {
        completed: "Abgeschlossen",
        pending: "Ausstehend",
        cancelled: "Abgebrochen",
        upcoming: "Bevorstehend",
      },
      severity: {
        low: "Niedrig",
        medium: "Mittel",
        high: "Hoch",
      },
      filters: {
        label: "Ereignisse im Verlauf filtern",
        placeholder: "Nach Ereignistyp filtern",
        allEvents: "Alle Ereignisse",
      },
      views: { enhanced: "Erweiterte Ansicht", classic: "Klassische Ansicht" },
      showingCount: "Es werden {filtered} von {total} Ereignissen angezeigt.",
      actions: {
        print: "Verlauf drucken",
        exportCsv: "Als CSV exportieren",
      },
      empty:
        "Keine Ereignisse entsprechen diesem Filter. Polaris fügt automatisch neue Einträge hinzu, sobald weitere Dokumente verarbeitet wurden.",
      group: { unscheduled: "Ohne Termin" },
      event: { sourceLinked: "Quelle: verknüpftes Dokument" },
      csv: {
        headers: {
          date: "Datum",
          type: "Typ",
          title: "Titel",
          description: "Beschreibung",
          documentId: "Dokumenten-ID",
          status: "Status",
        },
      },
    },
    selfReports: {
      breadcrumb: "Selbstberichte",
      pageTitle: "Selbst erfasste Notizen",
      pageDescription:
        "Tägliche Symptome, Ihr Wohlbefinden und Notizen, die Sie selbst eintragen.",
      filter: {
        label: "Selbstberichte filtern",
        placeholder: "Nach Kategorie filtern",
        all: "Alle Kategorien",
      },
      empty:
        "Für diesen Filter sind noch keine Selbstberichte vorhanden. Fügen Sie eine neue Notiz hinzu, damit der Assistent Ihre Entwicklung besser verfolgen kann.",
      list: {
        symptom: "Symptom: {value}",
        severity: "Schweregrad: {value}",
      },
      dialog: {
        trigger: "Notiz hinzufügen",
        title: "Selbstbericht hinzufügen",
        description:
          "Halten Sie ein kurzes Update fest, damit der Assistent und Ihr Behandlungsteam Entwicklungen zwischen Terminen erkennen können.",
        form: {
          categoryLabel: "Kategorie",
          categoryPlaceholder: "z. B. Symptom, Stimmung",
          categorySuggestionsLabel: "Vorgeschlagene Kategorien",
          categorySuggestions: {
            symptom: "Symptom",
            mood: "Stimmung",
            medication: "Medikament",
            treatment: "Behandlung",
            sleep: "Schlaf",
            energy: "Energie",
          },
          recordedLabel: "Erfasst am",
          symptomLabel: "Symptom (optional)",
          symptomPlaceholder: "Was hat sich verändert?",
          severityLabel: "Schweregrad",
          severityPlaceholder: "Schweregrad auswählen",
          notesLabel: "Notizen",
          notesPlaceholder:
            "Beschreiben Sie, was Sie bemerkt haben, wie Sie sich fühlen oder was Ihnen wichtig erscheint.",
          saveButton: "Notiz speichern",
          saving: "Speichern…",
          cancel: "Abbrechen",
        },
      },
      toasts: {
        saved: "Selbstbericht gespeichert.",
        saveError:
          "Der Bericht konnte nicht gespeichert werden. Bitte versuchen Sie es erneut.",
        invalid:
          "Bitte prüfen Sie die markierten Felder und versuchen Sie es erneut.",
      },
    },
    trials: {
      breadcrumb: "Klinische Studien",
      pageTitle: "Entdeckung klinischer Studien",
      pageDescriptionTemplate:
        "{name}, diese Treffer verbinden Polaris‑Empfehlungen mit gründlicher Recherche. Gehen Sie die Einschlusskriterien durch, wenden Sie Filter an und erstellen Sie eine Zusammenfassung, die Sie vertrauensvoll teilen können.",
      matching: {
        title: "Matching-Engine für Studien",
        statusLabels: {
          pending: "Ausstehend",
          queued: "In Warteschlange",
          processing: "In Bearbeitung",
          completed: "Abgeschlossen",
          failed: "Fehlgeschlagen",
          idle: "Matching noch nicht gestartet",
        },
        descriptions: {
          recently: "kürzlich",
          completed: "Zuletzt abgeschlossen {time}.",
          failed: "Der letzte Versuch {time} ist fehlgeschlagen.",
          failedWithError:
            "Der letzte Versuch {time} ist fehlgeschlagen: {error}",
          processing: "Matching läuft – das kann ein paar Minuten dauern.",
          queued: "Wartet in der Queue auf die aktuellste Matching-Anfrage.",
          idle: "Starten Sie das Studien-Matching, um Empfehlungen zu erhalten.",
        },
        matches: {
          singular: "{count} Studie aus dem letzten Lauf gespeichert.",
          plural: "{count} Studien aus dem letzten Lauf gespeichert.",
          none: "Noch keine Studien gespeichert.",
        },
        updatedLabel: "Aktualisiert {time}",
        assessment: {
          label: "Bewertungstiefe",
          descriptionTemplate:
            "Wir prüfen die ersten {limit} Studien im Detail (bis zu {max}). {hint}",
          selectAria: "Auswahl der Bewertungstiefe",
          placeholder: "Tiefe wählen",
          optionTemplate: "Top {count} Studien",
          hints: {
            fastest: "Schnellster Durchlauf (~15 s).",
            balanced: "Ausgewogene Tiefe (~30–45 s).",
            deeper: "Gründlichere Prüfung (~1 Min.).",
            thorough: "Umfassende Prüfung (~2+ Min.).",
          },
        },
        buttons: {
          running: "Matching läuft...",
          rerun: "Matching erneut starten",
          start: "Matching starten",
        },
        paymentRequiredToast:
          "Guthaben aufladen, um Studien-Matching oder Bewertungen durchzuführen.",
      },
      empty: {
        title: "Wir suchen passende Studien für Sie",
        description:
          "Während Polaris Ihre Gesundheitsunterlagen analysiert, erscheinen hier klinische Studien, die gut zu Ihrem individuellen Profil passen könnten.",
        ctaLabel: "Zu den Dokumenten zurückkehren",
      },
      wizard: {
        eligibility: {
          title: "Eignung prüfen",
          description:
            "Sehen Sie sich Ihre besten Treffer an und prüfen Sie, wie gut Ihr Profil passt.",
        },
        filters: {
          title: "Filtern & Auswahlliste erstellen",
          description:
            "Nutzen Sie Filter wie Standort und Studienphase, um die Liste einzugrenzen.",
        },
        share: {
          title: "Zusammenfassung teilen",
          description:
            "Erstellen Sie eine teilbare Zusammenfassung für Ihre Ärztin/Ihren Arzt oder Ihr Unterstützer‑Team.",
        },
      },
      hero: {
        title: "Assistent für klinische Studien",
        descriptionTemplate:
          "{name}, diese Treffer verbinden Polaris‑Empfehlungen mit gründlicher Recherche. Gehen Sie die Eignung durch, wenden Sie Filter an und erstellen Sie eine Zusammenfassung, die Sie vertrauensvoll teilen können.",
      },
      eligibility: {
        headerTitle: "Ihre besten Treffer",
        headerDescriptionTemplate:
          "Polaris hat {total} Studien analysiert und diese besonders gut passenden Optionen basierend auf Ihrem individuellen Gesundheitsprofil hervorgehoben.",
        continueToFilters: "Zu den Filtern",
        labels: {
          location: "Standort",
          score: "Score",
          matchedCriteria: "Erfüllte Kriterien",
          noCriteria: "Keine Kriterien angegeben",
          nextSteps: "Nächste Schritte / Fehlende Infos",
          nothingOutstanding: "Nichts offen",
          matchedOn: "Zugeteilt am {time}",
        },
        infoTitle: "So bewertet Polaris Ihre Treffer",
        infoDescription:
          "Die Bewertung berücksichtigt Biomarker, Erkrankungsstadium, bisherige Therapien und Ihren Standort. Studien mit hohem Score passen häufig gut und benötigen meist nur wenige zusätzliche Angaben, um die Eignung zu bestätigen.",
        badge: {
          recommendation: "Polaris‑Empfehlung",
          research: "Recherche‑Treffer",
        },
        statusUnknown: "Status unbekannt",
      },
      filterBar: {
        country: "Land",
        decision: "Entscheidung",
        phase: "Phase",
        copySelected: "Auswahl kopieren ({count})",
        showingTemplate: "{count} Studien",
      },
      grouping: {
        targeted: "Zielgerichtete Therapie",
        immunotherapy: "Immuntherapie",
        cell: "Zelltherapie",
        other: "Andere Studien",
      },
      filters: {
        headerTitle: "Filtern & Auswahlliste",
        subtextTemplate:
          "Es werden {shown} von {total} Treffern angezeigt. Wählen Sie Studien aus, die Sie in Ihre teilbare Zusammenfassung aufnehmen möchten.",
        recruitingFocus: "Fokus auf {count} aktuell rekrutierende Studien.",
        recruitingDisabled:
          "Alle Status inklusive abgeschlossener Studien werden angezeigt.",
        actions: {
          selectAllFiltered: "Alle gefilterten auswählen",
          clearSelection: "Auswahl aufheben",
          continueToShare: "Zur Zusammenfassung",
        },
        groups: {
          location: "Standort",
          decision: "Entscheidung",
          status: "Status",
          all: "Alle",
          recruiting: "Aktiv rekrutierend",
          statusHint:
            "Der Filter „Rekrutierung“ zeigt zuerst Studien mit laufender Einschreibung.",
        },
        card: {
          sourceRecommendation: "Empfehlung",
          sourceResearch: "Recherche",
          statusUnknown: "Status unbekannt",
          phasePrefix: "Phase {phase}",
          remote: "Remote‑Teilnahme",
          scoreLabel: "Score {score}",
          lastAssessed: "Zuletzt geprüft {time}",
          origin: "Quelle: {origin}",
          includeInSummary: "In Zusammenfassung aufnehmen",
          selected: "Ausgewählt",
          addToSummary: "Zur Zusammenfassung hinzufügen",
        },
        empty:
          "Keine Studie passt zu den aktuellen Filtern. Erweitern Sie die Kriterien.",
      },
      share: {
        headerTitle: "Teilbare Zusammenfassung",
        headerDescription:
          "Wählen Sie aus, welche Studien hervorgehoben werden sollen, und erstellen Sie eine Zusammenfassung, die Sie einfach in die Zwischenablage kopieren können.",
        actions: {
          back: "Zurück",
          preparing: "Wird vorbereitet…",
          copySummary: "Zusammenfassung kopieren ({count})",
        },
        info: {
          title: "Warum diese Zusammenfassung teilen?",
          description:
            "Diese Zusammenfassung bündelt die wichtigsten Punkte der Studien, Eignungsscores und Schlüsseldaten, damit Ihr Behandlungsteam schnell reagieren kann. Sie können sie auch an den Polaris‑Assistenten übergeben, um Unterstützung bei den nächsten Schritten zu erhalten.",
          openAssistant: "Assistenten‑Arbeitsbereich öffnen",
        },
        selectedTrials: "Ausgewählte Studien",
        adjustFilters:
          "Passen Sie die Filter an, um Studien zu sehen, die Sie in die Zusammenfassung aufnehmen können.",
        summaryPreview: "Vorschau der Zusammenfassung",
        readyBadge: "Bereit zum Teilen",
        placeholder:
          "Wählen Sie Studien aus und klicken Sie auf „Zusammenfassung kopieren“, um eine teilbare Übersicht zu erstellen.",
        toasts: {
          copied: "Zusammenfassung in die Zwischenablage kopiert.",
          readyTitle: "Zusammenfassung bereit",
          readyDescription:
            "Kopieren Sie die Inhalte bei Bedarf manuell aus der Vorschau unten.",
          selectAtLeastOne:
            "Wählen Sie mindestens eine Studie aus, die aufgenommen werden soll.",
        },
      },
      detailModal: {
        title: "Details zur Studie",
        viewOnCtGov: "Auf ClinicalTrials.gov ansehen",
        close: "Schließen",
        sections: {
          overview: "Übersicht",
          eligibility: "Einschätzung der Eignung",
          criteria: "Erfüllte Kriterien",
          missingInfo: "Fehlende Informationen",
          whyFit: "Warum dies passen könnte",
          doubleCheck: "Was zu überprüfen ist",
          participation: "Teilnahme-Basics",
          nextSteps: "Nächste Schritte",
        },
        labels: {
          nctId: "NCT ID",
          title: "Titel",
          status: "Status",
          phase: "Phase",
          location: "Standort",
          sponsor: "Sponsor",
          decision: "Entscheidung",
          rationale: "Begründung",
          matchLevel: "Match‑Level",
          score: "Score",
          matchedOn: "Zugeteilt am",
          source: "Quelle",
          origin: "Abgleich über",
          none: "Keine",
          notSpecified: "Nicht angegeben",
          matchedCriteria: "Erfüllte Kriterien",
          therapyFocus: "Therapiefokus",
          therapyFocusUnknown: "Therapiefokus nicht identifiziert",
          needsClarification: "Klärung erforderlich",
          matchStrength: "Stärke des Abgleichs",
          matchedUnknown: "Abgleichszeitpunkt unbekannt",
        },
        summary: {
          title: "Zusammenfassung",
          description: "Wichtige Fakten für Angehörige oder Kliniker.",
        },
        buttons: {
          rerun: "Bewertung erneut starten",
          assessing: "Bewertung läuft...",
        },
        notes: {
          safety:
            "Diese Details sind informativ. Bestätigen Sie Eignung und Logistik mit Ihrem Behandlungsteam und dem Studienkoordinator.",
          focus:
            "Wir priorisieren Studien zu zielgerichteter Therapie, Immuntherapie und Zelltherapie. Starten Sie das Matching erneut, wenn neue Unterlagen oder Biomarker vorliegen.",
        },
        fallbacks: {
          rationale:
            "Die Eignungszusammenfassung erscheint hier, sobald die Bewertung abgeschlossen ist.",
          noMissing:
            "Keine Lücken markiert. Ihr Behandlungsteam kann die finale Eignung bestätigen.",
        },
        therapyFocus: {
          targeted: "Fokus zielgerichtete Therapie",
          immunotherapy: "Fokus Immuntherapie",
          cell: "Fokus Zelltherapie",
        },
      },
    },
    guidelines: {
      breadcrumb: "Leitlinien",
      pageTitle: "Leitlinienanalyse",
      pageDescription:
        "Polaris überführt etablierte klinische Leitlinien (z. B. NCCN) in umsetzbare Scorecards. So sehen Sie, wie gut Ihr Behandlungsplan passt und wo Rücksprache mit der Ärztin/dem Arzt sinnvoll ist.",
      empty: {
        title: "Leitlinienanalyse wird vorbereitet",
        description:
          "Sobald neue Dokumente verarbeitet sind, vergleicht Polaris Ihren Plan mit etablierten Leitlinien und zeigt die Übereinstimmung.",
        cta: "Dokumente öffnen",
      },
      secondOpinion: {
        title: "KI‑Zweitmeinung",
        form: {
          placeholder: "Optional: Liste spezifischer Fragen oder Bedenken",
          generate: "Zweitmeinung erstellen",
          generating: "Zweitmeinung wird erstellt…",
        },
        toasts: {
          draftedTitle: "Zweitmeinung erstellt",
          draftedDescription:
            "Eine klinisch ausgerichtete Einschätzung wurde hinzugefügt.",
          errorTitle: "Zweitmeinung konnte nicht erstellt werden",
          errorDescription: "Bitte später erneut versuchen.",
        },
        display: {
          draftedAtTemplate: "Erstellt {time}",
          recently: "kürzlich",
          clinicianOverview: "Klinische Übersicht",
          keyFindings: "Wesentliche Erkenntnisse",
          concerns: "Bedenken",
          recommendedActions: "Empfohlene Maßnahmen",
          questionsForOncologist: "Fragen an die Onkologin/den Onkologen",
          promptedWithPrefix: "Eingabe:",
        },
      },
      header: {
        badgePending: "Analyse ausstehend",
        updated: "Aktualisiert {time}",
        ringAverageLabel: "Durchschnittliche Übereinstimmung",
        ringAverageCaption: "Durchschnitt aller Scores: {avg}/100",
        aligned: "übereinstimmend",
        partial: "teilweise erfüllt",
        needsAttention: "Aufmerksamkeit erforderlich",
      },
      howItWorks: {
        title: "So funktioniert die Analyse",
        description:
          "Wir vergleichen dokumentierte Therapien, Biomarker und Follow‑up‑Pläne mit dem klinischen Pfad Ihrer Indikation. Die Scorecards zeigen, was passt, was teilweise erfüllt ist und wo Gesprächsbedarf besteht.",
        badges: {
          nccn: "NCCN‑Referenz",
          sourced: "Aus Dokumenten",
          readyToShare: "Teilbar",
        },
        actions: {
          askAssistant: "Assistenten fragen",
          askAssistantToastTitle: "Assistent bereit",
          askAssistantToastDesc:
            "Nennen Sie dem Assistenten die zu vertiefende Leitlinie – er erstellt Gesprächspunkte.",
          reviewDocuments: "Quelldokumente prüfen",
          restart: "Leitlinienanalyse neu starten",
          restartPending: "Neustart…",
          restartToastTitle: "Neustart angefordert",
          restartToastDescription:
            "Wir bauen die NCCN‑Scorecards neu auf. Seite bald aktualisieren.",
          restartToastErrorTitle: "Neustart fehlgeschlagen",
          restartToastErrorDescription:
            "Analyse konnte nicht neu gestartet werden. Später erneut versuchen.",
          analyzeToastTitle: "Leitlinienanalyse gestartet",
          analyzeToastDescription:
            "NCCN‑Abgleich wird neu berechnet. Seite in Kürze aktualisieren.",
          analyzeToastErrorTitle: "Analyse konnte nicht gestartet werden",
          analyzeToastErrorDescription:
            "Bitte erneut versuchen oder den Support kontaktieren.",
        },
      },
      card: {
        alignmentLabel: "Leitlinien‑Übereinstimmung",
        updated: "Aktualisiert {time}",
        sections: {
          summary: "Zusammenfassung",
          recommendations: "Empfehlungen",
          gaps: "Lücken",
          education: "Hintergrundwissen",
        },
        statusPending: "Status ausstehend",
        status: {
          analysisFailed: "Analyse fehlgeschlagen",
          initializing: "Initialisierung...",
          loadingContext: "Patientenkontext wird geladen...",
          analyzingCompliance: "Konformität wird analysiert...",
          pending: "Ausstehend...",
        },
        alignmentScore: "Übereinstimmungs‑Score: {score} / 100",
      },
      selection: {
        step1Title: "Schritt 1: Leitlinie auswählen",
        step1Description:
          "Wählen Sie eine NCCN‑Leitlinie, gegen die Ihr Behandlungsplan analysiert werden soll.",
        getSuggestions: "KI‑Vorschläge abrufen",
        getSuggestionsLoading: "KI‑Vorschläge werden geladen...",
        dividerLabel: "oder",
        browseAllLabelTemplate: "Alle Leitlinien anzeigen ({count})",
        previousAnalysesTitle: "Frühere Analysen",
        previousAnalysesAnalyzedTemplate: "Analysiert {time}",
        selectedGuidelineTitle: "Ausgewählte Leitlinie",
        changeButtonLabel: "Ändern",
        step2Title: "Schritt 2: Analyse starten",
        step2DescriptionTemplate:
          "Analysieren Sie Ihren Behandlungsplan im Vergleich zu den NCCN‑Leitlinien {guideline}.",
        runAnalysis: "▶ Analyse starten",
        runAnalysisLoading: "Analyse wird gestartet...",
        dialog: {
          title: "KI‑vorgeschlagene Leitlinien",
          description:
            "Basierend auf Ihren medizinischen Dokumenten und Ihrem Gesundheitsprofil",
          analyzing: "Ihre Gesundheitsdaten werden analysiert...",
          errorHint:
            "Laden Sie ein medizinisches Dokument hoch oder warten Sie, bis die Verarbeitung abgeschlossen ist, und versuchen Sie es erneut.",
          confidenceLabel: "Vertrauen:",
          select: "Auswählen",
          cancel: "Abbrechen",
          browseAll: "Alle Leitlinien anzeigen",
          emptyLoading: "KI‑Vorschläge werden generiert...",
          emptyNoSuggestions:
            "Keine Vorschläge verfügbar. Bitte laden Sie zuerst medizinische Dokumente hoch.",
          paymentRequiredToast:
            "Laden Sie Ihr Guthaben auf, um weiterhin KI-Vorschläge zu nutzen.",
          paymentRequiredMessage:
            "Sie benötigen Guthaben, um KI-Vorschläge zu erhalten.",
        },
        toasts: {
          guidelineSelectedTemplate: "Ausgewählt: {guideline}",
        },
      },
      analysis: {
        inProgressTitle: "Analyse läuft",
        inProgressDescriptionFallback:
          "Ihre Leitlinienanalyse wird verarbeitet...",
        reportTitle: "360‑Grad Strategie‑Report",
        reportDescriptionTemplate: "{guideline} • {time}",
        rerunButton: "🔄 Analyse erneut ausführen",
        tabs: {
          overview: "Überblick",
          diagnosis: "Diagnose",
          treatment: "Therapie",
          toxicity: "Sicherheit",
          holistic: "Lebensstil",
          questions: "Fragen",
        },
        legacyBannerTitle: "Älteres Analyseformat erkannt",
        legacyBannerDescription:
          "Diese Analyse wurde mit einem älteren Format erstellt. Klicken Sie oben auf „Analyse erneut ausführen“, um einen umfassenden 360‑Grad Strategie‑Report mit detaillierten Abschnitten zu Diagnose, Therapie, Sicherheit und weiteren Bereichen zu generieren.",
        legacyBannerUpgradeButton: "Auf umfassenden Report aktualisieren",
      },
      progress: {
        title: "Leitlinien-Analyse",
        stageLabel: "Phasenfortschritt",
        estimatedTime: "Dies dauert normalerweise 30-60 Sekunden.",
        takingLonger: "Dies dauert länger als üblich. Bitte warten Sie...",
        canLeave:
          "Verarbeitung läuft noch. Sie können diese Seite sicher verlassen.",
        retryAttemptTemplate: "Wiederholungsversuch {current} von {max}",
        stages: {
          queued: {
            title: "In Warteschlange",
            description: "Ihre Analyse startet in Kürze...",
          },
          preparing: {
            title: "Vorbereitung",
            description:
              "Patientenkontext und medizinische Unterlagen werden geladen...",
          },
          analyzing: {
            title: "Analyse läuft",
            description:
              "Behandlungsplan wird mit NCCN-Leitlinien verglichen...",
          },
          completed: {
            title: "Abgeschlossen",
            description: "Ihr 360-Grad-Strategiebericht ist fertig.",
          },
          failed: {
            title: "Fehlgeschlagen",
            description:
              "Analyse konnte nicht abgeschlossen werden. Bitte versuchen Sie es erneut.",
          },
        },
        errors: {
          generic:
            "Analyse fehlgeschlagen. Bitte versuchen Sie es erneut oder kontaktieren Sie den Support, falls das Problem weiterhin besteht.",
        },
      },
    },
    secondOpinionPage: {
      title: "Unabhängige Zweitmeinung",
      description:
        "Fordern Sie eine offene, an NCCN orientierte Zweitmeinung an, die die diagnostische Sicherheit prüft, Behandlungslücken aufdeckt und konkrete nächste Schritte für Ihren Fall skizziert.",
      emptyTitle: "Noch keine Leitlinienanalysen",
      emptyDescription:
        "Führen Sie zunächst eine Leitlinienanalyse durch, um Zweitmeinungen zu aktivieren.",
      section: {
        latestAnalysisTemplate: "Letzte Analyse {time}",
        inProgressTitle: "Zweitmeinung wird erstellt",
        inProgressDescriptionFallback: "Ihre Zweitmeinung wird verarbeitet...",
        summaryHeading: "Leitlinienübersicht",
        defaultQuestionsHeading: "Standard‑klinische Fragen",
        defaultQuestionsIntro:
          "Unsere umfassende Zweitmeinung adressiert automatisch:",
        defaultQuestionsItems: {
          diagnostic: {
            title: "Diagnostische Sicherheit:",
            description:
              "Gibt es Lücken in der Diagnostik oder zusätzliche Untersuchungen, die erwogen werden sollten?",
          },
          treatment: {
            title: "Therapie‑Abgleich:",
            description:
              "Entspricht der aktuelle Behandlungsplan den neuesten NCCN‑Leitlinien und der klinischen Evidenz?",
          },
          alternatives: {
            title: "Alternative Optionen:",
            description:
              "Gibt es andere leitlinienempfohlene Therapien oder klinische Studien, die geprüft werden sollten?",
          },
          biomarkers: {
            title: "Biomarker‑basierte Chancen:",
            description:
              "Gibt es auf Basis der vorliegenden Biomarker zielgerichtete Therapien oder Präzisionsmedizin‑Ansätze, die in Frage kommen?",
          },
          gaps: {
            title: "Kritische Lücken:",
            description:
              "Was sind die wichtigsten nächsten Schritte oder Informationslücken, die geschlossen werden sollten?",
          },
        },
      },
      form: {
        summaryToggleLabel: "Spezifische Fokusfrage hinzufügen (optional)",
        questionLabel: "Ihre konkrete Frage",
        counterTemplate: "{count} / 500 Zeichen",
        placeholder:
          "z. B.: Sollten wir angesichts der aktuellen Bildgebung auf eine Kombinationstherapie umstellen?",
        helper:
          "Diese Frage wird zusätzlich zu den Standard‑klinischen Fragen oben berücksichtigt.",
        submitLabel: "Zweitmeinung anfordern",
        submitQueuedLabel: "Eingereiht",
        queuedHelper:
          "Wir benachrichtigen Sie, sobald der Bericht fertig ist (typischerweise nach 2–5 Minuten).",
      },
      list: {
        noOpinionYet:
          "Für diese Leitlinie wurde noch keine Zweitmeinung erstellt.",
      },
      toasts: {
        queuedTitle: "Zweitmeinung angefordert",
        queuedDescriptionTemplate:
          "{guideline} wird in wenigen Minuten aktualisiert.",
        errorTitle:
          "Zweitmeinung konnte nicht in die Warteschlange gestellt werden",
        paymentRequired: "Guthaben aufladen, um eine Zweitmeinung anzufordern.",
      },
      jobs: {
        title: "Neueste Zweitmeinungs‑Jobs",
        description: "Verlaufsprotokoll der letzten 10 Anfragen",
        columns: {
          guideline: "Leitlinie",
          status: "Status",
          attempts: "Versuche",
          queued: "Eingereiht",
          completed: "Abgeschlossen",
          error: "Fehler",
        },
      },
      progress: {
        title: "Zweitmeinungsanalyse",
        stageLabel: "Phassenfortschritt",
        estimatedTime: "Dies dauert üblicherweise 1–2 Minuten.",
        takingLonger: "Dies dauert länger als üblich. Bitte warten Sie...",
        canLeave:
          "Wird gerade verarbeitet. Sie können diese Seite sicher verlassen.",
        retryAttemptTemplate: "Wiederholungsversuch {current} von {max}",
        unknownGuideline: "Leitlinienanalyse",
        stages: {
          queued: {
            title: "Eingereiht",
            description: "Ihre Zweitmeinungsanalyse wird in Kürze gestartet...",
          },
          loadingAnalysis: {
            title: "Analyse wird geladen",
            description:
              "Leitlinienanalyse und Patientenkontexte werden geladen...",
          },
          generatingOpinion: {
            title: "Meinung wird erstellt",
            description:
              "Behandlungsplan wird analysiert und unabhängige klinische Bewertung wird erstellt...",
          },
          completed: {
            title: "Abgeschlossen",
            description: "Ihr Zweitmeinungsbericht ist bereit.",
          },
          failed: {
            title: "Fehlgeschlagen",
            description:
              "Analyse konnte nicht abgeschlossen werden. Bitte versuchen Sie es erneut.",
          },
        },
        errors: {
          generic:
            "Analyse fehlgeschlagen. Bitte versuchen Sie es erneut oder kontaktieren Sie den Support, wenn das Problem weiterhin besteht.",
        },
      },
    },
    deepSearch: {
      breadcrumb: "Tiefensuche",
      pageTitle: "Tiefenrecherche",
      pageDescription:
        "Führen Sie einen iterativen Workflow mit Gemini und Google Search aus, um aktuelle Therapieoptionen, klinische Evidenz und Quellen passend zu Ihrem Profil zu finden.",
      newSearch: {
        label: "Worüber sollen wir recherchieren?",
        title: "Neue Suche starten",
        description:
          "Beschreiben Sie die klinische Fragestellung oder Entscheidung.",
        placeholder:
          "Beispiel: Zielgerichtete Therapien und Kombinationsstrategien für metastasierten ER+/HER2- Brustkrebs nach CDK4/6‑Progress.",
        button: "Tiefensuche starten",
        buttonLoading: "Tiefensuche wird gestartet…",
        helper:
          "Wir führen drei Runden einer Gemini‑Tiefensuche mit Google‑Grounding durch: breit starten, vielversprechende Spuren vertiefen, anschließend mit Fallberichten und Studien validieren.",
        badges: {
          geminiWithSearch: "Gemini 3.0 + Google Search",
          rounds: "Runden: 3",
          references: "Referenzen: Inline‑Zitate + kuratierte Quellen",
        },
        toastSuccess:
          "Tiefensuche in die Warteschlange gestellt. Wir benachrichtigen Sie nach Abschluss.",
        toastError:
          "Tiefensuche konnte nicht gestartet werden. Bitte erneut versuchen.",
        paymentRequiredToast:
          "Guthaben aufladen, um eine Tiefensuche zu starten.",
      },
      previousSearches: {
        title: "Frühere Suchen",
        description:
          "Wählen Sie einen Bericht, um vollständige Ergebnisse, Rundendetails und Referenzen zu sehen.",
        empty: "Noch keine Suchen. Starten Sie oben Ihre erste Tiefensuche.",
      },
      reportViewer: {
        disclaimer:
          "Die Tiefensuche umfasst drei automatische Recherchedurchgänge. Ergebnisse ersetzen keine medizinische Beratung.",
        emptyTitle: "Tiefensuche‑Bericht",
        emptyDescription:
          "Wählen Sie eine frühere Suche, um Ergebnisse anzuzeigen.",
        emptyHelper:
          "Starten Sie eine neue Tiefensuche, um einen Bericht mit Inline‑Zitaten zu generieren.",
        headerTitle: "Gemini Tiefensuche",
        status: {
          completed: "Abgeschlossen",
          failed: "Fehlgeschlagen",
          researching: "Recherche läuft",
          queued: "In Warteschlange",
          round1: "Runde 1: Überblick (breit)",
          round2: "Runde 2: Vertiefung",
          round3: "Runde 3: Validierung",
          generating: "Abschlussbericht wird erstellt...",
        },
        progressLabel: "Rundenfortschritt",
        patientContext: {
          title: "Patientenkontext",
          description:
            "Schnappschuss + Biomarker, die dem Recherche‑Worker übermittelt wurden.",
          contextTitle: "Kontext‑Schnappschuss",
          contextEmpty: "Kein Kontext‑Schnappschuss verfügbar.",
          biomarkerTitle: "Biomarker‑Zusammenfassung",
          biomarkerEmpty: "Keine Biomarker‑Daten vorhanden.",
        },
        rounds: {
          title: "Recherchedurchgänge",
          description:
            "Jeder Durchgang baut auf dem vorherigen auf, um Evidenz höherer Qualität zu liefern.",
          awaitingFirst: "Warten auf die ersten Ergebnisse…",
          queuedTemplate: "{count} Runde(n) ausstehend.",
          badgeTemplate: "Runde {n}",
          inProgress: "In Arbeit",
          toggleDetails: "Rundendetails umschalten",
          queryPrefix: "Abfrage:",
          keyFindings: "Wesentliche Erkenntnisse",
          recommendationsTitle: "Vorgeschlagene nächste Schritte",
        },
        mainReport: {
          title: "Hauptbericht",
          description:
            "Markdown‑Export, der nach Abschluss aller Runden erzeugt wird. Enthält Inline‑Zitate.",
          pending:
            "Der Abschlussbericht erscheint, sobald alle Runden beendet sind.",
        },
        references: {
          title: "Referenzen",
          description: "Inline‑Zitate verweisen auf die Quellenliste unten.",
        },
      },
      reportCard: {
        status: {
          queued: "In Warteschlange",
          processing: "In Bearbeitung",
          completed: "Abgeschlossen",
          failed: "Fehlgeschlagen",
        },
        inProgress: "In Arbeit",
        citationsLabel: "Zitate",
        readyLabel: "Bericht bereit",
        roundProgressTemplate: "Rundenfortschritt {done} / {total}",
      },
      citations: {
        empty:
          "Zitate erscheinen hier, sobald mindestens eine Runde abgeschlossen ist.",
        viewSource: "Quelle ansehen",
        publishedPrefix: "Veröffentlicht ",
        accessedPrefix: "Zugriff am ",
      },
    },
    marketplace: {
      breadcrumb: "Data marketplace",
      pageTitle: "Data contribution marketplace",
      pageDescriptionTemplate:
        "{name}, Polaris lets you opt into research on your terms. Review campaigns, control consent, and track payouts in one place.",
      empty: {
        title: "Keine passenden Beteiligungskampagnen",
        description:
          "Sobald Polaris über ausreichend strukturierte Daten verfügt, um passende Studien zu finden, werden geeignete Kampagnen hier angezeigt.",
        cta: "Dokumente prüfen",
      },
      header: { matches: "{count} active matches" },
      safety: {
        title: "Three-step safety",
        bullets: {
          consent: "Consent cockpit controls every share.",
          payout: "Transparent payout statuses.",
          exports: "Full export history & audit trail.",
        },
      },
      protection: {
        title: "How we protect your data",
        description:
          "Every campaign publish the organization, reward, data types requested, and processing timeline. You can revoke consent instantly and we push payout updates to the payments queue once batches reconcile.",
        badges: {
          consentLogged: "Consent logged",
          payoutTracked: "Payout tracked",
          exportAudited: "Export audited",
        },
        assistant: {
          button: "Ask Polaris assistant to review consent text",
          toastTitle: "Need help?",
          toastDescription:
            "The assistant can draft questions for the research coordinator.",
        },
      },
      cohortMatches: {
        title: "Cohort matches",
        description:
          "Eine nächtliche Automatik vergleicht die Kohorten‑Filter mit Ihren aktuellen Daten. Prüfen Sie die Treffer unten, bevor Sie Ihre Zustimmung geben.",
        empty:
          "Noch keine passenden Kohorten gefunden. Laden Sie neue Unterlagen hoch oder schauen Sie nach der nächsten Aktualisierung erneut vorbei.",
        table: {
          campaign: "Campaign",
          reason: "Reason",
          matchedAt: "Matched",
        },
        unknownCampaign: "Unknown campaign",
        reasonFallback: "Meets cohort criteria",
      },
      campaigns: {
        title: "Campaigns",
        description:
          "Browse eligible programs, then toggle consent whenever you need.",
        organizationFallback: "Independent study",
        badge: { consented: "Consented", review: "Review" },
        rewardLabel: "Reward {amount}",
      },
      consent: {
        title: "Consent cockpit",
        description:
          "Grant, review, or revoke access for the selected campaign. Changes take effect immediately.",
        status: {
          pending: "Pending review",
          active: "Active consent",
          revoked: "Revoked",
        },
        rewardLedger: {
          title: "Auszahlungs‑Historie",
          empty:
            "Bisher wurden keine Auszahlungen verbucht. Sobald neue Auszahlungen verarbeitet werden, erscheinen sie hier.",
          table: {
            amount: "Betrag",
            type: "Typ",
            status: "Status",
            notes: "Notizen",
          },
        },
        exports: {
          title: "Export‑Historie",
          empty:
            "Es wurden noch keine Exporte durchgeführt. Sobald Daten geteilt werden, sehen Sie hier Einträge mit Zahlungsreferenzen.",
          table: {
            exported: "Exportiert am",
            dataTypes: "Datentypen",
            records: "Datensätze",
            paymentStatus: "Zahlungsstatus",
          },
        },
        batches: {
          title: "Payment batches",
          caption: "Recent payment batches submitted for marketplace payouts",
          table: {
            batch: "Batch",
            processor: "Processor",
            items: "Items",
            submitted: "Submitted",
            status: "Status",
          },
        },
      },
      tips: {
        title: "Marketplace tips",
        description: "Stay in control with these quick reminders.",
        entries: {
          reviewConsent: {
            title: "Review consent PDFs",
            description:
              "Each campaign links to its legally binding consent text. Polaris stores every version for audit readiness.",
          },
          trackPayouts: {
            title: "Track payouts",
            description:
              "Pending payouts move to submitted once the payments worker enqueues the batch. We notify you in the assistant panel.",
          },
          controlExports: {
            title: "Control exports",
            description:
              "You can download your own export history or revoke sharing at any time. Polaris updates all partners automatically.",
          },
        },
      },
    },
    biomarkers: {
      breadcrumb: "Biomarker",
      pageTitle: "Biomarker‑Verlauf",
      pageDescription:
        "Verfolgen Sie Ihre Laborergebnisse im Zeitverlauf, vergleichen Sie sie mit Referenzbereichen und erhalten Sie KI‑gestützte Hinweise bei wichtigen Veränderungen.",
      header: {
        showingTemplate:
          "Zeige {biomarkers} Biomarker · {readings} Messwert(e) gesamt · {flagged} außerhalb des Bereichs",
        toggleAll: "Alle anzeigen",
        toggleFlaggedOnly: "Nur außerhalb des Bereichs",
      },
      empty:
        "Für diesen Filter wurden keine Ergebnisse gefunden. Fügen Sie Ihren ersten Laborwert hinzu, um Trends nachzuverfolgen.",
      table: {
        biomarker: "Biomarker",
        trend: "Verlauf",
        latestValue: "Letzter Wert",
        referenceRange: "Referenzbereich",
        date: "Datum",
        status: "Status",
      },
      card: {
        readingsCount: "{count} Messwert(e)",
        trendAria: "Verlauf des Biomarkers {biomarker}",
        latestValue: "Letzter Wert",
        referenceRange: "Referenzbereich",
        date: "Datum",
        status: "Status",
      },
      status: {
        noRange: "Kein Bereich hinterlegt",
        noRangeHelper: "Kein Referenzbereich angegeben",
        above: "Über dem Bereich",
        aboveHelper: "Zielwert ≤ {max}",
        below: "Unter dem Bereich",
        belowHelper: "Zielwert ≥ {min}",
        within: "Im Zielbereich",
        withinHelper: "Im Soll",
        qualitative: "Qualitativ",
        qualitativeHelper: "Nicht-numerisches Ergebnis",
      },
      dialog: {
        trigger: "Messwert hinzufügen",
        title: "Biomarker‑Messwert hinzufügen",
        description:
          "Erfassen Sie einen neuen Laborwert, um Ihren Verlauf aktuell zu halten und direkt zu sehen, wie er im Vergleich zum Referenzbereich steht.",
        form: {
          biomarkerLabel: "Biomarker",
          biomarkerPlaceholder: "z. B. CA‑125",
          valueLabel: "Wert",
          unitLabel: "Einheit",
          unitPlaceholder: "mg/dL",
          refMinLabel: "Referenzbereich (Min)",
          refMaxLabel: "Referenzbereich (Max)",
          optionalPlaceholder: "Optional",
          observedLabel: "Gemessen am",
          saveButton: "Messwert speichern",
          saving: "Speichern…",
          cancel: "Abbrechen",
        },
      },
      toasts: {
        saved: "Biomarker‑Wert gespeichert.",
        saveError:
          "Dieser Biomarker‑Wert konnte nicht gespeichert werden. Bitte versuchen Sie es erneut.",
        invalid:
          "Bitte prüfen Sie die markierten Felder und versuchen Sie es erneut.",
      },
      categories: {
        trendable: {
          title: "Tumormarker & Laborwerte",
          description:
            "Numerische Werte, die wir im Zeitverlauf gegenüber einem Referenzbereich verfolgen können.",
        },
        molecular: {
          title: "Molekulare & genomische Befunde",
          description:
            "Qualitative Befunde wie Mutationen, Fusionen oder IHC‑Marker.",
        },
        other: {
          title: "Weitere Biomarker",
          description: "Messwerte, die in keine der obigen Kategorien passen.",
        },
      },
      historyDialog: {
        titleTemplate: "{biomarker}-Verlauf",
        descriptionTemplate: "{count} Messwert(e) im Zeitverlauf",
        empty: "Keine Daten verfügbar",
        close: "Schließen",
      },
    },

    settings: {
      menu: {
        account: "Konto",
        appearance: "Darstellung",
        language: "Sprache",
        connections: "Verknüpfungen",
        notifications: "Benachrichtigungen",
        sessions: "Sitzungen",
        password: "Passwort",
      },
      pages: {
        account: {
          title: "Konto",
          avatar: "Avatar",
          clickToChange:
            "Klicken Sie auf den Avatar, um Ihr Profilbild zu ändern.",
          nameEmail: "Name & E‑Mail‑Adresse",
          currentSignIn: "Aktuelle Anmeldung",
          signedInAs: "Sie sind angemeldet als {email}",
          deleteAccount: "Konto löschen",
          deleteDescription: "Löscht Ihr Konto dauerhaft.",
        },
        appearance: {
          title: "Darstellung",
          description:
            "Passen Sie das Erscheinungsbild der Anwendung an. Die App kann automatisch zwischen hellem und dunklem Modus wechseln.",
        },
        language: {
          title: "Sprache",
          description:
            "Legen Sie Ihre bevorzugte Sprache für KI-generierte Inhalte und Zusammenfassungen fest.",
          hint: "Diese Einstellung bestimmt die Sprache für KI-generierte Inhalte und Zusammenfassungen.",
          save: "Einstellung speichern",
          saving: "Wird gespeichert...",
        },
        connections: {
          title: "Verknüpfungen",
          description:
            "Hier können Sie Ihr Konto mit Diensten von Drittanbietern verknüpfen.",
        },
        notifications: {
          title: "Benachrichtigungen",
          description:
            "Legen Sie fest, wie Polaris Sie an wichtige Aktualisierungen erinnern soll.",
          form: {
            cardTitle: "Erinnerungs‑Einstellungen",
            cardDescription:
              "Konfigurieren Sie Häufigkeit, Kanäle und Versandzeit der Erinnerungen.",
            enableLabel: "Erinnerungen aktivieren",
            enableDescription:
              "Erinnerungen umfassen tägliche Übersichten zu Dokumenten, KI‑Zusammenfassungen und Studien‑Treffern.",
            cadenceLabel: "Häufigkeit",
            sendTimeLabel: "Erinnerungszeit (UTC)",
            timezoneLabel: "Zeitzone",
            timezoneFootnote:
              "Die ausgewählte Zeitzone wird für zukünftige Benachrichtigungen gespeichert.",
            channelsLabel: "Übermittlungskanäle",
            cadenceOptions: {
              daily: "Täglich",
              weekly: "Wöchentlich",
              monthly: "Monatlich",
            },
            channelNames: {
              email: "E‑Mail",
              sms: "SMS",
              push: "Push‑Benachrichtigung",
            },
            save: "Einstellungen speichern",
            saving: "Speichern…",
          },
          upcoming: {
            title: "Bevorstehende Sendungen",
            description:
              "Verfolgen Sie die nächste geplante Erinnerung und die letzten Benachrichtigungen.",
            nextReminder: "Nächste Erinnerung",
            disabled: "Erinnerungen sind derzeit deaktiviert.",
            recentTitle: "Letzte Sendungen",
            recentEmpty: "Es wurden noch keine Erinnerungen versendet.",
          },
          components: {
            stats: {
              errorTitle: "Fehler",
              errorDescription:
                "Die Benachrichtigungsstatistiken konnten nicht geladen werden.",
              cards: {
                totalTitle: "Insgesamt gesendet",
                totalSubtitle: "Alle E‑Mail‑Benachrichtigungen",
                deliveredTitle: "Zugestellt",
                deliveredSubtitle: "Erfolgsrate {rate} %",
                failedTitle: "Fehlgeschlagen",
                failedSubtitle: "Fehlerquote {rate} %",
                pendingTitle: "Ausstehend",
                pendingSubtitle: "Warten auf Zustellung",
              },
              activity: {
                title: "Aktivität der letzten Tage",
                description:
                  "E‑Mail‑Benachrichtigungen der letzten 7 Tage im Überblick",
                legendDaily: "Tägliche Aktivität",
                legendSent: "Gesendet",
                legendFailed: "Fehlgeschlagen",
                emptyTitle: "Keine aktuelle Aktivität",
                emptySubtitle:
                  "Sobald Benachrichtigungen versendet werden, sehen Sie sie hier.",
              },
              quick: {
                title: "Leistungskennzahlen",
                description: "Kennzahlen zur E‑Mail‑Zustellung",
                successRate: "Zustellrate",
                avgDaily: "Durchschnittlich pro Tag",
                perDaySuffix: "/Tag",
                systemHealth: "Systemzustand",
                healthGood: "Stabil",
                healthNeedsAttention: "Aufmerksamkeit nötig",
              },
            },
            history: {
              errorTitle: "Fehler",
              errorDescription:
                "Der Benachrichtigungsverlauf konnte nicht geladen werden.",
              headerTitle: "E‑Mail‑Verlauf",
              headerDescription:
                "Sehen Sie sich den Verlauf Ihrer E‑Mail‑Benachrichtigungen und deren Zustellstatus an.",
              totalTemplate: "{count} Benachrichtigungen insgesamt",
              searchPlaceholder: "Benachrichtigungen durchsuchen…",
              statusPlaceholder: "Nach Status filtern",
              filterAll: "Alle Status",
              filterSent: "Gesendet",
              filterFailed: "Fehlgeschlagen",
              filterPending: "Ausstehend",
              filterCancelled: "Abgebrochen",
              emptyTitle: "Keine Benachrichtigungen gefunden",
              emptyAdjustFilters:
                "Passen Sie die Filtereinstellungen an und versuchen Sie es erneut.",
              emptyWillAppear:
                "Sobald Benachrichtigungen versendet werden, erscheinen sie hier.",
              loadMore: "Weitere laden (bald verfügbar)",
              item: {
                toPrefix: "An: ",
                sentTemplate: "Gesendet am {date}",
                createdTemplate: "Erstellt am {date}",
                showMore: "Mehr anzeigen",
                showLess: "Weniger anzeigen",
                idLabel: "Benachrichtigungs‑ID:",
                errorLabel: "Fehler:",
                templateLabel: "Vorlage:",
              },
            },
          },
        },
        email: {
          title: "E‑Mail‑Benachrichtigungen",
          description:
            "Verwalten Sie Ihre Einstellungen und Ihr Abonnement für E‑Mail‑Benachrichtigungen.",
          cardTitle: "E‑Mail‑Einstellungen",
          cardDescription:
            "Legen Sie fest, wie und wann Sie E‑Mail‑Benachrichtigungen erhalten.",
          save: "Einstellungen speichern",
          saving: "Speichern…",
          enableLabel: "E‑Mail‑Benachrichtigungen aktivieren",
          enableDescription: "E‑Mail‑Benachrichtigungen von Polaris erhalten.",
          frequencyLabel: "Benachrichtigungshäufigkeit",
          frequencyHelp:
            "Wählen Sie, wie häufig Sie Benachrichtigungen erhalten möchten.",
          digestTimeLabel: "Zeitpunkt der Zusammenfassung",
          digestTimeHelp:
            "Legen Sie fest, wann Sie Ihre tägliche Zusammenfassung erhalten möchten.",
          categoriesLabel: "Benachrichtigungskategorien",
          categoriesDescription:
            "Wählen Sie aus, zu welchen Themen Sie Benachrichtigungen erhalten möchten.",
          frequencyOptions: {
            instant: "Sofort",
            daily: "Täglich",
            weekly: "Wöchentlich",
            never: "Nie",
          },
          categories: {
            appointments: {
              name: "Termine",
              description:
                "Benachrichtigungen zu bevorstehenden Terminen erhalten.",
            },
            documents: {
              name: "Dokumente",
              description:
                "Benachrichtigung, wenn neue Dokumente hinzugefügt werden.",
            },
            messages: {
              name: "Nachrichten",
              description:
                "Hinweise auf neue Nachrichten Ihres Behandlungsteams.",
            },
            biomarkers: {
              name: "Biomarker",
              description:
                "Benachrichtigungen zu Biomarker‑Ergebnissen und Warnhinweisen.",
            },
            tasks: {
              name: "Aufgaben & Erinnerungen",
              description:
                "Erinnerungen an Aufgaben und wichtige Fälligkeiten.",
            },
            system: {
              name: "Systembenachrichtigungen",
              description:
                "Wichtige System‑Updates und Konto‑Benachrichtigungen.",
            },
            marketing: {
              name: "Neuigkeiten & Tipps",
              description:
                "Produktneuheiten, hilfreiche Hinweise und Newsletter.",
            },
          },
        },
        password: {
          title: "Passwort",
          changeTitle: "Passwort ändern",
          changeDescription:
            "Wenn Sie bereits ein Passwort festgelegt haben, können Sie es hier aktualisieren. Falls Sie es vergessen haben, können Sie es unten zurücksetzen.",
          resetTitle: "Passwort zurücksetzen",
          resetDescription:
            "Wenn Sie Ihr Passwort vergessen haben, können Sie es hier zurücksetzen. Haben Sie sich etwa über GitHub, Google oder andere Dienste registriert, können Sie hier ebenfalls ein Passwort setzen.",
          resetCta: "Passwort zurücksetzen ↗",
        },
        sessions: {
          title: "Sitzungen",
          description:
            "Bei Bedarf können Sie sich aus allen anderen Browsersitzungen abmelden. Einige Ihrer letzten Sitzungen werden unten angezeigt, die Liste ist jedoch möglicherweise nicht vollständig. Wenn Sie vermuten, dass Ihr Konto kompromittiert wurde, sollten Sie auch Ihr Passwort ändern.",
        },
      },
    },
  },
};
