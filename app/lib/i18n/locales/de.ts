import { trialProgressCopy } from "../trial-progress-copy";
import type { TranslationDictionary } from "../types";
import { deAttention, deUserNav } from "../workspace-copy/de";

export const de: TranslationDictionary = {
  attention: deAttention,
  languageName: "Deutsch",
  common: {
    home: "Startseite",
    accessibility: {
      skipToMainContent: "Zum Hauptinhalt springen",
    },
    aiFallbacks: {
      guidelineKeywordOverlap:
        "Fallback-Empfehlung basierend auf Schlüsselwortübereinstimmungen in der Patientenzusammenfassung.",
      guidelineRelevanceUnknown:
        "Relevanz anhand der Patientenzusammenfassung konnte nicht ermittelt werden.",
      manualReviewRequired: "Manuelle Überprüfung erforderlich.",
      manualReviewRequiredTemplate:
        "Manuelle Überprüfung erforderlich: {reasons}",
      eligibilityUnavailable:
        "Eignung konnte nicht automatisch beurteilt werden.",
      rationaleUnavailable: "Es wurde keine Begründung angegeben.",
      trialSiteVerificationTemplate:
        "Studienzentrum muss überprüfen: {criterion}",
    },
    labels: {
      patient: "Patient",
      you: "Sie",
      features: "Funktionen",
      security: "Sicherheit",
    },
    reports: {
      tagline: "Vertraulich • KI-generiert • Keine medizinische Beratung",
      anonymousPatient: "Anonym",
      url: "https://polaris.dpath.ai",
      fields: {
        patient: "Patient",
        generated: "Generiert",
        reference: "Referenz",
        guideline: "Leitlinie",
        language: "Sprache",
        model: "Modell",
        citations: "Quellen",
        trials: "Klinische Studien",
        status: "Status",
        agent: "Agent",
        assessment: "Bewertung",
        complianceScore: "Compliance-Score",
        overallConfidence: "Gesamtkonfidenz",
      },
      markdown: {
        disclaimer:
          "**HAFTUNGSAUSSCHLUSS:** Dieser Bericht wurde von Polaris AI erstellt. Er dient nur zu Informationszwecken und stellt keine medizinische Beratung, Diagnose oder Behandlung dar. Konsultieren Sie immer eine qualifizierte medizinische Fachkraft.",
      },
      medicalDisclaimer: {
        label: "MEDIZINISCHER HAFTUNGSAUSSCHLUSS:",
        text: "Dieser Bericht wurde von einem System künstlicher Intelligenz (Polaris) erstellt und dient ausschließlich Informations- und Bildungszwecken. Er stellt keine medizinische Beratung, Diagnose oder Behandlung dar. Die hier bereitgestellten Inhalte sollten nicht als Ersatz für professionelle medizinische Beratung, Diagnose oder Behandlung verwendet werden. Wenden Sie sich bei Fragen zu einem medizinischen Zustand stets an Ihren Arzt oder einen anderen qualifizierten Gesundheitsdienstleister. Ignorieren Sie niemals professionelle medizinische Beratung und zögern Sie nicht, medizinische Hilfe in Anspruch zu nehmen, weil Sie etwas in diesem Bericht gelesen haben.",
      },
    },
    sources: {
      clinicalTrialsGov: "ClinicalTrials.gov",
      nccn: "NCCN",
    },
    roles: {
      patient: "Patient oder Familienmitglied",
      caregiver_support: "Betreuungsteam",
      caregiver_family_doctor: "Hausarzt",
      caregiver_oncologist: "Onkologe",
      apply_as_clinician: "Als klinische Fachkraft bewerben",
      admin: "Administrator",
    },
    recommendations: {
      avoid: "Vermeiden",
      use_with_caution: "Mit Vorsicht verwenden",
      acceptable: "Akzeptabel",
    },
    actions: {
      contactSupport: "Support kontaktieren",
      signIn: "Anmelden",
      signUp: "Registrieren",
      getStarted: "Kostenlos starten",
      startFreeToday: "Heute kostenlos beginnen",
      seeHowItWorks: "So funktioniert es",
      signOut: "Abmelden",
      save: "Speichern",
      cancel: "Abbrechen",
      delete: "Löschen",
      deleteConfirmation: "Möchten Sie diesen Eintrag wirklich löschen?",
      edit: "Bearbeiten",
      view: "Ansehen",
      download: "Herunterladen",
      upload: "Hochladen",
      search: "Suchen",
      filter: "Filtern",
      sort: "Sortieren",
      addFilter: "Filter hinzufügen",
      export: "Exportieren",
      remove: "Entfernen",
      clear: "Leeren",
      more: "Mehr",
      close: "Schließen",
      confirm: "Bestätigen",
      submit: "Senden",
      continue: "Weiter",
      back: "Zurück",
      backToHome: "Zurück zur Startseite",
      goHome: "Zur Startseite",
      reloadPage: "Seite neu laden",
      scrollToTop: "Nach oben scrollen",
      scrollToBottom: "Nach unten scrollen",
    },
    reportPdfActions: {
      downloadPdf: "PDF herunterladen",
      emailReport: "Bericht per E-Mail senden",
      printFallback: "Drucken",
      generatingPdf: "PDF wird generiert...",
      pdfUnavailable: "PDF nicht verfügbar",
      menuAriaLabel: "Berichtsaktionen",
      emailDialog: {
        title: "Berichts-PDF per E-Mail senden",
        description:
          "Senden Sie eine sichere Kopie dieses Berichts-PDFs an eine E-Mail-Adresse.",
        emailLabel: "Empfänger-E-Mail",
        emailPlaceholder: "doctor@example.com",
        cancel: "Abbrechen",
        send: "E-Mail senden",
        sending: "Wird gesendet...",
        success:
          "Berichts-E-Mail wurde erfolgreich in die Warteschlange gestellt.",
        errors: {
          invalidEmail: "Bitte geben Sie eine gültige E-Mail-Adresse ein.",
          rateLimited:
            "Zu viele E-Mail-Anfragen für diesen Bericht. Bitte versuchen Sie es später noch einmal.",
          reportNotFound: "Bericht nicht gefunden.",
          pdfGenerating:
            "Das PDF wird noch generiert. Bitte warten Sie kurz und versuchen Sie es dann erneut.",
          pdfUnavailable: "Für diesen Bericht ist kein PDF verfügbar.",
          queueUnavailable:
            "Die E-Mail-Zustellung ist vorübergehend nicht verfügbar. Bitte versuchen Sie es später noch einmal.",
          generic: "E-Mail-Versand momentan nicht möglich.",
        },
      },
    },
    a11y: {
      breadcrumb: "Navigationspfad",
      analysisProgress: "Analysefortschritt",
      secondOpinionAnalysisProgress: "Fortschritt der Zweitmeinungsanalyse",
    },
    languageSwitcher: {
      label: "Sprache",
      placeholder: "Sprache wählen",
    },
    localeAvailability: {
      title: "Sprachverfügbarkeit",
      unavailableTemplate:
        "{language} ist als Ihre bevorzugte Sprache gespeichert, jedoch noch nicht verfügbar. Polaris zeigt die vollständige englische Version an, bis die Übersetzungen überprüft wurden.",
      unsupportedTemplate:
        'Die angeforderte Sprache "{language}" wird nicht unterstützt. Polaris zeigt die vollständige englische Version an.',
      dictionaryLoadFailed:
        "Die ausgewählte Sprache konnte nicht geladen werden. Polaris zeigt die vollständige englische Version an und hat den Fehler protokolliert.",
      emailNoticeTemplate:
        "Ihre gespeicherte Sprachpräferenz ist {language}. Diese Nachricht ist auf Englisch, da dieses Gebietsschema noch nicht verfügbar ist.",
      pdfOriginalArtifactNoticeTemplate:
        "{language} wurde angefordert, dieses Gebietsschema ist jedoch noch nicht verfügbar. Die Rahmenbeschriftungen sind auf Englisch. Der unten stehende Berichtstext ist das ursprüngliche gespeicherte Artefakt und wurde nicht übersetzt.",
    },
    passwordField: {
      show: "Passwort anzeigen",
      hide: "Passwort verbergen",
    },
    colorSchemeToggle: {
      toggleLabel: "Farbschema umschalten",
      lightTheme: "Hell",
      darkTheme: "Dunkel",
      systemTheme: "System",
    },
    appLogo: {
      tagline: "Patienten stärken",
    },
    avatarCropper: {
      changeImage: "Bild ändern",
      uploadImage: "Bild hochladen",
      userAvatar: "Benutzer-Avatar",
      defaultAvatar: "Standard-Avatar",
      removeImage: "Bild entfernen",
      uploadImageFile: "Bilddatei hochladen",
      avatarCropperTitle: "Avatar-Zuschneiden",
      avatarCropperDescription: "Avatar-Zuschneide-Dialog",
      zoomSlider: "Zoom-Regler",
      cancel: "Abbrechen",
      setAvatar: "Avatar festlegen",
    },
    avatarSelector: {
      currentAvatarAlt: "Aktueller Avatar",
      fileSizeError: "Die Dateigröße muss kleiner als {maxSize} sein.",
      fileTypeError:
        "Es werden nur die Formate .jpg, .jpeg, .png und .webp unterstützt.",
      changeAvatar: "Avatar ändern",
      deleteAvatar: "Avatar löschen",
      addAvatar: "Avatar hinzufügen",
    },
    fileUpload: {
      errors: {
        invalidTypeTemplate: 'Die Datei "{file}" ist kein zulässiger Dateityp.',
        maxFilesTemplate: "Sie können höchstens {maxFiles} Dateien hochladen.",
        someFilesTooLargeTemplate:
          "Einige Dateien überschreiten die maximale Größe von {maxSize}.",
        fileTooLargeTemplateSingle:
          "Die Datei überschreitet die maximale Größe von {maxSize}.",
      },
    },
    aiTipBadge: {
      label: "Polaris-Tipp",
    },
    status: {
      loading: "Lädt…",
      loadingIndicator: "Wird geladen…",
      saving: "Speichert…",
      deleting: "Löscht…",
      signingOut: "Abmelden…",
      processing: "Verarbeitet…",
      reprocessing: "Wird erneut verarbeitet…",
      updating: "Aktualisiert…",
      creating: "Wird erstellt…",
      success: "Erfolg",
      error: "Fehler",
      warning: "Warnung",
      info: "Info",
      pending: "Ausstehend",
      ready: "Bereit",
      failed: "Fehlgeschlagen",
      archived: "Archiviert",
      open: "Offen",
      snoozed: "Zurückgestellt",
      cleared: "Gelöscht",
    },
    priorities: {
      low: "Niedrig",
      normal: "Normal",
      standard: "Standard",
      medium: "Mittel",
      high: "Hoch",
      urgent: "Dringend",
      critical: "Kritisch",
    },
    messages: {
      pleaseTryAgain: "Bitte versuchen Sie es erneut",
      noResultsFound: "Keine Ergebnisse gefunden",
      invalidRequest: "Ungültige Anfrage",
      failedToLoadImage: "Bild konnte nicht geladen werden",
      unknown: "Unbekannt",
      unauthorized: "Nicht autorisiert",
      forbidden: "Zugriff verweigert",
      profileIncomplete: "Profil unvollständig",
      tooManyRequests: "Zu viele Anfragen",
      internalServerError: "Interner Serverfehler",
      methodNotAllowed: "Methode nicht erlaubt",
      invalidJsonPayload: "Ungültige JSON-Daten",
      invalidJsonBody: "Ungültiger JSON-Inhalt",
      templateRequired: "Vorlage ist erforderlich",
      patientIdRequired: "Patienten-ID ist erforderlich.",
      validationFailed: "Validierung fehlgeschlagen",
      invalidIntent: "Ungültiger Vorgangstyp",
      invalidAction: "Ungültige Aktion.",
      invalidColorScheme: "Ungültiges Farbschema",
      invalidTextSize: "Ungültige Textgrößen-Einstellung",
    },
    trialAssessmentApiErrors: {
      patientIdentifierRequired: "Patientenkennung erforderlich",
      assessmentIdentifierRequired: "Bewertungskennung erforderlich",
      methodNotAllowed: "Methode nicht zulässig",
      applicationJsonRequired: "Eine application/json-Anfrage ist erforderlich",
      invalidGenerationInput: "Ungültige Eingabe für die Bewertungserstellung",
      assessmentAlreadyExists: "Bewertung existiert bereits",
      clinicianAuthorizationRequired: "Kliniker-Autorisierung erforderlich",
      dispositionFieldsRequired:
        "Disposition, Grund und Idempotenzschlüssel sind erforderlich",
      validCorrectionRequired:
        "Ein gültiger Korrektur-Payload ist erforderlich",
    },
    pageFeedback: {
      ariaLabel: "Seitenfeedback",
      title: "War das hilfreich?",
      description:
        "Ihr Feedback hilft uns, Polaris einfacher zu machen. Bitte teilen Sie keine persönlichen medizinischen Details.",
      thanks: "Danke — das hilft uns, besser zu werden.",
      reasonPrompt: "Was war das Problem?",
      actions: {
        yes: "Ja",
        no: "Nein",
        skip: "Überspringen",
      },
      reasons: {
        notSureNext: "Nicht sicher, was als Nächstes zu tun ist",
        tooConfusing: "Verwirrend",
        tooTechnical: "Zu technisch",
        missingInfo: "Infos fehlen",
        bug: "Etwas hat nicht funktioniert",
        other: "Sonstiges",
      },
    },
    auditLog: {
      descriptions: {
        viewedWorkspace: "Patienten-Arbeitsbereich angesehen",
        viewedSummary: "Patientenzusammenfassung angesehen",
        viewedDocumentsTab: "Dokumente-Tab angesehen",
        viewedMessagesTab: "Nachrichten-Tab angesehen",
        viewedTasksTab: "Aufgaben-Tab angesehen",
        viewedAccessTab: "Zugriff-Tab angesehen",
        viewedDocument: "Dokument angesehen",
        viewedDocumentWithTitle: "Dokument angesehen: {title}",
        uploadedDocument: "Dokument hochgeladen",
        uploadedDocumentWithTitle: "Dokument hochgeladen: {title}",
        approvedExtraction: "KI-Extraktion genehmigt",
        approvedExtractionWithTitle: "KI-Extraktion genehmigt für: {title}",
        sentMessage: "Nachricht gesendet",
        markedMessagesRead: "Nachrichten als gelesen markiert",
        markedMessagesReadWithCount: "{count} Nachrichten als gelesen markiert",
        createdTask: "Aufgabe erstellt",
        createdTaskWithTitle: "Aufgabe erstellt: {title}",
        updatedTask: "Aufgabe aktualisiert",
        updatedTaskWithTitle: "Aufgabe aktualisiert: {title}",
        updatedTaskFieldWithTitle: "{field} für Aufgabe aktualisiert: {title}",
        movedTask: "Aufgabe verschoben",
        movedTaskWithDetails:
          'Aufgabe "{title}" von {from} nach {to} verschoben',
        changedAccessWithLevels: "Zugriff von {prev} auf {newLevel} geändert",
        updatedPermissions: "Berechtigungen aktualisiert",
        requestedManageAccess: "Verwaltungszugriff angefordert",
        approvedManageAccessRequest: "Verwaltungszugriffsanfrage genehmigt",
        deniedManageAccessRequest: "Verwaltungszugriffsanfrage abgelehnt",
        adjustedCredits: "Guthaben angepasst",
        adjustedCreditsWithAmount: "Guthaben um {amount} angepasst",
      },
      csvHeaders: {
        id: "ID",
        timestamp: "Zeitstempel",
        actorName: "Name des Akteurs",
        actorEmail: "E-Mail des Akteurs",
        actorRole: "Rolle des Akteurs",
        patientName: "Name des Patienten",
        patientEmail: "E-Mail des Patienten",
        action: "Aktion",
        resourceType: "Ressourcentyp",
        resourceId: "Ressourcen-ID",
        description: "Beschreibung",
      },
    },
    patientContextSnapshot: {
      headings: {
        snapshot: "# Patientenkontext-Snapshot",
        patientDemographics: "## Patientendemografie",
        clinicalEntities: "## Klinische Entitäten (aus Dokumenten)",
        documentSummaries: "## Dokumentzusammenfassungen",
        selfReports: "## Selbstberichte",
        labResults: "## Laborergebnisse",
        cancerBiomarkers: "## Krebs-Biomarker",
        biomarkers: "## Biomarker",
        timeline: "## Verlauf",
        careTasks: "## Aufgaben",
        patientQuestions: "## Patientenfragen",
      },
      tables: {
        selfReports: {
          headers: {
            date: "Datum",
            category: "Kategorie",
            symptom: "Symptom",
            severity: "Schweregrad",
            notes: "Notizen",
          },
        },
        biomarkers: {
          headers: {
            biomarker: "Biomarker",
            value: "Wert",
            range: "Bereich",
            flagged: "Markiert",
            observed: "Erfasst",
          },
        },
        labResults: {
          headers: {
            test: "Test",
            value: "Wert",
            range: "Referenzbereich",
            category: "Kategorie",
            relevance: "Relevanz",
            flagged: "Markiert",
            observed: "Erfasst",
          },
        },
        timeline: {
          headers: {
            date: "Datum",
            type: "Typ",
            title: "Titel",
            description: "Beschreibung",
          },
        },
        careTasks: {
          headers: {
            status: "Status",
            category: "Kategorie",
            priority: "Priorität",
            title: "Titel",
            due: "Fällig",
          },
        },
      },
      defaults: {
        notReported: "Nicht angegeben",
        unknown: "unbekannt",
        unknownDate: "ein unbekanntes Datum",
        symptomCategory: "Symptom",
        unknownBiomarker: "Unbekannter Biomarker",
        yes: "ja",
        no: "nein",
        eventType: "Ereignis",
        untitledEvent: "Unbenanntes Ereignis",
        done: "erledigt",
        open: "offen",
        other: "andere",
        normalPriority: "normal",
        untitledTask: "Unbenannte Aufgabe",
        dash: "—",
        recent: "kürzlich",
        sourceChat: "Assistent-Chat",
        sourceDeepSearch: "Tiefenrecherche",
        lowConfidenceUploadDateTemplate:
          "Datum unbekannt (unter Upload-Datum {date} zur Prüfung gespeichert)",
      },
      profile: {
        primaryDiagnosis: "Hauptdiagnose",
        stage: "Stadium",
        dateOfBirth: "Geburtsdatum",
        careFacility: "Behandlungseinrichtung",
        oncologyLead: "Leitender Onkologe",
      },
      entities: {
        diagnoses: "Diagnosen",
        treatments: "Behandlungen",
        medications: "Medikamente",
      },
      labels: {
        clinicalImplications: "Klinische Implikationen",
      },
      documentSummaryUnavailableTemplate:
        "Zusammenfassung für Dokument {id} ist noch nicht verfügbar",
      updatedTemplate: " _(aktualisiert {date})_",
    },
    tables: {
      defaults: {
        notReported: "Nicht angegeben",
        untitledSource: "Unbenannte Quelle",
      },
      biomarkers: {
        headers: {
          observed: "Erfasst",
        },
      },
    },
    shortcuts: {
      heading: "Tastenkürzel",
      descriptions: {
        goToDashboard: "Zur Startseite",
        goToDocuments: "Zu den Dokumenten",
        goToMessages: "Zu den Nachrichten",
        goToSettings: "Zu den Einstellungen",
        search: "Suchen",
        newDocument: "Neues Dokument",
        toggleTheme: "Theme umschalten",
        showHelp: "Hilfe anzeigen",
        formSubmit: "Formular absenden",
        formCancel: "Abbrechen",
        formReset: "Formular zurücksetzen",
        table: {
          next: "Nächste Zeile",
          previous: "Vorherige Zeile",
          first: "Erste Zeile",
          last: "Letzte Zeile",
          select: "Zeile auswählen",
          open: "Zeile öffnen",
        },
      },
    },
    pagination: {
      ariaLabel: "Seitennavigation",
      pageOfTemplate: "Seite {page} von {total}",
      previous: "Zurück",
      next: "Weiter",
      goToPrevious: "Zur vorherigen Seite",
      goToNext: "Zur nächsten Seite",
      morePages: "Weitere Seiten",
    },
    sidebar: {
      title: "Seitenleiste",
      mobileDescription: "Zeigt die mobile Seitenleiste an.",
      toggleLabel: "Seitenleiste umschalten",
    },
    workspace: {
      viewModeLegend: "Ansichtsmodus im Arbeitsbereich",
    },
    reportViewMode: {
      legend: "Ansicht des Berichts",
      modes: {
        simple: {
          label: "In einfachen Worten",
          description: "Zusammenfassung und nächste Schritte",
        },
        clinical: {
          label: "Klinische Details",
          description: "Vollständiger Bericht und technische Details",
        },
      },
    },
    analysisReportWorkspace: {
      simpleView: "Einfache Ansicht",
      clinicalView: "Klinische Details",
      overview: "Übersicht",
      bottomLine: "Kernaussage",
      keyFindings: "Wichtigste Ergebnisse",
      priority: "Priorität",
      certainty: "Sicherheit",
      urgentDiscussion: "Dringende Gesprächsthemen",
      dataCompleteness: "Datenvollständigkeit",
      limitations: "Einschränkungen",
      evidence: "Evidenz und Quellen",
      gaps: "Datenlücken",
      discussionItems: "Fragen und Maßnahmen",
      provenance: "Herkunft",
      generated: "Erstellt",
      engine: "Engine",
      promptVersion: "Prompt-Version",
      schemaVersion: "Schema-Version",
      inputSnapshot: "Eingabe-Snapshot",
      current: "Aktueller Bericht",
      outdated: "Veralteter Bericht",
      unsupported: "Nicht unterstützte Berichtsversion",
      newerData: "Neuere Patientendaten sind verfügbar",
      upgradeTitle: "Dieser Bericht verwendet ein älteres Analyseformat",
      upgradeDescription:
        "Ältere Inhalte werden hier nicht angezeigt, kopiert, versendet oder exportiert. Starten Sie das einmalige, kostenlose und prüfbare Upgrade, um aus dem neuesten autorisierten Snapshot einen aktuellen Bericht zu erstellen.",
      upgradeAction: "Kostenloses Upgrade starten",
      upgradeError:
        "Das Upgrade ist noch nicht bereit. Versuchen Sie es in Kürze erneut oder wenden Sie sich an den Support.",
      unsupportedTitle:
        "Dieser Bericht wurde mit einem neueren Format erstellt",
      unsupportedDescription:
        "Diese Version kann mit der aktuellen Ansicht nicht sicher dargestellt werden.",
      sectionSelector: "Berichtsabschnitt",
      openSource: "Quelldetails öffnen",
      insufficientEvidence: "Unzureichende verifizierte Evidenz",
    },
    aiDataQuality: {
      title: "Zu diesen Ergebnissen",
      description:
        "Ein kurzer Check, was zur Erstellung dieses Berichts verwendet wurde.",
      fields: {
        updated: "Aktualisiert",
        records: "Verwendete Unterlagen",
        sources: "Recherchequellen",
        missing: "Fehlende Informationen",
        confidence: "Konfidenz",
      },
      values: {
        unknown: "Unbekannt",
        recordsTemplate: "{count} Dokumente",
        sourcesTemplate: "{count} Quellen",
        missingNone: "Keine Hinweise",
        missingTemplate: "{count} Punkte",
      },
      warnings: {
        newerDataTitle: "Neue Informationen vorhanden",
        newerDataDescription:
          "Seit der Erstellung gibt es neuere Unterlagen. Bitte erneut ausführen.",
      },
      actions: {
        addRecords: "Mehr Unterlagen hinzufügen",
      },
      caveat:
        "Kein medizinischer Rat. KI kann Fehler machen. Nutzen Sie dies als Ausgangspunkt und bestätigen Sie es mit Ihrem Behandlungsteam.",
    },
    brand: {
      polarisIconAlt: "Polaris-Symbol",
      polarisWordmarkAlt: "Polaris-Wortmarke",
      google: "Google",
      github: "GitHub",
    },
    form: {
      name: "Name",
      email: "E-Mail",
      password: "Passwort",
      confirmPassword: "Passwort bestätigen",
      description: "Beschreibung",
    },
    search: {
      quickPlaceholder: "Schnellsuche…",
      recent: "Zuletzt",
    },
    commandPalette: {
      title: "Befehlspalette",
      description: "Nach einem Befehl zum Ausführen suchen…",
    },
    assistant: {
      breadcrumb: "Assistent",
      heroTitle: "Ihr persönlicher KI-Assistent",
      heroDescription:
        "Setzen Sie Ihre Gespräche fort, nutzen Sie hilfreiche Vorlagen und erhalten Sie Antworten, die genau auf Ihre Situation zugeschnitten sind.",
      sidebar: {
        title: "Unterhaltungen",
        description:
          "Kehren Sie zu früheren Gesprächen zurück oder beginnen Sie ein neues Thema.",
        newChatAria: "Neuen Chat starten",
        empty:
          "Noch keine Unterhaltungen. Starten Sie einen neuen Chat und entdecken Sie, wie die KI Sie unterstützen kann.",
      },
      header: {
        newConversation: "Neue Unterhaltung",
        updatedAgo: "Aktualisiert vor {distance}",
        readyFirstMessage: "Bereit für Ihre erste Frage",
        messagesCount: "{count} Nachrichten",
      },
      conversation: {
        emptyState: {
          title: "Noch keine Nachrichten",
          description:
            "Starten Sie eine Unterhaltung, um hier Nachrichten zu sehen",
        },
      },
      input: {
        placeholder:
          "Fragen Sie nach Zusammenfassungen, nächsten Schritten oder Hintergründen…",
        placeholderGeneric: "Was möchten Sie wissen?",
      },
      toasts: {
        sendFailed:
          "Die Nachricht konnte nicht gesendet werden. Bitte versuchen Sie es noch einmal.",
        selectConversation: "Bitte wählen Sie zuerst eine Unterhaltung aus.",
        waitStreaming: "Einen Moment bitte, die Antwort wird gerade erstellt.",
      },
      stats: {
        online: "Bereit",
        idle: "Inaktiv",
        prompts: "Fragen",
        responses: "Antworten",
        thisWeek: "Diese Woche",
        flagged: "Markiert",
        biomarkers: "Biomarker",
        latestDoc: "Neuestes Dokument:",
        untitled: "Unbenannt",
        nextEvent: "Nächster Termin:",
        onDate: "am",
      },
      empty: {
        title: "Wie kann ich Ihnen helfen?",
        description:
          "Ob Fragen zu Dokumenten, Vorbereitung auf Arzttermine oder Zusammenfassungen für Ihr Team – ich stehe Ihnen bei jedem Schritt zur Seite.",
        features: {
          documentAnalysis: "Dokumente analysieren",
          visitPreparation: "Termine vorbereiten",
          healthSummaries: "Gesundheits-Updates",
          biomarkerInsights: "Laborwerte verstehen",
        },
      },
      summaryCard: {
        title: "Assistentenzusammenfassung",
        online: "Online",
        idle: "Inaktiv",
        updated: "Aktualisiert {relative}",
        updatedFallback: "Gerade aktualisiert",
      },
      ui: {
        quickPrompts: "Schnell-Prompts",
        thinking: "Denkt nach…",
        thoughtShort: "Ein paar Sekunden nachgedacht",
        thoughtDuration: "{seconds} Sekunden nachgedacht",
        usedSourcesTemplate: "{count} Quellen verwendet",
        send: "Nachricht senden",
        previousBranch: "Vorheriger Zweig",
        nextBranch: "Nächster Zweig",
        branchPageTemplate: "{current} von {total}",
      },
      attachments: {
        addPhotosOrFiles: "Fotos oder Dateien hinzufügen",
        uploadFiles: "Dateien hochladen",
        imageLabel: "Bild",
        fileLabel: "Anhang",
        altFallback: "Anhang",
        removeAttachmentAria: "Anhang entfernen",
        errors: {
          accept: "Keine Dateien entsprechen den akzeptierten Typen.",
          maxFileSize: "Alle Dateien überschreiten die maximale Größe.",
          maxFiles: "Zu viele Dateien. Einige wurden nicht hinzugefügt.",
        },
      },
    },
  },
  publicUpload: {
    metaTitle: "Gesundheitsunterlagen hochladen",
    title: "Gesundheitsunterlagen hochladen",
    subtitle:
      "{caregiverName} hat Sie eingeladen, Unterlagen in Ihren Polaris-Behandlungsbereich hochzuladen. Dieser sichere Link läuft innerhalb von 24 Stunden ab und erlaubt eine einzige Übermittlung.",
    acceptedNotice: "Die Upload-Vereinbarung gilt nur für diese Übermittlung.",
    paymentRequired:
      "Die betreuende Person muss Credits hinzufügen, bevor diese Unterlagen verarbeitet werden können. Bitte kontaktieren Sie sie und versuchen Sie es später erneut.",
    unavailable: {
      title: "Dieser Upload-Link ist nicht verfügbar",
      message:
        "Der Link ist möglicherweise abgelaufen, wurde bereits verwendet, widerrufen oder falsch eingegeben. Bitte bitten Sie die betreuende Person um einen neuen Upload-Link.",
    },
    agreement: {
      title: "Upload-Vereinbarung",
      description:
        "Bitte lesen und akzeptieren Sie diese Vereinbarung, bevor Sie über diesen Link Dokumente hochladen.",
      checkboxLabel:
        "Ich bestätige, dass ich berechtigt bin, diese Dokumente einzureichen, und stimme zu, dass Polaris sie nur soweit erforderlich für den Behandlungsbereich dieses Patienten speichern und analysieren darf. Diese Vereinbarung gilt nur für diese Übermittlung und erlaubt keine Nutzung für Forschung oder Modellverbesserung.",
      requiredMessage:
        "Akzeptieren Sie die Upload-Vereinbarung, bevor Sie Dateien hinzufügen.",
    },
  },
  landing: {
    meta: {
      titleTemplate:
        "{app} | KI-Gesundheitsassistent für Patienten & Angehörige",
      description:
        "Stärken Sie Ihren Gesundheitsweg mit {app}. Behandlungsorientierung, Matching mit klinischen Studien, von Betreuungspersonen angestoßene Zweitmeinungen, vertiefte Recherche und Unterstützung durch ein molekulares Tumorboard.",
      keywords:
        "KI Gesundheit, Behandlungsorientierung, klinische Studien, Zweitmeinung, vertiefte Recherche, molekulares Tumorboard, medizinische Aktenverwaltung, Unterstützung für Betreuungspersonen, Polaris Health",
    },
    hero: {
      badge: "Alles Wissenswerte im Blick",
      title: "KI-gestützte individuelle klinische Analyse",
      highlight: "Ihre Entscheidungen, gestärkt durch unsere Unterstützung.",
      description:
        "Polaris hilft Patienten und Familien, Unterlagen zu ordnen, Behandlungsorientierung zu verstehen, klinische Studien zu finden und mit Betreuungspersonen zusammenzuarbeiten, die erweiterte Prüfungen wie Zweitmeinung, vertiefte Recherche und molekulares Tumorboard durchführen können.",
      primaryCta: "Jetzt starten",
      secondaryCta: "Mehr erfahren",
      trustBadges: [
        "Kostenlos starten",
        "Gratis-Credits bei Anmeldung",
        "Datenschutz- und Sicherheitskontrollen mit transparenten Optionen zur Datennutzung",
        "Freiwilliger Forschungsbeitrag (Vergütung möglich)",
      ],
    },
    patients: {
      badge: "Für Patienten & Angehörige",
      heading:
        "Beginnen Sie mit Werkzeugen, die Patienten direkt nutzen können.",
      description:
        "Patienten erhalten durch Behandlungsorientierung, Matching mit klinischen Studien und optionale Forschungsbeiträge einen klareren Weg. Erweiterte klinische Prüfwerkzeuge bleiben über eingeladene Betreuungspersonen verfügbar.",
      cta: "Starten Sie Ihre Reise",
      features: {
        aiCompanion: {
          title: "Behandlungsorientierung",
          description:
            "Gleichen Sie Ihre Unterlagen mit evidenzbasierten Leitlinienpfaden ab, sehen Sie, welche Informationen genutzt wurden, und verwandeln Sie das Ergebnis in Fragen für Ihr Behandlungsteam.",
        },
        supportTeam: {
          title: "Klinische Studien",
          description:
            "Finden Sie rekrutierende Studien, die für Diagnose, Biomarker, Standort und Behandlungshistorie relevant sein könnten, und prüfen Sie mit Ihrem Arzt den Screening-Ausblick sowie Kriterien, die das Studienzentrum bestätigen muss.",
        },
        documentHub: {
          title: "Forschungsbeitrag",
          description:
            "Entscheiden Sie sich aktiv dafür, de-identifizierte Daten mit genehmigten Forschungsprogrammen zu teilen, verwalten Sie Ihre Einwilligung und verfolgen Sie Vergütungen, wenn eine Kampagne verfügbar ist.",
        },
      },
    },
    caregivers: {
      badge: "Klinische Werkzeuge nur für Betreuungspersonen",
      heading:
        "Die Analyse für Betreuungspersonen verbindet den onkologischen Plan mit täglicher Unterstützung.",
      description:
        "Familienangehörige, unterstützende und professionelle Betreuungspersonen können den NCCN-Tumorleitlinienkontext zusammen mit unterstützenden Pflegehinweisen prüfen und daraus sicherere Fragen und Betreuungsaufgaben mit dem Patienten vorbereiten.",
      cta: "Einem Betreuungsteam beitreten",
      features: {
        guidelineAnalysis: {
          title: "Leitlinienanalyse für Betreuungspersonen",
          description:
            "Sehen Sie Diagnose, Stadium, Biomarker, Behandlungspfade und Zeitplan zusammen mit careguide-basierten Beobachtungslisten, Vorbereitungsschritten und Fragen für Betreuungspersonen.",
        },
        monitor: {
          title: "Zweitmeinung",
          description:
            "Prüfen Sie Patientenakte, Leitlinienkontext und aktuellen Behandlungsplan, um alternative Optionen, übersehene Details und Gesprächspunkte für das behandelnde Team zu identifizieren.",
        },
        coordinate: {
          title: "Vertiefte Recherche",
          description:
            "Führen Sie eine fokussierte Recherche zu einer klinischen Frage durch und erhalten Sie eine quellenbasierte Synthese, mit der Betreuungspersonen Termine oder Fachgespräche vorbereiten können.",
        },
        assistant: {
          title: "Molekulares Tumorboard",
          description:
            "Führen Sie Pathologie- und Genombefunde zu einer strukturierten Prüfung von Biomarkern, Therapien, Studien und Evidenz zusammen, die für den Fall relevant sein könnten.",
        },
        clinicalTrialMatching: {
          title: "Klinische Studienzuordnung",
          description:
            "Vergleichen Sie Diagnose, Biomarker, Standort und Behandlungsverlauf des Patienten mit rekrutierenden Studien und prüfen Sie mit dem Behandlungsteam klinische Relevanz, Screening-Ausblick und vom Studienzentrum zu bestätigende Kriterien.",
        },
      },
    },
    howItWorks: {
      heading: "Der Start ist ganz einfach",
      description:
        "Keine komplizierte Technik, keine Schulung. In wenigen Schritten sind Sie bereit.",
      steps: {
        create: {
          step: "1",
          title: "Konto erstellen",
          description:
            "Die Anmeldung dauert weniger als zwei Minuten, egal ob für Patienten oder Unterstützer.",
        },
        connect: {
          step: "2",
          title: "Vernetzen Sie Ihren Pflegekreis",
          description:
            "Patienten können Familie, Freunde oder Mitglieder des Betreuungsteams einladen, ihrem Kreis beizutreten. Mitglieder des Betreuungsteams nehmen einfach die Einladung an, um sich zu vernetzen.",
        },
        manage: {
          step: "3",
          title: "Ihren Gesundheitsweg gemeinsam verwalten",
          description:
            "Laden Sie Dokumente hoch, erfassen Sie Symptome, tauschen Sie sich sicher aus und erhalten Sie hilfreiche KI-gestützte Einblicke.",
        },
      },
    },
    cta: {
      heading: "Beginnen Sie noch heute, Ihren Versorgungsweg zu organisieren.",
      description:
        "Nutzen Sie Polaris, um Unterlagen zu ordnen, Fragen vorzubereiten und Informationen zu klinischen Studien zu sichten, die Sie mit Ihrem Behandlungsteam und den Studienzentren prüfen können.",
      primaryCta: "Kostenlos starten",
      secondaryCta: "Anmelden",
      footnote:
        "Kostenlos • Keine Kreditkarte erforderlich • Sie behalten die Kontrolle",
    },
    footer: {
      description:
        "Wir helfen Ihnen und Ihren Angehörigen, Gesundheitsinformationen zu ordnen, Fragen vorzubereiten und die Nachsorge mit Ihrem Behandlungsteam zu koordinieren.",
      product: {
        title: "Produkt",
        links: {
          patients: "Für Patienten & Familien",
          support: "Für Betreuungsteams",
          features: "Funktionen",
          pricing: "Preise",
        },
      },
      company: {
        title: "Unternehmen",
        links: {
          about: "Über uns",
          privacy: "Datenschutz",
          terms: "AGB",
          security: "Sicherheit",
        },
      },
      support: {
        title: "Hilfe",
        links: {
          help: "Hilfe-Center",
          contact: "Kontakt",
        },
      },
      legal:
        "© {year} {app}. Polaris ist ein Produkt von DPATH PTE. LTD., einem Unternehmen mit Sitz in Singapur. Alle Rechte vorbehalten. Dieser Dienst dient nur zur Information und ersetzt keine ärztliche Beratung, Diagnose oder Behandlung. Wenden Sie sich bei gesundheitlichen Fragen immer an qualifiziertes medizinisches Personal.",
    },
  },
  staticPages: {
    about: {
      meta: {
        title: "Über uns | {app}",
        description:
          "Erfahren Sie mehr über Polaris und unsere Mission, Patienten und Betreuungspersonen mit KI-gestützten Gesundheitsmanagement-Tools zu unterstützen.",
      },
      hero: {
        title: "Über Polaris",
        description:
          "Wir unterstützen Patienten und Betreuungspersonen dabei, den Weg durch das Gesundheitswesen mit Zuversicht zu meistern.",
      },
      mission: {
        title: "Unsere Mission",
        content:
          "Polaris wurde mit einer einfachen, aber wirkungsvollen Mission gegründet: Patienten und ihren Angehörigen zu helfen, die Kontrolle über ihren Gesundheitsweg zu übernehmen. Wir glauben, dass jeder Zugang zu Werkzeugen verdient, die das Verwalten von Gesundheitsinformationen einfacher, übersichtlicher und weniger überwältigend machen.",
      },
      story: {
        title: "Unsere Geschichte",
        content:
          "Entstanden aus persönlichen Erfahrungen mit der Navigation durch komplexe Gesundheitssysteme, wurde Polaris geschaffen, um die Lücke zwischen Patienten, Betreuungspersonen und medizinischem Fachpersonal zu schließen. Wir verstehen die Herausforderungen bei der Verwaltung medizinischer Unterlagen, der Koordination der Versorgung und dem Treffen fundierter Entscheidungen in schwierigen Zeiten.",
      },
      values: {
        title: "Unsere Werte",
        items: [
          {
            title: "Patientenzentriert",
            description:
              "Alles, was wir bauen, beginnt beim Patienten. Ihre Bedürfnisse, Ihre Privatsphäre und Ihr Wohlbefinden stehen im Mittelpunkt jeder Entscheidung, die wir treffen.",
          },
          {
            title: "Privatsphäre zuerst",
            description:
              "Ihre Gesundheitsdaten sind heilig. Wir setzen branchenführende Sicherheitsmaßnahmen ein und verkaufen oder teilen Ihre persönlichen Informationen niemals.",
          },
          {
            title: "Barrierefreie Innovation",
            description:
              "Wir nutzen modernste KI-Technologie, um komplexe Gesundheitsinformationen für jeden verständlich und nutzbar zu machen.",
          },
          {
            title: "Mitfühlende Unterstützung",
            description:
              "Wir wissen, dass das Gesundheitswesen überwältigend sein kann. Unsere Plattform wurde entwickelt, um Stress zu reduzieren und Klarheit zu schaffen, wenn Sie sie am meisten brauchen.",
          },
        ],
      },
      team: {
        title: "Unser Team",
        content:
          "Polaris wird von einem engagierten Team aus Fachleuten des Gesundheitswesens, Ingenieuren und Designern entwickelt, die die Leidenschaft teilen, Behandlungsergebnisse durch Technologie zu verbessern.",
      },
      cta: {
        title: "Begleiten Sie uns auf dem Weg",
        description:
          "Beginnen Sie noch heute, Ihre Gesundheitsinformationen mit Zuversicht zu verwalten.",
        button: "Kostenlos starten",
      },
    },
    contact: {
      meta: {
        title: "Kontakt | {app}",
        description:
          "Nehmen Sie Kontakt mit dem Polaris-Team auf. Wir helfen Ihnen gerne bei Fragen, Feedback und Support.",
      },
      hero: {
        title: "Kontakt",
        description:
          "Haben Sie Fragen oder Feedback? Wir freuen uns, von Ihnen zu hören.",
      },
      email: {
        title: "E-Mail-Support",
        description: "Für allgemeine Anfragen und Support",
        address: "support@polaris.dpath.ai",
      },
      security: {
        title: "Sicherheitsbedenken",
        description: "Sicherheitslücken melden",
        address: "security@polaris.dpath.ai",
      },
      response: {
        title: "Antwortzeit",
        description:
          "Wir antworten in der Regel innerhalb von 24–48 Geschäftsstunden auf Anfragen. Bei dringenden Angelegenheiten geben Sie dies bitte in der Betreffzeile an.",
      },
      company: {
        title: "Unternehmensinformationen",
        name: "DPATH PTE. LTD.",
        location: "Singapur",
      },
    },
    help: {
      meta: {
        title: "Hilfecenter | {app}",
        description:
          "Finden Sie Antworten auf häufige Fragen zur Nutzung von Polaris für die Verwaltung von Gesundheitsakten und die Koordination der Versorgung.",
      },
      hero: {
        title: "Hilfecenter",
        description:
          "Finden Sie Antworten auf häufige Fragen und erfahren Sie, wie Sie Polaris optimal nutzen.",
      },
      categories: {
        all: "Alle",
        gettingStarted: "Erste Schritte",
        documents: "Dokumente & Unterlagen",
        caregivers: "Betreuungspersonen",
        aiFeatures: "KI-Funktionen",
        privacy: "Datenschutz & Sicherheit",
        account: "Kontoverwaltung",
      },
      faqs: [
        {
          category: "gettingStarted",
          question: "Was ist Polaris?",
          answer:
            "Polaris ist eine Plattform für die Verwaltung der Gesundheitsversorgung, die Patienten und Betreuungspersonen dabei hilft, medizinische Unterlagen zu organisieren, die Pflege zu koordinieren und mithilfe von KI-Technologie Erkenntnisse aus Gesundheitsdokumenten zu gewinnen.",
        },
        {
          category: "gettingStarted",
          question: "Wie erstelle ich ein Konto?",
          answer:
            "Klicken Sie auf unserer Homepage auf 'Kostenlos starten' und melden Sie sich mit Ihrer E-Mail-Adresse oder Ihrem Google-Konto an. Sie müssen Ihre E-Mail-Adresse bestätigen und Ihr Profil vervollständigen, um loslegen zu können.",
        },
        {
          category: "gettingStarted",
          question: "Ist die Nutzung von Polaris kostenlos?",
          answer:
            "Polaris bietet eine kostenlose Version mit wesentlichen Funktionen an. Premium-Funktionen und zusätzliche KI-Analyse-Credits sind über unsere kostenpflichtigen Pläne verfügbar.",
        },
        {
          category: "documents",
          question: "Welche Arten von Dokumenten kann ich hochladen?",
          answer:
            "Sie können verschiedene medizinische Dokumente hochladen, darunter Laborergebnisse, Bildgebungsberichte, Pathologieberichte, klinische Notizen und mehr. Wir unterstützen PDF, Bilder (JPG, PNG) und gängige Dokumentformate.",
        },
        {
          category: "documents",
          question: "Wie verarbeitet Polaris meine Dokumente?",
          answer:
            "Unsere KI analysiert Ihre hochgeladenen Dokumente, um wichtige Informationen wie Biomarker, Diagnosen und Behandlungsdetails zu extrahieren. Diese Informationen werden für einen einfachen Zugriff in Ihrer Gesundheitszeitleiste organisiert.",
        },
        {
          category: "caregivers",
          question: "Wie lade ich Betreuungspersonen zu meinem Konto ein?",
          answer:
            "Gehen Sie zu Ihrem Dashboard, navigieren Sie zum Abschnitt Betreuungspersonen und klicken Sie auf 'Betreuungsperson einladen'. Geben Sie deren E-Mail-Adresse ein und wählen Sie deren Berechtigungsstufe aus. Diese erhalten eine Einladung, sich Ihrem Pflegeteam anzuschließen.",
        },
        {
          category: "caregivers",
          question: "Welche Berechtigungen kann ich Betreuungspersonen geben?",
          answer:
            "Sie können Nur-Lese-Zugriff (um Ihre Unterlagen zu sehen) oder Verwaltungszugriff (um Dokumente hochzuladen und Aufgaben zu verwalten) gewähren. Sie kontrollieren genau, was jede Betreuungsperson sehen und tun kann.",
        },
        {
          category: "aiFeatures",
          question: "Welche KI-Funktionen bietet Polaris?",
          answer:
            "Polaris nutzt KI, um Informationen aus Dokumenten zu extrahieren, klinische Leitlinien abzugleichen, relevante klinische Studien zu finden, Zweitmeinungen bereitzustellen und über unseren KI-Assistenten Fragen zu Ihren Gesundheitsakten zu beantworten.",
        },
        {
          category: "aiFeatures",
          question: "Wie genau ist die KI-Analyse?",
          answer:
            "Obwohl unsere KI sehr leistungsfähig ist, wurde sie entwickelt, um medizinisches Fachpersonal zu unterstützen – nicht um es zu ersetzen. Überprüfen Sie KI-generierte Erkenntnisse immer mit Ihrem Gesundheitsdienstleister und den medizinischen Originalunterlagen.",
        },
        {
          category: "privacy",
          question: "Wie werden meine Gesundheitsdaten geschützt?",
          answer:
            "Wir verwenden branchenführende Sicherheitsmaßnahmen, einschließlich Verschlüsselung im Ruhezustand und bei der Übertragung, rollenbasierte Zugriffskontrollen und umfassende Audit-Protokollierung. Ihre Daten werden niemals für Marketingzwecke verkauft oder weitergegeben.",
        },
        {
          category: "privacy",
          question: "Wer kann meine Gesundheitsinformationen sehen?",
          answer:
            "Nur Sie und die Betreuungspersonen, die Sie ausdrücklich einladen, können auf Ihre Gesundheitsinformationen zugreifen. Sie haben die volle Kontrolle über die Berechtigungen und können den Zugriff jederzeit widerrufen.",
        },
        {
          category: "account",
          question: "Wie lösche ich mein Konto?",
          answer:
            "Sie können Ihr Konto auf der Einstellungsseite löschen. Dadurch werden Ihre Daten dauerhaft aus unseren Systemen entfernt, vorbehaltlich etwaiger gesetzlicher Aufbewahrungspflichten.",
        },
        {
          category: "account",
          question: "Kann ich meine Daten exportieren?",
          answer:
            "Ja, Sie können Ihre Gesundheitsakten und Daten auf der Einstellungsseite exportieren. Wir unterstützen verschiedene Exportformate, um sicherzustellen, dass Sie immer Zugriff auf Ihre Informationen haben.",
        },
      ],
      contact: {
        title: "Noch Fragen?",
        description:
          "Wenn Sie die gesuchte Antwort nicht finden konnten, hilft Ihnen unser Support-Team gerne weiter.",
        button: "Support kontaktieren",
      },
    },
    features: {
      meta: {
        title: "Plattformfunktionen | {app}",
        description:
          "Entdecken Sie die fortschrittlichen Gesundheitsmanagement-Funktionen von Polaris, von der KI-gestützten Aktenextraktion bis zum Abgleich klinischer Studien.",
      },
      hero: {
        title: "Leistungsstarke Tools für eine bessere Gesundheit",
        description:
          "Polaris kombiniert modernste KI mit intuitivem Design, um Sie und Ihre Betreuungspersonen bei der Verwaltung aller Aspekte Ihrer Gesundheitsreise zu unterstützen.",
      },
      sections: [
        {
          id: "health-records",
          title: "Intelligente Gesundheitsakten",
          description:
            "Verwandeln Sie verstreute medizinische Dokumente in eine strukturierte, durchsuchbare Gesundheitshistorie.",
          items: [
            {
              title: "Smarte KI-Extraktion",
              description:
                "Extrahieren Sie Diagnosen, Behandlungen und Berichtsdaten automatisch aus PDFs und Bildern in strukturierte Felder zur Überprüfung.",
            },
            {
              title: "Biomarker-Tracking",
              description:
                "Visualisieren Sie Laborergebnisse im Zeitverlauf mit automatischer Einheitenstandardisierung und Kennzeichnung von Referenzbereichen.",
            },
            {
              title: "Einheitliche Zeitachse",
              description:
                "Sehen Sie Ihre gesamte Krankengeschichte in einer einzigen, chronologischen Ansicht, die aus Ihren Unterlagen rekonstruiert wurde.",
            },
          ],
        },
        {
          id: "ai-insights",
          title: "Klinische Entscheidungsunterstützung",
          description:
            "Nutzen Sie fortschrittliche KI, um Ihre Diagnose zu verstehen und Behandlungsoptionen zu erkunden.",
          items: [
            {
              title: "NCCN-Leitlinien-Abgleich",
              description:
                "Sehen Sie, wie Ihr Profil mit den Standardprotokollen des National Comprehensive Cancer Network übereinstimmt.",
            },
            {
              title: "Molekulares Tumorboard",
              description:
                "Tiefgehende Analyse von Pathologie- und Genomikberichten mit Google Search Grounding für neueste Forschungsergebnisse.",
            },
            {
              title: "KI-Zweitmeinung",
              description:
                "Erhalten Sie eine umfassende Überprüfung Ihrer Unterlagen, um übersehene Erkenntnisse oder alternative Optionen zu identifizieren.",
            },
          ],
        },
        {
          id: "collaboration",
          title: "Zusammenarbeit im Pflegeteam",
          description:
            "Bleiben Sie mit den Menschen in Verbindung, die auf Ihrer Gesundheitsreise am wichtigsten sind.",
          items: [
            {
              title: "Sicheres Messaging",
              description:
                "Unterhaltungen im Portal mit Ihrem autorisierten Behandlungskreis; E-Mail-Benachrichtigungen enthalten keine Nachrichteninhalte.",
            },
            {
              title: "Pflegekreis",
              description:
                "Laden Sie Familie und Freunde ein, um Unterlagen einzusehen, Aufgaben zu verwalten und die Pflege in Echtzeit zu koordinieren.",
            },
            {
              title: "Aufgabenkoordination",
              description:
                "Gemeinsame Medikamentenerinnerungen, Terminverfolgung und koordinierte Pflegepläne.",
            },
          ],
        },
        {
          id: "research",
          title: "Forschung & Studien",
          description:
            "Erhalten Sie Zugang zu den neuesten medizinischen Fortschritten und Möglichkeiten der klinischen Forschung.",
          items: [
            {
              title: "Studien-Matching",
              description:
                "Automatischer Abgleich mit ClinicalTrials.gov, um relevante Studien für Ihr Profil zu finden.",
            },
            {
              title: "Deep Search",
              description:
                "Agentenbasierte Forschungs-Workflows, die medizinische Literatur synthetisieren, um komplexe Gesundheitsfragen zu beantworten.",
            },
            {
              title: "Belohnungsprogramme",
              description:
                "Tragen Sie mit de-identifizierten Daten zur Forschung bei und verdienen Sie Belohnungen, während Sie den medizinischen Fortschritt unterstützen.",
            },
          ],
        },
      ],
      security: {
        title: "Sicherheit, der Sie vertrauen können",
        description:
          "Ihre Gesundheitsdaten sind sensibel, und wir behandeln sie mit den höchsten Sicherheitsstandards.",
        items: [
          {
            title: "KI-Verarbeitungskontrollen",
            description:
              "Die externe KI-Verarbeitung von Dokumenten ist deaktiviert, es sei denn, die Datenschutz- und Anbieterkontrollen wurden für die Bereitstellung ausdrücklich genehmigt.",
          },
          {
            title: "Verschlüsselung",
            description:
              "TLS schützt die Netzwerkübertragung; der Speicherschutz hängt von der konfigurierten Infrastruktur ab und muss für jede Bereitstellung geprüft werden.",
          },
          {
            title: "Audit-Logs",
            description:
              "Sicherheitsrelevante und unterstützte klinische Aktionen werden protokolliert; der Prüfungsumfang sollte für jeden bereitgestellten Workflow überprüft werden.",
          },
        ],
      },
      cta: {
        title: "Bereit, die Kontrolle zu übernehmen?",
        description:
          "Nutzen Sie Polaris, um Unterlagen zu ordnen und quellenbasierte Fragen für Ihr Behandlungsteam vorzubereiten.",
        button: "Jetzt starten",
      },
    },
    pricing: {
      meta: {
        title: "Preise | {app}",
        description:
          "Sehen Sie genau, wie viele Credits Polaris für Basis- und erweiterte KI-Funktionen berechnet.",
      },
      hero: {
        badge: "Credit-Preise",
        title: "Klare Credit-Kosten pro Funktion",
        description:
          "Wissen Sie vorab, was für Basis- oder erweiterte KI-Workflows berechnet wird.",
      },
      summary: {
        title: "Credit-Wert",
        pricePerCreditTemplate: "1 Credit = {price}",
        advancedRunTemplate: "{credits} Credits (erweiterter Lauf) = {price}",
        bullets: {
          cached: "Das Anzeigen gecachter Ergebnisse ist immer kostenlos",
          refund: "Volle Rückerstattung bei fehlgeschlagener Analyse",
          neverExpire: "Gekaufte Credits verfallen nie",
        },
      },
      labels: {
        credits: {
          singular: "1 Credit",
          pluralTemplate: "{count} Credits",
        },
        estimatedCostTemplate: "Geschätzte Kosten: {price} ({unit})",
      },
      tiers: {
        basic: {
          title: "Basisfunktionen",
          description:
            "Kern-Workflows zur Erfassung und Strukturierung Ihrer Unterlagen.",
          items: {
            documentUpload: {
              title: "Dokument-Upload und -Verarbeitung",
              description:
                "Wird einmal pro hochgeladenem Dokument mit KI-Extraktion berechnet.",
              unit: "pro Dokument",
            },
          },
        },
        advanced: {
          title: "Erweiterte Funktionen",
          description:
            "KI-Services mit mehr Kontext für Versorgung und Recherche.",
          items: {
            guidelineAnalysis: {
              title: "Leitlinienanalyse",
              description:
                "Führt eine Leitlinieninterpretation Ihrer aktuellen Daten aus.",
              unit: "pro Ausführung",
            },
            guidelineSuggestions: {
              title: "Leitlinienvorschläge",
              description:
                "Erzeugt KI-gestützte nächste Schritte für Ihr Profil.",
              unit: "pro Ausführung",
            },
            secondOpinion: {
              title: "Zweitmeinung",
              description:
                "Erstellt einen Zweitmeinungsbericht für Ihren aktuellen Behandlungsplan.",
              unit: "pro Bericht",
            },
            trialMatching: {
              title: "Studien-Matching oder Bewertung",
              description:
                "Findet passende Studien und bewertet einzelne Studien.",
              unit: "pro Ausführung",
            },
            deepSearch: {
              title: "Deep Search",
              description:
                "Mehrstufige medizinische Recherche über Unterlagen und Evidenz.",
              unit: "pro Bericht",
            },
            molecularTumorBoard: {
              title: "Molekulares Tumorboard",
              description:
                "Erstellt einen molekularpathologischen Interpretationsbericht.",
              unit: "pro Bericht",
            },
          },
        },
      },
      cta: {
        title: "Bereit für den Start?",
        description:
          "Erstellen Sie ein Konto, nutzen Sie zuerst Test-Credits und laden Sie später jederzeit nach.",
        primary: "Jetzt starten",
        secondary: "Support kontaktieren",
      },
    },
  },
  emails: {
    testSubjectTemplate: "Test: {subject}",
    testPlaceholder: "Beispiel",
    footerCopyright: "© 2025 Polaris. Alle Rechte vorbehalten.",
    verification: {
      subject: "Verifizieren Sie Ihr Polaris-Konto",
      heroTitle: "Willkommen bei Polaris",
      heroSubtitle: "Ihre Gesundheitsreise beginnt hier",
      heading: "E-Mail-Adresse bestätigen",
      greeting: "Hallo {name},",
      intro:
        "Vielen Dank für Ihre Anmeldung bei Polaris! Um Ihre Registrierung abzuschließen und mit der Verwaltung Ihrer Gesundheitsinformationen zu beginnen, bestätigen Sie bitte Ihre E-Mail-Adresse, indem Sie auf die Schaltfläche unten klicken.",
      action: "E-Mail-Adresse bestätigen",
      copyInstruction:
        "Oder kopieren Sie diesen Link und fügen Sie ihn in Ihren Browser ein:",
      expiryLabel: "Wichtig:",
      expiryDetail:
        "Dieser Bestätigungslink läuft aus Sicherheitsgründen in 24 Stunden ab.",
      ignore:
        "Wenn Sie kein Konto bei Polaris erstellt haben, ignorieren Sie bitte diese E-Mail.",
    },
    passwordReset: {
      subject: "Setzen Sie Ihr Polaris-Passwort zurück",
      heroTitle: "Passwort zurücksetzen",
      heroSubtitle: "Sichern Sie Ihr Konto",
      heading: "Ihr Passwort zurücksetzen",
      greeting: "Hallo {name},",
      intro:
        "Wir haben eine Anfrage zum Zurücksetzen Ihres Polaris-Passworts erhalten. Wenn Sie diese Anfrage gestellt haben, klicken Sie bitte auf die Schaltfläche unten, um ein neues Passwort zu erstellen.",
      action: "Passwort zurücksetzen",
      copyInstruction:
        "Oder kopieren Sie diesen Link und fügen Sie ihn in Ihren Browser ein:",
      expiryLabel: "Sicherheitshinweis:",
      expiryDetail:
        "Dieser Link zum Zurücksetzen des Passworts läuft zu Ihrem Schutz in 1 Stunde ab.",
      ignore:
        "Wenn Sie kein Zurücksetzen des Passworts angefordert haben, ignorieren Sie bitte diese E-Mail. Ihr Konto bleibt sicher.",
      supportNote:
        "Wenn Sie weitere Hilfe benötigen, wenden Sie sich bitte an unser Betreuungsteam.",
    },
    taskReminder: {
      common: {
        greeting: "Hallo {name},",
        labels: {
          task: "Aufgabe",
          due: "Fällig",
          priority: "Priorität",
          category: "Kategorie",
          notes: "Notizen",
          createdBy: "Erstellt von",
        },
        cta: "Aufgaben anzeigen",
        signature: "Mit freundlichen Grüßen,\nIhr Polaris Team",
      },
      created: {
        subject: "Neue Aufgabe: {title}",
        heading: "Neue Aufgabe hinzugefügt",
        intro: "Eine neue Aufgabe wurde hinzugefügt:",
        introWithCreator: "Eine neue Aufgabe wurde von {creator} hinzugefügt:",
        closing: "Sie können diese Aufgabe jederzeit einsehen und verwalten.",
      },
      dueSoon: {
        subject: "Erinnerung: {title} in 24 Stunden fällig",
        heading: "Aufgabe bald fällig",
        intro:
          "Dies ist eine Erinnerung, dass die folgende Aufgabe in 24 Stunden fällig ist:",
        closing:
          "Vergessen Sie nicht, diese Aufgabe vor Ablauf der Frist zu erledigen!",
      },
      dueUrgent: {
        subject: "Dringend: {title} in 1 Stunde fällig",
        heading: "Dringende Aufgabenerinnerung",
        intro: "Diese Aufgabe ist in 1 Stunde fällig:",
        closing: "Bitte erledigen Sie diese Aufgabe so schnell wie möglich!",
      },
    },
    templates: {
      appointment_reminder: {
        subject: "Terminerinnerung: {{title}} am {{date}}",
        html: "<div><h2>Terminerinnerung</h2><p>Hallo {{firstName}},</p><p>dies ist eine Erinnerung an Ihren anstehenden Termin.</p><p><strong>{{title}}</strong></p><p>Datum: {{date}}</p><p>Uhrzeit: {{time}}</p><p>Ort: {{location}}</p><p>Behandler: {{provider}}</p></div>",
        text: "Terminerinnerung\n\nHallo {{firstName}},\n\n{{title}}\nDatum: {{date}}\nUhrzeit: {{time}}\nOrt: {{location}}\nBehandler: {{provider}}",
      },
      document_uploaded: {
        subject: "Neues Dokument verfügbar: {{documentTitle}}",
        html: '<div><h2>Neues Dokument verfügbar</h2><p>Hallo {{firstName}},</p><p>{{documentTitle}} wurde zu Ihrer Krankenakte hinzugefügt.</p><p>Typ: {{documentType}}</p><p>Hochgeladen am: {{uploadDate}}</p><p>Hochgeladen von: {{uploadedBy}}</p><p><a href="{{loginUrl}}">Dokument anzeigen</a></p></div>',
        text: "Neues Dokument verfügbar\n\nHallo {{firstName}},\n\n{{documentTitle}}\nTyp: {{documentType}}\nHochgeladen am: {{uploadDate}}\nHochgeladen von: {{uploadedBy}}\nAnzeigen: {{loginUrl}}",
      },
      biomarker_alert: {
        subject: "Biomarker-Warnung: {{biomarkerName}} - {{value}} {{unit}}",
        html: '<div><h2>Biomarker-Warnung</h2><p>Hallo {{firstName}},</p><p>{{biomarkerName}}: {{value}} {{unit}}</p><p>Referenzbereich: {{normalRange}}</p><p>Testdatum: {{testDate}}</p><p>{{recommendation}}</p><p><a href="{{loginUrl}}">Ergebnisse anzeigen</a></p></div>',
        text: "Biomarker-Warnung\n\nHallo {{firstName}},\n\n{{biomarkerName}}: {{value}} {{unit}}\nReferenzbereich: {{normalRange}}\nTestdatum: {{testDate}}\n{{recommendation}}\nAnzeigen: {{loginUrl}}",
      },
      weekly_digest: {
        subject:
          "Ihre wöchentliche Gesundheitsübersicht – Woche vom {{weekOf}}",
        html: '<div><h2>Ihre wöchentliche Gesundheitsübersicht</h2><p>Hallo {{firstName}},</p><p>Überprüfen Sie Ihre Gesundheitsaktivitäten für die Woche vom {{weekOf}}.</p><p><a href="{{dashboardUrl}}">Vollständiges Dashboard anzeigen</a></p></div>',
        text: "Ihre wöchentliche Gesundheitsübersicht\n\nHallo {{firstName}},\n\nÜberprüfen Sie Ihre Gesundheitsaktivitäten für die Woche vom {{weekOf}}.\nDashboard: {{dashboardUrl}}",
      },
      message_received: {
        subject: "Neue sichere Nachricht in Polaris",
        html: '<div><p>In Polaris wartet eine neue sichere Nachricht auf Sie.</p><p><strong>Gesendet:</strong> {{sentTime}}</p><p>Zum Schutz der Privatsphäre ist der Nachrichteninhalt erst nach der Anmeldung verfügbar.</p><p><a href="{{messageUrl}}">Sichere Nachricht anzeigen</a></p><p>Mit freundlichen Grüßen,<br/>Ihr Polaris Team</p></div>',
        text: "In Polaris wartet eine neue sichere Nachricht auf Sie (gesendet {{sentTime}}).\nZum Schutz der Privatsphäre ist der Nachrichteninhalt erst nach der Anmeldung verfügbar.\nSichere Nachricht anzeigen: {{messageUrl}}\n\nMit freundlichen Grüßen,\nIhr Polaris Team",
      },
      caregiver_invitation_sent: {
        subject:
          "{{patientName}} hat Sie eingeladen, seinem Betreuungsteam beizutreten",
        html: '<div><p>Hallo {{caregiverName}},</p><p>{{patientName}} hat Sie eingeladen, seinem Betreuungsteam auf Polaris beizutreten.</p><p>Rolle: {{relationship}}</p><p>Einladung läuft ab am: {{expirationDate}}</p><p><a href="{{acceptInvitationUrl}}">Einladung annehmen</a></p><p>Mit freundlichen Grüßen,<br/>Ihr Polaris Team</p></div>',
        text: "Hallo {{caregiverName}},\n{{patientName}} hat Sie eingeladen, seinem Betreuungsteam beizutreten.\nRolle: {{relationship}}\nEinladung läuft ab am: {{expirationDate}}\nAnnehmen: {{acceptInvitationUrl}}\n\nMit freundlichen Grüßen,\nIhr Polaris Team",
      },
      caregiver_invitation_accepted: {
        subject: "{{caregiverName}} hat Ihre Einladung angenommen",
        html: '<div><p>Hallo {{patientName}},</p><p>{{caregiverName}} hat Ihre Einladung angenommen.</p><p>E-Mail: {{caregiverEmail}}</p><p>Beziehung: {{relationship}}</p><p><a href="{{caregiversUrl}}">Betreuungsteam verwalten</a></p><p>Mit freundlichen Grüßen,<br/>Ihr Polaris Team</p></div>',
        text: "Hallo {{patientName}},\n{{caregiverName}} hat Ihre Einladung angenommen.\nE-Mail: {{caregiverEmail}}\nBeziehung: {{relationship}}\nVerwalten: {{caregiversUrl}}\n\nMit freundlichen Grüßen,\nIhr Polaris Team",
      },
      caregiver_invitation_cancelled: {
        subject: "{{patientName}} hat Ihre Einladung zurückgezogen",
        html: "<div><p>Hallo {{caregiverName}},</p><p>{{patientName}} hat die Einladung an Sie, seinem Betreuungsteam beizutreten, zurückgezogen.</p><p>Wenn dies unerwartet scheint, wenden Sie sich bitte direkt an die Person.</p><p>Mit freundlichen Grüßen,<br/>Ihr Polaris Team</p></div>",
        text: "Hallo {{caregiverName}},\n{{patientName}} hat die Einladung an Sie, seinem Betreuungsteam beizutreten, zurückgezogen.\nWenn dies unerwartet scheint, wenden Sie sich bitte direkt an die Person.\n\nMit freundlichen Grüßen,\nIhr Polaris Team",
      },
      caregiver_invitation_resent: {
        subject:
          "Erinnerung: {{patientName}} hat Sie in sein Betreuungsteam eingeladen",
        html: '<div><p>Hallo {{caregiverName}},</p><p>Dies ist eine Erinnerung, dass {{patientName}} Sie in sein Betreuungsteam eingeladen hat.</p><p>Rolle: {{relationship}}</p><p>Einladung läuft ab am: {{newExpirationDate}}</p><p><a href="{{acceptInvitationUrl}}">Einladung annehmen</a></p><p>Mit freundlichen Grüßen,<br/>Ihr Polaris Team</p></div>',
        text: "Hallo {{caregiverName}},\nErinnerung: {{patientName}} hat Sie in sein Betreuungsteam eingeladen.\nRolle: {{relationship}}\nEinladung läuft ab am: {{newExpirationDate}}\nAnnehmen: {{acceptInvitationUrl}}\n\nMit freundlichen Grüßen,\nIhr Polaris Team",
      },
      caregiver_permission_updated: {
        subject: "Ihre Berechtigungen für {{patientName}} wurden aktualisiert",
        html: '<div><p>Hallo {{caregiverName}},</p><p>{{patientName}} hat Ihre Berechtigungen aktualisiert.</p><p>Vorher: {{previousPermission}}</p><p>Neu: {{newPermission}}</p><p><a href="{{supportWorkspaceUrl}}">Support-Arbeitsbereich öffnen</a></p><p>Mit freundlichen Grüßen,<br/>Ihr Polaris Team</p></div>',
        text: "Hallo {{caregiverName}},\n{{patientName}} hat Ihre Berechtigungen aktualisiert.\nVorher: {{previousPermission}}\nNeu: {{newPermission}}\nArbeitsbereich öffnen: {{supportWorkspaceUrl}}\n\nMit freundlichen Grüßen,\nIhr Polaris Team",
      },
      caregiver_access_revoked: {
        subject: "Ihr Zugriff auf {{patientName}} wurde widerrufen",
        html: "<div><p>Hallo {{caregiverName}},</p><p>{{patientName}} hat Ihren Zugriff auf seine Gesundheitsinformationen widerrufen.</p><p>Wenn dies unerwartet ist, wenden Sie sich bitte direkt an die Person.</p><p>Mit freundlichen Grüßen,<br/>Ihr Polaris Team</p></div>",
        text: "Hallo {{caregiverName}},\n{{patientName}} hat Ihren Zugriff auf seine Gesundheitsinformationen widerrufen.\nWenn dies unerwartet ist, wenden Sie sich bitte direkt an die Person.\n\nMit freundlichen Grüßen,\nIhr Polaris Team",
      },
      caregiver_manage_access_approved: {
        subject:
          "{{patientName}} hat Ihre Anfrage für Verwaltungszugriff genehmigt",
        html: '<div><p>Hallo {{caregiverName}},</p><p>{{patientName}} hat Ihre Anfrage für Verwaltungszugriff genehmigt. Sie können jetzt Dokumente, Nachrichten und Aufgaben verwalten.</p><p><a href="{{supportWorkspaceUrl}}">Support-Arbeitsbereich öffnen</a></p><p>Mit freundlichen Grüßen,<br/>Ihr Polaris Team</p></div>',
        text: "Hallo {{caregiverName}},\n{{patientName}} hat Ihre Anfrage für Verwaltungszugriff genehmigt. Sie können jetzt Dokumente, Nachrichten und Aufgaben verwalten.\nArbeitsbereich öffnen: {{supportWorkspaceUrl}}\n\nMit freundlichen Grüßen,\nIhr Polaris Team",
      },
      caregiver_manage_access_denied: {
        subject:
          "{{patientName}} hat Ihre Anfrage für Verwaltungszugriff abgelehnt",
        html: '<div><p>Hallo {{caregiverName}},</p><p>{{patientName}} hat Ihre Anfrage für Verwaltungszugriff abgelehnt. Sie haben weiterhin nur Lesezugriff.</p><p><a href="{{supportWorkspaceUrl}}">Support-Arbeitsbereich öffnen</a></p><p>Mit freundlichen Grüßen,<br/>Ihr Polaris Team</p></div>',
        text: "Hallo {{caregiverName}},\n{{patientName}} hat Ihre Anfrage für Verwaltungszugriff abgelehnt. Sie haben weiterhin nur Lesezugriff.\nArbeitsbereich öffnen: {{supportWorkspaceUrl}}\n\nMit freundlichen Grüßen,\nIhr Polaris Team",
      },
      manage_access_request_patient: {
        subject: "{{caregiverName}} hat Verwaltungszugriff angefordert",
        html: '<div><p>Hallo {{patientName}},</p><p>{{caregiverName}} ({{caregiverEmail}}) hat Zugriff auf Verwaltungsebene angefordert, um beim Sortieren von Dokumenten und Aufgaben zu helfen.</p><p><a href="{{dashboardUrl}}">Anfrage prüfen</a></p><p>Wenn Sie bereits geantwortet haben, können Sie diese E-Mail ignorieren.</p><p>Mit freundlichen Grüßen,<br/>Ihr Polaris Team</p></div>',
        text: "Hallo {{patientName}},\n{{caregiverName}} ({{caregiverEmail}}) hat Zugriff auf Verwaltungsebene angefordert, um beim Sortieren von Dokumenten und Aufgaben zu helfen.\nAnfrage prüfen: {{dashboardUrl}}\nWenn Sie bereits geantwortet haben, können Sie diese E-Mail ignorieren.\n\nMit freundlichen Grüßen,\nIhr Polaris Team",
      },
      manage_access_request_decision: {
        subject: "Ihre Anfrage für Verwaltungszugriff wurde {{decision}}",
        html: '<div><p>Hallo {{caregiverName}},</p><p>Ihre Anfrage für Verwaltungszugriff für {{patientName}} wurde {{decision}}.</p><p><a href="{{dashboardUrl}}">Arbeitsbereich öffnen</a></p><p>Mit freundlichen Grüßen,<br/>Ihr Polaris Team</p></div>',
        text: "Hallo {{caregiverName}},\nIhre Anfrage für Verwaltungszugriff für {{patientName}} wurde {{decision}}.\nArbeitsbereich öffnen: {{dashboardUrl}}\n\nMit freundlichen Grüßen,\nIhr Polaris Team",
      },
    },
  },
  auth: {
    common: {
      emailLabel: "E-Mail-Adresse",
      passwordLabel: "Passwort",
      nameLabel: "Vollständiger Name",
      newPasswordLabel: "Neues Passwort",
      confirmPasswordLabel: "Neues Passwort bestätigen",
      emailPlaceholder: "your.email@example.com",
      passwordPlaceholder: "Ihr Passwort eingeben",
      namePlaceholder: "Ihr vollständiger Name",
      forgotPasswordLink: "Passwort vergessen?",
      backToSignIn: "Zurück zur Anmeldung",
      orContinue: "Oder weiter mit",
      socialLoginWith: "Weiter mit {provider}",
      sessionExpired:
        "Ihre Sitzung ist aus Sicherheitsgründen abgelaufen. Bitte melden Sie sich erneut an.",
    },
    signIn: {
      title: "Willkommen zurück",
      description:
        "Melden Sie sich an, um dort weiterzumachen, wo Sie aufgehört haben.",
      button: "Anmelden",
      buttonLoading: "Anmeldung läuft…",
      noAccount: "Noch kein Konto?",
      noAccountCta: "Jetzt registrieren",
    },
    signUp: {
      title: "Konto erstellen",
      description:
        "Werden Sie Teil unserer Community für bessere Gesundheitsinformationen. Der Start ist kostenlos.",
      roleLegend: "In welcher Rolle melden Sie sich heute an?",
      roleHelper:
        "Dies hilft uns, Ihr Erlebnis zu personalisieren. „Pflegende und Begleitpersonen“ umfasst Familie, Freunde und alle, die bei der Betreuung und Pflege unterstützen.",
      roles: {
        patient: {
          label: "Ich bin Patient oder Angehöriger",
          description:
            "Ich begleite einen gesundheitlichen Weg für mich selbst oder eine nahestehende Person.",
        },
        caregiver_support: {
          label: "Ich gehöre zu einem Betreuungsteam",
          description:
            "Ich unterstütze jemanden und möchte bei der Pflege und Organisation helfen.",
        },
      },
      button: "Konto erstellen",
      buttonLoading: "Konto wird erstellt…",
      terms: {
        template:
          "Mit der Anmeldung stimmen Sie unseren {terms} und der {privacy} zu.",
        agreement:
          "Ich akzeptiere die {terms} und die {privacy} und bestätige den {medicalDisclaimer}.",
        termsLabel: "Nutzungsbedingungen",
        privacyLabel: "Datenschutzrichtlinie",
        medicalDisclaimerLabel: "Medizinischen Haftungsausschluss",
      },
      hasAccount: "Bereits registriert?",
      hasAccountCta: "Hier anmelden",
    },
    forgotPassword: {
      title: "Passwort vergessen?",
      description:
        "Kein Problem. Geben Sie Ihre E-Mail-Adresse ein und wir senden Ihnen einen Link zum Zurücksetzen.",
      placeholder: "Ihre E-Mail-Adresse",
      button: "Link anfordern",
      buttonLoading: "Wird gesendet…",
      successToast:
        "Link zum Zurücksetzen des Passworts wurde per E-Mail gesendet!",
    },
    resetPassword: {
      title: "Neues Passwort vergeben",
      description:
        "Bitte wählen Sie ein sicheres Passwort mit mindestens 8 Zeichen.",
      emailLabel: "E-Mail-Adresse",
      button: "Passwort ändern",
      buttonLoading: "Wird geändert…",
      successToast:
        "Passwort erfolgreich zurückgesetzt! Bitte melden Sie sich erneut an.",
    },
    betterError: {
      metaTitle: "Authentifizierungsfehler",
      title: "Authentifizierungsfehler",
      descriptionFallback:
        "Beim Verarbeiten Ihrer Anfrage ist ein Problem aufgetreten. Bitte versuchen Sie es erneut oder wenden Sie sich an den App-Inhaber, falls das Problem weiterhin besteht.",
      actions: {
        signIn: "Zur Anmeldung",
        goHome: "Zur Startseite",
      },
      errorCodeTemplate: "Fehlercode: {code}",
    },
    completeProfile: {
      titleTemplate:
        "Willkommen, {name}! Lassen Sie uns Ihr Profil einrichten.",
      title: "Willkommen! Lassen Sie uns Ihr Profil einrichten.",
      description:
        "Bitte ergänzen Sie noch ein paar Details, damit wir Ihr Profil einrichten können.",
      roleLegend: "Was ist Ihre primäre Rolle?",
      roleHelper:
        "Das hilft uns zu verstehen, wie Sie Polaris nutzen. Sie können dies später jederzeit ändern.",
      button: "Profil fertigstellen",
      buttonLoading: "Wird gespeichert…",
      errors: {
        agreementRequired:
          "Sie müssen den Nutzungsbedingungen und Datenschutzbestimmungen zustimmen.",
        saveFailed:
          "Ihre Rolle konnte noch nicht gespeichert werden. Bitte versuchen Sie es erneut.",
      },
    },
    errors: {
      invalidFormData: "Ungültige Formulardaten.",
      verifyEmailBeforeSignIn:
        "Bitte bestätigen Sie Ihre E-Mail-Adresse, bevor Sie sich anmelden.",
      resendEmail: "E-Mail erneut senden",
      signInFailed: "Anmeldung fehlgeschlagen.",
      invalidLoginMethod: "Ungültige Anmeldemethode.",
      unexpectedError: "Ein unerwarteter Fehler ist aufgetreten.",
      signUpSuccessful:
        "Registrierung erfolgreich! Bitte prüfen Sie Ihren Posteingang auf einen Bestätigungslink.",
      didntReceiveIt: "Nichts erhalten?",
    },
    pageTitles: {
      signIn: "Anmelden",
      signUp: "Registrieren",
    },
    resendVerification: {
      title: "Bestätigungs-E-Mail erneut senden",
      description:
        "Geben Sie Ihre E-Mail-Adresse ein, um einen neuen Bestätigungslink zu erhalten",
      emailLabel: "E-Mail-Adresse",
      emailPlaceholder: "email@example.com",
      submit: "Bestätigungs-E-Mail senden",
      submitting: "Wird gesendet…",
      tipsTitle: "Keine E-Mail erhalten?",
      tips: [
        "Prüfen Sie Ihren Spam- oder Junk-Ordner",
        "Stellen Sie sicher, dass Sie die richtige E-Mail-Adresse eingegeben haben",
        "Warten Sie ein paar Minuten, bis die E-Mail ankommt",
      ],
      alreadyVerified: "Bereits bestätigt?",
      signInCta: "Anmelden",
      success:
        "Bestätigungs-E-Mail gesendet! Bitte prüfen Sie Ihren Posteingang und Spam-Ordner.",
      invalidEmail: "Bitte geben Sie eine gültige E-Mail-Adresse ein",
      failedToSend:
        "Bestätigungs-E-Mail konnte nicht gesendet werden. Bitte versuchen Sie es erneut.",
    },
  },
  notFound: {
    title: "Nicht gefunden",
    message: "Seite nicht gefunden",
    content: "Nicht gefunden",
    detail:
      "Die gesuchte Seite existiert leider nicht oder wurde verschoben. Lassen Sie uns gemeinsam zur Startseite zurückkehren.",
    pageNotFoundDetail: "Die angeforderte Seite konnte nicht gefunden werden.",
  },
  errors: {
    unexpected: "Ein unerwarteter Fehler ist aufgetreten.",
    notFound404: "404 Nicht gefunden",
    error: "Fehler",
    generic: "Ein Fehler ist aufgetreten",
    operationFailed: "Vorgang fehlgeschlagen",
    serverConfiguration: "Serverkonfigurationsfehler. Bitte erneut versuchen.",
    boundary: {
      title: "Ups! Etwas ist schiefgelaufen",
      notFoundTitle: "Seite nicht gefunden.",
      unexpectedDetail:
        "Ein unerwarteter Fehler ist aufgetreten. Bitte versuchen Sie es erneut.",
      stackTrace: "Stacktrace",
    },
  },
  validation: {
    password: {
      required: "Passwort ist erforderlich.",
      minLength: "Das Passwort muss mindestens 8 Zeichen lang sein.",
      maxLength: "Das Passwort muss kürzer als 32 Zeichen sein.",
    },
    name: {
      required: "Name ist erforderlich.",
      minLength: "Der Name muss mindestens 3 Zeichen lang sein.",
    },
    adminName: {
      minLength: "Der Name muss mindestens 2 Zeichen lang sein.",
      maxLength: "Der Name darf höchstens 120 Zeichen lang sein.",
    },
    email: {
      required: "E-Mail ist erforderlich.",
      tooLong: "Die E-Mail-Adresse muss weniger als 190 Zeichen lang sein.",
      invalid: "Ungültige E-Mail-Adresse.",
    },
    token: {
      required: "Token ist erforderlich.",
    },
    agreement: {
      required: "Sie müssen den Nutzungsbedingungen zustimmen.",
    },
    auth: {
      invalidProvider: "Ungültiger Anmeldeanbieter angegeben.",
      passwordConfirmationMismatch:
        "Neues Passwort und Bestätigung stimmen nicht überein.",
    },
    todos: {
      titleRequired: "Aufgabentitel ist erforderlich.",
      titleMinLength: "Der Aufgabentitel muss mindestens 10 Zeichen lang sein.",
      titleMaxLength: "Der Aufgabentitel muss kürzer als 255 Zeichen sein.",
      patientIdRequired: "Eine gültige Patienten-ID ist erforderlich.",
      dueDateFuture: "Das Fälligkeitsdatum muss in der Zukunft liegen.",
    },
    patientInsights: {
      numberInvalid: "Bitte geben Sie eine gültige Zahl ein.",
      valueRequired: "Wert ist erforderlich.",
      unitRequired: "Für numerische Ergebnisse ist eine Einheit erforderlich.",
      valueTooLong: "Der Wert ist zu lang (max. 500 Zeichen).",
      observationDateRequired: "Beobachtungsdatum ist erforderlich.",
      dateInvalid: "Bitte geben Sie ein gültiges Datum ein.",
      biomarkerNameRequired: "Bitte geben Sie einen Biomarker-Namen ein.",
      biomarkerNameTooLong: "Der Biomarker-Name ist zu lang.",
      unitTooLong: "Die Einheit darf höchstens 24 Zeichen lang sein.",
      minCannotExceedMax: "Minimum darf nicht größer als Maximum sein.",
      categoryRequired: "Bitte wählen Sie eine Kategorie.",
      categoryTooLong: "Die Kategorie ist zu lang.",
      symptomTooLong: "Bitte halten Sie den Symptomnamen kurz.",
      severityInvalid: "Bitte wählen Sie einen Schweregrad.",
      noteTooLong: "Bitte halten Sie die Notiz unter 2000 Zeichen.",
      noteOrSymptomRequired:
        "Bitte fügen Sie eine Notiz oder ein Symptom hinzu.",
      idRequired: "ID ist erforderlich.",
      eventTypeInvalid: "Bitte wählen Sie einen gültigen Ereignistyp.",
      titleRequired: "Titel ist erforderlich.",
      titleTooLong: "Der Titel ist zu lang (max. 200 Zeichen).",
      descriptionTooLong: "Die Beschreibung ist zu lang (max. 1000 Zeichen).",
    },
    adminPatients: {
      patientNameRequired: "Patientenname ist erforderlich.",
      patientRequired: "Patient ist erforderlich.",
      patientIdRequired: "Patienten-ID ist erforderlich.",
      supportConnectionRequired: "Support-Verbindung ist erforderlich.",
      relationshipIdRequired: "Beziehungs-ID ist erforderlich.",
      keepUnder190: "Bitte unter 190 Zeichen bleiben.",
      languageTooLong: "Die Sprache darf höchstens 80 Zeichen lang sein.",
      dateFormatYyyyMmDd: "Bitte verwenden Sie das Format JJJJ-MM-TT.",
      permissionLevelRequired: "Bitte wählen Sie eine Berechtigungsstufe.",
      relationshipTooLong:
        "Die Beziehung darf höchstens 120 Zeichen lang sein.",
    },
    adminCaregivers: {
      caregiverNameRequired: "Name der Betreuungsperson ist erforderlich.",
      caregiverRequired: "Betreuungsperson ist erforderlich.",
      caregiverIdRequired: "ID der Betreuungsperson ist erforderlich.",
      connectionRequired: "Verbindung ist erforderlich.",
      relationshipIdRequired: "Verbindungs-ID ist erforderlich.",
      roleRequired: "Bitte wählen Sie eine Rolle.",
      permissionLevelRequired: "Bitte wählen Sie eine Berechtigungsstufe.",
      relationshipTooLong: "Beziehung darf maximal 120 Zeichen lang sein.",
    },
    adminUsers: {
      userIdRequired: "Benutzer-ID ist erforderlich.",
      amountRequired: "Betrag ist erforderlich.",
      amountInvalid: "Geben Sie eine ganze Zahl ein.",
      amountCannotBeZero: "Betrag darf nicht null sein.",
      amountTooLarge: "Betrag ist zu hoch.",
      reasonRequired: "Begründung ist erforderlich.",
      reasonTooLong: "Begründung darf maximal 190 Zeichen lang sein.",
    },
    file: {
      required: "Datei ist erforderlich.",
    },
  },
  todos: {
    title: "Aufgaben",
    addTask: "Aufgabe hinzufügen",
    viewAllTasks: "Alle Aufgaben anzeigen",
    createTaskTitle: "Neue Aufgabe erstellen",
    createTaskDescription:
      "Erstellen Sie eine neue Aufgabe mit Details, Priorität und Fälligkeit.",
    assignedPatientRequired:
      "Sie benötigen einen zugewiesenen Patienten, um Aufgaben zu erstellen.",
    summary: {
      caughtUp: "Alles erledigt.",
      pendingTemplate: "Offene Aufgaben: {pending}",
      pendingOverdueTemplate: "Offen: {pending} · Überfällig: {overdue}",
    },
    emptyState: {
      title: "Noch keine Aufgaben",
      description:
        "Fügen Sie eine Aufgabe hinzu, um Ihren Behandlungsplan zu verfolgen.",
    },
    noTasksFound: "Keine Aufgaben gefunden",
    noTasksFoundDetail:
      "Passen Sie die Filter an oder erstellen Sie eine neue Aufgabe.",
    filters: {
      allTasks: "Alle Aufgaben",
      overdue: "Überfällig",
      dueToday: "Heute fällig",
      thisWeek: "Diese Woche",
      completed: "Erledigt",
      allPriorities: "Alle Prioritäten",
      urgent: "Dringend",
      high: "Hoch",
      normal: "Normal",
      low: "Niedrig",
      allCategories: "Alle Kategorien",
      medication: "Medikamente",
      appointment: "Termin",
      exercise: "Bewegung",
      diet: "Ernährung",
      labWork: "Labor",
      other: "Sonstiges",
    },
    form: {
      patient: "Patient",
      selectPatient: "Patient auswählen",
      taskTitle: "Titel",
      taskTitlePlaceholder: "Aufgabenbeschreibung eingeben",
      priority: "Priorität",
      selectPriority: "Priorität wählen",
      category: "Kategorie",
      selectCategory: "Kategorie wählen",
      dueDate: "Fälligkeit (optional)",
      notes: "Notizen (optional)",
      notesPlaceholder: "Weitere Details oder Anweisungen hinzufügen",
      addTask: "Aufgabe hinzufügen",
      addingTask: "Wird hinzugefügt…",
    },
    item: {
      overdueBy: "Überfällig seit",
      due: "Fällig",
      overdueByTemplate: "Überfällig seit {distance}",
      dueToday: "Heute fällig",
      dueTemplate: "Fällig {distance}",
    },
    errors: {
      patientRequired: "Patient ist erforderlich.",
      todoNotFound: "Aufgabe nicht gefunden.",
      accessDenied: "Zugriff verweigert.",
    },
    apiErrors: {
      todoIdRequired: "Aufgaben-ID ist erforderlich.",
    },
  },
  userNav: deUserNav,
  admin: {
    nav: {
      dashboard: "Startseite",
      auditLog: "Prüfprotokoll",
      users: "Benutzer",
      patients: "Patienten",
      caregivers: "Betreuungspersonen",
      systemSettings: "Systemeinstellungen",
      operations: "Betrieb",
      roles: "Rollen",
      permissions: "Berechtigungen",
      settings: "Einstellungen",
      cache: "Cache",
    },
    operations: {
      activeJobs: "Aktive Aufträge",
      pendingDispatches: "Ausstehende Auftragszustellungen",
      failedJobs: "Fehlgeschlagene Aufträge",
      pendingEmails: "Ausstehende E-Mails",
      deadLetters: "Nicht zustellbare Nachrichten",
      activeRuns: "Aktive Läufe",
      releaseState: "Freigabestatus",
      unavailable: "Nicht verfügbar",
    },
    userMenu: {
      accountSettings: "Einstellungen",
      logout: "Abmelden",
      avatarAlt: "Profilbild",
    },
    cache: {
      description:
        "Verwalten und überwachen Sie die Leistung und den Speicher des LLM-Caches",
      actions: {
        refresh: "Aktualisieren",
        clearExpired: "Abgelaufene löschen",
        clearAll: "Alles löschen",
      },
      dialogs: {
        clearExpired: {
          title: "Abgelaufene Einträge löschen?",
          description:
            "Löscht Cache-Zeilen, deren Ablaufzeit überschritten ist.",
        },
        clearAll: {
          title: "Alle Cache-Einträge löschen?",
          description:
            "Entfernt alle LLM-Cache-Einträge. Dies kann Latenz und Kosten erhöhen, bis der Cache wieder aufgewärmt ist.",
        },
        clearNamespace: {
          title: "Namespace löschen?",
          descriptionTemplate:
            "Dies löscht alle Cache-Einträge in {namespace}.",
        },
      },
      metrics: {
        namespaces: "Namensräume",
        totalEntries: "Gesamteinträge",
        expiredEntries: "Abgelaufene Einträge",
        totalSize: "Gesamtgröße",
      },
      table: {
        title: "Cache-Namespaces",
        headers: {
          namespace: "Namensraum",
          entries: "Einträge",
          expired: "Abgelaufen",
          size: "Größe",
          lastUpdated: "Zuletzt aktualisiert",
          nextExpiry: "Nächster Ablauf",
          actions: "Aktionen",
        },
        empty: "Keine Cache-Einträge gefunden.",
      },
    },
    patients: {
      pageTitle: "Patienten",
      activeRecordsTemplate: {
        singular: "1 aktiver Datensatz.",
        pluralTemplate: "{count} aktive Datensätze.",
      },
      toasts: {
        deleted: "Patient entfernt.",
        deleteFailed: "Patient konnte nicht gelöscht werden.",
      },
      apiErrors: {
        "email-already-exists":
          "Es gibt bereits einen Benutzer mit dieser E-Mail-Adresse.",
        "email-already-in-use":
          "Ein anderer Benutzer verwendet diese E-Mail-Adresse bereits.",
        "patient-delete-failed":
          "Patient konnte nicht gelöscht werden. Bitte versuchen Sie es erneut oder kontaktieren Sie den Support.",
        "patient-load-failed":
          "Patientendaten konnten nicht geladen werden. Bitte versuchen Sie es erneut.",
        "patient-not-found": "Patient nicht gefunden.",
        "support-email-required":
          "E-Mail-Adresse der Betreuungsperson ist erforderlich.",
        "support-email-not-caregiver":
          "Diese E-Mail-Adresse gehört zu keinem Betreuerkonto.",
        "support-member-create-failed":
          "Betreuungsperson konnte nicht erstellt werden.",
        "support-connection-already-exists":
          "Diese Betreuungsperson hat bereits eine Verbindung.",
        "support-connection-load-failed":
          "Betreuungsverbindung konnte nicht geladen werden.",
        "support-connection-not-found": "Betreuungsverbindung nicht gefunden.",
      },
      detail: {
        joinedTemplate: "Beigetreten {relative}",
        lastUpdatedTemplate: "Zuletzt aktualisiert {relative}",
        supportTeamDescription:
          "Verwalten Sie den Zugriff und die Einladungen des Betreuungsteams.",
        supportTeamEmpty: "Noch keine Betreuungspersonen.",
        deleteRecord: "Patientendatensatz löschen",
      },
      create: {
        title: "Neuer Patient",
        description: "Neuen Patientendatensatz erstellen",
        addPatient: "Patient hinzufügen",
        fullName: "Vollständiger Name",
        email: "E-Mail",
        preferredName: "Bevorzugter Name",
        preferredLanguage: "Bevorzugte Sprache",
        primaryDiagnosis: "Hauptdiagnose",
        diagnosisStage: "Diagnosestadium",
        careFacility: "Einrichtung",
        oncologyLead: "Onkologie-Leitung",
        dateOfBirth: "Geburtsdatum",
        cancel: "Abbrechen",
        create: "Patient erstellen",
        creating: "Patient wird erstellt…",
        placeholders: {
          name: "Jordan Matthews",
          email: "patient@example.com",
          optional: "Optional",
        },
        toasts: {
          added: "Patient hinzugefügt.",
          saveFailed: "Patient konnte nicht gespeichert werden.",
        },
      },
      edit: {
        trigger: "Profil bearbeiten",
        title: "Patient bearbeiten",
        description:
          "Patientendaten aktualisieren. Änderungen sind für deren Betreuungspersonen sofort sichtbar.",
        save: "Änderungen speichern",
        saving: "Wird gespeichert…",
        toasts: {
          updated: "Patient aktualisiert.",
          updateFailed: "Patient konnte nicht aktualisiert werden.",
        },
      },
      table: {
        emptyMessage: "Noch keine Patienten.",
        notAvailable: "—",
        search: {
          placeholder: "Nach Name oder E-Mail suchen",
          ariaLabel: "Patienten suchen",
          clearFilterAriaLabel: "Filter löschen",
        },
        columns: {
          patient: "Patient",
          diagnosis: "Diagnose",
          supportTeam: "Betreuungspersonen",
          createdAt: "Erstellt",
          preferredTemplate: "Bevorzugt: {name}",
        },
        supportTeam: {
          activeTemplate: "Aktiv: {count}",
          pendingTemplate: "Ausstehend: {count}",
        },
        actions: {
          open: "Öffnen",
          remove: "Entfernen",
        },
        deleteDialog: {
          title: "Patientenakte löschen?",
          description:
            "Dadurch werden der Patient, seine Dokumente und Betreuungsverbindungen entfernt. Diese Aktion kann nicht rückgängig gemacht werden.",
          cancel: "Abbrechen",
          confirm: "Löschen",
        },
      },
      support: {
        table: {
          headers: {
            supportMember: "Betreuungsperson",
            relationship: "Beziehung",
            permissions: "Berechtigungen",
            status: "Status",
            invited: "Eingeladen",
            actions: "Aktionen",
          },
          fallbackSupportMember: "Betreuungsperson",
        },
        removeDialog: {
          title: "Betreuungsperson entfernen?",
          description:
            "Diese Person verliert sofort den Zugriff auf diesen Patienten.",
        },
        toasts: {
          removed: "Betreuungsperson entfernt.",
          removeFailed: "Betreuungsperson konnte nicht entfernt werden.",
        },
        add: {
          trigger: "Betreuungsperson hinzufügen",
          title: "Betreuungspersonen einladen",
          description:
            "Verbinden Sie Betreuungspersonen, Familienmitglieder oder Kliniker mit diesem Patienten.",
          fields: {
            relationship: "Beziehung (optional)",
            permissions: "Berechtigungen",
            status: "Status",
          },
          placeholders: {
            email: "support@example.com",
            relationship: "z. B. Schwester, Onkologe",
            accessLevel: "Stufe wählen",
            status: "Status wählen",
          },
          accessLevels: {
            view: "Nur Ansicht",
            edit: "Kann verwalten",
          },
          statuses: {
            pending: "Ausstehend",
            accepted: "Akzeptiert",
            revoked: "Widerrufen",
          },
          actions: {
            invite: "Betreuungsperson einladen",
            inviting: "Wird eingeladen…",
          },
          toasts: {
            added: "Betreuungsperson hinzugefügt.",
            addFailed: "Betreuungsperson konnte nicht hinzugefügt werden.",
          },
        },
        edit: {
          title: "Zugriff bearbeiten",
          descriptionTemplate:
            "Berechtigungen oder Status für {name} anpassen.",
          supportMemberFallback: "die Betreuungsperson",
          fields: {
            relationship: "Beziehung (optional)",
            permissions: "Berechtigungen",
            status: "Status",
          },
          placeholders: {
            relationship: "z. B. Schwester",
            accessLevel: "Stufe wählen",
            status: "Status wählen",
          },
          accessLevels: {
            view: "Nur Ansicht",
            edit: "Kann verwalten",
          },
          statuses: {
            pending: "Ausstehend",
            accepted: "Akzeptiert",
            revoked: "Widerrufen",
          },
          actions: {
            save: "Speichern",
            saving: "Wird gespeichert…",
          },
          toasts: {
            updated: "Betreuungsperson aktualisiert.",
            updateFailed: "Betreuungsperson konnte nicht aktualisiert werden.",
          },
        },
      },
    },
    caregivers: {
      pageTitle: "Betreuungspersonen",
      professional: "Professionell",
      professionalBadge: "Pro",
      notProfessional: "Nicht professionell",
      activeRecordsTemplate: {
        singular: "1 Betreuungsperson.",
        pluralTemplate: "{count} Betreuungspersonen.",
      },
      toasts: {
        deleted: "Betreuungsperson entfernt.",
        deleteFailed: "Betreuungsperson konnte nicht gelöscht werden.",
      },
      apiErrors: {
        "email-already-exists":
          "Ein Benutzer mit dieser E-Mail-Adresse existiert bereits.",
        "email-already-in-use":
          "Diese E-Mail-Adresse wird bereits von einem anderen Benutzer verwendet.",
        "invalid-role":
          "Bitte wählen Sie eine gültige Rolle für die Betreuungsperson.",
        "caregiver-delete-failed":
          "Betreuungsperson konnte nicht gelöscht werden. Bitte versuchen Sie es erneut oder kontaktieren Sie den Support.",
        "caregiver-load-failed":
          "Details der Betreuungsperson konnten nicht geladen werden. Bitte versuchen Sie es erneut.",
        "caregiver-not-found": "Betreuungsperson nicht gefunden.",
        "patient-email-required":
          "E-Mail-Adresse des Patienten ist erforderlich.",
        "patient-not-found": "Patient nicht gefunden.",
        "patient-email-not-patient":
          "Diese E-Mail-Adresse gehört zu einem Konto, das kein Patientenkonto ist.",
        "connection-already-exists":
          "Diese Betreuungsperson ist bereits mit diesem Patienten verbunden.",
        "connection-load-failed":
          "Die Patientenverbindung konnte nicht geladen werden.",
        "connection-not-found": "Patientenverbindung nicht gefunden.",
      },
      detail: {
        joinedTemplate: "Beigetreten {relative}",
        lastUpdatedTemplate: "Zuletzt aktualisiert {relative}",
        roleLabel: "Rolle",
        professionalLabel: "Mitgliedschaft",
        professionalGrantedByTemplate: "Gewährt von {name} am {date}",
        statusLabel: "Status",
        statusActive: "Aktiv",
        statusBanned: "Gesperrt",
        patientsDescription:
          "Verwalten Sie, auf welche Patienten diese Betreuungsperson zugreifen kann.",
        patientsEmpty: "Noch keine verbundenen Patienten.",
        deleteAccount: "Konto der Betreuungsperson löschen",
      },
      create: {
        title: "Neue Betreuungsperson",
        description: "Neues Konto für eine Betreuungsperson erstellen",
        addCaregiver: "Betreuungsperson hinzufügen",
        fullName: "Vollständiger Name",
        email: "E-Mail",
        role: "Rolle",
        create: "Betreuungsperson erstellen",
        creating: "Betreuungsperson wird erstellt…",
        placeholders: {
          name: "Alex Chen",
          email: "caregiver@example.com",
          role: "Rolle wählen",
        },
        toasts: {
          added: "Betreuungsperson hinzugefügt.",
          saveFailed: "Betreuungsperson konnte nicht gespeichert werden.",
        },
      },
      edit: {
        trigger: "Profil bearbeiten",
        title: "Betreuungsperson bearbeiten",
        description:
          "Details der Betreuungsperson aktualisieren. Änderungen gelten für alle verbundenen Patienten.",
        professionalMembership: "Professionelle Mitgliedschaft",
        professionalMembershipDescription:
          "Gewährt Zugriff auf exklusive Werkzeuge für Fachpersonen (HIS/EMR-Export und Patientenaufklärungsberichte).",
        save: "Änderungen speichern",
        saving: "Wird gespeichert…",
        toasts: {
          updated: "Betreuungsperson aktualisiert.",
          updateFailed: "Betreuungsperson konnte nicht aktualisiert werden.",
        },
      },
      table: {
        emptyMessage: "Noch keine Betreuungspersonen.",
        notAvailable: "—",
        search: {
          placeholder: "Nach Name oder E-Mail suchen",
          ariaLabel: "Betreuungspersonen suchen",
          clearFilterAriaLabel: "Filter löschen",
        },
        columns: {
          caregiver: "Betreuungsperson",
          professional: "Professionell",
          patients: "Patienten",
          createdAt: "Erstellt",
        },
        filters: {
          professional: "Professionell",
          professionalBadge: "Pro",
          notProfessional: "Nicht professionell",
        },
        patients: {
          activeTemplate: "Aktiv: {count}",
          pendingTemplate: "Ausstehend: {count}",
        },
        actions: {
          open: "Öffnen",
          remove: "Entfernen",
        },
        membershipDialog: {
          title: "Professionelle Mitgliedschaft widerrufen?",
          description:
            "Diese Betreuungsperson verliert den Zugriff auf professionelle Werkzeuge. Bereits vorhandene Patientendaten bleiben unverändert.",
          confirm: "Mitgliedschaft widerrufen",
        },
        deleteDialog: {
          title: "Konto der Betreuungsperson löschen?",
          description:
            "Dadurch werden die Betreuungsperson und ihre Patientenverbindungen entfernt. Diese Aktion kann nicht rückgängig gemacht werden.",
          cancel: "Abbrechen",
          confirm: "Löschen",
        },
      },
      patients: {
        table: {
          headers: {
            patient: "Patient",
            relationship: "Beziehung",
            permissions: "Berechtigungen",
            status: "Status",
            invited: "Eingeladen",
            actions: "Aktionen",
          },
        },
        removeDialog: {
          title: "Patientenverbindung entfernen?",
          description: "Der Zugriff auf diesen Patienten wird sofort entzogen.",
        },
        toasts: {
          removed: "Patientenverbindung entfernt.",
          removeFailed: "Verbindung konnte nicht entfernt werden.",
        },
        add: {
          trigger: "Patient hinzufügen",
          title: "Patient verbinden",
          description:
            "Geben Sie dieser Betreuungsperson Zugriff auf den Arbeitsbereich eines Patienten.",
          fields: {
            relationship: "Beziehung (optional)",
            permissions: "Berechtigungen",
            status: "Status",
          },
          placeholders: {
            email: "patient@example.com",
            relationship: "z. B. Primäre Betreuungsperson",
            accessLevel: "Stufe wählen",
            status: "Status wählen",
          },
          accessLevels: {
            view: "Nur Ansicht",
            edit: "Kann verwalten",
          },
          statuses: {
            pending: "Ausstehend",
            accepted: "Akzeptiert",
            revoked: "Widerrufen",
          },
          actions: {
            connect: "Patient verbinden",
            connecting: "Wird verbunden…",
          },
          toasts: {
            added: "Patient verbunden.",
            addFailed: "Patient konnte nicht verbunden werden.",
          },
        },
        edit: {
          title: "Zugriff bearbeiten",
          descriptionTemplate:
            "Berechtigungen oder Status für {name} anpassen.",
          fields: {
            relationship: "Beziehung (optional)",
            permissions: "Berechtigungen",
            status: "Status",
          },
          placeholders: {
            relationship: "z. B. Primäre Betreuungsperson",
            accessLevel: "Stufe wählen",
            status: "Status wählen",
          },
          accessLevels: {
            view: "Nur Ansicht",
            edit: "Kann verwalten",
          },
          statuses: {
            pending: "Ausstehend",
            accepted: "Akzeptiert",
            revoked: "Widerrufen",
          },
          actions: {
            save: "Speichern",
            saving: "Wird gespeichert…",
          },
          toasts: {
            updated: "Verbindung aktualisiert.",
            updateFailed: "Verbindung konnte nicht aktualisiert werden.",
          },
        },
      },
    },
    users: {
      table: {
        emptyMessage: "Keine Benutzer gefunden.",
        selection: {
          selectAllAria: "Alle auswählen",
          selectRowAria: "Zeile auswählen",
        },
        search: {
          placeholder: "Nach Name suchen",
          ariaLabel: "Nach Name suchen",
          clearFilterAriaLabel: "Filter löschen",
        },
        actions: {
          adjustCredits: "Guthaben anpassen",
        },
        columns: {
          user: "Benutzer",
          id: "ID",
          role: "Rolle",
          proxyOwner: "Proxy-Eigentümer",
          proxyStatus: "Proxy-Status",
          status: "Status",
          emailVerified: "E-Mail bestätigt",
          createdAt: "Erstellt am",
          credits: "Guthaben",
          rowActions: "Aktionen",
        },
        roles: {
          admin: "Administrator",
          user: "Benutzer",
        },
        status: {
          active: "Aktiv",
          banned: "Gesperrt",
        },
        proxy: {
          badge: "Proxy",
          ownerLabel: "Eigentümer",
          noOwner: "Kein Eigentümer",
          status: {
            proxy: "Proxy",
            regular: "Regulär",
          },
        },
        emailVerified: {
          verified: "Bestätigt",
          notVerified: "Nicht bestätigt",
        },
        reservedTemplate: "{count} reserviert",
        deleteDialog: {
          title: "Sind Sie absolut sicher?",
          descriptionTemplate:
            "Diese Aktion kann nicht rückgängig gemacht werden. Dadurch werden {count} ausgewählte Benutzer{suffix} dauerhaft gelöscht.",
          suffixPlural: "",
        },
      },
      credits: {
        dialog: {
          titleTemplate: "Guthaben für {name} anpassen",
          description:
            "Erworbenes Guthaben hinzufügen oder abziehen. Dies ändert nicht das kostenlose Testguthaben.",
          currentBalance: "Aktueller Kontostand",
          reservedTemplate: "{count} reserviert",
          amountLabel: "Anpassungsbetrag",
          amountHelper:
            "Verwenden Sie eine positive Zahl zum Hinzufügen oder eine negative Zahl zum Abziehen von Guthaben.",
          reasonLabel: "Begründung",
          reasonPlaceholder: "z. B. Kulanzguthaben wegen Ausfallzeit",
          submit: "Guthaben anpassen",
          submitting: "Wird angepasst…",
        },
        toasts: {
          updated: "Guthaben aktualisiert.",
          updateFailed: "Guthaben konnte nicht aktualisiert werden.",
        },
        apiErrors: {
          forbidden: "Zugriff verweigert",
          userNotFound: "Benutzer nicht gefunden.",
          insufficientBalance: "Nicht genügend Guthaben zum Abziehen.",
          unknown: "Ein Fehler ist aufgetreten.",
        },
      },
    },
    dashboard: {
      metaTitle: "Admin-Startseite",
      breadcrumb: "Startseite",
      greetingTemplate: "👋 Hallo, {name}",
      description:
        "Überwachen Sie den Plattformzugriff und regulierte F&E-Aktivitäten über einen zentralen Arbeitsbereich.",
      sectionNavigationLabel: "Dashboard-Bereiche",
      platformOverview: {
        title: "Plattformübersicht",
        description: "Konto- und Zugriffsstatus in Polaris.",
        totalAccounts: {
          title: "Konten insgesamt",
          helper: "Alle registrierten Polaris-Identitäten",
        },
        patientAccounts: {
          title: "Patientenkonten",
          helper: "Identitäten von Patienten und verwalteten Patienten",
        },
        caregiverAccounts: {
          title: "Betreuerkonten",
          helper: "Identitäten von Betreuern und klinischem Pflegepersonal",
        },
        restrictedAccounts: {
          title: "Eingeschränkte Konten",
          helper: "Konten, die eine Zugriffsüberprüfung erfordern",
        },
      },
      researchOperations: {
        title: "Forschungsaktivitäten",
        description:
          "Arbeitsaufkommen für Kampagnen, Einwilligungen, Exporte und Auszahlungen.",
      },
      metrics: {
        totalCampaigns: {
          title: "Kampagnen gesamt",
          helper: "Erfasste F&E-Beteiligungsprogramme",
        },
        activeConsents: {
          title: "Aktive Einwilligungen",
          helper: "Patienteneinwilligungen über alle Kampagnen hinweg",
        },
        pendingExports: {
          title: "Offene Exporte",
          helper: "Aufträge in Warteschlange oder in Bearbeitung",
        },
        pendingPayouts: {
          title: "Offene Auszahlungen",
          helper: "Buchungseinträge, die auf Zahlungsläufe warten",
        },
      },
      campaignManagement: {
        title: "Kampagnenverwaltung",
        description:
          "Status überwachen, Einwilligungen prüfen und Auszahlungen steuern.",
        headers: {
          campaign: "Kampagne",
          reward: "Vergütung",
          consents: "Einwilligungen",
          pending: "Offen",
          lastExport: "Letzter Export",
          status: "Status",
          actions: "Aktionen",
        },
        rewardTypeFallback: "Gutschein",
        consentsActive: "aktiv",
        consentsRevoked: "widerrufen",
        pendingExportsLabel: "Exporte",
        pendingRewardsLabel: "Vergütungen",
        lastExportEmpty: "Keine Exporte",
        statusSelectLabel: "Status wählen",
        statuses: {
          draft: "Entwurf",
          active: "Aktiv",
          paused: "Pausiert",
          archived: "Archiviert",
          completed: "Abgeschlossen",
        },
        queuePayouts: {
          idle: "Auszahlungen einreihen",
          pending: "Wird eingereiht…",
        },
      },
      recentConsents: {
        title: "Neueste Einwilligungen",
        description: "Patientenfreigaben prüfen und Exporte anstoßen.",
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
          pending: "Wird angefordert…",
        },
      },
      audit: {
        title: "Audit-Aktivitäten",
        description: "Zuletzt erfasste F&E-Beteiligungsereignisse",
        realtime: "Echtzeit",
        empty: "Keine Einträge vorhanden.",
        actorSystem: "System",
        viewFullLog: "Vollständiges Audit-Log anzeigen",
      },
      exportJobs: {
        title: "Export-Aufträge",
        description: "Kampagnenexporte in der Warteschlange und in Bearbeitung",
        empty: "Keine Exportaufträge gefunden.",
        requestedByTemplate: "Angefordert von {name}",
        created: "Erstellt",
        completed: "Abgeschlossen",
        notAvailable: "—",
        statuses: {
          pending: "Ausstehend",
          processing: "In Bearbeitung",
          completed: "Abgeschlossen",
          failed: "Fehlgeschlagen",
        },
        errors: {
          export_section_required:
            "Es muss mindestens ein Exportbereich ausgewählt werden.",
          consent_required:
            "Vor dem Exportieren von Kampagnendaten ist die Einwilligung des Patienten erforderlich.",
          unexpected_error: "Unerwarteter Fehler.",
        },
      },
      paymentBatches: {
        title: "Zahlungsläufe",
        description: "Zuletzt eingereichte Auszahlungen",
        empty: "Keine Zahlungsläufe vorhanden.",
        batchLabelTemplate: "Zahlungslauf {id}",
        itemCountTemplate: "{count} Posten",
        submitted: "Übermittelt",
        notes: "Notizen",
        noNotes: "—",
        statuses: {
          pending: "Ausstehend",
          processing: "In Bearbeitung",
          completed: "Abgeschlossen",
          failed: "Fehlgeschlagen",
        },
      },
      confirmations: {
        cancel: "Abbrechen",
        status: {
          title: "Kampagnenstatus ändern?",
          description:
            "Status von {campaign} in {status} ändern. Dies kann sich auf Registrierungen und nachgelagerte Abläufe auswirken.",
          confirm: "Status ändern",
        },
        payout: {
          title: "Kampagnenauszahlungen in die Warteschlange einreihen?",
          description:
            "Einen Zahlungslauf für {campaign} mit {count} ausstehenden Vergütungen erstellen.",
          confirm: "Auszahlungen einreihen",
        },
        export: {
          title: "Patientendatenexport anfordern?",
          description:
            "Exportieren Sie eingewilligte Dokumente, Biomarker und Verlaufsdaten für {patient} in {campaign}.",
          confirm: "Export anfordern",
        },
      },
      toasts: {
        statusUpdated: "Kampagnenstatus aktualisiert",
        statusUpdateFailed: "Status konnte nicht aktualisiert werden",
        payoutQueued: "Zahlungslauf eingereiht",
        payoutQueueFailed: "Auszahlung konnte nicht eingereiht werden",
        exportRequested: "Export angefordert",
        exportRequestFailed: "Export konnte nicht angefordert werden",
      },
      apiErrors: {
        forbidden: "Zugriff verweigert",
        missingIntent: "Vorgangstyp fehlt.",
        campaignReferenceMissing: "Kampagnenreferenz fehlt.",
        invalidCampaignStatus: "Ungültiger Kampagnenstatus.",
        campaignNotFound: "Kampagne nicht gefunden.",
        statusRequired: "Status ist erforderlich.",
        patientReferenceMissing: "Patientenreferenz fehlt.",
        patientConsentRequired:
          "Für diese Kampagne liegt keine aktive Einwilligung des Patienten vor.",
        noPendingRewards:
          "Für diese Kampagne sind keine ausstehenden Vergütungen verfügbar.",
        unsupportedIntent: "Nicht unterstützter Admin-Vorgangstyp.",
        internalServerError: "Interner Serverfehler.",
      },
    },
    auditLog: {
      metaTitle: "Audit-Log",
      breadcrumb: "Audit-Log",
      title: "Audit-Log",
      description:
        "Umfassendes Audit-Protokoll für Compliance- und Sicherheitsüberwachung",
      stats: {
        totalEntries: "Einträge gesamt",
        last24Hours: "Letzte 24 Stunden",
        uniqueActors: "Eindeutige Akteure",
        uniquePatients: "Eindeutige Patienten",
      },
      export: {
        title: "Export",
        fields: {
          format: "Format",
          actor: "Akteur",
          action: "Aktion",
          resourceType: "Ressourcentyp",
          startDate: "Startdatum",
          endDate: "Enddatum",
        },
        formats: {
          csv: "CSV",
          json: "JSON",
        },
        download: "Export herunterladen",
      },
      common: {
        allActors: "Alle Akteure",
        allActions: "Alle Aktionen",
        allResourceTypes: "Alle Typen",
      },
      filters: {
        title: "Filter",
        actor: "Akteur",
        action: "Aktion",
        resourceType: "Ressourcentyp",
        patientId: "Patienten-ID",
        patientIdPlaceholder: "Patienten-ID eingeben",
        clear: "Filter zurücksetzen",
      },
      entries: {
        titleTemplate: "Audit-Einträge ({total} insgesamt)",
        empty: "Keine Audit-Einträge entsprechen Ihren Filtern.",
        actorSystem: "System",
        patientTemplate: "Patient: {name} ({email})",
        resourceTemplate: "Ressource: {resourceId}",
        headers: {
          action: "Aktion",
          actor: "Akteur",
          patient: "Patient",
          resource: "Ressource",
          date: "Datum",
        },
      },
      relativeFallback: "kürzlich",
    },
  },
  supportWorkspace: {
    queue: {
      metaTitle: "Support-Arbeitsbereich",
      subtitle: {
        caughtUp: "Alles erledigt.",
        trackingTemplate:
          "Verfolgt {count} Patienten, die Aufmerksamkeit benötigen.",
      },
      welcomeTemplate: "Willkommen zurück, {name}",
      welcomeFallbackName: "Betreuungsteam",
      severities: {
        critical: "Kritisch",
        high: "Hohe Priorität",
        medium: "Mittlere Priorität",
        low: "Niedrige Priorität",
      },
      sla: {
        overdue: "SLA überfällig",
        due: "SLA fällig in {time}",
        remaining: "{time} verbleibend",
      },
      stats: {
        patientsInView: {
          label: "Patienten in Ansicht",
          help: "Entspricht Ihren Filtern",
        },
        highPriority: {
          label: "Hohe Priorität",
          help: "Hohe oder kritische Warnungen",
        },
        unreadMessages: {
          label: "Ungelesene Nachrichten",
          help: "Threads warten auf Sie",
        },
        pendingInvites: {
          label: "Ausstehende Einladungen",
          help: "Zugriffsänderungen nachverfolgen",
        },
      },
      controls: {
        title: "Queue-Steuerung",
        description:
          "Filter anpassen, Patienten suchen und Ansicht aktualisieren.",
        searchPlaceholder: "Patienten suchen",
        searchAriaLabel: "Patienten suchen",
        searchButton: "Suchen",
        sortAriaLabel: "Queue sortieren",
        sortPlaceholder: "Queue sortieren",
        sortOptions: {
          attention: "Standardreihenfolge",
          severity: "Höchster Schweregrad",
          unread: "Meiste ungelesene Elemente",
          name: "Name A–Z",
        },
        refresh: "Queue aktualisieren",
        refreshing: "Wird aktualisiert…",
        configureAlerts: "Warnungen konfigurieren",
      },
      filters: {
        labels: {
          all: "Alle",
          unread: "Ungelesen",
          high: "Hohe Priorität",
          "pending-invite": "Ausstehende Einladungen",
        },
        descriptions: {
          all: "Alle Patienten mit einem offenen Aufmerksamkeitssignal.",
          unread: "Patienten mit ungelesenen Support-Nachrichten.",
          high: "Nur Warnungen mit hohem/kritischem Schweregrad anzeigen.",
          "pending-invite":
            "Nicht angenommene Einladungen oder Zugriffsänderungen verfolgen.",
        },
      },
      empty: {
        title: "Keine Patienten benötigen Aufmerksamkeit",
        description:
          "Wenn neue Nachrichten, Aufgaben oder Dokumente eintreffen, erscheinen sie hier automatisch.",
      },
      pagination: {
        template: "Seite {page} von {totalPages} · {total} {unit}",
        unitSingular: "Patient",
        unitPlural: "Patienten",
        previous: "Zurück",
        next: "Weiter",
      },
      patientCard: {
        needsAttention: "Benötigt Aufmerksamkeit",
        counts: {
          messages: "Nachrichten",
          tasks: "Aufgaben",
          documents: "Dokumente",
        },
        openWorkspace: "Arbeitsbereich öffnen",
        openWorkspaceAria: "Arbeitsbereich für {name} öffnen",
      },
      attentionSummary: {
        unread_message: {
          label: "Ungelesene Nachricht",
          singular: "1 ungelesene Nachricht",
          pluralTemplate: "{count} ungelesene Nachrichten",
        },
        overdue_todo: {
          label: "Überfällige Aufgabe",
          singular: "1 überfällige Aufgabe",
          pluralTemplate: "{count} überfällige Aufgaben",
        },
        due_soon_todo: {
          label: "Aufgabe bald fällig",
          singular: "1 Aufgabe bald fällig",
          pluralTemplate: "{count} Aufgaben bald fällig",
        },
        new_document: {
          label: "Neues Dokument",
          singular: "1 neues Dokument",
          pluralTemplate: "{count} neue Dokumente",
        },
        manual_review: {
          label: "Manuelle Prüfung",
        },
        pending_invite: {
          label: "Ausstehende Einladung",
        },
        guideline_alert: {
          label: "Hinweis zur Leitlinien-Interpretation",
        },
        compliance_audit: {
          label: "Compliance-Audit",
        },
      },
      attentionReasons: {
        unread_message: "Ungelesene Nachricht",
        overdue_todo: "Überfällige Aufgabe",
        due_soon_todo: "Aufgabe bald fällig",
        new_document: "Neues Dokument",
        manual_review: "Manuelle Prüfung",
        pending_invite: "Ausstehende Einladung",
        guideline_alert: "Hinweis zur Leitlinien-Interpretation",
        compliance_audit: "Compliance-Audit",
      },
      attentionReasonDescriptions: {
        unread_message:
          "Ein Patient oder Betreuer hat eine neue Nachricht gesendet, die noch nicht bestätigt wurde.",
        overdue_todo:
          "Eine diesem Patienten zugewiesene Unterstützungsaufgabe ist überfällig.",
        due_soon_todo:
          "Eine Aufgabe nähert sich innerhalb von 48 Stunden ihrem Fälligkeitsdatum.",
        new_document:
          "Ein kürzlich hochgeladenes Dokument erfordert eine Prüfung oder eine Freigabe der Extraktion.",
        manual_review:
          "Ein Administrator oder ein automatisierter Prozess hat diesen Patienten zur manuellen Prüfung markiert.",
        pending_invite:
          "Eine Einladung wurde nicht angenommen und nähert sich dem Ablauf.",
        guideline_alert:
          "Ergebnisse aus Leitlinien oder einer Zweitmeinung erfordern Aufmerksamkeit.",
        compliance_audit:
          "Compliance oder Sicherheit hat ungewöhnliche Aktivitäten gemeldet, die untersucht werden müssen.",
      },
    },
    layout: {
      metaTitle: "Patienten-Arbeitsbereich",
      backToPatients: "Zurück zu Patienten",
      overviewDescription:
        "Arbeitsbereichs-Überblick und Kollaborationsbereich für diesen Patienten.",
      fallbackPatientName: "Patient",
      idLabelTemplate: "ID · {id}",
      preferredNameLabel: "Bevorzugter Name",
      preferredNameFallback: "Nicht gesetzt",
      signedInAsLabel: "Angemeldet als",
      signedInAsFallback: "Betreuungsteam",
      primaryDiagnosisLabel: "Hauptdiagnose",
      primaryDiagnosisFallback: "Nicht erfasst",
      contextPrompt: "Benötigen Sie mehr Kontext?",
      manageSupportTeam: "Betreuungsteam verwalten",
      shortcuts: {
        title: "Arbeitsbereichs-Verknüpfungen",
        description: "Schnell zu häufig genutzten Tabs und Tools springen.",
      },
      categories: {
        overview: "Übersicht",
        care: "Pflegekoordination",
        clinical: "Klinische Analyse",
        aiTools: "KI-Tools",
        settings: "Einstellungen",
        navigation: "Arbeitsbereichsmenü",
        patientWorkspace: "Patienten-Arbeitsbereich",
      },
      tabs: {
        summary: "Übersicht",
        documents: "Dokumente",
        messages: "Nachrichten",
        tasks: "Aufgaben",
        access: "Zugriff",
        "research-contribution": "Forschungsbeitrag",
        guidelines: "Leitlinien-Interpretationen",
        trials: "Klinische Studien",
        biomarkers: "Biomarker",
        timeline: "Verlauf",
        assistant: "KI-Assistent",
        "self-reports": "Selbstberichte",
        "deep-search": "Recherche",
        "second-opinion": "Zweitmeinung",
        "molecular-tumor-board": "Molekularpathologische Interpretationen",
      },
    },
    molecularTumorBoard: {
      cardTitle: "Molekularpathologische Interpretationen",
      cardDescription:
        "Überprüfen Sie die molekularpathologischen Interpretationen des Patienten.",
      viewOnlyTitle: "Nur Lesezugriff",
      viewOnlyDescription:
        "Sie haben nur Lesezugriff auf die molekularpathologischen Interpretationen dieses Patienten. Sie können keine Berichte erstellen oder aktualisieren.",
      sourcesTitle: "Erforderliche Berichte",
      sourcesDescription:
        "Diese Berichte müssen verfügbar (und extrahiert) sein, bevor eine Interpretation erstellt werden kann.",
      historyTitle: "Verlauf",
      historyDescription: "Frühere molekularpathologische Interpretationen.",
      empty: "Noch keine molekularpathologischen Interpretationen vorhanden.",
      reportTitle: "Bericht",
      reportDescription:
        "Status und generierte Interpretation der neuesten molekularpathologischen Analyse anzeigen.",
    },
    assistant: {
      bannerTitle:
        "KI-Assistenten-Konversationen des Patienten (Nur Lesezugriff)",
      bannerDescription:
        "Sie sehen den Gesprächsverlauf des Patienten mit dem KI-Assistenten. Betreuungspersonen können keine Nachrichten im Namen des Patienten senden.",
      cardTitle: "KI-Assistent",
      cardDescription:
        "Konversationen des Patienten mit dem KI-Assistenten ansehen.",
      empty:
        "Der Patient hat noch keine Gespräche mit dem KI-Assistenten geführt.",
      sidebarTitle: "Konversationen",
      threadFallbackTitle: "Unbenanntes Gespräch",
      startedTemplate: "Gestartet {distance}",
      selectThread: "Wählen Sie eine Konversation aus",
      noMessages: "Keine Nachrichten in diesem Verlauf.",
      readOnlyNote:
        "Dies ist eine schreibgeschützte Ansicht der Konversation des Patienten. Betreuungspersonen können in diesem Verlauf keine Nachrichten senden.",
    },
    messages: {
      noThreadTitle: "Nachrichtenverlauf",
      noThreadDescription:
        "Für diesen Patienten existiert noch kein Nachrichtenverlauf. Der Verlauf wird erstellt, wenn Sie Ihre erste Nachricht senden.",
      conversationTitleTemplate: "Unterhaltung mit {name}",
      unreadBadgeTemplate: "{count} ungelesen",
      emptyState: "Keine Nachrichten. Schreiben Sie unten die erste Nachricht.",
      senderLabels: {
        patient: "Patient",
        you: "Sie",
      },
      statusLabels: {
        sending: "Wird gesendet",
        read: "Gelesen",
        sent: "Gesendet",
        delivered: "Zugestellt",
      },
      statusAriaTemplate: "Nachricht {status}",
      errors: {
        "patient-id-required": "Patienten-ID ist erforderlich.",
        "invalid-request": "Ungültige Anfrage",
        "content-required": "Nachricht darf nicht leer sein",
        "send-failed": "Nachricht konnte nicht gesendet werden",
        "invalid-action": "Ungültige Aktion",
        "manage-required":
          "Unzureichende Berechtigungen. Verwaltungszugriff erforderlich.",
      },
      selectThreadPrompt: "Bitte wählen Sie eine Konversation aus",
      quickRepliesLabel: "Schnellantworten:",
      quickRepliesPlaceholder: "Vorlage wählen",
      textareaPlaceholder: "Ihre Nachricht…",
      send: "Senden",
      sending: "Wird gesendet…",
      cannedResponses: {
        followUp: {
          label: "Nachfrage",
          content:
            "Hallo, ich habe gesehen, dass hier noch etwas offen ist. Können Sie mir dazu mehr Details geben?",
        },
        documentsReviewed: {
          label: "Dokumente geprüft",
          content:
            "Ich habe die Dokumente durchgesehen, alles sieht gut aus. Geben Sie Bescheid, wenn Sie Fragen haben.",
        },
        appointmentReminder: {
          label: "Terminerinnerung",
          content:
            "Kurze Erinnerung an den kommenden Termin. Können Sie die Teilnahme bestätigen?",
        },
        thankYou: {
          label: "Danke",
          content:
            "Danke für die Informationen. Ich schaue es mir an und melde mich bald.",
        },
      },
      formatRelativeFallbacks: {
        unknown: "unbekannt",
        recently: "kürzlich",
      },
      threadStartedTemplate: "Gestartet {distance}",
      noConversationSelected: "Bitte wählen Sie eine Konversation aus",
    },
    guidelines: {
      viewOnlyTitle: "Nur Lesezugriff",
      viewOnlyDescription:
        "Sie haben nur Lesezugriff auf die Leitlinien-Interpretationen dieses Patienten. Sie können keine neuen Analysen starten oder Leitlinien-Interpretationen auswählen.",
      cardTitle: "NCCN-Leitlinien-Interpretationsanalyse",
      cardDescription:
        "Analyse der Leitlinien-Interpretation des Patienten basierend auf den NCCN Clinical Practice Guidelines ansehen.",
      languageToggle: {
        legend: "Anzeigesprache",
        modes: {
          patient: "Patientensprache",
          my: "Meine Sprache",
        },
        translating: "Wird übersetzt…",
        automatedNotice:
          "Automatische Übersetzung – ungeprüft. Vor Entscheidungen mit dem Originalbericht in der Patientensprache abgleichen.",
        errors: {
          translationFailed:
            "Bericht konnte nicht übersetzt werden. Bitte erneut versuchen.",
        },
      },
      noReport: "Keine vollständigen Berichtsdaten verfügbar.",
      generatedTemplate: "Erstellt {time}",
      unknownTime: "unbekannt",
      caregiverReport: {
        summaryTitle: "Kurzübersicht für Betreuungspersonen",
        readinessTemplate: "Bereitschaft {score}%",
        tumorGuidelineTitle: "NCCN-Tumorleitlinienanalyse",
        tumorGuidelineDescription:
          "Diagnose, Staging, Biomarker, Behandlungswege und Zeitplan prüfen, damit die Unterstützung zur onkologischen Planung passt.",
        clarifyTitle: "Klären, bevor die Betreuung schwieriger wird",
        clarifyWithCareTeam: "Mit dem Behandlungsteam klären",
        watchlistTitle: "Beobachtungsliste und Eskalation",
        watchNow: "Jetzt beobachten",
        trackOverTime: "Im Verlauf verfolgen",
        longerTermConcern: "Längerfristiges Anliegen",
        watchlistEmpty:
          "Es wurde keine spezifische Beobachtungsliste erstellt. Besprechen Sie den Betreuungsplan mit dem Onkologieteam, bevor Sie davon ausgehen, dass keine Überwachung nötig ist.",
        careCadenceTitle: "Betreuungsrhythmus und Behandlungszeitplan",
        cadenceEmpty:
          "Es wurde kein Rhythmus erstellt. Fragen Sie das Behandlungsteam, was vor Terminen, nach der Behandlung und bei Symptomänderungen zu beobachten ist.",
        coordinationTitle: "Vorbereitungs- und Koordinationsplan",
        coordinationEmpty:
          "Es wurden keine Vorbereitungsschritte erstellt. Fragen Sie das Onkologieteam, was vor dem nächsten Termin oder der nächsten Behandlung organisiert werden muss.",
        tasks: "Aufgaben",
        cautions: "Vorsichtshinweise",
        whyItMatters: "Warum das wichtig ist",
        preparationSteps: "Vorbereitungsschritte",
        questionsTitle: "Fragen an das Behandlungsteam",
        supportTitle: "Unterstützung für Betreuungspersonen",
        nutritionTitle: "Ernährung und Wohlbefinden",
        supportActions: "Unterstützende Maßnahmen",
        stressTitle: "Stress und Ersatzunterstützung",
      },
      toasts: {
        analysisStarted: "Analyse der Leitlinien-Interpretation gestartet.",
      },
      emptyState: {
        noGuidelineSelected: "Noch keine Leitlinien-Interpretation ausgewählt.",
        selectGuidelineButton: "Leitlinien-Interpretation auswählen",
        noAnalysisYet:
          "Für diese Leitlinien-Interpretation ist noch keine Analyse verfügbar.",
        runAnalysisButton: "Analyse starten",
      },
      selectorDialog: {
        title: "Leitlinien-Interpretation auswählen",
        description:
          "Wählen Sie eine Leitlinien-Interpretation aus, um die Analyse durchzuführen.",
      },
    },
    timeline: {
      cardTitle: "Gesundheitsverlauf des Patienten",
      cardDescription:
        "Gesundheitsereignisse und Meilensteine im Zeitverlauf ansehen.",
      viewOnly: {
        title: "Nur Lesezugriff",
        description:
          "Sie haben nur Lesezugriff auf den Verlauf dieses Patienten. Sie können keine Ereignisse hinzufügen oder ändern.",
      },
      filters: {
        eventTypeLabel: "Ereignistyp",
        viewLabel: "Ansicht",
      },
      empty: "Keine Verlaufseinträge für diesen Patienten gefunden.",
      mockEvents: {
        initialConsultation: {
          title: "Erstberatung",
          description:
            "Erstes Gespräch zur Besprechung von Symptomen und Krankengeschichte",
        },
        bloodWorkResults: {
          title: "Blutuntersuchungsergebnisse",
          description: "Großes Blutbild und Stoffwechselpanel abgeschlossen",
        },
        mriScan: {
          title: "MRT-Untersuchung",
          description: "MRT zur Beurteilung von Gelenkschäden durchgeführt",
        },
        treatmentPlanStarted: {
          title: "Behandlungsplan gestartet",
          description: "Physiotherapie und Medikamentenplan begonnen",
        },
        progressReview: {
          title: "Verlaufskontrolle",
          description: "Monatlicher Check-up zur Überwachung des Fortschritts",
        },
        biomarkerUpdate: {
          title: "Biomarker-Update",
          description: "Entzündungsmarker zeigen Verbesserung",
        },
        medicalDocumentUpload: {
          title: "Medizinisches Dokument hochgeladen",
          description: "Überweisungsbericht eines Facharztes hochgeladen",
        },
        medicationInteractionAlert: {
          title: "Warnung: Arzneimittelinteraktion",
          description:
            "Mögliche Wechselwirkung zwischen aktuellen Medikamenten erkannt",
        },
        followUpAppointment: {
          title: "Nachsorgetermin",
          description: "Quartalsweise Kontrolle beim Hausarzt",
        },
        newPrescription: {
          title: "Neues Rezept",
          description: "Aktualisiertes Medikamentenrezept",
        },
      },
    },
    biomarkers: {
      cardTitle: "Biomarker des Patienten",
      cardDescription:
        "Laborwerte und Biomarker im Zeitverlauf verfolgen und überwachen.",
      viewOnlyTitle: "Nur Lesezugriff",
      viewOnlyDescription:
        "Sie haben nur Lesezugriff auf die Biomarker dieses Patienten. Sie können keine neuen Werte hinzufügen.",
      empty: "Keine Biomarker-Werte für diesen Patienten gefunden.",
      recentReadings: "Neueste Werte",
      trends: "Trends",
      trendsPanel: {
        empty: "Noch keine Biomarker-Trends verfügbar.",
        descriptionFallback: "Keine Beschreibung verfügbar.",
      },
      metrics: {
        trackedSingular: "Erfasster Biomarker",
        trackedPlural: "Erfasste Biomarker",
        flaggedSingular: "Auffälliger Wert",
        flaggedPlural: "Auffällige Werte",
      },
      table: {
        empty: "Keine Werte verfügbar.",
        headers: {
          biomarker: "Biomarker",
          value: "Wert",
          referenceRange: "Referenzbereich",
          date: "Datum",
          status: "Status",
        },
        status: {
          outOfRange: "Außerhalb des Bereichs",
          normal: "Normal",
          notAssessed: "Nicht bewertet",
          qualitative: "Qualitativ",
        },
        referenceRangeNa: "k. A.",
      },
    },
    selfReports: {
      addReport: {
        trigger: "Eintrag hinzufügen",
        title: "Selbstbericht hinzufügen",
        description: "Neuen Selbstbericht für diesen Patienten erfassen.",
        fieldLabels: {
          category: "Kategorie",
          categoryPlaceholder: "Kategorie wählen",
          symptom: "Symptom",
          symptomPlaceholder: "z. B. leichter Kopfschmerz",
          notes: "Notizen (optional)",
          notesPlaceholder: "Zusätzliche Details",
          severity: "Schweregrad",
          severityPlaceholder: "Schweregrad wählen",
          recordedAt: "Erfasst am",
        },
        actions: {
          cancel: "Abbrechen",
          submit: "Hinzufügen",
          submitting: "Wird hinzugefügt…",
        },
      },
      toasts: {
        success: "Selbstbericht erfolgreich hinzugefügt",
        error: "Selbstbericht konnte nicht hinzugefügt werden",
      },
    },
    deepSearch: {
      viewOnly: {
        title: "Nur Lesezugriff",
        description:
          "Sie haben nur Lesezugriff auf die Tiefenrecherchen dieses Patienten. Sie können keine neuen Suchen starten.",
      },
      cardTitle: "Tiefenrecherche",
      cardDescription:
        "Medizinische Literatur nach patientenspezifischen Erkenntnissen durchsuchen.",
      actions: {
        newSearch: "Neue Suche",
      },
      history: {
        title: "Suchverlauf",
      },
      newSearch: {
        heading: "Neue Suche starten",
      },
      messages: {
        manageRequired:
          "Sie benötigen Verwaltungsrechte, um neue Suchen zu starten.",
        empty: "Keine Suchen gefunden. Starten Sie eine neue Suche.",
        selectFromHistory:
          "Wählen Sie eine Suche aus dem Verlauf, um Ergebnisse zu sehen.",
      },
      toasts: {
        started: "Tiefenrecherche erfolgreich gestartet",
        failed: "Tiefenrecherche konnte nicht gestartet werden",
        permission: "Sie benötigen Verwaltungsrechte, um Suchen zu starten",
      },
      errors: {
        "query-required": "Eine Anfrage ist erforderlich.",
        "start-failed": "Start der Suche fehlgeschlagen.",
      },
      failed: {
        title: "Suche fehlgeschlagen",
        description:
          "Die Suche ist fehlgeschlagen. Bitte versuchen Sie es erneut.",
      },
    },
    marketplace: {
      overview: {
        title: "Forschungsbeitrags-Übersicht",
        descriptionTemplate:
          "Einladungen, Einwilligungen und Exporthistorie für {name} prüfen.",
        stats: {
          eligibleCampaigns: "Geeignete Kampagnen",
          eligibleHint: "Basierend auf Kohortenfiltern",
          activeConsents: "Aktive Einwilligungen",
          activeHint:
            "Ausstehende oder widerrufene Einwilligungen ausgeschlossen",
          exportsRecorded: "Erfasste Exporte",
          exportsHint: "Enthält eingereihte und abgeschlossene Exporte",
        },
      },
      matches: {
        title: "Kohorten-Matches",
        description:
          "Die Polaris-Automatisierung aktualisiert Übereinstimmungen jede Nacht. Verwenden Sie diese Liste, um Betreuungsteam-Gespräche zu führen, bevor Sie Exporte initiieren.",
        empty: "Noch keine Kohorten-Matches.",
        headers: {
          campaign: "Kampagne",
          reason: "Grund",
          matched: "Gematcht",
        },
        reasonFallback: "Entspricht Kohortenfiltern",
      },
      campaigns: {
        title: "Kampagnen-Einladungen",
        description:
          "Einwilligung wird auf der Patienten-Startseite verwaltet. Support kann bei aktiver Einwilligung Exporte anstoßen.",
        empty: "Für diesen Patienten wurden noch keine Kampagnen ausgegeben.",
        headers: {
          campaign: "Kampagne",
          organization: "Organisation",
          consent: "Einwilligung",
          reward: "Vergütung",
          updated: "Aktualisiert",
          actions: "Aktionen",
        },
        invitePending: "Einladung läuft",
        independent: "Unabhängig",
      },
      consentStatus: {
        pending: "Ausstehend",
        active: "Aktiv",
        revoked: "Widerrufen",
      },
      exports: {
        title: "Export-Protokoll",
        description:
          "Anonymisierte Exporte und Zahlungsstatus je Kampagne nachverfolgen.",
        empty: "Noch keine Exporte erstellt.",
        headers: {
          campaign: "Kampagne",
          exported: "Exportiert",
          sections: "Abschnitte",
          records: "Datensätze",
          payment: "Zahlung",
          reference: "Referenz",
          download: "Herunterladen",
        },
        paymentStatus: {
          pending: "Ausstehend",
          processing: "In Bearbeitung",
          paid: "Bezahlt",
          failed: "Fehlgeschlagen",
        },
        copyReference: "Auszahlungsreferenz kopieren",
        copied: "Kopiert",
        download: "Herunterladen",
        expiresLabel: "Läuft {datetime} ab",
        linkExpired: "Link abgelaufen",
      },
      actions: {
        export: "Export erstellen",
        exporting: "Wird exportiert…",
      },
      toasts: {
        exportCreated: "Export erstellt",
        exportQueued: "Export eingereiht. Status unten verfolgen.",
        exportQueuedWithCount:
          "{count} Datensätze eingereiht. Status unten verfolgen.",
        exportFailed: "Export fehlgeschlagen",
        referenceCopied: "Referenz kopiert",
        referenceCopyFailed: "Referenz konnte nicht kopiert werden",
        clipboardUnavailable: "Kein Zugriff auf die Zwischenablage",
      },
      common: {
        na: "k. A.",
        notAvailable: "Nicht verfügbar",
      },
    },
    documentsPreview: {
      errors: {
        "missing-context": "Dokumentkontext fehlt.",
        permission: "Nur Editoren können diese Aktion ausführen.",
        "note-required": "Notiz darf nicht leer sein.",
        "note-failed": "Notiz konnte nicht hinzugefügt werden.",
        "invalid-action": "Ungültige Schnellaktion.",
        "status-failed": "Dokumentstatus konnte nicht aktualisiert werden.",
        "job-required": "Job-ID ist erforderlich.",
        "extraction-failed": "Extraktion konnte nicht freigegeben werden.",
        "unsupported-action": "Nicht unterstützte Aktion.",
      },
      success: {
        "note-added": "Notiz hinzugefügt.",
        "status-ready": "Dokument als bereit markiert.",
        "status-flagged": "Dokument für Nachverfolgung markiert.",
        "extraction-approved": "KI-Extraktion freigegeben.",
      },
    },
    documents: {
      title: "Dokumentenbibliothek",
      empty:
        "Keine Dokumente verfügbar. Bitten Sie den Patienten, Unterlagen hochzuladen.",
      goToWorkspace: "Zum vollständigen Dokumenten-Arbeitsbereich",
      untitled: "Unbenanntes Dokument",
      mobileSummary: {
        text: "Ihre sichere Bibliothek für medizinische Unterlagen. KI extrahiert Schlüsseldaten und fasst jeden Upload automatisch zusammen.",
        nextStep: "Neueste Zusammenfassung prüfen",
      },
      header: {
        uploadedTemplate: "Hochgeladen {relative} · {type}",
      },
      metadata: {
        title: "Metadaten",
        type: "Typ",
        source: "Quelle",
        priority: "Priorität",
        uploaded: "Hochgeladen",
        uncategorized: "Nicht kategorisiert",
      },
      loading: "Dokument-Erkenntnisse werden geladen…",
      summary: {
        title: "KI-Zusammenfassung",
        pending: "Zusammenfassung ausstehend.",
        approve: "KI-Extraktion freigeben",
        approving: "Wird freigegeben…",
        helper:
          "Prüfen und freigeben, bevor Zusammenfassung und Highlights finalisiert werden.",
        approved: "Freigegeben",
        reviewedTemplate: "Geprüft {relative} von {team}",
        reviewedByTeam: "Betreuungsteam",
      },
      processing: {
        title: "Verarbeitungsstatus",
        jobStatus: "Jobstatus",
        stage: "Phase",
        queuedAt: "Eingereiht",
        completedAt: "Abgeschlossen",
        queued: "eingereiht",
        inProgress: "In Bearbeitung",
        lastError: "Letzter Fehler: {error}",
      },
      notes: {
        title: "Interne Notizen",
        placeholder: "Interne Notiz hinzufügen…",
        save: "Notiz speichern",
        empty: "Noch keine Notizen.",
        authorTemplate: "Autor: {author}",
        supportAuthor: "Betreuungsteam",
      },
      footer: {
        openDetails: "Vollständige Details öffnen",
        markReady: "Als bereit markieren",
        flagFollowUp: "Für Nachverfolgung markieren",
        readOnly:
          "Sie können das Dokument ansehen, aber nur Editoren können KI-Extraktionen freigeben oder Metadaten aktualisieren.",
      },
      common: {
        notAvailable: "—",
      },
    },
    secondOpinion: {
      viewOnly: {
        title: "Nur Lesezugriff",
        description:
          "Sie haben nur Lesezugriff auf die Zweitmeinungen dieses Patienten. Sie können keine neuen Berichte erstellen.",
      },
      cardTitle: "KI-Zweitmeinung",
      cardDescription:
        "KI-gestützte Zweitmeinungsberichte basierend auf den Analysen der Leitlinien-Interpretation des Patienten ansehen.",
      languageToggle: {
        legend: "Anzeigesprache",
        modes: {
          patient: "Patientensprache",
          my: "Meine Sprache",
        },
        translating: "Wird übersetzt…",
        automatedNotice:
          "Automatische Übersetzung – ungeprüft. Vor Entscheidungen mit dem Originalbericht in der Patientensprache abgleichen.",
        errors: {
          translationFailed:
            "Bericht konnte nicht übersetzt werden. Bitte erneut versuchen.",
        },
      },
      toasts: {
        started: "Erstellung des Zweitmeinungsberichts gestartet",
        alreadyLatest: "Der aktuelle Bericht entspricht bereits den Eingaben.",
        failed: "Bericht konnte nicht erstellt werden",
      },
      errors: {
        server_config:
          "Serverkonfigurationsfehler. Bitte versuchen Sie es erneut.",
        unexpected_error: "Ein unerwarteter Fehler ist aufgetreten.",
        unknown_intent: "Unbekannte Anfrage.",
        missing_guideline:
          "Eine Analyse der Leitlinien-Interpretation ist erforderlich.",
        missing_analysis_context: "Analysekontext fehlt.",
      },
      messages: {
        noAnalyses:
          "Keine Analysen der Leitlinien-Interpretation gefunden. Bitte führen Sie zuerst eine Analyse der Leitlinien-Interpretation durch, bevor Sie eine Zweitmeinung anfordern.",
        manageRequired:
          "Sie benötigen Verwaltungsrechte, um neue Zweitmeinungsberichte zu erstellen.",
      },
      form: {
        analysisLabel: "Analyse der Leitlinien-Interpretation auswählen",
        notAvailable: "k. A.",
        questionLabel: "Optionale Frage",
        questionPlaceholder:
          "Stellen Sie eine konkrete Frage für die Zweitmeinung…",
      },
      actions: {
        generate: "Zweitmeinung generieren",
      },
      report: {
        title: "Zweitmeinungsbericht",
        subtitleTemplate: "Basierend auf {guideline}-Analyse",
        badge: "Generiert",
      },
    },
    access: {
      permission: {
        title: "Ihre Berechtigungsstufe",
        labels: {
          admin: "Administrator",
          edit: "Kann verwalten",
          view: "Nur ansehen",
          none: "Kein direkter Zugriff",
        },
        status: {
          fullAccess: "Voller Zugriff",
          waiting: "Warten auf Annahme der Einladung",
        },
        request: {
          title: "Dokumente oder Aufgaben verwalten?",
          description:
            "Erhöhten Zugriff anfragen, damit der Patient ihn freigeben kann.",
          buttons: {
            default: "Verwaltungszugriff anfragen",
            requesting: "Wird angefragt…",
            sent: "Anfrage gesendet",
          },
          success:
            "Anfrage übermittelt. Der Patient wird benachrichtigt, um sie zu prüfen.",
          errorFallback: "Anfrage konnte nicht gesendet werden.",
          errors: {
            "patient-id-required": "Patienten-ID ist erforderlich.",
            "only-caregiver":
              "Nur Mitglieder des Betreuungsteams können Verwaltungszugriff anfragen.",
            "relationship-not-found": "Betreuungsverhältnis nicht gefunden.",
            "caregiver-not-active":
              "Nur aktive Betreuer können Verwaltungszugriff anfragen.",
            "already-has-manage-access":
              "Sie haben bereits Verwaltungszugriff.",
            "request-failed": "Anfrage konnte nicht übermittelt werden.",
            "unsupported-action": "Nicht unterstützte Aktion.",
          },
        },
      },
      caregivers: {
        title: "Betreuungsteam-Zugriff",
        empty:
          "Derzeit sind keine Betreuungsteam-Mitglieder mit diesem Patienten verbunden.",
        pendingName: "Ausstehendes Support-Mitglied",
        pendingEmail: "Warten auf Annahme der Einladung",
        acceptedAtTemplate: "Angenommen {relative}",
        invitedAtTemplate: "Eingeladen {relative}",
      },
      audit: {
        title: "Letzte Aktivitäten",
        timeframeLabel: "Zeitraum",
        timeframePlaceholder: "Zeitraum",
        filterLabel: "Filter",
        filterPlaceholder: "Alle Aktivitäten",
        timeframes: {
          all: "Gesamter Zeitraum",
          "24h": "Letzte 24 Stunden",
          "7d": "Letzte 7 Tage",
          "30d": "Letzte 30 Tage",
        },
        filters: {
          all: "Alle Aktivitäten",
        },
        empty: {
          none: "Noch keine Aktivitäten protokolliert.",
          filtered: "Keine Aktivitäten entsprechen dem Filter.",
        },
        actorFallback: "System",
        resourceIdLabel: "Ressourcen-ID: {id}",
        actions: {
          showMore: "Mehr anzeigen",
          showLess: "Weniger anzeigen",
        },
        roles: {
          admin: "Administrator",
          patient: "Patient",
          supportTeam: "Betreuungspersonen",
          unknown: "Unbekannt",
        },
        resourceTypes: {
          patient_workspace: "Patienten-Arbeitsbereich",
          document: "Dokument",
          message: "Nachricht",
          message_thread: "Nachrichten-Thread",
          task: "Aufgabe",
          caregiver_access: "Betreuer-Zugriff",
          audit_log: "Audit-Log",
          data_campaign: "Datenkampagne",
          credits: "Guthaben",
        },
      },
      relationshipStatus: {
        accepted: "Aktiv",
        pending: "Ausstehend",
        revoked: "Widerrufen",
        unknown: "Unbekannt",
      },
      relativeFallback: "kürzlich",
    },
    summary: {
      overview: {
        label: "Patientenübersicht",
        diagnosisLabel: "Hauptdiagnose: {diagnosis}",
        buttons: {
          documents: "Dokumente",
          tasks: "Aufgaben",
          messages: "Nachrichten",
        },
      },
      clinicalSummary: {
        title: "Klinische Zusammenfassung",
        regenerate: "Neu generieren",
        regeneratingToast: "Klinische Zusammenfassung wird neu generiert…",
        generating: "Wird generiert…",
        delayed: "Verzögert – automatischer Neuversuch…",
        failed: "Klinische Zusammenfassung konnte nicht generiert werden.",
        queueFailed:
          "Aufgabe für klinische Zusammenfassung konnte nicht in die Warteschlange gestellt werden.",
        regenerateFailed:
          "Klinische Zusammenfassung konnte nicht neu generiert werden.",
        empty: "Klinische Zusammenfassung ist noch nicht verfügbar.",
        noSnapshot: "Kein Kontext für den Patientensnapshot verfügbar.",
      },
      insights: {
        guideline: {
          title: "Leitlinien-Erkenntnisse",
          empty:
            "Für diesen Patienten wurde noch keine Leitlinienanalyse erstellt.",
          cta: "Leitlinien ansehen",
        },
        secondOpinion: {
          title: "Zweitmeinung",
          empty: "Noch kein Zweitmeinungsbericht vorhanden.",
          cta: "Bericht ansehen",
        },
      },
      documents: {
        title: "Neueste Dokumente",
        empty: "Noch keine Dokumente hochgeladen.",
        metaTemplate: "{status} • {relative}",
        viewAll: "Alle Dokumente ansehen",
      },
      tasks: {
        title: "Offene Aufgaben",
        empty: "Keine offenen Support-Aufgaben.",
        dueTemplate: "Fällig {relative}",
        noDueDate: "Kein Fälligkeitsdatum",
        viewAll: "Alle Aufgaben ansehen",
        openMessages: "Nachrichten öffnen",
      },
      messages: {
        title: "Nachrichten",
        unreadTemplate:
          "{count} ungelesene Nachricht{suffix} – Antwort ausstehend.",
        unreadSuffixPlural: "en",
        caughtUp: "Alles erledigt – keine ungelesenen Nachrichten.",
        recentEmpty:
          "Noch keine Unterhaltungen. Starten Sie einen Thread im Tab Nachrichten.",
        viewAll: "Alle Nachrichten ansehen",
      },
      insightCard: {
        updatedTemplate: "Aktualisiert {relative}",
        noActivity: "Keine Aktivität",
      },
      relativeFallbacks: {
        unknown: "unbekannt",
        recently: "kürzlich",
      },
    },
    trials: {
      viewOnlyTitle: "Nur Lesezugriff",
      viewOnlyDescription:
        "Sie haben nur Lesezugriff auf die Studien dieses Patienten. Sie können kein neues Matching starten.",
      cardTitle: "Studien-Matching",
      toasts: {
        started: "Studien-Matching gestartet",
        failed: "Start fehlgeschlagen",
      },
      status: {
        running: "Matching läuft",
        lastRun: "Letzter Lauf",
        completedTemplate: "Abgeschlossen {distance}",
        failed: "Letzter Versuch fehlgeschlagen",
        processing: "Studien werden verarbeitet…",
      },
      matches: {
        none: "Noch keine Studien gefunden.",
        singular: "1 Studie aus dem letzten Lauf gespeichert.",
        plural: "{count} Studien aus dem letzten Lauf gespeichert.",
      },
      assessment: {
        label: "Bewertungstiefe",
        optionTemplate: "Top {count} Studie{s}",
        description: "Wir prüfen die ersten {limit} Studien im Detail.",
      },
    },
    patientExperience: {
      landingContent: {
        hero: {
          title: "Ein ruhiger Begleiter für jede Krebserkrankung.",
          subtitle:
            "Polaris sammelt Ihre Unterlagen, hebt hervor, was Aufmerksamkeit braucht, und hält Ihr Betreuungsteam auf dem gleichen Stand, damit Entscheidungen fundiert statt überstürzt sind.",
          primaryCta: {
            label: "Anmelden",
            to: "/auth/sign-in",
          },
          secondaryCta: {
            label: "Reise erkunden",
            to: "#journey",
          },
          reassurance:
            "Patientengesteuerter Zugriff • Quellenverknüpfte Abläufe • Ärztliche Prüfung empfohlen",
        },
        promises: [
          {
            title: "Jedes Dokument verstehen",
            body: "Verständliche Einordnung und klinischer Kontext machen aus Entlassbriefen, Pathologieberichten und Laborzetteln konkrete nächste Schritte.",
          },
          {
            title: "Gemeinsam voraus sein",
            body: "Sehen Sie anstehende Termine, Aufgaben und Biomarker-Änderungen auf einen Blick – und teilen Sie dann ein Briefing mit Ihrem Betreuungsteam.",
          },
          {
            title: "Mit Vertrauen fragen",
            body: "Der Polaris-Assistent erklärt Ergebnisse, formuliert Gesprächspunkte und merkt sich, was Ihr Team besprochen hat – damit Sie nicht bei null anfangen.",
          },
        ],
        journey: {
          heading: "Wie Polaris Sie begleitet",
          lead: "Vom ersten Upload bis zu jedem Follow-up reduzieren wir das Rauschen, damit Sie durchatmen können.",
          steps: [
            {
              stage: "01",
              title: "Sammeln & organisieren",
              description:
                "Laden Sie PDFs, Scans oder Schnappschüsse aus E-Mails hoch. Polaris bewahrt die Originale sicher auf und erstellt automatisch eine strukturierte Akte.",
              helper:
                "Bringen Sie alles mit, was Sie bereits haben – keine manuelle Dateneingabe nötig.",
            },
            {
              stage: "02",
              title: "Wesentliches sehen",
              description:
                "Wichtige Laborwerte, Therapie-Meilensteine und KI-Zusammenfassungen stehen nebeneinander, damit Sie immer den aktuellen Stand kennen.",
              helper:
                "Zeitachse, Biomarker-Trends und Dokumente bleiben für Sie und Ihr Behandlungsteam synchron.",
            },
            {
              stage: "03",
              title: "Für Termine vorbereiten",
              description:
                "Erstellen Sie Termin-Briefings mit Fragen, Hinweisen zu Veränderungen und NCCN-orientierter Leitlinienübersicht.",
              helper:
                "Laden Sie das Briefing herunter oder teilen Sie es sicher mit allen, die beim Termin dabei sind.",
            },
            {
              stage: "04",
              title: "Teilen & gemeinsam entscheiden",
              description:
                "Laden Sie Ihr Betreuungsteam in einen kontrollierten Arbeitsbereich ein oder tragen Sie anonymisierte Daten nach Ihren Bedingungen zur Forschung bei.",
              helper:
                "Sie entscheiden, wer was sieht – Einwilligungen sind granular, widerrufbar und werden protokolliert.",
            },
          ],
        },
        careNetwork: {
          heading: "Unterstützung auch für Ihr Team",
          lead: "Krebs betrifft mehr als eine Person. Polaris hält alle auf dem gleichen Stand, ohne Ihnen zusätzliche Arbeit zu machen.",
          points: [
            {
              title: "Geteilte Briefings",
              body: "Senden Sie eine passende Zusammenfassung an Familie oder Freunde, damit sie informiert sind und gezielt helfen können.",
            },
            {
              title: "Private Notizen",
              body: "Halten Sie fest, wie Sie sich fühlen, notieren Sie Fragen oder Arztanweisungen – Ihr Betreuungsteam sieht nur, was Sie teilen.",
            },
            {
              title: "Klarheit im Notfall",
              body: "Drucken oder exportieren Sie eine einseitige Therapie-Übersicht für Notfälle oder neue Fachärzte.",
            },
          ],
          note: "Wechseln Sie jederzeit zwischen Patienten- und Betreuungsteam-Modus. Polaris passt Sprache, Vorschläge und Hinweise an Ihre Rolle an.",
        },
        metrics: [
          {
            label: "Minuten gespart vor Terminen",
            value: "36",
          },
          {
            label: "Dokumente in Klartext übersetzt",
            value: "1.200+",
          },
          {
            label:
              "Betreuungsteam-Mitglieder in Polaris-Arbeitsbereiche eingeladen",
            value: "900+",
          },
        ],
        trust: {
          heading: "Für Ihr Vertrauen gebaut",
          lead: "Wir kombinieren moderne KI mit klinischen Schutzmechanismen, damit Sie immer wissen, woher Erkenntnisse kommen.",
          badges: [
            {
              label: "Ihre Daten gehören Ihnen",
              body: "Patienteneigener Speicher mit expliziten Einwilligungs-Kontrollen, verschlüsselt im Ruhezustand und bei der Übertragung.",
            },
            {
              label: "Erklärbare KI",
              body: "Jede Empfehlung verweist auf das Quelldokument, NCCN-Leitlinien oder Studienkriterien, die sie begründet haben.",
            },
            {
              label: "Mit Experten abgestimmt",
              body: "Mit Onkologie-Expert:innen entwickelt und an NCCN-Standards ausgerichtet, damit Gespräche evidenzbasiert bleiben.",
            },
          ],
        },
        dataTransparency: {
          heading: "Ihre Daten, unter Ihrer Kontrolle",
          description:
            "Wir haben Polaris so gestaltet, dass Sie genau sehen, wie Ihre Informationen genutzt werden – und jederzeit Ihre Entscheidung ändern können.",
          points: [
            {
              title: "Ein Einwilligungs-Cockpit",
              body: "Prüfen Sie jede Forschungsanfrage, widerrufen Sie Zugriff sofort und sehen Sie den Zahlungsstatus in Echtzeit.",
            },
            {
              title: "Audit-fähige Historie",
              body: "Jeder Dokument-Download, jeder KI-Lauf und jedes Teilen mit dem Betreuungsteam wird protokolliert, damit Sie später nachsehen oder exportieren können.",
            },
            {
              title: "Transparente KI-Kosten",
              body: "Wir zeigen Token-Nutzung und Verarbeitungsdetails, damit Sie verstehen, wo Automatisierung hilft und was sie kostet.",
            },
          ],
        },
        testimonial: {
          quote:
            "Polaris hat einen Ordner voller Dateien in eine klare Geschichte meiner Behandlung verwandelt. Meine Schwester und ich fühlen uns endlich vorbereitet für jeden Termin.",
          attribution: "Maya & Lina, gemeinsam durch Brustkrebs Stadium II",
        },
        outro: {
          heading: "Bereit, die nächsten Schritte ruhiger anzugehen?",
          body: "Erstellen Sie Ihren sicheren Arbeitsbereich, laden Sie Ihr Betreuungsteam ein und lassen Sie Polaris die Organisation übernehmen.",
          primaryCta: {
            label: "Konto erstellen",
            to: "/auth/sign-up",
          },
          secondaryCta: {
            label: "Anmelden",
            to: "/auth/sign-in",
          },
          note: "Keine Zahlung erforderlich. Bringen Sie die Unterlagen mit, die Sie schon haben – wir holen Sie dort ab.",
        },
      },
      dashboardContent: {
        todaysBriefTitle: "Heutiger Polaris-Überblick",
        todaysBriefLead:
          "Hier ist das Neueste zu Ihren Unterlagen, Terminen und Gesundheitssignalen. Nehmen Sie, was Sie brauchen, und kommen Sie jederzeit zurück.",
        assistantTagline:
          "Der Polaris-Assistent kann Dokumente zusammenfassen, Laborveränderungen erklären und Gesprächspunkte für Ihren nächsten Termin entwerfen.",
        metricLabels: {
          pendingDocuments: "Elemente zur Prüfung",
          upcomingEvents: "Geplante Termine",
          assistantStatus: "Status der Leitlinienanalyse",
          totalDocuments: "Dokumente organisiert",
          careTeam: "Personen in Ihrem Betreuungskreis",
          biomarkers: "Gesundheitssignale erfasst",
          assistantResponses: "KI-Antworten diese Woche",
        },
        aiSummaryCallToActions: [
          "Neueste Dokumente prüfen",
          "Gesundheitssignale ansehen",
          "Festhalten, wie Sie sich fühlen",
        ],
        encouragement:
          "Fortschritt ist keine gerade Linie. Polaris hält alles organisiert, damit Sie sich aufs Ausruhen konzentrieren können, wenn Sie es brauchen.",
      },
      reminderContent: {
        title: "Sanft auf Kurs bleiben",
        description:
          "Legen Sie Rhythmus und Kanäle fest, die sich unterstützend anfühlen – E‑Mail-Zusammenfassungen, SMS‑Hinweise oder In‑App‑Check-ins.",
        cadenceLabels: {
          daily: "Täglicher Check-in",
          weekly: "Wöchentlicher Rückblick",
          monthly: "Monatsübersicht",
        },
        channelDescriptions: {
          email:
            "E‑Mail-Erinnerungen bündeln neue Dokumente, anstehende Termine und Labor-Highlights.",
          sms: "SMS‑Hinweise kommen dezent, wenn Sie nicht am Computer sind.",
          push: "Push-Benachrichtigungen erscheinen, wenn Sie in der Web-App angemeldet sind.",
        },
        previewHeading: "Beispiel-Erinnerung",
        previewBody:
          "Guten Morgen! Ein neues Laborergebnis ist bereit zur Ansicht. Morgen um 14:30 Uhr: Onkologie-Nachkontrolle in der North Clinic. Tippen Sie, um Ihre Dokumente in Polaris zu öffnen.",
      },
    },
  },
  dashboard: {
    title: "Startseite",
    uploadDocument: "Unterlagen hochladen",
    reviewTimeline: "Zeitstrahl ansehen",
    inviteSupportTeam: "Jemanden einladen",
    getSecondOpinion: "Zweitmeinung",
    greeting: "Hallo, {preferredName}!",
    greetingFallback: "Hallo!",
    header: {
      assistant: {
        ready: "KI-Assistent bereit",
        inactive: "KI-Assistent inaktiv",
        lastSessionTemplate: "Letzte Sitzung {timestamp}",
        promptsTemplate: "Fragen {count}",
        promptsThisWeekLabel: "Fragen diese Woche",
        repliesTemplate: "Antworten {count}",
      },
      careCircle: {
        label: "Betreuungskreis",
        membersSingular: "{count} Person im Betreuungskreis",
        membersPlural: "{count} Personen im Betreuungskreis",
      },
      quickActions: "Schnellaktionen",
    },
    sidebar: {
      patientHub: "Patientenbereich",
      carePlanVersionTemplate: "Versorgungsplan v{version}",
      items: {
        overview: "Start",
        supportTeam: "Betreuungskreis",
        documents: "Meine Unterlagen",
        selfReports: "Symptomnotizen",
        todos: "Aufgaben",
        messages: "Nachrichten",
        timeline: "Zeitstrahl",
        biomarkers: "Laborwerte",
        guidelines: "Leitlinien-Hilfe",
        deepSearch: "Recherche",
        molecularTumorBoard: "Genomikbericht-Hilfe",
        trials: "Klinische Studien",
        assistant: "Assistent",
        marketplace: "Forschungsbeitrag",
        explore: "Entdecken",
      },
    },
    bottomNav: {
      ariaLabel: "Mobile Navigation",
      items: {
        home: "Start",
        assistant: "Assistent",
        documents: "Unterlagen",
        todos: "Aufgaben",
        timeline: "Zeitstrahl",
        explore: "Entdecken",
        messages: "Nachrichten",
        patients: "Patienten",
        more: "Mehr",
      },
    },
    explore: {
      breadcrumb: "Entdecken",
      pageTitle: "Tools entdecken",
      pageDescription:
        "Zusätzliche Tools, wenn Sie bereit für mehr Details sind.",
      hisExport: "Klinische Eingabe für EMR",
      hisExportDescription:
        "Erstellen Sie einen quellengebundenen klinischen Entwurf zur Prüfung durch zugelassene Ärztinnen und Ärzte vor der HIS/EMR-Nutzung.",
      hisExportRequiresGuideline:
        "Führen Sie zuerst die Leitlinienanalyse aus, um diese Funktion zu aktivieren.",
      hisExportUnavailable:
        "Nicht verfügbar, bis Quellenprüfung und Kontrollmechanismen für die Prüfung durch zugelassene Ärztinnen oder Ärzte eingerichtet sind.",
      hisExportGuidelineDate: "Basierend auf der Leitlinienanalyse vom {date}",
      patientEducation: "Patientenaufklärungsbericht",
      patientEducationDescription:
        "Erstellen Sie einen Bericht in einfacher Sprache für Patienten zum Mitnehmen.",
      proFeatureCost: "{credits} Guthaben",
      hisExportFields: {
        diagnosis: "Diagnose",
        staging: "Stadieneinteilung",
        treatmentPlan: "Behandlungsplan",
        medications: "Medikamente",
        biomarkers: "Biomarker",
        narrative: "Narrativer Text",
      },
      copyToClipboard: "In die Zwischenablage kopieren",
      copiedToClipboard: "Kopiert!",
      downloadPdf: "PDF herunterladen",
      openTool: "Öffnen",
      runAll: {
        title: "Alle Analysen ausführen",
        description:
          "Starten Sie Leitlinien-, Zweitmeinungs-, Studien- und Molekularanalysen zusammen.",
        button: "Alle ausführen",
        running: "Wird gestartet...",
        earlierSnapshot:
          "Diese Ergebnisse basieren auf einem früheren Patientenstand. Starten Sie einen neuen Lauf, um neuere Unterlagen einzubeziehen.",
        noGuidelineNotice:
          "Für diesen Patientenstand wurde keine unterstützte Leitlinie gefunden.",
        statuses: {
          notApplicable: "Nicht zutreffend",
          guidelineUnavailable:
            "Nicht verfügbar — erfordert eine unterstützte Leitlinie",
        },
        secondOpinionErrors: {
          incomplete:
            "Der Bericht endete vorzeitig und wurde nicht veröffentlicht.",
          missingSections:
            "Im Bericht fehlten erforderliche Abschnitte; er wurde nicht veröffentlicht.",
          diagnosticReview:
            "Die diagnostische Prüfung konnte nicht sicher validiert werden.",
          treatmentReview:
            "Die Therapieprüfung konnte nicht sicher validiert werden.",
          actionSections:
            "Die Handlungsabschnitte konnten nicht sicher validiert werden.",
          invalid: "Der Bericht konnte nicht sicher validiert werden.",
          retry: "Erneut versuchen",
        },
        conditionTieDescription:
          "Die Unterlagen enthalten mehrere mögliche Primärdiagnosen. Wählen Sie vor dem Start der Analysen die vom Behandlungsteam bestätigte Diagnose aus.",
        verificationReminder: {
          title: "Extrahierte Angaben prüfen",
          description:
            "KI-extrahierte Angaben können unvollständig oder fehlerhaft sein. Vergleichen Sie sie mit dem Originaldokument, bevor Sie diese Analysen verwenden.",
        },
        toasts: {
          started: "Die Analysen werden jetzt ausgeführt.",
          partialFailureTemplate:
            "Mit Problemen gestartet. Fehler beim Start von: {tools}.",
          allFailedTemplate:
            "Analysen konnten nicht gestartet werden. Fehler beim Start von: {tools}.",
          noRecommendations:
            "Es ist noch keine Leitlinienempfehlung bereit. Bitte versuchen Sie es später erneut.",
          paymentRequired:
            "Nicht genügend Guthaben, um alle Analysen auszuführen.",
          failed: "Alle Analysen können derzeit nicht ausgeführt werden.",
        },
      },
      tools: {
        guidelines: {
          description:
            "Vergleichen Sie Ihre Unterlagen mit gängigen Leitlinien und erhalten Sie Fragen für das Arztgespräch.",
        },
        secondOpinion: {
          description:
            "Ein strukturierter Überblick mit Punkten, die Sie mit Ihrer Ärztin oder Ihrem Arzt besprechen können.",
        },
        deepSearch: {
          description:
            "Medizinische Forschung mit Zitaten suchen und zusammenfassen.",
        },
        trials: {
          description:
            "Klinische Studien erkunden, die zu Ihrer Diagnose und Vorgeschichte passen könnten.",
        },
        molecularTumorBoard: {
          description:
            "Genomik- und Pathologieberichte in klarerer, einfacher Sprache verstehen.",
        },
        selfReports: {
          description:
            "Symptome, Nebenwirkungen und Ihr Befinden über die Zeit festhalten.",
        },
        messages: {
          description: "Sicher mit Ihrem Betreuungskreis schreiben.",
        },
        marketplace: {
          description:
            "Optional Daten für Forschungsprogramme beitragen (mit Einwilligung).",
        },
      },
    },
    sidebarCaregiver: {
      sidebarTitle: "Unterstützungsteam",
      recentPatients: "Aktuelle Patienten",
      supportHub: "Support-Hub",
      proxyPatients: "Verwaltete Patienten",
      proxyPatientsCountTemplate: "Verwaltete Patienten ({count})",
      patientsCountTemplate: "Menschen, die ich unterstütze ({count})",
      items: {
        overview: "Start",
        myPatients: "Menschen, die ich unterstütze",
        todos: "Aufgaben",
        messages: "Nachrichten",
      },
      roleCard: {
        title: "Support-Rolle",
        description:
          "Sie können freigegebene Unterlagen sehen und sicher Nachrichten senden – abhängig vom jeweiligen Zugriff.",
      },
    },
    access: {
      audit: {
        title: "Letzte Aktivitäten",
        timeframeLabel: "Zeitraum",
        timeframePlaceholder: "Zeitraum",
        filterLabel: "Filter",
        filterPlaceholder: "Alle Aktivitäten",
        timeframes: {
          all: "Gesamter Zeitraum",
          "24h": "Letzte 24 Stunden",
          "7d": "Letzte 7 Tage",
          "30d": "Letzte 30 Tage",
        },
        filters: {
          all: "Alle Aktivitäten",
        },
        empty: {
          none: "Es wurden noch keine Arbeitsbereich-Aktivitäten protokolliert.",
          filtered: "Keine Aktivitäten entsprechen Ihrem Filter.",
        },
        actorFallback: "System",
        actions: {
          showMore: "Mehr anzeigen",
          showLess: "Weniger anzeigen",
        },
        roles: {
          admin: "Administrator",
          patient: "Patient",
          supportTeam: "Betreuungspersonen",
          unknown: "Unbekannt",
        },
        resourceTypes: {
          patient_workspace: "Patienten-Arbeitsbereich",
          document: "Dokument",
          message: "Nachricht",
          message_thread: "Nachrichten-Thread",
          task: "Aufgabe",
          caregiver_access: "Betreuer-Zugriff",
          audit_log: "Audit-Log",
          data_campaign: "Datenkampagne",
          credits: "Guthaben",
        },
      },
      relativeFallback: "kürzlich",
    },
    overview: {
      title: "Ihre Startseite",
      breadcrumb: "Übersicht",
      welcomeBack: "Willkommen zurück",
      healthSummary: "Ihr aktueller Gesundheitsstatus auf einen Blick.",
      mobileSummary: {
        withFlaggedBiomarkers:
          "Ihre Laborergebnisse erfordern Aufmerksamkeit: {count} auffällig.",
        withTasks: "Sie haben {count} ausstehende Aufgaben zu prüfen.",
        withDocuments: "Ihre neuesten Unterlagen werden verarbeitet.",
        allClear:
          "Alles sieht gut aus. Schauen Sie in Ihre Zeitleiste für Updates.",
        nextStep: "Details ansehen",
      },
      nextSteps: {
        firstTimeTitle: "Hier starten",
        firstTimeDescription:
          "Laden Sie Ihre erste Unterlage hoch und wir organisieren die wichtigsten Details für Sie.",
        title: "Nächste Schritte",
        description:
          "Eine kurze Checkliste, damit Sie sich besser organisiert fühlen.",
        allSetTitle: "Alles eingerichtet",
        allSetDescription: "Wählen Sie aus, was Sie als Nächstes tun möchten.",
        progressTemplate: "{completed} von {total} erledigt",
        addTask: "Aufgabe hinzufügen",
        steps: {
          upload: "Unterlage hochladen",
          reviewProcessed: "Verarbeitete Unterlagen abwarten und prüfen",
          invite: "Jemanden in Ihren Betreuungskreis einladen",
          tasksOrNotes: "Eine Aufgabe oder Symptomnotiz hinzufügen",
        },
      },
      pendingReviews: "Offene Aufgaben",
      document: "Dokument",
      documents: "Dokumente",
      upcomingEvents: "Nächste Termine",
      none: "Keine",
      assistantStatus: "Status der Leitlinienanalyse",
      ready: "Bereit",
      wakingUp: "Wird gestartet",
      totalDocuments: "Dokumente gesamt",
      timelineEventsTracked: "Ereignisse im Verlauf",
      biomarkersTracked: "Erfasste Biomarker",
      selfReportsThisWeek: "Tagebucheinträge (Woche)",
      latestDocuments: "Neueste Dokumente",
      latestDocumentsDescription:
        "Ihre zuletzt hochgeladenen Dokumente und deren Verarbeitungsstatus.",
      buildYourHealthRecord: "Gesundheitsakte anlegen",
      buildYourHealthRecordDescription:
        "Starten Sie mit dem Upload Ihres ersten Dokuments. Polaris sortiert es automatisch ein, erstellt Zusammenfassungen und aktualisiert Ihren Verlauf.",
      uploadDocumentAction: "Dokument hochladen",
      autoExtractTip:
        "Polaris erkennt Diagnosen, Medikamente und Biomarker automatisch und stellt sie in Sekundenschnelle bereit.",
      untitledDocument: "Unbenanntes Dokument",
      uploaded: "Hochgeladen",
      recentTimelineEvents: "Aktuelle Ereignisse",
      recentTimelineEventsDescription:
        "Die wichtigsten Meilensteine Ihrer Gesundheitsreise.",
      timelineStartsHere: "Ihr Gesundheitsverlauf startet hier",
      timelineStartsHereDescription:
        "Sobald Sie Dokumente hinzufügen, erscheinen hier wichtige Ereignisse. Sie können auch manuell Termine oder Behandlungen eintragen.",
      openTimeline: "Zum Verlauf",
      visitBrief: "Termin-Briefing benötigt?",
      visitBriefDescription:
        "Erstellen Sie mit einem Klick eine druckbare Übersicht für Ihren nächsten Arzttermin.",
      createTimelineEntry: "Eintrag hinzufügen",
      biomarkerHighlights: "Biomarker-Highlights",
      biomarkerHighlightsDescription:
        "Aktuelle Laborwerte und KI-gestützte Einblicke.",
      trackedBiomarker: "aktiver Biomarker",
      trackedBiomarkers: "aktive Biomarker",
      flaggedValue: "auffälliger Wert",
      flaggedValues: "auffällige Werte",
      trackFirstBiomarker: "Ersten Biomarker erfassen",
      trackFirstBiomarkerDescription:
        "Neu hinzugefügte Unterlagen füllen Laborwerte hier automatisch aus. Tragen Sie einen Messwert manuell ein, wenn Sie etwas erfassen möchten, das noch nicht in Ihrer Akte steht.",
      logBiomarker: "Wert eintragen",
      baselineLabsTip:
        "Tipp: Tragen Sie Basiswerte der letzten 90 Tage ein – Polaris markiert Abweichungen sofort.",
      observed: "Gemessen",
      range: "Normbereich",
      selfReportedNotes: "Mein Tagebuch",
      selfReportedNotesDescription:
        "Ihre letzten Notizen zu Symptomen und Wohlbefinden.",
      entryLogged: "Eintrag",
      entriesLogged: "Einträge",
      categoryTracked: "Kategorie",
      categoriesTracked: "Kategorien",
      highSeverityNote: "Eintrag mit hohem Schweregrad",
      highSeverityNotes: "Einträge mit hohem Schweregrad",
      captureHowYouFeel: "Wie fühlen Sie sich heute?",
      captureHowYouFeelDescription:
        "Kurze Notizen helfen Ihrem Team, den Verlauf besser zu verstehen. Starten Sie mit Symptomen, Stimmung oder Nebenwirkungen.",
      addSelfReport: "Eintrag hinzufügen",
      sharingPatternTip:
        "Möchten Sie Trends mit Ihrem Team teilen? Markieren Sie den Eintrag für das nächste Update.",
      symptom: "Symptom:",
      unableToLoadDashboard: "Startseite konnte nicht geladen werden",
      unableToLoadDashboardDescription:
        "Bitte laden Sie die Seite neu oder versuchen Sie es später noch einmal.",
      workflowIllustrations: {
        title: "Ihre Reise mit Polaris",
        description:
          "Verwandeln Sie medizinische Unterlagen in drei Schritten in einen strukturierten Verlauf, eine Biomarker-Übersicht und verständliche Empfehlungen.",
        cta: "Loslegen",
        steps: {
          uploadRecords: {
            title: "Dokumente hochladen",
            description:
              "Ziehen Sie Arztbriefe, Befunde oder Laborberichte einfach hierher. Polaris strukturiert alles und filtert die wichtigsten Daten heraus.",
            badge: "Dokumente",
          },
          seeTimeline: {
            title: "Verlauf verstehen",
            description:
              "Jedes Dokument speist die Polaris-Zeitleiste, hebt Meilensteine hervor und stellt Biomarker in den Fokus, sodass Sie Trends ganz ohne Tabellenkalkulationen verfolgen können.",
            badge: "Verlauf",
          },
          reviewGuidelines: {
            title: "Leitlinien prüfen",
            description:
              "Wir gleichen Ihre Daten mit aktuellen Leitlinien (z. B. NCCN) ab, zeigen passende Optionen auf und helfen Ihnen, die richtigen Fragen zu stellen.",
            badge: "Leitlinien",
          },
        },
        advanced: {
          title: "Erweiterte Funktionen",
          badge: "Pro",
          description:
            "Intelligente Unterstützung für tiefere Recherchen und bessere Planung.",
          tools: {
            secondOpinion: {
              title: "Zweitmeinungs-Check",
              description:
                "Fassen Sie Ihre Polaris-Akte in einer für das Behandlungsteam aufbereiteten Zusammenfassung zusammen, die wichtige Biomarker, Fragen und vorgeschlagene Folgemaßnahmen hervorhebt.",
              tag: "Review",
              highlights: ["Termin-Briefings", "Fragenkatalog"],
            },
            deepSearch: {
              title: "Tiefenrecherche",
              description:
                "Stellen Sie komplexe Fragen zu Ihren Befunden oder neuer Forschung – Polaris liefert Antworten mit Quellenangabe.",
              tag: "Wissen",
              highlights: [
                "Dokumentenübergreifend",
                "Gespeicherte Erkenntnisse",
              ],
            },
            trialMatching: {
              title: "Studien-Finder",
              description:
                "Finden Sie passende klinische Studien basierend auf Ihren Biomarkern, Diagnosen und Ihrem Standort.",
              tag: "Neue Chancen",
              highlights: ["Eignungsprüfung", "Einfacher Kontakt"],
            },
          },
        },
      },
    },
    caregiver: {
      title: "Betreuungsteam-Zentrale",
      metaTitle: "Betreuungsteam-Zentrale",
      nameFallback: "Mitglied des Betreuungsteams",
      breadcrumb: "Startseite",
      goToQueue: "Zur Warteschlange",
      myPatients: "Meine Patienten",
      welcomeBack: "Willkommen zurück, {name}!",
      supportingPatient: "Sie begleiten aktuell {count} Patienten.",
      supportingPatients: "Sie begleiten aktuell {count} Patienten.",
      description:
        "Hier verwalten Sie Einladungen, sehen Updates und kommunizieren sicher mit den Patienten.",
      professionalMembership: {
        title: "Mitgliedschaft",
        enabledBadge: "Professionell",
        disabledBadge: "Standard",
        enabledDescription:
          "Die professionelle Mitgliedschaft ist aktiv. Sie können den HIS/EMR-Generator für klinische Eingaben und Patientenedukations-Tools von diesem Dashboard aus nutzen.",
        disabledDescription:
          "Für dieses Konto ist noch keine professionelle Mitgliedschaft aktiv.",
      },
      uploadLinks: {
        title: "Patienten-Upload-Link",
        description:
          "Teilen Sie einen einmaligen Link, damit dieser Patient Unterlagen ohne Anmeldung hochladen kann. Der Link läuft nach 24 Stunden ab.",
        createButton: "Upload-Link erstellen",
        creating: "Wird erstellt …",
        activeBadge: "Aktiv",
        revokedBadge: "Nicht verfügbar",
        copyButton: "Link kopieren",
        revokeButton: "Link widerrufen",
        revoking: "Wird widerrufen …",
        empty: "Für diesen Patienten wurde noch kein Upload-Link erstellt.",
        activeDescription:
          "Jeder mit dieser URL kann vor Ablauf des Links einen Upload für diesen verwalteten Patienten einreichen.",
        revokedDescription:
          "Dieser Link ist abgelaufen, wurde bereits verwendet oder widerrufen. Erstellen Sie einen neuen Link, wenn erneut Uploads erforderlich sind.",
        agreementAcceptedTemplate: "Vereinbarung akzeptiert {date}",
        lastUsedTemplate: "Zuletzt verwendet {date}",
        neverUsed: "Noch nicht verwendet",
        toasts: {
          created: "Upload-Link ist bereit.",
          revoked: "Upload-Link widerrufen.",
          copied: "Upload-Link kopiert.",
          copyFailed:
            "Der Link konnte nicht kopiert werden. Bitte markieren und manuell kopieren.",
          failed: "Aktion für den Upload-Link fehlgeschlagen.",
        },
      },
      professionalTools: {
        title: "Professionelle Werkzeuge",
        badge: "Professionell",
        description:
          "Starten Sie klinikorientierte Berichte für Proxy-Patienten direkt über Ihr Dashboard.",
        hisExportTitle: "HIS/EMR-Generator für klinische Eingaben",
        hisExportDescription:
          "Erstellen Sie strukturierte klinische Eingaben und narrative Notizen für medizinische Systeme.",
        patientEducationTitle: "Patientenedukationsbericht",
        patientEducationDescription:
          "Erstellen Sie leicht verständliche Informationsunterlagen für Patienten und Angehörige.",
        launchTitle: "Für einen Proxy-Patienten starten",
        launchLabel: "{name} Explore öffnen",
        patientNameFallback: "Proxy-Patient",
        noProxyPatients:
          "Erstellen Sie einen Proxy-Patienten, um diese Werkzeuge in einem patientenspezifischen Arbeitsbereich freizuschalten.",
      },
      activePatients: "Aktive Patienten",
      secureAccess: "Sicherer Zugriff",
      pendingInvitations: "Offene Einladungen",
      waitingResponse: "Warten auf Antwort",
      unreadThreads: "Ungelesene Nachrichten",
      newMessages: "Neue Nachrichten",
      activePatientsCount: "Aktive Patienten ({count})",
      secureAccessDescription:
        "Auf die Daten dieser Patienten haben Sie sicheren Zugriff.",
      readyToSupport: "Bereit zur Unterstützung",
      readyToSupportDescription:
        "Sobald eine Einladung angenommen wurde, erscheint der Patient hier.",
      pendingInvitationsCount: "Offene Einladungen ({count})",
      acceptInvitations:
        "Nehmen Sie Einladungen an, um Teil des Betreuungsteams zu werden.",
      allCaughtUp: "Alles erledigt",
      noPendingInvitations: "Aktuell liegen keine offenen Einladungen vor.",
      relationship: "Beziehung:",
      unreadMessages: "Ungelesene Nachrichten",
      upToDate: "Aktuell",
      joined: "Dabei seit",
      invited: "Eingeladen",
      viewMessages: "Zum Chat",
      manageAccess: "Zugriff verwalten",
      invitationPending: "Wartet auf Antwort",
      reviewInvitation: "Ansehen",
      justNow: "gerade eben",
      priorityInbox: {
        title: "Prioritäts-Posteingang",
        description:
          "Dringende Aufgaben, die Ihre sofortige Aufmerksamkeit erfordern.",
        viewAll: "Vollständige Warteschlange anzeigen",
      },
      upcomingTasks: {
        title: "Anstehende Aufgaben",
        description: "Geplante Aufgaben und Termine für Ihre Patienten.",
        empty: "Keine anstehenden Aufgaben.",
        dueToday: "Heute fällig",
        overdueLabel: "Überfällige Aufgaben",
      },
      quickActions: {
        openQueue: "Warteschlange öffnen",
        newMessage: "Neue Nachricht",
        viewPatients: "Patienten anzeigen",
      },
      creditsCard: {
        title: "Guthaben",
        unavailable: "Guthaben nicht verfügbar",
        cta: "Guthaben kaufen",
        analysesRemaining: {
          singular: "Analyse verbleibend",
          pluralTemplate: "Analysen verbleibend",
        },
        balance: "Kontostand",
        freeTrial: "Kostenlose Testphase",
        used: "Verbraucht",
        freeTrialProgress:
          "{remaining} von {total} kostenlosen Credits verbleibend",
      },
      proxy: {
        sectionTitle: "Proxy-Patienten",
        createButton: "Proxy-Patient erstellen",
        createTitle: "Proxy-Patient erstellen",
        createDescription:
          "Erstellen Sie ein Patientenkonto, das Sie in deren Namen verwalten.",
        creating: "Wird erstellt…",
        nameLabel: "Vollständiger Name",
        dateOfBirthLabel: "Geburtsdatum",
        primaryDiagnosisLabel: "Hauptdiagnose",
        diagnosisStageLabel: "Diagnosestadium",
        namePlaceholder: "Vollständiger Name",
        diagnosisPlaceholder: "z. B. Brustkrebs",
        stagePlaceholder: "z. B. Stadium II",
        emptyState:
          "Noch keine Proxy-Patienten vorhanden. Erstellen Sie einen, um die Patientenakten in deren Namen zu verwalten.",
        managingBanner: "Verwaltung im Namen von {patientName}",
        scopeDescription:
          "Akten, Aufgaben und genehmigte Abläufe sind verfügbar. Nachrichten und Forschungseinwilligung sind nicht verfügbar.",
        backToOverview: "Zurück zur Übersicht",
        deleteConfirm:
          "Sind Sie sicher, dass Sie diesen Proxy-Patienten löschen möchten? Auf deren Daten kann nicht mehr zugegriffen werden.",
        deleteButton: "Proxy-Patient löschen",
        settings: "Dashboard öffnen",
        settingsTitle: "Patienteneinstellungen",
        maxReached: "Sie haben das Maximum von {max} Proxy-Patienten erreicht.",
      },
      recentActivity: "Letzte Aktivitäten",
    },
    billing: {
      breadcrumb: "Abrechnung",
      pageTitle: "Abrechnung & Credits",
      pageDescription: "Credits verwalten und Transaktionen ansehen",
      stripeProduct: {
        name: "Analyse-Credits",
        descriptionTemplate:
          "Credits für KI-gestützte Analysedienste. {creditsPerAnalysis} Credits = 1 Analyse.",
      },
      apiErrors: {
        paymentNotConfigured: "Zahlungsabwicklung ist nicht konfiguriert",
        invalidJsonBody: "Ungültiger JSON-Inhalt",
        invalidCreditsTemplate:
          "Credits müssen eine ganze Zahl größer oder gleich {minCredits} sein",
        checkoutFailed: "Checkout konnte nicht erstellt werden",
      },
      balance: {
        title: "Credit-Guthaben",
        subtitle: "Credits nutzen, um KI-Analysen auszuführen",
        availableLabel: "Credits verfügbar",
        readyToUseTemplate: {
          singular: "1 Credit einsatzbereit",
          pluralTemplate: "{count} Credits einsatzbereit",
        },
        reservedSuffixTemplate: ", plus {count} für laufende Jobs reserviert",
        freeTrialRunsTemplate: {
          singular: "1 kostenloser Testlauf verbleibend",
          pluralTemplate: "{count} kostenlose Testläufe verbleibend",
        },
        freeTrialCreditsTemplate: {
          singular: "1 kostenloser Test-Credit verfügbar",
          pluralTemplate: "{count} kostenlose Test-Credits verfügbar",
        },
        lifetimePurchased: "Insgesamt gekauft",
        lifetimeUsed: "Insgesamt verwendet",
        purchaseCta: "Credits kaufen",
        compactLabel: {
          singular: "1 Credit",
          pluralTemplate: "{count} Credits",
        },
        freeTrialBadge: {
          singular: "1 Gratis-Credit",
          pluralTemplate: "{count} Gratis-Credits",
        },
        creditDeductedToastTitle: "Credits verbraucht",
        creditDeductedToastMessage: {
          singular: "1 Credit wurde abgezogen",
          pluralTemplate: "{count} Credits wurden abgezogen",
        },
      },
      paymentRequired: {
        titles: {
          expired: "Gratis-Test abgelaufen",
          insufficient: "Credits erforderlich",
        },
        descriptions: {
          expired:
            "Sie haben alle Gratis-Credits aufgebraucht. Kaufen Sie Credits, um {serviceName} weiter zu nutzen.",
          insufficient:
            "Sie haben nicht genug Credits für {serviceName}. Jede Analyse kostet {credits} Credits.",
        },
        serviceNameFallback: "diesen Service",
        balanceLabel: {
          singular: "1 Credit verfügbar",
          pluralTemplate: "{count} Credits verfügbar",
        },
        freeTrialRunsLabel: {
          singular: "1 Gratis-Lauf übrig",
          pluralTemplate: "{count} Gratis-Läufe übrig",
        },
        freeTrialCreditsLabel: {
          singular: "1 Gratis-Test-Credit",
          pluralTemplate: "{count} Gratis-Test-Credits",
        },
        freeTrialLabel: "{runsLabel} ({creditsLabel})",
        actions: {
          purchase: "Credits kaufen",
          viewBilling: "Abrechnung ansehen",
        },
        banner: {
          title: "Credits erforderlich, um die Analyse auszuführen",
          purchase: "Kaufen",
        },
      },
      purchaseDialog: {
        title: "Credits kaufen",
        descriptionTemplate:
          "{creditsPerAnalysis} Credits = 1 Analyse. ${pricePerCredit} pro Credit (${pricePerAnalysis} pro Analyse).",
        quickSelectLabel: "Schnellauswahl",
        popularBadge: "Beliebt",
        analysisCount: {
          singular: "1 Analyse",
          pluralTemplate: "{count} Analysen",
        },
        customAmountLabel: "Oder eigenen Betrag eingeben",
        customAmountPlaceholder: "Mindestens {minCredits} Credits",
        customAmountError: "Mindestkauf: {minCredits} Credits (1 Analyse)",
        summaryLabel: "{count} Credits",
        summaryAnalysisTemplate: "= {analysisLabel}",
        submit: {
          defaultTemplate: "{credits} Credits für ${price} kaufen",
          processing: "Wird verarbeitet…",
        },
        stripeNote: "Sichere Zahlung über Stripe",
      },
      pricing: {
        title: "Preise",
        description: "Einfache, transparente Preise für KI-Services",
        perCredit: "Pro Credit",
        perCreditHelperTemplate:
          "{creditsPerAnalysis} Credits = 1 Analyse (${pricePerAnalysis} pro Analyse)",
        bullets: {
          cached: "Zwischengespeicherte Ergebnisse ansehen ist immer kostenlos",
          refund: "Volle Rückerstattung, wenn die Analyse fehlschlägt",
          neverExpire: "Credits verfallen nie",
        },
        purchaseCta: "Credits kaufen",
      },
      transactions: {
        title: "Transaktionsverlauf",
        description: "Ihre letzten Credit-Transaktionen",
        empty: "Noch keine Transaktionen",
        headers: {
          date: "Datum",
          type: "Typ",
          service: "Leistung",
          description: "Beschreibung",
          amount: "Betrag",
        },
        badgeLabels: {
          purchase: "Kauf",
          usage: "Verwendet",
          freeTrial: "Gratis-Test",
          refund: "Rückerstattung",
          reservation: "Reserviert",
          release: "Freigegeben",
        },
        serviceLabels: {
          document_ingestion: "Dokumenten-Upload & -Verarbeitung",
          guideline_analysis: "Leitlinien-Interpretationsanalyse",
          guideline_recommendation: "Leitlinien-Interpretationsempfehlung",
          second_opinion: "Zweitmeinung",
          deep_search: "Tiefenrecherche",
          trial_matcher: "Matching klinischer Studien",
          molecular_tumor_board: "Interpretationen der Molekularpathologie",
          fallback: "{service}",
        },
      },
    },
    documents: {
      title: "Dokumente",
      breadcrumb: "Dokumente",
      pageTitle: "Ihr Dokumentenarchiv",
      pageDescription:
        "Laden Sie Ihre Gesundheitsunterlagen hoch und organisieren Sie sie. Polaris fasst wichtige Details zusammen und hebt sie hervor, sobald sie verarbeitet sind.",
      mobileSummary: {
        text: "Laden Sie Ihre Gesundheitsunterlagen hoch und ordnen Sie sie mit schnellen KI-Zusammenfassungen.",
        nextStep: "Dokument hochladen",
      },
      untitledDocument: "Unbenanntes Dokument",
      upload: {
        dragDrop: "Dokumente hier ablegen oder ",
        browse: "Dateien auswählen",
        acceptsTemplate: "PDF, JPEG, PNG · bis zu {size} MB pro Datei",
        modes: {
          single: "Einzeldokument",
          multipage: "Mehrseitiger Bericht",
        },
        recoveredReport: {
          title: "Mehrseitiger Bericht",
          description:
            "Fügen Sie Seitenfotos in der richtigen Reihenfolge hinzu.",
          addPages: "Seiten hinzufügen",
          fallbackName: "Wiederhergestellter Bericht",
          pageCountError:
            "Mehrseitige Berichte müssen 2 bis 15 Seiten umfassen.",
          upload: "Wiederhergestellten Bericht hochladen",
          pageLabelTemplate: "Seite {page}",
          removePage: "Seite entfernen",
          moveEarlier: "Nach vorne verschieben",
          moveLater: "Nach hinten verschieben",
          minPagesMessage: "Fügen Sie mindestens 2 Seiten hinzu.",
          maxPagesMessage: "Bis zu 15 Seiten pro wiederhergestelltem Bericht.",
          successTemplate:
            "{file} wurde als ein wiederhergestellter Bericht hochgeladen.",
        },
        features: {
          triage: {
            title: "Automatische Analyse",
            description:
              "Dokumente werden sofort nach dem Upload für die KI-Auswertung vorbereitet.",
          },
          storage: {
            title: "Sichere Speicherung",
            description:
              "Dateien werden im konfigurierten Cloudflare-Bucket gespeichert. Eine optionale KI-Verarbeitung nutzt offengelegte Anbieter nur dann, wenn sie ausdrücklich aktiviert wurde.",
          },
        },
        messages: {
          invalidTypeTemplate: "{file} ist kein unterstütztes Dateiformat.",
          tooLargeTemplate: "{file} ist größer als das Limit von {size} MB.",
          successTemplate: "{file} erfolgreich hochgeladen.",
          unexpectedResponse: "Unerwartete Antwort vom Server.",
          unsupportedFileSignature: "Nicht unterstützte Dateisignatur.",
          signatureNotRecognised:
            "Dateisignatur nicht erkannt. Laden Sie eine PDF-, JPEG- oder PNG-Datei hoch.",
          mimeMismatchWarningTemplate:
            "Es wurde Inhalt vom Typ {detectedMime} erkannt, obwohl die Datei als {declaredMime} angegeben war.",
          uploadFailed: "Upload fehlgeschlagen. Bitte versuchen Sie es erneut.",
          uploadQueuedForRetry:
            "Dokument hochgeladen, aber die Verarbeitung konnte noch nicht starten. Wir versuchen es automatisch erneut.",
          paymentRequiredToast:
            "Fügen Sie Guthaben hinzu, um Dokumente hochzuladen und zu verarbeiten.",
          onlyPatientsCanUploadDocuments:
            "Nur Patienten können Dokumente hochladen.",
          documentFileRequired: "Dokumentdatei ist erforderlich.",
          processingStarted:
            "Dokument hochgeladen. Die Verarbeitung wurde gestartet.",
          unreachable: "Server nicht erreichbar.",
          duplicate: {
            alreadyUploadedToast: "Diese Datei wurde bereits hochgeladen.",
            alreadyUploadedInline: "Bereits hochgeladen.",
            viewDocument: "Dokument ansehen",
          },
        },
      },
      detail: {
        metaTitle: "Dokument",
        metaTitleDocument: "Dokumente",
        breadcrumb: "Dokumente",
        breadcrumbDocument: "Details",
        backToDocuments: "Zurück zur Übersicht",
        document: "Dokument",
        documentDetail: "Dokumentendetails",
        uploaded: "Hochgeladen",
        updatedTemplate: "Aktualisiert {relative}",
        source: "Quelle",
        notSummarized:
          "Dieses Dokument wird noch verarbeitet. Die KI-Zusammenfassung wird hier angezeigt, sobald sie fertig ist.",
        tokensProcessed: "{count} Textbausteine verarbeitet",
        highlightedFindings: "Wichtige Befunde",
        fullText: "Volltext",
        clinicalNotes: "Klinische Notizen",
        original: "Originaldatei",
        inlineViewer: "Vorschau",
        structuredTextNotAvailable:
          "Strukturierter Text ist für dieses Dokument noch nicht verfügbar. Wiederholen Sie die Verarbeitung, sobald die Texterkennung abgeschlossen ist.",
        reviewTab: "Überprüfung",
        reviewInstructions:
          'Bearbeiten Sie hier die Zusammenfassung. Ihre Änderungen ersetzen die automatische KI-Ausgabe im Tab "Volltext".',
        reviewPlaceholder:
          "Korrigieren oder ergänzen Sie die Zusammenfassung für Patienten und den Assistenten.",
        tabs: {
          summary: "Zusammenfassung",
          fullText: "Volltext",
          original: "Original",
          review: "Überprüfung",
        },
        validation: {
          addMarkdownBeforeSave:
            "Fügen Sie Markdown-Inhalt hinzu, bevor Sie speichern.",
          addMarkdownBeforeReview:
            "Fügen Sie Markdown-Inhalt hinzu, bevor Sie das Dokument als geprüft markieren.",
        },
        actionMessages: {
          missingDocumentReference: "Dokumentreferenz fehlt.",
          retryQueued: "Erneuter Versuch eingereiht.",
          invalidPriority: "Ungültige Priorität.",
          priorityUpdatedTemplate: "Priorität auf {priority} gesetzt.",
          priorityAlreadySetTemplate:
            "Das Dokument ist bereits auf Priorität {priority} gesetzt.",
          noteRequired: "Notiz ist erforderlich.",
          annotationAdded: "Notiz hinzugefügt.",
          invalidAnnotationPayload: "Ungültige Anmerkungsdaten.",
          unsupportedAction: "Aktion nicht unterstützt.",
          requestFailed: "Anfrage fehlgeschlagen. Bitte erneut versuchen.",
          onlyPatientsCanManageDocuments:
            "Nur Patienten können Dokumente verwalten.",
          documentDetailsUpdated: "Dokumentdetails aktualisiert.",
          documentRemoved: "Dokument entfernt.",
          onlyPatientsCanEditDocuments:
            "Nur Patienten können Dokumente bearbeiten.",
          markdownContentRequired: "Markdown-Inhalt ist erforderlich.",
          documentMarkdownUpdated: "Dokument-Markdown aktualisiert.",
          onlyPatientsCanReprocessDocuments:
            "Nur Patienten können Dokumente erneut verarbeiten.",
          documentReprocessingRequested: "Erneute Verarbeitung angefordert.",
          documentNotFound: "Dokument nicht gefunden.",
          documentDataUnavailable: "Dokumentdaten nicht verfügbar.",
          documentQueueNotConfigured:
            "Die Dokumentenwarteschlange ist nicht konfiguriert. Bitte wenden Sie sich an den Support.",
          documentTypeCannotBeReprocessedAutomatically:
            "Dieser Dokumenttyp kann nicht automatisch erneut verarbeitet werden.",
          noMetadataChangesDetected:
            "Keine Änderungen an den Metadaten erkannt.",
          documentNotProcessedYet:
            "Das Dokument wurde noch nicht verarbeitet. Bitte versuchen Sie es später erneut.",
          structuredDataUpdateFailed:
            "Wir haben Ihr Markdown gespeichert, konnten aber die strukturierten Daten nicht aktualisieren. Bitte versuchen Sie es erneut.",
          unsupportedExportFormat: "Nicht unterstütztes Exportformat.",
        },
        status: {
          saving: "Speichern…",
          notReviewed: "Nicht geprüft",
          reviewedByCareTeam: " · Vom Team geprüft",
          reviewedTemplate: "Geprüft {relative}{reviewer}",
        },
        processing: {
          completed: "Fertig",
          failed: "Fehlgeschlagen",
          canceled: "Abgebrochen",
          manualReview: "Manuelle Prüfung",
          queued: "In Warteschlange",
          steps: {
            contentIngestion: "Inhalte werden gelesen…",
            geminiExtraction: "KI-Extraktion…",
            structuredExtraction: "Datenstrukturierung…",
            entityPersistence: "Speicherung…",
            processing: "Verarbeitung läuft…",
          },
        },
        markAsReviewed: "Als geprüft markieren",
        saveChanges: "Speichern",
        reviewOptionalLabel: "Optional",
        notReviewedYet: "Noch ungeprüft.",
        reviewStatusNotReviewed: "Ungeprüft",
        reviewedByCareTeam: "Vom Team geprüft",
        reprocessWithGemini: "Mit KI neu analysieren",
        reprocessing: "Analyse läuft…",
        extractionDetails: "Technische Details",
        extractionModelLabel: "KI-Modell",
        extractionLatencyLabel: "Dauer",
        extractionFileSizeLabel: "Größe",
        extractionStrategyLabel: "Methode",
        extractionReviewedLabel: "Status",
        manualReviewLabel: "Manuell geprüft",
        geminiPdfLabel: "KI-PDF-Analyse",
        geminiImageLabel: "KI-Bild-Analyse",
        downloadOriginal: "Original laden",
        addNotePlaceholder: "Notiz oder Beobachtung hinzufügen…",
        contextOptional: "Kontext (optional)",
        useSelectedText: "Textauswahl übernehmen",
        pasteExcerptPlaceholder:
          "Fügen Sie ein Zitat ein oder lassen Sie Polaris eine Stelle markieren.",
        maxCharacters:
          "Max. 500 Zeichen. Die Auswahl wird mit Ihrer Notiz gespeichert.",
        saving: "Speichern…",
        saveNote: "Notiz speichern",
        notesAndHighlights: "Notizen & Markierungen",
        noAnnotations:
          "Noch keine Anmerkungen. Halten Sie wichtige Punkte oder Fragen für das nächste Gespräch fest.",
        added: "Erstellt",
        documentMetadata: "Metadaten",
        operationalDetails: "Technische Informationen und Verlauf.",
        priority: "Priorität",
        version: "v{version}",
        uploadedLabel: "Hochgeladen am",
        checksum: "Prüfsumme",
        lastUpdate: "Letzte Änderung",
        archived: "Archiviert",
        downloadOriginalButton: "Original herunterladen",
        openInNewTab: "In neuem Tab öffnen",
        documentDetails: "Eigenschaften",
        titleLabel: "Titel",
        titlePlaceholder: "z. B. MRT-Bericht Knie",
        documentTypeLabel: "Art des Dokuments",
        documentTypePlaceholder: "Labor, Bildgebung, Arztbrief…",
        retryIngestion: "Verarbeitung wiederholen",
        jobStatus: {
          completed: "Fertig",
          failed: "Fehlgeschlagen",
          canceled: "Abgebrochen",
          needsManualReview: "Prüfung erforderlich",
          queued: "Wartet",
          processing: "Verarbeitung läuft…",
          contentIngestion: "Inhalte werden gelesen…",
          geminiExtraction: "KI-Extraktion…",
          structuredExtraction: "Datenstrukturierung…",
          entityPersistence: "Speicherung…",
        },
        requeuing: "Wird eingereiht…",
        retryIngestionDescription:
          "Startet die Verarbeitung neu. Hilfreich, wenn ein Dokument hängt oder ein Fehler auftrat.",
        returnToStandardPriority: "Standard-Priorität",
        escalateToHighPriority: "Hohe Priorität",
        standardPriorityDescription:
          "Das Dokument wird in der normalen Warteschlange verarbeitet.",
        highPriorityDescription:
          "Das Dokument wird bevorzugt behandelt (Express-Warteschlange).",
        updating: "Wird aktualisiert…",
        dangerZone: "Gefahrenzone",
        dangerZoneDescription:
          "Löschen entfernt das Dokument und alle daraus gewonnenen Erkenntnisse endgültig.",
        deleteDocument: "Dokument löschen",
        deleteDocumentTitle: "Wirklich löschen?",
        deleteDocumentDescription:
          "Das kann nicht rückgängig gemacht werden. Datei, Anmerkungen und KI-Daten werden unwiderruflich gelöscht.",
        cancel: "Abbrechen",
        delete: "Löschen",
        deleting: "Wird gelöscht…",
        aiInsight: "KI-Einblick",
        summariesGenerated:
          "Automatisch generierte Zusammenfassungen aus den Dokumenteninhalten.",
        notProcessed: "Noch nicht vom Assistenten verarbeitet.",
        tokensProcessedLabel: "Verarbeitete Einheiten: {count}",
        processingHistory: "Verlauf der Verarbeitung",
        queueAttempts: "Versuche, Wiederholungen und Fehlerprotokolle.",
        noJobs: "Keine Verarbeitungsaufträge gefunden.",
        queued: "In Warteschlange",
        statusLabel: "Status",
        attempts: "Versuche",
        completed: "Fertig",
        error: "Fehler",
        extractedEntities: "Extrahierte Daten",
        structuredValues:
          "Strukturierte Werte, die bei der Analyse gefunden wurden.",
        noEntities: "Keine strukturierten Daten gefunden.",
        type: "Typ",
        value: "Wert",
        confidence: "Sicherheit",
        revisionHistory: "Änderungsverlauf",
        loggedActions:
          "Protokollierte Aktionen und Versionen dieses Dokuments.",
        exportAudit: "Protokoll exportieren (CSV)",
        noRevisions: "Keine Änderungen verzeichnet.",
      },
      list: {
        error: {
          title: "Fehler beim Laden der Dokumente.",
          retryLabel: "Erneut versuchen",
        },
        filters: {
          all: "Alle",
          pending: "Ausstehend",
          processing: "In Arbeit",
          manual_review: "Prüfung",
          ready: "Fertig",
          failed: "Fehler",
          archived: "Archiviert",
        },
        table: {
          document: "Dokument",
          status: "Status",
          priority: "Prio",
          uploaded: "Hochgeladen",
          documentDate: "Datum",
          documentDateMissing: "Datum festlegen",
          documentDateAwaitingExtraction: "Wird noch extrahiert",
          documentDateTooltip: "Klicken, um das Dokumentdatum zu bearbeiten",
          documentDateUpdated: "Dokumentdatum aktualisiert.",
          queueStatus: "Verarbeitung",
          summary: "Zusammenfassung",
          viewSummaryAriaTemplate: "Zusammenfassung für {title} anzeigen",
          aiStatus: "KI",
          queueStatusNoJobs: "Keine Aufträge",
          queueStatusWaitingTemplate: "Wartet seit {time}",
          queueStatusNotAvailable: "–",
          summaryAwaiting: "Wartet auf KI…",
          aiInsight: "KI-Einblick",
          documentUntitled: "Unbenannt",
          documentUnknownType: "Unbekannter Typ",
          mobileViewDetails: "Details",
          mobileDownload: "Herunterladen",
          mobileShowingTemplate: "{count} Dokument(e)",
        },
        empty: {
          message: "Keine Dokumente gefunden. Bitte ändern Sie den Filter.",
        },
        recoveredReport: {
          pageCountTemplate: "{count} Seiten wiederhergestellt",
        },
        rowActions: {
          ariaLabel: "Aktionen",
          viewDetails: "Details",
          downloadOriginal: "Original laden",
          delete: "Löschen",
          confirmTitle: "Löschen?",
          confirmDescription:
            "Dies entfernt das Dokument und alle zugehörigen Daten dauerhaft, einschließlich Zeitleistenereignissen, Biomarkern, KI-Erkenntnissen, Anmerkungen und zwischengespeicherten Zusammenfassungen. Diese Aktion kann nicht rückgängig gemacht werden.",
          confirmCancel: "Abbrechen",
          confirmDelete: "Löschen",
          confirmDeleting: "Wird gelöscht…",
          toastDeleted: "Dokument gelöscht.",
        },
        actions: {
          loadMore: "Weitere Dokumente laden",
          loadingMore: "Wird geladen…",
        },
      },
    },
    assistant: {
      metaTitle: "Assistenten-Bereich",
      threadFallbackTitle: "Unterhaltung ohne Titel",
      sessionFromTemplate: "Sitzung vom {started}",
      actions: {
        missingSessionId: "Sitzungs-ID fehlt",
        unsupportedAction: "Aktion nicht unterstützt",
      },
      apiErrors: {
        invalidRequestBody: "Ungültiger Request-Body",
        missingMessages: "Nachrichten fehlen",
        missingSessionId: "Sitzungs-ID fehlt",
        sessionNotFoundOrArchived: "Sitzung nicht gefunden oder archiviert",
        emptyPrompt: "Leere Eingabe",
        failedToProcessRequest: "Chat-Anfrage konnte nicht verarbeitet werden",
      },
      breadcrumb: "Assistent",
      heroTitle: "Ihr KI-Assistent",
      heroDescription:
        "Stellen Sie Fragen, nutzen Sie hilfreiche Vorlagen und erhalten Sie Antworten, die Ihre persönliche Situation berücksichtigen.",
      sidebar: {
        title: "Verlauf",
        description:
          "Kehren Sie zu früheren Gesprächen zurück oder beginnen Sie ein neues Thema.",
        newChatAria: "Neuen Chat starten",
        empty:
          "Noch keine Gespräche. Starten Sie einen neuen Chat und entdecken Sie, wie die KI Sie unterstützen kann.",
      },
      header: {
        newConversation: "Neues Gespräch",
        updatedAgo: "Aktualisiert vor {distance}",
        readyFirstMessage: "Bereit für Ihre erste Nachricht",
        messagesCount: "{count} Nachrichten",
      },
      input: {
        placeholder:
          "Fragen Sie nach Zusammenfassungen, Erklärungen oder nächsten Schritten…",
      },
      reliability: {
        inputLabel: "Nachricht an den KI-Gesundheitsassistenten",
        retry: "Erneut versuchen",
        stop: "Stopp",
        incompleteResponse:
          "Die Antwort wurde unterbrochen und kann unvollständig sein. Prüfen Sie sie sorgfältig oder versuchen Sie es erneut.",
        safetyNotice:
          "Polaris ist ein KI-Assistent, keine medizinische Fachkraft, und dieser Chat wird nicht überwacht. Er ist nicht für Notfälle bestimmt. Wenden Sie sich bei einem möglichen Notfall sofort an den örtlichen Rettungsdienst.",
      },
      toasts: {
        sendFailed:
          "Die Nachricht konnte nicht gesendet werden. Bitte versuchen Sie es erneut.",
        selectConversation: "Bitte wählen Sie zuerst eine Unterhaltung aus.",
        waitStreaming:
          "Bitte warten Sie einen Moment, bis die Antwort fertig ist.",
      },
      stats: {
        online: "Bereit",
        idle: "Inaktiv",
        prompts: "Fragen",
        responses: "Antworten",
        thisWeek: "Diese Woche",
        flagged: "Markiert",
        biomarkers: "Biomarker",
        latestDoc: "Neuestes Dokument:",
        untitled: "Unbenannt",
        nextEvent: "Nächster Termin:",
        onDate: "am",
      },
      empty: {
        title: "Wie kann ich helfen?",
        description:
          "Stellen Sie Fragen zu Ihren Dokumenten, bereiten Sie anstehende Termine vor oder fordern Sie Zusammenfassungen für Ihr Betreuungsteam an. Ihr KI-Assistent unterstützt Sie bei jedem Schritt.",
        features: {
          documentAnalysis: "Dokumente verstehen",
          visitPreparation: "Termine vorbereiten",
          healthSummaries: "Zusammenfassungen",
          biomarkerInsights: "Werte erklären",
        },
      },
    },
    messages: {
      breadcrumb: "Nachrichten",
      pageTitle: "Nachrichten",
      pageDescriptionPatient:
        "Hier können Sie sich sicher mit Ihrem Betreuungsteam austauschen.",
      pageDescriptionCaregiver: "Sichere Kommunikation mit Ihren Patienten.",
      threadsTitle: "Unterhaltungen",
      tabs: {
        all: "Alle",
        archived: "Archiviert",
      },
      search: {
        placeholder: "Unterhaltungen suchen…",
        noMatches: "Keine Treffer gefunden",
        noConversations: "Noch keine Unterhaltungen",
      },
      dateSeparator: {
        today: "Heute",
        yesterday: "Gestern",
      },
      newMessagesDivider: "Neue Nachrichten",
      actions: {
        messageActions: "Nachrichtenaktionen",
        copy: "Text kopieren",
        delete: "Nachricht löschen",
        deleteConfirm: "Möchten Sie diese Nachricht wirklich löschen?",
      },
      dropdown: {
        viewProfile: "Profil anzeigen",
        archiveThread: "Unterhaltung archivieren",
        blockUser: "Benutzer blockieren",
      },
      archive: {
        button: "Archivieren",
        unarchive: "Dearchivieren",
        showArchived: "Archivierte anzeigen",
      },
      composer: {
        charCount: "{current}/{max}",
        charWarning: "Zeichenlimit fast erreicht",
        attachFile: "Datei anhängen",
        attachFileComingSoon: "Datei anhängen (Demnächst verfügbar)",
      },
      emptyThreads: {
        title: "Keine Nachrichten",
        descriptionPatient:
          "Laden Sie jemanden in Ihr Betreuungsteam ein, um Nachrichten auszutauschen.",
        descriptionCaregiver:
          "Warten Sie darauf, dass ein Patient Sie zu seinem Betreuungsteam einlädt.",
      },
      selectThread: {
        title: "Unterhaltung wählen",
        description: "Wählen Sie einen Kontakt aus, um den Verlauf zu sehen.",
      },
      threadItem: {
        noMessages: "Noch keine Nachrichten",
      },
      threadEmptyState: {
        title: "Unterhaltung starten",
        description: "Senden Sie die erste Nachricht, um zu beginnen.",
      },
      statusLabels: {
        sending: "Wird gesendet",
        sent: "Gesendet",
        delivered: "Zugestellt",
        read: "Gelesen",
      },
      statusAriaTemplate: "Nachricht {status}",
      input: {
        label: "Nachricht",
        placeholder:
          "Schreiben Sie eine Nachricht… (Cmd/Strg + Enter zum Senden)",
        shortcutHint: "Cmd/Strg + Enter zum Senden drücken",
        sendAria: "Absenden",
      },
      toasts: {
        sent: "Gesendet",
        sentLive: "Nachricht gesendet",
        sendFailed: "Fehler beim Senden",
        deleted: "Nachricht gelöscht",
        archived: "Unterhaltung archiviert",
        unarchived: "Unterhaltung dearchiviert",
        copied: "Nachricht kopiert",
      },
      apiErrors: {
        failedToGetThread: "Thread konnte nicht geladen werden.",
        failedToGetMessages: "Nachrichten konnten nicht geladen werden.",
        failedToGetThreads: "Threads konnten nicht geladen werden.",
        threadIdAndContentRequired: "Thread-ID und Inhalt sind erforderlich.",
        contentRequired: "Nachricht darf nicht leer sein.",
        contentTooLong: "Nachricht ist zu lang (max. 10.000 Zeichen).",
        threadIdRequired: "Thread-ID ist erforderlich.",
        messageIdRequired: "Nachrichten-ID ist erforderlich.",
        invalidAction: "Ungültige Aktion.",
        failedToSendMessage: "Nachricht konnte nicht gesendet werden.",
        failedToMarkRead:
          "Nachrichten konnten nicht als gelesen markiert werden.",
        failedToArchiveThread: "Thread konnte nicht archiviert werden.",
        failedToDeleteMessage: "Nachricht konnte nicht gelöscht werden.",
      },
    },
    caregivers: {
      metaTitle: "Mein Betreuungsteam",
      breadcrumb: "Betreuungsteam",
      patientNameFallback: "Patient",
      actions: {
        inviteErrorRole:
          "Nur Patienten können Betreuungsteam-Mitglieder einladen.",
        emailRequired: "E-Mail-Adresse ist erforderlich.",
        maxInvitesError:
          "Sie haben die maximale Anzahl offener Einladungen (10) erreicht. Bitte warten Sie, bis bestehende Einladungen angenommen wurden, oder brechen Sie sie ab, bevor Sie weitere senden.",
        inviteErrorGeneric: "Einladung konnte nicht gesendet werden.",
        invalidRequest: "Ungültige Anfrage.",
        updateError:
          "Betreuungsteam-Berechtigungen konnten nicht aktualisiert werden.",
        revokeError: "Zugriff konnte nicht widerrufen werden.",
        respondErrorRole:
          "Nur Patienten können Anfragen zur Zugriffsverwaltung bearbeiten.",
        respondErrorGeneric:
          "Diese Zugriffsanfrage konnte nicht aktualisiert werden.",
        resendErrorRole: "Nur Patienten können Einladungen erneut senden.",
        resendErrorGeneric: "Einladung konnte nicht erneut gesendet werden.",
        unsupportedAction: "Aktion nicht unterstützt.",
        successInvite: "Einladung gesendet",
        successAccessRevoked: "Zugriff entzogen",
        successPermissionsUpdated: "Betreuungsteam-Berechtigungen aktualisiert",
        successRequestUpdated: "Zugriffsanfrage aktualisiert.",
        successResend: "Einladung erfolgreich erneut gesendet",
        newRequestToast: "Anfrage auf Verwaltungszugriff erhalten",
        newRequestDesc: "Bitte unten prüfen und antworten.",
      },
      apiErrors: {
        acceptRoleRequired:
          "Nur Betreuungsteam-Mitglieder können Einladungen annehmen.",
        relationshipIdRequired: "Beziehungs-ID ist erforderlich.",
        acceptFailed: "Einladung konnte nicht angenommen werden.",
        revokeFailed: "Zugriff konnte nicht entzogen werden.",
      },
      pageTitle: "Mein Betreuungsteam",
      pageDescriptionTemplate:
        "{name}, laden Sie Familienmitglieder oder Freunde ein, um Sie bei der Organisation zu unterstützen. Sie bestimmen, was diese sehen können, und können den Zugriff jederzeit entziehen.",
      invite: {
        title: "Person einladen",
        description:
          "Senden Sie eine Einladung per E-Mail. Die Person muss ein Konto erstellen oder sich anmelden, um die Einladung anzunehmen.",
        form: {
          emailLabel: "E-Mail-Adresse",
          emailPlaceholder: "support@example.com",
          relationshipLabel: "Beziehung (optional)",
          relationshipPlaceholder: "Mutter, Partner, Freund…",
          sendButton: "Einladung senden",
        },
        validation: {
          alreadyInvited:
            "Diese Person hat bereits eine ausstehende Einladung.",
          alreadyMember: "Diese Person ist bereits Teil Ihres Betreuungsteams.",
        },
      },
      empty: {
        title: "Noch kein Team",
        description:
          "Laden Sie eine Vertrauensperson ein, um Gesundheitsdaten sicher zu teilen und Unterstützung zu erhalten.",
      },
      active: {
        title: "Aktives Team ({count})",
        description: "Personen mit Zugriff auf Ihre Daten.",
      },
      pending: {
        title: "Offene Einladungen ({count})",
        description: "Warten auf Annahme.",
      },
      revoked: {
        title: "Zugriff entzogen ({count})",
        description: "Personen ohne Zugriff.",
      },
      activity: {
        title: "Aktivität des Betreuungsteams",
        emptyMessage:
          "Ihr Betreuungsteam hat noch nicht auf Ihren Arbeitsbereich zugegriffen.",
      },
      manageRequests: {
        title: "Anfragen zum Verwaltungszugriff",
        description:
          "Mitglieder des Betreuungsteams können über den Support-Arbeitsbereich Berechtigungen auf Verwaltungsebene anfordern. Genehmigen Sie diese Anfragen unten oder lehnen Sie sie ab.",
        caregiverNameFallback: "Mitglied des Betreuungsteams",
        emailPending: "E-Mail ausstehend",
        requestedTemplate: "Angefragt {time}",
        pendingReview: "Prüfung ausstehend",
        actions: {
          grant: "Verwaltungszugriff gewähren",
          deny: "Anfrage ablehnen",
        },
      },
      card: {
        access: {
          canEditTitle: "Darf bearbeiten",
          canEditDescription: "Kann Daten hinzufügen und ändern.",
          viewOnlyTitle: "Nur Lesen",
          viewOnlyDescription: "Kann Daten sehen, aber nicht ändern.",
          editToggleLabel: "Bearbeitungsrechte",
          editToggleAriaEnable: "Bearbeitungsrechte für {name} aktivieren",
          editToggleAriaDisable: "Bearbeitungsrechte für {name} deaktivieren",
        },
        meta: {
          invited: "Eingeladen am {time}",
          accepted: "Dabei seit {time}",
          revoked: "Entzogen am {time}",
        },
        invitationExpiry: {
          expiredTemplate: "Einladung abgelaufen {time}",
          expiresTemplate: "Einladung läuft ab {time}",
        },
        actions: {
          resendInvitation: "Einladung erneut senden",
          cancelInvitation: "Einladung stornieren",
        },
        dialogs: {
          cancelInvitation: {
            title: "Einladung stornieren?",
            descriptionTemplate:
              "Möchten Sie die Einladung für {name} wirklich stornieren? Diese Person kann die Einladung danach nicht mehr annehmen.",
            cancel: "Einladung behalten",
            confirm: "Ja, Einladung stornieren",
          },
          revokeAccess: {
            title: "Zugriff entziehen?",
            descriptionTemplate:
              "Möchten Sie den Zugriff für {name} wirklich entziehen? Diese Person verliert sofort den Zugriff auf Ihre Gesundheitsdaten.",
            cancel: "Zugriff behalten",
            confirm: "Ja, Zugriff entziehen",
          },
        },
        permissionsSheet: {
          title: "Berechtigungen",
          viewDetailsAria: "Berechtigungsdetails anzeigen",
          descriptionTemplate: "Zugriffsstufe: {level}",
          whatTheyCanDo: "Was sie tun können",
          levels: {
            manage: "Verwalten",
            view: "Nur ansehen",
          },
          items: {
            viewDocuments: {
              label: "Dokumente ansehen",
              description: "Kann hochgeladene Dokumente ansehen",
            },
            uploadDocuments: {
              label: "Dokumente hochladen",
              description: "Kann neue Dokumente hochladen",
            },
            readMessages: {
              label: "Nachrichten lesen",
              description: "Kann Nachrichten-Threads ansehen",
            },
            sendMessages: {
              label: "Nachrichten senden",
              description: "Kann Ihnen und Ihrem Team Nachrichten senden",
            },
            viewTasks: {
              label: "Aufgaben ansehen",
              description: "Kann Ihre To-do-Liste und Aufgaben sehen",
            },
            manageTasks: {
              label: "Aufgaben verwalten",
              description:
                "Kann Aufgaben erstellen, bearbeiten und abschließen",
            },
          },
        },
        revokeButton: "Zugriff entziehen",
        sendingInvitation: "Einladung wird gesendet…",
        pending: "offen",
        status: {
          pending: "Offen",
          accepted: "Aktiv",
          revoked: "Inaktiv",
        },
      },
      toasts: {
        inviteSent: "Einladung verschickt",
        accessRevoked: "Zugriff entzogen",
        permissionsUpdated: "Berechtigungen aktualisiert",
      },
    },
    patients: {
      breadcrumb: "Meine Patienten",
      pageTitle: "Betreute Patienten",
      pageDescriptionTemplate:
        "{name}, hier finden Sie alle Patienten, die Sie unterstützen. Sie können deren Akten einsehen und Nachrichten schreiben.",
      empty: {
        title: "Keine Patienten",
        description:
          "Warten Sie darauf, dass ein Patient Sie zu seinem Betreuungsteam einlädt. Sobald die Einladung angenommen wurde, werden die Patienten hier angezeigt.",
      },
      active: {
        title: "Aktive Patienten ({count})",
        description: "Zugriff auf Daten und Nachrichten.",
      },
      pending: {
        title: "Offene Einladungen ({count})",
        description: "Sie wurden eingeladen, haben aber noch nicht zugesagt.",
      },
      card: {
        relationshipPrefix: "Beziehung: {relationship}",
        status: {
          pending: "Offen",
          accepted: "Aktiv",
          revoked: "Beendet",
        },
        meta: {
          invited: "Eingeladen: {time}",
          accepted: "Angenommen: {time}",
        },
        actions: {
          viewWorkspace: "Arbeitsbereich öffnen",
          message: "Nachricht schreiben",
          acceptInvitation: "Annehmen",
        },
        pending: "offen",
      },
      toasts: {
        invitationAccepted: "Einladung angenommen",
      },
    },
    timeline: {
      breadcrumb: "Verlauf",
      pageTitle: "Ihr Gesundheitsverlauf",
      mobileSummary: {
        text: "Ein strukturierter Zeitstrahl Ihres Gesundheitsverlaufs, automatisch aus Ihren Unterlagen erstellt.",
        nextStep: "Aktuelle Ereignisse anzeigen",
      },
      pageDescription:
        "Jedes verarbeitete Dokument wird automatisch zu einem datierten Meilenstein. Filtern, exportieren oder fügen Sie eigene Ereignisse hinzu, wann immer Sie mehr Details benötigen.",
      dateRange: {
        all: "Gesamt",
        last3m: "Letzte 3 Monate",
        last6m: "Letzte 6 Monate",
        last1y: "Letztes Jahr",
      },
      dateAgo: {
        today: "Heute",
        daysAgoTemplate: "vor {count} Tagen",
      },
      moreEventsTemplate: "+{count} weitere",
      eventTypes: {
        milestone: "Meilenstein",
        document: "Dokument",
        biomarker: "Biomarker",
        appointment: "Termin",
        treatment: "Behandlung",
        alert: "Hinweis",
        medication: "Medikament",
        diagnosis: "Diagnose",
        test: "Untersuchung",
        scan: "Bildgebung",
        consultation: "Arztgespräch",
        surgery: "Operation",
      },
      status: {
        completed: "Erledigt",
        pending: "Offen",
        cancelled: "Abgesagt",
        upcoming: "Geplant",
      },
      severity: {
        low: "Niedrig",
        medium: "Mittel",
        high: "Hoch",
      },
      filters: {
        label: "Filter",
        placeholder: "Nach Typ filtern",
        allEvents: "Alle anzeigen",
      },
      views: {
        enhanced: "Detailansicht",
        classic: "Listenansicht",
      },
      showingCount: "Zeige {filtered} von {total} Ereignissen.",
      actions: {
        print: "Drucken",
        exportCsv: "Exportieren (CSV)",
      },
      dateUnknown: "Datum unbekannt",
      uploadedDateDetailTemplate: "Hochgeladen {date}",
      empty:
        "Keine Ereignisse entsprechen diesem Filter. Polaris fügt neue Einträge hinzu, sobald Dokumente fertig verarbeitet sind.",
      group: {
        unscheduled: "Ohne Datum",
      },
      event: {
        sourceLinked: "Quelle: Verknüpftes Dokument",
      },
      csv: {
        headers: {
          date: "Datum",
          type: "Typ",
          title: "Titel",
          description: "Beschreibung",
          documentId: "Dokument-ID",
          status: "Status",
        },
      },
      mockEvents: {
        initialConsultation: {
          title: "Erstberatung",
          description:
            "Erstes Gespräch zur Besprechung von Symptomen und Krankengeschichte",
        },
        bloodWorkResults: {
          title: "Blutuntersuchungsergebnisse",
          description: "Großes Blutbild und Stoffwechselpanel abgeschlossen",
        },
        mriScan: {
          title: "MRT-Untersuchung",
          description: "MRT zur Beurteilung von Gelenkschäden durchgeführt",
        },
        treatmentPlanStarted: {
          title: "Behandlungsplan gestartet",
          description: "Physiotherapie und Medikamentenplan begonnen",
        },
        progressReview: {
          title: "Verlaufskontrolle",
          description: "Monatlicher Check-up zur Überwachung des Fortschritts",
        },
        biomarkerUpdate: {
          title: "Biomarker-Update",
          description: "Entzündungsmarker zeigen Verbesserung",
        },
        medicalDocumentUpload: {
          title: "Medizinisches Dokument hochgeladen",
          description: "Überweisungsbericht eines Facharztes hochgeladen",
        },
        medicationInteractionAlert: {
          title: "Warnung: Arzneimittelinteraktion",
          description:
            "Mögliche Wechselwirkung zwischen aktuellen Medikamenten erkannt",
        },
        followUpAppointment: {
          title: "Nachsorgetermin",
          description: "Quartalsweise Kontrolle beim Hausarzt",
        },
        newPrescription: {
          title: "Neues Rezept",
          description: "Aktualisiertes Medikamentenrezept",
        },
      },
    },
    selfReports: {
      page: {
        cardTitle: "Selbstberichte des Patienten",
        cardDescription:
          "Vom Patienten gemeldete Symptome, Stimmung und Erfahrungen anzeigen.",
        viewOnlyTitle: "Nur-Lese-Zugriff",
        viewOnlyDescription:
          "Sie haben Lesezugriff auf die Selbstberichte dieses Patienten. Sie können keine neuen Einträge hinzufügen.",
        filterLabel: "Kategorie:",
        filterPlaceholder: "Nach Kategorie filtern",
        filterAll: "Alle Kategorien",
        countTemplate: "{count} Bericht{s} gefunden",
        fallbackTitle: "Selbstbericht",
        severityLabel: "Schweregrad {value}",
      },
      breadcrumb: "Tagebuch",
      pageTitle: "Gesundheitstagebuch",
      pageDescription:
        "Ihr persönlicher Ort für tägliche Notizen zu Symptomen, Stimmung und Wohlbefinden.",
      safetyNotice:
        "Diese Notizen werden weder von Polaris noch von Ihrem Behandlungsteam fortlaufend überwacht. Verwenden Sie sie nicht für Notfälle. Wenden Sie sich bei dringenden Symptomen sofort an den örtlichen Rettungsdienst oder den onkologischen Bereitschaftsdienst.",
      assistantSummary: {
        empty:
          "Noch keine Selbstberichte erfasst. Fügen Sie eine kurze Notiz hinzu, damit der Assistent Muster für Ihr Betreuungsteam erkennen kann.",
        severityLabelTemplate: " ({severity})",
        symptomLabelTemplate: " zu {symptom}",
        dateLabelTemplate: " erfasst am {date}",
        summaryOneTemplate:
          "Neuester Eintrag: {category}{severityLabel}{symptomLabel}{dateLabel}. Insgesamt 1 Notiz.",
        summaryManyTemplate:
          "Neuester Eintrag: {category}{severityLabel}{symptomLabel}{dateLabel}. Insgesamt {count} Notizen.",
      },
      filter: {
        label: "Filter",
        placeholder: "Kategorie wählen",
        all: "Alle Kategorien",
      },
      empty:
        "Für diesen Filter sind keine Selbstberichte verfügbar. Fügen Sie eine neue Notiz hinzu, damit der Assistent auf dem neuesten Stand bleibt.",
      list: {
        symptom: "Symptom: {value}",
        severity: "Stärke: {value}",
      },
      dialog: {
        trigger: "Eintrag hinzufügen",
        title: "Neuer Tagebucheintrag",
        description:
          "Speichern Sie eine private Gesundheitsnotiz für Ihre Unterlagen. Diese wird weder von Polaris noch von Ihrem Behandlungsteam fortlaufend überwacht.",
        urgent: {
          title: "Jetzt dringende Hilfe holen",
          acknowledge: "Ich habe verstanden",
        },
        form: {
          categoryLabel: "Kategorie",
          categoryPlaceholder: "z. B. Symptom, Stimmung",
          categorySuggestionsLabel: "Vorschläge",
          categorySuggestions: {
            symptom: "Symptom",
            mood: "Stimmung",
            medication: "Medikament",
            treatment: "Behandlung",
            sleep: "Schlaf",
            energy: "Energie",
          },
          recordedLabel: "Datum",
          symptomLabel: "Symptom (optional)",
          symptomPlaceholder: "Was bemerken Sie?",
          severityLabel: "Ausprägung",
          severityPlaceholder: "Bitte wählen",
          severityOptions: {
            none: "Keine",
            mild: "Leicht",
            moderate: "Mäßig",
            severe: "Schwer",
            critical: "Kritisch",
          },
          notesLabel: "Notizen",
          notesPlaceholder:
            "Beschreiben Sie Ihre Beobachtungen, Gefühle oder was Ihnen sonst wichtig erscheint.",
          saveButton: "Speichern",
          saving: "Speichert…",
          cancel: "Abbrechen",
        },
        dictation: {
          start: "Mikrofon verwenden",
          startAria: "Mikrofon verwenden, um einen Selbstbericht zu diktieren",
          disclosureTitle: "Vor dem Mikrofonzugriff",
          disclosureDescription:
            "Wenn Sie fortfahren, wird der Mikrofonton für die Live-Transkription an Google gestreamt, bis Sie die Aufnahme stoppen oder diese Seite verlassen. Polaris speichert die Audioaufnahme nicht. Ihrem Gesundheitsdatensatz wird erst etwas hinzugefügt, wenn Sie den Selbstbericht geprüft und gespeichert haben.",
          disclosureContinue: "Mit Mikrofon fortfahren",
          disclosureCancel: "Nicht jetzt",
          stop: "Stopp",
          cancel: "Diktat abbrechen",
          listening:
            "Hört zu... sprechen Sie natürlich und stoppen Sie dann zum Prüfen.",
          useTranscript: "Transkript verwenden",
          drafting: "Entwurf wird erstellt...",
          generated: "Aus Sprache erstellt. Vor dem Speichern prüfen.",
          safetyReminder:
            "Diese Notiz erwähnt dringende Symptome. Kontaktieren Sie den Notruf oder Ihr Behandlungsteam, wenn es ein Notfall sein könnte.",
          draftError:
            "Wir konnten die Sprache nicht automatisch strukturieren. Das Transkript wurde zur Prüfung in die Notizen übernommen.",
          apiErrors: {
            patientOnlyDraft: "Nur Patienten können Selbstberichte entwerfen.",
            patientOnlyVoice:
              "Nur Patienten können das Sprachdiktat verwenden.",
            methodNotAllowed: "Methode nicht zulässig.",
            transcriptRequired: "Transkript ist erforderlich.",
            draftUnavailable: "Sprachentwurf ist nicht konfiguriert.",
            voiceUnavailable: "Sprachdiktat ist nicht konfiguriert.",
            tokenUnavailable: "Sprachdiktat-Token wurde nicht ausgestellt.",
          },
          errors: {
            "microphone-unavailable":
              "Der Mikrofonzugriff wurde blockiert oder ist nicht verfügbar. Sie können die Notiz weiterhin tippen.",
            "token-unavailable":
              "Sprachdiktat ist derzeit nicht verfügbar. Sie können die Notiz weiterhin tippen.",
            "connection-failed":
              "Die Verbindung zum Sprachdiktat wurde getrennt. Sie können es erneut versuchen oder die Notiz tippen.",
            "not-supported":
              "Dieser Browser unterstützt kein Mikrofondiktat. Sie können die Notiz weiterhin tippen.",
          },
        },
      },
      toasts: {
        saved: "Eintrag gespeichert.",
        saveError:
          "Der Eintrag konnte nicht gespeichert werden. Bitte versuchen Sie es erneut.",
        invalid: "Bitte überprüfen Sie Ihre Eingaben.",
      },
    },
    trials: {
      breadcrumb: "Klinische Studien",
      pageTitle: "Klinische Studien finden",
      resultsExperience: {
        patientContextTemplate: "Ergebnisse für {patient}",
        eyebrow: "Ergebnisse klinischer Studien",
        title: "Studienkandidaten",
        conditionTitleTemplate: "Studienkandidaten für {condition}",
        snapshotTemplate: "Patienten-Snapshot {id} · {date}",
        noCompletedSnapshot:
          "Noch kein abgeschlossener Patienten-Snapshot vorhanden",
        reassess: "Studienkandidaten neu bewerten",
        refreshTrialResults: "Studienergebnisse aktualisieren",
        runCurrentAssessment: "Aktuelle Bewertung durchführen",
        runAssessment: "Studienkandidaten finden",
        execution: {
          ...trialProgressCopy["de"],
          waiting: "Wartend",
          running: "Wird ausgeführt",
          retrying: "Wird wiederholt",
          complete: "Abgeschlossen",
          needsAttention: "Erfordert Aufmerksamkeit",
          attemptTemplate: "Versuch {attempt}",
          priorSnapshotTemplate:
            "Das untenstehende abgeschlossene Ergebnis verwendet den früheren Patienten-Snapshot vom {date}, während neuere Datensätze bewertet werden.",
          failedWithPrior:
            "Der letzte Durchlauf konnte nicht abgeschlossen werden. Das letzte gültige Ergebnis bleibt weiterhin verfügbar.",
          failedWithoutPrior:
            "Studienkandidaten sind nicht verfügbar, da dieser Durchlauf nicht abgeschlossen werden konnte. Sie können es erneut versuchen.",
        },
        legacyWarning:
          "Historische Altsystem-Bewertung. Dieses Ergebnis ist mit aktuellen Bewertungen nicht vergleichbar.",
        filters: {
          regionLabel: "Studienkandidaten filtern",
          search: "Titel oder NCT-Identifikator suchen",
          recruitment: "Rekrutierungsstatus",
          country: "Land oder Standort",
          phase: "Studienphase",
          criterionState: "Kriterienstatus",
          all: "Alle",
          allCriterionStates: "Alle Kriterienstatus",
          noKnownConflicts: "Keine bekannten Konflikte",
          unresolved: "Ungeklärte Kriterien",
          verifiedConflicts: "Verifizierte Konflikte",
          countTemplate:
            "{filtered} von {total} Studienkandidaten · {shortlisted} in der engeren Auswahl",
          reset: "Filter zurücksetzen",
          empty: "Keine Studienkandidaten entsprechen den aktiven Filtern.",
          noCandidates:
            "Diese Bewertung wurde abgeschlossen, aber es wurden keine Studienkandidaten beibehalten.",
          noResults:
            "Es sind noch keine abgeschlossenen Ergebnisse für Studienkandidaten verfügbar.",
        },
        exports: {
          label: "Ergebnisexporte",
          print: "Drucken",
          pdf: "PDF",
          csv: "CSV",
          email: "Auswahlliste per E-Mail senden",
          copyShortlist: "Auswahlliste kopieren ({count})",
          copied: "Auswahlliste sicher kopiert.",
          copyFailed: "Auswahlliste konnte nicht kopiert werden.",
        },
        threeAnswer: {
          portfolioHeading: "Prüfauswahl",
          portfolioDescription:
            "Eine begrenzte Auswahl tragfähiger, deutlich unterschiedlicher Optionen, die zuerst geprüft werden sollten.",
          completeHeading: "Vollständige Auswahl beibehaltener Kandidaten",
          whyHeading: "Warum die Studie passen könnte",
          outlookHeading: "Screening-Aussicht",
          siteHeading: "Nächstgelegenes rekrutierendes Studienzentrum",
          confirmationHeading: "Was noch bestätigt werden muss",
          reviewDetails: "Screening-Details prüfen",
          noConfirmation:
            "Nach dieser Richtlinie wurde kein wesentlicher Bestätigungsbedarf erfasst.",
          straightLine: "Luftlinie",
          siteUnavailable: "Keine verlässliche Entfernungsangabe verfügbar",
          sourceUpdated: "Registerquelle aktualisiert",
          locationPrecision: "Standortgenauigkeit",
          remoteParticipation: "Teilnahme aus der Ferne",
          orderingHeading: "Begründung dieser Reihenfolge",
          candidateLabelTemplate: "Rang {rank}: {title} ({identifier})",
          distanceTemplate: "{distance} · {kind}",
          allOutlooks: "Alle Screening-Aussichten",
          strongApparentFit: "Offenbar hohe Übereinstimmung",
          possibleFit: "Mögliche Übereinstimmung – Bestätigung erforderlich",
          knownConflict: "Bekannter Konflikt",
          maximumDistance: "Maximale Entfernung zum Studienzentrum (km)",
          freshness: "Registeraktualität",
          allFreshness: "Alle Aktualitätsstände",
          loadFailed:
            "Die Kandidatenseite konnte nicht geladen werden. Versuchen Sie es erneut, ohne Ihre Auswahlliste zu ändern.",
          loading: "Kandidaten werden geladen…",
          loadMore: "Mehr laden",
          englishFallbackNotice:
            "Die Bezeichnungen für die drei Antworten und die automatische Prüfung wurden für die Staging-Qualifizierung maschinell übersetzt und noch nicht fachlich auf klinische Übersetzungsqualität geprüft.",
        },
        rankedTitle: "Rangierte Studienkandidaten",
        rankTemplate: "Rang {rank}",
        score: {
          label: "Relevanz-Score",
          valueTemplate: "Relevanz-Score {score}/100",
          unavailable: "In diesem Bewertungsformat nicht verfügbar",
          explanation:
            "Heuristischer Sortierwert, keine Eignungswahrscheinlichkeit.",
        },
        metadata: {
          recruitmentUnavailable: "Rekrutierungsstatus nicht gemeldet",
          phaseUnavailable: "Phase nicht gemeldet",
          locationUnavailable: "Standort nicht gemeldet",
          reviewTierTemplate: "Prüfungsstufe: {tier}",
          freshnessTemplate: "Register-Aktualität: {freshness}",
          registryVersionTemplate: "Registerversion: {version}",
        },
        evidence: {
          why: "Warum eine ärztliche Prüfung angezeigt ist",
          concern: "Wichtiges Bedenken",
          confirmation: "Was noch bestätigt werden muss",
          noConflict:
            "Kein verifizierter Konflikt erfasst; die Eignung ist noch unbestätigt.",
          noneRecorded: "Keine erfasst; dies bestätigt die Eignung nicht.",
          inclusion: "Einschlusskriterien",
          exclusion: "Ausschlusskriterien",
          unspecified: "Altdaten-Kriterien (Art nicht erfasst)",
          inclusionCountsTemplate:
            "{met} Belegt · {notMet} Nicht belegt · {unknown} Überprüfung erforderlich",
          exclusionCountsTemplate:
            "{met} Mögliche Ausschlüsse · {notMet} Ausgeschlossen · {unknown} Überprüfung erforderlich",
          unspecifiedCountsTemplate:
            "{met} Übereinstimmend · {notMet} Nicht übereinstimmend · {unknown} Überprüfung erforderlich",
          inclusionNone:
            "Für diesen Studienkandidaten wurden keine Einschlusskriterien bewertet.",
          exclusionNone:
            "Für diesen Studienkandidaten wurden keine Ausschlusskriterien bewertet.",
          inclusionKindUnavailable:
            "Dieses historische Ergebnis hat nicht erfasst, welche Befunde Einschlusskriterien waren. Führen Sie eine aktuelle Bewertung durch, um sie zu klassifizieren.",
          exclusionKindUnavailable:
            "Dieses historische Ergebnis hat nicht erfasst, welche Befunde Ausschlusskriterien waren. Führen Sie eine aktuelle Bewertung durch, um sie zu klassifizieren.",
          unspecifiedNone:
            "Für diesen Studienkandidaten wurden keine Altdaten-Kriterien bewertet.",
          inclusionMet: "Belegt",
          inclusionNotMet: "Nicht belegt",
          exclusionMet: "Möglicher Ausschluss",
          exclusionNotMet: "Ausgeschlossen",
          needsReview: "Überprüfung erforderlich",
          reviewAllTemplate: "Alle {kind}-Befunde überprüfen ({count})",
          met: "Erfüllt",
          notMet: "Nicht erfüllt",
          unknown: "Unbekannt",
          missingTemplate: "Fehlend: {items}",
          exclusionConcern:
            "Wichtiges Bedenken: Dieses Ausschlusskriterium scheint erfüllt zu sein und erfordert eine qualifizierte Überprüfung.",
          inclusionConcern:
            "Wichtiges Bedenken: Dieses Einschlusskriterium scheint nicht erfüllt zu sein und erfordert eine qualifizierte Überprüfung.",
          exclusionConcernSummaryOne:
            "1 Ausschlusskriterium könnte zutreffen. Überprüfen Sie die Details mit dem Studienteam.",
          exclusionConcernSummaryMany:
            "{count} Ausschlusskriterien könnten zutreffen. Überprüfen Sie die Details mit dem Studienteam.",
          inclusionConcernSummaryOne:
            "1 erforderliches Einschlusskriterium ist möglicherweise nicht erfüllt. Überprüfen Sie die Details mit dem Studienteam.",
          inclusionConcernSummaryMany:
            "{count} erforderliche Einschlusskriterien sind möglicherweise nicht erfüllt. Überprüfen Sie die Details mit dem Studienteam.",
          exactCriterionTemplate: "Exaktes Registerkriterium · {criterion}",
          noPatientEvidence:
            "Patientenevidenz: Für diesen Befund wurde keine erfasst.",
          patientEvidenceTemplate:
            "Patientenevidenz: {value} · {verification} · {date}",
          restrictedEvidence:
            "Patientenevidenz: Für diese Zielgruppe eingeschränkt.",
        },
        shortlist: "Auswahlliste",
        details: {
          open: "Studien- und Logistikdetails",
          close: "Studiendetails schließen",
          description: "Studienbeschreibung",
          descriptionUnavailable:
            "Die Studienbeschreibung wurde in dieser Bewertung nicht erfasst.",
          sponsor: "Sponsor",
          sponsorUnavailable: "Nicht gemeldet",
          travel: "Reiseinformationen",
          travelUnavailable:
            "Reisedistanz und Fernteilnahme wurden nicht gemeldet.",
          interventions: "Interventionen",
          sites: "Standorte und Kontakte",
          registry: "Register-Metadaten",
          contactFallback: "Registerkontakt",
        },
        latestAssessmentCard: {
          title: "Bewertung der Studienkandidaten",
          description:
            "Öffnen Sie die neueste evidenzbasierte Bewertung, einschließlich Prüfungsstufen, Kriterienbefunden, Unbekannten, Konflikten, Standorten, Kontakten und Diskussionsexporten. Dient nur zur Unterstützung des Screenings – keine Feststellung der Eignung.",
          action: "Neueste Bewertung öffnen",
        },
      },
      assessmentPdf: {
        title: "Bewertung von Studienkandidaten",
        lifecycle: "Lebenszyklus:",
        snapshotDate: "Datum des Patienten-Snapshots:",
        coverage: "Quellenabdeckung",
        retainedFailures: "beibehalten; Fehlschläge:",
        candidates: "Kandidaten",
        relevanceScore: "Relevanzwert:",
        scoreUnavailable: "In diesem Bewertungsformat nicht verfügbar",
        scoreTemplate:
          "{score}/100 (heuristisch; keine Eignungswahrscheinlichkeit)",
        freshness: "Aktualität:",
        source: "Quelle:",
        unknowns: "Unbekannte:",
        conflicts: "Bestätigte Konflikte:",
        criteria: "Kriteriennachweise und Herkunft:",
        interventions: "Interventionen:",
        sites: "Studienzentren:",
        history: "Verlauf der ärztlichen Überprüfung",
        noDispositions: "Es wurden keine Überprüfungsentscheidungen erfasst.",
        rank: "Rang",
        whyRelevant: "Warum diese Studie relevant sein könnte:",
        correctionProposed:
          "Eine Korrektur wurde vorgeschlagen; der unveränderliche maschinelle Befund wurde nicht geändert.",
        noneRecorded: "keine erfasst",
        noneReported: "keine gemeldet",
        cityUnavailable: "Stadt nicht verfügbar",
        regionUnavailable: "Region nicht verfügbar",
        countryUnavailable: "Land nicht verfügbar",
        unavailable: "nicht verfügbar",
        roleUnavailable: "Rolle nicht verfügbar",
        nameUnavailable: "Name nicht verfügbar",
        detailsUnavailable: "Details nicht verfügbar",
        retrieved: "abgerufen",
        checked: "überprüft",
        notIndependentlyChecked: "nicht unabhängig überprüft",
        screeningNotice:
          "Polaris unterstützt das Screening und die Diskussion. Es bestätigt weder Eignung, Aufnahme, Verfügbarkeit von Studienzentren noch eine vollständige weltweite Abdeckung. Das zuständige Studienzentrum und das qualifizierte Behandlungsteam müssen die Studienaufnahme überprüfen.",
        legacyNotice:
          "Historische Legacy-Bewertung. Sie ist mit aktuellen Bewertungen nicht vergleichbar und kann weder neu bewertet noch als aktuelles Screening-Ergebnis verwendet werden.",
      },
      mobileSummary: {
        text: "Erweiterter Abgleich Ihrer Diagnose und Krankengeschichte mit aktuell rekrutierenden klinischen Studien.",
        nextStep: "Abgleich starten",
      },
      pageDescriptionTemplate:
        "Entdecken Sie klinische Studien, die zu Ihrer Diagnose und Vorgeschichte passen könnten. Nutzen Sie das, um eine kurze Liste für das Arztgespräch zu erstellen.",
      printHeader: {
        title: "Polaris Export klinischer Studien",
        subtitle: "Ausgewählte Studien-Auswahlliste",
      },
      matching: {
        title: "Studien-Abgleich",
        statusLabels: {
          pending: "Ausstehend",
          queued: "Wartet",
          processing: "Läuft",
          completed: "Fertig",
          failed: "Fehlgeschlagen",
          idle: "Startbereit",
        },
        descriptions: {
          recently: "kürzlich",
          completed: "Zuletzt abgeschlossen {time}.",
          failed: "Letzter Versuch {time} nicht erfolgreich.",
          failedWithError: "Fehler beim letzten Versuch {time}: {error}",
          processing: "Suche läuft – das kann einen Moment dauern.",
          queued: "In Warteschlange für die nächste Suche.",
          idle: "Starten Sie den Abgleich, um Empfehlungen zu erhalten.",
        },
        progressPhases: {
          waiting: "Ihre Suchanfrage wird vorbereitet…",
          searching:
            "ClinicalTrials.gov wird nach passenden Studien durchsucht…",
          analyzing: "Analysiere {count} Studien anhand Ihres Profils…",
          saving: "Ergebnisse werden finalisiert…",
          done: "Abgleich abgeschlossen.",
          error: "Beim Abgleich ist ein Fehler aufgetreten.",
        },
        matches: {
          singular: "{count} Studie gefunden.",
          plural: "{count} Studien gefunden.",
          none: "Keine Studien gefunden.",
        },
        updatedLabel: "Aktualisiert {time}",
        assessment: {
          label: "Prüfungstiefe",
          descriptionTemplate:
            "Wir analysieren die ersten {limit} Studien im Detail (max. {max}). {hint}",
          selectAria: "Tiefe auswählen",
          placeholder: "Bitte wählen",
          optionTemplate: "Top {count} Studien",
          hints: {
            fastest: "Schnell (~15 s)",
            balanced: "Ausgewogen (~30–45 s)",
            deeper: "Gründlich (~1 Min)",
            thorough: "Umfassend (~2+ Min)",
          },
        },
        buttons: {
          running: "Suche läuft…",
          rerun: "Suche neu starten",
          start: "Suche starten",
        },
        advancedSearch: {
          toggleSimple: "Einfach",
          toggleAdvanced: "Erweitert",
          title: "Erweiterte Suche",
          fields: {
            conditionLabel: "Erkrankung",
            conditionPlaceholder: "z. B. metastasiertes Melanom",
            locationLabel: "Ort",
            locationPlaceholder: "Stadt/Bundesland/Land",
            biomarkersLabel: "Biomarker",
            biomarkersPlaceholder: "z. B. PD-L1-positiv, TMB-hoch, MSI-H",
            mutationsLabel: "Mutationen",
            mutationsPlaceholder: "z. B. KRAS G12C, BRAF V600E",
            keywordsLabel: "Schlüsselwörter",
            keywordsPlaceholder:
              "Zusätzliche Begriffe, Synonyme, Stadium-Infos…",
            commaSeparatedHint: "Kommagetrennte Werte",
          },
          therapyFocus: {
            label: "Therapieschwerpunkt",
            placeholder: "Automatisch",
            autoRecommended: "Auto (Empfohlen)",
            targeted: "Zielgerichtete Therapie",
            immunotherapy: "Immuntherapie",
            cell: "Zelltherapie",
          },
          strictLocation: {
            ariaLabel: "Strenger Standort",
            label: "Strenger Standortabgleich",
          },
        },
        progressLabel: "Abgleichfortschritt",
        paymentRequiredToast:
          "Bitte laden Sie Ihr Guthaben auf, um die Suche zu nutzen.",
      },
      actions: {
        shareSummaryError:
          "Bitte wählen Sie mindestens eine Studie aus, um eine Zusammenfassung zu erstellen.",
        shareSummaryMismatch:
          "Die ausgewählten Studien sind nicht mehr verfügbar. Bitte aktualisieren Sie die Seite und versuchen Sie es erneut.",
        shareSummaryBuildError:
          "Die Zusammenfassung konnte nicht erstellt werden. Bitte versuchen Sie es erneut.",
        insufficientData:
          "Wir benötigen mindestens ein Dokument oder einen Selbstbericht, um den Studien-Abgleich auszuführen.",
        cloudflareError: "Cloudflare-Umgebung nicht verfügbar.",
        startMatchingError:
          "Der Abgleich konnte nicht gestartet werden. Bitte versuchen Sie es erneut.",
        currentAssessmentUnavailable:
          "Aktuelle Bewertungen sind vorübergehend nicht verfügbar. Bitte versuchen Sie es später erneut.",
        trialIdRequired: "Studien-ID erforderlich",
        nctIdRequired: "NCT-ID erforderlich",
        trialNotFound: "Studie nicht gefunden",
        assessError:
          "Studie konnte nicht bewertet werden. Bitte versuchen Sie es erneut.",
        unsupportedAction: "Aktion nicht unterstützt.",
      },
      shareSummary: {
        titleTemplate: "Klinische Studienauswahl für {name}",
        trialLineTemplate: "• {title} (NCT {nctId}) — {details}",
        scoreTemplate: "Heuristischer Relevanzwert {score}/100",
        statusTemplate: "Status: {status}.",
        locationTemplate: "Ort: {location}.",
        sponsorTemplate: "Sponsor: {sponsor}.",
        matchedTemplate: "Berücksichtigte Profilangaben: {criteria}.",
        missingTemplate: "Unbekannte oder fehlende Kriterien: {items}.",
        footer:
          "Polaris ordnet Studien heuristisch; der Wert ist keine Wahrscheinlichkeit der Eignung. Das Studienzentrum und Ihre Ärztin oder Ihr Arzt müssen die Eignung anhand aller Kriterien bestätigen.",
      },
      toasts: {
        assessmentStarted:
          "Bewertung gestartet. Die Ergebnisse erscheinen in Kürze.",
        matchingStarted:
          "Abgleich gestartet. Wir aktualisieren die Ergebnisse, sobald sie bereit sind.",
      },
      payment: {
        creditsRequiredTitle: "Guthaben erforderlich",
        creditsRequiredDesc:
          "Sie haben nicht genügend Guthaben für den Studien-Abgleich. Jede Analyse kostet {credits} Credits.",
        availableCredits: "{count} Credit{s} verfügbar",
        freeRunsLeft:
          "{runs} kostenlose(s) Credit{s_runs} übrig ({credits} kostenlose(s) Credit{s})",
        purchaseButton: "Guthaben aufladen",
      },
      empty: {
        title: "Passende klinische Studien finden",
        description:
          "Sobald Polaris Ihre Unterlagen analysiert hat, zeigen wir Ihnen hier Studien, die zu Ihrem individuellen Profil passen könnten.",
        ctaLabel: "Zu den Dokumenten",
      },
      wizard: {
        eligibility: {
          title: "Passgenauigkeit",
          description:
            "Prüfen Sie, wie gut die gefundenen Studien zu Ihrem Profil passen.",
        },
        filters: {
          title: "Auswahl verfeinern",
          description:
            "Filtern Sie nach Standort oder Phase, um die Liste einzugrenzen.",
        },
        share: {
          title: "Teilen & Besprechen",
          description:
            "Erstellen Sie eine Zusammenfassung für Ihr Behandlungsteam.",
        },
      },
      hero: {
        title: "Studien-Assistent",
        descriptionTemplate:
          "{name}, diese Ergebnisse kombinieren Polaris-Empfehlungen mit fundierter Recherche. Prüfen Sie, warum Studien hier eingestuft wurden, überprüfen Sie unklare Kriterien, wenden Sie Filter an und erstellen Sie eine Zusammenfassung für Ihr Behandlungsteam.",
      },
      eligibility: {
        headerTitle: "Nach Relevanz geordnete Studien",
        headerDescriptionTemplate:
          "Polaris hat {total} Studien analysiert und anhand der verfügbaren Angaben aus Ihrem Gesundheitsprofil geordnet.",
        continueToFilters: "Weiter zu den Filtern",
        labels: {
          location: "Standort",
          score: "Heuristischer Relevanzwert",
          matchedCriteria: "Berücksichtigte Profilangaben",
          noCriteria: "Keine Profilangaben erfasst",
          nextSteps: "Unbekannte oder fehlende Kriterien",
          nothingOutstanding:
            "Keine unbekannten Kriterien erfasst; die Eignung ist weiterhin unbestätigt",
          matchedOn: "Gefunden am {time}",
        },
        infoTitle: "Polaris bestimmt nicht die Studieneignung",
        infoDescription:
          "Der Relevanzwert ist ein heuristischer Wert zur Einstufung von Studien anhand verfügbarer Profilangaben und keine Eignungswahrscheinlichkeit. Nur das Studienzentrum kann gemeinsam mit Ihrer Ärztin oder Ihrem Arzt die Eignung nach Prüfung aller Ein- und Ausschlusskriterien bestätigen.",
        badge: {
          recommendation: "Polaris-Empfehlung",
          research: "Recherche",
        },
        statusUnknown: "Status unbekannt",
      },
      csvHeaders: {
        nctId: "NCT-ID",
        title: "Titel",
        phase: "Phase",
        location: "Ort",
        decision: "Modellgenerierte Einstufung",
        rationale: "Begründung",
        score: "Heuristischer Relevanzwert (/100)",
      },
      filterBar: {
        country: "Land",
        decision: "Einstufung",
        phase: "Phase",
        exportSelected: "Exportieren ({count})",
        exportCsv: "CSV exportieren",
        exportPdf: "PDF exportieren",
        copySelected: "Auswahl kopieren ({count})",
        preparing: "Wird vorbereitet…",
        showingTemplate: "{count} Studien",
        all: "Alle",
      },
      grouping: {
        targeted: "Zielgerichtete Therapie",
        immunotherapy: "Immuntherapie",
        cell: "Zelltherapie",
        other: "Weitere Studien",
        trialCount: "{count} Studie{s}",
      },
      card: {
        selectAria: "{title} auswählen",
        nctPrefix: "NCT",
        score: "Heuristische Relevanz {score}/100",
        recruiting: "Rekrutierend",
        analysis: "Warum diese Studie hier eingestuft wurde",
        assessNow: "Jetzt prüfen",
        assessing: "Wird geprüft…",
        matchedCriteria: "Berücksichtigte Profilangaben",
        missingInfo: "Unbekannte oder fehlende Kriterien",
        moreTemplate: "+{count} weitere",
      },
      filters: {
        headerTitle: "Filtern & Merken",
        subtextTemplate:
          "Zeige {shown} von {total} Treffern. Wählen Sie klinische Studien aus, die Sie in Ihre Zusammenfassung aufnehmen möchten.",
        recruitingFocus: "Fokus auf {count} aktuell rekrutierende Studien.",
        recruitingDisabled: "Zeige alle Studien (auch geschlossene).",
        actions: {
          selectAllFiltered: "Alle gefilterten auswählen",
          clearSelection: "Auswahl aufheben",
          continueToShare: "Zur Zusammenfassung",
        },
        groups: {
          location: "Standort",
          decision: "Einstufung",
          status: "Status",
          all: "Alle",
          recruiting: "Aktuell rekrutierend",
          statusHint:
            "Der Filter „Aktuell rekrutierend“ zeigt Studien an, die aktuell neue Teilnehmende aufnehmen.",
        },
        card: {
          sourceRecommendation: "Empfehlung",
          sourceResearch: "Recherche",
          statusUnknown: "Unbekannt",
          phasePrefix: "Phase {phase}",
          remote: "Auch Remote",
          scoreLabel: "Heuristische Relevanz {score}/100",
          lastAssessed: "Geprüft: {time}",
          origin: "Quelle: {origin}",
          includeInSummary: "In Zusammenfassung aufnehmen",
          selected: "Ausgewählt",
          addToSummary: "Zur Zusammenfassung hinzufügen",
        },
        empty:
          "Keine klinischen Studien entsprechen den aktuellen Filtern. Versuchen Sie, die Kriterien zu erweitern.",
      },
      share: {
        headerTitle: "Teilbare Zusammenfassung",
        headerDescription:
          "Wählen Sie aus, welche klinischen Studien hervorgehoben werden sollen, und erstellen Sie eine kopierbare Übersicht für Angehörige oder Ihr Behandlungsteam.",
        actions: {
          back: "Zurück",
          preparing: "Erstelle Übersicht…",
          copySummary: "Zusammenfassung kopieren ({count})",
        },
        info: {
          title: "Warum diese Zusammenfassung teilen?",
          description:
            "Diese Zusammenfassung bündelt die wichtigsten Studienmerkmale, heuristische Relevanzwerte, unklare Kriterien und zentrale Details zur Prüfung durch Ihr Behandlungsteam. Sie können sie auch an den Polaris-KI-Assistenten übergeben, um Fragen vorzubereiten.",
          openAssistant: "Zum Assistenten",
        },
        selectedTrials: "Ausgewählte klinische Studien",
        adjustFilters:
          "Passen Sie die Filter an, um klinische Studien anzuzeigen, die Sie in die Zusammenfassung aufnehmen können.",
        summaryPreview: "Vorschau",
        readyBadge: "Bereit zum Teilen",
        placeholder:
          "Wählen Sie klinische Studien aus und klicken Sie auf „Zusammenfassung kopieren“, um ein teilbares Briefing zu erstellen.",
        toasts: {
          copied: "Zusammenfassung in die Zwischenablage kopiert.",
          readyTitle: "Zusammenfassung bereit",
          readyDescription:
            "Kopieren Sie die Zusammenfassung manuell aus der Vorschau unten.",
          selectAtLeastOne: "Bitte wählen Sie mindestens eine Studie aus.",
        },
      },
      detailModal: {
        title: "Studiendetails",
        viewOnCtGov: "Auf ClinicalTrials.gov öffnen",
        close: "Schließen",
        sections: {
          overview: "Überblick",
          eligibility: "Relevanzprüfung",
          criteria: "Berücksichtigte Profilangaben",
          missingInfo: "Unbekannte oder fehlende Kriterien",
          whyFit: "Warum diese Studie hier eingestuft wurde",
          doubleCheck: "Zu prüfende Eignungskriterien",
          participation: "Teilnahme",
          nextSteps: "Nächste Schritte",
        },
        labels: {
          nctId: "NCT-ID",
          title: "Titel",
          status: "Status",
          phase: "Phase",
          location: "Ort",
          sponsor: "Sponsor",
          decision: "Modellgenerierte Einstufung",
          rationale: "Begründung",
          matchLevel: "Heuristische Relevanz",
          score: "Heuristischer Relevanzwert",
          scoreValueTemplate: "{score}/100",
          matchedOn: "Gefunden am",
          source: "Quelle",
          origin: "Abgeglichen über",
          none: "Keine",
          notSpecified: "Nicht angegeben",
          matchedCriteria: "Berücksichtigte Profilangaben",
          therapyFocus: "Therapieschwerpunkt",
          therapyFocusUnknown: "Therapieschwerpunkt nicht ermittelt",
          needsClarification: "Unbekannte oder fehlende Kriterien",
          matchStrength: "Heuristischer Relevanzwert",
          matchedUnknown: "Abgleichszeitpunkt nicht verfügbar",
          criteriaMet: "Erfüllt",
          criteriaNotMet: "Nicht erfüllt",
          criteriaUnclear: "Unklar",
          registryUpdated: "Register aktualisiert am {date}",
          scoreBreakdown: "Punkteaufschlüsselung",
        },
        summary: {
          title: "Zusammenfassung",
          description:
            "Wichtige Fakten zur Besprechung mit Ihrem Behandlungsteam oder Angehörigen.",
        },
        buttons: {
          rerun: "Neu bewerten",
          assessing: "Wird bewertet…",
        },
        notes: {
          safety:
            "Polaris bestimmt nicht die Studieneignung. Der Relevanzwert ist keine Eignungswahrscheinlichkeit; das Studienzentrum und Ihr Behandlungsteam müssen die Eignung und Logistik anhand der vollständigen Kriterien bestätigen.",
          focus:
            "Wir fokussieren uns zuerst auf Studien zu zielgerichteten Therapien, Immuntherapien und Zelltherapien. Führen Sie den Abgleich erneut durch, sobald neue Unterlagen oder Biomarker vorliegen.",
        },
        fallbacks: {
          rationale:
            "Eine Relevanzbegründung wird hier angezeigt, sobald Polaris die verfügbaren Profilangaben geprüft hat.",
          noMissing:
            "Es wurden keine unbekannten oder fehlenden Kriterien erfasst. Dies bedeutet nicht, dass jedes Kriterium erfüllt ist; das Studienzentrum und Ihr Behandlungsteam müssen die vollständigen Ein- und Ausschlusskriterien prüfen.",
        },
        therapyFocus: {
          targeted: "Zielgerichtete Therapie",
          immunotherapy: "Immuntherapie",
          cell: "Zelltherapie",
        },
      },
    },
    deepSearch: {
      breadcrumb: "Tiefenrecherche",
      pageTitle: "Tiefenrecherche",
      mobileSummary: {
        text: "Durchsuchen Sie medizinische Forschung und erhalten Sie quellengestützte Zusammenfassungen basierend auf Ihren Gesundheitsakten.",
        nextStep: "Neue Recherche starten",
      },
      pageDescription:
        "Durchsuchen Sie die medizinische Forschung und erhalten Sie eine quellengestützte Zusammenfassung basierend auf Ihrer Frage und Ihren Unterlagen. Nutzen Sie dies, wenn Sie Quellen für das Gespräch mit Ihrem Behandlungsteam benötigen.",
      reportModal: {
        userQuestionLabel: "Frage des Nutzers",
        reportTitle: "Polaris-Tiefenrecherche-Bericht",
        reportSubtitle: "Umfassende Literaturrecherche mit Quellenangaben",
        clinicalQuestionTitle: "Klinische Fragestellung",
      },
      newSearch: {
        label: "Was sollen wir recherchieren?",
        title: "Neue Suche starten",
        description:
          "Beschreiben Sie Ihre klinische Frage oder Entscheidungssituation.",
        placeholder:
          "Beispiel: Zielgerichtete Therapien und Kombinationsstrategien bei metastasiertem ER+/HER2- Brustkrebs nach CDK4/6-Progression untersuchen.",
        button: "Recherche starten",
        buttonLoading: "Recherche wird gestartet…",
        helper:
          "Wir führen einen 3-stufigen Workflow aus KI und Google-Suche durch: Zuerst breit ansetzen, vielversprechende Ansätze vertiefen und anschließend anhand von Fallstudien und klinischen Studien validieren.",
        suggestionsLabel: "Brauchen Sie Inspiration?",
        suggestions: [
          "Was sind die neuesten Behandlungsoptionen für meine Krebsart und mein Stadium?",
          "Vergleichen Sie Nebenwirkungen und Wirksamkeit meiner aktuellen Behandlungsalternativen.",
          "Was bedeuten meine Biomarker-Ergebnisse für meine Behandlungsoptionen?",
          "Erkunden Sie verfügbare Immuntherapie-Optionen für meine Erkrankung.",
        ],
        placeholderTitle: "Starten Sie Ihre erste Tiefenrecherche",
        placeholderDescription:
          "Sagen Sie uns, was wir recherchieren sollen, und wir starten einen 3-stufigen Prozess mit KI und Google-Suche.",
        badges: {
          geminiWithSearch: "KI + Google-Suche",
          rounds: "3 Runden",
          references: "Referenzen: Textzitate + kuratierte Quellen",
        },
        toastSuccess:
          "Recherche in die Warteschlange eingereiht. Wir benachrichtigen Sie, sobald sie abgeschlossen ist.",
        toastError:
          "Recherche konnte nicht gestartet werden. Bitte versuchen Sie es erneut.",
        paymentRequiredToast:
          "Fügen Sie Credits hinzu, um einen Recherchelauf zu starten.",
      },
      previousSearches: {
        title: "Bisherige Suchen",
        description:
          "Wählen Sie einen Bericht aus, um die vollständigen Ergebnisse, die Rundenaufschlüsselung und Quellen anzuzeigen.",
        empty: "Noch keine Suchen. Starten Sie oben Ihre erste Anfrage.",
        filterPlaceholder: "Filtern nach Diagnose, Biomarker oder Behandlung",
        clearFilter: "Löschen",
        noMatches: "Keine Suchen entsprechen Ihrem Filter.",
        placeholderTitle:
          "Wählen Sie einen Bericht aus, um Ergebnisse zu sehen",
        placeholderDescription:
          "Nutzen Sie die linke Leiste, um einen Bericht zu öffnen oder eine neue Anfrage zu starten.",
        viewLatest: "Neuesten Bericht anzeigen",
      },
      errors: {
        queryTooShort:
          "Bitte beschreiben Sie genauer, was wir recherchieren sollen (mind. 8 Zeichen).",
        insufficientData:
          "Für eine Tiefenrecherche benötigen wir mindestens ein Dokument oder einen Selbstbericht.",
        unknownAction: "Unbekannte Aktion",
        roundSummaryFallback:
          "Für diese Runde konnte keine Zusammenfassung erstellt werden.",
      },
      apiErrors: {
        reportIdRequired: "Berichts-ID ist erforderlich",
        patientIdRequired: "Patienten-ID ist erforderlich",
        reportNotFound: "Bericht nicht gefunden",
      },
      credits: {
        title: "Guthaben erforderlich",
        description:
          "Sie haben nicht genügend Credits für eine Tiefenrecherche. Jede Analyse kostet {credits} Credits.",
        available: "{count} Credit{s} verfügbar",
        freeTrial:
          "{runs} kostenlose Ausführung{s_runs} verbleibend ({credits} Test-Credit{s_credits})",
        purchase: "Credits kaufen",
      },
      reportViewer: {
        disclaimer:
          "Die Tiefenrecherche durchläuft derzeit drei automatisierte Rechercherunden. Die Ergebnisse ersetzen keine ärztliche Beratung.",
        tabs: {
          answer: "Antwort",
          sources: "Quellen",
          details: "Details",
        },
        actions: {
          copy: "Kopieren",
          print: "Drucken",
        },
        toasts: {
          copied: "Bericht in die Zwischenablage kopiert.",
          copyFailed: "Bericht konnte nicht kopiert werden.",
        },
        helpers: {
          queued:
            "Ihre Tiefenrecherche ist in der Warteschlange und startet in Kürze…",
          processing:
            "Quellen werden recherchiert und analysiert. Das kann ein paar Minuten dauern…",
          failed:
            "Während der Suche ist ein Fehler aufgetreten. Bitte versuchen Sie es erneut.",
          groundingUnavailable:
            "Die Recherchequellen konnten nach mehreren Versuchen nicht verifiziert werden. Es wurden keine Credits verwendet. Starten Sie eine neue Suche, um es erneut zu versuchen.",
          evidenceValidationFailed:
            "Die Recherchebelege konnten nach mehreren Versuchen nicht sicher validiert werden. Es wurden keine Credits verwendet. Starten Sie eine neue Suche, um es erneut zu versuchen.",
        },
        emptyTitle: "Tiefenrecherche-Bericht",
        emptyDescription:
          "Wählen Sie eine frühere Suche aus, um die Ergebnisse anzuzeigen.",
        emptyHelper:
          "Starten Sie eine neue Tiefenrecherche, um einen maßgeschneiderten Recherchebericht mit Textzitaten zu erstellen.",
        headerTitle: "KI-Tiefenrecherche",
        answer: {
          keySourcesTitle: "Wichtige Quellen",
          keySourcesDescription:
            "Einige Quellen, die diese Zusammenfassung stützen.",
          viewAllSources: "Alle Quellen ansehen",
        },
        status: {
          completed: "Abgeschlossen",
          failed: "Fehlgeschlagen",
          researching: "Recherche läuft…",
          queued: "Wartet…",
          round1: "Runde 1: Überblick",
          round2: "Runde 2: Vertiefung",
          round3: "Runde 3: Validierung",
          generating: "Abschlussbericht wird erstellt…",
        },
        progressLabel: "Rundenfortschritt",
        patientContext: {
          title: "Berücksichtigter Kontext",
          description:
            "Profil-Snapshot und Biomarker, die an den Recherche-Worker übermittelt wurden.",
          contextTitle: "Kontext-Snapshot",
          contextEmpty: "Kein Kontext-Snapshot verfügbar.",
          biomarkerTitle: "Biomarker",
          biomarkerEmpty: "Keine Biomarker verfügbar.",
        },
        rounds: {
          title: "Rechercherunden",
          description:
            "Jede Runde baut auf der vorherigen auf, um qualitativ hochwertigere Evidenz zu liefern.",
          awaitingFirst: "Warten auf die Ergebnisse der ersten Runde…",
          queuedTemplate: "{count} Runde(n) ausstehend.",
          badgeTemplate: "Runde {n}",
          inProgress: "Läuft…",
          toggleDetails: "Rundendetails ein-/ausblenden",
          queryPrefix: "Suchanfrage:",
          keyFindings: "Wichtige Erkenntnisse",
          recommendationsTitle: "Vorgeschlagene nächste Schritte",
        },
        details: {
          technicalTitle: "Technische Details",
          technicalDescription:
            "Rohdaten aus jeder Rechercherunde (können umfangreich sein).",
          showTechnicalDetails: "Technische Details anzeigen",
          hideTechnicalDetails: "Technische Details ausblenden",
        },
        mainReport: {
          title: "Abschlussbericht",
          description: "",
          pending:
            "Der Abschlussbericht erscheint, sobald alle Runden abgeschlossen sind.",
        },
        references: {
          title: "Quellen",
          description:
            "Textzitate verweisen auf die unten aufgeführte Quellenliste.",
        },
      },
      reportCard: {
        status: {
          queued: "Wartet",
          processing: "Läuft",
          completed: "Abgeschlossen",
          failed: "Fehlgeschlagen",
        },
        inProgress: "In Arbeit",
        citationsLabel: "Quellen",
        readyLabel: "Bericht liegt vor",
        roundProgressTemplate: "Rundenfortschritt {done} / {total}",
      },
      citations: {
        empty:
          "Quellenangaben erscheinen hier, sobald mindestens eine Runde abgeschlossen ist.",
        viewSource: "Ansehen",
        publishedPrefix: "Veröffentlicht: ",
        accessedPrefix: "Abgerufen: ",
      },
    },
    molecularTumorBoard: {
      breadcrumb: "Hilfe zum Genomikbericht",
      pageTitle: "Hilfe zum Genomikbericht",
      mobileSummary: {
        text: "Erhalten Sie eine klarere Zusammenfassung Ihrer Pathologie- und Genomikberichte, um sich auf Ihren nächsten Besuch vorzubereiten.",
        nextStep: "Bericht erstellen",
      },
      title: "Hilfe zum Genomikbericht",
      description:
        "Erhalten Sie eine klarere Zusammenfassung Ihrer Pathologie- und Genomikberichte. Nutzen Sie das, wenn Sie Ergebnisse durchgehen oder Fragen für Ihr Behandlungsteam vorbereiten.",
      printHeader: {
        title: "Polaris Molekulares Tumorboard – Bericht",
        subtitle:
          "Präzisionsonkologische Interpretation von Pathologie und Genomik",
      },
      actions: {
        generate: "Bericht erstellen",
        refresh: "Status aktualisieren",
        openDocuments: "Dokumente öffnen",
        recheckSources: "Berichte erneut prüfen",
        creditCost: "Verwendet {credits} Credits pro Bericht.",
        copy: "Bericht kopieren",
        retry: "Generierung wiederholen",
        print: "Bericht drucken",
      },
      requirements: {
        pathology: "Pathologiebericht",
        genomics: "Genetik-/Mutationsbericht",
        found: "Gefunden",
        missing: "Fehlt",
        updatedLabel: "Aktualisiert",
        missingPathology:
          "Laden Sie einen Pathologiebericht hoch (oder kennzeichnen Sie den Dokumenttyp mit „pathology“).",
        missingGenomics:
          "Laden Sie einen Genom-/Mutationsbericht hoch (oder kennzeichnen Sie den Dokumenttyp mit „genomic“, „mutation“ oder „NGS“).",
        hint: "Tipp: Wenn Berichte hochgeladen sind, aber nicht erkannt werden, öffnen Sie die Dokumentdetails (Dokumente → Aktionen → Details ansehen) und ergänzen Sie im Titel oder Dokumenttyp „pathology“ und „genomic“.",
      },
      sections: {
        executive: "Zusammenfassung der klinischen Ergebnisse",
        variants: "Variantenanalyse und biologische Bedeutung",
        pathway: "Signalweg-Analyse",
        therapeutic: "Therapeutische Implikationen",
        immunotherapy: "Immuntherapie-Beurteilung",
        cellTherapy: "Zelltherapie-Beurteilung",
        hereditary: "Erbliches Krebsrisiko",
        references: "Referenzen",
        patientBottomLine: "Patientenfreundliche Kernaussage",
        caseFacts: "Was wir in Ihren Berichten gelesen haben (nur Fakten)",
        keyTakeaways: "Wichtigste Erkenntnisse (was jetzt am meisten zählt)",
        variantInterpretation:
          "Interpretation Variante für Variante (pro Veränderung)",
        trials: "Klinische Studien",
        nextSteps: "Nächste Schritte + Fragen für Ihr Behandlungsteam",
        uncertainty: "Fehlende Daten / Unsicherheit",
      },
      sectionsShort: {
        executive: "Überblick",
        variants: "Varianten",
        pathway: "Signalwege",
        therapeutic: "Therapie",
        immunotherapy: "Immuntherapie",
        cellTherapy: "Zelltherapie",
        hereditary: "Erblich",
        references: "Quellen",
        patientBottomLine: "Kernaussage",
        caseFacts: "Fakten",
        keyTakeaways: "Kernaussagen",
        variantInterpretation: "Variantendetails",
        trials: "Studien",
        nextSteps: "Nächste Schritte",
        uncertainty: "Unsicherheit",
      },
      patientOverview: {
        backToOverview: "Zurück zur Übersicht",
        disclaimerTitle: "Wichtig",
        disclaimerDescription:
          "Dieser Bericht dient der Information und kann unvollständig sein. Bitte prüfen Sie Details in Ihren Originalberichten und besprechen Sie sie mit Ihrem Behandlungsteam.",
        summaryTitle: "In einfachen Worten",
        summaryDescription:
          "Eine kurze Zusammenfassung basierend auf Ihren Pathologie- und Genomikberichten.",
        summaryEmpty:
          "Wir konnten in diesem Bericht keinen kurzen Zusammenfassungsabschnitt finden. Öffnen Sie den vollständigen Bericht, um Details zu prüfen.",
        factsTitle: "Was wir in Ihren Berichten gelesen haben",
        factsDescription:
          "Direkt aus dem hochgeladenen Pathologie-/Genomiktext extrahierte Befunde.",
        factsEmpty:
          "Kein expliziter Nur-Fakten-Abschnitt gefunden. Öffnen Sie den vollständigen Bericht, um Details zu prüfen.",
        keyTakeawaysTitle: "Was jetzt am wichtigsten ist",
        keyTakeawaysDescription:
          "Befunde mit hoher Relevanz für Ihr nächstes Onkologiegespräch.",
        keyTakeawaysEmpty:
          "Kein Abschnitt mit wichtigsten Erkenntnissen gefunden. Öffnen Sie den vollständigen Bericht, um Details zu prüfen.",
        variantsTitle: "Erwähnte wichtige Genveränderungen",
        variantsDescription:
          "Wenn etwas nicht stimmt, verlassen Sie sich auf den Original-Genomikbericht (OCR kann Fehler enthalten).",
        variantsEmpty:
          "Öffnen Sie den vollständigen Bericht, um die vollständige Gen-/Varianten-Aufschlüsselung zu sehen.",
        openVariantDetails: "Gen-/Variantendetails öffnen",
        nextStepsTitle: "Was als Nächstes zu tun ist",
        nextStepsDescription:
          "Ein paar Ideen, wie Sie diesen Bericht sicher nutzen können.",
        nextSteps: [
          "Bringen Sie diesen Bericht zu Ihrem nächsten Termin mit (oder teilen Sie ihn mit Ihrem Unterstützungskreis).",
          "Fragen Sie, welche Genveränderungen derzeit am wichtigsten sind und ob einige unklar sind.",
          "Fragen Sie nach zielgerichteter Therapie, Immuntherapie und klinischen Studien, die für Ihre Situation infrage kommen könnten.",
          "Fragen Sie, ob eine genetische Beratung für Sie oder Ihre Familie empfohlen wird.",
        ],
        uncertaintyTitle: "Was unklar ist oder fehlt",
        uncertaintyDescription:
          "Datenlücken oder Mehrdeutigkeiten, die die Interpretation verändern könnten.",
        uncertaintyEmpty:
          "Kein expliziter Unsicherheits-Abschnitt gefunden. Öffnen Sie den vollständigen Bericht, um Details zu prüfen.",
        openReferences: "Quellen anzeigen",
        openClinicalDetails: "Vollständigen Bericht ansehen",
        questionsTitle: "Fragen",
        questionsDescription:
          "Nutzen Sie diese, um ein Gespräch mit Ihrem Team zu führen.",
        questions: [
          "Welche Befunde sind für meine Behandlungsentscheidungen am wichtigsten?",
          "Sind Ergebnisse auf Basis meiner Berichte unsicher oder fehlen welche?",
          "Deuten Befunde auf eine zielgerichtete Therapie oder eine Studie hin, nach der ich fragen sollte?",
          "Ist eine Immuntherapie in meinem Fall wahrscheinlich hilfreich, und warum?",
          "Sollte ich eine genetische Beratung wegen eines erblichen Krebsrisikos in Betracht ziehen?",
        ],
      },
      history: {
        title: "Verlauf",
        description:
          "Frühere Interpretationen der Molekularpathologie erneut öffnen.",
        empty: "Noch keine Interpretationen der Molekularpathologie.",
        runLabel: "Lauf",
        reportReadyLabel: "Bericht bereit",
        runNumberTemplate: "Lauf #{id}",
      },
      viewer: {
        title: "Bericht",
        description:
          "Aktualisieren, um den aktuellen Status der molekularen Analyse abzurufen.",
        documentsLabel: "Dokumente",
        empty:
          "Wählen Sie einen Lauf aus, um Status und Ergebnisse anzuzeigen.",
        emptyDescription:
          "Wählen Sie einen Lauf aus dem Verlauf oder starten Sie eine neue Analyse, um die Ergebnisse hier zu sehen.",
        runCreated: "Erstellt",
        deepResearchAgent: "KI‑Molekulares Tumorboard",
        processingHint:
          "Die molekulare Analyse läuft. Aktualisieren Sie später, um den Bericht abzurufen.",
        queuedHint:
          "In der Warteschlange. In Kürze aktualisieren, um den Fortschritt zu prüfen.",
        failedHint:
          "Die Analyse ist fehlgeschlagen. Sie können nach Prüfung Ihrer Berichte erneut starten.",
        emptyReportHint:
          "Noch kein Bericht verfügbar. Aktualisieren Sie, um auf Fertigstellung zu prüfen.",
        references: {
          openSource: "Quelle öffnen",
          empty:
            "Nummerierte Referenzen konnten nicht automatisch erkannt werden. Unten wird das rohe Referenz-Markdown angezeigt.",
        },
      },
      status: {
        queued: "In Warteschlange",
        processing: "In Bearbeitung",
        completed: "Abgeschlossen",
        failed: "Fehlgeschlagen",
      },
      errors: {
        unknown_intent: "Unbekannte Aktion.",
        missing_sources:
          "Bitte laden Sie sowohl einen Pathologiebericht als auch einen Genom-/Mutationsbericht hoch.",
        task_id_required: "Task-ID ist erforderlich.",
        payment_required:
          "Fügen Sie Credits hinzu, um einen Bericht zu erstellen.",
        unknown_error: "Ein unbekannter Fehler ist aufgetreten.",
      },
      toasts: {
        started: "Interpretation der Molekularpathologie gestartet.",
        refreshed: "Status aktualisiert.",
        alreadyLatest: "Der aktuelle Bericht entspricht bereits den Eingaben.",
        failed: "Etwas ist schiefgelaufen. Bitte erneut versuchen.",
        paymentRequired:
          "Fügen Sie Credits hinzu, um einen Bericht zu erstellen. Diese Analyse verwendet {credits} Credits.",
        copied: "Bericht in die Zwischenablage kopiert.",
      },
    },
    guidelines: {
      versionTemplate: "Version {version}",
      versionWithDateTemplate: "Version {version} ({date})",
      printHeader: {
        title: "Polaris Leitlinienanalyse-Bericht",
        subtitle: "NCCN-konforme Analyse der Behandlungsleitlinien-Einhaltung",
      },
      markdown: {
        executiveSummary: "Zusammenfassung",
        diagnosis: "Diagnose",
        oneLineSummary: "Ein-Satz-Zusammenfassung",
        tnmStaging: "TNM-Staging",
        molecularProfile: "Molekulares Profil",
        criticalDataGaps: "Kritische Datenlücken",
        treatmentStrategy: "Behandlungsstrategie",
        treatmentPaths: "Behandlungspfade",
        suggestedTimeline: "Vorgeschlagener Zeitplan",
        clinicalTrialKeywords: "Schlüsselwörter für klinische Studien",
        toxicitySafety: "Toxizität & Sicherheitsmanagement",
        sideEffectMatrix: "Nebenwirkungsmatrix",
        prehabilitationPlan: "Prähabilitationsplan",
        holisticCare: "Ganzheitliche Versorgung",
        nutritionStrategy: "Ernährungsstrategie",
        supplementInteractions:
          "Wechselwirkungen mit Nahrungsergänzungsmitteln",
        psychosocial: "Psychosoziale Unterstützung",
        labels: {
          tumor: "Tumor",
          nodes: "Lymphknoten",
          metastasis: "Metastasen",
          clinicalStage: "Klinisches Stadium",
          stageExplanation: "Erläuterung des Stadiums",
          visualImplication: "Visuelle Auswirkung",
          prognosticImplication: "Prognostische Bedeutung",
          urgency: "Dringlichkeit",
          mechanism: "Mechanismus",
          protocol: "Protokoll",
          contraindications: "Gegenanzeigen",
          estimatedDuration: "Geschätzte Dauer",
          description: "Beschreibung",
          phase: "Phase",
          keywords: "Schlüsselwörter",
          acute: "Akut",
          cumulative: "Kumulativ",
          longTerm: "Langfristig",
          timing: "Zeitpunkt",
          rationale: "Begründung",
          dietaryApproach: "Ernährungsansatz",
          recommendations: "Empfehlungen",
          biomarker: "Biomarker",
          result: "Ergebnis",
          type: "Typ",
          significance: "Bedeutung",
          interaction: "Wechselwirkung",
          missingTest: "Fehlender Test",
          heritableRiskAnalysis: "Analyse des erblichen Risikos",
          familialPattern: "Familiäres Muster",
          caregiverGuidance: "Hinweise für Angehörige und Pflegende",
          context: "Kontext",
          doctorDiscussionGuide: "Leitfaden für das Arztgespräch",
        },
      },
      components: {
        diagnosis: {
          summary: {
            title: "Diagnose-Zusammenfassung",
          },
          tnm: {
            title: "TNM-Staging im Detail",
            tumor: "T - Tumor",
            visualImplication: "Visuelle Auswirkung:",
            nodes: "N - Lymphknoten",
            prognosticImplication: "Prognostische Bedeutung:",
            metastasis: "M - Metastasen",
            clinicalStage: "Klinische Stadiengruppe",
            notAvailable: "Keine TNM-Staging-Informationen verfügbar",
            notAvailableDesc:
              "Staging-Details wurden in Ihren medizinischen Unterlagen nicht gefunden. Bitte besprechen Sie dies mit Ihrem Onkologen, um vollständige Staging-Informationen zu erhalten.",
          },
          molecular: {
            title: "Molekulares & biologisches Profil (der „Fingerabdruck“)",
            understanding: "Biomarker verstehen:",
            prognosticLabel: "Prognostische Marker:",
            prognosticDesc: "Zeigen an, wie aggressiv die Erkrankung ist",
            predictiveLabel: "Prädiktive Marker:",
            predictiveDesc: "Zeigen an, welche Medikamente am besten wirken",
            bothLabel: "Beides:",
            bothDesc:
              "Marker mit sowohl prognostischem als auch prädiktivem Wert",
          },
          gaps: {
            title: "Kritische Datenlücken (Handlungsbedarf)",
            nextSteps: "Nächste Schritte:",
            requestTests:
              "Bitten Sie Ihren Onkologen umgehend um diese Tests. Diese Tests sind gemäß NCCN-Leitlinien für eine optimale Therapieplanung erforderlich.",
          },
        },
        doctorQuestions: {
          title: "Leitfaden für das Arztgespräch",
          howToUse: {
            title: "So nutzen Sie diesen Leitfaden:",
            description:
              "Diese Fragen sind auf Ihre medizinische Situation zugeschnitten und sollen Ihnen helfen, ein produktives Gespräch mit Ihrem Onkologen zu führen. Sie können sie gern in Ihre Notizen kopieren oder diese Seite ausdrucken und zum Termin mitnehmen.",
          },
          copyAll: "Alle Fragen kopieren",
          critical: {
            title: "Kritische Fragen",
            description:
              "Diese Fragen betreffen dringende oder entscheidende Aspekte Ihrer Versorgung und sollten so bald wie möglich besprochen werden.",
          },
          important: {
            title: "Wichtige Fragen",
            description:
              "Diese Fragen helfen, wichtige Therapieentscheidungen zu klären und Ihren Versorgungsplan zu optimieren.",
          },
          helpful: {
            title: "Hilfreiche Fragen",
            description:
              "Diese Fragen können zusätzliche Einblicke liefern und helfen, Ihre Erkrankung und Behandlung besser zu verstehen.",
          },
          noQuestions:
            "Keine spezifischen Fragen identifiziert. Bitte besprechen Sie Ihren Behandlungsplan und alle Anliegen mit Ihrem Onkologen.",
          whyMatters: "Warum das wichtig ist:",
          copied: "Kopiert!",
          copy: "Kopieren",
          toasts: {
            questionCopied: "Frage in die Zwischenablage kopiert",
            allCopied: "Alle Fragen in die Zwischenablage kopiert",
          },
        },
        executiveSummary: {
          assessment: {
            compliant: "Konform",
            partiallyCompliant: "Teilweise konform",
            needsOptimization: "Optimierungsbedarf",
            criticalGaps: "Kritische Lücken",
          },
          overallAssessment: {
            title: "Gesamtbewertung",
            statusLabel: "NCCN-Konformitätsstatus:",
            scoreLabel: "Konformitäts-Score:",
            scoreVisualization: "Punktzahl-Visualisierung:",
          },
          summary: {
            title: "Zusammenfassung",
          },
          insights: {
            title: "Was dieser Bericht enthält",
            diagnosis: {
              title: "Präzisionsdiagnose",
              description:
                "TNM-Staging, molekulares Profil und identifizierte Datenlücken",
            },
            treatment: {
              title: "Therapiestrategie",
              description:
                "Evidenzbasierte Therapieoptionen, Zeitplan und klinische Studien",
            },
            toxicity: {
              title: "Toxizitätsmanagement",
              description:
                "Nebenwirkungsprofile und Vorbereitungsschritte vor Therapiebeginn",
            },
            holistic: {
              title: "Ganzheitliche Versorgung",
              description:
                "Ernährungsstrategien, Supplement-Interaktionen und Familienaspekte",
            },
            questions: {
              title: "Arztfragen",
              description:
                "Priorisierte Fragen, zugeschnitten auf Ihre spezifische Situation",
            },
            trials: {
              title: "Klinische Studien",
              keyword: "Studien-Matching-Schlüsselwort",
              keywordSingular: "Studien-Matching-Schlüsselwort",
              keywordPlural: "Studien-Matching-Schlüsselwörter",
              identified: "identifiziert",
            },
          },
          disclaimer: {
            title: "📋 Dieser Bericht soll Sie stärken",
            description:
              "Diese umfassende Analyse soll Ihnen helfen, Ihre Diagnose und Therapieoptionen im Detail zu verstehen. Sie ersetzt keine professionelle medizinische Beratung. Besprechen Sie die Inhalte dieses Berichts immer mit Ihrem Onkologie-Team, bevor Sie Therapieentscheidungen treffen.",
          },
        },
        holistic: {
          patterns: {
            likelyFamilial: "Wahrscheinlich familiär (erblich)",
            possiblyFamilial: "Möglicherweise familiär",
            likelySporadic: "Wahrscheinlich sporadisch (nicht erblich)",
          },
          nutritional: {
            title: "Ernährungspräzision",
            dietaryApproach: "Ernährungsstrategie:",
            specificRecommendations: "Konkrete Empfehlungen:",
            supplementInteractions:
              "Wechselwirkungen mit Nahrungsergänzungsmitteln:",
            important: "Wichtig:",
            supplementWarning:
              "Einige Nahrungsergänzungsmittel können Ihre Behandlung beeinträchtigen. Besprechen Sie diese Liste mit Ihrem Onkologen, bevor Sie Nahrungsergänzungsmittel, pflanzliche Präparate oder Vitamine einnehmen.",
            notAvailable:
              "Informationen zur Ernährungsstrategie nicht verfügbar",
            table: {
              supplement: "Nahrungsergänzungsmittel",
              interaction: "Interaktion",
              recommendation: "Empfehlung",
            },
          },
          psychosocial: {
            title: "Psychosoziale & familiäre Aspekte",
            heritableRisk: "Analyse des erblichen Risikos:",
            geneticCounseling: "Genetische Beratung empfohlen:",
            geneticCounselingDesc:
              "Basierend auf der Analyse könnten Sie von einer genetischen Beratung und Tests profitieren. Dies kann helfen, erblich bedingte Krebssyndrome (wie das Lynch-Syndrom oder BRCA-Mutationen) zu identifizieren, die Behandlungsentscheidungen und Screening-Empfehlungen für Familienmitglieder beeinflussen könnten.",
            caregiver: "Für Ihre Betreuungspersonen:",
          },
        },
        toxicity: {
          matrix: {
            title: "Personalisierte Nebenwirkungsmatrix",
            understanding: "Nebenwirkungen verstehen:",
            acuteLabel: "Akut/sofort:",
            acuteDesc:
              "Nebenwirkungen, die während oder kurz nach der Behandlung auftreten (z. B. Übelkeit, Infusionsreaktionen)",
            cumulativeLabel: "Kumulativ:",
            cumulativeDesc:
              "Nebenwirkungen, die sich mit wiederholten Dosen im Laufe der Zeit verschlimmern oder ansammeln (z. B. Neuropathie, Müdigkeit, Anämie)",
            longTermLabel: "Langfristig/latent:",
            longTermDesc:
              "Nebenwirkungen, die Monate oder Jahre nach der Behandlung auftreten können (z. B. Kardiotoxizität, sekundäre Malignome)",
            importantNote: "Wichtiger Hinweis:",
            importantNoteDesc:
              "Diese Nebenwirkungen sind den spezifischen Medikamenten Ihres vorgeschlagenen Behandlungsplans zugeordnet. Nicht alle Patienten erleben alle Nebenwirkungen. Ihr medizinisches Team wird Sie engmaschig überwachen und unterstützende Maßnahmen anbieten, um auftretende Nebenwirkungen zu behandeln.",
          },
          prehab: {
            title: "Prähabilitationsplan",
            preparing: "Vorbereitung auf die Behandlung:",
            preparingDesc:
              "Diese Maßnahmen sollten vor Beginn der Behandlung erfolgen, um Risiken zu minimieren und Ihren Körper optimal auf die Therapie vorzubereiten. Besprechen Sie jeden Punkt mit Ihrem Behandlungsteam.",
            notAvailable:
              "Derzeit keine spezifischen Prähabilitationsempfehlungen identifiziert.",
          },
        },
        treatmentStrategy: {
          decisionTree: {
            title: "Therapie-Entscheidungsbaum",
            understanding: "Therapiepfade verstehen:",
            understandingDesc:
              "Die NCCN-Leitlinien bieten mehrere Behandlungsansätze. Jeder Pfad unten stellt eine gültige Therapiestrategie mit unterschiedlichen Überlegungen dar. Besprechen Sie mit Ihrem Onkologen, welcher Pfad für Ihre Situation am besten ist.",
            notAvailable:
              "Therapie-Entscheidungsbaum nicht verfügbar. Bitte besprechen Sie Behandlungsoptionen mit Ihrem Onkologen.",
          },
          timeline: {
            title: "Behandlungszeitplan",
            phases: "Behandlungsphasen:",
            phasesDesc:
              "Diese Zeitleiste zeigt die erwartete Abfolge der Versorgung und die geschätzte Dauer jeder Phase. Tatsächliche Zeitpläne können je nach Ansprechen und Nebenwirkungen variieren.",
            notAvailable: "Behandlungszeitplan nicht verfügbar",
          },
          trials: {
            title: "Abgleich klinischer Studien",
            howToFind: "So finden Sie relevante Studien:",
            howToFindDescPrefix:
              "Verwenden Sie diese Suchbegriffe zur Suche auf ",
            howToFindDescSuffix:
              "oder fragen Sie Ihren Onkologen nach Studien, die zu Ihren spezifischen Mutationen passen.",
            keywords: "Suchbegriffe:",
          },
        },
        utils: {
          priority: {
            critical: "Kritisch",
            important: "Wichtig",
            helpful: "Hilfreich",
            unknown: "Unbekannte Priorität",
          },
          urgency: {
            immediate: "Sofort",
            high: "Hoch",
            moderate: "Moderat",
            unknown: "Unbekannte Dringlichkeit",
          },
          markerType: {
            prognostic: "Prognostisch",
            predictive: "Prädiktiv",
            both: "Beides",
            unknown: "Unbekannter Marker",
          },
          biomarkerTable: {
            empty: "Keine molekularen Marker identifiziert",
            biomarker: "Biomarker",
            result: "Ergebnis",
            significance: "Klinische Bedeutung",
          },
          timeline: {
            notAvailable: "Behandlungszeitplan nicht verfügbar",
          },
          treatmentPath: {
            protocol: "Protokoll:",
            mechanism: "Mechanismus:",
            evidence: "Evidenzgrad:",
            contraindications: "Warnungen zu Kontraindikationen",
          },
          sideEffectMatrix: {
            empty: "Keine Nebenwirkungsinformationen verfügbar",
            drug: "Wirkstoff",
            acute: "Akut (sofort)",
            cumulative: "Kumulativ (im Verlauf)",
            longTerm: "Langfristig/latent",
          },
          prehab: {
            empty: "Keine Prähabilitationsempfehlungen verfügbar",
            timing: "Zeitpunkt:",
          },
        },
      },
      common: {
        unknown: "unbekannt",
      },
      breadcrumb: "Leitlinien",
      pageTitle: "Leitlinien-Check",
      mobileSummary: {
        text: "KI-gestützte Analyse Ihrer Unterlagen im Vergleich zu Standard-Behandlungsleitlinien zur Identifizierung von Optimierungsmöglichkeiten.",
        nextStep: "Analyse starten",
      },
      pageDescription:
        "Vergleichen Sie Ihre Unterlagen mit gängigen Leitlinien (z. B. NCCN) und erhalten Sie Fragen für das Arztgespräch. Nutzen Sie das zur Vorbereitung auf einen Termin oder zum Überprüfen Ihres Plans.",
      empty: {
        title: "Leitlinienanalyse läuft",
        description:
          "Sobald neue Dokumente verarbeitet wurden, gleichen wir Ihre dokumentierten Therapien automatisch mit den NCCN-Leitlinien ab. Das Hochladen weiterer Unterlagen verfeinert die Ergebnisse.",
        cta: "Zu den Dokumenten",
      },
      secondOpinion: {
        title: "KI-Zweitmeinung",
        form: {
          placeholder: "Haben Sie spezielle Fragen oder Sorgen?",
          generate: "Bericht erstellen",
          generating: "Erstelle Bericht…",
        },
        toasts: {
          draftedTitle: "Bericht erstellt",
          draftedDescription: "Eine klinische Einschätzung wurde hinzugefügt.",
          errorTitle: "Fehler",
          errorDescription: "Bitte versuchen Sie es später noch einmal.",
        },
        display: {
          draftedAtTemplate: "Erstellt {time}",
          recently: "gerade eben",
          clinicianOverview: "Klinische Übersicht",
          keyFindings: "Wichtige Erkenntnisse",
          concerns: "Offene Punkte",
          recommendedActions: "Empfohlene Schritte",
          questionsForOncologist: "Fragen an Ihren Arzt",
          promptedWithPrefix: "Ihre Frage:",
        },
      },
      header: {
        badgePending: "Analyse läuft",
        updated: "Stand: {time}",
        ringAverageLabel: "Übereinstimmung",
        ringAverageCaption: "Durchschnitt: {avg}/100",
        aligned: "Leitliniengerecht",
        partial: "Teilweise erfüllt",
        needsAttention: "Klärungsbedarf",
      },
      howItWorks: {
        title: "Wie funktioniert das?",
        description:
          "Wir gleichen Therapien, Biomarker und Nachsorgepläne mit den offiziellen Leitlinien für Ihre Erkrankung ab. Die Ergebnisse zeigen Ihnen, was gut passt und wo Sie Ihren Arzt fragen sollten.",
        badges: {
          nccn: "NCCN-Standard",
          sourced: "Aus Ihren Akten",
          readyToShare: "Teilbar",
        },
        actions: {
          askAssistant: "Assistenten fragen",
          askAssistantToastTitle: "Assistent bereit",
          askAssistantToastDesc:
            "Sagen Sie dem KI-Assistenten, welche Leitlinie Sie vertiefen möchten, und er bereitet Gesprächspunkte für Sie vor.",
          reviewDocuments: "Quellen prüfen",
          restart: "Analyse neu starten",
          restartPending: "Starte neu…",
          restartToastTitle: "Neustart angefordert",
          restartToastDescription:
            "Wir erstellen die NCCN-Scorecards neu. Aktualisieren Sie diese Seite in Kürze, um die aktualisierten Ergebnisse zu sehen.",
          restartToastErrorTitle: "Fehler beim Neustart",
          restartToastErrorDescription:
            "Die Leitlinienanalyse konnte nicht neu gestartet werden. Bitte versuchen Sie es in einer Minute erneut oder kontaktieren Sie den Support.",
          analyzeToastTitle: "Analyse gestartet",
          analyzeToastDescription:
            "NCCN-Abgleich wird jetzt neu erstellt. Aktualisieren Sie in Kürze, um die Ergebnisse zu sehen.",
          analyzeToastErrorTitle: "Start fehlgeschlagen",
          analyzeToastErrorDescription:
            "Bitte versuchen Sie es erneut oder wenden Sie sich an den Support.",
        },
      },
      card: {
        alignmentLabel: "Übereinstimmung",
        updated: "Stand: {time}",
        noSummary: "Keine Zusammenfassung verfügbar.",
        sections: {
          summary: "Zusammenfassung",
          recommendations: "Empfehlungen",
          gaps: "Lücken",
          education: "Hintergrund",
        },
        statusPending: "Wartet…",
        status: {
          analysisFailed: "Analyse fehlgeschlagen",
          initializing: "Vorbereitung…",
          loadingContext: "Lade Daten…",
          analyzingCompliance: "Prüfe Leitlinien…",
          pending: "Ausstehend…",
        },
        alignmentScore: "Score: {score} / 100",
      },
      selection: {
        step1Title: "Schritt 1: Leitlinie wählen",
        step1Description:
          "Wählen Sie die NCCN-Leitlinie, die wir für den Vergleich nutzen sollen.",
        getSuggestions: "Vorschläge laden",
        getSuggestionsLoading: "Lade Vorschläge…",
        dividerLabel: "oder",
        browseAllLabelTemplate: "Alle anzeigen ({count})",
        previousAnalysesTitle: "Frühere Analysen",
        previousAnalysesAnalyzedTemplate: "Analysiert am {time}",
        selectedGuidelineTitle: "Gewählte Leitlinie",
        changeButtonLabel: "Ändern",
        analysisReportTitle: "Analysebericht",
        step2DescriptionTemplate:
          "Analysieren Sie Ihren Behandlungsplan anhand der NCCN-{guideline}-Leitlinieninterpretation.",
        runAnalysis: "▶ Analyse starten",
        runAnalysisLoading: "Starte…",
        dialog: {
          title: "Vorschläge für Sie",
          description:
            "Basierend auf Ihren medizinischen Unterlagen empfehlen wir diese Leitlinien.",
          analyzing: "Analysiere Daten…",
          errorHint:
            "Bitte laden Sie zuerst ein Dokument hoch oder warten Sie die Verarbeitung ab.",
          confidenceLabel: "Sicherheit:",
          select: "Wählen",
          cancel: "Abbrechen",
          browseAll: "Alle Leitlinien",
          emptyLoading: "Suche Vorschläge…",
          emptyNoSuggestions:
            "Keine Vorschläge. Bitte laden Sie Dokumente hoch.",
          paymentRequiredToast: "Bitte laden Sie Ihr Guthaben auf.",
          paymentRequiredMessage: "Für diese Funktion benötigen Sie Guthaben.",
          snapshotMissingError:
            "Wir konnten noch keine verarbeiteten Dokumente finden. Bitte laden Sie ein medizinisches Dokument hoch und warten Sie, bis die Verarbeitung abgeschlossen ist.",
          genericError:
            "Abrufen der KI-Vorschläge fehlgeschlagen. Bitte versuchen Sie es erneut.",
        },
        toasts: {
          guidelineSelectedTemplate: "Ausgewählt: {guideline}",
        },
        languageMismatch: {
          title:
            "Die Sprache früherer Analysen passt nicht mehr zu Ihrem Konto",
          description:
            "Die Kontosprache ist die einzige verbindliche Quelle. Einige ältere Leitlinien-Analysen/-Jobs wurden in einer anderen Sprache erstellt und werden hier ausgeblendet.",
          regenerateButton: "In Kontosprache neu erzeugen",
          selectHint:
            "Wählen Sie eine Leitlinie und starten Sie dann eine neue Analyse, um Ergebnisse in Ihrer aktuellen Kontosprache zu aktualisieren.",
        },
        creditsRequired: {
          title: "Guthaben erforderlich",
          descriptionTemplate:
            "Sie haben nicht genügend Guthaben, um diese Analyse durchzuführen. Jede Analyse kostet {credits} Credits.",
          button: "Guthaben kaufen",
        },
        allGuidelines: {
          title: "Alle NCCN-Leitlinien",
          description:
            "Wählen Sie die Leitlinie, die am besten zu Ihrer Erkrankung passt.",
        },
      },
      analysis: {
        inProgressTitle: "Analyse läuft",
        inProgressDescriptionFallback: "Wir gleichen Ihre Daten gerade ab…",
        reportTitle: "360°-Strategiebericht",
        reportDescriptionTemplate: "{guideline} • {time}",
        patientOverview: {
          disclaimerTitle: "Keine medizinische Beratung",
          disclaimerDescription:
            "Nur zur Information. Kann unvollständig sein, wenn Unterlagen fehlen, und ersetzt keine medizinische Versorgung.",
          summaryTitle: "Was darin steht",
          summaryDescription:
            "Ein kurzer Überblick basierend auf den von Ihnen hochgeladenen Unterlagen.",
          nextStepsTitle: "Was als Nächstes",
          nextStepsDescription:
            "Ein paar Gesprächspunkte, die Ihnen bei der Vorbereitung auf Ihren nächsten Termin helfen.",
          nextStepsBringToVisit:
            "Bringen Sie dies zu Ihrem nächsten Termin mit und gehen Sie es mit Ihrem Arzt durch.",
          nextStepsUseQuestions:
            "Nutzen Sie die Fragen unten, um das Gespräch zu führen.",
          missingInfoTitle: "Fehlende Informationen, die wichtig sein könnten",
          missingInfoNone:
            "In diesem Bericht wurden keine fehlenden Tests markiert.",
          openClinicalDetails: "Klinische Details öffnen",
          showClinicalDetails: "Klinische Details anzeigen",
          hideClinicalDetails: "Klinische Details ausblenden",
          clinicalDetailsTitle: "Klinische Details (optional)",
          clinicalDetailsDescription:
            "Detaillierte Abschnitte, die Sie mit Ihrem Behandlungsteam durchgehen können.",
          questionsTitle: "Fragen an Ihren Arzt",
          questionsDescription: "Wichtige Fragen aus diesem Bericht.",
          questionsEmpty:
            "Es wurden keine konkreten Fragen generiert. Fügen Sie weitere Unterlagen hinzu und versuchen Sie es erneut, oder fragen Sie Ihren Arzt, worauf Sie sich als Nächstes konzentrieren sollten.",
          viewAllQuestions: "Alle Fragen anzeigen",
        },
        toasts: {
          copied: "Bericht in die Zwischenablage kopiert.",
          copyFailed: "Bericht konnte nicht kopiert werden.",
        },
        actions: {
          copyFullReport: "Gesamten Bericht kopieren",
          printReport: "Bericht drucken",
        },
        rerunButton: "🔄 Aktualisieren",
        tabs: {
          overview: "Überblick",
          diagnosis: "Diagnose",
          treatment: "Therapie",
          toxicity: "Sicherheit",
          holistic: "Lebensstil",
          questions: "Fragen",
        },
        legacyBannerTitle: "Veraltetes Format",
        legacyBannerDescription:
          "Diese Analyse wurde in einem älteren Format erstellt. Klicken Sie oben auf „Aktualisieren“, um einen umfassenden 360°-Strategiebericht mit detaillierten Abschnitten zu Diagnose, Therapie, Sicherheit und mehr zu erstellen.",
        legacyBannerUpgradeButton: "Jetzt aktualisieren",
      },
      progress: {
        title: "Fortschritt",
        stageLabel: "Status",
        stageCounterTemplate: "{current}/{total}",
        progressAriaLabel: "Analysefortschritt",
        estimatedTime: "Dauert ca. 30–60 Sekunden.",
        takingLonger: "Dauert etwas länger, bitte warten…",
        canLeave:
          "Sie können die Seite verlassen, wir machen im Hintergrund weiter.",
        retryAttemptTemplate: "Versuch {current} von {max}",
        stages: {
          queued: {
            title: "Wartet",
            description: "Geht gleich los…",
          },
          preparing: {
            title: "Vorbereitung",
            description: "Lade Patientendaten…",
          },
          analyzing: {
            title: "Analyse",
            description: "Vergleiche mit NCCN-Leitlinien…",
          },
          completed: {
            title: "Fertig",
            description: "Bericht ist bereit.",
          },
          failed: {
            title: "Fehler",
            description:
              "Das hat leider nicht geklappt. Bitte versuchen Sie es erneut.",
          },
        },
        errors: {
          generic:
            "Ein Fehler ist aufgetreten. Bitte versuchen Sie es später noch einmal.",
        },
      },
    },
    secondOpinionPage: {
      breadcrumb: "Zweitmeinung",
      metaTitle: "Unabhängige Zweitmeinung",
      title: "Unabhängige Zweitmeinung",
      description:
        "Erhalten Sie eine strukturierte Durchsicht Ihrer Unterlagen mit Fragen und Punkten zum Nachprüfen. Nutzen Sie das, wenn Sie vor dem nächsten Termin eine zweite Einschätzung möchten.",
      languageMismatch: {
        title: "Die Sprache früherer Analysen passt nicht mehr zu Ihrem Konto",
        description:
          "Die Kontosprache ist die einzige verbindliche Quelle. Einige ältere Leitlinien-Analysen/Zweitmeinungen wurden in einer anderen Sprache erstellt und werden hier ausgeblendet.",
        regenerateButton: "Zu Leitlinien wechseln und neu erzeugen",
      },
      printHeader: {
        title: "Polaris Zweitmeinungsbericht",
        subtitle: "Unabhängige KI-Überprüfung von Diagnose und Behandlungsplan",
      },
      reportActions: {
        copyFullReport: "Gesamten Bericht kopieren",
        printReport: "Bericht drucken",
      },
      emptyTitle: "Noch keine Leitlinienanalysen vorhanden",
      emptyDescription:
        "Bitte führen Sie zuerst eine Leitlinienanalyse durch, bevor Sie eine Zweitmeinung anfordern.",
      section: {
        latestAnalysisTemplate: "Letzte Analyse: {time}",
        generatedTemplate: "Erstellt {time}",
        unknownTime: "unbekannt",
        carePlanLabel: "Ihr Behandlungsplan",
        currentPlanDescription:
          "Wir verwenden automatisch Ihren aktuellsten Behandlungskontext – keine Leitlinienauswahl erforderlich.",
        latestRecordsTitle:
          "Verwendet Ihre neuesten Unterlagen – keine vorherige Analyse erforderlich.",
        latestRecordsSubtitle:
          "Automatisch mit Ihren aktuellsten Unterlagen verknüpft.",
        viewDefaultQuestions: "Standardfragen anzeigen",
        cardTitle: "Unabhängige Zweitmeinung",
        noReportData: "Keine Berichtsdaten verfügbar.",
        inProgressTitle: "Erstelle Zweitmeinung",
        inProgressDescriptionFallback: "Bitte warten…",
        summaryHeading: "Zusammenfassung",
        defaultQuestionsHeading: "Wir prüfen automatisch:",
        defaultQuestionsIntro: "Unser Bericht deckt folgende Bereiche ab:",
        defaultQuestionsItems: {
          diagnostic: {
            title: "Diagnose-Sicherheit:",
            description: "Fehlen Untersuchungen oder gibt es Unklarheiten?",
          },
          treatment: {
            title: "Therapie-Check:",
            description:
              "Stimmt der aktuelle Behandlungsplan mit den neuesten NCCN-Leitlinien und der klinischen Evidenz überein?",
          },
          alternatives: {
            title: "Alternativen:",
            description: "Gibt es andere Therapien oder Studien?",
          },
          biomarkers: {
            title: "Präzisionsmedizin:",
            description: "Ergeben sich Chancen aus Ihren Biomarkern?",
          },
          gaps: {
            title: "Kritische Lücken:",
            description: "Was sollte als Nächstes geklärt werden?",
          },
        },
      },
      patientOverview: {
        disclaimerTitle: "Keine medizinische Beratung",
        disclaimerDescription:
          "Nur zur Information. Kann unvollständig sein, wenn Unterlagen fehlen, und ersetzt keine medizinische Versorgung.",
        summaryTitle: "Was darin steht",
        summaryDescription:
          "Ein kurzer Überblick basierend auf Ihren Unterlagen.",
        keyTakeawaysTitle: "Kernaussagen",
        nextStepsTitle: "Was als Nächstes",
        nextStepsDescription:
          "Ein paar vorgeschlagene nächste Schritte, die Sie mit Ihrem Arzt besprechen können.",
        actionsEmpty:
          "In diesem Bericht wurden keine konkreten nächsten Schritte aufgeführt.",
        viewActionPlan: "Vollständigen Maßnahmenplan ansehen",
        questionsTitle: "Fragen an Ihren Arzt",
        questionsDescription: "Wichtige Fragen aus diesem Bericht.",
        questionsEmpty:
          "Es wurden keine konkreten Fragen generiert. Fügen Sie weitere Unterlagen hinzu und versuchen Sie es erneut, oder fragen Sie Ihren Arzt, worauf Sie sich als Nächstes konzentrieren sollten.",
        viewAllQuestions: "Alle Fragen anzeigen",
        showClinicalDetails: "Klinische Details anzeigen",
        hideClinicalDetails: "Klinische Details ausblenden",
        clinicalDetailsTitle: "Klinische Details (optional)",
        clinicalDetailsDescription:
          "Detaillierte Abschnitte, die Sie mit Ihrem Behandlungsteam durchgehen können.",
      },
      tabs: {
        overview: "Übersicht",
        diagnosis: "Diagnose",
        treatment: "Behandlung",
        critical: "Kritisch",
        actions: "Aktionen",
        candid: "Offen",
      },
      report: {
        fallback: {
          executiveSummary:
            "Diese Zweitmeinung konnte nicht vollständig geladen werden. Bitte führen Sie die Analyse erneut aus, wenn Sie aktualisierte Erkenntnisse benötigen.",
          diagnosticCertaintyExplanation:
            "Details zur diagnostischen Sicherheit waren in diesem Bericht nicht verfügbar.",
          diagnosticQuality:
            "Es wurden keine Hinweise zur diagnostischen Qualität bereitgestellt.",
          treatmentAssessment:
            "Details zur Behandlungsbewertung fehlten in diesem Bericht.",
          alignmentWithStandards:
            "Eine Ausrichtung an Standards wurde nicht angegeben.",
          candidAssessment: "Offene Einschätzung nicht verfügbar.",
        },
        badges: {
          severity: {
            critical: "Kritisch",
            high: "Hoch",
            moderate: "Mittel",
          },
          priority: {
            critical: "Kritisch",
            important: "Wichtig",
            helpful: "Hilfreich",
          },
          urgency: {
            immediate: "Sofort",
            high: "Hoch",
            moderate: "Mittel",
            routine: "Routine",
          },
          confidence: {
            high: "Hohe Zuverlässigkeit",
            moderate: "Mittlere Zuverlässigkeit",
            low: "Geringe Zuverlässigkeit",
          },
        },
        likelihood: {
          unknown: "Unbekannt",
        },
        executiveSummary: {
          headerTitle: "Unabhängige Zweitmeinung",
          labels: {
            overallConfidence: "Gesamtzuverlässigkeit:",
            diagnosticCertainty: "Diagnostische Sicherheit:",
          },
          sections: {
            executiveSummaryTitle: "Zusammenfassung",
            keyTakeawaysTitle: "Wichtigste Erkenntnisse",
            reportContainsTitle: "Inhalt des Berichts",
            diagnosticReviewTitle: "Diagnostische Überprüfung",
            treatmentOptionsTitle: "Behandlungsoptionen",
            criticalIssuesTitle: "Kritische Themen",
            actionableGuidanceTitle: "Handlungsempfehlungen",
          },
          stats: {
            diagnosticTemplate:
              "{differentials} Differenzialdiagnosen, {tests} empfohlene Tests",
            treatmentTemplate:
              "{alternatives} alternative Behandlungen, {trials} passende klinische Studien",
            criticalTemplate:
              "{redFlags} Warnsignale identifiziert, {gaps} Versorgungslücken festgestellt",
            actionableTemplate:
              "{questions} Fragen an den Onkologen, {actions} Maßnahmen für den Patienten",
          },
          disclaimer: {
            title: "📋 Dies ist eine unabhängige Zweitmeinung",
            description:
              "Diese Analyse bietet eine frische, unabhängige klinische Perspektive auf Ihren Fall. Sie soll Ihnen helfen, bessere Fragen zu stellen und fundiertere Entscheidungen gemeinsam mit Ihrem Onkologie-Team zu treffen. Besprechen Sie den Inhalt dieses Berichts immer mit Ihren Ärzten, bevor Sie Änderungen an der Behandlung vornehmen.",
          },
        },
        diagnosticReview: {
          assessment: {
            high: "Hohe Sicherheit",
            moderate: "Mittlere Sicherheit",
            needsVerification: "Überprüfung erforderlich",
            unavailable: "Bewertung nicht verfügbar",
          },
          titles: {
            certaintyAssessment: "Bewertung der diagnostischen Sicherheit",
            differentialDiagnoses: "Differenzialdiagnosen",
            recommendedTests: "Empfohlene zusätzliche Tests",
            summary: "Zusammenfassung der diagnostischen Bewertung",
          },
          labels: {
            assessment: "Bewertung:",
            confidence: "Konfidenzniveau:",
            explanation: "Erläuterung:",
            diagnosticDataQuality: "Qualität der diagnostischen Daten:",
          },
          differentialDiagnoses: {
            calloutTitle: "Differenzialdiagnosen verstehen:",
            calloutDescription:
              "Dies sind alternative Erkrankungen, die Ihre Symptome oder Befunde potenziell erklären könnten. Die Wahrscheinlichkeit gibt an, wie plausibel jede Alternative basierend auf den verfügbaren Daten ist. Besprechen Sie diese mit Ihrem Onkologen, wenn Sie Bedenken haben.",
            empty: "Keine alternativen Diagnosen identifiziert",
            columns: {
              condition: "Erkrankung",
              clinicalReasoning: "Klinische Begründung",
            },
          },
          recommendedTests: {
            calloutTitle: "Warum zusätzliche Tests wichtig sind:",
            calloutDescription:
              "Diese Tests könnten zusätzliche diagnostische Sicherheit bieten, die Behandlungswahl unterstützen oder alternative Diagnosen ausschließen. Tests sind nach Dringlichkeit priorisiert. Besprechen Sie mit Ihrem Onkologen, welche Tests für Ihre Situation angemessen sind.",
            empty: "Derzeit keine zusätzlichen Tests empfohlen",
            columns: {
              test: "Test",
              whyItHelps: "Warum es hilft",
            },
          },
          summary: {
            goodTitle: "✓ Fundierte diagnostische Basis",
            goodDescription:
              "Die Diagnose scheint basierend auf den verfügbaren Daten mit hoher Sicherheit festzustehen. Es wurden keine signifikanten alternativen Diagnosen oder Lücken in der Testung identifiziert.",
          },
        },
        treatmentOptions: {
          titles: {
            currentApproachAssessment:
              "Bewertung des aktuellen Behandlungsansatzes",
            alternativeOptions: "Alternative Behandlungsoptionen",
            clinicalTrials: "Möglichkeiten klinischer Studien",
            emergingTherapies: "Neue Therapien",
            summary: "Zusammenfassung der Behandlungsbewertung",
          },
          labels: {
            assessment: "Bewertung:",
            alignmentWithStandards: "Übereinstimmung mit Standards:",
            evidence: "Evidenz:",
            rationale: "Begründung:",
            tradeoffs: "Abwägungen:",
            relevantBiomarkers: "Relevante Biomarker:",
            searchKeywords: "Suchbegriffe für ClinicalTrials.gov:",
          },
          alternativeOptions: {
            calloutTitle: "Alternative Behandlungen verstehen:",
            calloutDescription:
              "Dies sind evidenzbasierte Behandlungsoptionen, die aufgrund Ihres spezifischen Falls in Betracht gezogen werden sollten. Jede enthält den Evidenzgrad (Stärke der unterstützenden Daten) und ggf. die NCCN-Kategorie. Besprechen Sie diese Alternativen mit Ihrem Onkologen, um zu verstehen, welche für Sie geeignet sein könnten.",
          },
          clinicalTrials: {
            calloutTitle: "So finden Sie relevante Studien:",
            calloutBeforeLink:
              "Verwenden Sie die angegebenen Suchbegriffe zur Suche auf ",
            calloutAfterLink:
              "oder besprechen Sie mit Ihrem Onkologen Studien, die zu Ihrem Biomarker-Profil passen. Klinische Studien können Zugang zu modernsten Behandlungen bieten, die noch nicht allgemein verfügbar sind.",
          },
          emergingTherapies: {
            calloutTitle: "Über neue Therapien:",
            calloutDescription:
              "Dies sind neuartige Behandlungen, die sich derzeit in der Entwicklung befinden und vielversprechend für Ihre Erkrankung sind. Obwohl sie noch kein Standard sind, können sie über klinische Studien oder Härtefallprogramme verfügbar sein. Besprechen Sie mit Ihrem Onkologen, ob diese für Ihre Situation relevant sein könnten.",
          },
          summary: {
            goodTitle: "✓ Aktueller Ansatz erscheint optimal",
            goodDescription:
              "Basierend auf der aktuellen Evidenz und Ihrem spezifischen Fall wurden keine signifikanten alternativen Behandlungsoptionen oder Studienmöglichkeiten identifiziert, die den aktuellen Ansatz deutlich verbessern würden. Dies deutet darauf hin, dass der Behandlungsplan gut auf Best Practices abgestimmt ist.",
          },
        },
        actionPlan: {
          toasts: {
            copiedTitle: "In die Zwischenablage kopiert",
            questionCopiedDescription: "Frage kopiert",
            allCopiedDescription: "Alle Fragen kopiert",
          },
          clipboard: {
            headerTitle:
              "Fragen an meinen Onkologen (aus dem Zweitmeinungsbericht)",
            contextLabel: "Kontext:",
            priorityLabels: {
              critical: "KRITISCH",
              important: "WICHTIG",
              helpful: "HILFREICH",
            },
          },
          questions: {
            title: "Fragen an Ihren Onkologen",
            calloutTitle: "So nutzen Sie diese Fragen:",
            calloutDescription:
              "Diese Fragen sind auf Ihre spezifische Situation zugeschnitten und nach klinischer Bedeutung priorisiert. Kritische Fragen könnten Behandlungsentscheidungen sofort beeinflussen, während wichtige Fragen die Strategie klären und hilfreiche Fragen das Verständnis fördern. Kopieren Sie einzelne Fragen oder die gesamte Liste für Ihren nächsten Termin.",
            copyAll: "Alle Fragen kopieren",
            whyThisMatters: "Warum dies wichtig ist:",
            copyQuestion: "Frage kopieren",
          },
          patientActions: {
            title: "Empfohlene Maßnahmen für den Patienten",
            calloutTitle: "Aktiv werden:",
            calloutDescription:
              "Dies sind konkrete Schritte, die Sie unternehmen können, um Ihre Versorgung zu optimieren. Maßnahmen sind nach Dringlichkeit priorisiert (Sofort = innerhalb weniger Tage, Hoch = innerhalb von 1-2 Wochen, Mittel = nächster Termin, Routine = langfristig). Haken Sie die Maßnahmen ab, wenn Sie sie abgeschlossen haben.",
          },
          prep: {
            title: "Vorbereitung auf Ihren nächsten Termin",
            tipsTitle: "Tipps für ein produktives Gespräch:",
            items: {
              shareTitle: "Diesen Bericht teilen:",
              shareDescription:
                "Bringen Sie eine Kopie dieser Zweitmeinung zum Termin mit (oder teilen Sie sie digital) und zeigen Sie sie Ihrem Onkologen.",
              startTitle: "Mit kritischen Fragen beginnen:",
              startDescription:
                "Sprechen Sie hochpriorisierte Fragen zuerst an, falls die Zeit knapp wird.",
              notesTitle: "Notizen machen:",
              notesDescription:
                "Schreiben Sie die Antworten Ihres Arztes auf (oder nehmen Sie sie mit Erlaubnis auf), um sie später zu überprüfen.",
              clarifyTitle: "Um Klärung bitten:",
              clarifyDescription:
                "Wenn Antworten unklar sind, bitten Sie Ihren Arzt, sie in einfacheren Worten zu erklären oder zusätzliche Ressourcen bereitzustellen.",
              timeTitle: "Zeit für Entscheidungen erbitten:",
              timeDescription:
                "Wenn wichtige Behandlungsänderungen besprochen werden, ist es in Ordnung, um Bedenkzeit oder eine weitere Meinung zu bitten.",
            },
          },
          whyLabel: "Warum: ",
        },
        criticalIssues: {
          noIssues: {
            title: "Versorgungsbewertung",
            goodTitle: "✓ Keine kritischen Probleme identifiziert",
            goodDescription:
              "Im aktuellen Behandlungsansatz wurden keine signifikanten Warnsignale oder kritischen Lücken identifiziert. Dies deutet darauf hin, dass die Versorgung auf Basis der verfügbaren Informationen angemessen erfolgt.",
          },
          redFlags: {
            title: "Warnsignale (Red Flags)",
            calloutTitle: "Warnsignale verstehen:",
            calloutDescription:
              "Dies sind besorgniserregende Muster oder Probleme, die sofortige Aufmerksamkeit erfordern. Warnsignale sind nach Schweregrad priorisiert (Kritisch → Hoch → Mittel). Besprechen Sie diese Ergebnisse so schnell wie möglich mit Ihrem Onkologen.",
          },
          gaps: {
            title: "Versorgungslücken",
            calloutTitle: "Über Versorgungslücken:",
            calloutDescription:
              "Dies sind Elemente der Standardversorgung, die basierend auf den verfügbaren Informationen zu fehlen scheinen oder unvollständig sind. Lücken sind nach Dringlichkeit priorisiert (Sofort → Hoch → Mittel → Routine). Das Schließen dieser Lücken könnte die Ergebnisse oder die Qualität der Versorgung verbessern.",
            potentialImpactLabel: "Mögliche Auswirkungen:",
          },
          guidance: {
            title: "Umgang mit diesen Themen",
            recommendedNextSteps: "Empfohlene nächste Schritte:",
            steps: {
              reviewTitle: "Mit Ihrem Onkologen besprechen:",
              reviewDescription:
                "Teilen Sie diesen Zweitmeinungsbericht mit Ihrem Behandlungsteam. Bitten Sie darum, jedes identifizierte Warnsignal und jede Lücke anzusprechen.",
              prioritizeTitle: "Nach Schweregrad/Dringlichkeit priorisieren:",
              prioritizeDescription:
                "Konzentrieren Sie sich zuerst auf kritische/sofortige Probleme und arbeiten Sie sich dann zu den hochpriorisierten Punkten vor.",
              documentTitle: "Antworten dokumentieren:",
              documentDescription:
                "Notieren Sie sich, wie Ihr Onkologe auf jedes Anliegen eingeht. Wenn Erklärungen unklar sind, bitten Sie um Präzisierung.",
              considerTitle:
                "Eine persönliche Zweitmeinung in Betracht ziehen:",
              considerDescription:
                "Wenn Sie Bedenken hinsichtlich des Umgangs mit den Problemen haben, möchten Sie vielleicht einen anderen Onkologen persönlich konsultieren.",
            },
          },
        },
        candidAssessment: {
          title: "Ehrliche Einschätzung",
          calloutTitle: "Was dieser Abschnitt bietet:",
          calloutDescription:
            "Dies ist eine direkte, ehrliche Einschätzung Ihrer Situation, so als wären Sie ein Familienmitglied des Onkologen, der diese Zweitmeinung erstellt hat. Sie fasst alle Erkenntnisse in praktische, klare Empfehlungen zu den Stärken Ihres aktuellen Ansatzes und zu besorgniserregenden Bereichen zusammen.",
          quickReference: {
            title: "Kurzübersicht: Worauf Sie sich konzentrieren sollten",
            items: {
              onlyOne: {
                title: "Wenn Sie nur Zeit für einen Abschnitt haben:",
                prefix: "Beginnen Sie mit dem Tab",
                suffix:
                  ", um Warnsignale oder Lücken zu identifizieren, die sofortige Aufmerksamkeit erfordern.",
              },
              doctorVisit: {
                title: "Wenn Sie sich auf einen Arztbesuch vorbereiten:",
                prefix: "Konzentrieren Sie sich auf den Tab",
                suffix:
                  ", der priorisierte Fragen und eine Kopierfunktion für eine einfache Vorbereitung enthält.",
              },
              treatmentOptions: {
                title: "Wenn Sie Behandlungsoptionen erkunden möchten:",
                prefix: "Prüfen Sie den Tab",
                suffix:
                  "für evidenzbasierte Alternativen, klinische Studien und neue Therapien für Ihren Fall.",
              },
              diagnosisConcerns: {
                title: "Wenn Sie Bedenken hinsichtlich der Diagnose haben:",
                prefix: "Prüfen Sie den Tab",
                suffix:
                  "für die Bewertung der diagnostischen Sicherheit, Differenzialdiagnosen und empfohlene Tests.",
              },
            },
          },
          reminders: {
            title: "Wichtige Hinweise",
            disclaimerTitle:
              "Dies ist eine Zweitmeinung, kein Ersatz für Ihr Behandlungsteam",
            disclaimerDescription:
              "Diese Analyse basiert auf der verfügbaren Dokumentation und klinischen Standardleitlinien. Ihr Onkologe verfügt über zusätzlichen Kontext zu Ihrem Fall (Allgemeinzustand, Vorerkrankungen, persönliche Vorlieben, logistische Faktoren), der die Behandlungsentscheidungen beeinflusst. Nutzen Sie diesen Bericht als Instrument für das Gespräch, nicht als definitive medizinische Beratung.",
            nextSteps: "Nächste Schritte:",
            items: {
              share:
                "Teilen Sie diesen Bericht mit Ihrem Onkologen und Behandlungsteam",
              discuss:
                "Besprechen Sie etwaige Unstimmigkeiten zwischen dieser Einschätzung und Ihrem aktuellen Plan",
              ask: "Bitten Sie Ihren Arzt, spezifische Bedenken oder Lücken anzusprechen",
              consider:
                "Wenn Sie unsicher bleiben, ziehen Sie eine persönliche Zweitmeinung bei einem anderen Onkologen in Betracht",
              remember:
                "Denken Sie daran: Es ist Ihr Recht, Ihre Behandlung zu verstehen und Fragen zu stellen",
            },
          },
        },
      },
      credits: {
        reserveError:
          "Fügen Sie Guthaben hinzu, um fortzufahren. Wir konnten kein Guthaben für diese Anfrage reservieren.",
        creditsRequiredTitle: "Guthaben erforderlich",
        notEnoughCredits:
          "Nicht genügend Guthaben. Jede Analyse kostet {credits} Credits.",
        couldNotReserve:
          "Wir konnten kein Guthaben für diese Anfrage reservieren. Fügen Sie Guthaben hinzu und versuchen Sie es erneut.",
        availableBalance: "{balance} Credit{s} verfügbar",
        freeTrialRemaining:
          "{remaining} kostenlose(s) Credit{s_runs} übrig ({total} kostenlose(s) Credit{s_credits})",
        purchaseButton: "Guthaben kaufen",
      },
      form: {
        summaryToggleLabel: "Eigene Frage hinzufügen (optional)",
        questionLabel: "Ihre Frage",
        counterTemplate: "{count} / 500 Zeichen",
        placeholder: "z. B.: Ist eine Kombinationstherapie sinnvoll?",
        helper:
          "Wir beantworten diese Frage zusätzlich zu den Standard-Punkten.",
        refreshingHelper:
          "Ihre Zweitmeinung wird aktualisiert – in der Regel 2–5 Minuten.",
        submitLabel: "Zweitmeinung anfordern",
        submitQueuedLabel: "Eingereiht",
        queuedHelper:
          "Sie werden benachrichtigt, sobald der Bericht fertig ist (ca. 2–5 Min).",
      },
      list: {
        noOpinionYet: "Noch keine Zweitmeinung für diese Leitlinie.",
      },
      toasts: {
        queuedTitle: "Zweitmeinung angefordert",
        queuedDescriptionTemplate: "Aktualisierung für {guideline} läuft.",
        errorTitle: "Fehler",
        alreadyLatest: "Der aktuelle Bericht entspricht bereits den Eingaben.",
        paymentRequired:
          "Laden Sie Guthaben auf, um eine Zweitmeinung anzufordern.",
        copied: "Bericht in die Zwischenablage kopiert.",
        copyFailed: "Bericht konnte nicht kopiert werden.",
      },
      statuses: {
        queued: "Eingereiht",
        processing: "In Bearbeitung",
        completed: "Abgeschlossen",
        failed: "Fehlgeschlagen",
        unknown: "Unbekannt",
      },
      errors: {
        unknownIntent: "Ungültige Anfrage.",
        missingGuideline: "Keine Leitlinie ausgewählt.",
        serverConfiguration:
          "Serverkonfigurationsfehler. Bitte versuchen Sie es erneut.",
        unexpected: "Etwas ist schiefgelaufen. Bitte versuchen Sie es erneut.",
      },
      jobs: {
        title: "Verlauf",
        description: "Die letzten 10 Anfragen",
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
        title: "Fortschritt",
        stageLabel: "Status",
        stageCounterTemplate: "{current}/{total}",
        progressAriaLabel: "Fortschritt der Zweitmeinung",
        estimatedTime: "Dauert ca. 1–2 Minuten.",
        takingLonger: "Dies dauert länger als gewöhnlich. Bitte warten…",
        canLeave:
          "Wird noch verarbeitet. Sie können diese Seite bedenkenlos verlassen.",
        retryAttemptTemplate: "Versuch {current} von {max}",
        unknownGuideline: "Analyse der Leitlinieninterpretation",
        stages: {
          queued: {
            title: "In der Warteschlange",
            description: "Ihre Zweitmeinungsanalyse startet in Kürze…",
          },
          loadingAnalysis: {
            title: "Analyse wird geladen",
            description:
              "Leitlinieninterpretationsanalyse und Patientenkontext werden geladen…",
          },
          generatingOpinion: {
            title: "Zweitmeinung wird erstellt",
            description:
              "Behandlungsplan wird analysiert und unabhängige klinische Beurteilung wird erstellt…",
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
            "Analyse fehlgeschlagen. Bitte versuchen Sie es erneut oder wenden Sie sich an den Support, falls das Problem weiterhin besteht.",
        },
      },
    },
    marketplace: {
      breadcrumb: "Forschungsbeitrag",
      pageTitle: "Forschungsbeitrag",
      pageDescriptionTemplate:
        "{name}, leisten Sie einen Beitrag zu genehmigter Forschung zu Ihren Bedingungen. Willigen Sie pro Kampagne ein, widerrufen Sie jederzeit und behalten Sie Ihre Vergütung an einem zentralen Ort im Blick.",
      nameFallback: "Patient",
      summaryCards: {
        earnings: {
          title: "Gesamteinnahmen",
          helper:
            "Gesamtvergütung aus abgeglichenen, partnerfinanzierten Auszahlungen über alle Kampagnen.",
        },
        consents: {
          title: "Aktive Einwilligungen",
          valueTemplate: "{active} / {total}",
          helper:
            "Verfolgen Sie, wie viele Kampagnen Ihre de-identifizierten Daten erhalten können.",
          activeLabel: "Aktiv",
        },
        privacy: {
          title: "Datenschutzgarantien",
          helper:
            "Sie behalten die Kontrolle mit kampagnenbezogener Einwilligung, Widerrufsmöglichkeiten und Exportverlauf. Die Freigabe bleibt bis zur genehmigten Datenschutzprüfung deaktiviert.",
          bullets: {
            encrypt:
              "Exporte werden mit ablaufenden Download-Links verschlüsselt.",
            audit:
              "Einwilligungs-, Auszahlungs- und Exportverlauf wird pro Kampagne protokolliert.",
            revoke:
              "Das Widerrufen der Einwilligung stoppt die zukünftige Weitergabe sofort.",
          },
        },
      },
      empty: {
        title: "Keine Forschungskampagnen verfügbar",
        description:
          "Hier werden geeignete Forschungskampagnen angezeigt, sobald Polaris über genügend strukturierte Daten für einen Abgleich verfügt.",
        cta: "Dokumente prüfen",
      },
      header: {
        matches: "{count} aktive Treffer",
      },
      safety: {
        title: "Sicherheit in 3 Schritten",
        bullets: {
          consent: "Die Opt-in-Einwilligung steuert jede Freigabe.",
          payout: "Transparente, partnerfinanzierte Vergütung pro Export.",
          exports: "Vollständiger Exportverlauf und Audit-Trail.",
        },
      },
      protection: {
        title: "So schützen wir Ihre Daten",
        description:
          "Jede Kampagne legt die fördernde Organisation und die Vergütungsbedingungen im Voraus offen. Sie können Ihre Einwilligung jederzeit sofort widerrufen und den Exportverlauf sowie den Auszahlungsstatus pro Kampagne jederzeit einsehen.",
        rules: {
          title: "Programmregeln",
          items: {
            rndOnly:
              "Nur genehmigte Forschung & Entwicklung – niemals Marketing.",
            internalTraining:
              "Kein KI-Training durch Dritte. Internes Polaris-Modelltraining ist erlaubt.",
            compensation:
              "Die Vergütung wird pro Export vom Sponsor finanziert und mit Referenzen nachverfolgt.",
            revocation:
              "Jederzeit widerrufbar; der Widerruf storniert wartende Exporte sofort.",
          },
        },
        badges: {
          consentLogged: "Einwilligung protokolliert",
          payoutTracked: "Auszahlung nachverfolgt",
          exportAudited: "Export geprüft",
        },
        assistant: {
          button: "Polaris-Assistenten bitten, den Einwilligungstext zu prüfen",
          toastTitle: "Brauchen Sie Hilfe?",
          toastDescription:
            "Der Assistent kann Fragen für die Studienkoordination formulieren.",
        },
      },
      cohortMatches: {
        title: "Kohorten-Übereinstimmungen",
        description:
          "Eine nächtliche Automatisierung gleicht Kohortenfilter mit Ihren neuesten Datensätzen ab. Überprüfen Sie die Treffer unten, bevor Sie Ihre Einwilligung erteilen.",
        empty:
          "Noch keine Kohorten-Treffer. Laden Sie neue Datensätze hoch oder schauen Sie nach der nächsten Aktualisierung wieder vorbei.",
        table: {
          campaign: "Kampagne",
          reason: "Grund",
          matchedAt: "Gefunden am",
        },
        unknownCampaign: "Unbekannte Kampagne",
        reasonFallback: "Erfüllt Kohortenkriterien",
      },
      campaigns: {
        title: "Kampagnen",
        description:
          "Durchsuchen Sie geeignete Programme und aktivieren oder deaktivieren Sie die Einwilligung nach Bedarf.",
        organizationFallback: "Unabhängige Studie",
        badge: {
          consented: "Eingewilligt",
          review: "Prüfen",
        },
        rewardLabel: "Vergütung: {amount}",
        descriptionFallback: "Keine Beschreibung verfügbar.",
      },
      consent: {
        title: "Einwilligungs-Cockpit",
        description:
          "Erteilen, überprüfen oder widerrufen Sie die Freigabe für die ausgewählte Kampagne. Änderungen werden sofort wirksam.",
        toggleLabel:
          "Polaris erlauben, de-identifizierte Daten für diese Kampagne weiterzugeben.",
        toggleHelper:
          "Sie können die Einwilligung jederzeit sofort widerrufen. Der Widerruf stoppt zukünftige Exporte und storniert wartende Exportaufträge.",
        receipt: {
          title: "Einwilligungsbeleg",
          description:
            "Für Audit-Zwecke speichert Polaris für jede Einwilligungsänderung einen kryptografischen Beleg-Hash (unbefristet aufbewahrt).",
          hashLabel: "Beleg-Hash",
          jsonTitle: "Beleg-JSON",
          integrity: {
            verified: "Verifiziert",
            unverified: "Nicht verifiziert",
          },
          readOnlyDescriptionTemplate: "Schreibgeschützter Beleg für {name}",
          copy: "Hash kopieren",
          copied: "Kopiert",
          copyError:
            "Wir konnten diesen Hash nicht kopieren. Bitte erneut versuchen.",
          unavailable: "Noch nicht verfügbar",
        },
        emptyState:
          "Wählen Sie eine Kampagne aus, um die Einwilligung zu verwalten und Auszahlungen zu prüfen.",
        status: {
          pending: "Prüfung ausstehend",
          active: "Aktive Einwilligung",
          revoked: "Widerrufen",
        },
        revocationDialog: {
          title: "Einwilligung widerrufen",
          description:
            "Teilen Sie uns mit, warum Sie die Einwilligung widerrufen. Wir protokollieren dies zusammen mit dem Auszahlungs- und Exportverlauf zur Compliance.",
          reasonLabel: "Begründung (optional)",
          reasonPlaceholder: "Grund für den Widerruf der Einwilligung angeben…",
          recentReferences: "Aktuelle Auszahlungsreferenzen",
          noReferences:
            "Noch keine Auszahlungsreferenzen. Sie können trotzdem sofort widerrufen – Änderungen gelten sofort.",
          cancel: "Abbrechen",
          submit: "Einwilligung widerrufen",
          submitting: "Wird widerrufen…",
        },
        rewardLedger: {
          title: "Vergütungsübersicht",
          empty:
            "Bisher wurden keine Auszahlungen erfasst. Sobald Auszahlungsläufe abgeglichen sind, erscheinen hier Einträge.",
          table: {
            amount: "Betrag",
            type: "Art",
            status: "Status",
            notes: "Notizen",
          },
        },
        exports: {
          title: "Transparenz-Zeitleiste",
          empty:
            "Bisher wurden keine Exporte durchgeführt. Sobald Daten weitergegeben werden, sehen Sie hier Einträge mit Zahlungsreferenzen.",
          caption: "Exportverlauf für die ausgewählte Kampagne",
          table: {
            exported: "Exportiert",
            dataTypes: "Datentypen",
            records: "Datensätze",
            paymentStatus: "Zahlungsstatus",
            reference: "Referenz",
            download: "Herunterladen",
          },
          actions: {
            generate: "Export erstellen",
            generating: "Wird erstellt…",
            download: "Herunterladen",
            downloadAria: "{format}-Export herunterladen",
            expired: "Link abgelaufen",
            unavailable: "Noch nicht verfügbar",
            expiresLabel: "Link läuft ab am {date}",
          },
        },
        batches: {
          title: "Auszahlungsläufe",
          description:
            "Zahlungen laufen über die Polaris-Zahlungswarteschlange. Sie können die neuesten Auszahlungsläufe unten einsehen.",
          empty: "Bisher wurden keine Auszahlungsläufe erfasst.",
          caption:
            "Kürzlich für Beteiligungsauszahlungen eingereichte Auszahlungsläufe",
          table: {
            batch: "Batch",
            processor: "Zahlungsabwickler",
            items: "Posten",
            submitted: "Eingereicht",
            status: "Status",
          },
        },
        payoutReferences: {
          title: "Aktuelle Auszahlungsreferenzen",
          description:
            "Exportbelege mit Referenzen erscheinen hier, nachdem Auszahlungsläufe abgeglichen wurden.",
          copied: "Referenz in die Zwischenablage kopiert.",
          copiedBadge: "Kopiert",
          copyLabel: "Auszahlungsreferenz {reference} kopieren",
          copyError:
            "Die Referenz konnte nicht kopiert werden. Bitte versuchen Sie es erneut.",
        },
      },
      toasts: {
        consent: {
          grantedTitle: "Einwilligung erteilt",
          grantedDescription:
            "Polaris wird Ihre anonymisierten Daten in den nächsten Export aufnehmen.",
          revokedTitle: "Einwilligung widerrufen",
          revokedDescription: "Zukünftige Exporte werden sofort gestoppt.",
          updateFailedTitle: "Einwilligung konnte nicht aktualisiert werden",
        },
        exports: {
          queuedTitle: "Export in Warteschlange",
          queuedDescriptionTemplate:
            "{count} Datensätze für den Export in die Warteschlange gestellt.",
          queuedDescriptionFallback:
            "Exportauftrag in die Warteschlange gestellt. Unten den Fortschritt verfolgen.",
          failedTitle: "Datenexport fehlgeschlagen",
          queueNotConfigured:
            "Die Export-Warteschlange ist nicht konfiguriert.",
          releaseNotApproved:
            "Der Forschungsexport ist pausiert, bis eine unabhängige Prüfung der De-Identifizierung und die Freigabeprüfung abgeschlossen sind.",
          sectionRequired: "Wählen Sie mindestens einen Exportbereich aus.",
          startFailed:
            "Wir konnten den Export nicht starten. Bitte versuchen Sie es in Kürze erneut.",
        },
      },
      apiErrors: {
        campaignNotFound: "Kampagne nicht gefunden.",
        campaignNotAcceptingResponses:
          "Diese Kampagne akzeptiert derzeit keine Antworten.",
        consentChangeNotConfirmed:
          "Änderung der Einwilligung konnte nicht bestätigt werden.",
      },
      tips: {
        title: "Tipps zur Forschungsbeteiligung",
        description: "Behalten Sie die Kontrolle mit diesen kurzen Hinweisen.",
        entries: {
          reviewConsent: {
            title: "Einwilligungs-PDFs prüfen",
            description:
              "Jede Kampagne verlinkt auf ihren rechtsverbindlichen Einwilligungstext. Polaris speichert jede Version für Revisionssicherheit.",
          },
          trackPayouts: {
            title: "Auszahlungen verfolgen",
            description:
              "Sobald der Zahlungs-Workflow einen Batch einreiht, wechseln offene Auszahlungen auf „eingereicht“. Wir benachrichtigen Sie auf der Assistenten-Startseite.",
          },
          controlExports: {
            title: "Exporte kontrollieren",
            description:
              "Sie können Ihren eigenen Exportverlauf jederzeit herunterladen oder die Weitergabe widerrufen. Polaris aktualisiert alle Partner automatisch.",
          },
        },
      },
    },
    biomarkers: {
      metaTitle: "Laborergebnisse",
      breadcrumb: "Laborergebnisse",
      pageTitle: "Laborergebnisse",
      mobileSummary: {
        text: "Verfolgen Sie Ihre Laborergebnisse im Zeitverlauf mit Trendanalysen und Referenzbereichsvergleichen.",
        nextStep: "Neuen Messwert hinzufügen",
      },
      pageDescription:
        "Laborwerte aus Ihren Dokumenten werden hier automatisch erfasst, damit Sie Trends verfolgen und mit Referenzbereichen vergleichen können. Sie können jederzeit manuell einen Messwert hinzufügen.",
      header: {
        showingTemplate:
          "Zeigt {results} Ergebnis(se) · {readings} Messwerte insgesamt · {flagged} außerhalb des Bereichs",
        toggleAll: "Alle anzeigen",
        toggleFlaggedOnly: "Nur außerhalb des Referenzbereichs",
      },
      empty:
        "Keine Ergebnisse für diesen Filter. Neuere Dokumente befüllen diese Tabelle automatisch – erfassen Sie manuell einen Messwert, falls Sie ihn früher benötigen.",
      table: {
        test: "Test",
        biomarker: "Biomarker",
        trend: "Trend",
        latestValue: "Aktuellster Wert",
        referenceRange: "Referenzbereich",
        date: "Datum",
        status: "Status",
      },
      dateUnknown: "Datum unbekannt",
      uploadedDateDetailTemplate: "Hochgeladen {date}",
      card: {
        readingsCount: "{count} Werte",
        trendAria: "Trenddiagramm für {biomarker}",
        viewDescriptionAria: "Beschreibung für {biomarker} anzeigen",
        latestValue: "Aktuellster Wert",
        referenceRange: "Referenzbereich",
        date: "Datum",
        status: "Status",
      },
      assistantSummary: {
        emptyNoNumeric:
          "Keine numerischen Laborergebnis-Trends vorhanden. Fügen Sie ein numerisches Laborergebnis hinzu, um Trends zu sehen.",
        emptyNoReadings:
          "Es wurden noch keine Laborergebnis-Messwerte erfasst. Fügen Sie den ersten Laborwert hinzu, damit der Assistent Trends und Hinweise anzeigen kann.",
        dateLabelTemplate: " am {date}",
        flaggedOneTemplate:
          "Polaris hat 1 Laborergebnis markiert. {biomarker} wurde mit {value}{unit}{dateLabel} gemessen.",
        flaggedManyTemplate:
          "Polaris hat {count} Laborergebnisse markiert. {biomarker} wurde mit {value}{unit}{dateLabel} gemessen.",
        inRangeOneTemplate:
          "Dieses Laborergebnis verläuft innerhalb des Bereichs. Der neueste Wert für {biomarker} wurde mit {value}{unit}{dateLabel} erfasst.",
        inRangeManyTemplate:
          "Alle {count} numerischen Laborergebnisse verlaufen innerhalb des Bereichs. Der neueste Wert für {biomarker} wurde mit {value}{unit}{dateLabel} erfasst.",
        notAssessedOneTemplate:
          "Da die Quelle keinen Referenzbereich angab, hat Polaris nicht bewertet, ob {biomarker} im Bereich liegt. Letzter Wert: {value}{unit}{dateLabel}.",
        notAssessedManyTemplate:
          "Für {count} Ergebnisse wurden keine Referenzbereiche angegeben; daher hat Polaris nicht bewertet, ob sie im Bereich liegen. Letzter Wert für {biomarker}: {value}{unit}{dateLabel}.",
      },
      statusLegend:
        "Der Status vergleicht nur den neuesten Wert mit dem von der Quelle erfassten Referenzbereich. Rot bedeutet außerhalb des Bereichs oder von der Quelle markiert.",
      status: {
        noRange: "Kein Referenzbereich festgelegt",
        noRangeHelper: "Kein Referenzbereich angegeben",
        notAssessed: "Nicht bewertet",
        notAssessedHelper: "Die Quelle hat keinen Referenzbereich angegeben",
        flagged: "Von der Quelle markiert",
        flaggedHelper: "Die Quelle hat dieses Ergebnis als auffällig markiert",
        above: "Erhöht",
        aboveHelper: "Ziel ≤ {max}",
        below: "Erniedrigt",
        belowHelper: "Ziel ≥ {min}",
        within: "Im Normbereich",
        withinHelper: "Im Zielbereich",
        qualitative: "Qualitativ",
        qualitativeHelper: "Nicht-numerisches Ergebnis",
      },
      dialog: {
        trigger: "Messwert hinzufügen",
        title: "Laborergebnis hinzufügen",
        description:
          "Erfassen Sie ein Laborergebnis, um Trends aktuell zu halten und es mit Referenzbereichen zu vergleichen.",
        form: {
          biomarkerLabel: "Test",
          biomarkerPlaceholder: "z. B. Hämoglobin oder CA 125",
          valueLabel: "Wert",
          unitLabel: "Einheit",
          unitPlaceholder: "mg/dL",
          refMinLabel: "Referenzbereich (Min.)",
          refMaxLabel: "Referenzbereich (Max.)",
          optionalPlaceholder: "Optional",
          observedLabel: "Gemessen am",
          saveButton: "Messwert speichern",
          saving: "Wird gespeichert…",
          cancel: "Abbrechen",
        },
      },
      toasts: {
        saved: "Laborergebnis gespeichert.",
        saveError:
          "Dieses Laborergebnis konnte nicht gespeichert werden. Versuchen Sie es erneut.",
        invalid: "Bitte überprüfen Sie die hervorgehobenen Felder.",
      },
      categories: {
        trendable: {
          title: "Tumormarker & Laborwerte",
          description:
            "Numerische Werte, deren Verlauf über die Zeit mit einem Referenzbereich verglichen werden kann.",
        },
        molecular: {
          title: "Molekulare & genomische Befunde",
          description:
            "Qualitative Befunde wie Mutationen, Fusionen oder IHC-Marker.",
        },
        other: {
          title: "Sonstige Biomarker",
          description: "Messwerte, die nicht in die obigen Kategorien passen.",
        },
        needsAttention: {
          title: "Benötigt Aufmerksamkeit",
          description:
            "Ergebnisse außerhalb des Bereichs oder im Quellbericht als auffällig markiert.",
        },
        cancerBiomarkers: {
          title: "Krebs-Biomarker",
          description:
            "Tumormarker, molekulare Befunde, IHC, MSI/MMR/TMB, PD-L1 sowie keimbahnbezogene oder somatische Krebsergebnisse.",
        },
        treatmentMonitoring: {
          title: "Therapieüberwachung",
          description:
            "Blutbild, Nieren-, Leber-, Elektrolyt-, Schilddrüsen- und Gerinnungswerte sowie weitere Laborwerte, die im Rahmen der Krebstherapie regelmäßig kontrolliert werden.",
        },
        otherRelevant: {
          title: "Weitere relevante Ergebnisse",
          description:
            "Auffällige oder behandlungsrelevante Ergebnisse, die nicht in die Hauptbereiche passen.",
        },
      },
      historyDialog: {
        titleTemplate: "Verlauf: {biomarker}",
        descriptionTemplate: "{count} Messwerte im Zeitverlauf",
        empty: "Keine Daten verfügbar",
        close: "Schließen",
      },
    },
    settings: {
      menu: {
        title: "Einstellungen",
        account: "Konto",
        credits: "Guthaben",
        appearance: "Design",
        language: "Sprache",
        connections: "Verbindungen",
        notifications: "Benachrichtigungen",
        email: "E-Mail",
        sessions: "Sitzungen",
        password: "Passwort",
      },
      pages: {
        account: {
          title: "Mein Konto",
          avatar: "Avatar",
          clickToChange:
            "Klicken Sie auf den Avatar, um Ihr Profilbild zu ändern.",
          nameEmail: "Name & E-Mail",
          nameEmailTemplate: "{name}, {email}",
          currentSignIn: "Aktuelle Anmeldung",
          signedInAs: "Angemeldet als {email}",
          deleteAccount: "Konto löschen",
          deleteDescription: "Ihr Konto dauerhaft löschen.",
          deleteDialog: {
            title: "Letzte Bestätigung",
            descriptionTemplate:
              "Diese Aktion kann nicht rückgängig gemacht werden. Zur Bestätigung geben Sie bitte die E-Mail-Adresse {email} ein.",
            placeholderTemplate: "Geben Sie {email} zur Bestätigung ein",
          },
          errors: {
            invalidFormData: "Ungültige Formulardaten.",
            adminAccountCannotDelete: "Admin-Konto kann nicht gelöscht werden.",
            accountDeleted: "Konto gelöscht.",
            noAvatarToDelete: "Kein Avatar zum Löschen vorhanden.",
            avatarDeleted: "Avatar gelöscht.",
            avatarUpdated: "Avatar aktualisiert.",
            invalidIntent: "Ungültige Aktion.",
            unexpectedError: "Ein unerwarteter Fehler ist aufgetreten.",
          },
        },
        credits: {
          title: "Guthaben",
          description:
            "Kontostand ansehen, Guthaben hinzufügen und letzte Nutzung prüfen.",
          addCredits: {
            title: "Guthaben hinzufügen",
            description: "Zahlung wird sicher über {provider} abgewickelt.",
            helper:
              "Guthaben verfällt nicht und kann für KI-Analysen genutzt werden.",
            cta: "Guthaben mit Stripe hinzufügen",
          },
          history: {
            title: "Letzte Transaktionen",
            description: "Ihre letzten 10 Guthaben-Updates.",
            empty: "Noch keine Transaktionen erfasst.",
            headers: {
              date: "Datum",
              type: "Typ",
              description: "Beschreibung",
              amount: "Betrag",
            },
          },
        },
        appearance: {
          title: "Design",
          description:
            "Passen Sie das Erscheinungsbild der App an. Wechseln Sie automatisch zwischen Tag- und Nacht-Designs.",
          largeText: {
            title: "Große Schrift",
            description: "Erhöht Schriftgröße und Abstände in der App.",
          },
        },
        language: {
          title: "Sprache",
          description:
            "Legen Sie Ihre bevorzugte Sprache für KI-generierte Inhalte und Zusammenfassungen fest.",
          hint: "Diese Einstellung bestimmt die Sprache für KI-generierte Inhalte und Zusammenfassungen.",
          save: "Einstellung speichern",
          saving: "Wird gespeichert…",
          toasts: {
            invalidSelection: "Ungültige Sprachauswahl.",
            updated: "Spracheinstellung aktualisiert.",
          },
        },
        connections: {
          title: "Verbundene Konten",
          description:
            "Hier können Sie Ihr Konto mit Diensten von Drittanbietern verbinden.",
          status: {
            connectedOnTemplate: "Verbunden am {date}",
            notConnected: "Nicht verbunden",
          },
          actions: {
            connect: "Verbinden",
            disconnect: "Trennen",
            connecting: "Wird verbunden…",
            disconnecting: "Wird getrennt…",
          },
          toasts: {
            connectFailed: "Verbindung konnte nicht hergestellt werden.",
            disconnectFailed: "Verbindung konnte nicht getrennt werden.",
          },
        },
        notifications: {
          title: "Benachrichtigungen",
          description:
            "Wählen Sie, wie Polaris Sie an Aktualisierungen zu Ihrer Behandlung erinnern soll.",
          toasts: {
            unsupportedAction: "Aktion nicht unterstützt",
            channelsRequired: "Wählen Sie mindestens einen Versandkanal aus.",
            updateFailed:
              "Erinnerungseinstellungen konnten nicht aktualisiert werden.",
            updated: "Erinnerungseinstellungen aktualisiert.",
          },
          form: {
            cardTitle: "Erinnerungseinstellungen",
            cardDescription:
              "Konfigurieren Sie Häufigkeit, Versandkanäle und Erinnerungszeiten.",
            enableLabel: "Erinnerungen aktivieren",
            enableDescription:
              "Erinnerungen umfassen tägliche Zusammenfassungen von Dokumenten, KI-Auswertungen und Studienabgleichen.",
            cadenceLabel: "Häufigkeit",
            sendTimeLabel: "Erinnerungszeit (UTC)",
            timezoneLabel: "Zeitzone",
            timezoneFootnote:
              "Die Zeitzonenauswahl wird für zukünftige Lokalisierungen gespeichert.",
            channelsLabel: "Versandkanäle",
            cadenceOptions: {
              daily: "Täglich",
              weekly: "Wöchentlich",
              monthly: "Monatlich",
            },
            channelNames: {
              email: "E-Mail",
              sms: "SMS",
              push: "Push",
            },
            save: "Einstellungen speichern",
            saving: "Wird gespeichert…",
          },
          upcoming: {
            title: "Geplante Sendungen",
            description:
              "Verfolgen Sie die nächste geplante Sendung und die letzten Zustellungen.",
            nextReminder: "Nächste Erinnerung",
            disabled: "Erinnerungen sind derzeit deaktiviert.",
            recentTitle: "Letzte Zustellungen",
            recentEmpty: "Bisher wurden keine Erinnerungszustellungen erfasst.",
            table: {
              headers: {
                scheduled: "Geplant",
                channel: "Kanal",
                status: "Status",
                sent: "Gesendet",
              },
              statuses: {
                sent: "Gesendet",
                failed: "Fehlgeschlagen",
                pending: "Ausstehend",
              },
              notAvailable: "—",
            },
          },
          components: {
            stats: {
              errorTitle: "Fehler",
              errorDescription:
                "Benachrichtigungsstatistiken konnten nicht geladen werden.",
              cards: {
                totalTitle: "Insgesamt gesendet",
                totalSubtitle: "E-Mail-Benachrichtigungen insgesamt",
                deliveredTitle: "Zugestellt",
                deliveredSubtitle: "{rate}% Erfolgsquote",
                failedTitle: "Fehlgeschlagen",
                failedSubtitle: "{rate}% Fehlerrate",
                pendingTitle: "Ausstehend",
                pendingSubtitle: "Wartet auf Zustellung",
              },
              activity: {
                title: "Letzte Aktivität",
                description:
                  "Aktivität der E-Mail-Benachrichtigungen in den letzten 7 Tagen",
                legendDaily: "Tägliche Aktivität",
                legendSent: "Gesendet",
                legendFailed: "Fehlgeschlagen",
                emptyTitle: "Keine aktuellen Aktivitäten",
                emptySubtitle:
                  "Ihre Benachrichtigungsaktivität wird hier angezeigt",
              },
              quick: {
                title: "Leistungskennzahlen",
                description: "Leistungsindikatoren der E-Mail-Zustellung",
                successRate: "Zustell-Erfolgsrate",
                avgDaily: "Durchschnittliche E-Mails pro Tag",
                perDaySuffix: "/Tag",
                systemHealth: "Systemzustand",
                healthGood: "Gut",
                healthNeedsAttention: "Aufmerksamkeit erforderlich",
              },
            },
            history: {
              errorTitle: "Fehler",
              errorDescription:
                "Benachrichtigungsverlauf konnte nicht geladen werden.",
              headerTitle: "E-Mail-Verlauf",
              headerDescription:
                "Sehen Sie Ihren E-Mail-Benachrichtigungsverlauf und den Zustellstatus ein",
              totalTemplate: "{count} Benachrichtigungen insgesamt",
              searchPlaceholder: "Benachrichtigungen durchsuchen…",
              statusPlaceholder: "Nach Status filtern",
              filterAll: "Alle Status",
              filterSent: "Gesendet",
              filterFailed: "Fehlgeschlagen",
              filterPending: "Ausstehend",
              filterCancelled: "Storniert",
              emptyTitle: "Keine Benachrichtigungen gefunden",
              emptyAdjustFilters: "Versuchen Sie, Ihre Filter anzupassen",
              emptyWillAppear:
                "Ihre E-Mail-Benachrichtigungen werden hier angezeigt, sobald sie gesendet wurden",
              loadMore: "Mehr laden (demnächst verfügbar)",
              item: {
                toPrefix: "An: ",
                sentTemplate: "Gesendet: {date}",
                createdTemplate: "Erstellt: {date}",
                showMore: "Mehr anzeigen",
                showLess: "Weniger anzeigen",
                idLabel: "Benachrichtigungs-ID:",
                errorLabel: "Fehler:",
                templateLabel: "Vorlage:",
              },
            },
          },
        },
        email: {
          title: "E-Mail-Benachrichtigungen",
          description:
            "Verwalten Sie Ihre Einstellungen für E-Mail-Benachrichtigungen und Abonnements.",
          cardTitle: "E-Mail-Einstellungen",
          cardDescription:
            "Konfigurieren Sie, wie und wann Sie E-Mail-Benachrichtigungen erhalten.",
          save: "Einstellungen speichern",
          saving: "Wird gespeichert…",
          unsavedChanges: "Sie haben ungespeicherte Änderungen",
          toasts: {
            saveSuccess:
              "Benachrichtigungseinstellungen erfolgreich aktualisiert.",
            saveError: "Aktualisierung der Einstellungen fehlgeschlagen.",
          },
          enableLabel: "E-Mail-Benachrichtigungen aktivieren",
          enableDescription: "E-Mail-Benachrichtigungen von Polaris erhalten",
          enableDescriptionTemplate:
            "E-Mail-Benachrichtigungen an {email} erhalten",
          frequencyLabel: "Benachrichtigungshäufigkeit",
          frequencyHelp:
            "Wählen Sie, wie oft Sie Benachrichtigungen erhalten möchten",
          digestTimeLabel: "Uhrzeit der Zusammenfassung",
          digestTimeHelp:
            "Um wie viel Uhr möchten Sie Ihre Zusammenfassung erhalten?",
          categoriesLabel: "Benachrichtigungskategorien",
          categoriesDescription:
            "Wählen Sie, welche Arten von Benachrichtigungen Sie erhalten möchten.",
          testEmail: {
            button: "Test-E-Mail",
            sendingLabel: "Wird gesendet…",
            firstNameFallback: "Testbenutzer",
            successToast: "Test-E-Mail erfolgreich gesendet.",
            errorToast: "Senden der Test-E-Mail fehlgeschlagen.",
          },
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
                "Benachrichtigungen über anstehende Termine erhalten",
            },
            documents: {
              name: "Dokumente",
              description:
                "Benachrichtigt werden, wenn neue Dokumente hochgeladen werden",
            },
            messages: {
              name: "Nachrichten",
              description:
                "Hinweise auf neue Nachrichten von Ihrem Betreuungsteam",
            },
            biomarkers: {
              name: "Biomarker",
              description:
                "Benachrichtigungen über Biomarker-Ergebnisse und Warnhinweise",
            },
            tasks: {
              name: "Aufgaben & Erinnerungen",
              description: "Erinnerungen an Aufgaben und Fälligkeiten",
            },
            system: {
              name: "Systembenachrichtigungen",
              description:
                "Wichtige System-Updates und Kontobenachrichtigungen",
            },
            marketing: {
              name: "Marketing & Neuigkeiten",
              description: "Produkt-Updates, Tipps und Newsletter",
            },
          },
        },
        password: {
          title: "Passwort",
          changeTitle: "Passwort ändern",
          changeDescription:
            "Wenn Sie bereits ein Passwort festgelegt haben, können Sie es hier aktualisieren. Wenn Sie Ihr Passwort vergessen haben, setzen Sie es bitte unten zurück.",
          resetTitle: "Passwort zurücksetzen",
          resetDescription:
            "Wenn Sie Ihr Passwort vergessen haben, können Sie es hier zurücksetzen. Falls Sie sich über GitHub / Google oder einen anderen Dienst registriert haben, können Sie hier ebenfalls Ihr Passwort festlegen.",
          resetCta: "Passwort zurücksetzen ↗",
          dialog: {
            trigger: "Passwort ändern",
            title: "Passwort ändern",
            description:
              "Ändern Sie hier Ihr Passwort. Sie können Ihr aktuelles Passwort ändern und ein neues festlegen.",
            fields: {
              currentPassword: "Aktuelles Passwort",
              newPassword: "Neues Passwort",
              confirmNewPassword: "Neues Passwort bestätigen",
            },
            actions: {
              save: "Änderungen speichern",
              saving: "Wird gespeichert…",
            },
            toasts: {
              success:
                "Passwort erfolgreich geändert! Andere Sitzungen wurden abgemeldet.",
              error: "Ein unerwarteter Fehler ist aufgetreten.",
            },
          },
        },
        sessions: {
          title: "Sitzungen",
          description:
            "Bei Bedarf können Sie sich von allen anderen Browser-Sitzungen abmelden. Einige Ihrer letzten Sitzungen werden unten angezeigt, aber diese Liste ist möglicherweise nicht vollständig. Wenn Sie den Verdacht haben, dass Ihr Konto kompromittiert wurde, sollten Sie auch Ihr Passwort ändern.",
          errorLoading: "Fehler beim Laden der Sitzungen.",
          refresh: "Aktualisieren",
          empty: "Keine Sitzungen gefunden.",
          toastSuccess: "Andere Sitzungen wurden erfolgreich abgemeldet.",
          toastError: "Ein unerwarteter Fehler ist aufgetreten.",
          revoke: {
            trigger: "Andere Sitzungen abmelden",
            title: "Sind Sie sicher?",
            description:
              "Sind Sie sicher, dass Sie sich von anderen Sitzungen abmelden möchten? Dadurch werden Sie von allen Sitzungen außer der aktuellen abgemeldet.",
            cancel: "Abbrechen",
            confirm: "Abmelden",
            confirming: "Wird abgemeldet…",
          },
          labels: {
            currentDevice: "Aktuelles Gerät",
            ipAddress: "IP-Adresse: {address}",
            unknownIp: "Unbekannte IP",
            unknownSystem: "Unbekanntes System",
            unknownBrowser: "Unbekannter Browser",
            lastActive: "Zuletzt aktiv: {timestamp}",
          },
        },
      },
    },
    support: {
      taskBoard: {
        addTask: "Aufgabe hinzufügen",
        addTaskDisabled:
          "Nur Personen mit Verwaltungszugriff können neue Aufgaben hinzufügen.",
        adding: "Wird hinzugefügt…",
        add: "Aufgabe hinzufügen",
        addPlaceholder: "Zu {column} hinzufügen",
        viewDetails: "Details ansehen",
        moveUp: "Nach oben",
        moveDown: "Nach unten",
        toPreviousColumn: "Zur vorherigen Spalte",
        toNextColumn: "Zur nächsten Spalte",
        dragHandleDescription: "Ziehgriff",
        caregiver: "Betreuungspersonen",
        unassigned: "Nicht zugewiesen",
        noDueDate: "Kein Fälligkeitsdatum",
        due: "Fällig am {date}",
        empty: {
          manage:
            "Noch keine Aufgaben. Fügen Sie eine hinzu, um Arbeit sichtbar zu machen.",
          view: "Keine Aufgaben in dieser Spalte.",
        },
        reorderAriaLabel: "Aufgabe {title} neu anordnen",
        normal: "Normal",
        priority: {
          low: "Niedrig",
          normal: "Normal",
          high: "Hoch",
          urgent: "Dringend",
        },
        keyboardInstructions: {
          grab: "Fokussieren Sie den Ziehgriff und drücken Sie die Eingabetaste oder Leertaste, um diese Aufgabe auszuwählen. Verwenden Sie dann die Pfeiltasten zum Verschieben. Drücken Sie Escape zum Abbrechen.",
          grabbed:
            "Aufgabe ausgewählt. Verwenden Sie die Pfeiltasten, um sie innerhalb der Spalte oder zwischen den Spalten zu verschieben. Drücken Sie die Eingabetaste zum Ablegen oder Escape zum Abbrechen.",
        },
        form: {
          title: "Aufgabendetails",
          currentlyIn: "Aktuell in {column}",
          titleLabel: "Titel",
          priorityLabel: "Priorität",
          dueDateLabel: "Fälligkeitsdatum",
          descriptionLabel: "Beschreibung",
          selectPriorityPlaceholder: "Priorität wählen",
          saveChanges: "Änderungen speichern",
          saving: "Speichern…",
          saveDueDate: "Fälligkeitsdatum speichern",
          savingDueDate: "Speichern…",
          clearDueDate: "Datum entfernen",
          descriptionPlaceholder:
            "Mehr Kontext oder nächste Schritte für diese Aufgabe hinzufügen.",
        },
        lanes: {
          tasks: "Aufgaben",
          todo: "Zu erledigen",
          inProgress: "In Bearbeitung",
          review: "Prüfen",
          done: "Erledigt",
          notSet: "Nicht gesetzt",
        },
        laneDescriptions: {
          todo: "Neue oder nicht zugewiesene Supportarbeit.",
          inProgress:
            "Mitglieder des Betreuungsteams arbeiten aktiv an diesen Aufgaben.",
          done: "Kürzlich abgeschlossene Arbeiten und Follow-ups.",
        },
        summary: {
          lane: "Spalte",
          assignee: "Zuständig",
          dueDate: "Fälligkeitsdatum",
          priority: "Priorität",
          notSet: "Nicht gesetzt",
        },
        activity: {
          title: "Aktivitätsverlauf",
          loading: "Aktivität wird geladen…",
          empty: "Noch keine Aktivität aufgezeichnet.",
        },
        assignSelf: "Mir zuweisen",
        clearAssignee: "Zuweisung entfernen",
        readOnly: {
          titleLabel: "Titel",
          descriptionLabel: "Beschreibung",
          noDetails: "Noch keine weiteren Details.",
          notice:
            "Sie können diese Aufgabe ansehen, aber nur Mitglieder des Betreuungsteams mit Verwaltungszugriff können sie bearbeiten.",
        },
        errors: {
          "patient-id-required": "Patienten-ID ist erforderlich.",
          "permission-denied":
            "Sie haben keine Berechtigung, Aufgaben zu verwalten.",
          "title-required": "Aufgabentitel ist erforderlich.",
          "invalid-column": "Ungültige Spalte.",
          "invalid-due-date": "Ungültiges Fälligkeitsdatum.",
          "invalid-assignment": "Ungültige Zuweisungsänderung.",
          "task-id-required": "Aufgaben-ID ist erforderlich.",
          "invalid-description": "Ungültige Beschreibung.",
          "invalid-priority": "Ungültige Priorität.",
          "no-changes": "Keine Änderungen übermittelt.",
          "unsupported-action": "Nicht unterstützte Aktion.",
        },
        relativeFallback: "bald",
      },
    },
  },
};
