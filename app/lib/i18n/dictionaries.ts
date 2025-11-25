import type { SignUpRole } from "~/lib/constants/roles";
import type { LanguageCode } from "./types";

type RoleCopy = Record<SignUpRole, { label: string; description: string }>;
type FeatureCopy = { title: string; description: string };
type StepCopy = { step: string; title: string; description: string };
type TestimonialCopy = { quote: string; author: string; role: string };

type FooterColumn<T extends string> = {
  title: string;
  links: Record<T, string>;
};

export type LandingCopy = {
  hero: {
    badge: string;
    title: string;
    highlight: string;
    description: string;
    primaryCta: string;
    secondaryCta: string;
    trustBadges: [string, string, string];
  };
  patients: {
    badge: string;
    heading: string;
    description: string;
    cta: string;
    features: Record<
      "aiCompanion" | "supportTeam" | "documentHub",
      FeatureCopy
    >;
  };
  caregivers: {
    badge: string;
    heading: string;
    description: string;
    cta: string;
    features: Record<"monitor" | "coordinate" | "assistant", FeatureCopy>;
  };
  howItWorks: {
    heading: string;
    description: string;
    steps: Record<"create" | "connect" | "manage", StepCopy>;
  };
  testimonials: {
    heading: string;
    description: string;
    list: Record<"sarah" | "david" | "jennifer", TestimonialCopy>;
  };
  cta: {
    heading: string;
    description: string;
    primaryCta: string;
    secondaryCta: string;
    footnote: string;
  };
  footer: {
    description: string;
    product: FooterColumn<"patients" | "support" | "features" | "pricing">;
    company: FooterColumn<"about" | "privacy" | "terms" | "security">;
    support: FooterColumn<"docs" | "help" | "contact">;
    legal: string;
  };
};

export type AuthCopy = {
  common: {
    emailLabel: string;
    passwordLabel: string;
    nameLabel: string;
    newPasswordLabel: string;
    confirmPasswordLabel: string;
    emailPlaceholder: string;
    passwordPlaceholder: string;
    namePlaceholder: string;
    forgotPasswordLink: string;
    backToSignIn: string;
    orContinue: string;
    socialLoginWith: string;
    sessionExpired: string;
  };
  signIn: {
    title: string;
    description: string;
    button: string;
    buttonLoading: string;
    noAccount: string;
    noAccountCta: string;
  };
  signUp: {
    title: string;
    description: string;
    roleLegend: string;
    roleHelper: string;
    roles: RoleCopy;
    button: string;
    buttonLoading: string;
    terms: {
      template: string;
      agreement: string;
      termsLabel: string;
      privacyLabel: string;
      medicalDisclaimerLabel: string;
    };
    hasAccount: string;
    hasAccountCta: string;
  };
  forgotPassword: {
    title: string;
    description: string;
    placeholder: string;
    button: string;
    buttonLoading: string;
  };
  resetPassword: {
    title: string;
    description: string;
    button: string;
    buttonLoading: string;
  };
  completeProfile: {
    titleTemplate: string;
    description: string;
    roleLegend: string;
    roleHelper: string;
    button: string;
    buttonLoading: string;
  };
};

export type TranslationDictionary = {
  languageName: string;
  common: {
    home: string;
    actions: {
      signIn: string;
      signUp: string;
      getStarted: string;
      startFreeToday: string;
      seeHowItWorks: string;
    };
    languageSwitcher: {
      label: string;
      placeholder: string;
    };
    passwordField: {
      show: string;
      hide: string;
    };
    assistant?: {
      breadcrumb: string;
      heroTitle: string;
      heroDescription: string;
      sidebar: {
        title: string;
        description: string;
        newChatAria: string;
        empty: string;
      };
      header: {
        newConversation: string;
        updatedAgo: string; // {distance}
        readyFirstMessage: string;
        messagesCount: string; // {count}
      };
      input: {
        placeholder: string;
      };
      toasts: {
        sendFailed: string;
        selectConversation: string;
        waitStreaming: string;
      };
      stats: {
        online: string;
        idle: string;
        prompts: string;
        responses: string;
        thisWeek: string;
        flagged: string;
        biomarkers: string;
        latestDoc: string;
        untitled: string;
        nextEvent: string;
        onDate: string;
      };
      empty: {
        title: string;
        description: string;
        features: {
          documentAnalysis: string;
          visitPreparation: string;
          healthSummaries: string;
          biomarkerInsights: string;
        };
      };
    };
  };
  landing: LandingCopy;
  auth: AuthCopy;
  notFound: {
    message: string;
    detail: string;
  };
  todos: {
    title: string;
    addTask: string;
    createTaskTitle: string;
    createTaskDescription: string;
    noTasksFound: string;
    noTasksFoundDetail: string;
    filters: {
      allTasks: string;
      overdue: string;
      dueToday: string;
      thisWeek: string;
      completed: string;
      allPriorities: string;
      urgent: string;
      high: string;
      normal: string;
      low: string;
      allCategories: string;
      medication: string;
      appointment: string;
      exercise: string;
      diet: string;
      labWork: string;
      other: string;
    };
    form: {
      taskTitle: string;
      taskTitlePlaceholder: string;
      priority: string;
      selectPriority: string;
      category: string;
      selectCategory: string;
      dueDate: string;
      notes: string;
      notesPlaceholder: string;
      addTask: string;
      addingTask: string;
    };
    item: {
      overdueBy: string;
      due: string;
    };
  };
  userNav: {
    homePage: string;
    accountSettings: string;
    adminPanel: string;
    logout: string;
  };
  dashboard: {
    title: string;
    uploadDocument: string;
    reviewTimeline: string;
    inviteSupportTeam: string;
    getSecondOpinion: string;
    greeting: string;
    sidebar?: {
      patientHub: string;
      carePlanVersionTemplate: string; // Care plan v{version}
      items: {
        overview: string;
        supportTeam: string;
        documents: string;
        selfReports: string;
        todos: string;
        timeline: string;
        biomarkers: string;
        guidelines: string;
        deepSearch: string;
        trials: string;
        assistant: string;
        marketplace: string;
      };
    };
    sidebarCaregiver?: {
      supportHub: string;
      patientsCountTemplate: string; // Patients ({count})
      items: {
        overview: string;
        myPatients: string;
        todos: string;
        messages: string;
      };
      roleCard: { title: string; description: string };
    };
    overview: {
      title: string;
      breadcrumb: string;
      welcomeBack: string;
      healthSummary: string;
      pendingReviews: string;
      document: string;
      documents: string;
      upcomingEvents: string;
      none: string;
      assistantStatus: string;
      ready: string;
      wakingUp: string;
      totalDocuments: string;
      timelineEventsTracked: string;
      biomarkersTracked: string;
      selfReportsThisWeek: string;
      latestDocuments: string;
      latestDocumentsDescription: string;
      buildYourHealthRecord: string;
      buildYourHealthRecordDescription: string;
      uploadDocumentAction: string;
      autoExtractTip: string;
      untitledDocument: string;
      uploaded: string;
      recentTimelineEvents: string;
      recentTimelineEventsDescription: string;
      timelineStartsHere: string;
      timelineStartsHereDescription: string;
      openTimeline: string;
      visitBrief: string;
      visitBriefDescription: string;
      createTimelineEntry: string;
      biomarkerHighlights: string;
      biomarkerHighlightsDescription: string;
      trackedBiomarker: string;
      trackedBiomarkers: string;
      flaggedValue: string;
      flaggedValues: string;
      trackFirstBiomarker: string;
      trackFirstBiomarkerDescription: string;
      logBiomarker: string;
      baselineLabsTip: string;
      observed: string;
      range: string;
      selfReportedNotes: string;
      selfReportedNotesDescription: string;
      entryLogged: string;
      entriesLogged: string;
      categoryTracked: string;
      categoriesTracked: string;
      highSeverityNote: string;
      highSeverityNotes: string;
      captureHowYouFeel: string;
      captureHowYouFeelDescription: string;
      addSelfReport: string;
      sharingPatternTip: string;
      symptom: string;
      unableToLoadDashboard: string;
      unableToLoadDashboardDescription: string;
    };
    caregiver: {
      title: string;
      breadcrumb: string;
      welcomeBack: string;
      supportingPatient: string;
      supportingPatients: string;
      description: string;
      activePatients: string;
      secureAccess: string;
      pendingInvitations: string;
      waitingResponse: string;
      unreadThreads: string;
      newMessages: string;
      activePatientsCount: string;
      secureAccessDescription: string;
      readyToSupport: string;
      readyToSupportDescription: string;
      pendingInvitationsCount: string;
      acceptInvitations: string;
      allCaughtUp: string;
      noPendingInvitations: string;
      relationship: string;
      unreadMessages: string;
      upToDate: string;
      joined: string;
      invited: string;
      viewMessages: string;
      manageAccess: string;
      invitationPending: string;
      reviewInvitation: string;
      justNow: string;
    };
    documents: {
      title: string;
      breadcrumb: string;
      pageTitle: string;
      pageDescription: string;
      upload?: {
        dragDrop: string;
        browse: string;
        acceptsTemplate: string; // "Accepts PDF, JPEG, PNG · up to {size}MB each"
        features: {
          triage: { title: string; description: string };
          storage: { title: string; description: string };
        };
      };
      detail: {
        metaTitle: string;
        metaTitleDocument: string;
        breadcrumb: string;
        breadcrumbDocument: string;
        backToDocuments: string;
        document: string;
        documentDetail: string;
        uploaded: string;
        source: string;
        assistantQuickTake: string;
        notSummarized: string;
        tokensProcessed: string;
        highlightedFindings: string;
        fullText: string;
        clinicalNotes: string;
        original: string;
        inlineViewer: string;
        structuredTextNotAvailable: string;
        reviewTab: string;
        reviewInstructions: string;
        reviewPlaceholder: string;
        markAsReviewed: string;
        reviewOptionalLabel: string;
        notReviewedYet: string;
        reviewStatusNotReviewed: string;
        reviewedByCareTeam: string;
        reprocessWithGemini: string;
        reprocessing: string;
        extractionDetails: string;
        extractionModelLabel: string;
        extractionLatencyLabel: string;
        extractionFileSizeLabel: string;
        extractionStrategyLabel: string;
        extractionReviewedLabel: string;
        manualReviewLabel: string;
        geminiPdfLabel: string;
        geminiImageLabel: string;
        downloadOriginal: string;
        addNotePlaceholder: string;
        contextOptional: string;
        useSelectedText: string;
        pasteExcerptPlaceholder: string;
        maxCharacters: string;
        saving: string;
        saveNote: string;
        notesAndHighlights: string;
        noAnnotations: string;
        added: string;
        documentMetadata: string;
        operationalDetails: string;
        priority: string;
        version: string;
        uploadedLabel: string;
        checksum: string;
        lastUpdate: string;
        archived: string;
        downloadOriginalButton: string;
        openInNewTab: string;
        documentDetails: string;
        titleLabel: string;
        titlePlaceholder: string;
        documentTypeLabel: string;
        documentTypePlaceholder: string;
        saveChanges: string;
        retryIngestion: string;
        jobStatus?: {
          completed: string;
          failed: string;
          canceled: string;
          needsManualReview: string;
          queued: string;
          processing: string;
          contentIngestion: string;
          geminiExtraction: string;
          structuredExtraction: string;
          entityPersistence: string;
        };
        requeuing: string;
        retryIngestionDescription: string;
        returnToStandardPriority: string;
        escalateToHighPriority: string;
        standardPriorityDescription: string;
        highPriorityDescription: string;
        updating: string;
        dangerZone: string;
        dangerZoneDescription: string;
        deleteDocument: string;
        deleteDocumentTitle: string;
        deleteDocumentDescription: string;
        cancel: string;
        delete: string;
        deleting: string;
        aiInsight: string;
        summariesGenerated: string;
        notProcessed: string;
        tokensProcessedLabel: string;
        processingHistory: string;
        queueAttempts: string;
        noJobs: string;
        queued: string;
        status: string;
        attempts: string;
        completed: string;
        error: string;
        extractedEntities: string;
        structuredValues: string;
        noEntities: string;
        type: string;
        value: string;
        confidence: string;
        revisionHistory: string;
        loggedActions: string;
        exportAudit: string;
        noRevisions: string;
      };
    };
    assistant?: {
      breadcrumb: string;
      heroTitle: string;
      heroDescription: string;
      sidebar: {
        title: string;
        description: string;
        newChatAria: string;
        empty: string;
      };
      header: {
        newConversation: string;
        updatedAgo: string; // {distance}
        readyFirstMessage: string;
        messagesCount: string; // {count}
      };
      input: {
        placeholder: string;
      };
      toasts: {
        sendFailed: string;
        selectConversation: string;
        waitStreaming: string;
      };
      stats: {
        online: string;
        idle: string;
        prompts: string;
        responses: string;
        thisWeek: string;
        flagged: string;
        biomarkers: string;
        latestDoc: string;
        untitled: string;
        nextEvent: string;
        onDate: string;
      };
      empty: {
        title: string;
        description: string;
        features: {
          documentAnalysis: string;
          visitPreparation: string;
          healthSummaries: string;
          biomarkerInsights: string;
        };
      };
    };
    messages?: {
      breadcrumb: string;
      pageTitle: string;
      pageDescriptionPatient: string;
      pageDescriptionCaregiver: string;
      threadsTitle: string;
      emptyThreads: {
        title: string;
        descriptionPatient: string;
        descriptionCaregiver: string;
      };
      selectThread: {
        title: string;
        description: string;
      };
      threadItem: {
        noMessages: string;
      };
      input: {
        label: string;
        placeholder: string;
        shortcutHint: string;
        sendAria: string;
      };
      toasts: {
        sent: string;
        sentLive: string;
        sendFailed: string;
      };
    };
    caregivers?: {
      breadcrumb: string;
      pageTitle: string;
      pageDescriptionTemplate: string; // {name}
      invite: {
        title: string;
        description: string;
        form: {
          emailLabel: string;
          emailPlaceholder: string;
          relationshipLabel: string;
          relationshipPlaceholder: string;
          sendButton: string;
        };
      };
      empty: {
        title: string;
        description: string;
      };
      active: {
        title: string; // may include {count}
        description: string;
      };
      pending: {
        title: string; // may include {count}
        description: string;
      };
      revoked: {
        title: string; // may include {count}
        description?: string;
      };
      card: {
        access: {
          canEditTitle: string;
          canEditDescription: string;
          viewOnlyTitle: string;
          viewOnlyDescription: string;
          editToggleLabel: string;
          editToggleAriaEnable: string; // {name}
          editToggleAriaDisable: string; // {name}
        };
        meta: {
          invited: string; // Invited {time}
          accepted: string; // Accepted {time}
          revoked: string; // Revoked {time}
        };
        revokeButton: string;
        sendingInvitation: string;
        pending: string;
        status: {
          pending: string;
          accepted: string;
          revoked: string;
        };
      };
      toasts: {
        inviteSent: string;
        accessRevoked: string;
        permissionsUpdated: string;
      };
    };
    patients?: {
      breadcrumb: string;
      pageTitle: string;
      pageDescriptionTemplate: string; // {name}
      empty: {
        title: string;
        description: string;
      };
      active: {
        title: string; // may include {count}
        description: string;
      };
      pending: {
        title: string; // may include {count}
        description: string;
      };
      card: {
        relationshipPrefix: string; // e.g., "Relationship: {relationship}"
        status: {
          pending: string;
          accepted: string;
          revoked: string;
        };
        meta: {
          invited: string; // Invited {time}
          accepted: string; // Accepted {time}
        };
        actions: {
          message: string;
          acceptInvitation: string;
        };
        pending: string;
      };
    };
    timeline?: {
      breadcrumb: string;
      pageTitle: string;
      pageDescription: string;
      dateRange?: {
        all: string;
        last3m: string;
        last6m: string;
        last1y: string;
      };
      dateAgo?: {
        today: string;
        daysAgoTemplate: string; // "{count} days ago"
      };
      moreEventsTemplate?: string; // "+{count} more events"
      filters: {
        label: string;
        placeholder: string;
        allEvents: string;
      };
      eventTypes?: {
        milestone: string;
        document: string;
        biomarker: string;
        appointment: string;
        treatment: string;
        alert: string;
        medication: string;
        diagnosis: string;
        test: string;
        scan: string;
        consultation: string;
        surgery: string;
      };
      status?: {
        completed: string;
        pending: string;
        cancelled: string;
        upcoming: string;
      };
      severity?: {
        low: string;
        medium: string;
        high: string;
      };
      views: {
        enhanced: string;
        classic: string;
      };
      showingCount: string; // Showing {filtered} of {total} events.
      actions: {
        print: string;
        exportCsv: string;
      };
      empty: string;
      group: {
        unscheduled: string;
      };
      event: {
        sourceLinked: string;
      };
      csv: {
        headers: {
          date: string;
          type: string;
          title: string;
          description: string;
          documentId: string;
          status?: string;
        };
      };
    };
    selfReports?: {
      breadcrumb: string;
      pageTitle: string;
      pageDescription: string;
      filter: {
        label: string;
        placeholder: string;
        all: string;
      };
      empty: string;
      list: {
        symptom: string; // e.g., "Symptom: {value}"
        severity: string; // e.g., "Severity: {value}"
      };
      dialog: {
        trigger: string;
        title: string;
        description: string;
        form: {
          categoryLabel: string;
          categoryPlaceholder: string;
          categorySuggestionsLabel: string;
          categorySuggestions: Record<string, string>;
          recordedLabel: string;
          symptomLabel: string;
          symptomPlaceholder: string;
          severityLabel: string;
          severityPlaceholder: string;
          notesLabel: string;
          notesPlaceholder: string;
          saveButton: string;
          saving: string;
          cancel: string;
        };
      };
      toasts: {
        saved: string;
        saveError: string;
        invalid: string;
      };
    };
    trials?: {
      breadcrumb: string;
      pageTitle: string;
      pageDescriptionTemplate: string; // {name}
      empty: {
        title: string;
        description: string;
        ctaLabel: string;
      };
      wizard: {
        eligibility: { title: string; description: string };
        filters: { title: string; description: string };
        share: { title: string; description: string };
      };
      hero: {
        title: string;
        descriptionTemplate: string; // {name}
      };
      eligibility: {
        headerTitle: string;
        headerDescriptionTemplate: string; // {total}
        continueToFilters: string;
        labels: {
          location: string;
          score: string;
          matchedCriteria: string;
          noCriteria: string;
          nextSteps: string;
          nothingOutstanding: string;
          matchedOn: string; // Matched {time}
        };
        infoTitle: string;
        infoDescription: string;
        badge: {
          recommendation: string;
          research: string;
        };
        statusUnknown: string;
      };
      filters: {
        headerTitle: string;
        subtextTemplate: string; // Showing {shown} of {total} matches...
        actions: {
          selectAllFiltered: string;
          clearSelection: string;
          continueToShare: string;
        };
        groups: {
          location: string;
          decision: string;
          status: string;
          all: string;
        };
        card: {
          sourceRecommendation: string;
          sourceResearch: string;
          statusUnknown: string;
          phasePrefix: string; // Phase {phase}
          remote: string;
          scoreLabel: string; // Score {score}
          includeInSummary: string;
          selected: string;
          addToSummary: string;
        };
        empty: string;
      };
      share: {
        headerTitle: string;
        headerDescription: string;
        actions: {
          back: string;
          preparing: string;
          copySummary: string; // Copy summary ({count})
        };
        info: {
          title: string;
          description: string;
          openAssistant: string;
        };
        selectedTrials: string;
        adjustFilters: string;
        summaryPreview: string;
        readyBadge: string;
        placeholder: string;
        toasts: {
          copied: string;
          readyTitle: string;
          readyDescription: string;
          selectAtLeastOne: string;
        };
      };
      detailModal: {
        title: string;
        viewOnCtGov: string;
        close: string;
        sections: {
          overview: string;
          eligibility: string;
          criteria: string;
          missingInfo: string;
        };
        labels: {
          nctId: string;
          title: string;
          status: string;
          phase: string;
          location: string;
          sponsor: string;
          decision: string;
          rationale: string;
          matchLevel: string;
          score: string;
          matchedOn: string;
          source: string;
          none: string;
          notSpecified: string;
        };
      };
    };
    biomarkers?: {
      breadcrumb: string;
      pageTitle: string;
      pageDescription: string;
      header: {
        showingTemplate: string; // Showing {biomarkers} biomarker(s) · {readings} total readings · {flagged} outside range
        toggleAll: string;
        toggleFlaggedOnly: string;
      };
      empty: string;
      table: {
        biomarker: string;
        trend: string;
        latestValue: string;
        referenceRange: string;
        date: string;
        status: string;
      };
      card: {
        readingsCount: string; // "{count} reading(s)"
        trendAria: string; // "Biomarker trend for {biomarker}"
        latestValue: string;
        referenceRange: string;
        date: string;
        status: string;
      };
      status: {
        noRange: string;
        noRangeHelper: string;
        above: string;
        aboveHelper: string; // Target ≤ {max}
        below: string;
        belowHelper: string; // Target ≥ {min}
        within: string;
        withinHelper: string;
      };
      dialog: {
        trigger: string;
        title: string;
        description: string;
        form: {
          biomarkerLabel: string;
          biomarkerPlaceholder: string;
          valueLabel: string;
          unitLabel: string;
          unitPlaceholder: string;
          refMinLabel: string;
          refMaxLabel: string;
          optionalPlaceholder: string;
          observedLabel: string;
          saveButton: string;
          saving: string;
          cancel: string;
        };
      };
      toasts: {
        saved: string; // "Biomarker reading saved." or "{biomarker} reading saved."
        saveError: string;
        invalid: string;
      };
    };
    // NOTE: guidelines definitions are declared below (after deepSearch) to avoid duplication
    settings?: {
      menu: {
        account: string;
        appearance: string;
        connections: string;
        notifications: string;
        sessions: string;
        password: string;
      };
      pages: {
        account: {
          title: string;
          avatar: string;
          clickToChange: string;
          nameEmail: string;
          currentSignIn: string;
          signedInAs: string;
          deleteAccount: string;
          deleteDescription: string;
        };
        appearance: { title: string; description: string };
        connections: { title: string; description: string };
        notifications: {
          title: string;
          description: string;
          form: {
            cardTitle: string;
            cardDescription: string;
            enableLabel: string;
            enableDescription: string;
            cadenceLabel: string;
            sendTimeLabel: string;
            timezoneLabel: string;
            timezoneFootnote: string;
            channelsLabel: string;
            cadenceOptions: { daily: string; weekly: string; monthly: string };
            channelNames: { email: string; sms: string; push: string };
            save: string;
            saving: string;
          };
          upcoming: {
            title: string;
            description: string;
            nextReminder: string;
            disabled: string;
            recentTitle: string;
            recentEmpty: string;
          };
          components?: {
            stats?: {
              errorTitle?: string;
              errorDescription?: string;
              cards: {
                totalTitle: string;
                totalSubtitle: string;
                deliveredTitle: string;
                deliveredSubtitle: string; // "{rate}% success rate"
                failedTitle: string;
                failedSubtitle: string; // "{rate}% failure rate"
                pendingTitle: string;
                pendingSubtitle: string;
              };
              activity: {
                title: string;
                description: string;
                legendDaily: string;
                legendSent: string;
                legendFailed: string;
                emptyTitle: string;
                emptySubtitle: string;
              };
              quick: {
                title: string;
                description: string;
                successRate: string;
                avgDaily: string;
                perDaySuffix: string; // "/day"
                systemHealth: string;
                healthGood: string;
                healthNeedsAttention: string;
              };
            };
            history?: {
              errorTitle?: string;
              errorDescription?: string;
              headerTitle: string;
              headerDescription: string;
              totalTemplate: string; // "{count} total notifications"
              searchPlaceholder: string;
              statusPlaceholder: string;
              filterAll: string;
              filterSent: string;
              filterFailed: string;
              filterPending: string;
              filterCancelled: string;
              emptyTitle: string;
              emptyAdjustFilters: string;
              emptyWillAppear: string;
              loadMore: string;
              item: {
                toPrefix: string; // "To: "
                sentTemplate: string; // "Sent {date}"
                createdTemplate: string; // "Created {date}"
                showMore: string;
                showLess: string;
                idLabel: string;
                errorLabel: string;
                templateLabel: string;
              };
            };
          };
        };
        email: {
          title: string;
          description: string;
          cardTitle: string;
          cardDescription: string;
          save: string;
          saving: string;
          enableLabel: string;
          enableDescription: string;
          frequencyLabel: string;
          frequencyHelp: string;
          digestTimeLabel: string;
          digestTimeHelp: string;
          categoriesLabel: string;
          categoriesDescription: string;
          frequencyOptions: {
            instant: string;
            daily: string;
            weekly: string;
            never: string;
          };
          categories: {
            appointments: { name: string; description: string };
            documents: { name: string; description: string };
            messages: { name: string; description: string };
            biomarkers: { name: string; description: string };
            tasks: { name: string; description: string };
            system: { name: string; description: string };
            marketing: { name: string; description: string };
          };
        };
        password: {
          title: string;
          changeTitle: string;
          changeDescription: string;
          resetTitle: string;
          resetDescription: string;
          resetCta: string;
        };
        sessions: { title: string; description: string };
      };
    };
    marketplace?: {
      breadcrumb: string;
      pageTitle: string;
      pageDescriptionTemplate: string; // {name}
      summaryCards?: {
        earnings: { title: string; helper: string };
        consents: {
          title: string;
          valueTemplate: string; // {active}, {total}
          helper: string;
          activeLabel: string;
        };
        privacy: {
          title: string;
          helper: string;
          bullets: { encrypt: string; audit: string; revoke: string };
        };
      };
      empty: {
        title: string;
        description: string;
        cta: string;
      };
      header: {
        matches: string; // {count} active matches
      };
      safety: {
        title: string;
        bullets: {
          consent: string;
          payout: string;
          exports: string;
        };
      };
      protection: {
        title: string;
        description: string;
        badges: {
          consentLogged: string;
          payoutTracked: string;
          exportAudited: string;
        };
        assistant: {
          button: string;
          toastTitle: string;
          toastDescription: string;
        };
      };
      cohortMatches: {
        title: string;
        description: string;
        empty: string;
        table: {
          campaign: string;
          reason: string;
          matchedAt: string;
        };
        unknownCampaign: string;
        reasonFallback: string;
      };
      campaigns: {
        title: string;
        description: string;
        organizationFallback: string;
        badge: {
          consented: string;
          review: string;
        };
        rewardLabel: string; // Reward {amount}
      };
      consent: {
        title: string;
        description: string;
        toggleLabel?: string;
        toggleHelper?: string;
        emptyState?: string;
        status: {
          pending: string;
          active: string;
          revoked: string;
        };
        revocationDialog?: {
          title: string;
          description: string;
          reasonLabel: string;
          reasonPlaceholder: string;
          recentReferences: string;
          noReferences: string;
          cancel: string;
          submit: string;
          submitting: string;
        };
        rewardLedger: {
          title: string;
          empty: string;
          table: {
            amount: string;
            type: string;
            status: string;
            notes: string;
          };
        };
        exports: {
          title: string;
          empty: string;
          caption?: string;
          table: {
            exported: string;
            dataTypes: string;
            records: string;
            paymentStatus: string;
            reference?: string;
            download?: string;
          };
          actions?: {
            generate: string;
            generating: string;
            download: string;
            downloadAria: string;
            expired: string;
            unavailable: string;
            expiresLabel: string;
          };
        };
        batches: {
          title: string;
          description?: string;
          caption: string;
          table: {
            batch: string;
            processor: string;
            items: string;
            submitted: string;
            status: string;
          };
        };
        payoutReferences?: {
          title: string;
          description: string;
          copied: string;
          copiedBadge: string;
          copyLabel: string;
          copyError: string;
        };
      };
      tips: {
        title: string;
        description: string;
        entries: {
          reviewConsent: { title: string; description: string };
          trackPayouts: { title: string; description: string };
          controlExports: { title: string; description: string };
        };
      };
    };
    deepSearch?: {
      breadcrumb: string;
      pageTitle: string;
      pageDescription: string;
      newSearch: {
        label: string;
        title: string;
        description: string;
        placeholder: string;
        button: string;
        buttonLoading: string;
        helper: string;
        suggestionsLabel?: string;
        placeholderTitle?: string;
        placeholderDescription?: string;
        badges: {
          geminiWithSearch: string;
          rounds: string;
          references: string;
        };
        toastSuccess: string;
        toastError: string;
      };
      previousSearches: {
        title: string;
        description: string;
        empty: string;
        filterPlaceholder?: string;
        clearFilter?: string;
        noMatches?: string;
        placeholderTitle?: string;
        placeholderDescription?: string;
        viewLatest?: string;
      };
      reportViewer: {
        disclaimer: string;
        emptyTitle?: string;
        emptyDescription?: string;
        emptyHelper?: string;
        headerTitle?: string;
        status?: {
          completed: string;
          failed: string;
          researching: string;
          queued: string;
          round1: string;
          round2: string;
          round3: string;
          generating: string;
        };
        progressLabel?: string;
        patientContext?: {
          title: string;
          description: string;
          contextTitle: string;
          contextEmpty: string;
          biomarkerTitle: string;
          biomarkerEmpty: string;
        };
        rounds?: {
          title: string;
          description: string;
          awaitingFirst: string;
          queuedTemplate: string; // "{count} round(s) still queued."
          badgeTemplate: string; // "Round {n}"
          inProgress: string;
          toggleDetails: string;
          queryPrefix: string; // "Query: "
          keyFindings: string;
          recommendationsTitle: string;
        };
        mainReport?: {
          title: string;
          description: string;
          pending: string;
        };
        references?: { title: string; description: string };
      };
      reportCard?: {
        status: {
          queued: string;
          processing: string;
          completed: string;
          failed: string;
        };
        inProgress: string;
        citationsLabel: string;
        readyLabel: string;
        roundProgressTemplate: string; // "Round progress {done} / {total}"
      };
      citations?: {
        empty: string;
        viewSource: string;
        publishedPrefix: string; // "Published "
        accessedPrefix: string; // "Accessed "
      };
    };
    guidelines?: {
      breadcrumb: string;
      pageTitle: string;
      pageDescription: string;
      empty: { title: string; description: string; cta: string };
      secondOpinion?: {
        title: string;
        form: {
          placeholder: string;
          generate: string;
          generating: string;
        };
        toasts: {
          draftedTitle: string;
          draftedDescription: string;
          errorTitle: string;
          errorDescription: string;
        };
        display: {
          draftedAtTemplate: string; // Drafted {time}
          recently: string;
          clinicianOverview: string;
          keyFindings: string;
          concerns: string;
          recommendedActions: string;
          questionsForOncologist: string;
          promptedWithPrefix: string; // Prompted with:
        };
      };
      header: {
        badgePending: string;
        updated: string;
        ringAverageLabel: string;
        ringAverageCaption: string;
        aligned: string;
        partial: string;
        needsAttention: string;
      };
      howItWorks: {
        title: string;
        description: string;
        badges: { nccn: string; sourced: string; readyToShare: string };
        actions: {
          askAssistant: string;
          askAssistantToastTitle: string;
          askAssistantToastDesc: string;
          reviewDocuments: string;
          restart: string;
          restartPending: string;
          restartToastTitle: string;
          restartToastDescription: string;
          restartToastErrorTitle: string;
          restartToastErrorDescription: string;
          analyzeToastTitle?: string;
          analyzeToastDescription?: string;
          analyzeToastErrorTitle?: string;
          analyzeToastErrorDescription?: string;
        };
      };
      card: {
        alignmentLabel: string;
        updated: string;
        noSummary?: string;
        sections: {
          summary: string;
          recommendations: string;
          gaps: string;
          education: string;
        };
        statusPending: string;
        status?: {
          analysisFailed: string;
          initializing: string;
          loadingContext: string;
          analyzingCompliance: string;
          pending: string;
        };
        alignmentScore: string;
      };
    };
  };
};

// Deep Search localized sections (reused inside vi/ar dashboard to keep file maintainable)
const deepSearchVi = {
  breadcrumb: "Tìm kiếm chuyên sâu",
  pageTitle: "Nghiên cứu chuyên sâu",
  pageDescription:
    "Sử dụng quy trình lặp giữa Gemini và Google Search để khám phá các lựa chọn điều trị mới, bằng chứng lâm sàng và tài liệu tham khảo được cá nhân hóa theo hồ sơ y tế của bạn.",
  newSearch: {
    label: "Bạn muốn nghiên cứu về vấn đề gì?",
    title: "Bắt đầu tìm kiếm mới",
    description:
      "Mô tả câu hỏi lâm sàng hoặc quyết định điều trị mà bạn đang cân nhắc.",
    placeholder:
      "Ví dụ: Tìm hiểu về liệu pháp nhắm trúng đích và chiến lược phối hợp điều trị ung thư vú di căn ER+/HER2- sau khi bệnh tiến triển với thuốc ức chế CDK4/6.",
    button: "Bắt đầu tìm kiếm chuyên sâu",
    buttonLoading: "Đang khởi tạo...",
    helper:
      "Hệ thống sẽ thực hiện 3 vòng tìm kiếm chuyên sâu với Gemini và Google Search: bắt đầu từ phạm vi rộng, đi sâu vào các hướng tiềm năng, sau đó kiểm chứng bằng các báo cáo ca lâm sàng và thử nghiệm lâm sàng.",
    badges: {
      geminiWithSearch: "Gemini 3.0 + Google Search",
      rounds: "Số vòng: 3",
      references: "Tài liệu tham khảo: trích dẫn trong bài + nguồn tin cậy",
    },
    toastSuccess: "Đã thêm vào hàng đợi. Chúng tôi sẽ thông báo khi hoàn tất.",
    toastError: "Không thể bắt đầu tìm kiếm. Vui lòng thử lại.",
  },
  previousSearches: {
    title: "Lịch sử tìm kiếm",
    description:
      "Chọn một báo cáo để xem kết quả đầy đủ, chi tiết từng vòng và tài liệu tham khảo.",
    empty: "Chưa có lịch sử tìm kiếm. Hãy bắt đầu ở trên.",
  },
  reportViewer: {
    disclaimer:
      "Deep Search thực hiện ba vòng nghiên cứu tự động. Kết quả chỉ mang tính tham khảo, không thay thế lời khuyên y tế chuyên nghiệp.",
    emptyTitle: "Báo cáo tìm kiếm chuyên sâu",
    emptyDescription: "Chọn một mục từ lịch sử tìm kiếm để xem kết quả.",
    emptyHelper:
      "Bắt đầu tìm kiếm mới để tạo báo cáo nghiên cứu phù hợp, kèm theo trích dẫn tài liệu.",
    headerTitle: "Gemini Deep Search",
    status: {
      completed: "Hoàn tất",
      failed: "Thất bại",
      researching: "Đang nghiên cứu",
      queued: "Đang chờ xử lý",
      round1: "Vòng 1: Rà soát tổng quan (Phạm vi rộng)",
      round2: "Vòng 2: Phân tích chuyên sâu",
      round3: "Vòng 3: Kiểm chứng & Xác thực",
      generating: "Đang tạo báo cáo tổng hợp...",
    },
    progressLabel: "Tiến độ",
    patientContext: {
      title: "Ngữ cảnh bệnh nhân",
      description:
        "Thông tin tóm tắt & chỉ số sức khỏe được sử dụng cho quá trình nghiên cứu.",
      contextTitle: "Thông tin ngữ cảnh",
      contextEmpty: "Chưa có thông tin ngữ cảnh.",
      biomarkerTitle: "Tóm tắt chỉ số sức khỏe",
      biomarkerEmpty: "Chưa có dữ liệu chỉ số sức khỏe.",
    },
    rounds: {
      title: "Các vòng nghiên cứu",
      description:
        "Mỗi vòng nghiên cứu sẽ phát triển dựa trên kết quả của vòng trước để tìm kiếm bằng chứng có độ tin cậy cao hơn.",
      awaitingFirst: "Đang chờ kết quả vòng đầu tiên...",
      queuedTemplate: "Còn {count} vòng đang chờ xử lý.",
      badgeTemplate: "Vòng {n}",
      inProgress: "Đang thực hiện",
      toggleDetails: "Hiện/ẩn chi tiết",
      queryPrefix: "Truy vấn:",
      keyFindings: "Phát hiện chính",
      recommendationsTitle: "Đề xuất bước tiếp theo",
    },
    mainReport: {
      title: "Báo cáo tổng hợp",
      description:
        "Báo cáo chi tiết được tạo sau khi hoàn tất tất cả các vòng, bao gồm trích dẫn tài liệu.",
      pending:
        "Báo cáo cuối cùng sẽ hiển thị sau khi tất cả các vòng hoàn tất.",
    },
    references: {
      title: "Tài liệu tham khảo",
      description:
        "Các trích dẫn trong bài tương ứng với danh sách nguồn bên dưới.",
    },
  },
  reportCard: {
    status: {
      queued: "Đang chờ",
      processing: "Đang xử lý",
      completed: "Hoàn tất",
      failed: "Thất bại",
    },
    inProgress: "Đang thực hiện",
    citationsLabel: "trích dẫn",
    readyLabel: "Báo cáo sẵn sàng",
    roundProgressTemplate: "Tiến độ: {done} / {total} vòng",
  },
  citations: {
    empty: "Trích dẫn sẽ xuất hiện tại đây khi có ít nhất một vòng hoàn tất.",
    viewSource: "Xem nguồn",
    publishedPrefix: "Xuất bản: ",
    accessedPrefix: "Truy cập: ",
  },
} as const;

const deepSearchAr = {
  breadcrumb: "البحث المتعمّق",
  pageTitle: "بحوث متعمّقة",
  pageDescription:
    "تشغيل سير عمل تكراري عبر Gemini وإسناده إلى بحث Google لاستخلاص خيارات علاج حديثة وأدلة سريرية واستشهادات متوافقة مع ملفك.",
  newSearch: {
    label: "ما الذي تريد منا البحث عنه؟",
    title: "ابدأ بحثًا جديدًا",
    description: "صِف السؤال السريري أو قرار العلاج الذي تستكشفه.",
    placeholder:
      "مثال: استكشاف العلاجات الموجّهة واستراتيجيات المزج لسرطان الثدي النقيلي ER+/HER2- بعد التقدّم على مثبّطات CDK4/6.",
    button: "ابدأ البحث المتعمّق",
    buttonLoading: "جارٍ بدء البحث…",
    helper:
      "سنُشغّل 3 جولات بحث متعمّق باستخدام Gemini مع إسناد إلى بحث Google: نبدأ على نطاق واسع، ثم نتعمّق في المسارات الواعدة، ثم نتحقق بدراسات حالات وتجارب سريرية.",
    badges: {
      geminiWithSearch: "Gemini 3.0 + بحث Google",
      rounds: "الجولات: 3",
      references: "المراجع: استشهادات داخل النص + مصادر مُنتقاة",
    },
    toastSuccess: "تم وضع البحث المتعمّق في قائمة الانتظار. سنبلغك عند اكتماله.",
    toastError: "تعذّر بدء البحث المتعمّق. حاول مرة أخرى.",
  },
  previousSearches: {
    title: "عمليات البحث السابقة",
    description: "اختر تقريرًا لعرض النتائج الكاملة وتفصيل الجولات والمراجع.",
    empty: "لا توجد عمليات بحث بعد. ابدأ أول بحث متعمّق أعلاه.",
  },
  reportViewer: {
    disclaimer:
      "يعمل البحث المتعمّق حاليًا عبر ثلاث جولات آلية. النتائج ليست بديلًا عن المشورة الطبية.",
    emptyTitle: "تقرير البحث المتعمّق",
    emptyDescription: "اختر عملية بحث سابقة لمراجعة النتائج.",
    emptyHelper: "ابدأ بحثًا جديدًا لإنتاج تقرير مُخصص يتضمن استشهادات داخل النص.",
    headerTitle: "Gemini البحث المتعمّق",
    status: {
      completed: "مكتمل",
      failed: "فشل",
      researching: "جارٍ البحث",
      queued: "قيد الانتظار",
      round1: "الجولة 1: مسح المشهد (واسع)",
      round2: "الجولة 2: تعمّق",
      round3: "الجولة 3: تحقّق",
      generating: "جارٍ إنشاء التقرير النهائي…",
    },
    progressLabel: "تقدّم الجولات",
    patientContext: {
      title: "سياق المريض",
      description: "لقطة + مؤشرات حيوية تمت مشاركتها مع خدمة البحث.",
      contextTitle: "لقطة السياق",
      contextEmpty: "لا تتوفر لقطة سياق.",
      biomarkerTitle: "ملخّص المؤشرات الحيوية",
      biomarkerEmpty: "لا توجد بيانات مؤشرات حيوية.",
    },
    rounds: {
      title: "جولات البحث",
      description: "كل جولة تبني على سابقتها لإبراز أدلة أعلى جودة.",
      awaitingFirst: "بانتظار نتائج الجولة الأولى…",
      queuedTemplate: "لا تزال {count} جولة في قائمة الانتظار.",
      badgeTemplate: "الجولة {n}",
      inProgress: "قيد التنفيذ",
      toggleDetails: "إظهار/إخفاء تفاصيل الجولة",
      queryPrefix: "الاستعلام:",
      keyFindings: "أهم النتائج",
      recommendationsTitle: "الخطوات التالية المقترحة",
    },
    mainReport: {
      title: "التقرير الرئيسي",
      description:
        "تصدير بصيغة Markdown يُنشأ بعد اكتمال جميع الجولات، مع استشهادات داخل النص.",
      pending: "سيظهر التقرير النهائي عند اكتمال جميع الجولات.",
    },
    references: {
      title: "المراجع",
      description: "تتطابق الاستشهادات داخل النص مع قائمة المصادر أدناه.",
    },
  },
  reportCard: {
    status: {
      queued: "قيد الانتظار",
      processing: "جارٍ المعالجة",
      completed: "مكتمل",
      failed: "فشل",
    },
    inProgress: "قيد التنفيذ",
    citationsLabel: "استشهادات",
    readyLabel: "التقرير جاهز",
    roundProgressTemplate: "تقدّم الجولات {done} / {total}",
  },
  citations: {
    empty: "ستظهر الاستشهادات هنا عند اكتمال جولة واحدة على الأقل.",
    viewSource: "عرض المصدر",
    publishedPrefix: "نُشر: ",
    accessedPrefix: "تم الاطلاع: ",
  },
} as const;

export const dictionaries: Record<LanguageCode, TranslationDictionary> = {
  en: {
    languageName: "English",
    common: {
      home: "Home",
      actions: {
        signIn: "Sign In",
        signUp: "Sign Up",
        getStarted: "Get Started Free",
        startFreeToday: "Start Free Today",
        seeHowItWorks: "See How It Works",
      },
      languageSwitcher: {
        label: "Language",
        placeholder: "Select language",
      },
      passwordField: {
        show: "Show password",
        hide: "Hide password",
      },
    },
    landing: {
      hero: {
        badge: "Guidance Through Research & Clinical Trials",
        title: "Navigate Your Health Journey with Confidence",
        highlight: "Your Journey, Your Decisions, Our Support",
        description:
          "Polaris is here to support you and your loved ones. Our compassionate AI offers clear, personalized insights, empowering you to make informed and confident decisions about your health, every step of the way.",
        primaryCta: "Begin Your Journey",
        secondaryCta: "Learn How We Help",
        trustBadges: [
          "Always free to start",
          "No credit card required",
          "Your privacy is our priority",
        ],
      },
      patients: {
        badge: "For Patients & Families",
        heading: "Discovering better treatment options, together.",
        description:
          "By combining advanced AI analysis with the warmth of your support network, Polaris is your partner from understanding a diagnosis to exploring clinical trials that bring new hope.",
        cta: "Start Your Patient Journey",
        features: {
          aiCompanion: {
            title: "Your Personal AI Health Companion",
            description:
              "Your AI companion is here to listen and understand your complete health story. It helps clarify research, explain test results, prepare you for appointments, and gently guide you toward personalized treatment options and clinical trials.",
          },
          supportTeam: {
            title: "Your Circle of Support, Always Close",
            description:
              "You're never alone on this journey. Easily invite family and friends to help you manage appointments, track your progress, and make important decisions with you, together.",
          },
          documentHub: {
            title: "Your Secure Document Hub",
            description:
              "A safe and simple place to upload, organize, and share your medical documents. From lab results to imaging reports, everything is organized and accessible whenever you need it.",
          },
        },
      },
      caregivers: {
        badge: "For Your Support Team",
        heading: "Support the ones you love with clarity and confidence.",
        description:
          "Whether you're a family member, friend, or professional caregiver, Polaris provides the tools and insights you need to offer the best possible support.",
        cta: "Join a Support Team",
        features: {
          monitor: {
            title: "A Clear View of Their Journey",
            description:
              "A single, shared dashboard shows you the status of every patient who has invited you, so you can stay informed at a glance without needing to call or text.",
          },
          coordinate: {
            title: "Seamless Care Coordination",
            description:
              "Communicate directly and securely with patients. Receive real-time updates on symptoms, medications, and appointments, all in one place.",
          },
          assistant: {
            title: "An AI Assistant for Your Team",
            description:
              "Receive data-driven insights and trend analysis to prepare for doctor visits. Feel confident knowing what questions to ask and how to best support them.",
          },
        },
      },
      howItWorks: {
        heading: "Getting started is simple",
        description:
          "No complicated setup or training needed. Just a few easy steps to begin coordinating care.",
        steps: {
          create: {
            step: "1",
            title: "Create Your Account",
            description:
              "Signing up as a patient or a support team member is quick and easy—it takes less than two minutes.",
          },
          connect: {
            step: "2",
            title: "Connect Your Care Circle",
            description:
              "Patients can invite family, friends, or caregivers to join their circle. Support team members simply accept the invitation to connect.",
          },
          manage: {
            step: "3",
            title: "Manage Your Health Journey, Together",
            description:
              "Begin uploading documents, tracking symptoms, messaging securely, and receiving helpful, AI-powered insights.",
          },
        },
      },
      testimonials: {
        heading: "Real stories of hope and empowerment",
        description:
          "Hear from patients and families who have found new paths forward with Polaris.",
        list: {
          sarah: {
            quote:
              "Polaris found a clinical trial I never would have discovered on my own. The AI helped me understand how it could help my specific situation, and my family was right there to support my decision. It brought us so much hope.",
            author: "Sarah M.",
            role: "Patient",
          },
          david: {
            quote:
              "The AI analysis uncovered a new treatment approach that my mom's doctor hadn't considered. We brought the information to her next appointment, and it led to a positive change in her treatment plan.",
            author: "David L.",
            role: "Son & Supporter",
          },
          jennifer: {
            quote:
              "Every week, Polaris provides the latest research relevant to my dad's condition. We feel so much more empowered knowing we're not missing out on potentially life-changing options. The dashboard keeps our whole family on the same page.",
            author: "Jennifer K.",
            role: "Daughter & Care Coordinator",
          },
        },
      },
      cta: {
        heading: "Begin your journey toward better treatment options today.",
        description:
          "Join a community of patients finding new hope through AI-powered research and clinical trial matching, all while surrounded by the love and support of family and friends.",
        primaryCta: "Start Your Journey Free",
        secondaryCta: "Sign In to Your Account",
        footnote: "Free to start • No credit card needed • You're in control",
      },
      footer: {
        description:
          "Helping you and your loved ones navigate the path to better health with compassionate AI and community support.",
        product: {
          title: "Product",
          links: {
            patients: "For Patients & Families",
            support: "For Support Teams",
            features: "Features",
            pricing: "Pricing",
          },
        },
        company: {
          title: "Company",
          links: {
            about: "About Us",
            privacy: "Privacy Policy",
            terms: "Terms of Service",
            security: "Security",
          },
        },
        support: {
          title: "Support",
          links: {
            docs: "Documentation",
            help: "Help Center",
            contact: "Contact Us",
          },
        },
        legal:
          "© {year} {app}. All Rights Reserved. This service is for informational purposes only and is not a substitute for professional medical advice, diagnosis, or treatment. Always seek the advice of your physician or other qualified health provider with any questions you may have regarding a medical condition.",
      },
    },
    auth: {
      common: {
        emailLabel: "Email",
        passwordLabel: "Password",
        nameLabel: "Full Name",
        newPasswordLabel: "New Password",
        confirmPasswordLabel: "Confirm New Password",
        emailPlaceholder: "your.email@example.com",
        passwordPlaceholder: "Enter your password",
        namePlaceholder: "Enter your full name",
        forgotPasswordLink: "Forgot your password?",
        backToSignIn: "Back to Sign In",
        orContinue: "Or continue with",
        socialLoginWith: "Continue with {provider}",
        sessionExpired:
          "For your security, your session has expired. Please sign in again to continue.",
      },
      signIn: {
        title: "Welcome Back",
        description: "Sign in to your account to continue your journey.",
        button: "Sign In",
        buttonLoading: "Signing In...",
        noAccount: "Don't have an account?",
        noAccountCta: "Create one now",
      },
      signUp: {
        title: "Create Your Account",
        description:
          "Join our community to get personalized health insights and support. It’s free to start.",
        roleLegend: "How are you joining us today?",
        roleHelper:
          "This helps us personalize your experience. 'Support Team' includes family, friends, and anyone helping with care.",
        roles: {
          patient: {
            label: "I'm a Patient or Family Member",
            description:
              "I'm navigating a health journey for myself or a loved one.",
          },
          caregiver_support: {
            label: "I'm a Member of a Support Team",
            description: "I'm helping someone by providing care and support.",
          },
        },
        button: "Create Account",
        buttonLoading: "Creating Account...",
        terms: {
          template: "By continuing, you agree to our {terms} and {privacy}.",
          agreement:
            "I have read and agree to the {terms} and {privacy}, and acknowledge the {medicalDisclaimer}.",
          termsLabel: "Terms of Service",
          privacyLabel: "Privacy Policy",
          medicalDisclaimerLabel: "Medical Disclaimer",
        },
        hasAccount: "Already have an account?",
        hasAccountCta: "Sign in here",
      },
      forgotPassword: {
        title: "Forgot Your Password?",
        description:
          "No problem. Enter your email address below and we'll send you a link to reset it.",
        placeholder: "Enter your email address",
        button: "Send Reset Link",
        buttonLoading: "Sending...",
      },
      resetPassword: {
        title: "Set a New Password",
        description:
          "Create a new, strong password for your account. It must be at least 8 characters long.",
        button: "Reset Password",
        buttonLoading: "Resetting...",
      },
      completeProfile: {
        titleTemplate: "Welcome, {name}! Let's set up your profile.",
        description:
          "A few more details will help us tailor your experience and connect you with the right resources.",
        roleLegend: "What is your primary role?",
        roleHelper:
          "This helps us understand how you'll be using Polaris. You can always change this later.",
        button: "Complete Profile",
        buttonLoading: "Saving...",
      },
    },
    notFound: {
      message: "Oops! We can't find that page.",
      detail:
        "It looks like the page you're looking for doesn't exist or may have been moved. Let's get you back on track.",
    },
    todos: {
      title: "Tasks",
      addTask: "Add Task",
      createTaskTitle: "Create New Task",
      createTaskDescription:
        "Add a new task with details, priority, and due date.",
      noTasksFound: "No tasks found",
      noTasksFoundDetail: "Try adjusting your filters or create a new task.",
      filters: {
        allTasks: "All Tasks",
        overdue: "Overdue",
        dueToday: "Due Today",
        thisWeek: "This Week",
        completed: "Completed",
        allPriorities: "All Priorities",
        urgent: "Urgent",
        high: "High",
        normal: "Normal",
        low: "Low",
        allCategories: "All Categories",
        medication: "Medication",
        appointment: "Appointment",
        exercise: "Exercise",
        diet: "Diet",
        labWork: "Lab Work",
        other: "Other",
      },
      form: {
        taskTitle: "Task Title",
        taskTitlePlaceholder: "Enter task description",
        priority: "Priority",
        selectPriority: "Select priority",
        category: "Category",
        selectCategory: "Select category",
        dueDate: "Due Date (Optional)",
        notes: "Notes (Optional)",
        notesPlaceholder: "Add additional details or instructions",
        addTask: "Add Task",
        addingTask: "Adding...",
      },
      item: {
        overdueBy: "Overdue by",
        due: "Due",
      },
    },
    userNav: {
      homePage: "Home Page",
      accountSettings: "Account Settings",
      adminPanel: "Admin Panel",
      logout: "Log out",
    },
    dashboard: {
      title: "Dashboard",
      uploadDocument: "Upload document",
      reviewTimeline: "Review timeline",
      inviteSupportTeam: "Invite support team member",
      getSecondOpinion: "Get Second Opinion",
      greeting: "Hi, {preferredName}!",
      sidebar: {
        patientHub: "Patient Hub",
        carePlanVersionTemplate: "Care plan v{version}",
        items: {
          overview: "Overview",
          supportTeam: "Support Team",
          documents: "Document Hub",
          selfReports: "Self Reports",
          todos: "To Do List",
          timeline: "Timeline",
          biomarkers: "Biomarkers",
          guidelines: "Guidelines",
          deepSearch: "Deep Search",
          trials: "Trials",
          assistant: "Assistant",
          marketplace: "R&D Contribution",
        },
      },
      sidebarCaregiver: {
        supportHub: "Support Team Hub",
        patientsCountTemplate: "Patients ({count})",
        items: {
          overview: "Overview",
          myPatients: "My Patients",
          todos: "To Do List",
          messages: "Messages",
        },
        roleCard: {
          title: "Support Team Role",
          description:
            "You have access to patient health data and can communicate securely via messaging.",
        },
      },
      overview: {
        title: "Your Dashboard",
        breadcrumb: "Overview",
        welcomeBack: "Welcome back",
        healthSummary: "Here's your current health summary.",
        pendingReviews: "Pending reviews",
        document: "document",
        documents: "documents",
        upcomingEvents: "Upcoming events",
        none: "None",
        assistantStatus: "Assistant status",
        ready: "Ready",
        wakingUp: "Waking up",
        totalDocuments: "Total documents",
        timelineEventsTracked: "Timeline events tracked",
        biomarkersTracked: "Biomarkers tracked",
        selfReportsThisWeek: "Self Reports This Week",
        latestDocuments: "Latest documents",
        latestDocumentsDescription:
          "Your most recently added documents and their status.",
        buildYourHealthRecord: "Build Your Health Record",
        buildYourHealthRecordDescription:
          "Start by uploading your first medical record. Polaris will automatically organize it and generate summaries and timeline entries for you.",
        uploadDocumentAction: "Upload document",
        autoExtractTip:
          "Polaris auto-extracts diagnoses, medications, and biomarkers so they appear across the hub within seconds.",
        untitledDocument: "Untitled document",
        uploaded: "Uploaded",
        recentTimelineEvents: "Recent timeline events",
        recentTimelineEventsDescription:
          "Key milestones and activities from your health journey.",
        timelineStartsHere: "Your Health Timeline Starts Here",
        timelineStartsHereDescription:
          "As you add documents, key milestones will appear automatically. You can also add your own events, like appointments or treatments.",
        openTimeline: "Open timeline",
        visitBrief: "Need a visit brief?",
        visitBriefDescription:
          "Start a timeline entry to generate a printable summary for your next appointment.",
        createTimelineEntry: "Create timeline entry",
        biomarkerHighlights: "Biomarker highlights",
        biomarkerHighlightsDescription:
          "Your latest lab results and AI-powered insights.",
        trackedBiomarker: "tracked biomarker",
        trackedBiomarkers: "tracked biomarkers",
        flaggedValue: "flagged value",
        flaggedValues: "flagged values",
        trackFirstBiomarker: "Track your first biomarker",
        trackFirstBiomarkerDescription:
          "Documents you add now will auto-populate labs here. Log a reading manually if you want to capture something that isn’t in your chart yet.",
        logBiomarker: "Log biomarker",
        baselineLabsTip:
          "Bring baseline labs from the last 90 days—Polaris will highlight out-of-range values instantly.",
        observed: "Observed",
        range: "Range",
        selfReportedNotes: "Self-reported notes",
        selfReportedNotesDescription: "Your recent symptom entries and notes.",
        entryLogged: "entry logged",
        entriesLogged: "entries logged",
        categoryTracked: "category tracked",
        categoriesTracked: "categories tracked",
        highSeverityNote: "high severity note",
        highSeverityNotes: "high severity notes",
        captureHowYouFeel: "Capture how you’re feeling",
        captureHowYouFeelDescription:
          "Short daily notes help your care team see what’s working. Start with symptoms, mood, or medication effects.",
        addSelfReport: "Add self report",
        sharingPatternTip:
          "Sharing a pattern with your support team? Tag your note so they receive the update in their briefing.",
        symptom: "Symptom:",
        unableToLoadDashboard: "Unable to load dashboard",
        unableToLoadDashboardDescription:
          "Please refresh the page or try again in a few moments.",
      },
      caregiver: {
        title: "Support Team Dashboard",
        breadcrumb: "Overview",
        welcomeBack: "Welcome back, {name}!",
        supportingPatient: "You’re supporting {count} patient.",
        supportingPatients: "You’re supporting {count} patients.",
        description:
          "This is your space to manage invitations, review updates, and communicate securely.",
        activePatients: "Active patients",
        secureAccess: "You have secure access",
        pendingInvitations: "Pending invitations",
        waitingResponse: "Waiting for your response",
        unreadThreads: "Unread threads",
        newMessages: "New messages to review",
        activePatientsCount: "Active patients ({count})",
        secureAccessDescription:
          "You have secure access to the following patients.",
        readyToSupport: "Ready to Support",
        readyToSupportDescription:
          "Once a patient accepts your invitation to join their care team, they will appear here.",
        pendingInvitationsCount: "Pending invitations ({count})",
        acceptInvitations:
          "Accept these invitations to begin collaborating on their health journey.",
        allCaughtUp: "All caught up",
        noPendingInvitations: "You have no pending invitations right now.",
        relationship: "Relationship:",
        unreadMessages: "Unread messages",
        upToDate: "Up to date",
        joined: "Joined",
        invited: "Invited",
        viewMessages: "View messages",
        manageAccess: "Manage access",
        invitationPending: "Invitation pending",
        reviewInvitation: "Review invitation",
        justNow: "just now",
      },
      documents: {
        title: "Document Hub",
        breadcrumb: "Documents",
        pageTitle: "Your Document Hub",
        pageDescription:
          "This is your central space for all health records. Track their status and see AI-powered insights as they're generated.",
        upload: {
          dragDrop: "Drag and drop documents here, or ",
          browse: "browse files",
          acceptsTemplate: "Accepts PDF, JPEG, PNG · up to {size}MB each",
          features: {
            triage: {
              title: "Smart triage",
              description:
                "Documents are queued for AI extraction immediately after upload.",
            },
            storage: {
              title: "Secure storage",
              description:
                "Files are encrypted at rest and never leave your Cloudflare region.",
            },
          },
        },
        detail: {
          metaTitle: "Document",
          metaTitleDocument: "Documents",
          breadcrumb: "Documents",
          breadcrumbDocument: "Document detail",
          backToDocuments: "Back to documents",
          document: "Document",
          documentDetail: "Document detail",
          uploaded: "Uploaded",
          source: "Source",
          assistantQuickTake: "Assistant quick take",
          notSummarized:
            "This document has not been summarised yet. Retry ingestion to generate a narrative view.",
          tokensProcessed: "{count} tokens processed",
          highlightedFindings: "Highlighted findings",
          fullText: "Full text",
          clinicalNotes: "Clinical notes",
          original: "Original",
          inlineViewer: "Inline viewer",
          structuredTextNotAvailable:
            "Structured text is not yet available for this document. Retry ingestion once OCR has completed.",
          reviewTab: "Review",
          reviewInstructions:
            "Edit the markdown summary below. Changes will replace the Gemini output shown in the Full Text tab.",
          reviewPlaceholder:
            "Add the cleaned-up markdown you want patients and assistants to read.",
          markAsReviewed: "Mark as reviewed",
          reviewOptionalLabel: "Optional step",
          notReviewedYet: "Not reviewed yet.",
          reviewStatusNotReviewed: "Not reviewed",
          reviewedByCareTeam: "Reviewed by care team",
          reprocessWithGemini: "Reprocess with Gemini",
          reprocessing: "Reprocessing…",
          extractionDetails: "Extraction details",
          extractionModelLabel: "Model",
          extractionLatencyLabel: "Latency",
          extractionFileSizeLabel: "File size",
          extractionStrategyLabel: "Strategy",
          extractionReviewedLabel: "Reviewed",
          manualReviewLabel: "Manual review",
          geminiPdfLabel: "Gemini PDF",
          geminiImageLabel: "Gemini Image",
          downloadOriginal: "Download original",
          addNotePlaceholder: "Add a note or observation…",
          contextOptional: "Context (optional)",
          useSelectedText: "Use selected text",
          pasteExcerptPlaceholder:
            "Paste relevant excerpt or let Polaris capture a highlight.",
          maxCharacters:
            "Max 500 characters. Selection is saved with your note.",
          saving: "Saving…",
          saveNote: "Save note",
          notesAndHighlights: "Notes & highlights",
          noAnnotations:
            "No annotations yet. Capture takeaways or questions to discuss with your care team.",
          added: "Added",
          documentMetadata: "Document metadata",
          operationalDetails: "Operational details and tracking.",
          priority: "priority",
          version: "v{version}",
          uploadedLabel: "Uploaded",
          checksum: "Checksum",
          lastUpdate: "Last update",
          archived: "Archived",
          downloadOriginalButton: "Download original",
          openInNewTab: "Open in new tab",
          documentDetails: "Document details",
          titleLabel: "Title",
          titlePlaceholder: "e.g. MRI report",
          documentTypeLabel: "Document type",
          documentTypePlaceholder: "Lab result, imaging, referral…",
          saveChanges: "Save changes",
          retryIngestion: "Retry ingestion",
          jobStatus: {
            completed: "Completed",
            failed: "Failed",
            canceled: "Canceled",
            needsManualReview: "Manual Review",
            queued: "Queued",
            processing: "Processing...",
            contentIngestion: "Content Ingestion...",
            geminiExtraction: "Gemini Extraction...",
            structuredExtraction: "Structured Extraction...",
            entityPersistence: "Entity Persistence...",
          },
          requeuing: "Re-queuing…",
          retryIngestionDescription:
            "Re-sends this document to the ingestion queue. Use if it is stuck in processing or recently failed.",
          returnToStandardPriority: "Return to standard priority",
          escalateToHighPriority: "Escalate to high priority",
          standardPriorityDescription:
            "Standard priority routes the document through the usual batch queue.",
          highPriorityDescription:
            "High priority moves the document to the expedited queue.",
          updating: "Updating…",
          dangerZone: "Danger zone",
          dangerZoneDescription:
            "Deleting removes this document and associated insights.",
          deleteDocument: "Delete document",
          deleteDocumentTitle: "Delete this document?",
          deleteDocumentDescription:
            "This action cannot be undone. The original file, annotations, and AI insights will be removed.",
          cancel: "Cancel",
          delete: "Delete",
          deleting: "Deleting…",
          aiInsight: "AI insight",
          summariesGenerated:
            "Summaries generated from the enriched document contents.",
          notProcessed:
            "This document has not been processed by the assistant yet.",
          tokensProcessedLabel: "Tokens processed: {count}",
          processingHistory: "Processing history",
          queueAttempts: "Queue attempts, retries, and error information.",
          noJobs: "No jobs have been recorded for this document yet.",
          queued: "Queued",
          status: "Status",
          attempts: "Attempts",
          completed: "Completed",
          error: "Error",
          extractedEntities: "Extracted entities",
          structuredValues: "Structured values captured during analysis.",
          noEntities: "No structured entities were extracted.",
          type: "Type",
          value: "Value",
          confidence: "Confidence",
          revisionHistory: "Revision history",
          loggedActions: "Logged actions and version events for this document.",
          exportAudit: "Export audit (CSV)",
          noRevisions: "No revision events recorded yet.",
        },
      },
      assistant: {
        breadcrumb: "Assistant",
        heroTitle: "AI Assistant Workspace",
        heroDescription:
          "Continue conversations, tap quick prompts, and stream real-time AI responses with intelligent context awareness.",
        sidebar: {
          title: "Conversations",
          description: "Jump back into a previous thread or start fresh.",
          newChatAria: "Start a new chat",
          empty:
            "No conversations yet. Start a new chat to begin your AI-powered journey.",
        },
        header: {
          newConversation: "New Conversation",
          updatedAgo: "Updated {distance}",
          readyFirstMessage: "Ready for your first message",
          messagesCount: "{count} messages",
        },
        input: {
          placeholder:
            "Ask the assistant for summaries, next steps, or follow-ups…",
        },
        toasts: {
          sendFailed: "Failed to send message. Please try again.",
          selectConversation: "Select a conversation before sending a message.",
          waitStreaming: "Please wait for the current response to finish.",
        },
        stats: {
          online: "Online & Ready",
          idle: "Idle",
          prompts: "Prompts",
          responses: "Responses",
          thisWeek: "this week",
          flagged: "Flagged",
          biomarkers: "biomarkers",
          latestDoc: "Latest doc:",
          untitled: "Untitled",
          nextEvent: "Next event:",
          onDate: "on",
        },
        empty: {
          title: "Start Your Conversation",
          description:
            "Ask about your documents, prepare for upcoming visits, or request support team-ready summaries. Your AI assistant is here to help you every step of the way.",
          features: {
            documentAnalysis: "Document Analysis",
            visitPreparation: "Visit Preparation",
            healthSummaries: "Health Summaries",
            biomarkerInsights: "Biomarker Insights",
          },
        },
      },
      messages: {
        breadcrumb: "Messages",
        pageTitle: "Secure Messaging",
        pageDescriptionPatient: "Communicate securely with your support team.",
        pageDescriptionCaregiver: "Communicate securely with your patients.",
        threadsTitle: "Conversations",
        emptyThreads: {
          title: "No conversations yet",
          descriptionPatient:
            "Start by inviting a support team member to your care circle.",
          descriptionCaregiver:
            "Wait for a patient to invite you to their support team.",
        },
        selectThread: {
          title: "Select a conversation",
          description: "Choose a conversation from the list to view messages.",
        },
        threadItem: {
          noMessages: "No messages yet",
        },
        input: {
          label: "Type your message",
          placeholder: "Type your message... (Cmd/Ctrl + Enter to send)",
          shortcutHint: "Press Cmd/Ctrl + Enter to send",
          sendAria: "Send message",
        },
        toasts: {
          sent: "Message sent",
          sentLive: "Message sent successfully",
          sendFailed: "Failed to send message",
        },
      },
      caregivers: {
        breadcrumb: "Support Team",
        pageTitle: "My Support Team",
        pageDescriptionTemplate:
          "{name}, invite family members or friends to access your health data securely. You control who sees what and can revoke access anytime.",
        invite: {
          title: "Invite a Support Team Member",
          description:
            "Send an invitation email. They'll need to create an account or sign in to accept.",
          form: {
            emailLabel: "Email",
            emailPlaceholder: "support@example.com",
            relationshipLabel: "Relationship (optional)",
            relationshipPlaceholder: "Mom, spouse, friend…",
            sendButton: "Send Invitation",
          },
        },
        empty: {
          title: "No support team members yet",
          description:
            "Invite someone to support you by sharing your health data securely.",
        },
        active: {
          title: "Active Support Team ({count})",
          description:
            "These support team members have accepted and can access your data.",
        },
        pending: {
          title: "Pending Invitations ({count})",
          description:
            "Waiting for support team members to accept their invitations.",
        },
        revoked: {
          title: "Revoked Access ({count})",
          description: "These support team members no longer have access.",
        },
        card: {
          access: {
            canEditTitle: "Can edit data",
            canEditDescription: "This member can add or modify your data.",
            viewOnlyTitle: "View-only access",
            viewOnlyDescription:
              "This member can view updates but can’t edit them.",
            editToggleLabel: "Edit rights",
            editToggleAriaEnable: "Enable edit rights for {name}",
            editToggleAriaDisable: "Disable edit rights for {name}",
          },
          meta: {
            invited: "Invited {time}",
            accepted: "Accepted {time}",
            revoked: "Revoked {time}",
          },
          revokeButton: "Revoke Access",
          sendingInvitation: "Sending invitation...",
          pending: "pending",
          status: {
            pending: "Pending",
            accepted: "Accepted",
            revoked: "Revoked",
          },
        },
        toasts: {
          inviteSent: "Invitation sent",
          accessRevoked: "Access revoked",
          permissionsUpdated: "Support team permissions updated",
        },
      },
      patients: {
        breadcrumb: "My Patients",
        pageTitle: "My Patients",
        pageDescriptionTemplate:
          "{name}, you have secure access to the health data of patients who have invited you. You can view their health records and communicate via secure messaging.",
        empty: {
          title: "No patients yet",
          description:
            "Wait for a patient to invite you to their support team. Once they accept, you'll see them here.",
        },
        active: {
          title: "Active Patients ({count})",
          description:
            "You have access to these patients' health data and messaging.",
        },
        pending: {
          title: "Pending Invitations ({count})",
          description:
            "These patients have invited you but you haven't accepted yet.",
        },
        card: {
          relationshipPrefix: "Relationship: {relationship}",
          status: {
            pending: "Pending",
            accepted: "Accepted",
            revoked: "Revoked",
          },
          meta: { invited: "Invited {time}", accepted: "Accepted {time}" },
          actions: {
            message: "Message",
            acceptInvitation: "Accept Invitation",
          },
          pending: "pending",
        },
      },
      timeline: {
        breadcrumb: "Timeline",
        pageTitle: "Your Health Timeline",
        pageDescription:
          "Every processed document becomes a dated milestone automatically. Filter, export, or add your own events whenever you need more detail.",
        dateRange: {
          all: "All Time",
          last3m: "Last 3 Months",
          last6m: "Last 6 Months",
          last1y: "Last Year",
        },
        dateAgo: {
          today: "Today",
          daysAgoTemplate: "{count} days ago",
        },
        moreEventsTemplate: "+{count} more events",
        eventTypes: {
          milestone: "Milestone",
          document: "Document",
          biomarker: "Biomarker",
          appointment: "Appointment",
          treatment: "Treatment",
          alert: "Alert",
          medication: "Medication",
          diagnosis: "Diagnosis",
          test: "Test",
          scan: "Scan",
          consultation: "Consultation",
          surgery: "Surgery",
        },
        status: {
          completed: "Completed",
          pending: "Pending",
          cancelled: "Cancelled",
          upcoming: "Upcoming",
        },
        severity: {
          low: "Low",
          medium: "Medium",
          high: "High",
        },
        filters: {
          label: "Filter timeline events",
          placeholder: "Filter by event type",
          allEvents: "All events",
        },
        views: { enhanced: "Enhanced View", classic: "Classic View" },
        showingCount: "Showing {filtered} of {total} events.",
        actions: { print: "Print Timeline", exportCsv: "Export CSV" },
        empty:
          "No events match this filter. Polaris continues to add entries the moment new documents finish processing.",
        group: { unscheduled: "Unscheduled" },
        event: { sourceLinked: "Source: Linked Document" },
        csv: {
          headers: {
            date: "Date",
            type: "Type",
            title: "Title",
            description: "Description",
            documentId: "Document ID",
            status: "Status",
          },
        },
      },
      selfReports: {
        breadcrumb: "Self reports",
        pageTitle: "Self-reported notes",
        pageDescription:
          "Daily symptoms, wellbeing updates, and patient-entered notes.",
        filter: {
          label: "Filter self reports",
          placeholder: "Filter by category",
          all: "All categories",
        },
        empty:
          "No self reports available for this filter. Add a new note to keep the assistant in the loop.",
        list: { symptom: "Symptom: {value}", severity: "Severity: {value}" },
        dialog: {
          trigger: "Add note",
          title: "Add self report",
          description:
            "Log a quick update so the assistant and your care team can monitor trends between visits.",
          form: {
            categoryLabel: "Category",
            categoryPlaceholder: "e.g. symptom, mood",
            categorySuggestionsLabel: "Suggested categories",
            categorySuggestions: {
              symptom: "Symptom",
              mood: "Mood",
              medication: "Medication",
              treatment: "Treatment",
              sleep: "Sleep",
              energy: "Energy",
            },
            recordedLabel: "Recorded on",
            symptomLabel: "Symptom (optional)",
            symptomPlaceholder: "What changed?",
            severityLabel: "Severity",
            severityPlaceholder: "Select severity",
            notesLabel: "Notes",
            notesPlaceholder:
              "Share what you noticed, how you feel, or anything worth flagging.",
            saveButton: "Save note",
            saving: "Saving...",
            cancel: "Cancel",
          },
        },
        toasts: {
          saved: "Self report captured.",
          saveError: "We couldn't save that note. Please try again.",
          invalid: "Check the highlighted fields and try again.",
        },
      },
      trials: {
        breadcrumb: "Trials",
        pageTitle: "Clinical Trial Discovery",
        pageDescriptionTemplate:
          "{name}, these matches blend Polaris recommendations with deep research. Walk through eligibility, apply filters, and create a summary you can share confidently.",
        empty: {
          title: "Finding Your Trial Matches",
          description:
            "As Polaris analyzes your health records, potential clinical trials that match your unique profile will appear here.",
          ctaLabel: "Return to documents",
        },
        wizard: {
          eligibility: {
            title: "Assess Eligibility",
            description:
              "Review your top matches and see how your profile aligns.",
          },
          filters: {
            title: "Filter & Shortlist",
            description:
              "Use filters like location and trial phase to narrow your list.",
          },
          share: {
            title: "Share Summary",
            description:
              "Generate a shareable summary for your doctor or support team.",
          },
        },
        hero: {
          title: "Clinical Trial Discovery Wizard",
          descriptionTemplate:
            "{name}, these matches blend Polaris recommendations with deep research. Walk through eligibility, apply filters, and create a summary you can share confidently.",
        },
        eligibility: {
          headerTitle: "Your Top Matches",
          headerDescriptionTemplate:
            "Polaris analyzed {total} trials and highlighted these strong matches based on your unique health profile.",
          continueToFilters: "Continue to filters",
          labels: {
            location: "Location",
            score: "Score",
            matchedCriteria: "Matched criteria",
            noCriteria: "No criteria listed",
            nextSteps: "Next Steps / Missing Info",
            nothingOutstanding: "Nothing outstanding",
            matchedOn: "Matched {time}",
          },
          infoTitle: "How Polaris Scores Your Matches",
          infoDescription:
            "Our scoring considers your biomarkers, condition stage, prior therapies, and location. Trials with a high score are often a strong fit and may require only a few more details to confirm eligibility.",
          badge: {
            recommendation: "Polaris recommendation",
            research: "Deep research",
          },
          statusUnknown: "Status unknown",
        },
        filters: {
          headerTitle: "Filter & Shortlist",
          subtextTemplate:
            "Showing {shown} of {total} matches. Select trials you want to include in your shareable summary.",
          actions: {
            selectAllFiltered: "Select All Filtered",
            clearSelection: "Clear selection",
            continueToShare: "Continue to share",
          },
          groups: {
            location: "Location",
            decision: "Decision",
            status: "Status",
            all: "All",
          },
          card: {
            sourceRecommendation: "Recommendation",
            sourceResearch: "Deep research",
            statusUnknown: "Status unknown",
            phasePrefix: "Phase {phase}",
            remote: "Remote",
            scoreLabel: "Score {score}",
            includeInSummary: "Include in summary",
            selected: "Selected",
            addToSummary: "Add to summary",
          },
          empty:
            "No trials match the current filters. Try broadening the criteria.",
        },
        share: {
          headerTitle: "Shareable Summary",
          headerDescription:
            "Select which trials to highlight and generate a clipboard-ready briefing for support team members or clinicians.",
          actions: {
            back: "Back",
            preparing: "Preparing…",
            copySummary: "Copy summary ({count})",
          },
          info: {
            title: "Why Share This Summary?",
            description:
              "This summary bundles trial highlights, eligibility scores, and key details so your care team can act quickly. You can also give this summary to the Polaris Assistant to get help with next steps.",
            openAssistant: "Open assistant workspace",
          },
          selectedTrials: "Selected trials",
          adjustFilters:
            "Adjust filters to see trials you can include in the summary.",
          summaryPreview: "Summary preview",
          readyBadge: "Ready to share",
          placeholder:
            'Select trials and choose "Copy summary" to generate a shareable briefing.',
          toasts: {
            copied: "Summary copied to clipboard.",
            readyTitle: "Summary ready",
            readyDescription: "Copy manually from the preview below.",
            selectAtLeastOne: "Select at least one trial to include.",
          },
        },
        detailModal: {
          title: "Trial Details",
          viewOnCtGov: "View on ClinicalTrials.gov",
          close: "Close",
          sections: {
            overview: "Overview",
            eligibility: "Eligibility Assessment",
            criteria: "Matched Criteria",
            missingInfo: "Missing Information",
          },
          labels: {
            nctId: "NCT ID",
            title: "Title",
            status: "Status",
            phase: "Phase",
            location: "Location",
            sponsor: "Sponsor",
            decision: "Decision",
            rationale: "Rationale",
            matchLevel: "Match Level",
            score: "Score",
            matchedOn: "Matched on",
            source: "Source",
            none: "None",
            notSpecified: "Not specified",
          },
        },
      },
      deepSearch: {
        breadcrumb: "Deep Search",
        pageTitle: "Deep Search Research",
        pageDescription:
          "Run an iterative Gemini + Google Search workflow to surface fresh treatment options, clinical evidence, and citations tuned to your profile.",
        newSearch: {
          label: "What should we research?",
          title: "Start a new search",
          description:
            "Describe the clinical question or decision you're exploring.",
          placeholder:
            "Example: Investigate targeted therapies and combination strategies for metastatic ER+/HER2- breast cancer after CDK4/6 progression.",
          button: "Start Deep Search",
          buttonLoading: "Starting Deep Search…",
          helper:
            "We'll run a 3-round Gemini deep search using Google Search grounding: start wide, dive into promising leads, then validate with case studies and trials.",
          badges: {
            geminiWithSearch: "Gemini 3.0 + Google Search",
            rounds: "Rounds: 3",
            references: "References: inline citations + curated sources",
          },
          toastSuccess:
            "Deep Search queued. We'll notify you when it completes.",
          toastError: "Unable to start deep search. Please try again.",
        },
        previousSearches: {
          title: "Previous searches",
          description:
            "Select a report to see full results, round breakdown, and references.",
          empty: "No searches yet. Start your first Deep Search above.",
        },
        reportViewer: {
          disclaimer:
            "Deep Search currently runs three automated research rounds. Results are not a substitute for medical advice.",
          emptyTitle: "Deep Search report",
          emptyDescription: "Select a previous search to review results.",
          emptyHelper:
            "Start a new deep search to generate a tailored research report with inline citations.",
          headerTitle: "Gemini Deep Search",
          status: {
            completed: "Completed",
            failed: "Failed",
            researching: "Researching",
            queued: "Queued",
            round1: "Round 1: Landscape Scan (Broad)",
            round2: "Round 2: Deep Dive",
            round3: "Round 3: Validation",
            generating: "Generating final report...",
          },
          progressLabel: "Round progress",
          patientContext: {
            title: "Patient context",
            description:
              "Snapshot + biomarkers shared with the research worker.",
            contextTitle: "Context snapshot",
            contextEmpty: "No context snapshot available.",
            biomarkerTitle: "Biomarker summary",
            biomarkerEmpty: "No biomarker data provided.",
          },
          rounds: {
            title: "Research rounds",
            description:
              "Each round builds on the previous one to surface higher-quality evidence.",
            awaitingFirst: "Awaiting the first round results…",
            queuedTemplate: "{count} round(s) still queued.",
            badgeTemplate: "Round {n}",
            inProgress: "In progress",
            toggleDetails: "Toggle round details",
            queryPrefix: "Query:",
            keyFindings: "Key findings",
            recommendationsTitle: "Suggested next steps",
          },
          mainReport: {
            title: "Main report",
            description:
              "Markdown export generated after all rounds finish. Includes inline citations.",
            pending: "Final report will appear once all rounds are complete.",
          },
          references: {
            title: "References",
            description: "Inline citations map to the source list below.",
          },
        },
        reportCard: {
          status: {
            queued: "Queued",
            processing: "Processing",
            completed: "Completed",
            failed: "Failed",
          },
          inProgress: "In progress",
          citationsLabel: "citations",
          readyLabel: "Report ready",
          roundProgressTemplate: "Round progress {done} / {total}",
        },
        citations: {
          empty:
            "Citations will appear here once at least one round completes.",
          viewSource: "View source",
          publishedPrefix: "Published ",
          accessedPrefix: "Accessed ",
        },
      },
      guidelines: {
        breadcrumb: "Guidelines",
        pageTitle: "Guideline Analysis",
        pageDescription:
          "Polaris translates established clinical guidelines (from sources like NCCN) into actionable scorecards. This helps you see how your care plan aligns and where you might need to follow up with your doctor.",
        empty: {
          title: "Guideline analysis in progress",
          description:
            "We automatically compare your documented therapies against NCCN pathways as soon as new documents finish processing. Uploading additional records sharpens the scorecards.",
          cta: "Open documents",
        },
        header: {
          badgePending: "insight pending",
          updated: "Updated {time}",
          ringAverageLabel: "Average Alignment",
          ringAverageCaption: "Average score for all: {avg}/100",
          aligned: "aligned",
          partial: "partial progress",
          needsAttention: "need attention",
        },
        howItWorks: {
          title: "How This Analysis Works",
          description:
            "We compare your documented therapies, biomarkers, and follow-up plans against the established clinical pathway for your condition. The scorecards highlight what’s on track, what’s partially complete, and which parts of the guideline may require a discussion with your doctor.",
          badges: {
            nccn: "NCCN-referenced",
            sourced: "Document sourced",
            readyToShare: "Ready to Share",
          },
          actions: {
            askAssistant: "Ask the assistant",
            askAssistantToastTitle: "Assistant ready",
            askAssistantToastDesc:
              "Tell the assistant which guideline to deep dive and it will draft talking points.",
            reviewDocuments: "Review source documents",
            restart: "Restart guideline analysis",
            restartPending: "Restarting...",
            restartToastTitle: "Restart requested",
            restartToastDescription:
              "We're rebuilding the NCCN scorecards. Refresh this page in a bit to see updated results.",
            restartToastErrorTitle: "Restart failed",
            restartToastErrorDescription:
              "We couldn't restart the guideline analysis. Try again in a minute or contact support.",
            analyzeToastTitle: "Guideline analysis started",
            analyzeToastDescription:
              "Rebuilding NCCN alignment now. Refresh shortly for results.",
            analyzeToastErrorTitle: "Unable to start analysis",
            analyzeToastErrorDescription:
              "Please try again or contact support.",
          },
        },
        card: {
          alignmentLabel: "Guideline Alignment",
          updated: "Updated {time}",
          noSummary: "No summary available.",
          sections: {
            summary: "Summary",
            recommendations: "Recommendations",
            gaps: "Gaps to address",
            education: "Education",
          },
          statusPending: "status pending",
          status: {
            analysisFailed: "Analysis Failed",
            initializing: "Initializing...",
            loadingContext: "Loading Patient Context...",
            analyzingCompliance: "Analyzing Compliance...",
            pending: "Pending...",
          },
          alignmentScore: "Alignment Score: {score} / 100",
        },
      },
      marketplace: {
        breadcrumb: "Data marketplace",
        pageTitle: "Data contribution marketplace",
        pageDescriptionTemplate:
          "{name}, Polaris lets you opt into research on your terms. Review campaigns, control consent, and track payouts in one place.",
        summaryCards: {
          earnings: {
            title: "Lifetime earnings",
            helper:
              "Total rewards from reconciled payouts across all campaigns.",
          },
          consents: {
            title: "Active consents",
            valueTemplate: "{active} / {total}",
            helper:
              "Track how many campaigns currently receive your anonymized data.",
            activeLabel: "Active",
          },
          privacy: {
            title: "Privacy assurances",
            helper:
              "We inherited the same guarantees from the legacy Polaris marketplace.",
            bullets: {
              encrypt: "Exports are encrypted with expiring download links.",
              audit:
                "Consent, payout, and export history is logged per campaign.",
              revoke:
                "Revocations propagate instantly to researchers and partners.",
            },
          },
        },
        empty: {
          title: "No contribution campaigns available",
          description:
            "You’ll see eligible research campaigns here once Polaris has enough structured data to match you.",
          cta: "Review documents",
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
            "Nightly automation compares cohort filters against your latest records. Review the matches below before granting consent.",
          empty:
            "No cohort matches yet. Upload new records or check back after the next refresh.",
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
          toggleLabel:
            "Allow Polaris to share anonymized data for this campaign.",
          toggleHelper:
            "You can revoke consent instantly. Revoking stops future exports and cancels pending payouts.",
          emptyState: "Select a campaign to manage consent and review payouts.",
          status: {
            pending: "Pending review",
            active: "Active consent",
            revoked: "Revoked",
          },
          revocationDialog: {
            title: "Revoke consent",
            description:
              "Tell us why you are revoking consent. We record this alongside the payout and export history for compliance.",
            reasonLabel: "Reason (optional)",
            reasonPlaceholder: "Share the reason for revoking consent…",
            recentReferences: "Recent payout references",
            noReferences:
              "No payout references yet. You can still revoke instantly—changes apply immediately.",
            cancel: "Cancel",
            submit: "Revoke consent",
            submitting: "Revoking…",
          },
          rewardLedger: {
            title: "Reward ledger",
            empty:
              "No payouts recorded yet. As batches reconcile, entries will appear here.",
            table: {
              amount: "Amount",
              type: "Type",
              status: "Status",
              notes: "Notes",
            },
          },
          exports: {
            title: "Transparency timeline",
            empty:
              "No exports have been performed yet. Once data is shared, you’ll see records with payment references.",
            caption: "Export history for the selected campaign",
            table: {
              exported: "Exported",
              dataTypes: "Data types",
              records: "Records",
              paymentStatus: "Payment status",
              reference: "Reference",
              download: "Download",
            },
            actions: {
              generate: "Generate export",
              generating: "Generating…",
              download: "Download",
              downloadAria: "Download {format} export",
              expired: "Link expired",
              unavailable: "Not available yet",
              expiresLabel: "Link expires {date}",
            },
          },
          batches: {
            title: "Payment batches",
            description:
              "Payments flow through the Polaris payments queue. You can review the latest batches below.",
            caption: "Recent payment batches submitted for marketplace payouts",
            table: {
              batch: "Batch",
              processor: "Processor",
              items: "Items",
              submitted: "Submitted",
              status: "Status",
            },
          },
          payoutReferences: {
            title: "Recent payout references",
            description:
              "Export receipts with references appear here after batches reconcile.",
            copied: "Reference copied to clipboard.",
            copiedBadge: "Copied",
            copyLabel: "Copy payout reference {reference}",
            copyError: "We couldn't copy that reference. Try again.",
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
        breadcrumb: "Biomarkers",
        pageTitle: "Biomarker Tracking",
        pageDescription:
          "Labs pulled from your processed documents land here automatically so you can monitor trends, compare to reference ranges, and get alerts. Add a manual reading anytime.",
        header: {
          showingTemplate:
            "Showing {biomarkers} biomarker(s) · {readings} total readings · {flagged} outside range",
          toggleAll: "Show all",
          toggleFlaggedOnly: "Outside Range Only",
        },
        empty:
          "No results for this filter. Recent documents will populate this table automatically—log a reading manually if you need something sooner.",
        table: {
          biomarker: "Biomarker",
          trend: "Trend",
          latestValue: "Latest value",
          referenceRange: "Reference range",
          date: "Date",
          status: "Status",
        },
        card: {
          readingsCount: "{count} reading(s)",
          trendAria: "Biomarker trend for {biomarker}",
          latestValue: "Latest value",
          referenceRange: "Reference range",
          date: "Date",
          status: "Status",
        },
        status: {
          noRange: "No Range Set",
          noRangeHelper: "Reference range not provided",
          above: "Above range",
          aboveHelper: "Target ≤ {max}",
          below: "Below range",
          belowHelper: "Target ≥ {min}",
          within: "Within range",
          withinHelper: "On target",
        },
        dialog: {
          trigger: "Add reading",
          title: "Add biomarker reading",
          description:
            "Log a new lab result to keep your trends up-to-date and get immediate feedback on how it compares to reference ranges.",
          form: {
            biomarkerLabel: "Biomarker",
            biomarkerPlaceholder: "e.g. CA-125",
            valueLabel: "Value",
            unitLabel: "Unit",
            unitPlaceholder: "mg/dL",
            refMinLabel: "Reference Range (Min)",
            refMaxLabel: "Reference Range (Max)",
            optionalPlaceholder: "Optional",
            observedLabel: "Observed on",
            saveButton: "Save reading",
            saving: "Saving...",
            cancel: "Cancel",
          },
        },
        toasts: {
          saved: "Biomarker reading saved.",
          saveError: "We couldn't save that biomarker reading. Try again.",
          invalid: "Please review the highlighted fields.",
        },
      },

      settings: {
        menu: {
          account: "Account",
          appearance: "Appearance",
          connections: "Connections",
          notifications: "Notifications",
          sessions: "Sessions",
          password: "Password",
        },
        pages: {
          account: {
            title: "Account",
            avatar: "Avatar",
            clickToChange: "Click avatar to change profile picture.",
            nameEmail: "Name & Email address",
            currentSignIn: "Current sign in",
            signedInAs: "You are signed in as {email}",
            deleteAccount: "Delete account",
            deleteDescription: "Permanently delete your account.",
          },
          appearance: {
            title: "Appearance",
            description:
              "Customize the appearance of the app. Automatically switch between day and night themes.",
          },
          connections: {
            title: "Connections",
            description:
              "You can connect your account to third-party services below.",
          },
          notifications: {
            title: "Notifications",
            description:
              "Choose how Polaris should remind you about care updates.",
            form: {
              cardTitle: "Reminder preferences",
              cardDescription:
                "Configure cadence, delivery channels, and reminder times.",
              enableLabel: "Enable reminders",
              enableDescription:
                "Reminders include daily digests of documents, AI summaries, and trial matches.",
              cadenceLabel: "Cadence",
              sendTimeLabel: "Reminder time (UTC)",
              timezoneLabel: "Timezone",
              timezoneFootnote:
                "Timezone selection is stored for future localisation.",
              channelsLabel: "Delivery channels",
              cadenceOptions: {
                daily: "Daily",
                weekly: "Weekly",
                monthly: "Monthly",
              },
              channelNames: { email: "Email", sms: "SMS", push: "Push" },
              save: "Save preferences",
              saving: "Saving...",
            },
            upcoming: {
              title: "Upcoming schedule",
              description: "Track the next planned send and recent deliveries.",
              nextReminder: "Next reminder",
              disabled: "Reminders are currently disabled.",
              recentTitle: "Recent deliveries",
              recentEmpty: "No reminder deliveries recorded yet.",
            },
            components: {
              stats: {
                errorTitle: "Error",
                errorDescription: "Failed to load notification statistics.",
                cards: {
                  totalTitle: "Total Sent",
                  totalSubtitle: "All time email notifications",
                  deliveredTitle: "Delivered",
                  deliveredSubtitle: "{rate}% success rate",
                  failedTitle: "Failed",
                  failedSubtitle: "{rate}% failure rate",
                  pendingTitle: "Pending",
                  pendingSubtitle: "Awaiting delivery",
                },
                activity: {
                  title: "Recent Activity",
                  description:
                    "Email notification activity over the last 7 days",
                  legendDaily: "Daily Activity",
                  legendSent: "Sent",
                  legendFailed: "Failed",
                  emptyTitle: "No recent activity",
                  emptySubtitle: "Your notification activity will appear here",
                },
                quick: {
                  title: "Performance Metrics",
                  description: "Email delivery performance indicators",
                  successRate: "Delivery Success Rate",
                  avgDaily: "Average Daily Emails",
                  perDaySuffix: "/day",
                  systemHealth: "System Health",
                  healthGood: "Good",
                  healthNeedsAttention: "Needs Attention",
                },
              },
              history: {
                errorTitle: "Error",
                errorDescription: "Failed to load notification history.",
                headerTitle: "Email History",
                headerDescription:
                  "View your email notification history and delivery status",
                totalTemplate: "{count} total notifications",
                searchPlaceholder: "Search notifications...",
                statusPlaceholder: "Filter by status",
                filterAll: "All Status",
                filterSent: "Sent",
                filterFailed: "Failed",
                filterPending: "Pending",
                filterCancelled: "Cancelled",
                emptyTitle: "No notifications found",
                emptyAdjustFilters: "Try adjusting your filters",
                emptyWillAppear:
                  "You'll see your email notifications here once they're sent",
                loadMore: "Load More (Coming Soon)",
                item: {
                  toPrefix: "To: ",
                  sentTemplate: "Sent {date}",
                  createdTemplate: "Created {date}",
                  showMore: "Show More",
                  showLess: "Show Less",
                  idLabel: "Notification ID:",
                  errorLabel: "Error:",
                  templateLabel: "Template:",
                },
              },
            },
          },
          email: {
            title: "Email Notifications",
            description:
              "Manage your email notification preferences and subscription.",
            cardTitle: "Email Settings",
            cardDescription:
              "Configure how and when you receive email notifications.",
            save: "Save Preferences",
            saving: "Saving...",
            enableLabel: "Enable Email Notifications",
            enableDescription: "Receive email notifications from Polaris",
            frequencyLabel: "Notification Frequency",
            frequencyHelp: "Choose how often you want to receive notifications",
            digestTimeLabel: "Digest Time",
            digestTimeHelp: "What time would you like to receive your digest?",
            categoriesLabel: "Notification Categories",
            categoriesDescription:
              "Choose which types of notifications you want to receive.",
            frequencyOptions: {
              instant: "Immediate",
              daily: "Daily",
              weekly: "Weekly",
              never: "Never",
            },
            categories: {
              appointments: {
                name: "Appointments",
                description:
                  "Receive notifications about upcoming appointments",
              },
              documents: {
                name: "Documents",
                description: "Get notified when new documents are uploaded",
              },
              messages: {
                name: "Messages",
                description: "Alerts for new messages from your care team",
              },
              biomarkers: {
                name: "Biomarkers",
                description: "Notifications for biomarker results and alerts",
              },
              tasks: {
                name: "Tasks & Reminders",
                description: "Reminders for tasks and due dates",
              },
              system: {
                name: "System Notifications",
                description:
                  "Important system updates and account notifications",
              },
              marketing: {
                name: "Marketing & Updates",
                description: "Product updates, tips, and newsletters",
              },
            },
          },
          password: {
            title: "Password",
            changeTitle: "Change your password",
            changeDescription:
              "If you have already set your password, you can update it here. If you have forgotten your password, please reset it below.",
            resetTitle: "Reset your password",
            resetDescription:
              "If you have forgotten your password, you can reset it here. Alternatively, if have signed up via Github / Google and more, you can set your password here too.",
            resetCta: "Reset password ↗",
          },
          sessions: {
            title: "Sessions",
            description:
              "If necessary, you can sign out of all other browser sessions. Some of your recent sessions are listed below, but this list may not be complete. If you think your account has been compromised, you should also update your password.",
          },
        },
      },
    },
  },
  zh: {
    languageName: "简体中文",
    common: {
      home: "首页",
      actions: {
        signIn: "登录",
        signUp: "注册",
        getStarted: "免费开始",
        startFreeToday: "立即免费体验",
        seeHowItWorks: "了解运作方式",
      },
      languageSwitcher: {
        label: "语言",
        placeholder: "选择语言",
      },
      passwordField: {
        show: "显示密码",
        hide: "隐藏密码",
      },
    },
    landing: {
      hero: {
        badge: "前沿研究与临床试验指引",
        title: "从容驾驭您的健康旅程",
        highlight: "您的旅程，您的抉择，我们的守护",
        description:
          "Polaris 致力于为您和您的挚爱提供全方位的支持。我们富有同理心的 AI 助手能够提供清晰、个性化的见解，助您在健康旅程的每一步都能从容、明智地做出决策。",
        primaryCta: "开启您的旅程",
        secondaryCta: "了解我们如何协助您",
        trustBadges: ["免费起步", "无需绑定信用卡", "您的隐私是我们的首要任务"],
      },
      patients: {
        badge: "患者与家属专区",
        heading: "携手探索更优治疗方案。",
        description:
          "结合先进的 AI 分析技术与您亲友团的温暖支持，Polaris 是您从了解诊断结果到探索充满希望的临床试验全过程的忠实伙伴。",
        cta: "开启您的康复之旅",
        features: {
          aiCompanion: {
            title: "您的专属 AI 健康伴侣",
            description:
              "您的 AI 伴侣会倾听并理解您的完整健康状况。它能为您解读医学研究，分析检测结果，协助准备就诊事宜，并温和地引导您探索个性化的治疗方案和临床试验。",
          },
          supportTeam: {
            title: "您的支持圈，时刻相伴",
            description:
              "在这段旅程中，您绝不孤单。您可以轻松邀请亲友协助管理预约，追踪治疗进展，并与您一同做出重要决策。",
          },
          documentHub: {
            title: "安全可靠的文档中心",
            description:
              "一个安全便捷的空间，用于上传、整理和分享您的医疗档案。无论是化验结果还是影像报告，一切都井井有条，随时随地皆可查阅。",
          },
        },
      },
      caregivers: {
        badge: "支持团队专区",
        heading: "为您所爱之人提供清晰坚定的支持。",
        description:
          "无论您是家属、朋友还是专业护理人员，Polaris 都能为您提供所需的工具和见解，助您提供最优质的支持。",
        cta: "加入支持团队",
        features: {
          monitor: {
            title: "全程掌握治疗进展",
            description:
              "通过共享仪表板，您可以一目了然地查看每位受护者的状态，无需频繁电话或短信确认，即可随时掌握最新情况。",
          },
          coordinate: {
            title: "无缝协作护理",
            description:
              "与患者进行安全直接的沟通。在一个平台即可实时接收关于症状、用药和预约的最新动态。",
          },
          assistant: {
            title: "团队专属 AI 助手",
            description:
              "获取数据驱动的见解和趋势分析，为就诊做好充分准备。让您清楚该问什么问题，以及如何最好地支持患者，从而倍感自信。",
          },
        },
      },
      howItWorks: {
        heading: "轻松上手",
        description:
          "无需复杂的设置或培训。只需简单几步，即可开始协调护理工作。",
        steps: {
          create: {
            step: "1",
            title: "创建账户",
            description:
              "无论是患者还是支持团队成员，注册过程都快速便捷——只需不到两分钟。",
          },
          connect: {
            step: "2",
            title: "连接您的关爱圈",
            description:
              "患者可以邀请家人、朋友或护理人员加入他们的圈子。支持团队成员只需接受邀请即可建立连接。",
          },
          manage: {
            step: "3",
            title: "共同管理健康旅程",
            description:
              "开始上传病历、记录症状、发送安全消息，并获取有价值的 AI 驱动见解。",
          },
        },
      },
      testimonials: {
        heading: "重获希望与力量的真实故事",
        description: "倾听那些通过 Polaris 找到新方向的患者和家属的心声。",
        list: {
          sarah: {
            quote:
              "Polaris 帮我找到了一项通过自己努力永远无法发现的临床试验。AI 帮我理解了它如何针对我的具体情况发挥作用，而我的家人也全力支持我的决定。这给我们带来了巨大的希望。",
            author: "Sarah M.",
            role: "患者",
          },
          david: {
            quote:
              "AI 分析发现了一种我母亲的主治医生未曾考虑过的新疗法。我们将这一信息带到了下次就诊中，促成了她治疗方案的积极调整。",
            author: "David L.",
            role: "儿子 & 支持者",
          },
          jennifer: {
            quote:
              "Polaris 每周都会提供与我父亲病情相关的最新研究进展。知道我们没有错过任何可能改变命运的机会，让我们倍感力量。仪表板也让我们全家人都能保持信息同步。",
            author: "Jennifer K.",
            role: "女儿 & 护理协调员",
          },
        },
      },
      cta: {
        heading: "即刻开启您的更优治疗方案探索之旅。",
        description:
          "加入这个通过 AI 驱动的研究和临床试验匹配寻找新希望的患者社区，在亲友的爱与支持包围下前行。",
        primaryCta: "免费开启您的旅程",
        secondaryCta: "登录您的账户",
        footnote: "免费起步 • 无需绑定信用卡 • 一切由您掌控",
      },
      footer: {
        description:
          "利用富有同理心的 AI 和社区支持，协助您和您的挚爱在通往更健康未来的道路上稳步前行。",
        product: {
          title: "产品",
          links: {
            patients: "患者与家属",
            support: "支持团队",
            features: "功能特色",
            pricing: "价格方案",
          },
        },
        company: {
          title: "公司",
          links: {
            about: "关于我们",
            privacy: "隐私政策",
            terms: "服务条款",
            security: "安全中心",
          },
        },
        support: {
          title: "支持",
          links: {
            docs: "文档中心",
            help: "帮助中心",
            contact: "联系我们",
          },
        },
        legal:
          "© {year} {app}。版权所有。本服务仅供参考，不可替代专业的医疗建议、诊断或治疗。如有任何医疗疑问，请务必咨询医生或其他具有相关资质的医疗服务提供者。",
      },
    },
    auth: {
      common: {
        emailLabel: "电子邮箱",
        passwordLabel: "密码",
        nameLabel: "全名",
        newPasswordLabel: "新密码",
        confirmPasswordLabel: "确认密码",
        emailPlaceholder: "您的邮箱地址",
        passwordPlaceholder: "请输入密码",
        namePlaceholder: "请输入您的全名",
        forgotPasswordLink: "忘记密码？",
        backToSignIn: "返回登录页",
        orContinue: "或通过以下方式继续",
        socialLoginWith: "使用 {provider} 登录",
        sessionExpired: "为了您的账户安全，会话已过期。请重新登录。",
      },
      signIn: {
        title: "欢迎回来",
        description: "登录账户，继续您的健康旅程。",
        button: "登 录",
        buttonLoading: "正在登录...",
        noAccount: "还没有账号？",
        noAccountCta: "立即注册",
      },
      signUp: {
        title: "创建账户",
        description:
          "加入我们，获取个性化的健康见解与支持。免费注册，即刻开始。",
        roleLegend: "请选择您的身份",
        roleHelper:
          "这有助于我们为您提供个性化的体验。“支持团队”包括家人、朋友及护理人员。",
        roles: {
          patient: {
            label: "我是患者或家属",
            description: "我正在为自己或亲人寻求健康支持。",
          },
          caregiver_support: {
            label: "我是支持团队成员",
            description: "我为他人提供护理和支持。",
          },
        },
        button: "创建账户",
        buttonLoading: "正在创建账户...",
        terms: {
          template: "继续操作即代表您同意{terms}和{privacy}。",
          agreement:
            "我已阅读并同意{terms}和{privacy}，并确认{medicalDisclaimer}。",
          termsLabel: "服务条款",
          privacyLabel: "隐私政策",
          medicalDisclaimerLabel: "医疗免责声明",
        },
        hasAccount: "已有账号？",
        hasAccountCta: "直接登录",
      },
      forgotPassword: {
        title: "忘记密码？",
        description:
          "没问题。在下方输入您的邮箱地址，我们将发送重置链接至您的邮箱。",
        placeholder: "输入您的邮箱地址",
        button: "发送重置邮件",
        buttonLoading: "正在发送...",
      },
      resetPassword: {
        title: "重置密码",
        description: "请设置一个新的强密码。长度至少为8个字符。",
        button: "重置密码",
        buttonLoading: "正在重置...",
      },
      completeProfile: {
        titleTemplate: "欢迎您，{name}！请完善您的个人资料。",
        description: "完善信息有助于我们为您提供更精准的个性化服务和资源推荐。",
        roleLegend: "您的主要身份是？",
        roleHelper:
          "这有助于我们了解您将如何使用Polaris。您可以随时更改此设置。",
        button: "完成设置",
        buttonLoading: "正在保存...",
      },
    },
    notFound: {
      message: "抱歉，未找到该页面。",
      detail: "您访问的页面不存在或已被移动。让我们带您回到正轨。",
    },
    todos: {
      title: "任务",
      addTask: "添加任务",
      createTaskTitle: "创建新任务",
      createTaskDescription: "新建任务，设置详情、优先级和截止日期。",
      noTasksFound: "暂无任务",
      noTasksFoundDetail: "请尝试调整筛选条件或创建新任务。",
      filters: {
        allTasks: "所有任务",
        overdue: "已逾期",
        dueToday: "今日到期",
        thisWeek: "本周",
        completed: "已完成",
        allPriorities: "所有优先级",
        urgent: "紧急",
        high: "高",
        normal: "普通",
        low: "低",
        allCategories: "所有类别",
        medication: "用药",
        appointment: "预约",
        exercise: "锻炼",
        diet: "饮食控制",
        labWork: "检验",
        other: "其他",
      },
      form: {
        taskTitle: "任务名称",
        taskTitlePlaceholder: "输入任务名称",
        priority: "优先级",
        selectPriority: "选择优先级",
        category: "类别",
        selectCategory: "选择类别",
        dueDate: "截止日期 (选填)",
        notes: "备注 (选填)",
        notesPlaceholder: "添加更多详情或说明",
        addTask: "添加任务",
        addingTask: "正在添加...",
      },
      item: {
        overdueBy: "逾期",
        due: "截止于",
      },
    },
    userNav: {
      homePage: "首页",
      accountSettings: "账户设置",
      adminPanel: "管理后台",
      logout: "退出登录",
    },
    dashboard: {
      title: "仪表板",
      uploadDocument: "上传文档",
      reviewTimeline: "查看时间轴",
      inviteSupportTeam: "邀请支持团队成员",
      getSecondOpinion: "获取第二诊疗意见",
      greeting: "你好，{preferredName}！",
      sidebar: {
        patientHub: "患者中心",
        carePlanVersionTemplate: "照护计划 v{version}",
        items: {
          overview: "概览",
          supportTeam: "支持团队",
          documents: "文档中心",
          selfReports: "自我记录",
          todos: "待办事项",
          timeline: "时间轴",
          biomarkers: "生物标志物",
          guidelines: "指南",
          deepSearch: "深度搜索",
          trials: "临床试验",
          assistant: "助手",
          marketplace: "数据贡献",
        },
      },
      sidebarCaregiver: {
        supportHub: "支持团队中心",
        patientsCountTemplate: "患者 ({count})",
        items: {
          overview: "概览",
          myPatients: "我的患者",
          todos: "待办事项",
          messages: "消息",
        },
        roleCard: {
          title: "支持团队角色",
          description: "您可访问患者健康数据，并通过消息进行安全沟通。",
        },
      },
      overview: {
        title: "您的仪表板",
        breadcrumb: "概览",
        welcomeBack: "欢迎回来",
        healthSummary: "您的当前健康摘要。",
        pendingReviews: "待审核",
        document: "份文档",
        documents: "份文档",
        upcomingEvents: "近期日程",
        none: "无",
        assistantStatus: "助手状态",
        ready: "准备就绪",
        wakingUp: "正在启动",
        totalDocuments: "文档总数",
        timelineEventsTracked: "已记录的时间轴事件",
        biomarkersTracked: "已追踪的生物标志物",
        selfReportsThisWeek: "本周自我记录",
        latestDocuments: "最新文档",
        latestDocumentsDescription: "您最近添加的文档及其状态。",
        buildYourHealthRecord: "构建您的健康档案",
        buildYourHealthRecordDescription:
          "上传首份医疗记录，Polaris 将自动整理并生成摘要及时间轴条目。",
        uploadDocumentAction: "上传文档",
        autoExtractTip:
          "Polaris 会自动提取诊断、药物和生物标志物，数秒内即可全平台同步。",
        untitledDocument: "无标题文档",
        uploaded: "已上传",
        recentTimelineEvents: "近期时间轴事件",
        recentTimelineEventsDescription: "您健康旅程中的关键里程碑和活动。",
        timelineStartsHere: "您的健康时间轴由此开始",
        timelineStartsHereDescription:
          "上传文档后，关键里程碑将自动显示。您也可以自行添加就诊或治疗等事件。",
        openTimeline: "打开时间轴",
        visitBrief: "需要就诊摘要？",
        visitBriefDescription:
          "创建时间轴条目，为您的下次就诊生成可打印的摘要。",
        createTimelineEntry: "创建时间轴条目",
        biomarkerHighlights: "生物标志物重点",
        biomarkerHighlightsDescription: "您最新的检验结果和 AI 智能见解。",
        trackedBiomarker: "已追踪的生物标志物",
        trackedBiomarkers: "已追踪的生物标志物",
        flaggedValue: "异常值",
        flaggedValues: "异常值",
        trackFirstBiomarker: "追踪首个生物标志物",
        trackFirstBiomarkerDescription:
          "记录近期的检验结果，追踪趋势并获取重要变化的 AI 智能预警。",
        logBiomarker: "记录生物标志物",
        baselineLabsTip:
          "导入过去 90 天的基线检验数据—Polaris 将立即高亮显示异常值。",
        observed: "检测值",
        range: "参考范围",
        selfReportedNotes: "自我记录笔记",
        selfReportedNotesDescription: "您最近的症状记录和笔记。",
        entryLogged: "条目已记录",
        entriesLogged: "条目已记录",
        categoryTracked: "类别已追踪",
        categoriesTracked: "类别已追踪",
        highSeverityNote: "严重程度高",
        highSeverityNotes: "严重程度高",
        captureHowYouFeel: "记录您的感受",
        captureHowYouFeelDescription:
          "简短的每日记录有助于护理团队评估治疗效果。可从症状、情绪或药物反应开始。",
        addSelfReport: "添加自我报告",
        sharingPatternTip:
          "想与支持团队共享趋势？标记您的笔记，他们将在简报中收到更新。",
        symptom: "症状：",
        unableToLoadDashboard: "无法加载仪表板",
        unableToLoadDashboardDescription: "请刷新页面或稍后再试。",
      },
      caregiver: {
        title: "支持团队仪表板",
        breadcrumb: "概览",
        welcomeBack: "欢迎回来，{name}！",
        supportingPatient: "您正在支持 {count} 位患者。",
        supportingPatients: "您正在支持 {count} 位患者。",
        description: "您可在此管理邀请、查看更新并进行安全沟通。",
        activePatients: "活跃患者",
        secureAccess: "安全访问权限",
        pendingInvitations: "待处理邀请",
        waitingResponse: "等待回复",
        unreadThreads: "未读会话",
        newMessages: "有新消息",
        activePatientsCount: "活跃患者 ({count})",
        secureAccessDescription: "您可以安全访问以下患者的信息。",
        readyToSupport: "准备就绪",
        readyToSupportDescription:
          "一旦患者接受您的加入邀请，其信息将显示在此处。",
        pendingInvitationsCount: "待处理邀请 ({count})",
        acceptInvitations: "接受邀请，开始在他们的健康旅程中提供协作支持。",
        allCaughtUp: "全部处理完毕",
        noPendingInvitations: "暂无待处理的邀请。",
        relationship: "关系：",
        unreadMessages: "未读消息",
        upToDate: "最新",
        joined: "已加入",
        invited: "已邀请",
        viewMessages: "查看消息",
        manageAccess: "管理权限",
        invitationPending: "邀请待处理",
        reviewInvitation: "查看邀请",
        justNow: "刚刚",
      },
      documents: {
        title: "文档中心",
        breadcrumb: "文档",
        pageTitle: "我的文档中心",
        pageDescription:
          "此处汇集了您的所有健康档案。您可以追踪其状态，并查看 AI 生成的洞察报告。",
        upload: {
          dragDrop: "将文件拖放至此，或",
          browse: "选择文件",
          acceptsTemplate: "支持 PDF、JPEG、PNG 格式 · 单个文件最大 {size}MB",
          features: {
            triage: {
              title: "智能分拣",
              description: "上传后将自动进入 AI 提取队列。",
            },
            storage: {
              title: "安全存储",
              description: "文件采用静态加密存储，且数据不出 Cloudflare 区域。",
            },
          },
        },
        detail: {
          metaTitle: "文档",
          metaTitleDocument: "文档详情",
          breadcrumb: "文档",
          breadcrumbDocument: "文档详情",
          backToDocuments: "返回文档列表",
          document: "文档",
          documentDetail: "文档详情",
          uploaded: "上传时间",
          source: "文档来源",
          assistantQuickTake: "AI 快速摘要",
          notSummarized: "此文档尚未生成摘要。请尝试重新提取以生成叙述视图。",
          tokensProcessed: "已处理词元数：{count}",
          highlightedFindings: "重点发现",
          fullText: "全文",
          clinicalNotes: "临床笔记",
          original: "原始文档",
          inlineViewer: "内联查看器",
          structuredTextNotAvailable:
            "此文档的结构化文本暂不可用。OCR完成后请尝试重新提取。",
          reviewTab: "审核",
          reviewInstructions:
            "在下方编辑 Markdown 格式的摘要。您的修改将替代“全文”选项卡中显示的 Gemini 输出。",
          reviewPlaceholder:
            "添加整理后的 Markdown 内容，供患者和 AI 助手参考。",
          markAsReviewed: "标记为已审核",
          reviewOptionalLabel: "可选步骤",
          notReviewedYet: "尚未审核。",
          reviewStatusNotReviewed: "未审核",
          reviewedByCareTeam: "护理团队已审核",
          reprocessWithGemini: "通过 Gemini 重新处理",
          reprocessing: "正在重新处理...",
          extractionDetails: "提取详情",
          extractionModelLabel: "提取模型",
          extractionLatencyLabel: "提取延迟",
          extractionFileSizeLabel: "文件大小",
          extractionStrategyLabel: "提取策略",
          extractionReviewedLabel: "审核状态",
          manualReviewLabel: "手动审核",
          geminiPdfLabel: "Gemini PDF",
          geminiImageLabel: "Gemini 图像",
          downloadOriginal: "下载原始文档",
          addNotePlaceholder: "添加备注或观察结果...",
          contextOptional: "上下文 (选填)",
          useSelectedText: "使用选定的文本",
          pasteExcerptPlaceholder: "粘贴相关摘录或让 Polaris 提取要点。",
          maxCharacters: "最多500个字符。所选文本将随笔记一同保存。",
          saving: "正在保存...",
          saveNote: "保存备注",
          notesAndHighlights: "备注与重点",
          noAnnotations: "暂无批注。您可以记录要点或疑问，以便与护理团队讨论。",
          added: "已添加",
          documentMetadata: "文档元数据",
          operationalDetails: "操作详情及追踪记录。",
          priority: "处理优先级",
          version: "版本 v{version}",
          uploadedLabel: "上传时间",
          checksum: "校验和",
          lastUpdate: "最后更新时间",
          archived: "已归档",
          downloadOriginalButton: "下载原始文档",
          openInNewTab: "在新标签页打开",
          documentDetails: "文档详情",
          titleLabel: "标题",
          titlePlaceholder: "例如：MRI报告",
          documentTypeLabel: "文档类型",
          documentTypePlaceholder: "例如：检验结果、影像报告、转诊单...",
          saveChanges: "保存更改",
          retryIngestion: "重新提取",
          jobStatus: {
            completed: "已完成",
            failed: "失败",
            canceled: "已取消",
            needsManualReview: "需要人工审核",
            queued: "排队中",
            processing: "处理中...",
            contentIngestion: "内容提取中...",
            geminiExtraction: "Gemini 提取中...",
            structuredExtraction: "结构化提取中...",
            entityPersistence: "实体持久化中...",
          },
          requeuing: "正在重新排队...",
          retryIngestionDescription:
            "将此文档重新加入提取队列。适用于处理停滞或近期失败的情况。",
          returnToStandardPriority: "降为标准优先级",
          escalateToHighPriority: "升为高优先级",
          standardPriorityDescription:
            "标准优先级文档将通过常规批处理队列进行处理。",
          highPriorityDescription: "高优先级文档将进入加速队列优先处理。",
          updating: "正在更新...",
          dangerZone: "危险区域",
          dangerZoneDescription: "删除此文档将同时删除所有关联的洞察数据。",
          deleteDocument: "删除文档",
          deleteDocumentTitle: "确认删除此文档？",
          deleteDocumentDescription:
            "此操作不可撤销。原始文档、批注及 AI 洞察都将被永久删除。",
          cancel: "取消",
          delete: "删除",
          deleting: "正在删除...",
          aiInsight: "AI 洞察",
          summariesGenerated: "根据文档丰富内容生成的摘要。",
          notProcessed: "此文档尚未经过 AI 助手处理。",
          tokensProcessedLabel: "已处理词元数：{count}",
          processingHistory: "处理记录",
          queueAttempts: "排队尝试、重试及错误信息。",
          noJobs: "此文档暂无处理记录。",
          queued: "已排队",
          status: "处理状态",
          attempts: "尝试次数",
          completed: "已完成",
          error: "错误",
          extractedEntities: "提取实体",
          structuredValues: "分析过程中提取的结构化数据。",
          noEntities: "未提取到结构化实体。",
          type: "实体类型",
          value: "实体值",
          confidence: "置信度",
          revisionHistory: "修订记录",
          loggedActions: "此文档的操作日志及版本事件。",
          exportAudit: "导出审计 (CSV)",
          noRevisions: "暂无修订事件记录。",
        },
      },
      assistant: {
        breadcrumb: "AI 助手",
        heroTitle: "AI 助手工作区",
        heroDescription:
          "继续对话，快速启动提示，并获取具备智能上下文感知的实时 AI 回复。",
        sidebar: {
          title: "对话列表",
          description: "回顾历史对话或开启全新会话。",
          newChatAria: "开始新对话",
          empty: "暂无对话。开启新对话，体验 AI 智能之旅。",
        },
        header: {
          newConversation: "新对话",
          updatedAgo: "{distance}前更新",
          readyFirstMessage: "准备好开始您的第一条消息",
          messagesCount: "{count} 条消息",
        },
        input: {
          placeholder: "询问助手摘要、下一步行动或后续事宜…",
        },
        toasts: {
          sendFailed: "消息发送失败，请重试。",
          selectConversation: "发送消息前请先选择一个对话。",
          waitStreaming: "请等待当前回复完成。",
        },
        stats: {
          online: "在线并准备就绪",
          idle: "空闲",
          prompts: "提示词",
          responses: "回复",
          thisWeek: "本周",
          flagged: "已标记",
          biomarkers: "生物标志物",
          latestDoc: "最新文档：",
          untitled: "无标题",
          nextEvent: "下个事件：",
          onDate: "在",
        },
        empty: {
          title: "开始您的对话",
          description:
            "您可以询问有关文档的问题，为即将到来的就诊做准备，或请求生成供支持团队参考的摘要。您的 AI 助手将全程为您提供帮助。",
          features: {
            documentAnalysis: "文档分析",
            visitPreparation: "就诊准备",
            healthSummaries: "健康摘要",
            biomarkerInsights: "生物标志物洞察",
          },
        },
      },
      messages: {
        breadcrumb: "消息",
        pageTitle: "安全消息",
        pageDescriptionPatient: "与您的支持团队安全沟通。",
        pageDescriptionCaregiver: "与您的患者安全沟通。",
        threadsTitle: "对话",
        emptyThreads: {
          title: "暂无对话",
          descriptionPatient: "首先邀请一位支持团队成员加入您的护理圈。",
          descriptionCaregiver: "等待患者邀请您加入他们的支持团队。",
        },
        selectThread: {
          title: "选择一个对话",
          description: "从列表中选择一个对话以查看消息。",
        },
        threadItem: {
          noMessages: "暂无消息",
        },
        input: {
          label: "输入您的消息",
          placeholder: "输入您的消息... (Cmd/Ctrl + Enter 发送)",
          shortcutHint: "按 Cmd/Ctrl + Enter 发送",
          sendAria: "发送消息",
        },
        toasts: {
          sent: "消息已发送",
          sentLive: "消息发送成功",
          sendFailed: "消息发送失败",
        },
      },
      caregivers: {
        breadcrumb: "支持团队",
        pageTitle: "我的支持团队",
        pageDescriptionTemplate:
          "{name}，邀请家人或朋友安全访问您的健康数据。您可以随时控制谁能查看哪些内容，并可随时撤销访问权限。",
        invite: {
          title: "邀请支持团队成员",
          description: "发送邀请邮件。他们需要创建账户或登录才能接受邀请。",
          form: {
            emailLabel: "电子邮箱",
            emailPlaceholder: "support@example.com",
            relationshipLabel: "关系 (选填)",
            relationshipPlaceholder: "例如：妈妈、配偶、朋友…",
            sendButton: "发送邀请",
          },
        },
        empty: {
          title: "暂无支持团队成员",
          description: "邀请他人加入您的支持团队，安全共享您的健康数据。",
        },
        active: {
          title: "活跃支持团队 ({count})",
          description: "这些支持团队成员已接受邀请并可访问您的数据。",
        },
        pending: {
          title: "待处理邀请 ({count})",
          description: "等待支持团队成员接受邀请。",
        },
        revoked: {
          title: "已撤销访问权限 ({count})",
          description: "这些支持团队成员已不再拥有访问权限。",
        },
        card: {
          access: {
            canEditTitle: "可编辑数据",
            canEditDescription: "该成员可以添加或修改您的数据。",
            viewOnlyTitle: "只读访问",
            viewOnlyDescription: "该成员可以查看更新，但无法编辑。",
            editToggleLabel: "编辑权限",
            editToggleAriaEnable: "启用 {name} 的编辑权限",
            editToggleAriaDisable: "禁用 {name} 的编辑权限",
          },
          meta: {
            invited: "{time} 邀请",
            accepted: "{time} 接受",
            revoked: "{time} 撤销",
          },
          revokeButton: "撤销访问权限",
          sendingInvitation: "正在发送邀请...",
          pending: "待处理",
          status: {
            pending: "待处理",
            accepted: "已接受",
            revoked: "已撤销",
          },
        },
        toasts: {
          inviteSent: "邀请已发送",
          accessRevoked: "访问权限已撤销",
          permissionsUpdated: "支持团队权限已更新",
        },
      },
      patients: {
        breadcrumb: "我的患者",
        pageTitle: "我的患者",
        pageDescriptionTemplate:
          "{name}，您可以安全访问已邀请您的患者的健康数据。您可以查看他们的健康记录并通过安全消息进行沟通。",
        empty: {
          title: "暂无患者",
          description:
            "等待患者邀请您加入他们的支持团队。一旦他们接受，您将在此处看到他们。",
        },
        active: {
          title: "活跃患者 ({count})",
          description: "您可以访问这些患者的健康数据和消息。",
        },
        pending: {
          title: "待处理邀请 ({count})",
          description: "这些患者已邀请您，但您尚未接受。",
        },
        card: {
          relationshipPrefix: "关系：{relationship}",
          status: {
            pending: "待处理",
            accepted: "已接受",
            revoked: "已撤销",
          },
          meta: { invited: "{time} 邀请", accepted: "{time} 接受" },
          actions: {
            message: "发送消息",
            acceptInvitation: "接受邀请",
          },
          pending: "待处理",
        },
      },
      timeline: {
        breadcrumb: "时间轴",
        pageTitle: "您的健康时间轴",
        pageDescription:
          "按时间顺序展示您的健康旅程，包括关键事件、文档和里程碑。",
        dateRange: {
          all: "所有时间",
          last3m: "近 3 个月",
          last6m: "近 6 个月",
          last1y: "近 1 年",
        },
        dateAgo: {
          today: "今天",
          daysAgoTemplate: "{count}天前",
        },
        moreEventsTemplate: "+{count} 项事件",
        eventTypes: {
          milestone: "重要里程碑",
          document: "文档记录",
          biomarker: "生物标记",
          appointment: "就诊预约",
          treatment: "治疗方案",
          alert: "警示",
          medication: "用药记录",
          diagnosis: "医学诊断",
          test: "医学检查",
          scan: "影像检查",
          consultation: "专家会诊",
          surgery: "外科手术",
        },
        status: {
          completed: "已完成",
          pending: "待处理",
          cancelled: "已取消",
          upcoming: "即将到来",
        },
        severity: {
          low: "低",
          medium: "中",
          high: "高",
        },
        filters: {
          label: "筛选时间轴事件",
          placeholder: "按事件类型筛选",
          allEvents: "所有事件",
        },
        views: { enhanced: "增强视图", classic: "经典视图" },
        showingCount: "显示 {filtered} / {total} 条事件。",
        actions: { print: "打印时间轴", exportCsv: "导出 CSV" },
        empty:
          "没有事件符合此筛选条件。添加文档及其他健康信息后，您的时间轴将自动生成。",
        group: { unscheduled: "未安排" },
        event: { sourceLinked: "来源：关联文档" },
        csv: {
          headers: {
            date: "日期",
            type: "类型",
            title: "标题",
            description: "描述",
            documentId: "文档 ID",
            status: "状态",
          },
        },
      },
      selfReports: {
        breadcrumb: "自我报告",
        pageTitle: "自我报告笔记",
        pageDescription: "每日症状、健康状况更新以及患者自行记录的笔记。",
        filter: {
          label: "筛选自我报告",
          placeholder: "按类别筛选",
          all: "所有类别",
        },
        empty: "没有符合此筛选条件的自我报告。添加新笔记以让助手了解情况。",
        list: { symptom: "症状：{value}", severity: "严重程度：{value}" },
        dialog: {
          trigger: "添加笔记",
          title: "添加自我报告",
          description:
            "记录快速更新，以便助手和您的护理团队可以在就诊之间监测趋势。",
          form: {
            categoryLabel: "类别",
            categoryPlaceholder: "例如：症状、情绪",
            categorySuggestionsLabel: "建议类别",
            categorySuggestions: {
              symptom: "症状",
              mood: "情绪",
              medication: "药物",
              treatment: "治疗",
              sleep: "睡眠",
              energy: "精力",
            },
            recordedLabel: "记录于",
            symptomLabel: "症状 (选填)",
            symptomPlaceholder: "有什么变化？",
            severityLabel: "严重程度",
            severityPlaceholder: "选择严重程度",
            notesLabel: "笔记",
            notesPlaceholder: "分享您的观察、感受或任何值得注意的事项。",
            saveButton: "保存笔记",
            saving: "正在保存...",
            cancel: "取消",
          },
        },
        toasts: {
          saved: "自我报告已记录。",
          saveError: "无法保存该笔记。请重试。",
          invalid: "请检查突出显示的字段并重试。",
        },
      },
      trials: {
        breadcrumb: "临床试验",
        pageTitle: "临床试验发现",
        pageDescriptionTemplate:
          "{name}, these matches blend Polaris recommendations with deep research. Walk through eligibility, apply filters, and create a summary you can share confidently.",
        empty: {
          title: "正在寻找您的临床试验匹配项",
          description:
            "As Polaris analyzes your health records, potential clinical trials that match your unique profile will appear here.",
          ctaLabel: "返回文档",
        },
        wizard: {
          eligibility: {
            title: "评估资格",
            description:
              "Review your top matches and see how your profile aligns.",
          },
          filters: {
            title: "筛选与入围",
            description:
              "Use filters like location and trial phase to narrow your list.",
          },
          share: {
            title: "分享摘要",
            description:
              "Generate a shareable summary for your doctor or support team.",
          },
        },
        hero: {
          title: "临床试验发现向导",
          descriptionTemplate:
            "{name}, these matches blend Polaris recommendations with deep research. Walk through eligibility, apply filters, and create a summary you can share confidently.",
        },
        eligibility: {
          headerTitle: "您的最佳匹配项",
          headerDescriptionTemplate:
            "Polaris analyzed {total} trials and highlighted these strong matches based on your unique health profile.",
          continueToFilters: "继续筛选",
          labels: {
            location: "地点",
            score: "分数",
            matchedCriteria: "匹配标准",
            noCriteria: "未列出标准",
            nextSteps: "后续步骤 / 缺失信息",
            nothingOutstanding: "无突出事项",
            matchedOn: "匹配时间 {time}",
          },
          infoTitle: "Polaris 如何评估您的匹配项",
          infoDescription:
            "Our scoring considers your biomarkers, condition stage, prior therapies, and location. Trials with a high score are often a strong fit and may require only a few more details to confirm eligibility.",
          badge: {
            recommendation: "Polaris 推荐",
            research: "深度研究",
          },
          statusUnknown: "状态未知",
        },
        filters: {
          headerTitle: "筛选与入围",
          subtextTemplate:
            "Showing {shown} of {total} matches. Select trials you want to include in your shareable summary.",
          actions: {
            selectAllFiltered: "全选已筛选项",
            clearSelection: "清除选择",
            continueToShare: "继续分享",
          },
          groups: {
            location: "地点",
            decision: "决定",
            status: "状态",
            all: "所有",
          },
          card: {
            sourceRecommendation: "推荐",
            sourceResearch: "深度研究",
            statusUnknown: "状态未知",
            phasePrefix: "阶段 {phase}",
            remote: "远程",
            scoreLabel: "分数 {score}",
            includeInSummary: "包含在摘要中",
            selected: "已选择",
            addToSummary: "添加到摘要",
          },
          empty:
            "No trials match the current filters. Try broadening the criteria.",
        },
        share: {
          headerTitle: "可分享摘要",
          headerDescription:
            "Select which trials to highlight and generate a clipboard-ready briefing for support team members or clinicians.",
          actions: {
            back: "返回",
            preparing: "正在准备…",
            copySummary: "复制摘要 ({count})",
          },
          info: {
            title: "为何分享此摘要？",
            description:
              "This summary bundles trial highlights, eligibility scores, and key details so your care team can act quickly. You can also give this summary to the Polaris Assistant to get help with next steps.",
            openAssistant: "打开助手工作区",
          },
          selectedTrials: "已选试验",
          adjustFilters:
            "Adjust filters to see trials you can include in the summary.",
          summaryPreview: "摘要预览",
          readyBadge: "准备分享",
          placeholder:
            "Select trials and choose “Copy summary” to generate a shareable briefing.",
          toasts: {
            copied: "摘要已复制到剪贴板。",
            readyTitle: "摘要已就绪",
            readyDescription: "从下面的预览手动复制。",
            selectAtLeastOne: "至少选择一项试验以包含。",
          },
        },
        detailModal: {
          title: "试验详情",
          viewOnCtGov: "在 ClinicalTrials.gov 上查看",
          close: "关闭",
          sections: {
            overview: "概览",
            eligibility: "资格评估",
            criteria: "匹配标准",
            missingInfo: "缺失信息",
          },
          labels: {
            nctId: "NCT ID",
            title: "标题",
            status: "状态",
            phase: "阶段",
            location: "地点",
            sponsor: "申办方",
            decision: "决定",
            rationale: "理由",
            matchLevel: "匹配级别",
            score: "分数",
            matchedOn: "匹配于",
            source: "来源",
            none: "无",
            notSpecified: "未指定",
          },
        },
      },
      guidelines: {
        breadcrumb: "指南",
        pageTitle: "指南分析",
        pageDescription:
          "Polaris 将既有临床指南（如 NCCN）转化为可执行的评分卡，帮助你了解当前治疗方案的符合度，并识别需要与医生跟进的要点。",
        empty: {
          title: "指南分析进行中",
          description:
            "当新的健康记录处理完成时，我们会自动把你的治疗与 NCCN 路径对照。上传更多资料可提升评分卡的准确度。",
          cta: "打开文件",
        },
        secondOpinion: {
          title: "AI 第二诊疗意见",
          form: {
            placeholder: "可选：列出你的具体问题或担忧",
            generate: "生成第二意见",
            generating: "正在生成第二意见…",
          },
          toasts: {
            draftedTitle: "已生成第二意见",
            draftedDescription: "我们已为该指南添加面向临床的意见。",
            errorTitle: "无法生成第二意见",
            errorDescription: "请稍后再试。",
          },
          display: {
            draftedAtTemplate: "{time} 起草",
            recently: "刚刚",
            clinicianOverview: "临床概览",
            keyFindings: "关键发现",
            concerns: "关注点",
            recommendedActions: "建议行动",
            questionsForOncologist: "给肿瘤科医生的问题",
            promptedWithPrefix: "提示内容：",
          },
        },
        header: {
          badgePending: "洞见准备中",
          updated: "更新于 {time}",
          ringAverageLabel: "平均符合度",
          ringAverageCaption: "所有指南平均分：{avg}/100",
          aligned: "已对齐",
          partial: "部分完成",
          needsAttention: "需关注",
        },
        howItWorks: {
          title: "分析如何进行",
          description:
            "我们将已记录的治疗、检验指标与随访计划，和该病种的既定临床路径进行对照。评分卡会标注哪些进展已到位、哪些仅部分完成，以及哪些内容需要与你的医生进一步讨论。",
          badges: {
            nccn: "参考 NCCN",
            sourced: "来源于文档",
            readyToShare: "可分享",
          },
          actions: {
            askAssistant: "询问助手",
            askAssistantToastTitle: "助手已准备",
            askAssistantToastDesc:
              "告诉助手要深入哪条指南，它会为你起草沟通要点。",
            reviewDocuments: "查看来源文档",
            restart: "重新开始指南分析",
            restartPending: "正在重新开始…",
            restartToastTitle: "已请求重建",
            restartToastDescription:
              "我们正在重建 NCCN 评分卡，请稍后刷新查看结果。",
            restartToastErrorTitle: "重建失败",
            restartToastErrorDescription:
              "无法重启指南分析，请稍后重试或联系支持。",
            analyzeToastTitle: "已开始指南分析",
            analyzeToastDescription: "正在重建 NCCN 对齐度，请稍后刷新查看。",
            analyzeToastErrorTitle: "无法开始分析",
            analyzeToastErrorDescription: "请重试或联系支持。",
          },
        },
        card: {
          alignmentLabel: "指南符合度",
          updated: "更新于 {time}",
          noSummary: "暂无摘要",
          sections: {
            summary: "摘要",
            recommendations: "建议",
            gaps: "待改进",
            education: "科普信息",
          },
          statusPending: "状态待定",
          status: {
            analysisFailed: "分析失败",
            initializing: "初始化中...",
            loadingContext: "加载患者上下文中...",
            analyzingCompliance: "分析合规性中...",
            pending: "待处理...",
          },
          alignmentScore: "符合度：{score} / 100",
        },
      },
      deepSearch: {
        breadcrumb: "深度搜索",
        pageTitle: "深度搜索研究",
        pageDescription:
          "运行 Gemini + Google 搜索的迭代流程，按你的个人资料发现最新治疗方案、临床证据和引用。",
        newSearch: {
          label: "我们应该研究什么？",
          title: "开始新搜索",
          description: "描述你正在探索的临床问题或决策。",
          placeholder:
            "示例：在 CDK4/6 进展后，针对 ER+/HER2- 转移性乳腺癌，研究靶向疗法及联合策略。",
          button: "开始深度搜索",
          buttonLoading: "正在启动深度搜索…",
          helper:
            "我们将运行 3 轮基于 Google 搜索落地的 Gemini 深度搜索：先广泛检索，再深挖有前景的线索，最后用病例与临床试验证实。",
          badges: {
            geminiWithSearch: "Gemini 3.0 + Google 搜索",
            rounds: "轮次：3",
            references: "参考：内联引文 + 精选来源",
          },
          toastSuccess: "深度搜索已加入队列，完成后将通知你。",
          toastError: "无法启动深度搜索，请重试。",
        },
        previousSearches: {
          title: "以往搜索",
          description: "选择报告查看完整结果、轮次明细与参考文献。",
          empty: "暂无搜索。请先发起一次深度搜索。",
        },
        reportViewer: {
          disclaimer: "深度搜索包含 3 个自动研究轮次。结果不构成医疗建议。",
          emptyTitle: "深度搜索报告",
          emptyDescription: "选择一个以往搜索查看结果。",
          emptyHelper: "开始一个新的深度搜索以生成带内联引文的研究报告。",
          headerTitle: "Gemini 深度搜索",
          status: {
            completed: "已完成",
            failed: "失败",
            researching: "研究中",
            queued: "队列等待中",
            round1: "第1轮：全面扫描（广泛）",
            round2: "第2轮：深入分析",
            round3: "第3轮：验证",
            generating: "生成最终报告中...",
          },
          progressLabel: "轮次进度",
          patientContext: {
            title: "患者上下文",
            description: "传递给研究工作器的快照与生物标志物。",
            contextTitle: "上下文快照",
            contextEmpty: "暂无上下文快照。",
            biomarkerTitle: "生物标志物摘要",
            biomarkerEmpty: "无生物标志物数据。",
          },
          rounds: {
            title: "研究轮次",
            description: "每一轮都基于上一轮，逐步发现质量更高的证据。",
            awaitingFirst: "等待第一轮结果…",
            queuedTemplate: "仍在排队 {count} 轮。",
            badgeTemplate: "第 {n} 轮",
            inProgress: "进行中",
            toggleDetails: "切换轮次详情",
            queryPrefix: "查询：",
            keyFindings: "关键发现",
            recommendationsTitle: "建议的下一步",
          },
          mainReport: {
            title: "主报告",
            description: "所有轮次完成后生成的 Markdown 导出，包含内联引文。",
            pending: "所有轮次完成后将显示最终报告。",
          },
          references: {
            title: "参考文献",
            description: "内联引文对应下方来源列表。",
          },
        },
        reportCard: {
          status: {
            queued: "排队中",
            processing: "处理中",
            completed: "已完成",
            failed: "失败",
          },
          inProgress: "进行中",
          citationsLabel: "条引用",
          readyLabel: "报告已就绪",
          roundProgressTemplate: "轮次进度 {done} / {total}",
        },
        citations: {
          empty: "至少完成一轮后将显示引用。",
          viewSource: "查看来源",
          publishedPrefix: "发表：",
          accessedPrefix: "访问日期：",
        },
      },
      marketplace: {
        breadcrumb: "Data marketplace",
        pageTitle: "Data contribution marketplace",
        pageDescriptionTemplate:
          "{name}, Polaris lets you opt into research on your terms. Review campaigns, control consent, and track payouts in one place.",
        empty: {
          title: "No contribution campaigns available",
          description:
            "You’ll see eligible research campaigns here once Polaris has enough structured data to match you.",
          cta: "Review documents",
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
            "Nightly automation compares cohort filters against your latest records. Review the matches below before granting consent.",
          empty:
            "No cohort matches yet. Upload new records or check back after the next refresh.",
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
            title: "Reward ledger",
            empty:
              "No payouts recorded yet. As batches reconcile, entries will appear here.",
            table: {
              amount: "Amount",
              type: "Type",
              status: "状态",
              notes: "Notes",
            },
          },
          exports: {
            title: "Transparency timeline",
            empty:
              "No exports have been performed yet. Once data is shared, you’ll see records with payment references.",
            table: {
              exported: "Exported",
              dataTypes: "Data types",
              records: "Records",
              paymentStatus: "Payment status",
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
              status: "状态",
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
        breadcrumb: "Biomarkers",
        pageTitle: "Biomarker Tracking",
        pageDescription:
          "Track your lab results over time, see how they compare to reference ranges, and get AI-powered alerts on important changes.",
        header: {
          showingTemplate:
            "Showing {biomarkers} biomarker(s) · {readings} total readings · {flagged} outside range",
          toggleAll: "Tout afficher",
          toggleFlaggedOnly: "Hors plage uniquement",
        },
        empty:
          "No results for this filter. Add your first lab result to start tracking your trends.",
        table: {
          biomarker: "Biomarker",
          trend: "Trend",
          latestValue: "Latest value",
          referenceRange: "Reference range",
          date: "Date",
          status: "Status",
        },
        card: {
          readingsCount: "{count} reading(s)",
          trendAria: "Biomarker trend for {biomarker}",
          latestValue: "Latest value",
          referenceRange: "Reference range",
          date: "Date",
          status: "Status",
        },
        status: {
          noRange: "No Range Set",
          noRangeHelper: "Reference range not provided",
          above: "Above range",
          aboveHelper: "Target ≤ {max}",
          below: "Below range",
          belowHelper: "Target ≥ {min}",
          within: "Within range",
          withinHelper: "On target",
        },
        dialog: {
          trigger: "Add reading",
          title: "Add biomarker reading",
          description:
            "Log a new lab result to keep your trends up-to-date and get immediate feedback on how it compares to reference ranges.",
          form: {
            biomarkerLabel: "Biomarker",
            biomarkerPlaceholder: "e.g. CA-125",
            valueLabel: "Value",
            unitLabel: "Unit",
            unitPlaceholder: "mg/dL",
            refMinLabel: "Reference Range (Min)",
            refMaxLabel: "Reference Range (Max)",
            optionalPlaceholder: "Optional",
            observedLabel: "Observed on",
            saveButton: "Save reading",
            saving: "Saving...",
            cancel: "Cancel",
          },
        },
        toasts: {
          saved: "Biomarker reading saved.",
          saveError: "We couldn't save that biomarker reading. Try again.",
          invalid: "Please review the highlighted fields.",
        },
      },

      settings: {
        menu: {
          account: "Account",
          appearance: "Appearance",
          connections: "Connections",
          notifications: "Notifications",
          sessions: "Sessions",
          password: "Password",
        },
        pages: {
          account: {
            title: "Account",
            avatar: "Avatar",
            clickToChange: "Click avatar to change profile picture.",
            nameEmail: "Name & Email address",
            currentSignIn: "Current sign in",
            signedInAs: "You are signed in as {email}",
            deleteAccount: "Delete account",
            deleteDescription: "Permanently delete your account.",
          },
          appearance: {
            title: "Appearance",
            description:
              "Customize the appearance of the app. Automatically switch between day and night themes.",
          },
          connections: {
            title: "Connections",
            description:
              "You can connect your account to third-party services below.",
          },
          notifications: {
            title: "Notifications",
            description:
              "Choose how Polaris should remind you about care updates.",
            form: {
              cardTitle: "Reminder preferences",
              cardDescription:
                "Configure cadence, delivery channels, and reminder times.",
              enableLabel: "Enable reminders",
              enableDescription:
                "Reminders include daily digests of documents, AI summaries, and trial matches.",
              cadenceLabel: "Cadence",
              sendTimeLabel: "Reminder time (UTC)",
              timezoneLabel: "Timezone",
              timezoneFootnote:
                "Timezone selection is stored for future localisation.",
              channelsLabel: "Delivery channels",
              cadenceOptions: {
                daily: "Daily",
                weekly: "Weekly",
                monthly: "Monthly",
              },
              channelNames: { email: "Email", sms: "SMS", push: "Push" },
              save: "Save preferences",
              saving: "Saving...",
            },
            upcoming: {
              title: "Upcoming schedule",
              description: "Track the next planned send and recent deliveries.",
              nextReminder: "Next reminder",
              disabled: "Reminders are currently disabled.",
              recentTitle: "Recent deliveries",
              recentEmpty: "No reminder deliveries recorded yet.",
            },
            components: {
              stats: {
                errorTitle: "错误",
                errorDescription: "无法加载通知统计。",
                cards: {
                  totalTitle: "发送总数",
                  totalSubtitle: "历史邮件通知总量",
                  deliveredTitle: "送达",
                  deliveredSubtitle: "{rate}% 成功率",
                  failedTitle: "失败",
                  failedSubtitle: "{rate}% 失败率",
                  pendingTitle: "待处理",
                  pendingSubtitle: "等待发送",
                },
                activity: {
                  title: "近期活动",
                  description: "过去 7 天的邮件通知活动",
                  legendDaily: "每日活动",
                  legendSent: "已发送",
                  legendFailed: "失败",
                  emptyTitle: "暂无活动",
                  emptySubtitle: "你的通知活动会显示在这里",
                },
                quick: {
                  title: "性能指标",
                  description: "邮件投递表现指标",
                  successRate: "送达成功率",
                  avgDaily: "日均发送",
                  perDaySuffix: "/天",
                  systemHealth: "系统健康",
                  healthGood: "良好",
                  healthNeedsAttention: "需要关注",
                },
              },
              history: {
                errorTitle: "错误",
                errorDescription: "无法加载通知历史。",
                headerTitle: "邮件历史",
                headerDescription: "查看邮件通知历史和投递状态",
                totalTemplate: "共 {count} 条通知",
                searchPlaceholder: "搜索通知…",
                statusPlaceholder: "按状态筛选",
                filterAll: "全部状态",
                filterSent: "已发送",
                filterFailed: "失败",
                filterPending: "待处理",
                filterCancelled: "已取消",
                emptyTitle: "未找到通知",
                emptyAdjustFilters: "试着调整筛选条件",
                emptyWillAppear: "通知发送后，将显示在这里",
                loadMore: "加载更多（即将推出）",
                item: {
                  toPrefix: "收件人：",
                  sentTemplate: "发送于 {date}",
                  createdTemplate: "创建于 {date}",
                  showMore: "展开",
                  showLess: "收起",
                  idLabel: "通知 ID：",
                  errorLabel: "错误：",
                  templateLabel: "模板：",
                },
              },
            },
          },
          email: {
            title: "Email Notifications",
            description:
              "Manage your email notification preferences and subscription.",
            cardTitle: "Email Settings",
            cardDescription:
              "Configure how and when you receive email notifications.",
            save: "Save Preferences",
            saving: "Saving...",
            enableLabel: "Enable Email Notifications",
            enableDescription: "Receive email notifications from Polaris",
            frequencyLabel: "Notification Frequency",
            frequencyHelp: "Choose how often you want to receive notifications",
            digestTimeLabel: "Digest Time",
            digestTimeHelp: "What time would you like to receive your digest?",
            categoriesLabel: "Notification Categories",
            categoriesDescription:
              "Choose which types of notifications you want to receive.",
            frequencyOptions: {
              instant: "Immediate",
              daily: "Daily",
              weekly: "Weekly",
              never: "Never",
            },
            categories: {
              appointments: {
                name: "Appointments",
                description:
                  "Receive notifications about upcoming appointments",
              },
              documents: {
                name: "Documents",
                description: "Get notified when new documents are uploaded",
              },
              messages: {
                name: "Messages",
                description: "Alerts for new messages from your care team",
              },
              biomarkers: {
                name: "Biomarkers",
                description: "Notifications for biomarker results and alerts",
              },
              tasks: {
                name: "Tasks & Reminders",
                description: "Reminders for tasks and due dates",
              },
              system: {
                name: "System Notifications",
                description:
                  "Important system updates and account notifications",
              },
              marketing: {
                name: "Marketing & Updates",
                description: "Product updates, tips, and newsletters",
              },
            },
          },
          password: {
            title: "Password",
            changeTitle: "Change your password",
            changeDescription:
              "If you have already set your password, you can update it here. If you have forgotten your password, please reset it below.",
            resetTitle: "Reset your password",
            resetDescription:
              "If you have forgotten your password, you can reset it here. Alternatively, if have signed up via Github / Google and more, you can set your password here too.",
            resetCta: "Reset password ↗",
          },
          sessions: {
            title: "Sessions",
            description:
              "If necessary, you can sign out of all other browser sessions. Some of your recent sessions are listed below, but this list may not be complete. If you think your account has been compromised, you should also update your password.",
          },
        },
      },
    },
  },
  fr: {
    languageName: "Français",
    common: {
      home: "Accueil",
      actions: {
        signIn: "Se connecter",
        signUp: "Créer un compte",
        getStarted: "Commencer gratuitement",
        startFreeToday: "Essayez gratuitement dès aujourd’hui",
        seeHowItWorks: "Voir le fonctionnement",
      },
      languageSwitcher: {
        label: "Langue",
        placeholder: "Choisir une langue",
      },
      passwordField: {
        show: "Afficher le mot de passe",
        hide: "Masquer le mot de passe",
      },
    },
    landing: {
      hero: {
        badge: "Conseils sur la recherche et les essais cliniques",
        title: "Naviguez votre parcours de santé avec confiance",
        highlight: "Votre parcours, vos décisions, notre soutien",
        description:
          "Polaris est là pour vous soutenir, vous et vos proches. Notre IA compatissante offre des informations claires et personnalisées, vous permettant de prendre des décisions éclairées et confiantes concernant votre santé, à chaque étape.",
        primaryCta: "Commencez votre parcours",
        secondaryCta: "Découvrez comment nous aidons",
        trustBadges: [
          "Toujours gratuit pour commencer",
          "Aucune carte de crédit requise",
          "Votre vie privée est notre priorité",
        ],
      },
      patients: {
        badge: "Pour les patients et leurs familles",
        heading: "Découvrir de meilleures options de traitement, ensemble.",
        description:
          "En combinant une analyse IA avancée avec la chaleur de votre réseau de soutien, Polaris est votre partenaire pour comprendre un diagnostic et explorer des essais cliniques porteurs d'un nouvel espoir.",
        cta: "Commencez votre parcours patient",
        features: {
          aiCompanion: {
            title: "Votre compagnon de santé IA personnel",
            description:
              "Votre compagnon IA est là pour écouter et comprendre votre histoire de santé complète. Il aide à clarifier la recherche, à expliquer les résultats des tests, à vous préparer pour les rendez-vous et à vous guider en douceur vers des options de traitement personnalisées et des essais cliniques.",
          },
          supportTeam: {
            title: "Votre cercle de soutien, toujours proche",
            description:
              "Vous n'êtes jamais seul dans ce voyage. Invitez facilement votre famille et vos amis pour vous aider à gérer les rendez-vous, à suivre vos progrès et à prendre des décisions importantes avec vous, ensemble.",
          },
          documentHub: {
            title: "Votre centre de documents sécurisé",
            description:
              "Un endroit sûr et simple pour télécharger, organiser et partager vos documents médicaux. Des résultats de laboratoire aux rapports d'imagerie, tout est organisé et accessible chaque fois que vous en avez besoin.",
          },
        },
      },
      caregivers: {
        badge: "Pour votre équipe de soutien",
        heading: "Soutenez ceux que vous aimez avec clarté et confiance.",
        description:
          "Que vous soyez un membre de la famille, un ami ou un soignant professionnel, Polaris fournit les outils et les informations dont vous avez besoin pour offrir le meilleur soutien possible.",
        cta: "Rejoindre une équipe de soutien",
        features: {
          monitor: {
            title: "Une vue claire de leur parcours",
            description:
              "Un tableau de bord unique et partagé vous montre le statut de chaque patient qui vous a invité, afin que vous puissiez rester informé en un coup d'œil sans avoir besoin d'appeler ou d'envoyer un SMS.",
          },
          coordinate: {
            title: "Coordination des soins transparente",
            description:
              "Communiquez directement et en toute sécurité avec les patients. Recevez des mises à jour en temps réel sur les symptômes, les médicaments et les rendez-vous, le tout en un seul endroit.",
          },
          assistant: {
            title: "Un assistant IA pour votre équipe",
            description:
              "Recevez des informations basées sur les données et des analyses de tendances pour vous préparer aux visites chez le médecin. Soyez confiant en sachant quelles questions poser et comment les soutenir au mieux.",
          },
        },
      },
      howItWorks: {
        heading: "Démarrer est simple",
        description:
          "Aucune configuration compliquée ni formation requise. Juste quelques étapes faciles pour commencer à coordonner les soins.",
        steps: {
          create: {
            step: "1",
            title: "Créez votre compte",
            description:
              "S'inscrire en tant que patient ou membre d'une équipe de soutien est rapide et facile - cela prend moins de deux minutes.",
          },
          connect: {
            step: "2",
            title: "Connectez votre cercle de soins",
            description:
              "Les patients peuvent inviter leur famille, leurs amis ou leurs soignants à rejoindre leur cercle. Les membres de l'équipe de soutien acceptent simplement l'invitation pour se connecter.",
          },
          manage: {
            step: "3",
            title: "Gérez votre parcours de santé, ensemble",
            description:
              "Commencez à télécharger des documents, à suivre les symptômes, à envoyer des messages en toute sécurité et à recevoir des informations utiles basées sur l'IA.",
          },
        },
      },
      testimonials: {
        heading: "Histoires réelles d'espoir et d'autonomisation",
        description:
          "Écoutez les patients et les familles qui ont trouvé de nouvelles voies à suivre avec Polaris.",
        list: {
          sarah: {
            quote:
              "Polaris a trouvé un essai clinique que je n'aurais jamais découvert par moi-même. L'IA m'a aidé à comprendre comment cela pourrait aider ma situation spécifique, et ma famille était là pour soutenir ma décision. Cela nous a apporté tellement d'espoir.",
            author: "Sarah M.",
            role: "Patiente",
          },
          david: {
            quote:
              "L'analyse de l'IA a révélé une nouvelle approche de traitement que le médecin de ma mère n'avait pas envisagée. Nous avons apporté l'information à son prochain rendez-vous, et cela a entraîné un changement positif dans son plan de traitement.",
            author: "David L.",
            role: "Fils et sympathisant",
          },
          jennifer: {
            quote:
              "Chaque semaine, Polaris fournit les dernières recherches pertinentes sur l'état de mon père. Nous nous sentons tellement plus autonomes en sachant que nous ne manquons pas d'options potentiellement révolutionnaires. Le tableau de bord maintient toute notre famille sur la même longueur d'onde.",
            author: "Jennifer K.",
            role: "Fille et coordinatrice de soins",
          },
        },
      },
      cta: {
        heading:
          "Commencez votre voyage vers de meilleures options de traitement dès aujourd'hui.",
        description:
          "Rejoignez une communauté de patients qui trouvent un nouvel espoir grâce à la recherche basée sur l'IA et à la mise en correspondance d'essais cliniques, tout en étant entourés de l'amour et du soutien de leur famille et de leurs amis.",
        primaryCta: "Commencez votre voyage gratuitement",
        secondaryCta: "Connectez-vous à votre compte",
        footnote:
          "Gratuit pour commencer • Aucune carte de crédit requise • Vous avez le contrôle",
      },
      footer: {
        description:
          "Aider vous et vos proches à naviguer sur le chemin d'une meilleure santé avec une IA compatissante et le soutien de la communauté.",
        product: {
          title: "Produit",
          links: {
            patients: "Pour les patients et les familles",
            support: "Pour les équipes de soutien",
            features: "Caractéristiques",
            pricing: "Tarifs",
          },
        },
        company: {
          title: "Entreprise",
          links: {
            about: "À propos de nous",
            privacy: "Politique de confidentialité",
            terms: "Conditions d'utilisation",
            security: "Sécurité",
          },
        },
        support: {
          title: "Soutien",
          links: {
            docs: "Documentation",
            help: "Centre d'aide",
            contact: "Contactez-nous",
          },
        },
        legal:
          "© {year} {app}. Tous droits réservés. Ce service est uniquement à des fins d'information et ne remplace pas un avis médical professionnel, un diagnostic ou un traitement. Demandez toujours l'avis de votre médecin ou d'un autre professionnel de la santé qualifié pour toute question que vous pourriez avoir concernant une condition médicale.",
      },
    },
    auth: {
      common: {
        emailLabel: "E-mail",
        passwordLabel: "Mot de passe",
        nameLabel: "Nom complet",
        newPasswordLabel: "Nouveau mot de passe",
        confirmPasswordLabel: "Confirmer le nouveau mot de passe",
        emailPlaceholder: "votre.email@example.com",
        passwordPlaceholder: "Saisissez votre mot de passe",
        namePlaceholder: "Saisissez votre nom complet",
        forgotPasswordLink: "Mot de passe oublié ?",
        backToSignIn: "Retour à la connexion",
        orContinue: "Ou continuer avec",
        socialLoginWith: "Continuer avec {provider}",
        sessionExpired:
          "Pour votre sécurité, votre session a expiré. Veuillez vous reconnecter pour continuer.",
      },
      signIn: {
        title: "Bon retour parmi nous",
        description:
          "Connectez-vous à votre compte pour continuer votre parcours.",
        button: "Se connecter",
        buttonLoading: "Connexion en cours...",
        noAccount: "Vous n'avez pas de compte ?",
        noAccountCta: "Créez-en un maintenant",
      },
      signUp: {
        title: "Créez votre compte",
        description:
          "Rejoignez notre communauté pour obtenir des informations et un soutien personnalisés en matière de santé. Le démarrage est gratuit.",
        roleLegend: "Comment nous rejoignez-vous aujourd'hui ?",
        roleHelper:
          "Cela nous aide à personnaliser votre expérience. L'équipe de soutien comprend la famille, les amis et toute personne aidant aux soins.",
        roles: {
          patient: {
            label: "Je suis un patient ou un membre de la famille",
            description:
              "Je navigue dans un parcours de santé pour moi-même ou un être cher.",
          },
          caregiver_support: {
            label: "Je suis membre d'une équipe de soutien",
            description:
              "J'aide quelqu'un en lui fournissant des soins et du soutien.",
          },
        },
        button: "Créer un compte",
        buttonLoading: "Création du compte...",
        terms: {
          template:
            "En continuant, vous acceptez nos {terms} et notre {privacy}.",
          agreement:
            "J'ai lu et j'accepte les {terms} et la {privacy}, et je reconnais la {medicalDisclaimer}.",
          termsLabel: "Conditions d'utilisation",
          privacyLabel: "Politique de confidentialité",
          medicalDisclaimerLabel: "Avis de non-responsabilité médicale",
        },
        hasAccount: "Vous avez déjà un compte ?",
        hasAccountCta: "Connectez-vous ici",
      },
      forgotPassword: {
        title: "Mot de passe oublié ?",
        description:
          "Aucun problème. Saisissez votre adresse e-mail ci-dessous et nous vous enverrons un lien pour le réinitialiser.",
        placeholder: "Saisissez votre adresse e-mail",
        button: "Envoyer le lien de réinitialisation",
        buttonLoading: "Envoi en cours...",
      },
      resetPassword: {
        title: "Définir un nouveau mot de passe",
        description:
          "Créez un nouveau mot de passe fort pour votre compte. Il doit comporter au moins 8 caractères.",
        button: "Réinitialiser le mot de passe",
        buttonLoading: "Réinitialisation en cours...",
      },
      completeProfile: {
        titleTemplate: "Bienvenue, {name} ! Configurons votre profil.",
        description:
          "Quelques détails supplémentaires nous aideront à personnaliser votre expérience et à vous mettre en contact avec les bonnes ressources.",
        roleLegend: "Quel est votre rôle principal ?",
        roleHelper:
          "Cela nous aide à comprendre comment vous utiliserez Polaris. Vous pouvez toujours modifier cela plus tard.",
        button: "Compléter le profil",
        buttonLoading: "Enregistrement en cours...",
      },
    },
    notFound: {
      message: "Oups ! Nous ne trouvons pas cette page.",
      detail:
        "Il semble que la page que vous recherchez n'existe pas ou a peut-être été déplacée. Remettons-vous sur la bonne voie.",
    },
    todos: {
      title: "Tâches",
      addTask: "Ajouter une tâche",
      createTaskTitle: "Créer une nouvelle tâche",
      createTaskDescription:
        "Ajoutez une nouvelle tâche avec des détails, une priorité et une date d'échéance.",
      noTasksFound: "Aucune tâche trouvée",
      noTasksFoundDetail:
        "Essayez d'ajuster vos filtres ou de créer une nouvelle tâche.",
      filters: {
        allTasks: "Toutes les tâches",
        overdue: "En retard",
        dueToday: "Pour aujourd'hui",
        thisWeek: "Cette semaine",
        completed: "Terminées",
        allPriorities: "Toutes les priorités",
        urgent: "Urgent",
        high: "Élevée",
        normal: "Normale",
        low: "Basse",
        allCategories: "Toutes les catégories",
        medication: "Médicament",
        appointment: "Rendez-vous",
        exercise: "Exercice",
        diet: "Régime",
        labWork: "Analyses",
        other: "Autre",
      },
      form: {
        taskTitle: "Titre de la tâche",
        taskTitlePlaceholder: "Saisir la description de la tâche",
        priority: "Priorité",
        selectPriority: "Sélectionner la priorité",
        category: "Catégorie",
        selectCategory: "Sélectionner la catégorie",
        dueDate: "Date d'échéance (facultatif)",
        notes: "Remarques (facultatif)",
        notesPlaceholder:
          "Ajouter des détails ou des instructions supplémentaires",
        addTask: "Ajouter une tâche",
        addingTask: "Ajout en cours...",
      },
      item: {
        overdueBy: "En retard de",
        due: "Pour le",
      },
    },
    userNav: {
      homePage: "Page d'accueil",
      accountSettings: "Paramètres du compte",
      adminPanel: "Panneau d'administration",
      logout: "Se déconnecter",
    },
    dashboard: {
      title: "Tableau de bord",
      uploadDocument: "Télécharger un document",
      reviewTimeline: "Consulter la chronologie",
      inviteSupportTeam: "Inviter un membre de l'équipe de soutien",
      getSecondOpinion: "Obtenir un deuxième avis",
      greeting: "Bonjour, {preferredName} !",
      sidebar: {
        patientHub: "Espace patient",
        carePlanVersionTemplate: "Plan de soins v{version}",
        items: {
          overview: "Aperçu",
          supportTeam: "Équipe de soutien",
          documents: "Centre de documents",
          selfReports: "Auto‑évaluations",
          todos: "Liste de tâches",
          timeline: "Chronologie",
          biomarkers: "Biomarqueurs",
          guidelines: "Lignes directrices",
          deepSearch: "Recherche approfondie",
          trials: "Essais",
          assistant: "Assistant",
          marketplace: "Contribution R&D",
        },
      },
      sidebarCaregiver: {
        supportHub: "Espace aidant",
        patientsCountTemplate: "Patients ({count})",
        items: {
          overview: "Aperçu",
          myPatients: "Mes patients",
          todos: "Liste de tâches",
          messages: "Messages",
        },
        roleCard: {
          title: "Rôle de l’équipe de soutien",
          description:
            "Vous avez accès aux données de santé des patients et pouvez communiquer en toute sécurité par messagerie.",
        },
      },
      overview: {
        title: "Votre tableau de bord",
        breadcrumb: "Aperçu",
        welcomeBack: "Bon retour",
        healthSummary: "Voici votre résumé de santé actuel.",
        pendingReviews: "Examens en attente",
        document: "document",
        documents: "documents",
        upcomingEvents: "Événements à venir",
        none: "Aucun",
        assistantStatus: "Statut de l'assistant",
        ready: "Prêt",
        wakingUp: "Réveil en cours",
        totalDocuments: "Documents totaux",
        timelineEventsTracked: "Événements de la chronologie suivis",
        biomarkersTracked: "Biomarqueurs suivis",
        selfReportsThisWeek: "Auto-évaluations cette semaine",
        latestDocuments: "Derniers documents",
        latestDocumentsDescription:
          "Vos documents les plus récents et leur statut.",
        buildYourHealthRecord: "Créez votre dossier de santé",
        buildYourHealthRecordDescription:
          "Commencez par télécharger votre premier dossier médical. Polaris l'organisera automatiquement et générera des résumés et des entrées de chronologie pour vous.",
        uploadDocumentAction: "Télécharger un document",
        autoExtractTip:
          "Polaris extrait automatiquement les diagnostics, les médicaments et les biomarqueurs pour qu'ils apparaissent dans tout le hub en quelques secondes.",
        untitledDocument: "Document sans titre",
        uploaded: "Téléchargé",
        recentTimelineEvents: "Événements récents de la chronologie",
        recentTimelineEventsDescription:
          "Jalons et activités clés de votre parcours de santé.",
        timelineStartsHere: "Votre chronologie de santé commence ici",
        timelineStartsHereDescription:
          "Au fur et à mesure que vous ajoutez des documents, les jalons clés apparaîtront automatiquement. Vous pouvez également ajouter vos propres événements, comme des rendez-vous ou des traitements.",
        openTimeline: "Ouvrir la chronologie",
        visitBrief: "Besoin d'un résumé de visite ?",
        visitBriefDescription:
          "Commencez une entrée de chronologie pour générer un résumé imprimable pour votre prochain rendez-vous.",
        createTimelineEntry: "Créer une entrée de chronologie",
        biomarkerHighlights: "Faits saillants des biomarqueurs",
        biomarkerHighlightsDescription:
          "Vos derniers résultats de laboratoire et des informations basées sur l'IA.",
        trackedBiomarker: "biomarqueur suivi",
        trackedBiomarkers: "biomarqueurs suivis",
        flaggedValue: "valeur signalée",
        flaggedValues: "valeurs signalées",
        trackFirstBiomarker: "Suivez votre premier biomarqueur",
        trackFirstBiomarkerDescription:
          "Enregistrez un résultat de laboratoire récent pour suivre les tendances et recevoir des alertes basées sur l'IA sur les changements importants.",
        logBiomarker: "Enregistrer un biomarqueur",
        baselineLabsTip:
          "Apportez les résultats de laboratoire de base des 90 derniers jours—Polaris mettra instantanément en évidence les valeurs hors plage.",
        observed: "Observé",
        range: "Plage",
        selfReportedNotes: "Notes auto-déclarées",
        selfReportedNotesDescription:
          "Vos récentes entrées de symptômes et notes.",
        entryLogged: "entrée enregistrée",
        entriesLogged: "entrées enregistrées",
        categoryTracked: "catégorie suivie",
        categoriesTracked: "catégories suivies",
        highSeverityNote: "note de haute gravité",
        highSeverityNotes: "notes de haute gravité",
        captureHowYouFeel: "Notez comment vous vous sentez",
        captureHowYouFeelDescription:
          "De courtes notes quotidiennes aident votre équipe de soins à voir ce qui fonctionne. Commencez par les symptômes, l'humeur ou les effets des médicaments.",
        addSelfReport: "Ajouter une auto-évaluation",
        sharingPatternTip:
          "Vous partagez un modèle avec votre équipe de soutien ? Taguez votre note pour qu'ils reçoivent la mise à jour dans leur briefing.",
        symptom: "Symptôme :",
        unableToLoadDashboard: "Impossible de charger le tableau de bord",
        unableToLoadDashboardDescription:
          "Veuillez actualiser la page ou réessayer dans quelques instants.",
      },
      caregiver: {
        title: "Tableau de bord de l'équipe de soutien",
        breadcrumb: "Aperçu",
        welcomeBack: "Bon retour, {name} !",
        supportingPatient: "Vous soutenez {count} patient.",
        supportingPatients: "Vous soutenez {count} patients.",
        description:
          "C'est votre espace pour gérer les invitations, examiner les mises à jour et communiquer en toute sécurité.",
        activePatients: "Patients actifs",
        secureAccess: "Vous avez un accès sécurisé",
        pendingInvitations: "Invitations en attente",
        waitingResponse: "En attente de votre réponse",
        unreadThreads: "Fils de discussion non lus",
        newMessages: "Nouveaux messages à consulter",
        activePatientsCount: "Patients actifs ({count})",
        secureAccessDescription:
          "Vous avez un accès sécurisé aux patients suivants.",
        readyToSupport: "Prêt à soutenir",
        readyToSupportDescription:
          "Une fois qu'un patient accepte votre invitation à rejoindre son équipe de soins, il apparaîtra ici.",
        pendingInvitationsCount: "Invitations en attente ({count})",
        acceptInvitations:
          "Acceptez ces invitations pour commencer à collaborer à leur parcours de santé.",
        allCaughtUp: "Tout est à jour",
        noPendingInvitations:
          "Vous n'avez aucune invitation en attente pour le moment.",
        relationship: "Relation :",
        unreadMessages: "Messages non lus",
        upToDate: "À jour",
        joined: "Rejoint",
        invited: "Invité",
        viewMessages: "Voir les messages",
        manageAccess: "Gérer l'accès",
        invitationPending: "Invitation en attente",
        reviewInvitation: "Examiner l'invitation",
        justNow: "à l'instant",
      },
      documents: {
        title: "Centre de documents",
        breadcrumb: "Documents",
        pageTitle: "Votre centre de documents",
        pageDescription:
          "C'est votre espace central pour tous les dossiers de santé. Suivez leur statut et consultez les informations basées sur l'IA au fur et à mesure de leur génération.",
        upload: {
          dragDrop: "Glissez-déposez des documents ici, ou ",
          browse: "parcourir les fichiers",
          acceptsTemplate: "Accepte PDF, JPEG, PNG · jusqu'à {size} Mo chacun",
          features: {
            triage: {
              title: "Triage intelligent",
              description:
                "Les documents sont mis en file d'attente pour l'extraction par IA dès l'envoi.",
            },
            storage: {
              title: "Stockage sécurisé",
              description:
                "Les fichiers sont chiffrés au repos et ne quittent jamais votre région Cloudflare.",
            },
          },
        },
        detail: {
          metaTitle: "Document",
          metaTitleDocument: "Documents",
          breadcrumb: "Documents",
          breadcrumbDocument: "Détail du document",
          backToDocuments: "Retour aux documents",
          document: "Document",
          documentDetail: "Détail du document",
          uploaded: "Téléchargé",
          source: "Source",
          assistantQuickTake: "Aperçu rapide de l'assistant",
          notSummarized:
            "Ce document n'a pas encore été résumé. Réessayez l'ingestion pour générer une vue narrative.",
          tokensProcessed: "{count} jetons traités",
          highlightedFindings: "Résultats mis en évidence",
          fullText: "Texte intégral",
          clinicalNotes: "Notes cliniques",
          original: "Original",
          inlineViewer: "Visionneuse en ligne",
          structuredTextNotAvailable:
            "Le texte structuré n'est pas encore disponible pour ce document. Réessayez l'ingestion une fois l'OCR terminée.",
          reviewTab: "Révision",
          reviewInstructions:
            "Modifiez ci-dessous le résumé en Markdown. Les changements remplaceront la sortie Gemini affichée dans l'onglet Texte intégral.",
          reviewPlaceholder:
            "Ajoutez le Markdown nettoyé que vous souhaitez partager avec les patients et l'assistant.",
          markAsReviewed: "Marquer comme relu",
          reviewOptionalLabel: "Étape facultative",
          notReviewedYet: "Pas encore relu.",
          reviewStatusNotReviewed: "Non relu",
          reviewedByCareTeam: "Relu par l'équipe de soins",
          reprocessWithGemini: "Retraiter avec Gemini",
          reprocessing: "Retraitement…",
          extractionDetails: "Détails de l'extraction",
          extractionModelLabel: "Modèle",
          extractionLatencyLabel: "Latence",
          extractionFileSizeLabel: "Taille du fichier",
          extractionStrategyLabel: "Stratégie",
          extractionReviewedLabel: "Relecture",
          manualReviewLabel: "Relecture manuelle",
          geminiPdfLabel: "PDF Gemini",
          geminiImageLabel: "Image Gemini",
          downloadOriginal: "Télécharger l'original",
          addNotePlaceholder: "Ajouter une note ou une observation...",
          contextOptional: "Contexte (facultatif)",
          useSelectedText: "Utiliser le texte sélectionné",
          pasteExcerptPlaceholder:
            "Collez un extrait pertinent ou laissez Polaris capturer un surlignage.",
          maxCharacters:
            "Max 500 caractères. La sélection est enregistrée avec votre note.",
          saving: "Enregistrement...",
          saveNote: "Enregistrer la note",
          notesAndHighlights: "Notes et surlignages",
          noAnnotations:
            "Aucune annotation pour le moment. Capturez des points à retenir ou des questions à discuter avec votre équipe de soins.",
          added: "Ajouté",
          documentMetadata: "Métadonnées du document",
          operationalDetails: "Détails opérationnels et suivi.",
          priority: "priorité",
          version: "v{version}",
          uploadedLabel: "Téléchargé",
          checksum: "Somme de contrôle",
          lastUpdate: "Dernière mise à jour",
          archived: "Archivé",
          downloadOriginalButton: "Télécharger l'original",
          openInNewTab: "Ouvrir dans un nouvel onglet",
          documentDetails: "Détails du document",
          titleLabel: "Titre",
          titlePlaceholder: "par ex. rapport d'IRM",
          documentTypeLabel: "Type de document",
          documentTypePlaceholder:
            "Résultat de laboratoire, imagerie, référence...",
          saveChanges: "Enregistrer les modifications",
          retryIngestion: "Réessayer l'ingestion",
          jobStatus: {
            completed: "Terminé",
            failed: "Échoué",
            canceled: "Annulé",
            needsManualReview: "Examen manuel requis",
            queued: "En file d'attente",
            processing: "Traitement en cours...",
            contentIngestion: "Ingestion du contenu...",
            geminiExtraction: "Extraction Gemini...",
            structuredExtraction: "Extraction structurée...",
            entityPersistence: "Persistance d'entité...",
          },
          requeuing: "Remise en file d'attente...",
          retryIngestionDescription:
            "Renvoie ce document à la file d'attente d'ingestion. À utiliser s'il est bloqué en cours de traitement ou a récemment échoué.",
          returnToStandardPriority: "Retourner à la priorité standard",
          escalateToHighPriority: "Passer à la priorité haute",
          standardPriorityDescription:
            "La priorité standard achemine le document via la file d'attente de traitement par lots habituelle.",
          highPriorityDescription:
            "La priorité haute déplace le document vers la file d'attente accélérée.",
          updating: "Mise à jour...",
          dangerZone: "Zone de danger",
          dangerZoneDescription:
            "La suppression supprime ce document et les informations associées.",
          deleteDocument: "Supprimer le document",
          deleteDocumentTitle: "Supprimer ce document ?",
          deleteDocumentDescription:
            "Cette action est irréversible. Le fichier original, les annotations et les informations de l'IA seront supprimés.",
          cancel: "Annuler",
          delete: "Supprimer",
          deleting: "Suppression...",
          aiInsight: "Aperçu de l'IA",
          summariesGenerated:
            "Résumés générés à partir du contenu enrichi du document.",
          notProcessed:
            "Ce document n'a pas encore été traité par l'assistant.",
          tokensProcessedLabel: "Jetons traités : {count}",
          processingHistory: "Historique du traitement",
          queueAttempts:
            "Tentatives de file d'attente, relances et informations d'erreur.",
          noJobs: "Aucune tâche n'a encore été enregistrée pour ce document.",
          queued: "En file d'attente",
          status: "Statut",
          attempts: "Tentatives",
          completed: "Terminé",
          error: "Erreur",
          extractedEntities: "Entités extraites",
          structuredValues: "Valeurs structurées capturées lors de l'analyse.",
          noEntities: "Aucune entité structurée n'a été extraite.",
          type: "Type",
          value: "Valeur",
          confidence: "Confiance",
          revisionHistory: "Historique des révisions",
          loggedActions:
            "Actions enregistrées et événements de version pour ce document.",
          exportAudit: "Exporter l'audit (CSV)",
          noRevisions: "Aucun événement de révision enregistré pour le moment.",
        },
      },
      assistant: {
        breadcrumb: "Assistant",
        heroTitle: "AI Assistant Workspace",
        heroDescription:
          "Continue conversations, tap quick prompts, and stream real-time AI responses with intelligent context awareness.",
        sidebar: {
          title: "Conversations",
          description: "Jump back into a previous thread or start fresh.",
          newChatAria: "Start a new chat",
          empty:
            "No conversations yet. Start a new chat to begin your AI-powered journey.",
        },
        header: {
          newConversation: "New Conversation",
          updatedAgo: "Updated {distance}",
          readyFirstMessage: "Ready for your first message",
          messagesCount: "{count} messages",
        },
        input: {
          placeholder:
            "Ask the assistant for summaries, next steps, or follow-ups…",
        },
        toasts: {
          sendFailed: "Failed to send message. Please try again.",
          selectConversation: "Select a conversation before sending a message.",
          waitStreaming: "Please wait for the current response to finish.",
        },
        stats: {
          online: "Online & Ready",
          idle: "Idle",
          prompts: "Prompts",
          responses: "Responses",
          thisWeek: "this week",
          flagged: "Flagged",
          biomarkers: "biomarkers",
          latestDoc: "Latest doc:",
          untitled: "Untitled",
          nextEvent: "Next event:",
          onDate: "on",
        },
        empty: {
          title: "Start Your Conversation",
          description:
            "Ask about your documents, prepare for upcoming visits, or request support team-ready summaries. Your AI assistant is here to help you every step of the way.",
          features: {
            documentAnalysis: "Document Analysis",
            visitPreparation: "Visit Preparation",
            healthSummaries: "Health Summaries",
            biomarkerInsights: "Biomarker Insights",
          },
        },
      },
      messages: {
        breadcrumb: "Messages",
        pageTitle: "Secure Messaging",
        pageDescriptionPatient: "Communicate securely with your support team.",
        pageDescriptionCaregiver: "Communicate securely with your patients.",
        threadsTitle: "Conversations",
        emptyThreads: {
          title: "No conversations yet",
          descriptionPatient:
            "Start by inviting a support team member to your care circle.",
          descriptionCaregiver:
            "Wait for a patient to invite you to their support team.",
        },
        selectThread: {
          title: "Select a conversation",
          description: "Choose a conversation from the list to view messages.",
        },
        threadItem: {
          noMessages: "No messages yet",
        },
        input: {
          label: "Type your message",
          placeholder: "Type your message... (Cmd/Ctrl + Enter to send)",
          shortcutHint: "Press Cmd/Ctrl + Enter to send",
          sendAria: "Send message",
        },
        toasts: {
          sent: "Message sent",
          sentLive: "Message sent successfully",
          sendFailed: "Failed to send message",
        },
      },
      caregivers: {
        breadcrumb: "Support Team",
        pageTitle: "My Support Team",
        pageDescriptionTemplate:
          "{name}, invite family members or friends to access your health data securely. You control who sees what and can revoke access anytime.",
        invite: {
          title: "Invite a Support Team Member",
          description:
            "Send an invitation email. They'll need to create an account or sign in to accept.",
          form: {
            emailLabel: "Email",
            emailPlaceholder: "support@example.com",
            relationshipLabel: "Relationship (optional)",
            relationshipPlaceholder: "Mom, spouse, friend…",
            sendButton: "Send Invitation",
          },
        },
        empty: {
          title: "No support team members yet",
          description:
            "Invite someone to support you by sharing your health data securely.",
        },
        active: {
          title: "Active Support Team ({count})",
          description:
            "These support team members have accepted and can access your data.",
        },
        pending: {
          title: "Pending Invitations ({count})",
          description:
            "Waiting for support team members to accept their invitations.",
        },
        revoked: {
          title: "Revoked Access ({count})",
          description: "These support team members no longer have access.",
        },
        card: {
          access: {
            canEditTitle: "Can edit data",
            canEditDescription: "This member can add or modify your data.",
            viewOnlyTitle: "View-only access",
            viewOnlyDescription:
              "This member can view updates but can’t edit them.",
            editToggleLabel: "Edit rights",
            editToggleAriaEnable: "Enable edit rights for {name}",
            editToggleAriaDisable: "Disable edit rights for {name}",
          },
          meta: {
            invited: "Invited {time}",
            accepted: "Accepted {time}",
            revoked: "Revoked {time}",
          },
          revokeButton: "Revoke Access",
          sendingInvitation: "Sending invitation...",
          pending: "pending",
          status: {
            pending: "Pending",
            accepted: "Accepted",
            revoked: "Revoked",
          },
        },
        toasts: {
          inviteSent: "Invitation sent",
          accessRevoked: "Access revoked",
          permissionsUpdated: "Support team permissions updated",
        },
      },
      patients: {
        breadcrumb: "My Patients",
        pageTitle: "My Patients",
        pageDescriptionTemplate:
          "{name}, you have secure access to the health data of patients who have invited you. You can view their health records and communicate via secure messaging.",
        empty: {
          title: "No patients yet",
          description:
            "Wait for a patient to invite you to their support team. Once they accept, you'll see them here.",
        },
        active: {
          title: "Active Patients ({count})",
          description:
            "You have access to these patients' health data and messaging.",
        },
        pending: {
          title: "Pending Invitations ({count})",
          description:
            "These patients have invited you but you haven't accepted yet.",
        },
        card: {
          relationshipPrefix: "Relationship: {relationship}",
          status: {
            pending: "Pending",
            accepted: "Accepted",
            revoked: "Revoked",
          },
          meta: { invited: "Invited {time}", accepted: "Accepted {time}" },
          actions: {
            message: "Message",
            acceptInvitation: "Accept Invitation",
          },
          pending: "pending",
        },
      },
      timeline: {
        breadcrumb: "Timeline",
        pageTitle: "Your Health Timeline",
        pageDescription:
          "A chronological view of your health journey, including key events, documents, and milestones.",
        dateRange: {
          all: "Toute la période",
          last3m: "3 derniers mois",
          last6m: "6 derniers mois",
          last1y: "Dernière année",
        },
        dateAgo: {
          today: "Aujourd'hui",
          daysAgoTemplate: "il y a {count} jours",
        },
        moreEventsTemplate: "+{count} événements de plus",
        eventTypes: {
          milestone: "Jalon",
          document: "Document",
          biomarker: "Biomarqueur",
          appointment: "Rendez-vous",
          treatment: "Traitement",
          alert: "Alerte",
          medication: "Médication",
          diagnosis: "Diagnostic",
          test: "Analyse",
          scan: "Imagerie",
          consultation: "Consultation",
          surgery: "Chirurgie",
        },
        status: {
          completed: "Terminé",
          pending: "En attente",
          cancelled: "Annulé",
          upcoming: "À venir",
        },
        severity: {
          low: "Faible",
          medium: "Modérée",
          high: "Élevée",
        },
        filters: {
          label: "Zeitleisten-Ereignisse filtern",
          placeholder: "Nach Ereignistyp filtern",
          allEvents: "Alle Ereignisse",
        },
        views: { enhanced: "Enhanced View", classic: "Classic View" },
        showingCount: "Showing {filtered} of {total} events.",
        actions: { print: "Print Timeline", exportCsv: "Export CSV" },
        empty:
          "No events match this filter. Your timeline will build automatically as you add documents and other health information.",
        group: { unscheduled: "Unscheduled" },
        event: { sourceLinked: "Source: Linked Document" },
        csv: {
          headers: {
            date: "Date",
            type: "Type",
            title: "Title",
            description: "Description",
            documentId: "Document ID",
            status: "Statut",
          },
        },
      },
      selfReports: {
        breadcrumb: "Self reports",
        pageTitle: "Self-reported notes",
        pageDescription:
          "Daily symptoms, wellbeing updates, and patient-entered notes.",
        filter: {
          label: "Selbstberichte filtern",
          placeholder: "Nach Kategorie filtern",
          all: "Alle Kategorien",
        },
        empty:
          "No self reports available for this filter. Add a new note to keep the assistant in the loop.",
        list: { symptom: "Symptom: {value}", severity: "Severity: {value}" },
        dialog: {
          trigger: "Add note",
          title: "Add self report",
          description:
            "Log a quick update so the assistant and your care team can monitor trends between visits.",
          form: {
            categoryLabel: "Category",
            categoryPlaceholder: "e.g. symptom, mood",
            categorySuggestionsLabel: "Suggested categories",
            categorySuggestions: {
              symptom: "Symptom",
              mood: "Mood",
              medication: "Medication",
              treatment: "Treatment",
              sleep: "Sleep",
              energy: "Energy",
            },
            recordedLabel: "Recorded on",
            symptomLabel: "Symptom (optional)",
            symptomPlaceholder: "What changed?",
            severityLabel: "Severity",
            severityPlaceholder: "Select severity",
            notesLabel: "Notes",
            notesPlaceholder:
              "Share what you noticed, how you feel, or anything worth flagging.",
            saveButton: "Save note",
            saving: "Saving...",
            cancel: "Cancel",
          },
        },
        toasts: {
          saved: "Self report captured.",
          saveError: "We couldn't save that note. Please try again.",
          invalid: "Check the highlighted fields and try again.",
        },
      },
      trials: {
        breadcrumb: "Trials",
        pageTitle: "Clinical Trial Discovery",
        pageDescriptionTemplate:
          "{name}, these matches blend Polaris recommendations with deep research. Walk through eligibility, apply filters, and create a summary you can share confidently.",
        empty: {
          title: "Finding Your Trial Matches",
          description:
            "As Polaris analyzes your health records, potential clinical trials that match your unique profile will appear here.",
          ctaLabel: "Return to documents",
        },
        wizard: {
          eligibility: {
            title: "Assess Eligibility",
            description:
              "Review your top matches and see how your profile aligns.",
          },
          filters: {
            title: "Filter & Shortlist",
            description:
              "Use filters like location and trial phase to narrow your list.",
          },
          share: {
            title: "Share Summary",
            description:
              "Generate a shareable summary for your doctor or support team.",
          },
        },
        hero: {
          title: "Clinical Trial Discovery Wizard",
          descriptionTemplate:
            "{name}, these matches blend Polaris recommendations with deep research. Walk through eligibility, apply filters, and create a summary you can share confidently.",
        },
        eligibility: {
          headerTitle: "Your Top Matches",
          headerDescriptionTemplate:
            "Polaris analyzed {total} trials and highlighted these strong matches based on your unique health profile.",
          continueToFilters: "Continue to filters",
          labels: {
            location: "Location",
            score: "Score",
            matchedCriteria: "Matched criteria",
            noCriteria: "No criteria listed",
            nextSteps: "Next Steps / Missing Info",
            nothingOutstanding: "Nothing outstanding",
            matchedOn: "Matched {time}",
          },
          infoTitle: "How Polaris Scores Your Matches",
          infoDescription:
            "Our scoring considers your biomarkers, condition stage, prior therapies, and location. Trials with a high score are often a strong fit and may require only a few more details to confirm eligibility.",
          badge: {
            recommendation: "Polaris recommendation",
            research: "Deep research",
          },
          statusUnknown: "Status unknown",
        },
        filters: {
          headerTitle: "Filter & Shortlist",
          subtextTemplate:
            "Showing {shown} of {total} matches. Select trials you want to include in your shareable summary.",
          actions: {
            selectAllFiltered: "Select All Filtered",
            clearSelection: "Clear selection",
            continueToShare: "Continue to share",
          },
          groups: {
            location: "Location",
            decision: "Decision",
            status: "Status",
            all: "All",
          },
          card: {
            sourceRecommendation: "Recommendation",
            sourceResearch: "Deep research",
            statusUnknown: "Status unknown",
            phasePrefix: "Phase {phase}",
            remote: "Remote",
            scoreLabel: "Score {score}",
            includeInSummary: "Include in summary",
            selected: "Selected",
            addToSummary: "Add to summary",
          },
          empty:
            "No trials match the current filters. Try broadening the criteria.",
        },
        share: {
          headerTitle: "Shareable Summary",
          headerDescription:
            "Select which trials to highlight and generate a clipboard-ready briefing for support team members or clinicians.",
          actions: {
            back: "Back",
            preparing: "Preparing…",
            copySummary: "Copy summary ({count})",
          },
          info: {
            title: "Why Share This Summary?",
            description:
              "This summary bundles trial highlights, eligibility scores, and key details so your care team can act quickly. You can also give this summary to the Polaris Assistant to get help with next steps.",
            openAssistant: "Open assistant workspace",
          },
          selectedTrials: "Selected trials",
          adjustFilters:
            "Adjust filters to see trials you can include in the summary.",
          summaryPreview: "Summary preview",
          readyBadge: "Ready to share",
          placeholder:
            'Select trials and choose "Copy summary" to generate a shareable briefing.',
          toasts: {
            copied: "Summary copied to clipboard.",
            readyTitle: "Summary ready",
            readyDescription: "Copy manually from the preview below.",
            selectAtLeastOne: "Select at least one trial to include.",
          },
        },
        detailModal: {
          title: "Trial Details",
          viewOnCtGov: "View on ClinicalTrials.gov",
          close: "Close",
          sections: {
            overview: "Overview",
            eligibility: "Eligibility Assessment",
            criteria: "Matched Criteria",
            missingInfo: "Missing Information",
          },
          labels: {
            nctId: "NCT ID",
            title: "Title",
            status: "Status",
            phase: "Phase",
            location: "Location",
            sponsor: "Sponsor",
            decision: "Decision",
            rationale: "Rationale",
            matchLevel: "Match Level",
            score: "Score",
            matchedOn: "Matched on",
            source: "Source",
            none: "None",
            notSpecified: "Not specified",
          },
        },
      },
      deepSearch: {
        breadcrumb: "Recherche approfondie",
        pageTitle: "Recherche approfondie",
        pageDescription:
          "Exécutez un flux de travail itératif Gemini + Google Search pour découvrir de nouvelles options de traitement, des preuves cliniques et des citations adaptées à votre profil.",
        newSearch: {
          label: "Que devons-nous rechercher ?",
          title: "Lancer une nouvelle recherche",
          description:
            "Décrivez la question clinique ou la décision que vous explorez.",
          placeholder:
            "Exemple : Enquêter sur les thérapies ciblées et les stratégies de combinaison pour le cancer du sein métastatique ER+/HER2- après progression sous CDK4/6.",
          button: "Lancer la recherche approfondie",
          buttonLoading: "Lancement de la recherche approfondie…",
          helper:
            "Nous effectuerons une recherche approfondie Gemini en 3 tours avec Google Search : commencer large, approfondir les pistes prometteuses, puis valider avec des études de cas et des essais.",
          badges: {
            geminiWithSearch: "Gemini 3.0 + Google Search",
            rounds: "Tours : 3",
            references:
              "Références : citations en ligne + sources sélectionnées",
          },
          toastSuccess:
            "Recherche approfondie mise en file d'attente. Nous vous informerons lorsqu'elle sera terminée.",
          toastError:
            "Impossible de lancer la recherche approfondie. Veuillez réessayer.",
        },
        previousSearches: {
          title: "Recherches précédentes",
          description:
            "Sélectionnez un rapport pour voir les résultats complets, la répartition par tour et les références.",
          empty:
            "Aucune recherche pour le moment. Lancez votre première recherche approfondie ci-dessus.",
        },
        reportViewer: {
          disclaimer:
            "La recherche approfondie effectue actuellement trois tours de recherche automatisés. Les résultats ne remplacent pas un avis médical.",
          emptyTitle: "Rapport de recherche approfondie",
          emptyDescription:
            "Sélectionnez une recherche précédente pour consulter les résultats.",
          emptyHelper:
            "Lancez une nouvelle recherche approfondie pour générer un rapport de recherche personnalisé avec citations en ligne.",
          headerTitle: "Recherche approfondie Gemini",
          status: {
            completed: "Terminé",
            failed: "Échec",
            researching: "Recherche en cours",
            queued: "En file d'attente",
            round1: "Tour 1 : Analyse du paysage (large)",
            round2: "Tour 2 : Approfondissement",
            round3: "Tour 3 : Validation",
            generating: "Génération du rapport final…",
          },
          progressLabel: "Progression du tour",
          patientContext: {
            title: "Contexte du patient",
            description:
              "Instantané + biomarqueurs partagés avec l'assistant de recherche.",
            contextTitle: "Instantané du contexte",
            contextEmpty: "Aucun instantané de contexte disponible.",
            biomarkerTitle: "Résumé des biomarqueurs",
            biomarkerEmpty: "Aucune donnée de biomarqueur fournie.",
          },
          rounds: {
            title: "Tours de recherche",
            description:
              "Chaque tour s'appuie sur le précédent pour faire remonter des preuves de meilleure qualité.",
            awaitingFirst: "En attente des résultats du premier tour…",
            queuedTemplate: "{count} tour(s) encore en file d'attente.",
            badgeTemplate: "Tour {n}",
            inProgress: "En cours",
            toggleDetails: "Basculer les détails du tour",
            queryPrefix: "Requête :",
            keyFindings: "Constats clés",
            recommendationsTitle: "Prochaines étapes suggérées",
          },
          mainReport: {
            title: "Rapport principal",
            description:
              "Export Markdown généré après la fin de tous les tours. Inclut des citations en ligne.",
            pending:
              "Le rapport final apparaîtra une fois que tous les tours seront terminés.",
          },
          references: {
            title: "Références",
            description:
              "Les citations en ligne renvoient à la liste des sources ci-dessous.",
          },
        },
        reportCard: {
          status: {
            queued: "En file d'attente",
            processing: "Traitement en cours",
            completed: "Terminé",
            failed: "Échec",
          },
          inProgress: "En cours",
          citationsLabel: "citations",
          readyLabel: "Rapport prêt",
          roundProgressTemplate: "Progression du tour {done} / {total}",
        },
        citations: {
          empty:
            "Les citations apparaîtront ici une fois qu'au moins un tour sera terminé.",
          viewSource: "Voir la source",
          publishedPrefix: "Publié ",
          accessedPrefix: "Consulté ",
        },
      },
      guidelines: {
        breadcrumb: "Lignes directrices",
        pageTitle: "Analyse des lignes directrices",
        pageDescription:
          "Polaris traduit les lignes directrices cliniques établies (provenant de sources comme le NCCN) en tableaux de bord exploitables. Cela vous aide à voir comment votre plan de soins s'aligne et où vous pourriez avoir besoin de faire un suivi avec votre médecin.",
        empty: {
          title: "Analyse des lignes directrices en cours",
          description:
            "Nous comparons automatiquement vos thérapies documentées aux parcours NCCN dès que de nouveaux documents terminent leur traitement. Le téléchargement de dossiers supplémentaires affine les tableaux de bord.",
          cta: "Ouvrir les documents",
        },
        secondOpinion: {
          title: "Deuxième avis IA",
          form: {
            placeholder: "Optionnel : listez vos questions ou préoccupations",
            generate: "Générer un deuxième avis",
            generating: "Génération du deuxième avis…",
          },
          toasts: {
            draftedTitle: "Deuxième avis prêt",
            draftedDescription:
              "Un résumé orienté clinique a été ajouté pour ces recommandations.",
            errorTitle: "Impossible de générer le deuxième avis",
            errorDescription: "Veuillez réessayer dans une minute.",
          },
          display: {
            draftedAtTemplate: "Rédigé {time}",
            recently: "récemment",
            clinicianOverview: "Aperçu clinique",
            keyFindings: "Constats clés",
            concerns: "Points d'inquiétude",
            recommendedActions: "Actions recommandées",
            questionsForOncologist: "Questions pour l'oncologue",
            promptedWithPrefix: "Demandé avec :",
          },
        },
        header: {
          badgePending: "aperçu en attente",
          updated: "Mis à jour {time}",
          ringAverageLabel: "Alignement moyen",
          ringAverageCaption: "Score moyen pour tous : {avg}/100",
          aligned: "aligné",
          partial: "progrès partiel",
          needsAttention: "nécessite attention",
        },
        howItWorks: {
          title: "Comment fonctionne cette analyse",
          description:
            "Nous comparons vos thérapies documentées, biomarqueurs et plans de suivi par rapport au parcours clinique établi pour votre condition. Les tableaux de bord mettent en évidence ce qui est sur la bonne voie, ce qui est partiellement terminé, et quelles parties de la ligne directrice peuvent nécessiter une discussion avec votre médecin.",
          badges: {
            nccn: "Référencé NCCN",
            sourced: "Source documentaire",
            readyToShare: "Prêt à partager",
          },
          actions: {
            askAssistant: "Demander à l'assistant",
            askAssistantToastTitle: "Assistant prêt",
            askAssistantToastDesc:
              "Indiquez à l'assistant quelle ligne directrice approfondir et il rédigera des points de discussion.",
            reviewDocuments: "Examiner les documents sources",
            restart: "Redémarrer l'analyse des lignes directrices",
            restartPending: "Redémarrage...",
            restartToastTitle: "Redémarrage demandé",
            restartToastDescription:
              "Nous reconstruisons les tableaux de bord NCCN. Actualisez cette page dans un instant pour voir les résultats mis à jour.",
            restartToastErrorTitle: "Échec du redémarrage",
            restartToastErrorDescription:
              "Nous n'avons pas pu redémarrer l'analyse des lignes directrices. Réessayez dans une minute ou contactez le support.",
            analyzeToastTitle: "Analyse des lignes directrices démarrée",
            analyzeToastDescription:
              "Reconstruction de l'alignement NCCN en cours. Actualisez bientôt.",
            analyzeToastErrorTitle: "Impossible de démarrer l'analyse",
            analyzeToastErrorDescription: "Réessayez ou contactez le support.",
          },
        },
        card: {
          alignmentLabel: "Alignement aux lignes directrices",
          updated: "Mis à jour {time}",
          noSummary: "Aucun résumé disponible.",
          sections: {
            summary: "Résumé",
            recommendations: "Recommandations",
            gaps: "Lacunes à combler",
            education: "Éducation",
          },
          statusPending: "statut en attente",
          status: {
            analysisFailed: "Échec de l'analyse",
            initializing: "Initialisation...",
            loadingContext: "Chargement du contexte patient...",
            analyzingCompliance: "Analyse de la conformité...",
            pending: "En attente...",
          },
          alignmentScore: "Score d'alignement : {score} / 100",
        },
      },
      marketplace: {
        breadcrumb: "Data marketplace",
        pageTitle: "Data contribution marketplace",
        pageDescriptionTemplate:
          "{name}, Polaris lets you opt into research on your terms. Review campaigns, control consent, and track payouts in one place.",
        empty: {
          title: "No contribution campaigns available",
          description:
            "You’ll see eligible research campaigns here once Polaris has enough structured data to match you.",
          cta: "Review documents",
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
            "Nightly automation compares cohort filters against your latest records. Review the matches below before granting consent.",
          empty:
            "No cohort matches yet. Upload new records or check back after the next refresh.",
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
            title: "Reward ledger",
            empty:
              "No payouts recorded yet. As batches reconcile, entries will appear here.",
            table: {
              amount: "Amount",
              type: "Type",
              status: "Status",
              notes: "Notes",
            },
          },
          exports: {
            title: "Transparency timeline",
            empty:
              "No exports have been performed yet. Once data is shared, you’ll see records with payment references.",
            table: {
              exported: "Exported",
              dataTypes: "Data types",
              records: "Records",
              paymentStatus: "Payment status",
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
        breadcrumb: "Biomarkers",
        pageTitle: "Biomarker Tracking",
        pageDescription:
          "Track your lab results over time, see how they compare to reference ranges, and get AI-powered alerts on important changes.",
        header: {
          showingTemplate:
            "Showing {biomarkers} biomarker(s) · {readings} total readings · {flagged} outside range",
          toggleAll: "Alle anzeigen",
          toggleFlaggedOnly: "Nur außerhalb des Bereichs",
        },
        empty:
          "No results for this filter. Add your first lab result to start tracking your trends.",
        table: {
          biomarker: "Biomarker",
          trend: "Trend",
          latestValue: "Latest value",
          referenceRange: "Reference range",
          date: "Date",
          status: "Status",
        },
        card: {
          readingsCount: "{count} reading(s)",
          trendAria: "Biomarker trend for {biomarker}",
          latestValue: "Latest value",
          referenceRange: "Reference range",
          date: "Date",
          status: "Status",
        },
        status: {
          noRange: "No Range Set",
          noRangeHelper: "Reference range not provided",
          above: "Above range",
          aboveHelper: "Target ≤ {max}",
          below: "Below range",
          belowHelper: "Target ≥ {min}",
          within: "Within range",
          withinHelper: "On target",
        },
        dialog: {
          trigger: "Add reading",
          title: "Add biomarker reading",
          description:
            "Log a new lab result to keep your trends up-to-date and get immediate feedback on how it compares to reference ranges.",
          form: {
            biomarkerLabel: "Biomarker",
            biomarkerPlaceholder: "e.g. CA-125",
            valueLabel: "Value",
            unitLabel: "Unit",
            unitPlaceholder: "mg/dL",
            refMinLabel: "Reference Range (Min)",
            refMaxLabel: "Reference Range (Max)",
            optionalPlaceholder: "Optional",
            observedLabel: "Observed on",
            saveButton: "Save reading",
            saving: "Saving...",
            cancel: "Cancel",
          },
        },
        toasts: {
          saved: "Biomarker reading saved.",
          saveError: "We couldn't save that biomarker reading. Try again.",
          invalid: "Please review the highlighted fields.",
        },
      },

      settings: {
        menu: {
          account: "Account",
          appearance: "Appearance",
          connections: "Connections",
          notifications: "Notifications",
          sessions: "Sessions",
          password: "Password",
        },
        pages: {
          account: {
            title: "Account",
            avatar: "Avatar",
            clickToChange: "Click avatar to change profile picture.",
            nameEmail: "Name & Email address",
            currentSignIn: "Current sign in",
            signedInAs: "You are signed in as {email}",
            deleteAccount: "Delete account",
            deleteDescription: "Permanently delete your account.",
          },
          appearance: {
            title: "Appearance",
            description:
              "Customize the appearance of the app. Automatically switch between day and night themes.",
          },
          connections: {
            title: "Connections",
            description:
              "You can connect your account to third-party services below.",
          },
          notifications: {
            title: "Notifications",
            description:
              "Choose how Polaris should remind you about care updates.",
            form: {
              cardTitle: "Reminder preferences",
              cardDescription:
                "Configure cadence, delivery channels, and reminder times.",
              enableLabel: "Enable reminders",
              enableDescription:
                "Reminders include daily digests of documents, AI summaries, and trial matches.",
              cadenceLabel: "Cadence",
              sendTimeLabel: "Reminder time (UTC)",
              timezoneLabel: "Timezone",
              timezoneFootnote:
                "Timezone selection is stored for future localisation.",
              channelsLabel: "Delivery channels",
              cadenceOptions: {
                daily: "Daily",
                weekly: "Weekly",
                monthly: "Monthly",
              },
              channelNames: { email: "Email", sms: "SMS", push: "Push" },
              save: "Save preferences",
              saving: "Saving...",
            },
            upcoming: {
              title: "Upcoming schedule",
              description: "Track the next planned send and recent deliveries.",
              nextReminder: "Next reminder",
              disabled: "Reminders are currently disabled.",
              recentTitle: "Recent deliveries",
              recentEmpty: "No reminder deliveries recorded yet.",
            },
            components: {
              stats: {
                errorTitle: "Erreur",
                errorDescription:
                  "Impossible de charger les statistiques des notifications.",
                cards: {
                  totalTitle: "Total envoyés",
                  totalSubtitle: "Notifications e-mail depuis le début",
                  deliveredTitle: "Livrées",
                  deliveredSubtitle: "Taux de réussite {rate} %",
                  failedTitle: "Échecs",
                  failedSubtitle: "Taux d'échec {rate} %",
                  pendingTitle: "En attente",
                  pendingSubtitle: "En attente de distribution",
                },
                activity: {
                  title: "Activité récente",
                  description:
                    "Activité des notifications e‑mail sur les 7 derniers jours",
                  legendDaily: "Activité quotidienne",
                  legendSent: "Envoyées",
                  legendFailed: "Échecs",
                  emptyTitle: "Aucune activité récente",
                  emptySubtitle:
                    "Vos activités de notification apparaîtront ici",
                },
                quick: {
                  title: "Indicateurs de performance",
                  description:
                    "Indicateurs de performance de la distribution e‑mail",
                  successRate: "Taux de distribution",
                  avgDaily: "Moyenne quotidienne",
                  perDaySuffix: "/jour",
                  systemHealth: "État du système",
                  healthGood: "Bon",
                  healthNeedsAttention: "À surveiller",
                },
              },
              history: {
                errorTitle: "Erreur",
                errorDescription:
                  "Impossible de charger l'historique des notifications.",
                headerTitle: "Historique des e‑mails",
                headerDescription:
                  "Consultez l'historique de vos notifications e‑mail et leur statut de distribution",
                totalTemplate: "{count} notifications au total",
                searchPlaceholder: "Rechercher des notifications…",
                statusPlaceholder: "Filtrer par statut",
                filterAll: "Tous les statuts",
                filterSent: "Envoyées",
                filterFailed: "Échecs",
                filterPending: "En attente",
                filterCancelled: "Annulées",
                emptyTitle: "Aucune notification trouvée",
                emptyAdjustFilters: "Essayez de modifier vos filtres",
                emptyWillAppear:
                  "Vos notifications e‑mail apparaîtront ici une fois envoyées",
                loadMore: "Charger plus (bientôt)",
                item: {
                  toPrefix: "À : ",
                  sentTemplate: "Envoyé le {date}",
                  createdTemplate: "Créé le {date}",
                  showMore: "Afficher plus",
                  showLess: "Réduire",
                  idLabel: "ID de notification :",
                  errorLabel: "Erreur :",
                  templateLabel: "Modèle :",
                },
              },
            },
          },
          email: {
            title: "Email Notifications",
            description:
              "Manage your email notification preferences and subscription.",
            cardTitle: "Email Settings",
            cardDescription:
              "Configure how and when you receive email notifications.",
            save: "Save Preferences",
            saving: "Saving...",
            enableLabel: "Enable Email Notifications",
            enableDescription: "Receive email notifications from Polaris",
            frequencyLabel: "Notification Frequency",
            frequencyHelp: "Choose how often you want to receive notifications",
            digestTimeLabel: "Digest Time",
            digestTimeHelp: "What time would you like to receive your digest?",
            categoriesLabel: "Notification Categories",
            categoriesDescription:
              "Choose which types of notifications you want to receive.",
            frequencyOptions: {
              instant: "Immediate",
              daily: "Daily",
              weekly: "Weekly",
              never: "Never",
            },
            categories: {
              appointments: {
                name: "Appointments",
                description:
                  "Receive notifications about upcoming appointments",
              },
              documents: {
                name: "Documents",
                description: "Get notified when new documents are uploaded",
              },
              messages: {
                name: "Messages",
                description: "Alerts for new messages from your care team",
              },
              biomarkers: {
                name: "Biomarkers",
                description: "Notifications for biomarker results and alerts",
              },
              tasks: {
                name: "Tasks & Reminders",
                description: "Reminders for tasks and due dates",
              },
              system: {
                name: "System Notifications",
                description:
                  "Important system updates and account notifications",
              },
              marketing: {
                name: "Marketing & Updates",
                description: "Product updates, tips, and newsletters",
              },
            },
          },
          password: {
            title: "Password",
            changeTitle: "Change your password",
            changeDescription:
              "If you have already set your password, you can update it here. If you have forgotten your password, please reset it below.",
            resetTitle: "Reset your password",
            resetDescription:
              "If you have forgotten your password, you can reset it here. Alternatively, if have signed up via Github / Google and more, you can set your password here too.",
            resetCta: "Reset password ↗",
          },
          sessions: {
            title: "Sessions",
            description:
              "If necessary, you can sign out of all other browser sessions. Some of your recent sessions are listed below, but this list may not be complete. If you think your account has been compromised, you should also update your password.",
          },
        },
      },
    },
  },
  de: {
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
    },
    dashboard: {
      title: "Dashboard",
      uploadDocument: "Dokument hochladen",
      reviewTimeline: "Zeitleiste überprüfen",
      inviteSupportTeam: "Support-Teammitglied einladen",
      getSecondOpinion: "Zweitmeinung einholen",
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
        pendingReviews: "Ausstehende Überprüfungen",
        document: "Dokument",
        documents: "Dokumente",
        upcomingEvents: "Anstehende Termine",
        none: "Keine",
        assistantStatus: "Assistentenstatus",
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
        selfReportedNotesDescription:
          "Ihre letzten Symptomeinträge und Notizen.",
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
      },
      assistant: {
        breadcrumb: "Assistant",
        heroTitle: "AI Assistant Workspace",
        heroDescription:
          "Continue conversations, tap quick prompts, and stream real-time AI responses with intelligent context awareness.",
        sidebar: {
          title: "Conversations",
          description: "Jump back into a previous thread or start fresh.",
          newChatAria: "Start a new chat",
          empty:
            "No conversations yet. Start a new chat to begin your AI-powered journey.",
        },
        header: {
          newConversation: "New Conversation",
          updatedAgo: "Updated {distance}",
          readyFirstMessage: "Ready for your first message",
          messagesCount: "{count} messages",
        },
        input: {
          placeholder:
            "Ask the assistant for summaries, next steps, or follow-ups…",
        },
        toasts: {
          sendFailed: "Failed to send message. Please try again.",
          selectConversation: "Select a conversation before sending a message.",
          waitStreaming: "Please wait for the current response to finish.",
        },
        stats: {
          online: "Online & Ready",
          idle: "Idle",
          prompts: "Prompts",
          responses: "Responses",
          thisWeek: "this week",
          flagged: "Flagged",
          biomarkers: "biomarkers",
          latestDoc: "Latest doc:",
          untitled: "Untitled",
          nextEvent: "Next event:",
          onDate: "on",
        },
        empty: {
          title: "Start Your Conversation",
          description:
            "Ask about your documents, prepare for upcoming visits, or request support team-ready summaries. Your AI assistant is here to help you every step of the way.",
          features: {
            documentAnalysis: "Document Analysis",
            visitPreparation: "Visit Preparation",
            healthSummaries: "Health Summaries",
            biomarkerInsights: "Biomarker Insights",
          },
        },
      },
      messages: {
        breadcrumb: "Messages",
        pageTitle: "Secure Messaging",
        pageDescriptionPatient: "Communicate securely with your support team.",
        pageDescriptionCaregiver: "Communicate securely with your patients.",
        threadsTitle: "Conversations",
        emptyThreads: {
          title: "No conversations yet",
          descriptionPatient:
            "Start by inviting a support team member to your care circle.",
          descriptionCaregiver:
            "Wait for a patient to invite you to their support team.",
        },
        selectThread: {
          title: "Select a conversation",
          description: "Choose a conversation from the list to view messages.",
        },
        threadItem: {
          noMessages: "No messages yet",
        },
        input: {
          label: "Type your message",
          placeholder: "Type your message... (Cmd/Ctrl + Enter to send)",
          shortcutHint: "Press Cmd/Ctrl + Enter to send",
          sendAria: "Send message",
        },
        toasts: {
          sent: "Message sent",
          sentLive: "Message sent successfully",
          sendFailed: "Failed to send message",
        },
      },
      caregivers: {
        breadcrumb: "Support Team",
        pageTitle: "My Support Team",
        pageDescriptionTemplate:
          "{name}, invite family members or friends to access your health data securely. You control who sees what and can revoke access anytime.",
        invite: {
          title: "Invite a Support Team Member",
          description:
            "Send an invitation email. They'll need to create an account or sign in to accept.",
          form: {
            emailLabel: "Email",
            emailPlaceholder: "support@example.com",
            relationshipLabel: "Relationship (optional)",
            relationshipPlaceholder: "Mom, spouse, friend…",
            sendButton: "Send Invitation",
          },
        },
        empty: {
          title: "No support team members yet",
          description:
            "Invite someone to support you by sharing your health data securely.",
        },
        active: {
          title: "Active Support Team ({count})",
          description:
            "These support team members have accepted and can access your data.",
        },
        pending: {
          title: "Pending Invitations ({count})",
          description:
            "Waiting for support team members to accept their invitations.",
        },
        revoked: {
          title: "Revoked Access ({count})",
          description: "These support team members no longer have access.",
        },
        card: {
          access: {
            canEditTitle: "Can edit data",
            canEditDescription: "This member can add or modify your data.",
            viewOnlyTitle: "View-only access",
            viewOnlyDescription:
              "This member can view updates but can’t edit them.",
            editToggleLabel: "Edit rights",
            editToggleAriaEnable: "Enable edit rights for {name}",
            editToggleAriaDisable: "Disable edit rights for {name}",
          },
          meta: {
            invited: "Invited {time}",
            accepted: "Accepted {time}",
            revoked: "Revoked {time}",
          },
          revokeButton: "Revoke Access",
          sendingInvitation: "Sending invitation...",
          pending: "pending",
          status: {
            pending: "Pending",
            accepted: "Accepted",
            revoked: "Revoked",
          },
        },
        toasts: {
          inviteSent: "Invitation sent",
          accessRevoked: "Access revoked",
          permissionsUpdated: "Support team permissions updated",
        },
      },
      patients: {
        breadcrumb: "My Patients",
        pageTitle: "My Patients",
        pageDescriptionTemplate:
          "{name}, you have secure access to the health data of patients who have invited you. You can view their health records and communicate via secure messaging.",
        empty: {
          title: "No patients yet",
          description:
            "Wait for a patient to invite you to their support team. Once they accept, you'll see them here.",
        },
        active: {
          title: "Active Patients ({count})",
          description:
            "You have access to these patients' health data and messaging.",
        },
        pending: {
          title: "Pending Invitations ({count})",
          description:
            "These patients have invited you but you haven't accepted yet.",
        },
        card: {
          relationshipPrefix: "Relationship: {relationship}",
          status: {
            pending: "Pending",
            accepted: "Accepted",
            revoked: "Revoked",
          },
          meta: { invited: "Invited {time}", accepted: "Accepted {time}" },
          actions: {
            message: "Message",
            acceptInvitation: "Accept Invitation",
          },
          pending: "pending",
        },
      },
      timeline: {
        breadcrumb: "Timeline",
        pageTitle: "Your Health Timeline",
        pageDescription:
          "A chronological view of your health journey, including key events, documents, and milestones.",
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
          alert: "Warnung",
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
          label: "Filter timeline events",
          placeholder: "Filter by event type",
          allEvents: "All events",
        },
        views: { enhanced: "Enhanced View", classic: "Classic View" },
        showingCount: "Showing {filtered} of {total} events.",
        actions: { print: "Print Timeline", exportCsv: "Export CSV" },
        empty:
          "No events match this filter. Your timeline will build automatically as you add documents and other health information.",
        group: { unscheduled: "Unscheduled" },
        event: { sourceLinked: "Source: Linked Document" },
        csv: {
          headers: {
            date: "Date",
            type: "Type",
            title: "Title",
            description: "Description",
            documentId: "Document ID",
          },
        },
      },
      selfReports: {
        breadcrumb: "Self reports",
        pageTitle: "Self-reported notes",
        pageDescription:
          "Daily symptoms, wellbeing updates, and patient-entered notes.",
        filter: {
          label: "自己報告を絞り込む",
          placeholder: "カテゴリで絞り込む",
          all: "すべてのカテゴリ",
        },
        empty:
          "No self reports available for this filter. Add a new note to keep the assistant in the loop.",
        list: { symptom: "Symptom: {value}", severity: "Severity: {value}" },
        dialog: {
          trigger: "Add note",
          title: "Add self report",
          description:
            "Log a quick update so the assistant and your care team can monitor trends between visits.",
          form: {
            categoryLabel: "Category",
            categoryPlaceholder: "e.g. symptom, mood",
            categorySuggestionsLabel: "Suggested categories",
            categorySuggestions: {
              symptom: "Symptom",
              mood: "Mood",
              medication: "Medication",
              treatment: "Treatment",
              sleep: "Sleep",
              energy: "Energy",
            },
            recordedLabel: "Recorded on",
            symptomLabel: "Symptom (optional)",
            symptomPlaceholder: "What changed?",
            severityLabel: "Severity",
            severityPlaceholder: "Select severity",
            notesLabel: "Notes",
            notesPlaceholder:
              "Share what you noticed, how you feel, or anything worth flagging.",
            saveButton: "Save note",
            saving: "Saving...",
            cancel: "Cancel",
          },
        },
        toasts: {
          saved: "Self report captured.",
          saveError: "We couldn't save that note. Please try again.",
          invalid: "Check the highlighted fields and try again.",
        },
      },
      trials: {
        breadcrumb: "Trials",
        pageTitle: "Clinical Trial Discovery",
        pageDescriptionTemplate:
          "{name}, these matches blend Polaris recommendations with deep research. Walk through eligibility, apply filters, and create a summary you can share confidently.",
        empty: {
          title: "Finding Your Trial Matches",
          description:
            "As Polaris analyzes your health records, potential clinical trials that match your unique profile will appear here.",
          ctaLabel: "Return to documents",
        },
        wizard: {
          eligibility: {
            title: "Assess Eligibility",
            description:
              "Review your top matches and see how your profile aligns.",
          },
          filters: {
            title: "Filter & Shortlist",
            description:
              "Use filters like location and trial phase to narrow your list.",
          },
          share: {
            title: "Share Summary",
            description:
              "Generate a shareable summary for your doctor or support team.",
          },
        },
        hero: {
          title: "Clinical Trial Discovery Wizard",
          descriptionTemplate:
            "{name}, these matches blend Polaris recommendations with deep research. Walk through eligibility, apply filters, and create a summary you can share confidently.",
        },
        eligibility: {
          headerTitle: "Your Top Matches",
          headerDescriptionTemplate:
            "Polaris analyzed {total} trials and highlighted these strong matches based on your unique health profile.",
          continueToFilters: "Continue to filters",
          labels: {
            location: "Location",
            score: "Score",
            matchedCriteria: "Matched criteria",
            noCriteria: "No criteria listed",
            nextSteps: "Next Steps / Missing Info",
            nothingOutstanding: "Nothing outstanding",
            matchedOn: "Matched {time}",
          },
          infoTitle: "How Polaris Scores Your Matches",
          infoDescription:
            "Our scoring considers your biomarkers, condition stage, prior therapies, and location. Trials with a high score are often a strong fit and may require only a few more details to confirm eligibility.",
          badge: {
            recommendation: "Polaris recommendation",
            research: "Deep research",
          },
          statusUnknown: "Status unknown",
        },
        filters: {
          headerTitle: "Filter & Shortlist",
          subtextTemplate:
            "Showing {shown} of {total} matches. Select trials you want to include in your shareable summary.",
          actions: {
            selectAllFiltered: "Select All Filtered",
            clearSelection: "Clear selection",
            continueToShare: "Continue to share",
          },
          groups: {
            location: "Location",
            decision: "Decision",
            status: "Status",
            all: "All",
          },
          card: {
            sourceRecommendation: "Recommendation",
            sourceResearch: "Deep research",
            statusUnknown: "Status unknown",
            phasePrefix: "Phase {phase}",
            remote: "Remote",
            scoreLabel: "Score {score}",
            includeInSummary: "Include in summary",
            selected: "Selected",
            addToSummary: "Add to summary",
          },
          empty:
            "No trials match the current filters. Try broadening the criteria.",
        },
        share: {
          headerTitle: "Shareable Summary",
          headerDescription:
            "Select which trials to highlight and generate a clipboard-ready briefing for support team members or clinicians.",
          actions: {
            back: "Back",
            preparing: "Preparing…",
            copySummary: "Copy summary ({count})",
          },
          info: {
            title: "Why Share This Summary?",
            description:
              "This summary bundles trial highlights, eligibility scores, and key details so your care team can act quickly. You can also give this summary to the Polaris Assistant to get help with next steps.",
            openAssistant: "Open assistant workspace",
          },
          selectedTrials: "Selected trials",
          adjustFilters:
            "Adjust filters to see trials you can include in the summary.",
          summaryPreview: "Summary preview",
          readyBadge: "Ready to share",
          placeholder:
            "Select trials and choose “Copy summary” to generate a shareable briefing.",
          toasts: {
            copied: "Summary copied to clipboard.",
            readyTitle: "Summary ready",
            readyDescription: "Copy manually from the preview below.",
            selectAtLeastOne: "Select at least one trial to include.",
          },
        },
        detailModal: {
          title: "Trial Details",
          viewOnCtGov: "View on ClinicalTrials.gov",
          close: "Close",
          sections: {
            overview: "Overview",
            eligibility: "Eligibility Assessment",
            criteria: "Matched Criteria",
            missingInfo: "Missing Information",
          },
          labels: {
            nctId: "NCT ID",
            title: "Title",
            status: "Status",
            phase: "Phase",
            location: "Location",
            sponsor: "Sponsor",
            decision: "Decision",
            rationale: "Rationale",
            matchLevel: "Match Level",
            score: "Score",
            matchedOn: "Matched on",
            source: "Source",
            none: "None",
            notSpecified: "Not specified",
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
          title: "No contribution campaigns available",
          description:
            "You’ll see eligible research campaigns here once Polaris has enough structured data to match you.",
          cta: "Review documents",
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
            "Nightly automation compares cohort filters against your latest records. Review the matches below before granting consent.",
          empty:
            "No cohort matches yet. Upload new records or check back after the next refresh.",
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
            title: "Reward ledger",
            empty:
              "No payouts recorded yet. As batches reconcile, entries will appear here.",
            table: {
              amount: "Amount",
              type: "Type",
              status: "Status",
              notes: "Notes",
            },
          },
          exports: {
            title: "Transparency timeline",
            empty:
              "No exports have been performed yet. Once data is shared, you’ll see records with payment references.",
            table: {
              exported: "Exported",
              dataTypes: "Data types",
              records: "Records",
              paymentStatus: "Payment status",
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
        breadcrumb: "Biomarkers",
        pageTitle: "Biomarker Tracking",
        pageDescription:
          "Track your lab results over time, see how they compare to reference ranges, and get AI-powered alerts on important changes.",
        header: {
          showingTemplate:
            "Showing {biomarkers} biomarker(s) · {readings} total readings · {flagged} outside range",
          toggleAll: "すべて表示",
          toggleFlaggedOnly: "基準範囲外のみ",
        },
        empty:
          "No results for this filter. Add your first lab result to start tracking your trends.",
        table: {
          biomarker: "Biomarker",
          trend: "Trend",
          latestValue: "Latest value",
          referenceRange: "Reference range",
          date: "Date",
          status: "Status",
        },
        card: {
          readingsCount: "{count} reading(s)",
          trendAria: "Biomarker trend for {biomarker}",
          latestValue: "Latest value",
          referenceRange: "Reference range",
          date: "Date",
          status: "Status",
        },
        status: {
          noRange: "No Range Set",
          noRangeHelper: "Reference range not provided",
          above: "Above range",
          aboveHelper: "Target ≤ {max}",
          below: "Below range",
          belowHelper: "Target ≥ {min}",
          within: "Within range",
          withinHelper: "On target",
        },
        dialog: {
          trigger: "Add reading",
          title: "Add biomarker reading",
          description:
            "Log a new lab result to keep your trends up-to-date and get immediate feedback on how it compares to reference ranges.",
          form: {
            biomarkerLabel: "Biomarker",
            biomarkerPlaceholder: "e.g. CA-125",
            valueLabel: "Value",
            unitLabel: "Unit",
            unitPlaceholder: "mg/dL",
            refMinLabel: "Reference Range (Min)",
            refMaxLabel: "Reference Range (Max)",
            optionalPlaceholder: "Optional",
            observedLabel: "Observed on",
            saveButton: "Save reading",
            saving: "Saving...",
            cancel: "Cancel",
          },
        },
        toasts: {
          saved: "Biomarker reading saved.",
          saveError: "We couldn't save that biomarker reading. Try again.",
          invalid: "Please review the highlighted fields.",
        },
      },

      settings: {
        menu: {
          account: "Account",
          appearance: "Appearance",
          connections: "Connections",
          notifications: "Notifications",
          sessions: "Sessions",
          password: "Password",
        },
        pages: {
          account: {
            title: "Account",
            avatar: "Avatar",
            clickToChange: "Click avatar to change profile picture.",
            nameEmail: "Name & Email address",
            currentSignIn: "Current sign in",
            signedInAs: "You are signed in as {email}",
            deleteAccount: "Delete account",
            deleteDescription: "Permanently delete your account.",
          },
          appearance: {
            title: "Appearance",
            description:
              "Customize the appearance of the app. Automatically switch between day and night themes.",
          },
          connections: {
            title: "Connections",
            description:
              "You can connect your account to third-party services below.",
          },
          notifications: {
            title: "Notifications",
            description:
              "Choose how Polaris should remind you about care updates.",
            form: {
              cardTitle: "Reminder preferences",
              cardDescription:
                "Configure cadence, delivery channels, and reminder times.",
              enableLabel: "Enable reminders",
              enableDescription:
                "Reminders include daily digests of documents, AI summaries, and trial matches.",
              cadenceLabel: "Cadence",
              sendTimeLabel: "Reminder time (UTC)",
              timezoneLabel: "Timezone",
              timezoneFootnote:
                "Timezone selection is stored for future localisation.",
              channelsLabel: "Delivery channels",
              cadenceOptions: {
                daily: "Daily",
                weekly: "Weekly",
                monthly: "Monthly",
              },
              channelNames: { email: "Email", sms: "SMS", push: "Push" },
              save: "Save preferences",
              saving: "Saving...",
            },
            upcoming: {
              title: "Upcoming schedule",
              description: "Track the next planned send and recent deliveries.",
              nextReminder: "Next reminder",
              disabled: "Reminders are currently disabled.",
              recentTitle: "Recent deliveries",
              recentEmpty: "No reminder deliveries recorded yet.",
            },
            components: {
              stats: {
                errorTitle: "エラー",
                errorDescription: "通知の統計を読み込めませんでした。",
                cards: {
                  totalTitle: "送信総数",
                  totalSubtitle: "累計メール通知",
                  deliveredTitle: "配信成功",
                  deliveredSubtitle: "成功率 {rate}%",
                  failedTitle: "失敗",
                  failedSubtitle: "失敗率 {rate}%",
                  pendingTitle: "保留中",
                  pendingSubtitle: "配信待ち",
                },
                activity: {
                  title: "最近のアクティビティ",
                  description: "直近7日間のメール通知アクティビティ",
                  legendDaily: "日別アクティビティ",
                  legendSent: "送信",
                  legendFailed: "失敗",
                  emptyTitle: "最近のアクティビティはありません",
                  emptySubtitle: "通知のアクティビティがここに表示されます",
                },
                quick: {
                  title: "パフォーマンス指標",
                  description: "メール配信のパフォーマンス指標",
                  successRate: "配信成功率",
                  avgDaily: "1日あたりの平均送信数",
                  perDaySuffix: "/日",
                  systemHealth: "システムの健全性",
                  healthGood: "良好",
                  healthNeedsAttention: "要注意",
                },
              },
              history: {
                errorTitle: "エラー",
                errorDescription: "通知の履歴を読み込めませんでした。",
                headerTitle: "メール履歴",
                headerDescription: "メール通知の履歴と配信ステータスを表示",
                totalTemplate: "合計 {count} 件の通知",
                searchPlaceholder: "通知を検索…",
                statusPlaceholder: "ステータスで絞り込む",
                filterAll: "すべてのステータス",
                filterSent: "送信済み",
                filterFailed: "失敗",
                filterPending: "保留中",
                filterCancelled: "キャンセル済み",
                emptyTitle: "通知が見つかりません",
                emptyAdjustFilters: "フィルターを調整してください",
                emptyWillAppear: "通知が送信されると、ここに表示されます",
                loadMore: "さらに読み込む（近日対応）",
                item: {
                  toPrefix: "宛先: ",
                  sentTemplate: "{date} に送信",
                  createdTemplate: "{date} に作成",
                  showMore: "さらに表示",
                  showLess: "表示を少なく",
                  idLabel: "通知ID:",
                  errorLabel: "エラー:",
                  templateLabel: "テンプレート:",
                },
              },
            },
          },
          email: {
            title: "Email Notifications",
            description:
              "Manage your email notification preferences and subscription.",
            cardTitle: "Email Settings",
            cardDescription:
              "Configure how and when you receive email notifications.",
            save: "Save Preferences",
            saving: "Saving...",
            enableLabel: "Enable Email Notifications",
            enableDescription: "Receive email notifications from Polaris",
            frequencyLabel: "Notification Frequency",
            frequencyHelp: "Choose how often you want to receive notifications",
            digestTimeLabel: "Digest Time",
            digestTimeHelp: "What time would you like to receive your digest?",
            categoriesLabel: "Notification Categories",
            categoriesDescription:
              "Choose which types of notifications you want to receive.",
            frequencyOptions: {
              instant: "Immediate",
              daily: "Daily",
              weekly: "Weekly",
              never: "Never",
            },
            categories: {
              appointments: {
                name: "Appointments",
                description:
                  "Receive notifications about upcoming appointments",
              },
              documents: {
                name: "Documents",
                description: "Get notified when new documents are uploaded",
              },
              messages: {
                name: "Messages",
                description: "Alerts for new messages from your care team",
              },
              biomarkers: {
                name: "Biomarkers",
                description: "Notifications for biomarker results and alerts",
              },
              tasks: {
                name: "Tasks & Reminders",
                description: "Reminders for tasks and due dates",
              },
              system: {
                name: "System Notifications",
                description:
                  "Important system updates and account notifications",
              },
              marketing: {
                name: "Marketing & Updates",
                description: "Product updates, tips, and newsletters",
              },
            },
          },
          password: {
            title: "Password",
            changeTitle: "Change your password",
            changeDescription:
              "If you have already set your password, you can update it here. If you have forgotten your password, please reset it below.",
            resetTitle: "Reset your password",
            resetDescription:
              "If you have forgotten your password, you can reset it here. Alternatively, if have signed up via Github / Google and more, you can set your password here too.",
            resetCta: "Reset password ↗",
          },
          sessions: {
            title: "Sessions",
            description:
              "If necessary, you can sign out of all other browser sessions. Some of your recent sessions are listed below, but this list may not be complete. If you think your account has been compromised, you should also update your password.",
          },
        },
      },
    },
  },
  ja: {
    languageName: "日本語",
    common: {
      home: "ホーム",
      actions: {
        signIn: "ログイン",
        signUp: "登録",
        getStarted: "無料で始める",
        startFreeToday: "今すぐ無料で始める",
        seeHowItWorks: "仕組みを見る",
      },
      languageSwitcher: {
        label: "言語",
        placeholder: "言語を選択",
      },
      passwordField: {
        show: "パスワードを表示",
        hide: "パスワードを非表示",
      },
    },
    landing: {
      hero: {
        badge: "研究と臨床試験に関するガイダンス",
        title: "自信を持って健康の旅を進めましょう",
        highlight: "あなたの旅、あなたの決断、私たちのサポート",
        description:
          "Polarisは、あなたとあなたの大切な人をサポートするためにここにいます。私たちの思いやりのあるAIは、明確でパーソナライズされた洞察を提供し、健康に関する情報に基づいた自信のある決断を、あらゆる段階で下せるようにします。",
        primaryCta: "旅を始める",
        secondaryCta: "私たちの支援について学ぶ",
        trustBadges: [
          "いつでも無料で始められます",
          "クレジットカードは必要ありません",
          "あなたのプライバシーは私たちの最優先事項です",
        ],
      },
      patients: {
        badge: "患者様とご家族様へ",
        heading: "より良い治療選択肢を一緒に見つけましょう。",
        description:
          "高度なAI分析とサポートネットワークの温かさを組み合わせることで、Polarisは診断の理解から新しい希望をもたらす臨床試験の探索まで、あなたのパートナーとなります。",
        cta: "患者の旅を始める",
        features: {
          aiCompanion: {
            title: "あなたのパーソナルAIヘルスコンパニオン",
            description:
              "あなたのAIコンパニオンは、あなたの完全な健康履歴を聞き、理解するためにここにいます。研究を明確にし、検査結果を説明し、予約の準備をし、パーソナライズされた治療選択肢や臨床試験へと優しく導きます。",
          },
          supportTeam: {
            title: "あなたのサポートサークル、いつも近くに",
            description:
              "この旅であなたは決して一人ではありません。家族や友人を簡単に招待して、予約の管理、進捗の追跡、そして重要な決断を一緒に行うのを手伝ってもらいましょう。",
          },
          documentHub: {
            title: "あなたの安全なドキュメントハブ",
            description:
              "医療文書をアップロード、整理、共有するための安全でシンプルな場所です。検査結果から画像レポートまで、必要なときにいつでもすべてが整理され、アクセスできます。",
          },
        },
      },
      caregivers: {
        badge: "サポートチームの皆様へ",
        heading: "明確さと自信を持って、大切な人をサポートしましょう。",
        description:
          "あなたが家族、友人、またはプロの介護者であっても、Polarisは最高のサポートを提供するために必要なツールと洞察を提供します。",
        cta: "サポートチームに参加する",
        features: {
          monitor: {
            title: "彼らの旅の明確なビュー",
            description:
              "単一の共有ダッシュボードには、あなたを招待したすべての患者のステータスが表示されるため、電話やテキストメッセージを送信することなく、一目で最新情報を確認できます。",
          },
          coordinate: {
            title: "シームレスなケア連携",
            description:
              "患者と直接かつ安全に通信します。症状、投薬、予約に関するリアルタイムの更新をすべて1か所で受け取ります。",
          },
          assistant: {
            title: "あなたのチームのためのAIアシスタント",
            description:
              "データに基づいた洞察と傾向分析を受け取り、医師の診察に備えます。何を質問し、どのように彼らを最もよくサポートするかを知っていることで、自信を持ってください。",
          },
        },
      },
      howItWorks: {
        heading: "始めるのは簡単です",
        description:
          "複雑な設定やトレーニングは必要ありません。ケアの調整を開始するための簡単な手順がいくつかあります。",
        steps: {
          create: {
            step: "1",
            title: "アカウントを作成する",
            description:
              "患者またはサポートチームのメンバーとしてサインアップするのは迅速かつ簡単です。2分もかかりません。",
          },
          connect: {
            step: "2",
            title: "ケアサークルを接続する",
            description:
              "患者は家族、友人、または介護者をサークルに招待できます。サポートチームのメンバーは、招待を承諾するだけで接続できます。",
          },
          manage: {
            step: "3",
            title: "一緒に健康の旅を管理する",
            description:
              "ドキュメントのアップロード、症状の追跡、安全なメッセージング、そして役立つAI搭載の洞察の受信を開始します。",
          },
        },
      },
      testimonials: {
        heading: "希望とエンパワーメントの実際の物語",
        description:
          "Polarisで新しい道を見つけた患者様とご家族様の声をお聞きください。",
        list: {
          sarah: {
            quote:
              "Polarisは、自分では決して見つけられなかった臨床試験を見つけてくれました。AIは、それが私の特定の状況にどのように役立つかを理解するのを助けてくれ、私の家族は私の決断をサポートするためにそこにいました。それは私たちに多くの希望をもたらしました。",
            author: "サラ・M",
            role: "患者",
          },
          david: {
            quote:
              "AI分析により、母の医師が考慮していなかった新しい治療アプローチが明らかになりました。私たちはその情報を次の予約に持っていき、それが彼女の治療計画に前向きな変化をもたらしました。",
            author: "デビッド・L",
            role: "息子＆サポーター",
          },
          jennifer: {
            quote:
              "毎週、Polarisは父の状態に関連する最新の研究を提供してくれます。私たちは、人生を変える可能性のある選択肢を見逃していないことを知って、とても力づけられています。ダッシュボードは、私たちの家族全員を同じページに保ちます。",
            author: "ジェニファー・K",
            role: "娘＆ケアコーディネーター",
          },
        },
      },
      cta: {
        heading: "今日からより良い治療選択肢への旅を始めましょう。",
        description:
          "AI搭載の研究と臨床試験のマッチングを通じて新しい希望を見つけている患者のコミュニティに参加し、家族や友人の愛とサポートに囲まれましょう。",
        primaryCta: "無料で旅を始める",
        secondaryCta: "アカウントにサインイン",
        footnote:
          "無料で始められます • クレジットカードは必要ありません • あなたが管理します",
      },
      footer: {
        description:
          "思いやりのあるAIとコミュニティのサポートで、あなたとあなたの大切な人がより健康になるための道をナビゲートするのを助けます。",
        product: {
          title: "製品",
          links: {
            patients: "患者様とご家族様へ",
            support: "サポートチームの皆様へ",
            features: "特徴",
            pricing: "価格",
          },
        },
        company: {
          title: "会社",
          links: {
            about: "私たちについて",
            privacy: "プライバシーポリシー",
            terms: "利用規約",
            security: "セキュリティ",
          },
        },
        support: {
          title: "サポート",
          links: {
            docs: "ドキュメンテーション",
            help: "ヘルプセンター",
            contact: "お問い合わせ",
          },
        },
        legal:
          "© {year} {app}。全著作権所有。このサービスは情報提供のみを目的としており、専門的な医療アドバイス、診断、または治療の代替となるものではありません。医療状態に関するご質問は、必ず医師または他の資格のある医療提供者にご相談ください。",
      },
    },
    auth: {
      common: {
        emailLabel: "メールアドレス",
        passwordLabel: "パスワード",
        nameLabel: "氏名",
        newPasswordLabel: "新しいパスワード",
        confirmPasswordLabel: "新しいパスワードの確認",
        emailPlaceholder: "your.email@example.com",
        passwordPlaceholder: "パスワードを入力してください",
        namePlaceholder: "氏名を入力してください",
        forgotPasswordLink: "パスワードをお忘れですか？",
        backToSignIn: "サインインに戻る",
        orContinue: "または続ける",
        socialLoginWith: "{provider} で続ける",
        sessionExpired:
          "セキュリティのため、セッションの有効期限が切れました。続行するには再度サインインしてください。",
      },
      signIn: {
        title: "おかえりなさい",
        description: "アカウントにサインインして、旅を続けてください。",
        button: "サインイン",
        buttonLoading: "サインイン中...",
        noAccount: "アカウントをお持ちではありませんか？",
        noAccountCta: "今すぐ作成",
      },
      signUp: {
        title: "アカウントを作成",
        description:
          "私たちのコミュニティに参加して、パーソナライズされた健康に関する洞察とサポートを手に入れましょう。無料で始められます。",
        roleLegend: "本日はどのような立場でご参加ですか？",
        roleHelper:
          "これにより、お客様の体験をパーソナライズすることができます。「サポートチーム」には、家族、友人、およびケアを支援するすべての人が含まれます。",
        roles: {
          patient: {
            label: "私は患者または家族です",
            description:
              "私自身または愛する人のために健康の旅をナビゲートしています。",
          },
          caregiver_support: {
            label: "私はサポートチームのメンバーです",
            description:
              "私はケアとサポートを提供することで誰かを助けています。",
          },
        },
        button: "アカウントを作成",
        buttonLoading: "アカウントを作成中...",
        terms: {
          template:
            "続行することにより、お客様は当社の{terms}および{privacy}に同意したものとみなされます。",
          agreement:
            "私は{terms}と{privacy}を読み、同意し、{medicalDisclaimer}を承認します。",
          termsLabel: "利用規約",
          privacyLabel: "プライバシーポリシー",
          medicalDisclaimerLabel: "医療免責事項",
        },
        hasAccount: "すでにアカウントをお持ちですか？",
        hasAccountCta: "こちらからサインイン",
      },
      forgotPassword: {
        title: "パスワードをお忘れですか？",
        description:
          "問題ありません。以下にメールアドレスを入力してください。リセット用のリンクをお送りします。",
        placeholder: "メールアドレスを入力してください",
        button: "リセットリンクを送信",
        buttonLoading: "送信中...",
      },
      resetPassword: {
        title: "新しいパスワードを設定",
        description:
          "アカウント用に新しい強力なパスワードを作成してください。8文字以上である必要があります。",
        button: "パスワードをリセット",
        buttonLoading: "リセット中...",
      },
      completeProfile: {
        titleTemplate: "ようこそ、{name}さん！プロフィールを設定しましょう。",
        description:
          "さらにいくつかの詳細情報をご提供いただくことで、お客様の体験を調整し、適切なリソースに接続することができます。",
        roleLegend: "あなたの主な役割は何ですか？",
        roleHelper:
          "これにより、お客様がPolarisをどのように使用されるかを理解することができます。これは後でいつでも変更できます。",
        button: "プロフィールを完成させる",
        buttonLoading: "保存中...",
      },
    },
    notFound: {
      message: "おっと！そのページは見つかりません。",
      detail:
        "お探しのページは存在しないか、移動された可能性があります。元の場所に戻りましょう。",
    },
    todos: {
      title: "タスク",
      addTask: "タスクを追加",
      createTaskTitle: "新しいタスクを作成",
      createTaskDescription:
        "詳細、優先度、期日を含む新しいタスクを追加します。",
      noTasksFound: "タスクが見つかりません",
      noTasksFoundDetail:
        "フィルタを調整するか、新しいタスクを作成してください。",
      filters: {
        allTasks: "すべてのタスク",
        overdue: "期限切れ",
        dueToday: "今日が期限",
        thisWeek: "今週",
        completed: "完了済み",
        allPriorities: "すべての優先度",
        urgent: "緊急",
        high: "高",
        normal: "普通",
        low: "低",
        allCategories: "すべてのカテゴリ",
        medication: "服薬",
        appointment: "予約",
        exercise: "運動",
        diet: "食事",
        labWork: "検査",
        other: "その他",
      },
      form: {
        taskTitle: "タスクのタイトル",
        taskTitlePlaceholder: "タスクの説明を入力",
        priority: "優先度",
        selectPriority: "優先度を選択",
        category: "カテゴリ",
        selectCategory: "カテゴリを選択",
        dueDate: "期日（任意）",
        notes: "メモ（任意）",
        notesPlaceholder: "追加の詳細や指示を記入",
        addTask: "タスクを追加",
        addingTask: "追加中...",
      },
      item: {
        overdueBy: "期限切れ",
        due: "期限",
      },
    },
    userNav: {
      homePage: "ホームページ",
      accountSettings: "アカウント設定",
      adminPanel: "管理者パネル",
      logout: "ログアウト",
    },
    dashboard: {
      title: "ダッシュボード",
      uploadDocument: "ドキュメントをアップロード",
      reviewTimeline: "タイムラインを確認",
      inviteSupportTeam: "サポートチームのメンバーを招待",
      getSecondOpinion: "セカンドオピニオンを得る",
      greeting: "こんにちは、{preferredName}さん！",
      sidebar: {
        patientHub: "患者ハブ",
        carePlanVersionTemplate: "ケアプラン v{version}",
        items: {
          overview: "概要",
          supportTeam: "サポートチーム",
          documents: "ドキュメント",
          selfReports: "セルフレポート",
          todos: "タスクリスト",
          timeline: "タイムライン",
          biomarkers: "バイオマーカー",
          guidelines: "ガイドライン",
          deepSearch: "ディープサーチ",
          trials: "臨床試験",
          assistant: "アシスタント",
          marketplace: "R&D 連携",
        },
      },
      sidebarCaregiver: {
        supportHub: "サポートチーム",
        patientsCountTemplate: "患者（{count}）",
        items: {
          overview: "概要",
          myPatients: "担当患者",
          todos: "タスクリスト",
          messages: "メッセージ",
        },
        roleCard: {
          title: "サポートチームの役割",
          description:
            "患者の健康データにアクセスでき、安全なメッセージ機能でやり取りできます。",
        },
      },
      overview: {
        title: "あなたのダッシュボード",
        breadcrumb: "概要",
        welcomeBack: "おかえりなさい",
        healthSummary: "現在の健康状態の概要です。",
        pendingReviews: "保留中のレビュー",
        document: "ドキュメント",
        documents: "ドキュメント",
        upcomingEvents: "今後のイベント",
        none: "なし",
        assistantStatus: "アシスタントのステータス",
        ready: "準備完了",
        wakingUp: "起動中",
        totalDocuments: "総ドキュメント数",
        timelineEventsTracked: "追跡中のタイムラインイベント",
        biomarkersTracked: "追跡中のバイオマーカー",
        selfReportsThisWeek: "今週の自己報告",
        latestDocuments: "最新のドキュメント",
        latestDocumentsDescription:
          "最近追加されたドキュメントとそのステータス。",
        buildYourHealthRecord: "健康記録を作成する",
        buildYourHealthRecordDescription:
          "最初の医療記録をアップロードすることから始めましょう。Polarisが自動的に整理し、要約とタイムラインのエントリを生成します。",
        uploadDocumentAction: "ドキュメントをアップロード",
        autoExtractTip:
          "Polarisは診断、薬剤、バイオマーカーを自動抽出し、数秒でハブ全体に表示します。",
        untitledDocument: "無題のドキュメント",
        uploaded: "アップロード済み",
        recentTimelineEvents: "最近のタイムラインイベント",
        recentTimelineEventsDescription:
          "あなたの健康の旅からの主要なマイルストーンと活動。",
        timelineStartsHere: "あなたの健康タイムラインはここから始まります",
        timelineStartsHereDescription:
          "ドキュメントを追加すると、主要なマイルストーンが自動的に表示されます。予定や治療などの独自のイベントを追加することもできます。",
        openTimeline: "タイムラインを開く",
        visitBrief: "訪問概要が必要ですか？",
        visitBriefDescription:
          "次回の予約のために印刷可能な要約を生成するために、タイムラインエントリを開始します。",
        createTimelineEntry: "タイムラインエントリを作成",
        biomarkerHighlights: "バイオマーカーのハイライト",
        biomarkerHighlightsDescription: "最新の検査結果とAIによる洞察。",
        trackedBiomarker: "追跡中のバイオマーカー",
        trackedBiomarkers: "追跡中のバイオマーカー",
        flaggedValue: "フラグ付きの値",
        flaggedValues: "フラグ付きの値",
        trackFirstBiomarker: "最初のバイオマーカーを追跡する",
        trackFirstBiomarkerDescription:
          "最近の検査結果を記録して傾向を追跡し、重要な変化に関するAIによるアラートを受け取ります。",
        logBiomarker: "バイオマーカーを記録",
        baselineLabsTip:
          "過去90日間のベースライン検査結果を持参してください—Polarisは範囲外の値を即座に強調表示します。",
        observed: "観察日",
        range: "範囲",
        selfReportedNotes: "自己報告ノート",
        selfReportedNotesDescription: "最近の症状のエントリとメモ。",
        entryLogged: "記録されたエントリ",
        entriesLogged: "記録されたエントリ",
        categoryTracked: "追跡中のカテゴリ",
        categoriesTracked: "追跡中のカテゴリ",
        highSeverityNote: "重要度の高いメモ",
        highSeverityNotes: "重要度の高いメモ",
        captureHowYouFeel: "あなたの気分を記録しましょう",
        captureHowYouFeelDescription:
          "短い毎日のメモは、あなたのケアチームが何が効果的かを確認するのに役立ちます。症状、気分、または薬の効果から始めましょう。",
        addSelfReport: "自己報告を追加",
        sharingPatternTip:
          "サポートチームとパターンを共有しますか？メモにタグを付けて、彼らがブリーフィングで更新情報を受け取るようにします。",
        symptom: "症状：",
        unableToLoadDashboard: "ダッシュボードを読み込めません",
        unableToLoadDashboardDescription:
          "ページを更新するか、しばらくしてからもう一度お試しください。",
      },
      caregiver: {
        title: "サポートチームのダッシュボード",
        breadcrumb: "概要",
        welcomeBack: "おかえりなさい、{name}さん！",
        supportingPatient: "{count}人の患者をサポートしています。",
        supportingPatients: "{count}人の患者をサポートしています。",
        description:
          "ここは招待の管理、更新の確認、安全なコミュニケーションを行うためのスペースです。",
        activePatients: "アクティブな患者",
        secureAccess: "安全なアクセス権があります",
        pendingInvitations: "保留中の招待",
        waitingResponse: "あなたの返信を待っています",
        unreadThreads: "未読のスレッド",
        newMessages: "確認する新しいメッセージ",
        activePatientsCount: "アクティブな患者（{count}人）",
        secureAccessDescription: "以下の患者に安全にアクセスできます。",
        readyToSupport: "サポート準備完了",
        readyToSupportDescription:
          "患者があなたのケアチームへの参加招待を承諾すると、ここに表示されます。",
        pendingInvitationsCount: "保留中の招待（{count}件）",
        acceptInvitations:
          "これらの招待を承諾して、彼らの健康の旅に協力し始めましょう。",
        allCaughtUp: "すべて対応済み",
        noPendingInvitations: "現在、保留中の招待はありません。",
        relationship: "関係：",
        unreadMessages: "未読メッセージ",
        upToDate: "最新",
        joined: "参加済み",
        invited: "招待済み",
        viewMessages: "メッセージを表示",
        manageAccess: "アクセスを管理",
        invitationPending: "招待保留中",
        reviewInvitation: "招待を確認",
        justNow: "たった今",
      },
      documents: {
        title: "ドキュメントハブ",
        breadcrumb: "ドキュメント",
        pageTitle: "あなたのドキュメントハブ",
        pageDescription:
          "ここはすべての健康記録のための中央スペースです。ステータスを追跡し、生成されるAIによる洞察を確認します。",
        upload: {
          dragDrop: "ここにドキュメントをドラッグ＆ドロップ、または ",
          browse: "ファイルを選択",
          acceptsTemplate: "PDF／JPEG／PNG に対応・各 {size}MB まで",
          features: {
            triage: {
              title: "スマート振り分け",
              description:
                "アップロード後、ドキュメントは直ちにAI抽出のキューに投入されます。",
            },
            storage: {
              title: "安全なストレージ",
              description:
                "ファイルは保存時に暗号化され、Cloudflare のリージョンから外に出ることはありません。",
            },
          },
        },
        detail: {
          metaTitle: "ドキュメント",
          metaTitleDocument: "ドキュメント",
          breadcrumb: "ドキュメント",
          breadcrumbDocument: "ドキュメント詳細",
          backToDocuments: "ドキュメントに戻る",
          document: "ドキュメント",
          documentDetail: "ドキュメント詳細",
          uploaded: "アップロード済み",
          source: "ソース",
          assistantQuickTake: "アシスタントのクイックテイク",
          notSummarized:
            "このドキュメントはまだ要約されていません。取り込みを再試行して、物語形式のビューを生成してください。",
          tokensProcessed: "{count}個のトークンが処理されました",
          highlightedFindings: "ハイライトされた所見",
          fullText: "全文",
          clinicalNotes: "臨床ノート",
          original: "オリジナル",
          inlineViewer: "インラインビューア",
          structuredTextNotAvailable:
            "このドキュメントの構造化テキストはまだ利用できません。OCRが完了したら、取り込みを再試行してください。",
          reviewTab: "レビュー",
          reviewInstructions:
            "下のMarkdown要約を編集してください。変更内容は「全文」タブに表示されるGeminiの出力を置き換えます。",
          reviewPlaceholder:
            "患者とアシスタントに読んでほしい整形済みMarkdownを入力してください。",
          markAsReviewed: "レビュー済みにする",
          reviewOptionalLabel: "任意の手順",
          notReviewedYet: "まだレビューされていません。",
          reviewStatusNotReviewed: "未レビュー",
          reviewedByCareTeam: "ケアチームがレビュー済み",
          reprocessWithGemini: "Geminiで再処理",
          reprocessing: "再処理中…",
          extractionDetails: "抽出の詳細",
          extractionModelLabel: "モデル",
          extractionLatencyLabel: "レイテンシ",
          extractionFileSizeLabel: "ファイルサイズ",
          extractionStrategyLabel: "戦略",
          extractionReviewedLabel: "レビュー状況",
          manualReviewLabel: "手動レビュー",
          geminiPdfLabel: "Gemini PDF",
          geminiImageLabel: "Gemini 画像",
          downloadOriginal: "オリジナルをダウンロード",
          addNotePlaceholder: "メモや観察を追加...",
          contextOptional: "コンテキスト（オプション）",
          useSelectedText: "選択したテキストを使用",
          pasteExcerptPlaceholder:
            "関連する抜粋を貼り付けるか、Polarisにハイライトをキャプチャさせます。",
          maxCharacters: "最大500文字。選択内容はメモと一緒に保存されます。",
          saving: "保存中...",
          saveNote: "メモを保存",
          notesAndHighlights: "メモとハイライト",
          noAnnotations:
            "まだ注釈はありません。要点や質問をキャプチャして、ケアチームと話し合ってください。",
          added: "追加済み",
          documentMetadata: "ドキュメントのメタデータ",
          operationalDetails: "運用詳細と追跡。",
          priority: "優先度",
          version: "v{version}",
          uploadedLabel: "アップロード済み",
          checksum: "チェックサム",
          lastUpdate: "最終更新",
          archived: "アーカイブ済み",
          downloadOriginalButton: "オリジナルをダウンロード",
          openInNewTab: "新しいタブで開く",
          documentDetails: "ドキュメントの詳細",
          titleLabel: "タイトル",
          titlePlaceholder: "例：MRIレポート",
          documentTypeLabel: "ドキュメントタイプ",
          documentTypePlaceholder: "検査結果、画像、紹介状...",
          saveChanges: "変更を保存",
          retryIngestion: "取り込みを再試行",
          jobStatus: {
            completed: "完了",
            failed: "失敗",
            canceled: "キャンセル",
            needsManualReview: "手動レビュー必要",
            queued: "キュー待機中",
            processing: "処理中...",
            contentIngestion: "コンテンツ取り込み中...",
            geminiExtraction: "Gemini抽出中...",
            structuredExtraction: "構造化抽出中...",
            entityPersistence: "エンティティ保存中...",
          },
          requeuing: "再キューイング中...",
          retryIngestionDescription:
            "このドキュメントを取り込みキューに再送信します。処理が滞っている場合や最近失敗した場合に使用します。",
          returnToStandardPriority: "標準優先度に戻す",
          escalateToHighPriority: "高優先度に引き上げる",
          standardPriorityDescription:
            "標準優先度は、通常のバッチキューを介してドキュメントをルーティングします。",
          highPriorityDescription:
            "高優先度は、ドキュメントを優先キューに移動します。",
          updating: "更新中...",
          dangerZone: "危険地帯",
          dangerZoneDescription:
            "削除すると、このドキュメントと関連する洞察が削除されます。",
          deleteDocument: "ドキュメントを削除",
          deleteDocumentTitle: "このドキュメントを削除しますか？",
          deleteDocumentDescription:
            "この操作は元に戻せません。元のファイル、注釈、AIの洞察は削除されます。",
          cancel: "キャンセル",
          delete: "削除",
          deleting: "削除中...",
          aiInsight: "AIの洞察",
          summariesGenerated:
            "充実したドキュメントコンテンツから生成された要約。",
          notProcessed:
            "このドキュメントはまだアシスタントによって処理されていません。",
          tokensProcessedLabel: "処理されたトークン：{count}",
          processingHistory: "処理履歴",
          queueAttempts: "キューの試行、再試行、エラー情報。",
          noJobs: "このドキュメントにはまだジョブが記録されていません。",
          queued: "キューに追加済み",
          status: "ステータス",
          attempts: "試行回数",
          completed: "完了",
          error: "エラー",
          extractedEntities: "抽出されたエンティティ",
          structuredValues: "分析中にキャプチャされた構造化された値。",
          noEntities: "構造化されたエンティティは抽出されませんでした。",
          type: "タイプ",
          value: "値",
          confidence: "信頼度",
          revisionHistory: "改訂履歴",
          loggedActions:
            "このドキュメントのログに記録されたアクションとバージョンイベント。",
          exportAudit: "監査のエクスポート（CSV）",
          noRevisions: "まだ改訂イベントは記録されていません。",
        },
      },
      assistant: {
        breadcrumb: "Assistant",
        heroTitle: "AI Assistant Workspace",
        heroDescription:
          "Continue conversations, tap quick prompts, and stream real-time AI responses with intelligent context awareness.",
        sidebar: {
          title: "Conversations",
          description: "Jump back into a previous thread or start fresh.",
          newChatAria: "Start a new chat",
          empty:
            "No conversations yet. Start a new chat to begin your AI-powered journey.",
        },
        header: {
          newConversation: "New Conversation",
          updatedAgo: "Updated {distance}",
          readyFirstMessage: "Ready for your first message",
          messagesCount: "{count} messages",
        },
        input: {
          placeholder:
            "Ask the assistant for summaries, next steps, or follow-ups…",
        },
        toasts: {
          sendFailed: "Failed to send message. Please try again.",
          selectConversation: "Select a conversation before sending a message.",
          waitStreaming: "Please wait for the current response to finish.",
        },
        stats: {
          online: "Online & Ready",
          idle: "Idle",
          prompts: "Prompts",
          responses: "Responses",
          thisWeek: "this week",
          flagged: "Flagged",
          biomarkers: "biomarkers",
          latestDoc: "Latest doc:",
          untitled: "Untitled",
          nextEvent: "Next event:",
          onDate: "on",
        },
        empty: {
          title: "Start Your Conversation",
          description:
            "Ask about your documents, prepare for upcoming visits, or request support team-ready summaries. Your AI assistant is here to help you every step of the way.",
          features: {
            documentAnalysis: "Document Analysis",
            visitPreparation: "Visit Preparation",
            healthSummaries: "Health Summaries",
            biomarkerInsights: "Biomarker Insights",
          },
        },
      },
      messages: {
        breadcrumb: "Messages",
        pageTitle: "Secure Messaging",
        pageDescriptionPatient: "Communicate securely with your support team.",
        pageDescriptionCaregiver: "Communicate securely with your patients.",
        threadsTitle: "Conversations",
        emptyThreads: {
          title: "No conversations yet",
          descriptionPatient:
            "Start by inviting a support team member to your care circle.",
          descriptionCaregiver:
            "Wait for a patient to invite you to their support team.",
        },
        selectThread: {
          title: "Select a conversation",
          description: "Choose a conversation from the list to view messages.",
        },
        threadItem: {
          noMessages: "No messages yet",
        },
        input: {
          label: "Type your message",
          placeholder: "Type your message... (Cmd/Ctrl + Enter to send)",
          shortcutHint: "Press Cmd/Ctrl + Enter to send",
          sendAria: "Send message",
        },
        toasts: {
          sent: "Message sent",
          sentLive: "Message sent successfully",
          sendFailed: "Failed to send message",
        },
      },
      caregivers: {
        breadcrumb: "Support Team",
        pageTitle: "My Support Team",
        pageDescriptionTemplate:
          "{name}, invite family members or friends to access your health data securely. You control who sees what and can revoke access anytime.",
        invite: {
          title: "Invite a Support Team Member",
          description:
            "Send an invitation email. They'll need to create an account or sign in to accept.",
          form: {
            emailLabel: "Email",
            emailPlaceholder: "support@example.com",
            relationshipLabel: "Relationship (optional)",
            relationshipPlaceholder: "Mom, spouse, friend…",
            sendButton: "Send Invitation",
          },
        },
        empty: {
          title: "No support team members yet",
          description:
            "Invite someone to support you by sharing your health data securely.",
        },
        active: {
          title: "Active Support Team ({count})",
          description:
            "These support team members have accepted and can access your data.",
        },
        pending: {
          title: "Pending Invitations ({count})",
          description:
            "Waiting for support team members to accept their invitations.",
        },
        revoked: {
          title: "Revoked Access ({count})",
          description: "These support team members no longer have access.",
        },
        card: {
          access: {
            canEditTitle: "Can edit data",
            canEditDescription: "This member can add or modify your data.",
            viewOnlyTitle: "View-only access",
            viewOnlyDescription:
              "This member can view updates but can’t edit them.",
            editToggleLabel: "Edit rights",
            editToggleAriaEnable: "Enable edit rights for {name}",
            editToggleAriaDisable: "Disable edit rights for {name}",
          },
          meta: {
            invited: "Invited {time}",
            accepted: "Accepted {time}",
            revoked: "Revoked {time}",
          },
          revokeButton: "Revoke Access",
          sendingInvitation: "Sending invitation...",
          pending: "pending",
          status: {
            pending: "Pending",
            accepted: "Accepted",
            revoked: "Revoked",
          },
        },
        toasts: {
          inviteSent: "Invitation sent",
          accessRevoked: "Access revoked",
          permissionsUpdated: "Support team permissions updated",
        },
      },
      patients: {
        breadcrumb: "My Patients",
        pageTitle: "My Patients",
        pageDescriptionTemplate:
          "{name}, you have secure access to the health data of patients who have invited you. You can view their health records and communicate via secure messaging.",
        empty: {
          title: "No patients yet",
          description:
            "Wait for a patient to invite you to their support team. Once they accept, you'll see them here.",
        },
        active: {
          title: "Active Patients ({count})",
          description:
            "You have access to these patients' health data and messaging.",
        },
        pending: {
          title: "Pending Invitations ({count})",
          description:
            "These patients have invited you but you haven't accepted yet.",
        },
        card: {
          relationshipPrefix: "Relationship: {relationship}",
          status: {
            pending: "Pending",
            accepted: "Accepted",
            revoked: "Revoked",
          },
          meta: { invited: "Invited {time}", accepted: "Accepted {time}" },
          actions: {
            message: "Message",
            acceptInvitation: "Accept Invitation",
          },
          pending: "pending",
        },
      },
      timeline: {
        breadcrumb: "Timeline",
        pageTitle: "Your Health Timeline",
        pageDescription:
          "A chronological view of your health journey, including key events, documents, and milestones.",
        dateRange: {
          all: "全期間",
          last3m: "直近3か月",
          last6m: "直近6か月",
          last1y: "過去1年",
        },
        dateAgo: {
          today: "今日",
          daysAgoTemplate: "{count}日前",
        },
        moreEventsTemplate: "+{count} 件のイベント",
        eventTypes: {
          milestone: "マイルストーン",
          document: "ドキュメント",
          biomarker: "バイオマーカー",
          appointment: "予約",
          treatment: "治療",
          alert: "アラート",
          medication: "投薬",
          diagnosis: "診断",
          test: "検査",
          scan: "画像検査",
          consultation: "診察",
          surgery: "手術",
        },
        status: {
          completed: "完了",
          pending: "保留",
          cancelled: "キャンセル済み",
          upcoming: "予定",
        },
        severity: {
          low: "低",
          medium: "中",
          high: "高",
        },
        filters: {
          label: "Filter timeline events",
          placeholder: "Filter by event type",
          allEvents: "All events",
        },
        views: { enhanced: "Enhanced View", classic: "Classic View" },
        showingCount: "Showing {filtered} of {total} events.",
        actions: { print: "Print Timeline", exportCsv: "Export CSV" },
        empty:
          "No events match this filter. Your timeline will build automatically as you add documents and other health information.",
        group: { unscheduled: "Unscheduled" },
        event: { sourceLinked: "Source: Linked Document" },
        csv: {
          headers: {
            date: "Date",
            type: "Type",
            title: "Title",
            description: "Description",
            documentId: "Document ID",
            status: "ステータス",
          },
        },
      },
      selfReports: {
        breadcrumb: "Self reports",
        pageTitle: "Self-reported notes",
        pageDescription:
          "Daily symptoms, wellbeing updates, and patient-entered notes.",
        filter: {
          label: "Filter self reports",
          placeholder: "Filter by category",
          all: "All categories",
        },
        empty:
          "No self reports available for this filter. Add a new note to keep the assistant in the loop.",
        list: { symptom: "Symptom: {value}", severity: "Severity: {value}" },
        dialog: {
          trigger: "Add note",
          title: "Add self report",
          description:
            "Log a quick update so the assistant and your care team can monitor trends between visits.",
          form: {
            categoryLabel: "Category",
            categoryPlaceholder: "e.g. symptom, mood",
            categorySuggestionsLabel: "Suggested categories",
            categorySuggestions: {
              symptom: "Symptom",
              mood: "Mood",
              medication: "Medication",
              treatment: "Treatment",
              sleep: "Sleep",
              energy: "Energy",
            },
            recordedLabel: "Recorded on",
            symptomLabel: "Symptom (optional)",
            symptomPlaceholder: "What changed?",
            severityLabel: "Severity",
            severityPlaceholder: "Select severity",
            notesLabel: "Notes",
            notesPlaceholder:
              "Share what you noticed, how you feel, or anything worth flagging.",
            saveButton: "Save note",
            saving: "Saving...",
            cancel: "Cancel",
          },
        },
        toasts: {
          saved: "Self report captured.",
          saveError: "We couldn't save that note. Please try again.",
          invalid: "Check the highlighted fields and try again.",
        },
      },
      trials: {
        breadcrumb: "Trials",
        pageTitle: "Clinical Trial Discovery",
        pageDescriptionTemplate:
          "{name}, these matches blend Polaris recommendations with deep research. Walk through eligibility, apply filters, and create a summary you can share confidently.",
        empty: {
          title: "Finding Your Trial Matches",
          description:
            "As Polaris analyzes your health records, potential clinical trials that match your unique profile will appear here.",
          ctaLabel: "Return to documents",
        },
        wizard: {
          eligibility: {
            title: "Assess Eligibility",
            description:
              "Review your top matches and see how your profile aligns.",
          },
          filters: {
            title: "Filter & Shortlist",
            description:
              "Use filters like location and trial phase to narrow your list.",
          },
          share: {
            title: "Share Summary",
            description:
              "Generate a shareable summary for your doctor or support team.",
          },
        },
        hero: {
          title: "Clinical Trial Discovery Wizard",
          descriptionTemplate:
            "{name}, these matches blend Polaris recommendations with deep research. Walk through eligibility, apply filters, and create a summary you can share confidently.",
        },
        eligibility: {
          headerTitle: "Your Top Matches",
          headerDescriptionTemplate:
            "Polaris analyzed {total} trials and highlighted these strong matches based on your unique health profile.",
          continueToFilters: "Continue to filters",
          labels: {
            location: "Location",
            score: "Score",
            matchedCriteria: "Matched criteria",
            noCriteria: "No criteria listed",
            nextSteps: "Next Steps / Missing Info",
            nothingOutstanding: "Nothing outstanding",
            matchedOn: "Matched {time}",
          },
          infoTitle: "How Polaris Scores Your Matches",
          infoDescription:
            "Our scoring considers your biomarkers, condition stage, prior therapies, and location. Trials with a high score are often a strong fit and may require only a few more details to confirm eligibility.",
          badge: {
            recommendation: "Polaris recommendation",
            research: "Deep research",
          },
          statusUnknown: "Status unknown",
        },
        filters: {
          headerTitle: "Filter & Shortlist",
          subtextTemplate:
            "Showing {shown} of {total} matches. Select trials you want to include in your shareable summary.",
          actions: {
            selectAllFiltered: "Select All Filtered",
            clearSelection: "Clear selection",
            continueToShare: "Continue to share",
          },
          groups: {
            location: "Location",
            decision: "Decision",
            status: "Status",
            all: "All",
          },
          card: {
            sourceRecommendation: "Recommendation",
            sourceResearch: "Deep research",
            statusUnknown: "Status unknown",
            phasePrefix: "Phase {phase}",
            remote: "Remote",
            scoreLabel: "Score {score}",
            includeInSummary: "Include in summary",
            selected: "Selected",
            addToSummary: "Add to summary",
          },
          empty:
            "No trials match the current filters. Try broadening the criteria.",
        },
        share: {
          headerTitle: "Shareable Summary",
          headerDescription:
            "Select which trials to highlight and generate a clipboard-ready briefing for support team members or clinicians.",
          actions: {
            back: "Back",
            preparing: "Preparing…",
            copySummary: "Copy summary ({count})",
          },
          info: {
            title: "Why Share This Summary?",
            description:
              "This summary bundles trial highlights, eligibility scores, and key details so your care team can act quickly. You can also give this summary to the Polaris Assistant to get help with next steps.",
            openAssistant: "Open assistant workspace",
          },
          selectedTrials: "Selected trials",
          adjustFilters:
            "Adjust filters to see trials you can include in the summary.",
          summaryPreview: "Summary preview",
          readyBadge: "Ready to share",
          placeholder:
            "Select trials and choose “Copy summary” to generate a shareable briefing.",
          toasts: {
            copied: "Summary copied to clipboard.",
            readyTitle: "Summary ready",
            readyDescription: "Copy manually from the preview below.",
            selectAtLeastOne: "Select at least one trial to include.",
          },
        },
        detailModal: {
          title: "Trial Details",
          viewOnCtGov: "View on ClinicalTrials.gov",
          close: "Close",
          sections: {
            overview: "Overview",
            eligibility: "Eligibility Assessment",
            criteria: "Matched Criteria",
            missingInfo: "Missing Information",
          },
          labels: {
            nctId: "NCT ID",
            title: "Title",
            status: "Status",
            phase: "Phase",
            location: "Location",
            sponsor: "Sponsor",
            decision: "Decision",
            rationale: "Rationale",
            matchLevel: "Match Level",
            score: "Score",
            matchedOn: "Matched on",
            source: "Source",
            none: "None",
            notSpecified: "Not specified",
          },
        },
      },
      guidelines: {
        breadcrumb: "ガイドライン",
        pageTitle: "ガイドライン分析",
        pageDescription:
          "Polaris は既存の臨床ガイドライン（NCCN など）を実行可能なスコアカードに変換します。治療計画の整合状況や医師と確認すべき点が一目で分かります。",
        empty: {
          title: "ガイドライン分析の準備中",
          description:
            "新しい記録の処理が終わると、治療内容を NCCN の経路と自動で照合します。資料を追加するとスコアの精度が高まります。",
          cta: "ドキュメントを開く",
        },
        secondOpinion: {
          title: "AI セカンドオピニオン",
          form: {
            placeholder: "任意：具体的な質問や懸念事項を入力してください",
            generate: "セカンドオピニオンを生成",
            generating: "セカンドオピニオンを生成中…",
          },
          toasts: {
            draftedTitle: "セカンドオピニオンを作成しました",
            draftedDescription:
              "このガイドライン向けの臨床的観点の要約を追加しました。",
            errorTitle: "セカンドオピニオンを作成できませんでした",
            errorDescription: "しばらくしてからもう一度お試しください。",
          },
          display: {
            draftedAtTemplate: "{time} に作成",
            recently: "最近",
            clinicianOverview: "臨床サマリー",
            keyFindings: "主な所見",
            concerns: "懸念点",
            recommendedActions: "推奨アクション",
            questionsForOncologist: "主治医への質問",
            promptedWithPrefix: "プロンプト：",
          },
        },
        header: {
          badgePending: "分析待ち",
          updated: "{time} に更新",
          ringAverageLabel: "平均整合度",
          ringAverageCaption: "全体の平均スコア: {avg}/100",
          aligned: "整合",
          partial: "一部達成",
          needsAttention: "要対応",
        },
        howItWorks: {
          title: "分析の仕組み",
          description:
            "記録済みの治療・バイオマーカー・フォローアップ計画を、その疾患の臨床パスと照合します。スコアカードは、達成済み・一部達成・医師と相談が必要なポイントを示します。",
          badges: {
            nccn: "NCCN 参照",
            sourced: "ドキュメント由来",
            readyToShare: "共有準備完了",
          },
          actions: {
            askAssistant: "アシスタントに相談",
            askAssistantToastTitle: "アシスタントの準備完了",
            askAssistantToastDesc:
              "どのガイドラインを深掘りするか伝えると、話し合いの要点を作成します。",
            reviewDocuments: "ソースドキュメントを確認",
            restart: "ガイドライン分析を再実行",
            restartPending: "再実行中…",
            restartToastTitle: "再実行をリクエストしました",
            restartToastDescription:
              "NCCN スコアカードを再構築しています。しばらくしてから更新してください。",
            restartToastErrorTitle: "再実行に失敗しました",
            restartToastErrorDescription:
              "ガイドライン分析を再開できませんでした。時間を置いて再試行してください。",
            analyzeToastTitle: "ガイドライン分析を開始しました",
            analyzeToastDescription:
              "NCCN の整合性を再構築中です。少ししてから更新してください。",
            analyzeToastErrorTitle: "分析を開始できませんでした",
            analyzeToastErrorDescription:
              "再試行するか、サポートにご連絡ください。",
          },
        },
        card: {
          alignmentLabel: "ガイドライン整合度",
          updated: "{time} に更新",
          noSummary: "サマリーはまだありません。",
          sections: {
            summary: "サマリー",
            recommendations: "推奨事項",
            gaps: "改善点",
            education: "解説",
          },
          statusPending: "ステータス保留",
          status: {
            analysisFailed: "分析失敗",
            initializing: "初期化中...",
            loadingContext: "患者コンテキストを読み込み中...",
            analyzingCompliance: "コンプライアンスを分析中...",
            pending: "保留中...",
          },
          alignmentScore: "整合度: {score} / 100",
        },
      },
      deepSearch: {
        breadcrumb: "ディープサーチ",
        pageTitle: "ディープサーチ リサーチ",
        pageDescription:
          "Gemini と Google 検索の反復フローで、あなたのプロファイルに合わせて最新の治療選択肢・臨床エビデンス・引用を見つけます。",
        newSearch: {
          label: "何を調査しますか？",
          title: "新しい検索を開始",
          description: "検討中の臨床的な疑問や判断を記述してください。",
          placeholder:
            "例：CDK4/6 進行後の転移性 ER+/HER2- 乳がんに対する分子標的治療と併用戦略を検討。",
          button: "ディープサーチを開始",
          buttonLoading: "ディープサーチを開始中…",
          helper:
            "Google Search Grounding を用いた 3 ラウンドの Gemini ディープサーチを実行します。広く調べ、有望な手がかりを深掘りし、症例・臨床試験で検証します。",
          badges: {
            geminiWithSearch: "Gemini 3.0 + Google 検索",
            rounds: "ラウンド: 3",
            references: "参考: インライン引用 + 精選ソース",
          },
          toastSuccess:
            "ディープサーチをキューに追加しました。完了次第お知らせします。",
          toastError:
            "ディープサーチを開始できませんでした。再試行してください。",
        },
        previousSearches: {
          title: "過去の検索",
          description:
            "レポートを選択して、結果の全文・ラウンド別の内訳・参考文献を表示します。",
          empty:
            "まだ検索がありません。まずはディープサーチを開始してください。",
        },
        reportViewer: {
          disclaimer:
            "ディープサーチは自動で 3 つのリサーチラウンドを実行します。結果は医療上の助言に代わるものではありません。",
          emptyTitle: "ディープサーチ レポート",
          emptyDescription: "過去の検索を選択すると結果を表示します。",
          emptyHelper:
            "インライン引用付きのカスタムレポートを生成するには、新しいディープサーチを開始してください。",
          headerTitle: "Gemini ディープサーチ",
          status: {
            completed: "完了",
            failed: "失敗",
            researching: "調査中",
            queued: "キュー待機中",
            round1: "ラウンド1: 全体スキャン（広範囲）",
            round2: "ラウンド2: 深堀り",
            round3: "ラウンド3: 検証",
            generating: "最終レポートを生成中...",
          },
          progressLabel: "ラウンド進捗",
          patientContext: {
            title: "患者コンテキスト",
            description:
              "リサーチワーカーに共有したスナップショットとバイオマーカー。",
            contextTitle: "コンテキスト スナップショット",
            contextEmpty: "スナップショットはありません。",
            biomarkerTitle: "バイオマーカー概要",
            biomarkerEmpty: "バイオマーカーのデータはありません。",
          },
          rounds: {
            title: "リサーチラウンド",
            description:
              "各ラウンドは前のラウンドに基づいて、より高品質なエビデンスを導きます。",
            awaitingFirst: "最初のラウンド結果を待機中…",
            queuedTemplate: "残り {count} ラウンドがキューにあります。",
            badgeTemplate: "ラウンド {n}",
            inProgress: "進行中",
            toggleDetails: "ラウンド詳細を切り替え",
            queryPrefix: "クエリ：",
            keyFindings: "主な所見",
            recommendationsTitle: "推奨される次のステップ",
          },
          mainReport: {
            title: "メインレポート",
            description:
              "すべてのラウンド完了後に生成される Markdown 出力。インライン引用を含みます。",
            pending: "すべてのラウンドが完了すると最終レポートが表示されます。",
          },
          references: {
            title: "参考文献",
            description: "インライン引用は以下の出典リストに対応します。",
          },
        },
        reportCard: {
          status: {
            queued: "キュー中",
            processing: "処理中",
            completed: "完了",
            failed: "失敗",
          },
          inProgress: "進行中",
          citationsLabel: "件の引用",
          readyLabel: "レポートの準備完了",
          roundProgressTemplate: "ラウンド進捗 {done} / {total}",
        },
        citations: {
          empty: "少なくとも 1 ラウンド完了後に引用が表示されます。",
          viewSource: "ソースを見る",
          publishedPrefix: "発行: ",
          accessedPrefix: "アクセス日: ",
        },
      },
      marketplace: {
        breadcrumb: "Data marketplace",
        pageTitle: "Data contribution marketplace",
        pageDescriptionTemplate:
          "{name}, Polaris lets you opt into research on your terms. Review campaigns, control consent, and track payouts in one place.",
        empty: {
          title: "No contribution campaigns available",
          description:
            "You’ll see eligible research campaigns here once Polaris has enough structured data to match you.",
          cta: "Review documents",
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
            "Nightly automation compares cohort filters against your latest records. Review the matches below before granting consent.",
          empty:
            "No cohort matches yet. Upload new records or check back after the next refresh.",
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
            title: "Reward ledger",
            empty:
              "No payouts recorded yet. As batches reconcile, entries will appear here.",
            table: {
              amount: "Amount",
              type: "Type",
              status: "Status",
              notes: "Notes",
            },
          },
          exports: {
            title: "Transparency timeline",
            empty:
              "No exports have been performed yet. Once data is shared, you’ll see records with payment references.",
            table: {
              exported: "Exported",
              dataTypes: "Data types",
              records: "Records",
              paymentStatus: "Payment status",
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
        breadcrumb: "Biomarkers",
        pageTitle: "Biomarker Tracking",
        pageDescription:
          "Track your lab results over time, see how they compare to reference ranges, and get AI-powered alerts on important changes.",
        header: {
          showingTemplate:
            "Showing {biomarkers} biomarker(s) · {readings} total readings · {flagged} outside range",
          toggleAll: "Show all",
          toggleFlaggedOnly: "Outside Range Only",
        },
        empty:
          "No results for this filter. Add your first lab result to start tracking your trends.",
        table: {
          biomarker: "Biomarker",
          trend: "Trend",
          latestValue: "Latest value",
          referenceRange: "Reference range",
          date: "Date",
          status: "Status",
        },
        card: {
          readingsCount: "{count} reading(s)",
          trendAria: "Biomarker trend for {biomarker}",
          latestValue: "Latest value",
          referenceRange: "Reference range",
          date: "Date",
          status: "Status",
        },
        status: {
          noRange: "No Range Set",
          noRangeHelper: "Reference range not provided",
          above: "Above range",
          aboveHelper: "Target ≤ {max}",
          below: "Below range",
          belowHelper: "Target ≥ {min}",
          within: "Within range",
          withinHelper: "On target",
        },
        dialog: {
          trigger: "Add reading",
          title: "Add biomarker reading",
          description:
            "Log a new lab result to keep your trends up-to-date and get immediate feedback on how it compares to reference ranges.",
          form: {
            biomarkerLabel: "Biomarker",
            biomarkerPlaceholder: "e.g. CA-125",
            valueLabel: "Value",
            unitLabel: "Unit",
            unitPlaceholder: "mg/dL",
            refMinLabel: "Reference Range (Min)",
            refMaxLabel: "Reference Range (Max)",
            optionalPlaceholder: "Optional",
            observedLabel: "Observed on",
            saveButton: "Save reading",
            saving: "Saving...",
            cancel: "Cancel",
          },
        },
        toasts: {
          saved: "Biomarker reading saved.",
          saveError: "We couldn't save that biomarker reading. Try again.",
          invalid: "Please review the highlighted fields.",
        },
      },

      settings: {
        menu: {
          account: "Account",
          appearance: "Appearance",
          connections: "Connections",
          notifications: "Notifications",
          sessions: "Sessions",
          password: "Password",
        },
        pages: {
          account: {
            title: "Account",
            avatar: "Avatar",
            clickToChange: "Click avatar to change profile picture.",
            nameEmail: "Name & Email address",
            currentSignIn: "Current sign in",
            signedInAs: "You are signed in as {email}",
            deleteAccount: "Delete account",
            deleteDescription: "Permanently delete your account.",
          },
          appearance: {
            title: "Appearance",
            description:
              "Customize the appearance of the app. Automatically switch between day and night themes.",
          },
          connections: {
            title: "Connections",
            description:
              "You can connect your account to third-party services below.",
          },
          notifications: {
            title: "Notifications",
            description:
              "Choose how Polaris should remind you about care updates.",
            form: {
              cardTitle: "Reminder preferences",
              cardDescription:
                "Configure cadence, delivery channels, and reminder times.",
              enableLabel: "Enable reminders",
              enableDescription:
                "Reminders include daily digests of documents, AI summaries, and trial matches.",
              cadenceLabel: "Cadence",
              sendTimeLabel: "Reminder time (UTC)",
              timezoneLabel: "Timezone",
              timezoneFootnote:
                "Timezone selection is stored for future localisation.",
              channelsLabel: "Delivery channels",
              cadenceOptions: {
                daily: "Daily",
                weekly: "Weekly",
                monthly: "Monthly",
              },
              channelNames: { email: "Email", sms: "SMS", push: "Push" },
              save: "Save preferences",
              saving: "Saving...",
            },
            upcoming: {
              title: "Upcoming schedule",
              description: "Track the next planned send and recent deliveries.",
              nextReminder: "Next reminder",
              disabled: "Reminders are currently disabled.",
              recentTitle: "Recent deliveries",
              recentEmpty: "No reminder deliveries recorded yet.",
            },
            components: {
              stats: {
                cards: {
                  totalTitle: "送信総数",
                  totalSubtitle: "累計メール通知",
                  deliveredTitle: "配信成功",
                  deliveredSubtitle: "成功率 {rate}%",
                  failedTitle: "失敗",
                  failedSubtitle: "失敗率 {rate}%",
                  pendingTitle: "保留中",
                  pendingSubtitle: "配信待ち",
                },
                activity: {
                  title: "最近のアクティビティ",
                  description: "直近7日間のメール通知アクティビティ",
                  legendDaily: "日別アクティビティ",
                  legendSent: "送信",
                  legendFailed: "失敗",
                  emptyTitle: "最近のアクティビティはありません",
                  emptySubtitle: "通知のアクティビティがここに表示されます",
                },
                quick: {
                  title: "パフォーマンス指標",
                  description: "メール配信のパフォーマンス指標",
                  successRate: "配信成功率",
                  avgDaily: "1日あたりの平均送信数",
                  perDaySuffix: "/日",
                  systemHealth: "システムの健全性",
                  healthGood: "良好",
                  healthNeedsAttention: "要注意",
                },
              },
              history: {
                headerTitle: "メール履歴",
                headerDescription: "メール通知の履歴と配信ステータスを表示",
                totalTemplate: "合計 {count} 件の通知",
                searchPlaceholder: "通知を検索…",
                statusPlaceholder: "ステータスで絞り込む",
                filterAll: "すべてのステータス",
                filterSent: "送信済み",
                filterFailed: "失敗",
                filterPending: "保留中",
                filterCancelled: "キャンセル済み",
                emptyTitle: "通知が見つかりません",
                emptyAdjustFilters: "フィルターを調整してください",
                emptyWillAppear: "通知が送信されると、ここに表示されます",
                loadMore: "さらに読み込む（近日対応）",
                item: {
                  toPrefix: "宛先: ",
                  sentTemplate: "{date} に送信",
                  createdTemplate: "{date} に作成",
                  showMore: "さらに表示",
                  showLess: "表示を少なく",
                  idLabel: "通知ID:",
                  errorLabel: "エラー:",
                  templateLabel: "テンプレート:",
                },
              },
            },
          },
          email: {
            title: "Email Notifications",
            description:
              "Manage your email notification preferences and subscription.",
            cardTitle: "Email Settings",
            cardDescription:
              "Configure how and when you receive email notifications.",
            save: "Save Preferences",
            saving: "Saving...",
            enableLabel: "Enable Email Notifications",
            enableDescription: "Receive email notifications from Polaris",
            frequencyLabel: "Notification Frequency",
            frequencyHelp: "Choose how often you want to receive notifications",
            digestTimeLabel: "Digest Time",
            digestTimeHelp: "What time would you like to receive your digest?",
            categoriesLabel: "Notification Categories",
            categoriesDescription:
              "Choose which types of notifications you want to receive.",
            frequencyOptions: {
              instant: "Immediate",
              daily: "Daily",
              weekly: "Weekly",
              never: "Never",
            },
            categories: {
              appointments: {
                name: "Appointments",
                description:
                  "Receive notifications about upcoming appointments",
              },
              documents: {
                name: "Documents",
                description: "Get notified when new documents are uploaded",
              },
              messages: {
                name: "Messages",
                description: "Alerts for new messages from your care team",
              },
              biomarkers: {
                name: "Biomarkers",
                description: "Notifications for biomarker results and alerts",
              },
              tasks: {
                name: "Tasks & Reminders",
                description: "Reminders for tasks and due dates",
              },
              system: {
                name: "System Notifications",
                description:
                  "Important system updates and account notifications",
              },
              marketing: {
                name: "Marketing & Updates",
                description: "Product updates, tips, and newsletters",
              },
            },
          },
          password: {
            title: "Password",
            changeTitle: "Change your password",
            changeDescription:
              "If you have already set your password, you can update it here. If you have forgotten your password, please reset it below.",
            resetTitle: "Reset your password",
            resetDescription:
              "If you have forgotten your password, you can reset it here. Alternatively, if have signed up via Github / Google and more, you can set your password here too.",
            resetCta: "Reset password ↗",
          },
          sessions: {
            title: "Sessions",
            description:
              "If necessary, you can sign out of all other browser sessions. Some of your recent sessions are listed below, but this list may not be complete. If you think your account has been compromised, you should also update your password.",
          },
        },
      },
    },
  },
  ko: {
    languageName: "한국어",
    common: {
      home: "홈",
      actions: {
        signIn: "로그인",
        signUp: "회원가입",
        getStarted: "무료로 시작하기",
        startFreeToday: "지금 무료로 시작하기",
        seeHowItWorks: "동작 방식 보기",
      },
      languageSwitcher: {
        label: "언어",
        placeholder: "언어 선택",
      },
      passwordField: {
        show: "비밀번호 표시",
        hide: "비밀번호 숨기기",
      },
    },
    landing: {
      hero: {
        badge: "최신 연구 및 임상 시험 가이드",
        title: "확신을 가지고 건강 여정을 시작하세요",
        highlight: "나의 여정, 나의 결정, 그리고 든든한 지원",
        description:
          "Polaris는 환자와 가족을 위한 든든한 파트너입니다. 공감하는 AI가 제공하는 명확하고 개인화된 분석을 통해, 치료 과정의 매 순간 확신을 가지고 올바른 결정을 내릴 수 있도록 돕습니다.",
        primaryCta: "시작하기",
        secondaryCta: "서비스 소개",
        trustBadges: ["무료로 시작", "신용카드 불필요", "개인정보 최우선 보호"],
      },
      patients: {
        badge: "환자 및 가족",
        heading: "더 나은 치료 방법을 함께 찾아갑니다.",
        description:
          "첨단 AI 분석과 따뜻한 커뮤니티 지원을 통해, 진단을 이해하는 순간부터 새로운 희망이 될 임상 시험을 찾는 과정까지 Polaris가 함께합니다.",
        cta: "시작하기",
        features: {
          aiCompanion: {
            title: "나만의 AI 건강 파트너",
            description:
              "AI 파트너는 환자의 모든 건강 기록을 이해하고 분석합니다. 어려운 의학 정보를 쉽게 설명하고, 진료를 준비하며, 개인에게 맞는 치료 옵션과 임상 시험 정보를 안내해 드립니다.",
          },
          supportTeam: {
            title: "언제나 곁에 있는 지원팀",
            description:
              "투병 과정은 결코 혼자가 아닙니다. 가족과 친구를 초대하여 병원 일정을 관리하고, 치료 경과를 공유하며, 중요한 결정을 함께 상의하세요.",
          },
          documentHub: {
            title: "안전한 문서 보관함",
            description:
              "의료 기록을 안전하게 업로드하고 관리하세요. 검사 결과부터 영상 판독지까지 모든 문서를 체계적으로 정리하여 필요할 때 언제든 찾아볼 수 있습니다.",
          },
        },
      },
      caregivers: {
        badge: "보호자 및 지원팀",
        heading: "사랑하는 사람을 위해, 더 정확하고 확실하게 지원하세요.",
        description:
          "가족, 친구, 혹은 전문 간병인으로서 환자를 돕는 데 필요한 모든 도구와 정보를 제공합니다.",
        cta: "지원팀 참여하기",
        features: {
          monitor: {
            title: "한눈에 보는 환자 상태",
            description:
              "공유된 대시보드를 통해 환자의 상태를 실시간으로 확인할 수 있습니다. 일일이 연락하지 않아도 환자가 어떻게 지내는지 바로 알 수 있습니다.",
          },
          coordinate: {
            title: "원활한 소통과 케어",
            description:
              "환자와 안전하게 소통하며 증상 변화, 투약 일정, 병원 방문 계획을 실시간으로 공유받을 수 있습니다.",
          },
          assistant: {
            title: "지원팀을 위한 AI 어시스턴트",
            description:
              "데이터 기반의 분석을 통해 진료 시 어떤 질문을 해야 할지, 환자를 어떻게 도우면 좋을지 미리 준비하세요.",
          },
        },
      },
      howItWorks: {
        heading: "시작하는 방법은 간단합니다",
        description:
          "복잡한 설정이나 교육이 필요하지 않습니다. 몇 단계만 거치면 바로 케어 팀과 연결될 수 있습니다.",
        steps: {
          create: {
            step: "1",
            title: "계정 생성",
            description:
              "환자 또는 지원팀으로 가입하세요. 이메일만 있으면 2분 안에 완료됩니다.",
          },
          connect: {
            step: "2",
            title: "케어 팀 연결",
            description:
              "환자는 가족이나 친구를 초대하고, 초대받은 사람은 수락만 하면 바로 연결됩니다.",
          },
          manage: {
            step: "3",
            title: "함께 관리하는 건강 여정",
            description:
              "의료 기록을 올리고, 증상을 기록하고, AI의 분석을 받으며 체계적인 관리를 시작하세요.",
          },
        },
      },
      testimonials: {
        heading: "희망과 용기를 얻은 이야기",
        description:
          "Polaris와 함께 새로운 길을 찾은 환자와 가족들의 실제 후기입니다.",
        list: {
          sarah: {
            quote:
              "혼자였다면 절대 찾지 못했을 임상 시험 정보를 Polaris 덕분에 알게 되었습니다. AI가 제 상황에 딱 맞는 정보를 줬고, 가족들과 상의 끝에 희망을 가지고 도전할 수 있었습니다.",
            author: "Sarah M.",
            role: "환자",
          },
          david: {
            quote:
              "어머니의 주치의 선생님도 미처 생각지 못한 치료법을 AI가 제안해 줬습니다. 다음 진료 때 그 정보를 가져가서 상의했고, 덕분에 치료 계획을 긍정적으로 바꿀 수 있었습니다.",
            author: "David L.",
            role: "아들 & 보호자",
          },
          jennifer: {
            quote:
              "매주 아빠의 병세와 관련된 최신 연구 자료를 받아보고 있어요. 중요한 정보를 놓치지 않고 있다는 생각에 안심이 됩니다. 대시보드 덕분에 가족 모두가 아빠의 상태를 잘 알 수 있어요.",
            author: "Jennifer K.",
            role: "딸 & 케어 코디네이터",
          },
        },
      },
      cta: {
        heading: "더 나은 치료를 위한 여정, 오늘 시작하세요.",
        description:
          "AI 기반의 최신 연구 분석과 임상 시험 매칭을 통해 새로운 희망을 찾으세요. 가족과 친구들의 응원 속에서 함께 나아갈 수 있습니다.",
        primaryCta: "무료로 시작하기",
        secondaryCta: "로그인",
        footnote: "무료 시작 • 신용카드 불필요 • 언제든 해지 가능",
      },
      footer: {
        description:
          "따뜻한 AI 기술과 커뮤니티의 힘으로 환자와 가족이 최선의 건강 여정을 만들어가도록 돕습니다.",
        product: {
          title: "제품",
          links: {
            patients: "환자 및 가족",
            support: "보호자 및 지원팀",
            features: "주요 기능",
            pricing: "요금제",
          },
        },
        company: {
          title: "회사",
          links: {
            about: "회사 소개",
            privacy: "개인정보 처리방침",
            terms: "이용 약관",
            security: "보안",
          },
        },
        support: {
          title: "고객 지원",
          links: {
            docs: "문서",
            help: "고객센터",
            contact: "문의하기",
          },
        },
        legal:
          "© {year} {app}. All Rights Reserved. 본 서비스는 정보 제공을 목적으로 하며, 전문적인 의학적 조언, 진단 또는 치료를 대체할 수 없습니다. 건강 관련 문제는 반드시 전문 의료진과 상의하십시오.",
      },
    },
    auth: {
      common: {
        emailLabel: "이메일",
        passwordLabel: "비밀번호",
        nameLabel: "이름",
        newPasswordLabel: "새 비밀번호",
        confirmPasswordLabel: "새 비밀번호 확인",
        emailPlaceholder: "your.email@example.com",
        passwordPlaceholder: "비밀번호를 입력하세요",
        namePlaceholder: "이름을 입력하세요",
        forgotPasswordLink: "비밀번호 찾기",
        backToSignIn: "로그인 화면으로",
        orContinue: "또는",
        socialLoginWith: "{provider}로 계속하기",
        sessionExpired: "보안을 위해 로그아웃되었습니다. 다시 로그인해 주세요.",
      },
      signIn: {
        title: "환영합니다",
        description: "계정에 로그인하여 서비스를 이용하세요.",
        button: "로그인",
        buttonLoading: "로그인 중...",
        noAccount: "계정이 없으신가요?",
        noAccountCta: "회원가입",
      },
      signUp: {
        title: "회원가입",
        description:
          "회원가입 후 맞춤형 건강 정보와 지원을 받아보세요. 무료로 시작할 수 있습니다.",
        roleLegend: "가입 유형을 선택하세요",
        roleHelper:
          "경험을 맞춤화하는 데 도움이 됩니다. '지원팀'은 가족, 친구, 간병인을 포함합니다.",
        roles: {
          patient: {
            label: "환자 또는 가족",
            description: "나 자신 혹은 가족을 위해 건강 관리를 시작합니다.",
          },
          caregiver_support: {
            label: "지원팀 (보호자/간병인)",
            description: "환자를 돕고 지원하는 역할을 맡고 있습니다.",
          },
        },
        button: "계정 만들기",
        buttonLoading: "계정 생성 중...",
        terms: {
          template: "계속하면 {terms} 및 {privacy}에 동의하는 것입니다.",
          agreement:
            "저는 {terms} 및 {privacy}을(를) 읽고 동의하며 {medicalDisclaimer}을(를) 확인합니다.",
          termsLabel: "서비스 약관",
          privacyLabel: "개인정보 처리방침",
          medicalDisclaimerLabel: "의료 면책 조항",
        },
        hasAccount: "이미 계정이 있으신가요?",
        hasAccountCta: "로그인",
      },
      forgotPassword: {
        title: "비밀번호를 잊으셨나요?",
        description:
          "걱정하지 마세요. 이메일 주소를 입력하시면 비밀번호 재설정 링크를 보내드립니다.",
        placeholder: "이메일 주소를 입력하세요",
        button: "재설정 링크 보내기",
        buttonLoading: "전송 중...",
      },
      resetPassword: {
        title: "새 비밀번호 설정",
        description: "새로운 비밀번호를 설정해 주세요. 8자 이상이어야 합니다.",
        button: "비밀번호 재설정",
        buttonLoading: "재설정 중...",
      },
      completeProfile: {
        titleTemplate: "{name}님 환영합니다! 프로필을 완성해 주세요.",
        description:
          "몇 가지 정보를 더 입력하면 맞춤형 서비스를 제공받을 수 있습니다.",
        roleLegend: "주로 어떤 역할을 하시나요?",
        roleHelper:
          "Polaris 사용 목적을 이해하는 데 도움이 됩니다. 나중에 변경할 수 있습니다.",
        button: "프로필 완료",
        buttonLoading: "저장 중...",
      },
    },
    notFound: {
      message: "페이지를 찾을 수 없습니다.",
      detail: "요청하신 페이지가 존재하지 않거나 이동되었을 수 있습니다.",
    },
    todos: {
      title: "할 일",
      addTask: "할 일 추가",
      createTaskTitle: "새 할 일 만들기",
      createTaskDescription:
        "세부 정보, 우선순위, 마감일을 설정하여 새 할 일을 추가합니다.",
      noTasksFound: "할 일이 없습니다",
      noTasksFoundDetail: "필터를 조정하거나 새로운 할 일을 만들어보세요.",
      filters: {
        allTasks: "전체",
        overdue: "기한 지남",
        dueToday: "오늘까지",
        thisWeek: "이번 주",
        completed: "완료됨",
        allPriorities: "모든 우선순위",
        urgent: "긴급",
        high: "높음",
        normal: "보통",
        low: "낮음",
        allCategories: "모든 카테고리",
        medication: "약물",
        appointment: "약속",
        exercise: "운동",
        diet: "식단",
        labWork: "검사/진료",
        other: "기타",
      },
      form: {
        taskTitle: "제목",
        taskTitlePlaceholder: "할 일을 입력하세요",
        priority: "우선순위",
        selectPriority: "우선순위 선택",
        category: "카테고리",
        selectCategory: "카테고리 선택",
        dueDate: "마감일 (선택)",
        notes: "메모 (선택)",
        notesPlaceholder: "상세 내용이나 참고 사항을 입력하세요",
        addTask: "추가하기",
        addingTask: "추가 중...",
      },
      item: {
        overdueBy: "초과:",
        due: "마감:",
      },
    },
    userNav: {
      homePage: "홈",
      accountSettings: "계정 설정",
      adminPanel: "관리자",
      logout: "로그아웃",
    },
    dashboard: {
      title: "대시보드",
      uploadDocument: "문서 업로드",
      reviewTimeline: "타임라인 확인",
      inviteSupportTeam: "지원팀 초대",
      getSecondOpinion: "2차 소견 요청",
      greeting: "안녕하세요, {preferredName}님!",
      overview: {
        title: "대시보드",
        breadcrumb: "개요",
        welcomeBack: "환영합니다",
        healthSummary: "나의 건강 요약",
        pendingReviews: "검토 필요",
        document: "문서",
        documents: "문서",
        upcomingEvents: "예정된 일정",
        none: "없음",
        assistantStatus: "AI 상태",
        ready: "준비 완료",
        wakingUp: "준비 중",
        totalDocuments: "총 문서",
        timelineEventsTracked: "타임라인 이벤트",
        biomarkersTracked: "추적 중인 바이오마커",
        selfReportsThisWeek: "이번 주 기록",
        latestDocuments: "최근 문서",
        latestDocumentsDescription:
          "최근 추가된 문서와 처리 상태를 확인하세요.",
        buildYourHealthRecord: "건강 기록 시작하기",
        buildYourHealthRecordDescription:
          "첫 번째 의료 기록을 업로드해 보세요. Polaris가 자동으로 정리하고 요약해 드립니다.",
        uploadDocumentAction: "문서 업로드",
        autoExtractTip:
          "Polaris는 진단명, 약물, 바이오마커를 문서에서 자동으로 추출합니다.",
        untitledDocument: "제목 없음",
        uploaded: "업로드됨",
        recentTimelineEvents: "최근 타임라인",
        recentTimelineEventsDescription:
          "건강 여정의 주요 마일스톤과 활동입니다.",
        timelineStartsHere: "건강 타임라인의 시작",
        timelineStartsHereDescription:
          "문서를 추가하면 주요 마일스톤이 자동으로 생성됩니다. 직접 이벤트를 추가할 수도 있습니다.",
        openTimeline: "타임라인 열기",
        visitBrief: "진료 요약이 필요하신가요?",
        visitBriefDescription:
          "다음 진료를 위해 인쇄 가능한 요약본을 생성해 보세요.",
        createTimelineEntry: "이벤트 추가",
        biomarkerHighlights: "바이오마커 분석",
        biomarkerHighlightsDescription: "최신 검사 결과와 AI 분석 내용입니다.",
        trackedBiomarker: "추적 중인 바이오마커",
        trackedBiomarkers: "추적 중인 바이오마커",
        flaggedValue: "주의 필요 값",
        flaggedValues: "주의 필요 값",
        trackFirstBiomarker: "바이오마커 추적 시작",
        trackFirstBiomarkerDescription:
          "검사 결과를 기록하여 변화 추이를 확인하고, 중요한 변화에 대한 AI 알림을 받아보세요.",
        logBiomarker: "수치 기록하기",
        baselineLabsTip:
          "지난 90일간의 검사 결과를 입력하세요. 정상 범위를 벗어난 수치를 즉시 알려드립니다.",
        observed: "측정값",
        range: "정상 범위",
        selfReportedNotes: "나의 기록",
        selfReportedNotesDescription: "최근 기록한 증상과 메모입니다.",
        entryLogged: "기록됨",
        entriesLogged: "기록됨",
        categoryTracked: "추적 카테고리",
        categoriesTracked: "추적 카테고리",
        highSeverityNote: "심각도 높음",
        highSeverityNotes: "심각도 높음",
        captureHowYouFeel: "오늘의 상태 기록하기",
        captureHowYouFeelDescription:
          "증상, 기분, 약물 반응 등을 자유롭게 기록해 보세요. 치료 팀에 큰 도움이 됩니다.",
        addSelfReport: "기록 추가",
        sharingPatternTip:
          "지원팀과 공유하고 있나요? 태그를 활용하여 중요 업데이트를 알릴 수 있습니다.",
        symptom: "증상:",
        unableToLoadDashboard: "대시보드를 불러올 수 없습니다",
        unableToLoadDashboardDescription:
          "새로고침하거나 잠시 후 다시 시도해 주세요.",
      },
      caregiver: {
        title: "지원팀 대시보드",
        breadcrumb: "개요",
        welcomeBack: "{name}님, 환영합니다.",
        supportingPatient: "{count}명의 환자를 지원 중입니다.",
        supportingPatients: "{count}명의 환자를 지원 중입니다.",
        description:
          "초대 관리, 환자 상태 확인, 소통을 한 곳에서 할 수 있습니다.",
        activePatients: "지원 중인 환자",
        secureAccess: "접근 권한 보유",
        pendingInvitations: "초대 요청",
        waitingResponse: "응답 대기 중",
        unreadThreads: "읽지 않은 대화",
        newMessages: "새 메시지",
        activePatientsCount: "지원 중인 환자 ({count})",
        secureAccessDescription: "다음 환자의 데이터에 접근할 수 있습니다.",
        readyToSupport: "지원 준비 완료",
        readyToSupportDescription: "환자가 초대를 수락하면 이곳에 표시됩니다.",
        pendingInvitationsCount: "대기 중인 초대 ({count})",
        acceptInvitations: "초대를 수락하고 건강 관리를 함께하세요.",
        allCaughtUp: "모두 확인했습니다",
        noPendingInvitations: "대기 중인 초대가 없습니다.",
        relationship: "관계:",
        unreadMessages: "읽지 않은 메시지",
        upToDate: "최신 상태",
        joined: "참여함",
        invited: "초대됨",
        viewMessages: "메시지 보기",
        manageAccess: "권한 관리",
        invitationPending: "수락 대기 중",
        reviewInvitation: "초대 확인",
        justNow: "방금",
      },
      documents: {
        title: "문서 관리",
        breadcrumb: "문서",
        pageTitle: "문서 관리",
        pageDescription:
          "모든 의료 기록을 한곳에서 안전하게 관리하세요. AI가 기록을 분석하고 정리해 드립니다.",
        detail: {
          metaTitle: "문서",
          metaTitleDocument: "문서 뷰어",
          breadcrumb: "문서",
          breadcrumbDocument: "문서 상세",
          backToDocuments: "목록으로 돌아가기",
          document: "문서",
          documentDetail: "문서 상세 정보",
          uploaded: "업로드됨",
          source: "출처",
          assistantQuickTake: "AI 요약",
          notSummarized:
            "아직 요약되지 않은 문서입니다. 요약을 생성하려면 '다시 처리'를 시도해 보세요.",
          tokensProcessed: "{count} 토큰 처리됨",
          highlightedFindings: "주요 발견 사항",
          fullText: "전체 텍스트",
          clinicalNotes: "임상 노트",
          original: "원본 파일",
          inlineViewer: "미리보기",
          structuredTextNotAvailable:
            "텍스트 변환이 완료되지 않았습니다. OCR 처리가 끝난 후 다시 시도해 주세요.",
          reviewTab: "검토",
          reviewInstructions:
            "Markdown 형식의 요약을 수정할 수 있습니다. 수정된 내용은 AI 결과 대신 표시됩니다.",
          reviewPlaceholder:
            "환자와 어시스턴트에게 보여질 내용을 정리하여 입력하세요.",
          markAsReviewed: "검토 완료",
          reviewOptionalLabel: "선택 사항",
          notReviewedYet: "검토되지 않음",
          reviewStatusNotReviewed: "미검토",
          reviewedByCareTeam: "검토 완료됨",
          reprocessWithGemini: "Gemini로 다시 분석",
          reprocessing: "분석 중...",
          extractionDetails: "추출 정보",
          extractionModelLabel: "모델",
          extractionLatencyLabel: "소요 시간",
          extractionFileSizeLabel: "파일 크기",
          extractionStrategyLabel: "전략",
          extractionReviewedLabel: "검토 상태",
          manualReviewLabel: "수동 검토",
          geminiPdfLabel: "Gemini PDF",
          geminiImageLabel: "Gemini 이미지",
          downloadOriginal: "원본 다운로드",
          addNotePlaceholder: "메모나 특이사항 입력...",
          contextOptional: "추가 문맥 (선택)",
          useSelectedText: "선택한 텍스트 인용",
          pasteExcerptPlaceholder:
            "관련된 내용을 붙여넣거나 문서에서 중요한 부분을 선택하세요.",
          maxCharacters: "최대 500자. 메모와 함께 저장됩니다.",
          saving: "저장 중...",
          saveNote: "메모 저장",
          notesAndHighlights: "메모 및 하이라이트",
          noAnnotations:
            "작성된 메모가 없습니다. 치료팀과 상의할 내용이나 질문을 기록해 보세요.",
          added: "추가됨",
          documentMetadata: "문서 정보",
          operationalDetails: "처리 상태 및 추적 정보입니다.",
          priority: "우선순위",
          version: "v{version}",
          uploadedLabel: "업로드 일시",
          checksum: "파일 무결성(Checksum)",
          lastUpdate: "마지막 수정",
          archived: "보관됨",
          downloadOriginalButton: "원본 받기",
          openInNewTab: "새 탭에서 열기",
          documentDetails: "상세 정보",
          titleLabel: "제목",
          titlePlaceholder: "예: MRI 판독지, 혈액검사 결과",
          documentTypeLabel: "문서 유형",
          documentTypePlaceholder: "검사결과, 소견서, 처방전...",
          saveChanges: "변경사항 저장",
          retryIngestion: "재처리",
          jobStatus: {
            completed: "완료",
            failed: "실패",
            canceled: "취소됨",
            needsManualReview: "검토 필요",
            queued: "대기 중",
            processing: "처리 중...",
            contentIngestion: "파일 읽는 중...",
            geminiExtraction: "AI 분석 중...",
            structuredExtraction: "데이터 구조화 중...",
            entityPersistence: "저장 중...",
          },
          requeuing: "대기열 등록 중...",
          retryIngestionDescription:
            "문서를 다시 분석 대기열에 등록합니다. 처리가 멈췄거나 오류가 발생했을 때 사용하세요.",
          returnToStandardPriority: "일반 우선순위로 변경",
          escalateToHighPriority: "높은 우선순위로 변경",
          standardPriorityDescription: "일반 대기열에서 순차적으로 처리됩니다.",
          highPriorityDescription:
            "긴급 대기열로 이동하여 더 빠르게 처리됩니다.",
          updating: "업데이트 중...",
          dangerZone: "위험 구역",
          dangerZoneDescription:
            "삭제 시 문서와 관련된 모든 분석 데이터가 사라집니다.",
          deleteDocument: "문서 삭제",
          deleteDocumentTitle: "정말 삭제하시겠습니까?",
          deleteDocumentDescription:
            "이 작업은 되돌릴 수 없습니다. 원본 파일, 메모, AI 분석 결과가 모두 삭제됩니다.",
          cancel: "취소",
          delete: "삭제",
          deleting: "삭제 중...",
          aiInsight: "AI 분석",
          summariesGenerated: "문서 내용을 바탕으로 생성된 요약입니다.",
          notProcessed: "아직 AI 분석이 완료되지 않았습니다.",
          tokensProcessedLabel: "처리 토큰: {count}",
          processingHistory: "처리 이력",
          queueAttempts: "처리 시도 및 오류 로그입니다.",
          noJobs: "처리 기록이 없습니다.",
          queued: "대기 중",
          status: "상태",
          attempts: "시도 횟수",
          completed: "완료",
          error: "오류",
          extractedEntities: "추출 데이터",
          structuredValues: "분석을 통해 추출된 정형 데이터입니다.",
          noEntities: "추출된 데이터가 없습니다.",
          type: "유형",
          value: "값",
          confidence: "신뢰도",
          revisionHistory: "수정 이력",
          loggedActions: "문서와 관련된 작업 기록입니다.",
          exportAudit: "기록 내보내기 (CSV)",
          noRevisions: "수정 이력이 없습니다.",
        },
      },
      assistant: {
        breadcrumb: "AI 비서",
        heroTitle: "AI 비서 작업 공간",
        heroDescription:
          "맥락을 이해하는 AI와 대화하며 건강 궁금증을 해결하고, 필요한 정보를 바로 확인하세요.",
        sidebar: {
          title: "대화 목록",
          description: "이전 대화를 이어가거나 새로운 대화를 시작하세요.",
          newChatAria: "새 대화 시작",
          empty: "대화 내역이 없습니다. AI와 새로운 대화를 시작해 보세요.",
        },
        header: {
          newConversation: "새로운 대화",
          updatedAgo: "{distance} 전 업데이트",
          readyFirstMessage: "대화를 시작할 준비가 되었습니다.",
          messagesCount: "메시지 {count}개",
        },
        input: {
          placeholder: "요약 요청, 다음 단계, 또는 궁금한 점을 물어보세요...",
        },
        toasts: {
          sendFailed: "메시지 전송에 실패했습니다. 다시 시도해 주세요.",
          selectConversation: "메시지를 보내려면 대화를 선택하세요.",
          waitStreaming: "답변이 완료될 때까지 기다려 주세요.",
        },
        stats: {
          online: "대화 가능",
          idle: "대기 중",
          prompts: "질문",
          responses: "답변",
          thisWeek: "이번 주",
          flagged: "중요 표시",
          biomarkers: "바이오마커",
          latestDoc: "최근 문서:",
          untitled: "제목 없음",
          nextEvent: "다음 일정:",
          onDate: "일시:",
        },
        empty: {
          title: "무엇을 도와드릴까요?",
          description:
            "건강 기록에 대해 질문하거나, 진료를 준비하고, 요약 정보를 요청해 보세요. Polaris AI가 언제나 곁에서 도와드립니다.",
          features: {
            documentAnalysis: "문서 분석",
            visitPreparation: "진료 준비",
            healthSummaries: "건강 요약",
            biomarkerInsights: "수치 변화 분석",
          },
        },
      },
      messages: {
        breadcrumb: "메시지",
        pageTitle: "보안 메시지",
        pageDescriptionPatient: "지원팀과 안전하게 소통하세요.",
        pageDescriptionCaregiver: "환자와 안전하게 소통하세요.",
        threadsTitle: "대화 목록",
        emptyThreads: {
          title: "대화가 없습니다",
          descriptionPatient:
            "가족이나 친구를 지원팀에 초대하여 대화를 시작해 보세요.",
          descriptionCaregiver:
            "환자가 귀하를 초대하면 여기서 대화를 나눌 수 있습니다.",
        },
        selectThread: {
          title: "대화를 선택하세요",
          description: "목록에서 대화 상대를 선택하여 메시지를 확인하세요.",
        },
        threadItem: {
          noMessages: "메시지 없음",
        },
        input: {
          label: "메시지 입력",
          placeholder: "메시지를 입력하세요... (Cmd/Ctrl + Enter로 전송)",
          shortcutHint: "Cmd/Ctrl + Enter로 전송",
          sendAria: "메시지 전송",
        },
        toasts: {
          sent: "메시지가 전송되었습니다.",
          sentLive: "메시지가 성공적으로 전송되었습니다.",
          sendFailed: "메시지 전송 실패",
        },
      },
      caregivers: {
        breadcrumb: "지원팀",
        pageTitle: "나의 지원팀",
        pageDescriptionTemplate:
          "{name}님, 가족이나 친구를 초대하여 건강 정보를 안전하게 공유하세요. 언제든지 접근 권한을 제어하거나 취소할 수 있습니다.",
        invite: {
          title: "지원팀 초대",
          description:
            "초대 이메일을 발송합니다. 상대방이 계정을 생성하거나 로그인하여 수락해야 합니다.",
          form: {
            emailLabel: "이메일",
            emailPlaceholder: "support@example.com",
            relationshipLabel: "관계 (선택)",
            relationshipPlaceholder: "어머니, 배우자, 친구 등",
            sendButton: "초대장 보내기",
          },
        },
        empty: {
          title: "아직 지원팀 멤버가 없습니다",
          description: "건강 정보를 안전하게 공유할 사람을 초대해 보세요.",
        },
        active: {
          title: "활성 지원팀 ({count})",
          description: "정보 접근이 허용된 지원팀 멤버입니다.",
        },
        pending: {
          title: "대기 중인 초대 ({count})",
          description: "초대 수락을 기다리는 중입니다.",
        },
        revoked: {
          title: "취소된 접근 권한 ({count})",
          description: "더 이상 접근할 수 없는 멤버입니다.",
        },
        card: {
          access: {
            canEditTitle: "편집 가능",
            canEditDescription: "데이터를 추가하거나 수정할 수 있습니다.",
            viewOnlyTitle: "보기 전용",
            viewOnlyDescription:
              "업데이트를 볼 수 있지만 수정할 수는 없습니다.",
            editToggleLabel: "편집 권한",
            editToggleAriaEnable: "{name}님의 편집 권한 켜기",
            editToggleAriaDisable: "{name}님의 편집 권한 끄기",
          },
          meta: {
            invited: "{time}에 초대됨",
            accepted: "{time}에 수락됨",
            revoked: "{time}에 취소됨",
          },
          revokeButton: "권한 취소",
          sendingInvitation: "초대장 보내는 중...",
          pending: "대기 중",
          status: {
            pending: "대기 중",
            accepted: "수락됨",
            revoked: "취소됨",
          },
        },
        toasts: {
          inviteSent: "초대장이 발송되었습니다.",
          accessRevoked: "접근 권한이 취소되었습니다.",
          permissionsUpdated: "지원팀 권한이 업데이트되었습니다.",
        },
      },
      patients: {
        breadcrumb: "나의 환자",
        pageTitle: "나의 환자",
        pageDescriptionTemplate:
          "{name}님, 귀하를 초대한 환자의 건강 데이터에 안전하게 접근할 수 있습니다. 건강 기록을 확인하고 보안 메시지를 통해 소통하세요.",
        empty: {
          title: "아직 환자가 없습니다",
          description:
            "환자가 지원팀에 초대할 때까지 기다려 주세요. 수락하면 여기에 표시됩니다.",
        },
        active: {
          title: "활성 환자 ({count})",
          description: "건강 데이터 및 메시지 접근이 가능합니다.",
        },
        pending: {
          title: "대기 중인 초대 ({count})",
          description: "초대를 받았으나 아직 수락하지 않았습니다.",
        },
        card: {
          relationshipPrefix: "관계: {relationship}",
          status: {
            pending: "대기 중",
            accepted: "수락됨",
            revoked: "취소됨",
          },
          meta: { invited: "{time}에 초대됨", accepted: "{time}에 수락됨" },
          actions: {
            message: "메시지",
            acceptInvitation: "초대 수락",
          },
          pending: "대기 중",
        },
      },
      timeline: {
        breadcrumb: "타임라인",
        pageTitle: "건강 타임라인",
        pageDescription: "주요 이벤트, 문서, 마일스톤을 시간순으로 확인하세요.",
        dateRange: {
          all: "전체 기간",
          last3m: "최근 3개월",
          last6m: "최근 6개월",
          last1y: "최근 1년",
        },
        dateAgo: {
          today: "오늘",
          daysAgoTemplate: "{count}일 전",
        },
        moreEventsTemplate: "+{count}개 더보기",
        filters: {
          label: "타임라인 필터",
          placeholder: "이벤트 유형 선택",
          allEvents: "모든 이벤트",
        },
        views: { enhanced: "상세 보기", classic: "기본 보기" },
        showingCount: "총 {total}개 중 {filtered}개 표시",
        actions: { print: "타임라인 인쇄", exportCsv: "CSV 내보내기" },
        empty:
          "조건에 맞는 이벤트가 없습니다. 문서나 건강 정보를 추가하면 타임라인이 자동으로 생성됩니다.",
        group: { unscheduled: "일정 미정" },
        event: { sourceLinked: "출처: 연결된 문서" },
        csv: {
          headers: {
            date: "날짜",
            type: "유형",
            title: "제목",
            description: "설명",
            documentId: "문서 ID",
            status: "상태",
          },
        },
      },
      selfReports: {
        breadcrumb: "자가 보고",
        pageTitle: "자가 보고 노트",
        pageDescription: "매일의 증상, 컨디션, 특이사항을 기록하세요.",
        filter: {
          label: "필터",
          placeholder: "카테고리 선택",
          all: "모든 카테고리",
        },
        empty:
          "기록된 노트가 없습니다. 새로운 노트를 추가하여 AI에게 상태를 알려주세요.",
        list: { symptom: "증상: {value}", severity: "심각도: {value}" },
        dialog: {
          trigger: "노트 추가",
          title: "자가 보고 추가",
          description:
            "진료 사이에 변화를 추적할 수 있도록 간단한 업데이트를 기록하세요.",
          form: {
            categoryLabel: "카테고리",
            categoryPlaceholder: "예: 증상, 기분",
            categorySuggestionsLabel: "추천 카테고리",
            categorySuggestions: {
              symptom: "증상",
              mood: "기분",
              medication: "약물",
              treatment: "치료",
              sleep: "수면",
              energy: "활력",
            },
            recordedLabel: "기록 일시",
            symptomLabel: "증상 (선택)",
            symptomPlaceholder: "어떤 변화가 있었나요?",
            severityLabel: "심각도",
            severityPlaceholder: "심각도 선택",
            notesLabel: "메모",
            notesPlaceholder: "느낀 점이나 특이사항을 자세히 적어주세요.",
            saveButton: "저장하기",
            saving: "저장 중...",
            cancel: "취소",
          },
        },
        toasts: {
          saved: "자가 보고가 저장되었습니다.",
          saveError: "저장하지 못했습니다. 다시 시도해 주세요.",
          invalid: "입력 내용을 확인해 주세요.",
        },
      },
      trials: {
        breadcrumb: "임상 시험",
        pageTitle: "임상 시험 탐색",
        pageDescriptionTemplate:
          "{name}님, Polaris의 추천과 심층 분석이 결합된 맞춤형 임상 시험입니다. 적합성을 확인하고 필터를 적용하여, 의료진과 상의할 수 있는 요약본을 만들어보세요.",
        empty: {
          title: "임상 시험 찾는 중",
          description:
            "Polaris가 건강 기록을 분석하여 귀하에게 적합한 임상 시험을 찾고 있습니다.",
          ctaLabel: "문서 목록으로 돌아가기",
        },
        wizard: {
          eligibility: {
            title: "적합성 확인",
            description:
              "추천된 임상 시험이 귀하의 조건에 맞는지 확인해 보세요.",
          },
          filters: {
            title: "필터 및 선택",
            description:
              "위치나 임상 단계 등의 필터를 사용하여 목록을 좁혀보세요.",
          },
          share: {
            title: "요약 공유",
            description: "의사나 지원팀과 공유할 수 있는 요약본을 생성합니다.",
          },
        },
        hero: {
          title: "임상 시험 탐색 마법사",
          descriptionTemplate:
            "{name}님, Polaris의 추천과 심층 분석이 결합된 맞춤형 임상 시험입니다. 적합성을 확인하고 필터를 적용하여, 의료진과 상의할 수 있는 요약본을 만들어보세요.",
        },
        eligibility: {
          headerTitle: "추천 임상 시험",
          headerDescriptionTemplate:
            "Polaris가 {total}개의 임상 시험을 분석하여 귀하의 건강 프로필에 가장 적합한 결과를 선정했습니다.",
          continueToFilters: "필터 단계로 이동",
          labels: {
            location: "위치",
            score: "점수",
            matchedCriteria: "일치하는 조건",
            noCriteria: "조건 정보 없음",
            nextSteps: "다음 단계 / 필요 정보",
            nothingOutstanding: "특이사항 없음",
            matchedOn: "매칭 일시: {time}",
          },
          infoTitle: "Polaris 매칭 점수 산정 방식",
          infoDescription:
            "바이오마커, 병기, 이전 치료 이력, 위치 등을 종합적으로 고려하여 점수를 매깁니다. 점수가 높을수록 귀하에게 적합할 가능성이 높으며, 몇 가지 정보만 더 확인하면 참여 가능성을 알 수 있습니다.",
          badge: {
            recommendation: "Polaris 추천",
            research: "심층 분석",
          },
          statusUnknown: "상태 알 수 없음",
        },
        filters: {
          headerTitle: "필터 및 선택",
          subtextTemplate:
            "총 {total}개 중 {shown}개 표시. 요약본에 포함할 임상 시험을 선택하세요.",
          actions: {
            selectAllFiltered: "필터된 항목 전체 선택",
            clearSelection: "선택 해제",
            continueToShare: "공유 단계로 이동",
          },
          groups: {
            location: "위치",
            decision: "결정",
            status: "상태",
            all: "전체",
          },
          card: {
            sourceRecommendation: "추천",
            sourceResearch: "심층 분석",
            statusUnknown: "상태 알 수 없음",
            phasePrefix: "{phase}상",
            remote: "원격",
            scoreLabel: "점수 {score}",
            includeInSummary: "요약에 포함",
            selected: "선택됨",
            addToSummary: "요약에 추가",
          },
          empty: "조건에 맞는 임상 시험이 없습니다. 필터 조건을 변경해 보세요.",
        },
        share: {
          headerTitle: "공유용 요약본",
          headerDescription:
            "강조하고 싶은 임상 시험을 선택하여 지원팀이나 의료진에게 보여줄 요약본을 생성하세요.",
          actions: {
            back: "뒤로",
            preparing: "준비 중...",
            copySummary: "요약 복사 ({count}개)",
          },
          info: {
            title: "요약본 활용 팁",
            description:
              "이 요약본에는 임상 시험의 핵심 내용, 적합성 점수, 중요 세부 사항이 포함되어 있어 의료진과 빠르게 상의할 수 있습니다. Polaris Assistant에게 이 요약을 전달하여 다음 단계에 대한 도움을 받을 수도 있습니다.",
            openAssistant: "AI 비서 열기",
          },
          selectedTrials: "선택된 임상 시험",
          adjustFilters:
            "필터를 조정하여 요약에 포함할 다른 임상 시험을 찾아보세요.",
          summaryPreview: "요약 미리보기",
          readyBadge: "공유 준비 완료",
          placeholder:
            "임상 시험을 선택하고 '요약 복사'를 클릭하여 공유 가능한 내용을 생성하세요.",
          toasts: {
            copied: "요약본이 클립보드에 복사되었습니다.",
            readyTitle: "요약 준비 완료",
            readyDescription: "아래 미리보기에서 내용을 확인하고 복사하세요.",
            selectAtLeastOne: "최소 하나의 임상 시험을 선택해야 합니다.",
          },
        },
        detailModal: {
          title: "상세 정보",
          viewOnCtGov: "ClinicalTrials.gov에서 보기",
          close: "닫기",
          sections: {
            overview: "개요",
            eligibility: "적합성 평가",
            criteria: "일치 조건",
            missingInfo: "누락된 정보",
          },
          labels: {
            nctId: "NCT ID",
            title: "제목",
            status: "상태",
            phase: "단계",
            location: "위치",
            sponsor: "의뢰자",
            decision: "결정",
            rationale: "근거",
            matchLevel: "일치 수준",
            score: "점수",
            matchedOn: "매칭 일시",
            source: "출처",
            none: "없음",
            notSpecified: "명시되지 않음",
          },
        },
      },
      guidelines: {
        breadcrumb: "가이드라인",
        pageTitle: "가이드라인 분석",
        pageDescription:
          "Polaris는 NCCN과 같은 공신력 있는 임상 가이드라인을 바탕으로 귀하의 치료 계획을 분석합니다. 표준 치료와 얼마나 일치하는지, 의사와 상의해야 할 부분은 무엇인지 확인해 보세요.",
        empty: {
          title: "가이드라인 분석 준비 중",
          description:
            "건강 기록을 추가하면 Polaris가 표준 임상 가이드라인과 비교하여 치료 계획의 적합성을 분석해 드립니다.",
          cta: "문서 업로드",
        },
        secondOpinion: {
          title: "AI 2차 소견",
          form: {
            placeholder: "선택 사항: 구체적인 질문이나 우려 사항을 적어주세요",
            generate: "2차 소견 생성",
            generating: "생성 중...",
          },
          toasts: {
            draftedTitle: "2차 소견 초안 생성됨",
            draftedDescription:
              "이 가이드라인에 대한 임상 요약을 추가했습니다.",
            errorTitle: "생성 실패",
            errorDescription: "잠시 후 다시 시도해 주세요.",
          },
          display: {
            draftedAtTemplate: "작성 일시: {time}",
            recently: "최근",
            clinicianOverview: "임상 개요",
            keyFindings: "주요 소견",
            concerns: "우려 사항",
            recommendedActions: "권장 조치",
            questionsForOncologist: "주치의에게 물어볼 질문",
            promptedWithPrefix: "사용자 입력:",
          },
        },
        header: {
          badgePending: "분석 대기 중",
          updated: "{time} 업데이트",
          ringAverageLabel: "평균 일치도",
          ringAverageCaption: "전체 평균 점수: {avg}/100",
          aligned: "일치",
          partial: "부분 일치",
          needsAttention: "주의 필요",
        },
        howItWorks: {
          title: "분석 원리",
          description:
            "기록된 치료법, 바이오마커, 추적 관찰 계획을 표준 임상 경로와 비교합니다. 점수표를 통해 잘 진행되고 있는 부분, 부분적으로 완료된 부분, 그리고 의사와 상의가 필요한 부분을 한눈에 파악할 수 있습니다.",
          badges: {
            nccn: "NCCN 기반",
            sourced: "문서 근거",
            readyToShare: "공유 가능",
          },
          actions: {
            askAssistant: "AI 비서에게 질문",
            askAssistantToastTitle: "비서 준비 완료",
            askAssistantToastDesc:
              "어떤 가이드라인을 자세히 볼지 말해주시면 대화 주제를 준비해 드립니다.",
            reviewDocuments: "근거 문서 검토",
            restart: "분석 다시 시작",
            restartPending: "다시 시작 중...",
            restartToastTitle: "재시작 요청됨",
            restartToastDescription:
              "점수표를 다시 생성하고 있습니다. 잠시 후 페이지를 새로고침해 주세요.",
            restartToastErrorTitle: "재시작 실패",
            restartToastErrorDescription:
              "분석을 다시 시작할 수 없습니다. 잠시 후 다시 시도하거나 지원팀에 문의하세요.",
            analyzeToastTitle: "분석 시작됨",
            analyzeToastDescription:
              "NCCN 일치도를 다시 계산하고 있습니다. 곧 확인하실 수 있습니다.",
            analyzeToastErrorTitle: "분석 시작 실패",
            analyzeToastErrorDescription:
              "다시 시도하거나 지원팀에 문의해 주세요.",
          },
        },
        card: {
          alignmentLabel: "가이드라인 일치도",
          updated: "{time} 업데이트",
          noSummary: "요약 없음",
          sections: {
            summary: "요약",
            recommendations: "권장 사항",
            gaps: "보완할 점",
            education: "교육 자료",
          },
          statusPending: "상태 대기 중",
          status: {
            analysisFailed: "분석 실패",
            initializing: "초기화 중...",
            loadingContext: "환자 컨텍스트 로드 중...",
            analyzingCompliance: "일치도 분석 중...",
            pending: "대기 중...",
          },
          alignmentScore: "일치 점수: {score} / 100",
        },
      },
      deepSearch: {
        breadcrumb: "심층 검색",
        pageTitle: "심층 검색 연구",
        pageDescription:
          "Gemini와 Google 검색을 연동하여 최신 치료 옵션, 임상 근거, 관련 문헌을 귀하의 프로필에 맞춰 심층적으로 조사합니다.",
        newSearch: {
          label: "어떤 주제를 조사할까요?",
          title: "새 검색 시작",
          description:
            "알고 싶은 임상적 질문이나 치료 결정에 대해 설명해 주세요.",
          placeholder:
            "예: CDK4/6 억제제 내성 후 전이성 유방암(ER+/HER2-)에 대한 표적 치료 및 병용 요법 조사",
          button: "심층 검색 시작",
          buttonLoading: "시작하는 중...",
          helper:
            "Gemini와 Google 검색을 활용하여 3단계 심층 조사를 수행합니다. 광범위한 검색으로 시작하여, 유망한 단서를 깊이 파고들고, 사례 연구와 임상 시험으로 검증합니다.",
          badges: {
            geminiWithSearch: "Gemini 3.0 + Google 검색",
            rounds: "3단계 조사",
            references: "참고 문헌: 인용 + 선별된 출처",
          },
          toastSuccess:
            "심층 검색이 대기열에 추가되었습니다. 완료되면 알려드리겠습니다.",
          toastError: "심층 검색을 시작할 수 없습니다. 다시 시도해 주세요.",
        },
        previousSearches: {
          title: "이전 검색 기록",
          description:
            "보고서를 선택하여 전체 결과, 단계별 상세 내용, 참고 문헌을 확인하세요.",
          empty:
            "검색 기록이 없습니다. 위에서 첫 번째 심층 검색을 시작해 보세요.",
        },
        reportViewer: {
          disclaimer:
            "심층 검색은 3단계 자동화 프로세스로 진행됩니다. 결과는 전문적인 의학적 조언을 대체할 수 없습니다.",
          emptyTitle: "심층 검색 보고서",
          emptyDescription: "결과를 보려면 이전 검색을 선택하세요.",
          emptyHelper:
            "새로운 심층 검색을 시작하여 인용 문헌이 포함된 맞춤형 보고서를 받아보세요.",
          headerTitle: "Gemini 심층 검색",
          status: {
            completed: "완료",
            failed: "실패",
            researching: "조사 중",
            queued: "대기 중",
            round1: "1단계: 전체 탐색 (광범위)",
            round2: "2단계: 심층 분석",
            round3: "3단계: 검증 및 확인",
            generating: "최종 보고서 생성 중...",
          },
          progressLabel: "진행 상황",
          patientContext: {
            title: "환자 컨텍스트",
            description: "조사 과정에 공유된 요약 정보 및 바이오마커입니다.",
            contextTitle: "컨텍스트 요약",
            contextEmpty: "컨텍스트 정보가 없습니다.",
            biomarkerTitle: "바이오마커 요약",
            biomarkerEmpty: "바이오마커 데이터가 없습니다.",
          },
          rounds: {
            title: "조사 단계",
            description:
              "각 단계는 이전 단계의 결과를 바탕으로 더 높은 품질의 근거를 찾아냅니다.",
            awaitingFirst: "1단계 결과를 기다리는 중...",
            queuedTemplate: "{count}단계 대기 중...",
            badgeTemplate: "{n}단계",
            inProgress: "진행 중",
            toggleDetails: "상세 내용 보기/숨기기",
            queryPrefix: "질문:",
            keyFindings: "주요 발견",
            recommendationsTitle: "추천 다음 단계",
          },
          mainReport: {
            title: "메인 보고서",
            description:
              "모든 단계가 완료된 후 생성되는 최종 Markdown 보고서입니다. 인용 문헌이 포함됩니다.",
            pending: "모든 단계가 완료되면 최종 보고서가 여기에 표시됩니다.",
          },
          references: {
            title: "참고 문헌",
            description: "본문 내 인용은 아래 출처 목록과 연결됩니다.",
          },
        },
        reportCard: {
          status: {
            queued: "대기 중",
            processing: "처리 중",
            completed: "완료",
            failed: "실패",
          },
          inProgress: "진행 중",
          citationsLabel: "인용",
          readyLabel: "보고서 준비됨",
          roundProgressTemplate: "진행률: {done} / {total} 단계",
        },
        citations: {
          empty: "최소 한 단계가 완료되면 인용 문헌이 여기에 표시됩니다.",
          viewSource: "원문 보기",
          publishedPrefix: "발행: ",
          accessedPrefix: "접속: ",
        },
      },
      marketplace: {
        breadcrumb: "데이터 마켓플레이스",
        pageTitle: "데이터 기여 마켓플레이스",
        pageDescriptionTemplate:
          "{name}님, Polaris에서는 귀하가 원할 때 연구에 참여할 수 있습니다. 한곳에서 캠페인을 검토하고, 동의를 관리하고, 보상을 확인하세요.",
        empty: {
          title: "참여 가능한 기여 캠페인 없음",
          description:
            "Polaris가 귀하에게 적합한 연구 캠페인을 찾을 수 있도록 더 많은 데이터가 필요합니다. 문서가 업로드되고 분석되면 여기에 표시됩니다.",
          cta: "문서 검토",
        },
        header: { matches: "{count}개의 활성 매칭" },
        safety: {
          title: "3단계 안전 장치",
          bullets: {
            consent: "동의 제어판에서 모든 공유를 직접 관리합니다.",
            payout: "투명한 보상 지급 상태.",
            exports: "전체 내보내기 기록 및 감사 추적.",
          },
        },
        protection: {
          title: "데이터 보호 방식",
          description:
            "모든 캠페인은 주최 기관, 보상, 요청 데이터 유형, 처리 일정을 공개합니다. 언제든지 즉시 동의를 철회할 수 있으며, 데이터가 처리되면 지급 대기열에 업데이트됩니다.",
          badges: {
            consentLogged: "동의 기록됨",
            payoutTracked: "지급 추적됨",
            exportAudited: "내보내기 감사됨",
          },
          assistant: {
            button: "Polaris 비서에게 동의서 검토 요청",
            toastTitle: "도움이 필요하신가요?",
            toastDescription:
              "비서가 연구 코디네이터에게 물어볼 질문을 작성해 드립니다.",
          },
        },
        cohortMatches: {
          title: "코호트 매칭",
          description:
            "매일 밤 자동화 시스템이 코호트 필터와 귀하의 최신 기록을 비교합니다. 동의하기 전에 아래 매칭 내용을 검토하세요.",
          empty:
            "아직 코호트 매칭이 없습니다. 새 기록을 업로드하거나 다음 갱신 후 다시 확인해 주세요.",
          table: {
            campaign: "캠페인",
            reason: "사유",
            matchedAt: "매칭 일시",
          },
          unknownCampaign: "알 수 없는 캠페인",
          reasonFallback: "코호트 기준 충족",
        },
        campaigns: {
          title: "캠페인",
          description:
            "참여 가능한 프로그램을 둘러보고, 원할 때 동의를 켜거나 끌 수 있습니다.",
          organizationFallback: "독립 연구",
          badge: { consented: "동의됨", review: "검토" },
          rewardLabel: "보상 {amount}",
        },
        consent: {
          title: "동의 제어판",
          description:
            "선택한 캠페인에 대한 접근 권한을 부여, 검토 또는 철회합니다. 변경 사항은 즉시 적용됩니다.",
          status: {
            pending: "검토 대기 중",
            active: "동의 활성",
            revoked: "철회됨",
          },
          rewardLedger: {
            title: "보상 원장",
            empty:
              "아직 기록된 보상이 없습니다. 데이터가 처리되면 여기에 항목이 나타납니다.",
            table: {
              amount: "금액",
              type: "유형",
              status: "상태",
              notes: "비고",
            },
          },
          exports: {
            title: "투명성 타임라인",
            empty:
              "아직 내보내기가 수행되지 않았습니다. 데이터가 공유되면 지급 참조와 함께 기록이 표시됩니다.",
            table: {
              exported: "내보내짐",
              dataTypes: "데이터 유형",
              records: "기록",
              paymentStatus: "지급 상태",
            },
          },
          batches: {
            title: "지급 배치",
            caption: "마켓플레이스 지급을 위해 제출된 최근 지급 배치",
            table: {
              batch: "배치",
              processor: "처리자",
              items: "항목",
              submitted: "제출됨",
              status: "상태",
            },
          },
        },
        tips: {
          title: "마켓플레이스 팁",
          description: "다음 사항을 기억하여 주도권을 유지하세요.",
          entries: {
            reviewConsent: {
              title: "동의서 PDF 검토",
              description:
                "각 캠페인은 법적 구속력이 있는 동의서 전문과 연결됩니다. Polaris는 감사를 위해 모든 버전을 저장합니다.",
            },
            trackPayouts: {
              title: "지급 추적",
              description:
                "지급 보류 상태는 처리자가 배치를 대기열에 넣으면 제출됨으로 변경됩니다. 비서 패널에서 알림을 보내드립니다.",
            },
            controlExports: {
              title: "내보내기 제어",
              description:
                "언제든지 자신의 내보내기 기록을 다운로드하거나 공유를 철회할 수 있습니다. Polaris는 모든 파트너에게 자동으로 업데이트를 알립니다.",
            },
          },
        },
      },
      biomarkers: {
        breadcrumb: "Biomarkers",
        pageTitle: "Biomarker Tracking",
        pageDescription:
          "Track your lab results over time, see how they compare to reference ranges, and get AI-powered alerts on important changes.",
        header: {
          showingTemplate:
            "Showing {biomarkers} biomarker(s) · {readings} total readings · {flagged} outside range",
          toggleAll: "Show all",
          toggleFlaggedOnly: "Outside Range Only",
        },
        empty:
          "No results for this filter. Add your first lab result to start tracking your trends.",
        table: {
          biomarker: "Biomarker",
          trend: "Trend",
          latestValue: "Latest value",
          referenceRange: "Reference range",
          date: "Date",
          status: "Status",
        },
        card: {
          readingsCount: "{count} reading(s)",
          trendAria: "Biomarker trend for {biomarker}",
          latestValue: "Latest value",
          referenceRange: "Reference range",
          date: "Date",
          status: "Status",
        },
        status: {
          noRange: "No Range Set",
          noRangeHelper: "Reference range not provided",
          above: "Above range",
          aboveHelper: "Target ≤ {max}",
          below: "Below range",
          belowHelper: "Target ≥ {min}",
          within: "Within range",
          withinHelper: "On target",
        },
        dialog: {
          trigger: "Add reading",
          title: "Add biomarker reading",
          description:
            "Log a new lab result to keep your trends up-to-date and get immediate feedback on how it compares to reference ranges.",
          form: {
            biomarkerLabel: "Biomarker",
            biomarkerPlaceholder: "e.g. CA-125",
            valueLabel: "Value",
            unitLabel: "Unit",
            unitPlaceholder: "mg/dL",
            refMinLabel: "Reference Range (Min)",
            refMaxLabel: "Reference Range (Max)",
            optionalPlaceholder: "Optional",
            observedLabel: "Observed on",
            saveButton: "Save reading",
            saving: "Saving...",
            cancel: "Cancel",
          },
        },
        toasts: {
          saved: "Biomarker reading saved.",
          saveError: "We couldn't save that biomarker reading. Try again.",
          invalid: "입력 내용을 확인해 주세요.",
        },
      },

      settings: {
        menu: {
          account: "계정",
          appearance: "화면 설정",
          connections: "연동 관리",
          notifications: "알림",
          sessions: "세션",
          password: "비밀번호",
        },
        pages: {
          account: {
            title: "계정",
            avatar: "프로필 사진",
            clickToChange: "사진을 변경하려면 클릭하세요.",
            nameEmail: "이름 & 이메일",
            currentSignIn: "현재 로그인",
            signedInAs: "현재 로그인된 계정: {email}",
            deleteAccount: "계정 삭제",
            deleteDescription: "계정을 영구적으로 삭제합니다.",
          },
          appearance: {
            title: "화면 설정",
            description:
              "앱의 화면 스타일을 설정합니다. 라이트 모드와 다크 모드를 자동으로 전환할 수 있습니다.",
          },
          connections: {
            title: "연동 관리",
            description: "타사 서비스와 계정을 연결할 수 있습니다.",
          },
          notifications: {
            title: "알림",
            description: "Polaris가 보내는 알림을 어떻게 받을지 설정하세요.",
            form: {
              cardTitle: "알림 환경설정",
              cardDescription: "알림 주기, 전송 채널, 시간을 설정합니다.",
              enableLabel: "알림 켜기",
              enableDescription:
                "문서 요약, AI 분석, 임상 시험 매칭 등의 일일 요약을 받습니다.",
              cadenceLabel: "알림 주기",
              sendTimeLabel: "알림 시간 (UTC)",
              timezoneLabel: "시간대",
              timezoneFootnote: "선택한 시간대는 향후 현지화에 사용됩니다.",
              channelsLabel: "전송 채널",
              cadenceOptions: {
                daily: "매일",
                weekly: "매주",
                monthly: "매월",
              },
              channelNames: { email: "이메일", sms: "문자", push: "푸시" },
              save: "설정 저장",
              saving: "저장 중...",
            },
            upcoming: {
              title: "예정된 알림",
              description: "다음 발송 일정과 최근 전송 내역입니다.",
              nextReminder: "다음 알림",
              disabled: "알림이 꺼져 있습니다.",
              recentTitle: "최근 전송",
              recentEmpty: "최근 전송 내역이 없습니다.",
            },
            components: {
              stats: {
                errorTitle: "오류",
                errorDescription: "통계를 불러올 수 없습니다.",
                cards: {
                  totalTitle: "총 발송",
                  totalSubtitle: "총 이메일 알림",
                  deliveredTitle: "전송됨",
                  deliveredSubtitle: "전송률 {rate}%",
                  failedTitle: "실패",
                  failedSubtitle: "실패율 {rate}%",
                  pendingTitle: "대기 중",
                  pendingSubtitle: "전송 대기 중",
                },
                activity: {
                  title: "최근 활동",
                  description: "지난 7일간의 이메일 알림",
                  legendDaily: "일일 활동",
                  legendSent: "전송됨",
                  legendFailed: "실패",
                  emptyTitle: "최근 활동 없음",
                  emptySubtitle: "알림 활동이 여기에 표시됩니다.",
                },
                quick: {
                  title: "성능 지표",
                  description: "이메일 전송 지표",
                  successRate: "전송 성공률",
                  avgDaily: "일일 평균",
                  perDaySuffix: "건/일",
                  systemHealth: "시스템 상태",
                  healthGood: "정상",
                  healthNeedsAttention: "확인 필요",
                },
              },
              history: {
                errorTitle: "오류",
                errorDescription: "기록을 불러올 수 없습니다.",
                headerTitle: "이메일 기록",
                headerDescription: "이메일 알림 기록 및 상태",
                totalTemplate: "총 {count}건",
                searchPlaceholder: "검색...",
                statusPlaceholder: "상태 필터",
                filterAll: "전체",
                filterSent: "전송됨",
                filterFailed: "실패",
                filterPending: "대기 중",
                filterCancelled: "취소됨",
                emptyTitle: "알림 없음",
                emptyAdjustFilters: "필터를 변경해 보세요.",
                emptyWillAppear: "알림이 전송되면 여기에 표시됩니다.",
                loadMore: "더 보기",
                item: {
                  toPrefix: "수신: ",
                  sentTemplate: "전송: {date}",
                  createdTemplate: "생성: {date}",
                  showMore: "더 보기",
                  showLess: "접기",
                  idLabel: "알림 ID:",
                  errorLabel: "오류:",
                  templateLabel: "템플릿:",
                },
              },
            },
          },
          email: {
            title: "이메일 알림",
            description: "이메일 알림 수신 설정 및 구독을 관리합니다.",
            cardTitle: "이메일 설정",
            cardDescription: "어떤 이메일을 언제 받을지 설정하세요.",
            save: "설정 저장",
            saving: "저장 중...",
            enableLabel: "이메일 알림 켜기",
            enableDescription: "Polaris의 이메일 알림을 받습니다.",
            frequencyLabel: "알림 빈도",
            frequencyHelp: "얼마나 자주 알림을 받을지 선택하세요.",
            digestTimeLabel: "요약 시간",
            digestTimeHelp: "언제 요약 메일을 받으시겠습니까?",
            categoriesLabel: "알림 카테고리",
            categoriesDescription: "수신할 알림 유형을 선택하세요.",
            frequencyOptions: {
              instant: "즉시",
              daily: "매일",
              weekly: "매주",
              never: "받지 않음",
            },
            categories: {
              appointments: {
                name: "약속",
                description: "예정된 약속에 대한 알림",
              },
              documents: {
                name: "문서",
                description: "새 문서가 업로드될 때 알림",
              },
              messages: {
                name: "메시지",
                description: "치료 팀의 새 메시지 알림",
              },
              biomarkers: {
                name: "바이오마커",
                description: "바이오마커 결과 및 경고 알림",
              },
              tasks: {
                name: "작업 & 할 일",
                description: "작업 및 마감일 알림",
              },
              system: {
                name: "시스템 알림",
                description: "중요한 시스템 업데이트 및 계정 알림",
              },
              marketing: {
                name: "마케팅 & 소식",
                description: "제품 업데이트, 팁, 뉴스레터",
              },
            },
          },
          password: {
            title: "비밀번호",
            changeTitle: "비밀번호 변경",
            changeDescription:
              "비밀번호를 설정했다면 여기서 변경할 수 있습니다. 잊어버린 경우 아래에서 재설정하세요.",
            resetTitle: "비밀번호 재설정",
            resetDescription:
              "비밀번호를 잊으셨나요? 여기서 재설정할 수 있습니다. 소셜 로그인으로 가입한 경우에도 여기서 비밀번호를 설정할 수 있습니다.",
            resetCta: "비밀번호 재설정 ↗",
          },
          sessions: {
            title: "세션",
            description:
              "필요한 경우 다른 모든 브라우저 세션에서 로그아웃할 수 있습니다. 최근 세션 목록이 아래에 표시되지만 완전하지 않을 수 있습니다. 계정이 도용된 것 같다면 비밀번호도 변경하세요.",
          },
        },
      },
    },
  },
  id: {
    languageName: "Bahasa Indonesia",
    common: {
      home: "Beranda",
      actions: {
        signIn: "Masuk",
        signUp: "Daftar",
        getStarted: "Mulai gratis",
        startFreeToday: "Mulai gratis hari ini",
        seeHowItWorks: "Lihat cara kerja",
      },
      languageSwitcher: {
        label: "Bahasa",
        placeholder: "Pilih bahasa",
      },
      passwordField: {
        show: "Tampilkan kata sandi",
        hide: "Sembunyikan kata sandi",
      },
    },
    landing: {
      hero: {
        badge: "Panduan Melalui Riset & Uji Klinis",
        title: "Navigasi Perjalanan Kesehatan Anda dengan Percaya Diri",
        highlight: "Perjalanan Anda, Keputusan Anda, Dukungan Kami",
        description:
          "Polaris ada di sini untuk mendukung Anda dan orang yang Anda cintai. AI kami yang penuh kasih menawarkan wawasan yang jelas dan dipersonalisasi, memberdayakan Anda untuk membuat keputusan yang terinformasi dan percaya diri tentang kesehatan Anda, di setiap langkah.",
        primaryCta: "Mulailah Perjalanan Anda",
        secondaryCta: "Pelajari Cara Kami Membantu",
        trustBadges: [
          "Selalu gratis untuk memulai",
          "Tidak perlu kartu kredit",
          "Privasi Anda adalah prioritas kami",
        ],
      },
      patients: {
        badge: "Untuk Pasien & Keluarga",
        heading: "Menemukan pilihan pengobatan yang lebih baik, bersama-sama.",
        description:
          "Dengan menggabungkan analisis AI canggih dengan kehangatan jaringan dukungan Anda, Polaris adalah mitra Anda mulai dari memahami diagnosis hingga menjelajahi uji klinis yang membawa harapan baru.",
        cta: "Mulai Perjalanan Pasien Anda",
        features: {
          aiCompanion: {
            title: "Pendamping Kesehatan AI Pribadi Anda",
            description:
              "Pendamping AI Anda ada di sini untuk mendengarkan dan memahami kisah kesehatan lengkap Anda. Ini membantu memperjelas penelitian, menjelaskan hasil tes, mempersiapkan Anda untuk janji temu, dan dengan lembut memandu Anda menuju pilihan pengobatan yang dipersonalisasi dan uji klinis.",
          },
          supportTeam: {
            title: "Lingkaran Dukungan Anda, Selalu Dekat",
            description:
              "Anda tidak pernah sendirian dalam perjalanan ini. Undang keluarga dan teman dengan mudah untuk membantu Anda mengelola janji temu, melacak kemajuan Anda, dan membuat keputusan penting bersama Anda, bersama-sama.",
          },
          documentHub: {
            title: "Hub Dokumen Aman Anda",
            description:
              "Tempat yang aman dan sederhana untuk mengunggah, mengatur, dan berbagi dokumen medis Anda. Dari hasil lab hingga laporan pencitraan, semuanya diatur dan dapat diakses kapan pun Anda membutuhkannya.",
          },
        },
      },
      caregivers: {
        badge: "Untuk Tim Dukungan Anda",
        heading:
          "Dukung orang yang Anda cintai dengan kejelasan dan keyakinan.",
        description:
          "Baik Anda anggota keluarga, teman, atau pengasuh profesional, Polaris menyediakan alat dan wawasan yang Anda butuhkan untuk menawarkan dukungan terbaik.",
        cta: "Bergabung dengan Tim Dukungan",
        features: {
          monitor: {
            title: "Pandangan Jelas tentang Perjalanan Mereka",
            description:
              "Dasbor tunggal yang dibagikan menunjukkan status setiap pasien yang telah mengundang Anda, sehingga Anda dapat tetap mendapat informasi sekilas tanpa perlu menelepon atau mengirim SMS.",
          },
          coordinate: {
            title: "Koordinasi Perawatan yang Mulus",
            description:
              "Berkomunikasi secara langsung dan aman dengan pasien. Terima pembaruan waktu nyata tentang gejala, obat-obatan, dan janji temu, semuanya di satu tempat.",
          },
          assistant: {
            title: "Asisten AI untuk Tim Anda",
            description:
              "Terima wawasan berbasis data dan analisis tren untuk mempersiapkan kunjungan dokter. Merasa percaya diri mengetahui pertanyaan apa yang harus diajukan dan cara terbaik untuk mendukung mereka.",
          },
        },
      },
      howItWorks: {
        heading: "Memulai itu sederhana",
        description:
          "Tidak perlu penyiapan atau pelatihan yang rumit. Hanya beberapa langkah mudah untuk mulai mengoordinasikan perawatan.",
        steps: {
          create: {
            step: "1",
            title: "Buat Akun Anda",
            description:
              "Mendaftar sebagai pasien atau anggota tim pendukung cepat dan mudah—hanya butuh waktu kurang dari dua menit.",
          },
          connect: {
            step: "2",
            title: "Hubungkan Lingkaran Perawatan Anda",
            description:
              "Pasien dapat mengundang keluarga, teman, atau pengasuh untuk bergabung dengan lingkaran mereka. Anggota tim pendukung cukup menerima undangan untuk terhubung.",
          },
          manage: {
            step: "3",
            title: "Kelola Perjalanan Kesehatan Anda, Bersama",
            description:
              "Mulai mengunggah dokumen, melacak gejala, mengirim pesan dengan aman, dan menerima wawasan bermanfaat yang didukung AI.",
          },
        },
      },
      testimonials: {
        heading: "Kisah nyata harapan dan pemberdayaan",
        description:
          "Dengarkan dari pasien dan keluarga yang telah menemukan jalan baru ke depan dengan Polaris.",
        list: {
          sarah: {
            quote:
              "Polaris menemukan uji klinis yang tidak akan pernah saya temukan sendiri. AI membantu saya memahami bagaimana hal itu dapat membantu situasi spesifik saya, dan keluarga saya ada di sana untuk mendukung keputusan saya. Itu memberi kami begitu banyak harapan.",
            author: "Sarah M.",
            role: "Pasien",
          },
          david: {
            quote:
              "Analisis AI menemukan pendekatan pengobatan baru yang belum dipertimbangkan oleh dokter ibu saya. Kami membawa informasi tersebut ke janji temunya berikutnya, dan itu menghasilkan perubahan positif dalam rencana perawatannya.",
            author: "David L.",
            role: "Putra & Pendukung",
          },
          jennifer: {
            quote:
              "Setiap minggu, Polaris memberikan penelitian terbaru yang relevan dengan kondisi ayah saya. Kami merasa jauh lebih berdaya mengetahui bahwa kami tidak melewatkan pilihan yang berpotensi mengubah hidup. Dasbor membuat seluruh keluarga kami berada di halaman yang sama.",
            author: "Jennifer K.",
            role: "Putri & Koordinator Perawatan",
          },
        },
      },
      cta: {
        heading:
          "Mulailah perjalanan Anda menuju pilihan pengobatan yang lebih baik hari ini.",
        description:
          "Bergabunglah dengan komunitas pasien yang menemukan harapan baru melalui penelitian yang didukung AI dan pencocokan uji klinis, semuanya sambil dikelilingi oleh cinta dan dukungan keluarga dan teman.",
        primaryCta: "Mulai Perjalanan Anda Gratis",
        secondaryCta: "Masuk ke Akun Anda",
        footnote:
          "Gratis untuk memulai • Tidak perlu kartu kredit • Anda yang mengontrol",
      },
      footer: {
        description:
          "Membantu Anda dan orang yang Anda cintai menavigasi jalan menuju kesehatan yang lebih baik dengan AI yang penuh kasih dan dukungan komunitas.",
        product: {
          title: "Produk",
          links: {
            patients: "Untuk Pasien & Keluarga",
            support: "Untuk Tim Dukungan",
            features: "Fitur",
            pricing: "Harga",
          },
        },
        company: {
          title: "Perusahaan",
          links: {
            about: "Tentang Kami",
            privacy: "Kebijakan Privasi",
            terms: "Ketentuan Layanan",
            security: "Keamanan",
          },
        },
        support: {
          title: "Dukungan",
          links: {
            docs: "Dokumentasi",
            help: "Pusat Bantuan",
            contact: "Hubungi Kami",
          },
        },
        legal:
          "© {year} {app}. Hak Cipta Dilindungi. Layanan ini hanya untuk tujuan informasi dan bukan pengganti saran, diagnosis, atau perawatan medis profesional. Selalu minta saran dari dokter Anda atau penyedia layanan kesehatan lain yang memenuhi syarat dengan pertanyaan apa pun yang mungkin Anda miliki mengenai kondisi medis.",
      },
    },
    auth: {
      common: {
        emailLabel: "Email",
        passwordLabel: "Kata Sandi",
        nameLabel: "Nama Lengkap",
        newPasswordLabel: "Kata Sandi Baru",
        confirmPasswordLabel: "Konfirmasi Kata Sandi Baru",
        emailPlaceholder: "email.anda@example.com",
        passwordPlaceholder: "Masukkan kata sandi Anda",
        namePlaceholder: "Masukkan nama lengkap Anda",
        forgotPasswordLink: "Lupa kata sandi Anda?",
        backToSignIn: "Kembali ke Halaman Masuk",
        orContinue: "Atau lanjutkan dengan",
        socialLoginWith: "Lanjutkan dengan {provider}",
        sessionExpired:
          "Untuk keamanan Anda, sesi Anda telah berakhir. Silakan masuk lagi untuk melanjutkan.",
      },
      signIn: {
        title: "Selamat Datang Kembali",
        description: "Masuk ke akun Anda untuk melanjutkan perjalanan Anda.",
        button: "Masuk",
        buttonLoading: "Masuk...",
        noAccount: "Belum punya akun?",
        noAccountCta: "Buat sekarang",
      },
      signUp: {
        title: "Buat Akun Anda",
        description:
          "Bergabunglah dengan komunitas kami untuk mendapatkan wawasan dan dukungan kesehatan yang dipersonalisasi. Gratis untuk memulai.",
        roleLegend: "Bagaimana Anda bergabung dengan kami hari ini?",
        roleHelper:
          "Ini membantu kami mempersonalisasi pengalaman Anda. 'Tim Dukungan' termasuk keluarga, teman, dan siapa pun yang membantu perawatan.",
        roles: {
          patient: {
            label: "Saya seorang Pasien atau Anggota Keluarga",
            description:
              "Saya sedang menavigasi perjalanan kesehatan untuk diri saya sendiri atau orang yang saya cintai.",
          },
          caregiver_support: {
            label: "Saya adalah Anggota Tim Dukungan",
            description:
              "Saya membantu seseorang dengan memberikan perawatan dan dukungan.",
          },
        },
        button: "Buat Akun",
        buttonLoading: "Membuat Akun...",
        terms: {
          template:
            "Dengan melanjutkan, Anda menyetujui {terms} dan {privacy} kami.",
          agreement:
            "Saya telah membaca dan menyetujui {terms} dan {privacy}, dan mengakui {medicalDisclaimer}.",
          termsLabel: "Ketentuan Layanan",
          privacyLabel: "Kebijakan Privasi",
          medicalDisclaimerLabel: "Sangkalan Medis",
        },
        hasAccount: "Sudah punya akun?",
        hasAccountCta: "Masuk di sini",
      },
      forgotPassword: {
        title: "Lupa Kata Sandi Anda?",
        description:
          "Tidak masalah. Masukkan alamat email Anda di bawah ini dan kami akan mengirimi Anda tautan untuk meresetnya.",
        placeholder: "Masukkan alamat email Anda",
        button: "Kirim Tautan Reset",
        buttonLoading: "Mengirim...",
      },
      resetPassword: {
        title: "Atur Kata Sandi Baru",
        description:
          "Buat kata sandi baru yang kuat untuk akun Anda. Harus terdiri dari minimal 8 karakter.",
        button: "Reset Kata Sandi",
        buttonLoading: "Mereset...",
      },
      completeProfile: {
        titleTemplate: "Selamat datang, {name}! Mari kita siapkan profil Anda.",
        description:
          "Beberapa detail lagi akan membantu kami menyesuaikan pengalaman Anda dan menghubungkan Anda dengan sumber daya yang tepat.",
        roleLegend: "Apa peran utama Anda?",
        roleHelper:
          "Ini membantu kami memahami bagaimana Anda akan menggunakan Polaris. Anda selalu dapat mengubahnya nanti.",
        button: "Lengkapi Profil",
        buttonLoading: "Menyimpan...",
      },
    },
    notFound: {
      message: "Ups! Kami tidak dapat menemukan halaman itu.",
      detail:
        "Sepertinya halaman yang Anda cari tidak ada atau mungkin telah dipindahkan. Mari kita kembalikan Anda ke jalur yang benar.",
    },
    todos: {
      title: "Tugas",
      addTask: "Tambah Tugas",
      createTaskTitle: "Buat Tugas Baru",
      createTaskDescription:
        "Tambahkan tugas baru dengan detail, prioritas, dan tanggal jatuh tempo.",
      noTasksFound: "Tidak ada tugas yang ditemukan",
      noTasksFoundDetail: "Coba sesuaikan filter Anda atau buat tugas baru.",
      filters: {
        allTasks: "Semua Tugas",
        overdue: "Tenggat",
        dueToday: "Jatuh Tempo Hari Ini",
        thisWeek: "Minggu Ini",
        completed: "Selesai",
        allPriorities: "Semua Prioritas",
        urgent: "Mendesak",
        high: "Tinggi",
        normal: "Normal",
        low: "Rendah",
        allCategories: "Semua Kategori",
        medication: "Obat",
        appointment: "Janji Temu",
        exercise: "Olahraga",
        diet: "Diet",
        labWork: "Pemeriksaan Lab",
        other: "Lainnya",
      },
      form: {
        taskTitle: "Judul Tugas",
        taskTitlePlaceholder: "Masukkan deskripsi tugas",
        priority: "Prioritas",
        selectPriority: "Pilih prioritas",
        category: "Kategori",
        selectCategory: "Pilih kategori",
        dueDate: "Tanggal Jatuh Tempo (Opsional)",
        notes: "Catatan (Opsional)",
        notesPlaceholder: "Tambahkan detail atau instruksi tambahan",
        addTask: "Tambah Tugas",
        addingTask: "Menambahkan...",
      },
      item: {
        overdueBy: "Tenggat oleh",
        due: "Jatuh tempo",
      },
    },
    userNav: {
      homePage: "Halaman Utama",
      accountSettings: "Pengaturan Akun",
      adminPanel: "Panel Admin",
      logout: "Keluar",
    },
    dashboard: {
      title: "Dasbor",
      uploadDocument: "Unggah dokumen",
      reviewTimeline: "Tinjau linimasa",
      inviteSupportTeam: "Undang anggota tim pendukung",
      getSecondOpinion: "Dapatkan Pendapat Kedua",
      greeting: "Hai, {preferredName}!",
      overview: {
        title: "Dasbor Anda",
        breadcrumb: "Gambaran Umum",
        welcomeBack: "Selamat datang kembali",
        healthSummary: "Berikut adalah ringkasan kesehatan Anda saat ini.",
        pendingReviews: "Ulasan yang tertunda",
        document: "dokumen",
        documents: "dokumen",
        upcomingEvents: "Acara mendatang",
        none: "Tidak ada",
        assistantStatus: "Status asisten",
        ready: "Siap",
        wakingUp: "Sedang bangun",
        totalDocuments: "Total dokumen",
        timelineEventsTracked: "Peristiwa linimasa yang dilacak",
        biomarkersTracked: "Biomarker yang dilacak",
        selfReportsThisWeek: "Laporan Mandiri Minggu Ini",
        latestDocuments: "Dokumen terbaru",
        latestDocumentsDescription:
          "Dokumen yang baru saja Anda tambahkan dan statusnya.",
        buildYourHealthRecord: "Buat Catatan Kesehatan Anda",
        buildYourHealthRecordDescription:
          "Mulailah dengan mengunggah catatan medis pertama Anda. Polaris akan secara otomatis mengaturnya dan menghasilkan ringkasan serta entri linimasa untuk Anda.",
        uploadDocumentAction: "Unggah dokumen",
        autoExtractTip:
          "Polaris secara otomatis mengekstrak diagnosis, obat-obatan, dan biomarker sehingga muncul di seluruh hub dalam hitungan detik.",
        untitledDocument: "Dokumen tanpa judul",
        uploaded: "Diunggah",
        recentTimelineEvents: "Peristiwa linimasa terkini",
        recentTimelineEventsDescription:
          "Tonggak penting dan aktivitas dari perjalanan kesehatan Anda.",
        timelineStartsHere: "Linimasa Kesehatan Anda Dimulai Di Sini",
        timelineStartsHereDescription:
          "Saat Anda menambahkan dokumen, tonggak penting akan muncul secara otomatis. Anda juga dapat menambahkan acara Anda sendiri, seperti janji temu atau perawatan.",
        openTimeline: "Buka linimasa",
        visitBrief: "Butuh ringkasan kunjungan?",
        visitBriefDescription:
          "Mulai entri linimasa untuk menghasilkan ringkasan yang dapat dicetak untuk janji temu Anda berikutnya.",
        createTimelineEntry: "Buat entri linimasa",
        biomarkerHighlights: "Sorotan biomarker",
        biomarkerHighlightsDescription:
          "Hasil lab terbaru Anda dan wawasan yang didukung AI.",
        trackedBiomarker: "biomarker yang dilacak",
        trackedBiomarkers: "biomarker yang dilacak",
        flaggedValue: "nilai yang ditandai",
        flaggedValues: "nilai yang ditandai",
        trackFirstBiomarker: "Lacak biomarker pertama Anda",
        trackFirstBiomarkerDescription:
          "Catat hasil lab terbaru untuk melacak tren dan mendapatkan peringatan yang didukung AI tentang perubahan penting.",
        logBiomarker: "Catat biomarker",
        baselineLabsTip:
          "Bawa hasil lab dasar dari 90 hari terakhir—Polaris akan langsung menyoroti nilai di luar rentang.",
        observed: "Diamati",
        range: "Rentang",
        selfReportedNotes: "Catatan yang dilaporkan sendiri",
        selfReportedNotesDescription: "Entri gejala dan catatan terbaru Anda.",
        entryLogged: "entri dicatat",
        entriesLogged: "entri dicatat",
        categoryTracked: "kategori dilacak",
        categoriesTracked: "kategori dilacak",
        highSeverityNote: "catatan tingkat keparahan tinggi",
        highSeverityNotes: "catatan tingkat keparahan tinggi",
        captureHowYouFeel: "Catat perasaan Anda",
        captureHowYouFeelDescription:
          "Catatan harian singkat membantu tim perawatan Anda melihat apa yang berhasil. Mulailah dengan gejala, suasana hati, atau efek obat.",
        addSelfReport: "Tambah laporan mandiri",
        sharingPatternTip:
          "Berbagi pola dengan tim pendukung Anda? Tandai catatan Anda agar mereka menerima pembaruan dalam briefing mereka.",
        symptom: "Gejala:",
        unableToLoadDashboard: "Tidak dapat memuat dasbor",
        unableToLoadDashboardDescription:
          "Harap segarkan halaman atau coba lagi dalam beberapa saat.",
      },
      caregiver: {
        title: "Dasbor Tim Pendukung",
        breadcrumb: "Gambaran Umum",
        welcomeBack: "Selamat datang kembali, {name}!",
        supportingPatient: "Anda mendukung {count} pasien.",
        supportingPatients: "Anda mendukung {count} pasien.",
        description:
          "Ini adalah ruang Anda untuk mengelola undangan, meninjau pembaruan, dan berkomunikasi dengan aman.",
        activePatients: "Pasien aktif",
        secureAccess: "Anda memiliki akses aman",
        pendingInvitations: "Undangan yang tertunda",
        waitingResponse: "Menunggu tanggapan Anda",
        unreadThreads: "Utas yang belum dibaca",
        newMessages: "Pesan baru untuk ditinjau",
        activePatientsCount: "Pasien aktif ({count})",
        secureAccessDescription: "Anda memiliki akses aman ke pasien berikut.",
        readyToSupport: "Siap Mendukung",
        readyToSupportDescription:
          "Setelah pasien menerima undangan Anda untuk bergabung dengan tim perawatan mereka, mereka akan muncul di sini.",
        pendingInvitationsCount: "Undangan yang tertunda ({count})",
        acceptInvitations:
          "Terima undangan ini untuk mulai berkolaborasi dalam perjalanan kesehatan mereka.",
        allCaughtUp: "Semua sudah beres",
        noPendingInvitations:
          "Anda tidak memiliki undangan yang tertunda saat ini.",
        relationship: "Hubungan:",
        unreadMessages: "Pesan yang belum dibaca",
        upToDate: "Terkini",
        joined: "Bergabung",
        invited: "Diundang",
        viewMessages: "Lihat pesan",
        manageAccess: "Kelola akses",
        invitationPending: "Undangan tertunda",
        reviewInvitation: "Tinjau undangan",
        justNow: "baru saja",
      },
      documents: {
        title: "Pusat Dokumen",
        breadcrumb: "Dokumen",
        pageTitle: "Pusat Dokumen Anda",
        pageDescription:
          "Ini adalah ruang pusat Anda untuk semua catatan kesehatan. Lacak statusnya dan lihat wawasan yang didukung AI saat dibuat.",
        detail: {
          metaTitle: "Dokumen",
          metaTitleDocument: "Dokumen",
          breadcrumb: "Dokumen",
          breadcrumbDocument: "Detail Dokumen",
          backToDocuments: "Kembali ke dokumen",
          document: "Dokumen",
          documentDetail: "Detail Dokumen",
          uploaded: "Diunggah",
          source: "Sumber",
          assistantQuickTake: "Tangkapan cepat asisten",
          notSummarized:
            "Dokumen ini belum diringkas. Coba lagi penyerapan untuk menghasilkan tampilan naratif.",
          tokensProcessed: "{count} token diproses",
          highlightedFindings: "Temuan yang disorot",
          fullText: "Teks lengkap",
          clinicalNotes: "Catatan klinis",
          original: "Asli",
          inlineViewer: "Penampil inline",
          structuredTextNotAvailable:
            "Teks terstruktur belum tersedia untuk dokumen ini. Coba lagi penyerapan setelah OCR selesai.",
          reviewTab: "Tinjauan",
          reviewInstructions:
            "Edit ringkasan Markdown di bawah ini. Perubahan akan menggantikan output Gemini yang ditampilkan pada tab Teks Lengkap.",
          reviewPlaceholder:
            "Tambahkan Markdown yang sudah dirapikan untuk dibaca pasien dan asisten.",
          markAsReviewed: "Tandai sudah ditinjau",
          reviewOptionalLabel: "Langkah opsional",
          notReviewedYet: "Belum ditinjau.",
          reviewStatusNotReviewed: "Belum ditinjau",
          reviewedByCareTeam: "Ditinjau oleh tim perawatan",
          reprocessWithGemini: "Proses ulang dengan Gemini",
          reprocessing: "Sedang memproses ulang…",
          extractionDetails: "Detail ekstraksi",
          extractionModelLabel: "Model",
          extractionLatencyLabel: "Latensi",
          extractionFileSizeLabel: "Ukuran berkas",
          extractionStrategyLabel: "Strategi",
          extractionReviewedLabel: "Status peninjauan",
          manualReviewLabel: "Tinjauan manual",
          geminiPdfLabel: "Gemini PDF",
          geminiImageLabel: "Gambar Gemini",
          downloadOriginal: "Unduh asli",
          addNotePlaceholder: "Tambahkan catatan atau observasi...",
          contextOptional: "Konteks (opsional)",
          useSelectedText: "Gunakan teks yang dipilih",
          pasteExcerptPlaceholder:
            "Tempel kutipan yang relevan atau biarkan Polaris menangkap sorotan.",
          maxCharacters:
            "Maks 500 karakter. Pilihan disimpan dengan catatan Anda.",
          saving: "Menyimpan...",
          saveNote: "Simpan catatan",
          notesAndHighlights: "Catatan & sorotan",
          noAnnotations:
            "Belum ada anotasi. Tangkap hal-hal penting atau pertanyaan untuk didiskusikan dengan tim perawatan Anda.",
          added: "Ditambahkan",
          documentMetadata: "Metadata dokumen",
          operationalDetails: "Detail operasional dan pelacakan.",
          priority: "prioritas",
          version: "v{version}",
          uploadedLabel: "Diunggah",
          checksum: "Checksum",
          lastUpdate: "Pembaruan terakhir",
          archived: "Diarsipkan",
          downloadOriginalButton: "Unduh asli",
          openInNewTab: "Buka di tab baru",
          documentDetails: "Detail dokumen",
          titleLabel: "Judul",
          titlePlaceholder: "misalnya laporan MRI",
          documentTypeLabel: "Jenis dokumen",
          documentTypePlaceholder: "Hasil lab, pencitraan, rujukan...",
          saveChanges: "Simpan perubahan",
          retryIngestion: "Coba lagi penyerapan",
          jobStatus: {
            completed: "Selesai",
            failed: "Gagal",
            canceled: "Dibatalkan",
            needsManualReview: "Perlu peninjauan manual",
            queued: "Dalam antrian",
            processing: "Memproses...",
            contentIngestion: "Penyerapan konten...",
            geminiExtraction: "Ekstraksi Gemini...",
            structuredExtraction: "Ekstraksi terstruktur...",
            entityPersistence: "Persistensi entitas...",
          },
          requeuing: "Mengantri ulang...",
          retryIngestionDescription:
            "Mengirim ulang dokumen ini ke antrian penyerapan. Gunakan jika macet dalam pemrosesan atau baru saja gagal.",
          returnToStandardPriority: "Kembali ke prioritas standar",
          escalateToHighPriority: "Tingkatkan ke prioritas tinggi",
          standardPriorityDescription:
            "Prioritas standar merutekan dokumen melalui antrian batch biasa.",
          highPriorityDescription:
            "Prioritas tinggi memindahkan dokumen ke antrian yang dipercepat.",
          updating: "Memperbarui...",
          dangerZone: "Zona bahaya",
          dangerZoneDescription:
            "Menghapus akan menghapus dokumen ini dan wawasan terkait.",
          deleteDocument: "Hapus dokumen",
          deleteDocumentTitle: "Hapus dokumen ini?",
          deleteDocumentDescription:
            "Tindakan ini tidak dapat dibatalkan. File asli, anotasi, dan wawasan AI akan dihapus.",
          cancel: "Batal",
          delete: "Hapus",
          deleting: "Menghapus...",
          aiInsight: "Wawasan AI",
          summariesGenerated:
            "Ringkasan yang dihasilkan dari konten dokumen yang diperkaya.",
          notProcessed: "Dokumen ini belum diproses oleh asisten.",
          tokensProcessedLabel: "Token yang diproses: {count}",
          processingHistory: "Riwayat pemrosesan",
          queueAttempts:
            "Upaya antrian, percobaan ulang, dan informasi kesalahan.",
          noJobs: "Belum ada pekerjaan yang tercatat untuk dokumen ini.",
          queued: "Diantri",
          status: "Status",
          attempts: "Upaya",
          completed: "Selesai",
          error: "Kesalahan",
          extractedEntities: "Entitas yang diekstrak",
          structuredValues: "Nilai terstruktur yang ditangkap selama analisis.",
          noEntities: "Tidak ada entitas terstruktur yang diekstrak.",
          type: "Jenis",
          value: "Nilai",
          confidence: "Keyakinan",
          revisionHistory: "Riwayat revisi",
          loggedActions:
            "Tindakan yang dicatat dan peristiwa versi untuk dokumen ini.",
          exportAudit: "Ekspor audit (CSV)",
          noRevisions: "Belum ada peristiwa revisi yang tercatat.",
        },
      },
      assistant: {
        breadcrumb: "Assistant",
        heroTitle: "AI Assistant Workspace",
        heroDescription:
          "Continue conversations, tap quick prompts, and stream real-time AI responses with intelligent context awareness.",
        sidebar: {
          title: "Conversations",
          description: "Jump back into a previous thread or start fresh.",
          newChatAria: "Start a new chat",
          empty:
            "No conversations yet. Start a new chat to begin your AI-powered journey.",
        },
        header: {
          newConversation: "New Conversation",
          updatedAgo: "Updated {distance}",
          readyFirstMessage: "Ready for your first message",
          messagesCount: "{count} messages",
        },
        input: {
          placeholder:
            "Ask the assistant for summaries, next steps, or follow-ups…",
        },
        toasts: {
          sendFailed: "Failed to send message. Please try again.",
          selectConversation: "Select a conversation before sending a message.",
          waitStreaming: "Please wait for the current response to finish.",
        },
        stats: {
          online: "Online & Ready",
          idle: "Idle",
          prompts: "Prompts",
          responses: "Responses",
          thisWeek: "this week",
          flagged: "Flagged",
          biomarkers: "biomarkers",
          latestDoc: "Latest doc:",
          untitled: "Untitled",
          nextEvent: "Next event:",
          onDate: "on",
        },
        empty: {
          title: "Start Your Conversation",
          description:
            "Ask about your documents, prepare for upcoming visits, or request support team-ready summaries. Your AI assistant is here to help you every step of the way.",
          features: {
            documentAnalysis: "Document Analysis",
            visitPreparation: "Visit Preparation",
            healthSummaries: "Health Summaries",
            biomarkerInsights: "Biomarker Insights",
          },
        },
      },
      messages: {
        breadcrumb: "Messages",
        pageTitle: "Secure Messaging",
        pageDescriptionPatient: "Communicate securely with your support team.",
        pageDescriptionCaregiver: "Communicate securely with your patients.",
        threadsTitle: "Conversations",
        emptyThreads: {
          title: "No conversations yet",
          descriptionPatient:
            "Start by inviting a support team member to your care circle.",
          descriptionCaregiver:
            "Wait for a patient to invite you to their support team.",
        },
        selectThread: {
          title: "Select a conversation",
          description: "Choose a conversation from the list to view messages.",
        },
        threadItem: {
          noMessages: "No messages yet",
        },
        input: {
          label: "Type your message",
          placeholder: "Type your message... (Cmd/Ctrl + Enter to send)",
          shortcutHint: "Press Cmd/Ctrl + Enter to send",
          sendAria: "Send message",
        },
        toasts: {
          sent: "Message sent",
          sentLive: "Message sent successfully",
          sendFailed: "Failed to send message",
        },
      },
      caregivers: {
        breadcrumb: "Support Team",
        pageTitle: "My Support Team",
        pageDescriptionTemplate:
          "{name}, invite family members or friends to access your health data securely. You control who sees what and can revoke access anytime.",
        invite: {
          title: "Invite a Support Team Member",
          description:
            "Send an invitation email. They'll need to create an account or sign in to accept.",
          form: {
            emailLabel: "Email",
            emailPlaceholder: "support@example.com",
            relationshipLabel: "Relationship (optional)",
            relationshipPlaceholder: "Mom, spouse, friend…",
            sendButton: "Send Invitation",
          },
        },
        empty: {
          title: "No support team members yet",
          description:
            "Invite someone to support you by sharing your health data securely.",
        },
        active: {
          title: "Active Support Team ({count})",
          description:
            "These support team members have accepted and can access your data.",
        },
        pending: {
          title: "Pending Invitations ({count})",
          description:
            "Waiting for support team members to accept their invitations.",
        },
        revoked: {
          title: "Revoked Access ({count})",
          description: "These support team members no longer have access.",
        },
        card: {
          access: {
            canEditTitle: "Can edit data",
            canEditDescription: "This member can add or modify your data.",
            viewOnlyTitle: "View-only access",
            viewOnlyDescription:
              "This member can view updates but can’t edit them.",
            editToggleLabel: "Edit rights",
            editToggleAriaEnable: "Enable edit rights for {name}",
            editToggleAriaDisable: "Disable edit rights for {name}",
          },
          meta: {
            invited: "Invited {time}",
            accepted: "Accepted {time}",
            revoked: "Revoked {time}",
          },
          revokeButton: "Revoke Access",
          sendingInvitation: "Sending invitation...",
          pending: "pending",
          status: {
            pending: "Pending",
            accepted: "Accepted",
            revoked: "Revoked",
          },
        },
        toasts: {
          inviteSent: "Invitation sent",
          accessRevoked: "Access revoked",
          permissionsUpdated: "Support team permissions updated",
        },
      },
      patients: {
        breadcrumb: "My Patients",
        pageTitle: "My Patients",
        pageDescriptionTemplate:
          "{name}, you have secure access to the health data of patients who have invited you. You can view their health records and communicate via secure messaging.",
        empty: {
          title: "No patients yet",
          description:
            "Wait for a patient to invite you to their support team. Once they accept, you'll see them here.",
        },
        active: {
          title: "Active Patients ({count})",
          description:
            "You have access to these patients' health data and messaging.",
        },
        pending: {
          title: "Pending Invitations ({count})",
          description:
            "These patients have invited you but you haven't accepted yet.",
        },
        card: {
          relationshipPrefix: "Relationship: {relationship}",
          status: {
            pending: "Pending",
            accepted: "Accepted",
            revoked: "Revoked",
          },
          meta: { invited: "Invited {time}", accepted: "Accepted {time}" },
          actions: {
            message: "Message",
            acceptInvitation: "Accept Invitation",
          },
          pending: "pending",
        },
      },
      timeline: {
        breadcrumb: "Timeline",
        pageTitle: "Your Health Timeline",
        pageDescription:
          "A chronological view of your health journey, including key events, documents, and milestones.",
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
        filters: {
          label: "Filter timeline events",
          placeholder: "Filter by event type",
          allEvents: "All events",
        },
        views: { enhanced: "Enhanced View", classic: "Classic View" },
        showingCount: "Showing {filtered} of {total} events.",
        actions: { print: "Print Timeline", exportCsv: "Export CSV" },
        empty:
          "No events match this filter. Your timeline will build automatically as you add documents and other health information.",
        group: { unscheduled: "Unscheduled" },
        event: { sourceLinked: "Source: Linked Document" },
        csv: {
          headers: {
            date: "Date",
            type: "Type",
            title: "Title",
            description: "Description",
            documentId: "Document ID",
            status: "Status",
          },
        },
      },
      selfReports: {
        breadcrumb: "Self reports",
        pageTitle: "Self-reported notes",
        pageDescription:
          "Daily symptoms, wellbeing updates, and patient-entered notes.",
        filter: {
          label: "Filter self reports",
          placeholder: "Filter by category",
          all: "All categories",
        },
        empty:
          "No self reports available for this filter. Add a new note to keep the assistant in the loop.",
        list: { symptom: "Symptom: {value}", severity: "Severity: {value}" },
        dialog: {
          trigger: "Add note",
          title: "Add self report",
          description:
            "Log a quick update so the assistant and your care team can monitor trends between visits.",
          form: {
            categoryLabel: "Category",
            categoryPlaceholder: "e.g. symptom, mood",
            categorySuggestionsLabel: "Suggested categories",
            categorySuggestions: {
              symptom: "Symptom",
              mood: "Mood",
              medication: "Medication",
              treatment: "Treatment",
              sleep: "Sleep",
              energy: "Energy",
            },
            recordedLabel: "Recorded on",
            symptomLabel: "Symptom (optional)",
            symptomPlaceholder: "What changed?",
            severityLabel: "Severity",
            severityPlaceholder: "Select severity",
            notesLabel: "Notes",
            notesPlaceholder:
              "Share what you noticed, how you feel, or anything worth flagging.",
            saveButton: "Save note",
            saving: "Saving...",
            cancel: "Cancel",
          },
        },
        toasts: {
          saved: "Self report captured.",
          saveError: "We couldn't save that note. Please try again.",
          invalid: "Check the highlighted fields and try again.",
        },
      },
      trials: {
        breadcrumb: "Trials",
        pageTitle: "Clinical Trial Discovery",
        pageDescriptionTemplate:
          "{name}, these matches blend Polaris recommendations with deep research. Walk through eligibility, apply filters, and create a summary you can share confidently.",
        empty: {
          title: "Finding Your Trial Matches",
          description:
            "As Polaris analyzes your health records, potential clinical trials that match your unique profile will appear here.",
          ctaLabel: "Return to documents",
        },
        wizard: {
          eligibility: {
            title: "Assess Eligibility",
            description:
              "Review your top matches and see how your profile aligns.",
          },
          filters: {
            title: "Filter & Shortlist",
            description:
              "Use filters like location and trial phase to narrow your list.",
          },
          share: {
            title: "Share Summary",
            description:
              "Generate a shareable summary for your doctor or support team.",
          },
        },
        hero: {
          title: "Clinical Trial Discovery Wizard",
          descriptionTemplate:
            "{name}, these matches blend Polaris recommendations with deep research. Walk through eligibility, apply filters, and create a summary you can share confidently.",
        },
        eligibility: {
          headerTitle: "Your Top Matches",
          headerDescriptionTemplate:
            "Polaris analyzed {total} trials and highlighted these strong matches based on your unique health profile.",
          continueToFilters: "Continue to filters",
          labels: {
            location: "Location",
            score: "Score",
            matchedCriteria: "Matched criteria",
            noCriteria: "No criteria listed",
            nextSteps: "Next Steps / Missing Info",
            nothingOutstanding: "Nothing outstanding",
            matchedOn: "Matched {time}",
          },
          infoTitle: "How Polaris Scores Your Matches",
          infoDescription:
            "Our scoring considers your biomarkers, condition stage, prior therapies, and location. Trials with a high score are often a strong fit and may require only a few more details to confirm eligibility.",
          badge: {
            recommendation: "Polaris recommendation",
            research: "Deep research",
          },
          statusUnknown: "Status unknown",
        },
        filters: {
          headerTitle: "Filter & Shortlist",
          subtextTemplate:
            "Showing {shown} of {total} matches. Select trials you want to include in your shareable summary.",
          actions: {
            selectAllFiltered: "Select All Filtered",
            clearSelection: "Clear selection",
            continueToShare: "Continue to share",
          },
          groups: {
            location: "Location",
            decision: "Decision",
            status: "Status",
            all: "All",
          },
          card: {
            sourceRecommendation: "Recommendation",
            sourceResearch: "Deep research",
            statusUnknown: "Status unknown",
            phasePrefix: "Phase {phase}",
            remote: "Remote",
            scoreLabel: "Score {score}",
            includeInSummary: "Include in summary",
            selected: "Selected",
            addToSummary: "Add to summary",
          },
          empty:
            "No trials match the current filters. Try broadening the criteria.",
        },
        share: {
          headerTitle: "Shareable Summary",
          headerDescription:
            "Select which trials to highlight and generate a clipboard-ready briefing for support team members or clinicians.",
          actions: {
            back: "Back",
            preparing: "Preparing…",
            copySummary: "Copy summary ({count})",
          },
          info: {
            title: "Why Share This Summary?",
            description:
              "This summary bundles trial highlights, eligibility scores, and key details so your care team can act quickly. You can also give this summary to the Polaris Assistant to get help with next steps.",
            openAssistant: "Open assistant workspace",
          },
          selectedTrials: "Selected trials",
          adjustFilters:
            "Adjust filters to see trials you can include in the summary.",
          summaryPreview: "Summary preview",
          readyBadge: "Ready to share",
          placeholder:
            "Select trials and choose “Copy summary” to generate a shareable briefing.",
          toasts: {
            copied: "Summary copied to clipboard.",
            readyTitle: "Summary ready",
            readyDescription: "Copy manually from the preview below.",
            selectAtLeastOne: "Select at least one trial to include.",
          },
        },
        detailModal: {
          title: "Trial Details",
          viewOnCtGov: "View on ClinicalTrials.gov",
          close: "Close",
          sections: {
            overview: "Overview",
            eligibility: "Eligibility Assessment",
            criteria: "Matched Criteria",
            missingInfo: "Missing Information",
          },
          labels: {
            nctId: "NCT ID",
            title: "Title",
            status: "Status",
            phase: "Phase",
            location: "Location",
            sponsor: "Sponsor",
            decision: "Decision",
            rationale: "Rationale",
            matchLevel: "Match Level",
            score: "Score",
            matchedOn: "Matched on",
            source: "Source",
            none: "None",
            notSpecified: "Not specified",
          },
        },
      },
      guidelines: {
        breadcrumb: "Guidelines",
        pageTitle: "Guideline Analysis",
        pageDescription:
          "Polaris translates established clinical guidelines (from sources like NCCN) into actionable scorecards. This helps you see how your care plan aligns and where you might need to follow up with your doctor.",
        empty: {
          title: "Ready for Your Guideline Analysis",
          description:
            "As you add more health records, Polaris will compare your care plan against established clinical guidelines and show you how it aligns.",
          cta: "Upload documents",
        },
        secondOpinion: {
          title: "ความเห็นที่สองจาก AI",
          form: {
            placeholder: "ตัวเลือก: ระบุคำถามหรือข้อกังวลเฉพาะของคุณ",
            generate: "สร้างความเห็นที่สอง",
            generating: "กำลังสร้างความเห็นที่สอง…",
          },
          toasts: {
            draftedTitle: "สร้างความเห็นที่สองแล้ว",
            draftedDescription: "เราได้เพิ่มสรุปเชิงคลินิกสำหรับแนวทางนี้แล้ว",
            errorTitle: "ไม่สามารถสร้างความเห็นที่สองได้",
            errorDescription: "โปรดลองอีกครั้งในอีกสักครู่",
          },
          display: {
            draftedAtTemplate: "ร่างเมื่อ {time}",
            recently: "เมื่อเร็วๆ นี้",
            clinicianOverview: "ภาพรวมทางคลินิก",
            keyFindings: "ข้อค้นพบสำคัญ",
            concerns: "ข้อกังวล",
            recommendedActions: "การดำเนินการที่แนะนำ",
            questionsForOncologist: "คำถามสำหรับแพทย์มะเร็งวิทยา",
            promptedWithPrefix: "มีคำถาม:",
          },
        },
        header: {
          badgePending: "insight pending",
          updated: "Updated {time}",
          ringAverageLabel: "Average Alignment",
          ringAverageCaption: "Average score for all: {avg}/100",
          aligned: "aligned",
          partial: "partial progress",
          needsAttention: "need attention",
        },
        howItWorks: {
          title: "How This Analysis Works",
          description:
            "We compare your documented therapies, biomarkers, and follow-up plans against the established clinical pathway for your condition. The scorecards highlight what’s on track, what’s partially complete, and which parts of the guideline may require a discussion with your doctor.",
          badges: {
            nccn: "NCCN-referenced",
            sourced: "Document sourced",
            readyToShare: "Ready to Share",
          },
          actions: {
            askAssistant: "Ask the assistant",
            askAssistantToastTitle: "Assistant ready",
            askAssistantToastDesc:
              "Tell the assistant which guideline to deep dive and it will draft talking points.",
            reviewDocuments: "Review source documents",
            restart: "Restart guideline analysis",
            restartPending: "Restarting...",
            restartToastTitle: "Restart requested",
            restartToastDescription:
              "We're rebuilding the NCCN scorecards. Refresh this page in a bit to see updated results.",
            restartToastErrorTitle: "Restart failed",
            restartToastErrorDescription:
              "We couldn't restart the guideline analysis. Try again in a minute or contact support.",
            analyzeToastTitle: "เริ่มการวิเคราะห์แนวทางแล้ว",
            analyzeToastDescription:
              "กำลังสร้างการจัดแนว NCCN ใหม่ โปรดรีเฟรชหน้าในอีกสักครู่",
            analyzeToastErrorTitle: "ไม่สามารถเริ่มการวิเคราะห์ได้",
            analyzeToastErrorDescription: "โปรดลองอีกครั้งหรือติดต่อฝ่ายสนับสนุน",
          },
        },
        card: {
          alignmentLabel: "Guideline Alignment",
          updated: "Updated {time}",
          sections: {
            summary: "Summary",
            recommendations: "Recommendations",
            gaps: "Gaps to address",
            education: "Education",
          },
          statusPending: "status pending",
          alignmentScore: "Alignment Score: {score} / 100",
        },
      },
      deepSearch: {
        breadcrumb: "การค้นหาเชิงลึก",
        pageTitle: "งานวิจัยการค้นหาเชิงลึก",
        pageDescription:
          "เรียกใช้เวิร์กโฟลว์ Gemini + Google Search แบบวนซ้ำเพื่อค้นหาทางเลือกการรักษา หลักฐานทางคลินิก และการอ้างอิงที่เหมาะกับโปรไฟล์ของคุณ",
        newSearch: {
          label: "ต้องการให้เราค้นหาเรื่องอะไร?",
          title: "เริ่มการค้นหาใหม่",
          description: "อธิบายคำถามทางคลินิกหรือการตัดสินใจที่คุณกำลังสำรวจ",
          placeholder:
            "ตัวอย่าง: สำรวจการรักษาแบบมุ่งเป้าและกลยุทธ์การผสมผสานสำหรับมะเร็งเต้านม ER+/HER2- ระยะแพร่กระจายหลังจากล้มเหลวต่อ CDK4/6",
          button: "เริ่มการค้นหาเชิงลึก",
          buttonLoading: "กำลังเริ่มการค้นหาเชิงลึก…",
          helper:
            "เราจะรันการค้นหาเชิงลึก Gemini 3 รอบโดยอาศัย Google Search Grounding: เริ่มกว้าง → เจาะลึกเส้นทางที่มีศักยภาพ → ตรวจสอบกับเคสและการทดลองทางคลินิก",
          badges: {
            geminiWithSearch: "Gemini 3.0 + Google Search",
            rounds: "รอบ: 3",
            references: "แหล่งอ้างอิง: การอ้างอิงแบบอินไลน์ + แหล่งข้อมูลคัดสรร",
          },
          toastSuccess: "เพิ่มการค้นหาเชิงลึกลงในคิวแล้ว เราจะแจ้งให้ทราบเมื่อเสร็จสิ้น",
          toastError: "ไม่สามารถเริ่มการค้นหาเชิงลึกได้ โปรดลองอีกครั้ง",
        },
        previousSearches: {
          title: "การค้นหาก่อนหน้า",
          description:
            "เลือกบทรายงานเพื่อดูผลลัพธ์ฉบับเต็ม รายละเอียดแต่ละรอบ และแหล่งอ้างอิง",
          empty: "ยังไม่มีการค้นหา เริ่มการค้นหาเชิงลึกครั้งแรกของคุณด้านบน",
        },
        reportViewer: {
          disclaimer:
            "การค้นหาเชิงลึกจะทำงานอัตโนมัติ 3 รอบ ผลลัพธ์ไม่ใช่คำแนะนำทางการแพทย์",
          emptyTitle: "รายงานการค้นหาเชิงลึก",
          emptyDescription: "เลือกการค้นหาก่อนหน้าเพื่อดูผลลัพธ์",
          emptyHelper: "เริ่มการค้นหาเชิงลึกใหม่เพื่อสร้างรายงานวิจัยพร้อมการอ้างอิงแบบอินไลน์",
          headerTitle: "Gemini การค้นหาเชิงลึก",
          status: {
            completed: "เสร็จสิ้น",
            failed: "ล้มเหลว",
            researching: "กำลังค้นหา",
            queued: "อยู่ในคิว",
            round1: "รอบ 1: สำรวจภาพรวม (กว้าง)",
            round2: "รอบ 2: เจาะลึก",
            round3: "รอบ 3: ตรวจสอบความถูกต้อง",
            generating: "กำลังสร้างรายงานสุดท้าย…",
          },
          progressLabel: "ความคืบหน้าของรอบ",
          patientContext: {
            title: "บริบทของผู้ป่วย",
            description: "สแน็ปช็อตและข้อมูลชีวตัวบ่งชี้ที่แชร์กับตัวประมวลผลงานวิจัย",
            contextTitle: "สแน็ปช็อตบริบท",
            contextEmpty: "ยังไม่มีสแน็ปช็อตบริบท",
            biomarkerTitle: "สรุปชีวตัวบ่งชี้",
            biomarkerEmpty: "ไม่มีข้อมูลชีวตัวบ่งชี้",
          },
          rounds: {
            title: "รอบการวิจัย",
            description: "แต่ละรอบสร้างต่อจากรอบก่อนหน้าเพื่อค้นหาหลักฐานที่มีคุณภาพสูงขึ้น",
            awaitingFirst: "รอผลลัพธ์ของรอบแรก…",
            queuedTemplate: "ยังค้างอยู่ {count} รอบ",
            badgeTemplate: "รอบ {n}",
            inProgress: "กำลังดำเนินการ",
            toggleDetails: "สลับรายละเอียดรอบ",
            queryPrefix: "คำค้น:",
            keyFindings: "ข้อค้นพบสำคัญ",
            recommendationsTitle: "ขั้นตอนถัดไปที่แนะนำ",
          },
          mainReport: {
            title: "รายงานหลัก",
            description:
              "ไฟล์ Markdown จะถูกสร้างหลังจากทุกรอบเสร็จสิ้น รวมการอ้างอิงแบบอินไลน์",
            pending: "รายงานสุดท้ายจะแสดงเมื่อทุกรอบเสร็จสิ้น",
          },
          references: {
            title: "แหล่งอ้างอิง",
            description: "การอ้างอิงแบบอินไลน์เชื่อมโยงกับรายชื่อแหล่งที่มาด้านล่าง",
          },
        },
        reportCard: {
          status: {
            queued: "อยู่ในคิว",
            processing: "กำลังประมวลผล",
            completed: "เสร็จสิ้น",
            failed: "ล้มเหลว",
          },
          inProgress: "กำลังดำเนินการ",
          citationsLabel: "การอ้างอิง",
          readyLabel: "รายงานพร้อมแล้ว",
          roundProgressTemplate: "ความคืบหน้ารอบ {done} / {total}",
        },
        citations: {
          empty: "การอ้างอิงจะแสดงที่นี่เมื่ออย่างน้อยหนึ่งรอบเสร็จสิ้น",
          viewSource: "ดูแหล่งที่มา",
          publishedPrefix: "เผยแพร่ ",
          accessedPrefix: "เข้าถึงเมื่อ ",
        },
      },
      marketplace: {
        breadcrumb: "Data marketplace",
        pageTitle: "Data contribution marketplace",
        pageDescriptionTemplate:
          "{name}, Polaris lets you opt into research on your terms. Review campaigns, control consent, and track payouts in one place.",
        empty: {
          title: "No contribution campaigns available",
          description:
            "You’ll see eligible research campaigns here once Polaris has enough structured data to match you.",
          cta: "Review documents",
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
            "Nightly automation compares cohort filters against your latest records. Review the matches below before granting consent.",
          empty:
            "No cohort matches yet. Upload new records or check back after the next refresh.",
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
            title: "Reward ledger",
            empty:
              "No payouts recorded yet. As batches reconcile, entries will appear here.",
            table: {
              amount: "Amount",
              type: "Type",
              status: "Status",
              notes: "Notes",
            },
          },
          exports: {
            title: "Transparency timeline",
            empty:
              "No exports have been performed yet. Once data is shared, you’ll see records with payment references.",
            table: {
              exported: "Exported",
              dataTypes: "Data types",
              records: "Records",
              paymentStatus: "Payment status",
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
        breadcrumb: "Biomarkers",
        pageTitle: "Biomarker Tracking",
        pageDescription:
          "Track your lab results over time, see how they compare to reference ranges, and get AI-powered alerts on important changes.",
        header: {
          showingTemplate:
            "Showing {biomarkers} biomarker(s) · {readings} total readings · {flagged} outside range",
          toggleAll: "Show all",
          toggleFlaggedOnly: "Outside Range Only",
        },
        empty:
          "No results for this filter. Add your first lab result to start tracking your trends.",
        table: {
          biomarker: "Biomarker",
          trend: "Trend",
          latestValue: "Latest value",
          referenceRange: "Reference range",
          date: "Date",
          status: "Status",
        },
        card: {
          readingsCount: "{count} reading(s)",
          trendAria: "Biomarker trend for {biomarker}",
          latestValue: "Latest value",
          referenceRange: "Reference range",
          date: "Date",
          status: "Status",
        },
        status: {
          noRange: "No Range Set",
          noRangeHelper: "Reference range not provided",
          above: "Above range",
          aboveHelper: "Target ≤ {max}",
          below: "Below range",
          belowHelper: "Target ≥ {min}",
          within: "Within range",
          withinHelper: "On target",
        },
        dialog: {
          trigger: "Add reading",
          title: "Add biomarker reading",
          description:
            "Log a new lab result to keep your trends up-to-date and get immediate feedback on how it compares to reference ranges.",
          form: {
            biomarkerLabel: "Biomarker",
            biomarkerPlaceholder: "e.g. CA-125",
            valueLabel: "Value",
            unitLabel: "Unit",
            unitPlaceholder: "mg/dL",
            refMinLabel: "Reference Range (Min)",
            refMaxLabel: "Reference Range (Max)",
            optionalPlaceholder: "Optional",
            observedLabel: "Observed on",
            saveButton: "Save reading",
            saving: "Saving...",
            cancel: "Cancel",
          },
        },
        toasts: {
          saved: "Biomarker reading saved.",
          saveError: "We couldn't save that biomarker reading. Try again.",
          invalid: "Please review the highlighted fields.",
        },
      },

      settings: {
        menu: {
          account: "Account",
          appearance: "Appearance",
          connections: "Connections",
          notifications: "Notifications",
          sessions: "Sessions",
          password: "Password",
        },
        pages: {
          account: {
            title: "Account",
            avatar: "Avatar",
            clickToChange: "Click avatar to change profile picture.",
            nameEmail: "Name & Email address",
            currentSignIn: "Current sign in",
            signedInAs: "You are signed in as {email}",
            deleteAccount: "Delete account",
            deleteDescription: "Permanently delete your account.",
          },
          appearance: {
            title: "Appearance",
            description:
              "Customize the appearance of the app. Automatically switch between day and night themes.",
          },
          connections: {
            title: "Connections",
            description:
              "You can connect your account to third-party services below.",
          },
          notifications: {
            title: "Notifications",
            description:
              "Choose how Polaris should remind you about care updates.",
            form: {
              cardTitle: "Reminder preferences",
              cardDescription:
                "Configure cadence, delivery channels, and reminder times.",
              enableLabel: "Enable reminders",
              enableDescription:
                "Reminders include daily digests of documents, AI summaries, and trial matches.",
              cadenceLabel: "Cadence",
              sendTimeLabel: "Reminder time (UTC)",
              timezoneLabel: "Timezone",
              timezoneFootnote:
                "Timezone selection is stored for future localisation.",
              channelsLabel: "Delivery channels",
              cadenceOptions: {
                daily: "Daily",
                weekly: "Weekly",
                monthly: "Monthly",
              },
              channelNames: { email: "Email", sms: "SMS", push: "Push" },
              save: "Save preferences",
              saving: "Saving...",
            },
            upcoming: {
              title: "Upcoming schedule",
              description: "Track the next planned send and recent deliveries.",
              nextReminder: "Next reminder",
              disabled: "Reminders are currently disabled.",
              recentTitle: "Recent deliveries",
              recentEmpty: "No reminder deliveries recorded yet.",
            },
          },
          email: {
            title: "Email Notifications",
            description:
              "Manage your email notification preferences and subscription.",
            cardTitle: "Email Settings",
            cardDescription:
              "Configure how and when you receive email notifications.",
            save: "Save Preferences",
            saving: "Saving...",
            enableLabel: "Enable Email Notifications",
            enableDescription: "Receive email notifications from Polaris",
            frequencyLabel: "Notification Frequency",
            frequencyHelp: "Choose how often you want to receive notifications",
            digestTimeLabel: "Digest Time",
            digestTimeHelp: "What time would you like to receive your digest?",
            categoriesLabel: "Notification Categories",
            categoriesDescription:
              "Choose which types of notifications you want to receive.",
            frequencyOptions: {
              instant: "Immediate",
              daily: "Daily",
              weekly: "Weekly",
              never: "Never",
            },
            categories: {
              appointments: {
                name: "Appointments",
                description:
                  "Receive notifications about upcoming appointments",
              },
              documents: {
                name: "Documents",
                description: "Get notified when new documents are uploaded",
              },
              messages: {
                name: "Messages",
                description: "Alerts for new messages from your care team",
              },
              biomarkers: {
                name: "Biomarkers",
                description: "Notifications for biomarker results and alerts",
              },
              tasks: {
                name: "Tasks & Reminders",
                description: "Reminders for tasks and due dates",
              },
              system: {
                name: "System Notifications",
                description:
                  "Important system updates and account notifications",
              },
              marketing: {
                name: "Marketing & Updates",
                description: "Product updates, tips, and newsletters",
              },
            },
          },
          password: {
            title: "Password",
            changeTitle: "Change your password",
            changeDescription:
              "If you have already set your password, you can update it here. If you have forgotten your password, please reset it below.",
            resetTitle: "Reset your password",
            resetDescription:
              "If you have forgotten your password, you can reset it here. Alternatively, if have signed up via Github / Google and more, you can set your password here too.",
            resetCta: "Reset password ↗",
          },
          sessions: {
            title: "Sessions",
            description:
              "If necessary, you can sign out of all other browser sessions. Some of your recent sessions are listed below, but this list may not be complete. If you think your account has been compromised, you should also update your password.",
          },
        },
      },
    },
  },
  ms: {
    languageName: "Bahasa Melayu",
    common: {
      home: "Laman utama",
      actions: {
        signIn: "Log masuk",
        signUp: "Daftar",
        getStarted: "Mulakan percuma",
        startFreeToday: "Mulakan percuma hari ini",
        seeHowItWorks: "Lihat cara ia berfungsi",
      },
      languageSwitcher: {
        label: "Bahasa",
        placeholder: "Pilih bahasa",
      },
      passwordField: {
        show: "Tunjukkan kata laluan",
        hide: "Sembunyikan kata laluan",
      },
    },
    landing: {
      hero: {
        badge: "Panduan Melalui Penyelidikan & Ujian Klinikal",
        title: "Navigasi Perjalanan Kesihatan Anda dengan Yakin",
        highlight: "Perjalanan Anda, Keputusan Anda, Sokongan Kami",
        description:
          "Polaris di sini untuk menyokong anda dan orang yang anda sayangi. AI kami yang prihatin menawarkan pandangan yang jelas dan diperibadikan, memperkasakan anda untuk membuat keputusan yang termaklum dan yakin tentang kesihatan anda, setiap langkah.",
        primaryCta: "Mulakan Perjalanan Anda",
        secondaryCta: "Ketahui Cara Kami Membantu",
        trustBadges: [
          "Sentiasa percuma untuk bermula",
          "Tiada kad kredit diperlukan",
          "Privasi anda adalah keutamaan kami",
        ],
      },
      patients: {
        badge: "Untuk Pesakit & Keluarga",
        heading: "Menemui pilihan rawatan yang lebih baik, bersama-sama.",
        description:
          "Dengan menggabungkan analisis AI lanjutan dengan kemesraan rangkaian sokongan anda, Polaris adalah rakan kongsi anda dari memahami diagnosis hingga meneroka ujian klinikal yang membawa harapan baru.",
        cta: "Mulakan Perjalanan Pesakit Anda",
        features: {
          aiCompanion: {
            title: "Rakan Kesihatan AI Peribadi Anda",
            description:
              "Rakan AI anda di sini untuk mendengar dan memahami kisah kesihatan lengkap anda. Ia membantu menjelaskan penyelidikan, menerangkan keputusan ujian, menyediakan anda untuk janji temu, dan dengan lembut membimbing anda ke arah pilihan rawatan yang diperibadikan dan ujian klinikal.",
          },
          supportTeam: {
            title: "Lingkaran Sokongan Anda, Sentiasa Dekat",
            description:
              "Anda tidak pernah bersendirian dalam perjalanan ini. Jemput keluarga dan rakan dengan mudah untuk membantu anda menguruskan janji temu, menjejaki kemajuan anda, dan membuat keputusan penting bersama anda, bersama-sama.",
          },
          documentHub: {
            title: "Hab Dokumen Selamat Anda",
            description:
              "Tempat yang selamat dan mudah untuk memuat naik, menyusun, dan berkongsi dokumen perubatan anda. Daripada keputusan makmal hingga laporan pengimejan, semuanya tersusun dan boleh diakses pada bila-bila masa anda memerlukannya.",
          },
        },
      },
      caregivers: {
        badge: "Untuk Pasukan Sokongan Anda",
        heading: "Sokong orang yang anda sayangi dengan jelas dan yakin.",
        description:
          "Sama ada anda ahli keluarga, rakan, atau penjaga profesional, Polaris menyediakan alat dan pandangan yang anda perlukan untuk menawarkan sokongan terbaik.",
        cta: "Sertai Pasukan Sokongan",
        features: {
          monitor: {
            title: "Pandangan Jelas tentang Perjalanan Mereka",
            description:
              "Papan pemuka tunggal yang dikongsi menunjukkan status setiap pesakit yang telah menjemput anda, jadi anda boleh sentiasa dimaklumkan sepintas lalu tanpa perlu menelefon atau menghantar teks.",
          },
          coordinate: {
            title: "Penyelarasan Penjagaan yang Lancar",
            description:
              "Berkomunikasi secara langsung dan selamat dengan pesakit. Terima kemas kini masa nyata tentang gejala, ubat-ubatan, dan janji temu, semuanya di satu tempat.",
          },
          assistant: {
            title: "Pembantu AI untuk Pasukan Anda",
            description:
              "Terima pandangan berdasarkan data dan analisis trend untuk bersedia menghadapi lawatan doktor. Rasa yakin mengetahui soalan apa yang perlu ditanya dan cara terbaik untuk menyokong mereka.",
          },
        },
      },
      howItWorks: {
        heading: "Bermula adalah mudah",
        description:
          "Tiada persediaan atau latihan yang rumit diperlukan. Hanya beberapa langkah mudah untuk mula menyelaraskan penjagaan.",
        steps: {
          create: {
            step: "1",
            title: "Cipta Akaun Anda",
            description:
              "Mendaftar sebagai pesakit atau ahli pasukan sokongan adalah cepat dan mudah—ia mengambil masa kurang daripada dua minit.",
          },
          connect: {
            step: "2",
            title: "Sambungkan Lingkaran Penjagaan Anda",
            description:
              "Pesakit boleh menjemput keluarga, rakan, atau penjaga untuk menyertai lingkaran mereka. Ahli pasukan sokongan hanya perlu menerima jemputan untuk berhubung.",
          },
          manage: {
            step: "3",
            title: "Urus Perjalanan Kesihatan Anda, Bersama-sama",
            description:
              "Mula memuat naik dokumen, menjejaki gejala, menghantar mesej dengan selamat, dan menerima pandangan berguna yang dikuasakan oleh AI.",
          },
        },
      },
      testimonials: {
        heading: "Kisah benar harapan dan pemerkasaan",
        description:
          "Dengar daripada pesakit dan keluarga yang telah menemui jalan baru ke hadapan dengan Polaris.",
        list: {
          sarah: {
            quote:
              "Polaris menemui ujian klinikal yang tidak akan saya temui sendiri. AI membantu saya memahami bagaimana ia boleh membantu keadaan khusus saya, dan keluarga saya berada di sana untuk menyokong keputusan saya. Ia membawa kami begitu banyak harapan.",
            author: "Sarah M.",
            role: "Pesakit",
          },
          david: {
            quote:
              "Analisis AI mendedahkan pendekatan rawatan baru yang tidak dipertimbangkan oleh doktor ibu saya. Kami membawa maklumat itu ke janji temunya yang seterusnya, dan ia membawa kepada perubahan positif dalam pelan rawatannya.",
            author: "David L.",
            role: "Anak & Penyokong",
          },
          jennifer: {
            quote:
              "Setiap minggu, Polaris menyediakan penyelidikan terkini yang relevan dengan keadaan ayah saya. Kami berasa lebih berdaya kerana mengetahui kami tidak terlepas pilihan yang berpotensi mengubah hidup. Papan pemuka memastikan seluruh keluarga kami berada di halaman yang sama.",
            author: "Jennifer K.",
            role: "Anak & Penyelaras Penjagaan",
          },
        },
      },
      cta: {
        heading:
          "Mulakan perjalanan anda ke arah pilihan rawatan yang lebih baik hari ini.",
        description:
          "Sertai komuniti pesakit yang mencari harapan baru melalui penyelidikan yang dikuasakan oleh AI dan padanan ujian klinikal, semuanya sambil dikelilingi oleh kasih sayang dan sokongan keluarga dan rakan-rakan.",
        primaryCta: "Mulakan Perjalanan Anda Secara Percuma",
        secondaryCta: "Log Masuk ke Akaun Anda",
        footnote:
          "Percuma untuk bermula • Tiada kad kredit diperlukan • Anda yang mengawal",
      },
      footer: {
        description:
          "Membantu anda dan orang yang anda sayangi menavigasi jalan ke arah kesihatan yang lebih baik dengan AI yang prihatin dan sokongan komuniti.",
        product: {
          title: "Produk",
          links: {
            patients: "Untuk Pesakit & Keluarga",
            support: "Untuk Pasukan Sokongan",
            features: "Ciri-ciri",
            pricing: "Harga",
          },
        },
        company: {
          title: "Syarikat",
          links: {
            about: "Tentang Kami",
            privacy: "Dasar Privasi",
            terms: "Syarat Perkhidmatan",
            security: "Keselamatan",
          },
        },
        support: {
          title: "Sokongan",
          links: {
            docs: "Dokumentasi",
            help: "Pusat Bantuan",
            contact: "Hubungi Kami",
          },
        },
        legal:
          "© {year} {app}. Hak Cipta Terpelihara. Perkhidmatan ini adalah untuk tujuan maklumat sahaja dan bukan pengganti nasihat, diagnosis, atau rawatan perubatan profesional. Sentiasa dapatkan nasihat doktor anda atau penyedia kesihatan lain yang berkelayakan dengan sebarang soalan yang mungkin anda ada mengenai keadaan perubatan.",
      },
    },
    auth: {
      common: {
        emailLabel: "E-mel",
        passwordLabel: "Kata Laluan",
        nameLabel: "Nama Penuh",
        newPasswordLabel: "Kata Laluan Baru",
        confirmPasswordLabel: "Sahkan Kata Laluan Baru",
        emailPlaceholder: "anda.email@example.com",
        passwordPlaceholder: "Masukkan kata laluan anda",
        namePlaceholder: "Masukkan nama penuh anda",
        forgotPasswordLink: "Lupa kata laluan anda?",
        backToSignIn: "Kembali ke Log Masuk",
        orContinue: "Atau teruskan dengan",
        socialLoginWith: "Teruskan dengan {provider}",
        sessionExpired:
          "Untuk keselamatan anda, sesi anda telah tamat tempoh. Sila log masuk semula untuk meneruskan.",
      },
      signIn: {
        title: "Selamat Kembali",
        description:
          "Log masuk ke akaun anda untuk meneruskan perjalanan anda.",
        button: "Log Masuk",
        buttonLoading: "Sedang Log Masuk...",
        noAccount: "Tiada akaun?",
        noAccountCta: "Buat satu sekarang",
      },
      signUp: {
        title: "Cipta Akaun Anda",
        description:
          "Sertai komuniti kami untuk mendapatkan pandangan dan sokongan kesihatan yang diperibadikan. Ianya percuma untuk bermula.",
        roleLegend: "Bagaimana anda menyertai kami hari ini?",
        roleHelper:
          "Ini membantu kami memperibadikan pengalaman anda. 'Pasukan Sokongan' termasuk keluarga, rakan, dan sesiapa sahaja yang membantu penjagaan.",
        roles: {
          patient: {
            label: "Saya seorang Pesakit atau Ahli Keluarga",
            description:
              "Saya sedang melalui perjalanan kesihatan untuk diri sendiri atau orang yang disayangi.",
          },
          caregiver_support: {
            label: "Saya adalah Ahli Pasukan Sokongan",
            description:
              "Saya membantu seseorang dengan memberikan penjagaan dan sokongan.",
          },
        },
        button: "Cipta Akaun",
        buttonLoading: "Mencipta Akaun...",
        terms: {
          template:
            "Dengan meneruskan, anda bersetuju dengan {terms} dan {privacy} kami.",
          agreement:
            "Saya telah membaca dan bersetuju dengan {terms} dan {privacy}, dan mengakui {medicalDisclaimer}.",
          termsLabel: "Syarat Perkhidmatan",
          privacyLabel: "Dasar Privasi",
          medicalDisclaimerLabel: "Penafian Perubatan",
        },
        hasAccount: "Sudah mempunyai akaun?",
        hasAccountCta: "Log masuk di sini",
      },
      forgotPassword: {
        title: "Lupa Kata Laluan Anda?",
        description:
          "Tiada masalah. Masukkan alamat e-mel anda di bawah dan kami akan menghantar pautan untuk menetapkannya semula.",
        placeholder: "Masukkan alamat e-mel anda",
        button: "Hantar Pautan Tetapan Semula",
        buttonLoading: "Menghantar...",
      },
      resetPassword: {
        title: "Tetapkan Kata Laluan Baru",
        description:
          "Cipta kata laluan baru yang kukuh untuk akaun anda. Ia mestilah sekurang-kurangnya 8 aksara.",
        button: "Tetapkan Semula Kata Laluan",
        buttonLoading: "Menetapkan semula...",
      },
      completeProfile: {
        titleTemplate: "Selamat datang, {name}! Mari sediakan profil anda.",
        description:
          "Beberapa butiran lanjut akan membantu kami menyesuaikan pengalaman anda dan menghubungkan anda dengan sumber yang betul.",
        roleLegend: "Apakah peranan utama anda?",
        roleHelper:
          "Ini membantu kami memahami cara anda akan menggunakan Polaris. Anda sentiasa boleh mengubahnya kemudian.",
        button: "Lengkapkan Profil",
        buttonLoading: "Menyimpan...",
      },
    },
    notFound: {
      message: "Alamak! Kami tidak dapat mencari halaman itu.",
      detail:
        "Nampaknya halaman yang anda cari tidak wujud atau mungkin telah dialihkan. Mari kami bantu anda kembali ke landasan yang betul.",
    },
    todos: {
      title: "Tugasan",
      addTask: "Tambah Tugasan",
      createTaskTitle: "Cipta Tugasan Baharu",
      createTaskDescription:
        "Tambah tugasan baharu dengan butiran, keutamaan dan tarikh akhir.",
      noTasksFound: "Tiada tugasan ditemui",
      noTasksFoundDetail:
        "Cuba laraskan penapis anda atau cipta tugasan baharu.",
      filters: {
        allTasks: "Semua Tugasan",
        overdue: "Tertunggak",
        dueToday: "Tarikh Akhir Hari Ini",
        thisWeek: "Minggu Ini",
        completed: "Selesai",
        allPriorities: "Semua Keutamaan",
        urgent: "Mendesak",
        high: "Tinggi",
        normal: "Biasa",
        low: "Rendah",
        allCategories: "Semua Kategori",
        medication: "Ubat",
        appointment: "Janji Temu",
        exercise: "Senaman",
        diet: "Diet",
        labWork: "Kerja Makmal",
        other: "Lain-lain",
      },
      form: {
        taskTitle: "Tajuk Tugasan",
        taskTitlePlaceholder: "Masukkan perihalan tugasan",
        priority: "Keutamaan",
        selectPriority: "Pilih keutamaan",
        category: "Kategori",
        selectCategory: "Pilih kategori",
        dueDate: "Tarikh Akhir (Pilihan)",
        notes: "Nota (Pilihan)",
        notesPlaceholder: "Tambah butiran atau arahan tambahan",
        addTask: "Tambah Tugasan",
        addingTask: "Menambah...",
      },
      item: {
        overdueBy: "Tertunggak oleh",
        due: "Tarikh akhir",
      },
    },
    userNav: {
      homePage: "Laman Utama",
      accountSettings: "Tetapan Akaun",
      adminPanel: "Panel Pentadbir",
      logout: "Log keluar",
    },
    dashboard: {
      title: "Papan Pemuka",
      uploadDocument: "Muat naik dokumen",
      reviewTimeline: "Semak garis masa",
      inviteSupportTeam: "Jemput ahli pasukan sokongan",
      getSecondOpinion: "Dapatkan Pendapat Kedua",
      greeting: "Hai, {preferredName}!",
      overview: {
        title: "Papan Pemuka Anda",
        breadcrumb: "Gambaran Keseluruhan",
        welcomeBack: "Selamat kembali",
        healthSummary: "Berikut adalah ringkasan kesihatan semasa anda.",
        pendingReviews: "Ulasan yang belum selesai",
        document: "dokumen",
        documents: "dokumen",
        upcomingEvents: "Acara akan datang",
        none: "Tiada",
        assistantStatus: "Status pembantu",
        ready: "Sedia",
        wakingUp: "Sedang bangun",
        totalDocuments: "Jumlah dokumen",
        timelineEventsTracked: "Peristiwa garis masa yang dijejaki",
        biomarkersTracked: "Biomarker yang dijejaki",
        selfReportsThisWeek: "Laporan Kendiri Minggu Ini",
        latestDocuments: "Dokumen terkini",
        latestDocumentsDescription:
          "Dokumen yang baru anda tambahkan dan statusnya.",
        buildYourHealthRecord: "Bina Rekod Kesihatan Anda",
        buildYourHealthRecordDescription:
          "Mulakan dengan memuat naik rekod perubatan pertama anda. Polaris akan menyusunnya secara automatik dan menghasilkan ringkasan serta entri garis masa untuk anda.",
        uploadDocumentAction: "Muat naik dokumen",
        autoExtractTip:
          "Polaris mengekstrak diagnosis, ubat-ubatan, dan biomarker secara automatik supaya ia muncul di seluruh hab dalam beberapa saat.",
        untitledDocument: "Dokumen tanpa tajuk",
        uploaded: "Dimuat naik",
        recentTimelineEvents: "Peristiwa garis masa terkini",
        recentTimelineEventsDescription:
          "Tonggak penting dan aktiviti dari perjalanan kesihatan anda.",
        timelineStartsHere: "Garis Masa Kesihatan Anda Bermula Di Sini",
        timelineStartsHereDescription:
          "Apabila anda menambah dokumen, tonggak penting akan muncul secara automatik. Anda juga boleh menambah acara anda sendiri, seperti janji temu atau rawatan.",
        openTimeline: "Buka garis masa",
        visitBrief: "Perlukan ringkasan lawatan?",
        visitBriefDescription:
          "Mulakan entri garis masa untuk menghasilkan ringkasan yang boleh dicetak untuk janji temu anda yang seterusnya.",
        createTimelineEntry: "Buat entri garis masa",
        biomarkerHighlights: "Sorotan biomarker",
        biomarkerHighlightsDescription:
          "Keputusan makmal terkini anda dan pandangan berkuasa AI.",
        trackedBiomarker: "biomarker yang dijejaki",
        trackedBiomarkers: "biomarker yang dijejaki",
        flaggedValue: "nilai yang ditandakan",
        flaggedValues: "nilai yang ditandakan",
        trackFirstBiomarker: "Jejaki biomarker pertama anda",
        trackFirstBiomarkerDescription:
          "Catat keputusan makmal terkini untuk menjejaki trend dan mendapatkan amaran berkuasa AI mengenai perubahan penting.",
        logBiomarker: "Catat biomarker",
        baselineLabsTip:
          "Bawa keputusan makmal asas dari 90 hari terakhir—Polaris akan menyerlahkan nilai di luar julat serta-merta.",
        observed: "Diperhatikan",
        range: "Julat",
        selfReportedNotes: "Nota yang dilaporkan sendiri",
        selfReportedNotesDescription: "Entri gejala dan nota terkini anda.",
        entryLogged: "entri dicatat",
        entriesLogged: "entri dicatat",
        categoryTracked: "kategori dijejaki",
        categoriesTracked: "kategori dijejaki",
        highSeverityNote: "nota tahap kritikal tinggi",
        highSeverityNotes: "nota tahap kritikal tinggi",
        captureHowYouFeel: "Catat perasaan anda",
        captureHowYouFeelDescription:
          "Nota harian ringkas membantu pasukan penjagaan anda melihat apa yang berkesan. Mulakan dengan gejala, mood, atau kesan ubat.",
        addSelfReport: "Tambah laporan kendiri",
        sharingPatternTip:
          "Berkongsi corak dengan pasukan sokongan anda? Tandai nota anda supaya mereka menerima kemas kini dalam taklimat mereka.",
        symptom: "Gejala:",
        unableToLoadDashboard: "Tidak dapat memuatkan papan pemuka",
        unableToLoadDashboardDescription:
          "Sila segarkan semula halaman atau cuba lagi sebentar lagi.",
      },
      caregiver: {
        title: "Papan Pemuka Pasukan Sokongan",
        breadcrumb: "Gambaran Keseluruhan",
        welcomeBack: "Selamat kembali, {name}!",
        supportingPatient: "Anda menyokong {count} pesakit.",
        supportingPatients: "Anda menyokong {count} pesakit.",
        description:
          "Ini adalah ruang anda untuk menguruskan jemputan, menyemak kemas kini, dan berkomunikasi dengan selamat.",
        activePatients: "Pesakit aktif",
        secureAccess: "Anda mempunyai akses selamat",
        pendingInvitations: "Jemputan yang belum selesai",
        waitingResponse: "Menunggu jawapan anda",
        unreadThreads: "Utas yang belum dibaca",
        newMessages: "Mesej baru untuk disemak",
        activePatientsCount: "Pesakit aktif ({count})",
        secureAccessDescription:
          "Anda mempunyai akses selamat kepada pesakit berikut.",
        readyToSupport: "Sedia untuk Menyokong",
        readyToSupportDescription:
          "Sebaik sahaja pesakit menerima jemputan anda untuk menyertai pasukan penjagaan mereka, mereka akan muncul di sini.",
        pendingInvitationsCount: "Jemputan yang belum selesai ({count})",
        acceptInvitations:
          "Terima jemputan ini untuk mula bekerjasama dalam perjalanan kesihatan mereka.",
        allCaughtUp: "Semua sudah selesai",
        noPendingInvitations:
          "Anda tiada jemputan yang belum selesai pada masa ini.",
        relationship: "Hubungan:",
        unreadMessages: "Mesej yang belum dibaca",
        upToDate: "Terkini",
        joined: "Menyertai",
        invited: "Dijemput",
        viewMessages: "Lihat mesej",
        manageAccess: "Urus akses",
        invitationPending: "Jemputan belum selesai",
        reviewInvitation: "Semak jemputan",
        justNow: "sebentar tadi",
      },
      documents: {
        title: "Hab Dokumen",
        breadcrumb: "Dokumen",
        pageTitle: "Hab Dokumen Anda",
        pageDescription:
          "Ini adalah ruang pusat anda untuk semua rekod kesihatan. Jejaki statusnya dan lihat pandangan berkuasa AI semasa ia dijana.",
        detail: {
          metaTitle: "Dokumen",
          metaTitleDocument: "Dokumen",
          breadcrumb: "Dokumen",
          breadcrumbDocument: "Butiran Dokumen",
          backToDocuments: "Kembali ke dokumen",
          document: "Dokumen",
          documentDetail: "Butiran Dokumen",
          uploaded: "Dimuat naik",
          source: "Sumber",
          assistantQuickTake: "Petikan pantas pembantu",
          notSummarized:
            "Dokumen ini belum diringkaskan. Cuba lagi pengambilan untuk menghasilkan paparan naratif.",
          tokensProcessed: "{count} token diproses",
          highlightedFindings: "Penemuan yang diserlahkan",
          fullText: "Teks penuh",
          clinicalNotes: "Nota klinikal",
          original: "Asal",
          inlineViewer: "Pemapar sebaris",
          structuredTextNotAvailable:
            "Teks berstruktur belum tersedia untuk dokumen ini. Cuba lagi pengambilan setelah OCR selesai.",
          reviewTab: "Semakan",
          reviewInstructions:
            "Edit ringkasan Markdown di bawah. Perubahan akan menggantikan output Gemini yang dipaparkan pada tab Teks Penuh.",
          reviewPlaceholder:
            "Tambah Markdown yang telah dikemas kini untuk dibaca pesakit dan pembantu.",
          markAsReviewed: "Tandakan sebagai disemak",
          reviewOptionalLabel: "Langkah pilihan",
          notReviewedYet: "Belum disemak.",
          reviewStatusNotReviewed: "Belum disemak",
          reviewedByCareTeam: "Disemak oleh pasukan penjagaan",
          reprocessWithGemini: "Proses semula dengan Gemini",
          reprocessing: "Sedang memproses semula…",
          extractionDetails: "Butiran pengekstrakan",
          extractionModelLabel: "Model",
          extractionLatencyLabel: "Kelewatan",
          extractionFileSizeLabel: "Saiz fail",
          extractionStrategyLabel: "Strategi",
          extractionReviewedLabel: "Status semakan",
          manualReviewLabel: "Semakan manual",
          geminiPdfLabel: "Gemini PDF",
          geminiImageLabel: "Imej Gemini",
          downloadOriginal: "Muat turun asal",
          addNotePlaceholder: "Tambah nota atau pemerhatian...",
          contextOptional: "Konteks (pilihan)",
          useSelectedText: "Guna teks terpilih",
          pasteExcerptPlaceholder:
            "Tampal petikan yang relevan atau biarkan Polaris menangkap sorotan.",
          maxCharacters:
            "Maksimum 500 aksara. Pilihan disimpan bersama nota anda.",
          saving: "Menyimpan...",
          saveNote: "Simpan nota",
          notesAndHighlights: "Nota & sorotan",
          noAnnotations:
            "Belum ada anotasi. Catat perkara penting atau soalan untuk dibincangkan dengan pasukan penjagaan anda.",
          added: "Ditambah",
          documentMetadata: "Metadata dokumen",
          operationalDetails: "Butiran operasi dan penjejakan.",
          priority: "keutamaan",
          version: "v{version}",
          uploadedLabel: "Dimuat naik",
          checksum: "Checksum",
          lastUpdate: "Kemas kini terakhir",
          archived: "Diarkibkan",
          downloadOriginalButton: "Muat turun asal",
          openInNewTab: "Buka dalam tab baru",
          documentDetails: "Butiran dokumen",
          titleLabel: "Tajuk",
          titlePlaceholder: "cth. laporan MRI",
          documentTypeLabel: "Jenis dokumen",
          documentTypePlaceholder: "Keputusan makmal, pengimejan, rujukan...",
          saveChanges: "Simpan perubahan",
          retryIngestion: "Cuba lagi pengambilan",
          jobStatus: {
            completed: "Selesai",
            failed: "Gagal",
            canceled: "Dibatalkan",
            needsManualReview: "Perlu semakan manual",
            queued: "Dalam giliran",
            processing: "Memproses...",
            contentIngestion: "Pengambilan kandungan...",
            geminiExtraction: "Pengekstrakan Gemini...",
            structuredExtraction: "Pengekstrakan berstruktur...",
            entityPersistence: "Kegigihan entiti...",
          },
          requeuing: "Mengatur semula...",
          retryIngestionDescription:
            "Menghantar semula dokumen ini ke barisan pengambilan. Gunakan jika ia tersekat dalam pemprosesan atau baru sahaja gagal.",
          returnToStandardPriority: "Kembali ke keutamaan standard",
          escalateToHighPriority: "Naikkan ke keutamaan tinggi",
          standardPriorityDescription:
            "Keutamaan standard menghalakan dokumen melalui barisan kelompok biasa.",
          highPriorityDescription:
            "Keutamaan tinggi memindahkan dokumen ke barisan yang dipercepatkan.",
          updating: "Mengemas kini...",
          dangerZone: "Zon bahaya",
          dangerZoneDescription:
            "Memadam akan mengalih keluar dokumen ini dan pandangan yang berkaitan.",
          deleteDocument: "Padam dokumen",
          deleteDocumentTitle: "Padamkan dokumen ini?",
          deleteDocumentDescription:
            "Tindakan ini tidak boleh dibuat asal. Fail asal, anotasi, dan pandangan AI akan dialih keluar.",
          cancel: "Batal",
          delete: "Padam",
          deleting: "Memadam...",
          aiInsight: "Pandangan AI",
          summariesGenerated:
            "Ringkasan yang dijana daripada kandungan dokumen yang diperkaya.",
          notProcessed: "Dokumen ini belum diproses oleh pembantu.",
          tokensProcessedLabel: "Token diproses: {count}",
          processingHistory: "Sejarah pemprosesan",
          queueAttempts:
            "Percubaan barisan, percubaan semula, dan maklumat ralat.",
          noJobs: "Belum ada kerja yang direkodkan untuk dokumen ini.",
          queued: "Dalam barisan",
          status: "Status",
          attempts: "Percubaan",
          completed: "Selesai",
          error: "Ralat",
          extractedEntities: "Entiti yang diekstrak",
          structuredValues: "Nilai berstruktur yang ditangkap semasa analisis.",
          noEntities: "Tiada entiti berstruktur yang diekstrak.",
          type: "Jenis",
          value: "Nilai",
          confidence: "Keyakinan",
          revisionHistory: "Sejarah semakan",
          loggedActions:
            "Tindakan yang dicatat dan peristiwa versi untuk dokumen ini.",
          exportAudit: "Eksport audit (CSV)",
          noRevisions: "Belum ada peristiwa semakan yang direkodkan.",
        },
      },
      assistant: {
        breadcrumb: "Assistant",
        heroTitle: "AI Assistant Workspace",
        heroDescription:
          "Continue conversations, tap quick prompts, and stream real-time AI responses with intelligent context awareness.",
        sidebar: {
          title: "Conversations",
          description: "Jump back into a previous thread or start fresh.",
          newChatAria: "Start a new chat",
          empty:
            "No conversations yet. Start a new chat to begin your AI-powered journey.",
        },
        header: {
          newConversation: "New Conversation",
          updatedAgo: "Updated {distance}",
          readyFirstMessage: "Ready for your first message",
          messagesCount: "{count} messages",
        },
        input: {
          placeholder:
            "Ask the assistant for summaries, next steps, or follow-ups…",
        },
        toasts: {
          sendFailed: "Failed to send message. Please try again.",
          selectConversation: "Select a conversation before sending a message.",
          waitStreaming: "Please wait for the current response to finish.",
        },
        stats: {
          online: "Online & Ready",
          idle: "Idle",
          prompts: "Prompts",
          responses: "Responses",
          thisWeek: "this week",
          flagged: "Flagged",
          biomarkers: "biomarkers",
          latestDoc: "Latest doc:",
          untitled: "Untitled",
          nextEvent: "Next event:",
          onDate: "on",
        },
        empty: {
          title: "Start Your Conversation",
          description:
            "Ask about your documents, prepare for upcoming visits, or request support team-ready summaries. Your AI assistant is here to help you every step of the way.",
          features: {
            documentAnalysis: "Document Analysis",
            visitPreparation: "Visit Preparation",
            healthSummaries: "Health Summaries",
            biomarkerInsights: "Biomarker Insights",
          },
        },
      },
      messages: {
        breadcrumb: "Messages",
        pageTitle: "Secure Messaging",
        pageDescriptionPatient: "Communicate securely with your support team.",
        pageDescriptionCaregiver: "Communicate securely with your patients.",
        threadsTitle: "Conversations",
        emptyThreads: {
          title: "No conversations yet",
          descriptionPatient:
            "Start by inviting a support team member to your care circle.",
          descriptionCaregiver:
            "Wait for a patient to invite you to their support team.",
        },
        selectThread: {
          title: "Select a conversation",
          description: "Choose a conversation from the list to view messages.",
        },
        threadItem: {
          noMessages: "No messages yet",
        },
        input: {
          label: "Type your message",
          placeholder: "Type your message... (Cmd/Ctrl + Enter to send)",
          shortcutHint: "Press Cmd/Ctrl + Enter to send",
          sendAria: "Send message",
        },
        toasts: {
          sent: "Message sent",
          sentLive: "Message sent successfully",
          sendFailed: "Failed to send message",
        },
      },
      caregivers: {
        breadcrumb: "Support Team",
        pageTitle: "My Support Team",
        pageDescriptionTemplate:
          "{name}, invite family members or friends to access your health data securely. You control who sees what and can revoke access anytime.",
        invite: {
          title: "Invite a Support Team Member",
          description:
            "Send an invitation email. They'll need to create an account or sign in to accept.",
          form: {
            emailLabel: "Email",
            emailPlaceholder: "support@example.com",
            relationshipLabel: "Relationship (optional)",
            relationshipPlaceholder: "Mom, spouse, friend…",
            sendButton: "Send Invitation",
          },
        },
        empty: {
          title: "No support team members yet",
          description:
            "Invite someone to support you by sharing your health data securely.",
        },
        active: {
          title: "Active Support Team ({count})",
          description:
            "These support team members have accepted and can access your data.",
        },
        pending: {
          title: "Pending Invitations ({count})",
          description:
            "Waiting for support team members to accept their invitations.",
        },
        revoked: {
          title: "Revoked Access ({count})",
          description: "These support team members no longer have access.",
        },
        card: {
          access: {
            canEditTitle: "Can edit data",
            canEditDescription: "This member can add or modify your data.",
            viewOnlyTitle: "View-only access",
            viewOnlyDescription:
              "This member can view updates but can’t edit them.",
            editToggleLabel: "Edit rights",
            editToggleAriaEnable: "Enable edit rights for {name}",
            editToggleAriaDisable: "Disable edit rights for {name}",
          },
          meta: {
            invited: "Invited {time}",
            accepted: "Accepted {time}",
            revoked: "Revoked {time}",
          },
          revokeButton: "Revoke Access",
          sendingInvitation: "Sending invitation...",
          pending: "pending",
          status: {
            pending: "Pending",
            accepted: "Accepted",
            revoked: "Revoked",
          },
        },
        toasts: {
          inviteSent: "Invitation sent",
          accessRevoked: "Access revoked",
          permissionsUpdated: "Support team permissions updated",
        },
      },
      patients: {
        breadcrumb: "My Patients",
        pageTitle: "My Patients",
        pageDescriptionTemplate:
          "{name}, you have secure access to the health data of patients who have invited you. You can view their health records and communicate via secure messaging.",
        empty: {
          title: "No patients yet",
          description:
            "Wait for a patient to invite you to their support team. Once they accept, you'll see them here.",
        },
        active: {
          title: "Active Patients ({count})",
          description:
            "You have access to these patients' health data and messaging.",
        },
        pending: {
          title: "Pending Invitations ({count})",
          description:
            "These patients have invited you but you haven't accepted yet.",
        },
        card: {
          relationshipPrefix: "Relationship: {relationship}",
          status: {
            pending: "Pending",
            accepted: "Accepted",
            revoked: "Revoked",
          },
          meta: { invited: "Invited {time}", accepted: "Accepted {time}" },
          actions: {
            message: "Message",
            acceptInvitation: "Accept Invitation",
          },
          pending: "pending",
        },
      },
      timeline: {
        breadcrumb: "Timeline",
        pageTitle: "Your Health Timeline",
        pageDescription:
          "A chronological view of your health journey, including key events, documents, and milestones.",
        dateRange: {
          all: "全期間",
          last3m: "直近3か月",
          last6m: "直近6か月",
          last1y: "過去1年",
        },
        dateAgo: {
          today: "今日",
          daysAgoTemplate: "{count}日前",
        },
        moreEventsTemplate: "+{count} 件のイベント",
        filters: {
          label: "Filter timeline events",
          placeholder: "Filter by event type",
          allEvents: "All events",
        },
        views: { enhanced: "Enhanced View", classic: "Classic View" },
        showingCount: "Showing {filtered} of {total} events.",
        actions: { print: "Print Timeline", exportCsv: "Export CSV" },
        empty:
          "No events match this filter. Your timeline will build automatically as you add documents and other health information.",
        group: { unscheduled: "Unscheduled" },
        event: { sourceLinked: "Source: Linked Document" },
        csv: {
          headers: {
            date: "Date",
            type: "Type",
            title: "Title",
            description: "Description",
            documentId: "Document ID",
            status: "ステータス",
          },
        },
      },
      selfReports: {
        breadcrumb: "Self reports",
        pageTitle: "Self-reported notes",
        pageDescription:
          "Daily symptoms, wellbeing updates, and patient-entered notes.",
        filter: {
          label: "Filter self reports",
          placeholder: "Filter by category",
          all: "All categories",
        },
        empty:
          "No self reports available for this filter. Add a new note to keep the assistant in the loop.",
        list: { symptom: "Symptom: {value}", severity: "Severity: {value}" },
        dialog: {
          trigger: "Add note",
          title: "Add self report",
          description:
            "Log a quick update so the assistant and your care team can monitor trends between visits.",
          form: {
            categoryLabel: "Category",
            categoryPlaceholder: "e.g. symptom, mood",
            categorySuggestionsLabel: "Suggested categories",
            categorySuggestions: {
              symptom: "Symptom",
              mood: "Mood",
              medication: "Medication",
              treatment: "Treatment",
              sleep: "Sleep",
              energy: "Energy",
            },
            recordedLabel: "Recorded on",
            symptomLabel: "Symptom (optional)",
            symptomPlaceholder: "What changed?",
            severityLabel: "Severity",
            severityPlaceholder: "Select severity",
            notesLabel: "Notes",
            notesPlaceholder:
              "Share what you noticed, how you feel, or anything worth flagging.",
            saveButton: "Save note",
            saving: "Saving...",
            cancel: "Cancel",
          },
        },
        toasts: {
          saved: "Self report captured.",
          saveError: "We couldn't save that note. Please try again.",
          invalid: "Check the highlighted fields and try again.",
        },
      },
      trials: {
        breadcrumb: "Trials",
        pageTitle: "Clinical Trial Discovery",
        pageDescriptionTemplate:
          "{name}, these matches blend Polaris recommendations with deep research. Walk through eligibility, apply filters, and create a summary you can share confidently.",
        empty: {
          title: "Finding Your Trial Matches",
          description:
            "As Polaris analyzes your health records, potential clinical trials that match your unique profile will appear here.",
          ctaLabel: "Return to documents",
        },
        wizard: {
          eligibility: {
            title: "Assess Eligibility",
            description:
              "Review your top matches and see how your profile aligns.",
          },
          filters: {
            title: "Filter & Shortlist",
            description:
              "Use filters like location and trial phase to narrow your list.",
          },
          share: {
            title: "Share Summary",
            description:
              "Generate a shareable summary for your doctor or support team.",
          },
        },
        hero: {
          title: "Clinical Trial Discovery Wizard",
          descriptionTemplate:
            "{name}, these matches blend Polaris recommendations with deep research. Walk through eligibility, apply filters, and create a summary you can share confidently.",
        },
        eligibility: {
          headerTitle: "Your Top Matches",
          headerDescriptionTemplate:
            "Polaris analyzed {total} trials and highlighted these strong matches based on your unique health profile.",
          continueToFilters: "Continue to filters",
          labels: {
            location: "Location",
            score: "Score",
            matchedCriteria: "Matched criteria",
            noCriteria: "No criteria listed",
            nextSteps: "Next Steps / Missing Info",
            nothingOutstanding: "Nothing outstanding",
            matchedOn: "Matched {time}",
          },
          infoTitle: "How Polaris Scores Your Matches",
          infoDescription:
            "Our scoring considers your biomarkers, condition stage, prior therapies, and location. Trials with a high score are often a strong fit and may require only a few more details to confirm eligibility.",
          badge: {
            recommendation: "Polaris recommendation",
            research: "Deep research",
          },
          statusUnknown: "Status unknown",
        },
        filters: {
          headerTitle: "Filter & Shortlist",
          subtextTemplate:
            "Showing {shown} of {total} matches. Select trials you want to include in your shareable summary.",
          actions: {
            selectAllFiltered: "Select All Filtered",
            clearSelection: "Clear selection",
            continueToShare: "Continue to share",
          },
          groups: {
            location: "Location",
            decision: "Decision",
            status: "Status",
            all: "All",
          },
          card: {
            sourceRecommendation: "Recommendation",
            sourceResearch: "Deep research",
            statusUnknown: "Status unknown",
            phasePrefix: "Phase {phase}",
            remote: "Remote",
            scoreLabel: "Score {score}",
            includeInSummary: "Include in summary",
            selected: "Selected",
            addToSummary: "Add to summary",
          },
          empty:
            "No trials match the current filters. Try broadening the criteria.",
        },
        share: {
          headerTitle: "Shareable Summary",
          headerDescription:
            "Select which trials to highlight and generate a clipboard-ready briefing for support team members or clinicians.",
          actions: {
            back: "Back",
            preparing: "Preparing…",
            copySummary: "Copy summary ({count})",
          },
          info: {
            title: "Why Share This Summary?",
            description:
              "This summary bundles trial highlights, eligibility scores, and key details so your care team can act quickly. You can also give this summary to the Polaris Assistant to get help with next steps.",
            openAssistant: "Open assistant workspace",
          },
          selectedTrials: "Selected trials",
          adjustFilters:
            "Adjust filters to see trials you can include in the summary.",
          summaryPreview: "Summary preview",
          readyBadge: "Ready to share",
          placeholder:
            "Select trials and choose “Copy summary” to generate a shareable briefing.",
          toasts: {
            copied: "Summary copied to clipboard.",
            readyTitle: "Summary ready",
            readyDescription: "Copy manually from the preview below.",
            selectAtLeastOne: "Select at least one trial to include.",
          },
        },
        detailModal: {
          title: "Trial Details",
          viewOnCtGov: "View on ClinicalTrials.gov",
          close: "Close",
          sections: {
            overview: "Overview",
            eligibility: "Eligibility Assessment",
            criteria: "Matched Criteria",
            missingInfo: "Missing Information",
          },
          labels: {
            nctId: "NCT ID",
            title: "Title",
            status: "Status",
            phase: "Phase",
            location: "Location",
            sponsor: "Sponsor",
            decision: "Decision",
            rationale: "Rationale",
            matchLevel: "Match Level",
            score: "Score",
            matchedOn: "Matched on",
            source: "Source",
            none: "None",
            notSpecified: "Not specified",
          },
        },
      },
      guidelines: {
        breadcrumb: "Guidelines",
        pageTitle: "Guideline Analysis",
        pageDescription:
          "Polaris translates established clinical guidelines (from sources like NCCN) into actionable scorecards. This helps you see how your care plan aligns and where you might need to follow up with your doctor.",
        empty: {
          title: "Ready for Your Guideline Analysis",
          description:
            "As you add more health records, Polaris will compare your care plan against established clinical guidelines and show you how it aligns.",
          cta: "Upload documents",
        },
        secondOpinion: {
          title: "Ý kiến thứ hai từ AI",
          form: {
            placeholder:
              "Tùy chọn: liệt kê các câu hỏi hoặc mối lo cụ thể của bạn",
            generate: "Tạo ý kiến thứ hai",
            generating: "Đang tạo ý kiến thứ hai…",
          },
          toasts: {
            draftedTitle: "Đã tạo ý kiến thứ hai",
            draftedDescription:
              "Đã thêm bản tóm tắt theo góc nhìn lâm sàng cho hướng dẫn này.",
            errorTitle: "Không thể tạo ý kiến thứ hai",
            errorDescription: "Vui lòng thử lại sau ít phút.",
          },
          display: {
            draftedAtTemplate: "Soạn {time}",
            recently: "vừa xong",
            clinicianOverview: "Tổng quan dành cho bác sĩ",
            keyFindings: "Phát hiện chính",
            concerns: "Mối lo ngại",
            recommendedActions: "Hành động đề xuất",
            questionsForOncologist: "Câu hỏi cho bác sĩ ung bướu",
            promptedWithPrefix: "Được nhắc với:",
          },
        },
        header: {
          badgePending: "insight pending",
          updated: "Updated {time}",
          ringAverageLabel: "Average Alignment",
          ringAverageCaption: "Average score for all: {avg}/100",
          aligned: "aligned",
          partial: "partial progress",
          needsAttention: "need attention",
        },
        howItWorks: {
          title: "How This Analysis Works",
          description:
            "We compare your documented therapies, biomarkers, and follow-up plans against the established clinical pathway for your condition. The scorecards highlight what’s on track, what’s partially complete, and which parts of the guideline may require a discussion with your doctor.",
          badges: {
            nccn: "NCCN-referenced",
            sourced: "Document sourced",
            readyToShare: "Ready to Share",
          },
          actions: {
            askAssistant: "Ask the assistant",
            askAssistantToastTitle: "Assistant ready",
            askAssistantToastDesc:
              "Tell the assistant which guideline to deep dive and it will draft talking points.",
            reviewDocuments: "Review source documents",
            restart: "Restart guideline analysis",
            restartPending: "Restarting...",
            restartToastTitle: "Restart requested",
            restartToastDescription:
              "We're rebuilding the NCCN scorecards. Refresh this page in a bit to see updated results.",
            restartToastErrorTitle: "Restart failed",
            restartToastErrorDescription:
              "We couldn't restart the guideline analysis. Try again in a minute or contact support.",
            analyzeToastTitle: "Đã bắt đầu phân tích hướng dẫn",
            analyzeToastDescription:
              "Đang dựng lại mức độ phù hợp với NCCN. Vui lòng làm mới trang sau ít phút.",
            analyzeToastErrorTitle: "Không thể bắt đầu phân tích",
            analyzeToastErrorDescription:
              "Vui lòng thử lại hoặc liên hệ hỗ trợ.",
          },
        },
        card: {
          alignmentLabel: "Guideline Alignment",
          updated: "Updated {time}",
          sections: {
            summary: "Summary",
            recommendations: "Recommendations",
            gaps: "Gaps to address",
            education: "Education",
          },
          statusPending: "status pending",
          alignmentScore: "Alignment Score: {score} / 100",
        },
      },
      deepSearch: {
        breadcrumb: "Tìm kiếm chuyên sâu",
        pageTitle: "Nghiên cứu Tìm kiếm chuyên sâu",
        pageDescription:
          "Chạy quy trình Gemini + Google Search theo vòng lặp để tìm các lựa chọn điều trị mới, bằng chứng lâm sàng và trích dẫn phù hợp với hồ sơ của bạn.",
        newSearch: {
          label: "Chúng tôi nên nghiên cứu điều gì?",
          title: "Bắt đầu tìm kiếm mới",
          description:
            "Mô tả câu hỏi lâm sàng hoặc quyết định bạn đang xem xét.",
          placeholder:
            "Ví dụ: Nghiên cứu liệu pháp nhắm đích và chiến lược phối hợp cho ung thư vú ER+/HER2- di căn sau khi tiến triển với CDK4/6.",
          button: "Bắt đầu Tìm kiếm chuyên sâu",
          buttonLoading: "Đang bắt đầu Tìm kiếm chuyên sâu…",
          helper:
            "Chúng tôi sẽ chạy 3 vòng tìm kiếm chuyên sâu bằng Gemini với Google Search Grounding: bắt đầu rộng, đào sâu các manh mối tiềm năng, rồi kiểm chứng bằng ca lâm sàng và thử nghiệm lâm sàng.",
          badges: {
            geminiWithSearch: "Gemini 3.0 + Google Search",
            rounds: "Vòng: 3",
            references:
              "Tài liệu tham khảo: trích dẫn nội tuyến + nguồn chọn lọc",
          },
          toastSuccess:
            "Tìm kiếm chuyên sâu đã vào hàng đợi. Chúng tôi sẽ thông báo khi hoàn tất.",
          toastError:
            "Không thể bắt đầu tìm kiếm chuyên sâu. Vui lòng thử lại.",
        },
        previousSearches: {
          title: "Tìm kiếm trước đó",
          description:
            "Chọn một báo cáo để xem kết quả đầy đủ, chi tiết theo vòng và tài liệu tham khảo.",
          empty:
            "Chưa có tìm kiếm nào. Hãy bắt đầu Tìm kiếm chuyên sâu đầu tiên ở trên.",
        },
        reportViewer: {
          disclaimer:
            "Tìm kiếm chuyên sâu chạy tự động 3 vòng. Kết quả không thay thế tư vấn y khoa.",
          emptyTitle: "Báo cáo Tìm kiếm chuyên sâu",
          emptyDescription: "Chọn một tìm kiếm trước đó để xem kết quả.",
          emptyHelper:
            "Bắt đầu tìm kiếm chuyên sâu mới để tạo báo cáo nghiên cứu tùy chỉnh với trích dẫn nội tuyến.",
          headerTitle: "Gemini Tìm kiếm chuyên sâu",
          status: {
            completed: "เสร็จสิ้น",
            failed: "ล้มเหลว",
            researching: "กำลังค้นหา",
            queued: "อยู่ในคิว",
            round1: "รอบที่ 1: การสแกนภาพรวม (กว้าง)",
            round2: "รอบที่ 2: การวิเคราะห์เชิงลึก",
            round3: "รอบที่ 3: การตรวจสอบ",
            generating: "กำลังสร้างรายงานขั้นสุดท้าย...",
          },
          progressLabel: "Tiến độ vòng",
          patientContext: {
            title: "Ngữ cảnh bệnh nhân",
            description:
              "Bản tóm tắt + biomarker được chia sẻ với worker nghiên cứu.",
            contextTitle: "Ảnh chụp ngữ cảnh",
            contextEmpty: "Chưa có ảnh chụp ngữ cảnh.",
            biomarkerTitle: "Tóm tắt biomarker",
            biomarkerEmpty: "Không có dữ liệu biomarker.",
          },
          rounds: {
            title: "Các vòng nghiên cứu",
            description:
              "Mỗi vòng dựa trên vòng trước để khai thác bằng chứng chất lượng cao hơn.",
            awaitingFirst: "Đang chờ kết quả vòng đầu tiên…",
            queuedTemplate: "Còn {count} vòng đang chờ.",
            badgeTemplate: "Vòng {n}",
            inProgress: "Đang thực hiện",
            toggleDetails: "Bật/tắt chi tiết vòng",
            queryPrefix: "Truy vấn:",
            keyFindings: "Phát hiện chính",
            recommendationsTitle: "Bước tiếp theo được đề xuất",
          },
          mainReport: {
            title: "Báo cáo chính",
            description:
              "Bản xuất Markdown được tạo sau khi tất cả vòng hoàn tất. Bao gồm trích dẫn nội tuyến.",
            pending: "Báo cáo cuối sẽ xuất hiện khi tất cả vòng hoàn tất.",
          },
          references: {
            title: "Tài liệu tham khảo",
            description:
              "Trích dẫn nội tuyến liên kết tới danh sách nguồn bên dưới.",
          },
        },
        reportCard: {
          status: {
            queued: "Trong hàng đợi",
            processing: "Đang xử lý",
            completed: "Hoàn tất",
            failed: "Thất bại",
          },
          inProgress: "Đang thực hiện",
          citationsLabel: "trích dẫn",
          readyLabel: "Báo cáo sẵn sàng",
          roundProgressTemplate: "Tiến độ vòng {done} / {total}",
        },
        citations: {
          empty: "Trích dẫn sẽ xuất hiện ở đây khi ít nhất một vòng hoàn tất.",
          viewSource: "Xem nguồn",
          publishedPrefix: "Xuất bản ",
          accessedPrefix: "Truy cập ",
        },
      },
      marketplace: {
        breadcrumb: "Data marketplace",
        pageTitle: "Data contribution marketplace",
        pageDescriptionTemplate:
          "{name}, Polaris lets you opt into research on your terms. Review campaigns, control consent, and track payouts in one place.",
        empty: {
          title: "No contribution campaigns available",
          description:
            "You’ll see eligible research campaigns here once Polaris has enough structured data to match you.",
          cta: "Review documents",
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
            "Nightly automation compares cohort filters against your latest records. Review the matches below before granting consent.",
          empty:
            "No cohort matches yet. Upload new records or check back after the next refresh.",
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
            title: "Reward ledger",
            empty:
              "No payouts recorded yet. As batches reconcile, entries will appear here.",
            table: {
              amount: "Amount",
              type: "Type",
              status: "Status",
              notes: "Notes",
            },
          },
          exports: {
            title: "Transparency timeline",
            empty:
              "No exports have been performed yet. Once data is shared, you’ll see records with payment references.",
            table: {
              exported: "Exported",
              dataTypes: "Data types",
              records: "Records",
              paymentStatus: "Payment status",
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
        breadcrumb: "Biomarkers",
        pageTitle: "Biomarker Tracking",
        pageDescription:
          "Track your lab results over time, see how they compare to reference ranges, and get AI-powered alerts on important changes.",
        header: {
          showingTemplate:
            "Showing {biomarkers} biomarker(s) · {readings} total readings · {flagged} outside range",
          toggleAll: "Show all",
          toggleFlaggedOnly: "Outside Range Only",
        },
        empty:
          "No results for this filter. Add your first lab result to start tracking your trends.",
        table: {
          biomarker: "Biomarker",
          trend: "Trend",
          latestValue: "Latest value",
          referenceRange: "Reference range",
          date: "Date",
          status: "Status",
        },
        card: {
          readingsCount: "{count} reading(s)",
          trendAria: "Biomarker trend for {biomarker}",
          latestValue: "Latest value",
          referenceRange: "Reference range",
          date: "Date",
          status: "Status",
        },
        status: {
          noRange: "No Range Set",
          noRangeHelper: "Reference range not provided",
          above: "Above range",
          aboveHelper: "Target ≤ {max}",
          below: "Below range",
          belowHelper: "Target ≥ {min}",
          within: "Within range",
          withinHelper: "On target",
        },
        dialog: {
          trigger: "Add reading",
          title: "Add biomarker reading",
          description:
            "Log a new lab result to keep your trends up-to-date and get immediate feedback on how it compares to reference ranges.",
          form: {
            biomarkerLabel: "Biomarker",
            biomarkerPlaceholder: "e.g. CA-125",
            valueLabel: "Value",
            unitLabel: "Unit",
            unitPlaceholder: "mg/dL",
            refMinLabel: "Reference Range (Min)",
            refMaxLabel: "Reference Range (Max)",
            optionalPlaceholder: "Optional",
            observedLabel: "Observed on",
            saveButton: "Save reading",
            saving: "Saving...",
            cancel: "Cancel",
          },
        },
        toasts: {
          saved: "Biomarker reading saved.",
          saveError: "We couldn't save that biomarker reading. Try again.",
          invalid: "Please review the highlighted fields.",
        },
      },

      settings: {
        menu: {
          account: "Account",
          appearance: "Appearance",
          connections: "Connections",
          notifications: "Notifications",
          sessions: "Sessions",
          password: "Password",
        },
        pages: {
          account: {
            title: "Account",
            avatar: "Avatar",
            clickToChange: "Click avatar to change profile picture.",
            nameEmail: "Name & Email address",
            currentSignIn: "Current sign in",
            signedInAs: "You are signed in as {email}",
            deleteAccount: "Delete account",
            deleteDescription: "Permanently delete your account.",
          },
          appearance: {
            title: "Appearance",
            description:
              "Customize the appearance of the app. Automatically switch between day and night themes.",
          },
          connections: {
            title: "Connections",
            description:
              "You can connect your account to third-party services below.",
          },
          notifications: {
            title: "Notifications",
            description:
              "Choose how Polaris should remind you about care updates.",
            form: {
              cardTitle: "Reminder preferences",
              cardDescription:
                "Configure cadence, delivery channels, and reminder times.",
              enableLabel: "Enable reminders",
              enableDescription:
                "Reminders include daily digests of documents, AI summaries, and trial matches.",
              cadenceLabel: "Cadence",
              sendTimeLabel: "Reminder time (UTC)",
              timezoneLabel: "Timezone",
              timezoneFootnote:
                "Timezone selection is stored for future localisation.",
              channelsLabel: "Delivery channels",
              cadenceOptions: {
                daily: "Daily",
                weekly: "Weekly",
                monthly: "Monthly",
              },
              channelNames: { email: "Email", sms: "SMS", push: "Push" },
              save: "Save preferences",
              saving: "Saving...",
            },
            upcoming: {
              title: "Upcoming schedule",
              description: "Track the next planned send and recent deliveries.",
              nextReminder: "Next reminder",
              disabled: "Reminders are currently disabled.",
              recentTitle: "Recent deliveries",
              recentEmpty: "No reminder deliveries recorded yet.",
            },
          },
          email: {
            title: "Email Notifications",
            description:
              "Manage your email notification preferences and subscription.",
            cardTitle: "Email Settings",
            cardDescription:
              "Configure how and when you receive email notifications.",
            save: "Save Preferences",
            saving: "Saving...",
            enableLabel: "Enable Email Notifications",
            enableDescription: "Receive email notifications from Polaris",
            frequencyLabel: "Notification Frequency",
            frequencyHelp: "Choose how often you want to receive notifications",
            digestTimeLabel: "Digest Time",
            digestTimeHelp: "What time would you like to receive your digest?",
            categoriesLabel: "Notification Categories",
            categoriesDescription:
              "Choose which types of notifications you want to receive.",
            frequencyOptions: {
              instant: "Immediate",
              daily: "Daily",
              weekly: "Weekly",
              never: "Never",
            },
            categories: {
              appointments: {
                name: "Appointments",
                description:
                  "Receive notifications about upcoming appointments",
              },
              documents: {
                name: "Documents",
                description: "Get notified when new documents are uploaded",
              },
              messages: {
                name: "Messages",
                description: "Alerts for new messages from your care team",
              },
              biomarkers: {
                name: "Biomarkers",
                description: "Notifications for biomarker results and alerts",
              },
              tasks: {
                name: "Tasks & Reminders",
                description: "Reminders for tasks and due dates",
              },
              system: {
                name: "System Notifications",
                description:
                  "Important system updates and account notifications",
              },
              marketing: {
                name: "Marketing & Updates",
                description: "Product updates, tips, and newsletters",
              },
            },
          },
          password: {
            title: "Password",
            changeTitle: "Change your password",
            changeDescription:
              "If you have already set your password, you can update it here. If you have forgotten your password, please reset it below.",
            resetTitle: "Reset your password",
            resetDescription:
              "If you have forgotten your password, you can reset it here. Alternatively, if have signed up via Github / Google and more, you can set your password here too.",
            resetCta: "Reset password ↗",
          },
          sessions: {
            title: "Sessions",
            description:
              "If necessary, you can sign out of all other browser sessions. Some of your recent sessions are listed below, but this list may not be complete. If you think your account has been compromised, you should also update your password.",
          },
        },
      },
    },
  },
  th: {
    languageName: "ไทย",
    common: {
      home: "หน้าหลัก",
      actions: {
        signIn: "เข้าสู่ระบบ",
        signUp: "สมัครสมาชิก",
        getStarted: "เริ่มใช้ฟรี",
        startFreeToday: "เริ่มใช้ฟรีวันนี้",
        seeHowItWorks: "ดูวิธีการทำงาน",
      },
      languageSwitcher: {
        label: "ภาษา",
        placeholder: "เลือกภาษา",
      },
      passwordField: {
        show: "แสดงรหัสผ่าน",
        hide: "ซ่อนรหัสผ่าน",
      },
    },
    landing: {
      hero: {
        badge: "คำแนะนำผ่านการวิจัยและการทดลองทางคลินิก",
        title: "นำทางเส้นทางสุขภาพของคุณด้วยความมั่นใจ",
        highlight: "การเดินทางของคุณ การตัดสินใจของคุณ การสนับสนุนของเรา",
        description:
          "Polaris อยู่ที่นี่เพื่อสนับสนุนคุณและคนที่คุณรัก AI ที่มีความเห็นอกเห็นใจของเรานำเสนอข้อมูลเชิงลึกที่ชัดเจนและเป็นส่วนตัว trao quyềnให้คุณตัดสินใจอย่างมีข้อมูลและมั่นใจเกี่ยวกับสุขภาพของคุณในทุกขั้นตอน",
        primaryCta: "เริ่มต้นการเดินทางของคุณ",
        secondaryCta: "เรียนรู้วิธีที่เราช่วยเหลือ",
        trustBadges: [
          "เริ่มต้นฟรีเสมอ",
          "ไม่ต้องใช้บัตรเครดิต",
          "ความเป็นส่วนตัวของคุณคือสิ่งที่เราให้ความสำคัญสูงสุด",
        ],
      },
      patients: {
        badge: "สำหรับผู้ป่วยและครอบครัว",
        heading: "ค้นพบทางเลือกการรักษาที่ดีกว่าร่วมกัน",
        description:
          "ด้วยการผสมผสานการวิเคราะห์ AI ขั้นสูงเข้ากับความอบอุ่นของเครือข่ายสนับสนุนของคุณ Polaris คือพันธมิตรของคุณตั้งแต่การทำความเข้าใจการวินิจฉัยไปจนถึงการสำรวจการทดลองทางคลินิกที่นำมาซึ่งความหวังใหม่",
        cta: "เริ่มต้นการเดินทางของผู้ป่วยของคุณ",
        features: {
          aiCompanion: {
            title: "เพื่อนร่วมทางสุขภาพ AI ส่วนตัวของคุณ",
            description:
              "เพื่อนร่วมทาง AI ของคุณพร้อมรับฟังและทำความเข้าใจเรื่องราวสุขภาพทั้งหมดของคุณ ช่วยชี้แจงการวิจัย อธิบายผลการทดสอบ เตรียมความพร้อมสำหรับการนัดหมาย และแนะนำคุณอย่างนุ่มนวลไปสู่ทางเลือกการรักษาและการทดลองทางคลินิกที่เป็นส่วนตัว",
          },
          supportTeam: {
            title: "แวดวงการสนับสนุนของคุณ อยู่ใกล้เสมอ",
            description:
              "คุณไม่เคยอยู่คนเดียวในการเดินทางครั้งนี้ เชิญครอบครัวและเพื่อน ๆ มาช่วยจัดการการนัดหมาย ติดตามความคืบหน้า และตัดสินใจเรื่องสำคัญร่วมกับคุณได้อย่างง่ายดาย",
          },
          documentHub: {
            title: "ศูนย์รวมเอกสารที่ปลอดภัยของคุณ",
            description:
              "สถานที่ที่ปลอดภัยและเรียบง่ายในการอัปโหลด จัดระเบียบ และแบ่งปันเอกสารทางการแพทย์ของคุณ ตั้งแต่ผลตรวจทางห้องปฏิบัติการไปจนถึงรายงานภาพถ่ายทางการแพทย์ ทุกอย่างถูกจัดระเบียบและเข้าถึงได้ทุกเมื่อที่คุณต้องการ",
          },
        },
      },
      caregivers: {
        badge: "สำหรับทีมสนับสนุนของคุณ",
        heading: "สนับสนุนคนที่คุณรักด้วยความชัดเจนและความมั่นใจ",
        description:
          "ไม่ว่าคุณจะเป็นสมาชิกในครอบครัว เพื่อน หรือผู้ดูแลมืออาชีพ Polaris มีเครื่องมือและข้อมูลเชิงลึกที่คุณต้องการเพื่อมอบการสนับสนุนที่ดีที่สุดเท่าที่จะเป็นไปได้",
        cta: "เข้าร่วมทีมสนับสนุน",
        features: {
          monitor: {
            title: "มุมมองที่ชัดเจนเกี่ยวกับการเดินทางของพวกเขา",
            description:
              "แดชบอร์ดที่ใช้ร่วมกันเพียงแห่งเดียวจะแสดงสถานะของผู้ป่วยทุกคนที่เชิญคุณ คุณจึงสามารถรับทราบข้อมูลล่าสุดได้อย่างรวดเร็วโดยไม่จำเป็นต้องโทรหรือส่งข้อความ",
          },
          coordinate: {
            title: "การประสานงานการดูแลที่ราบรื่น",
            description:
              "สื่อสารโดยตรงและปลอดภัยกับผู้ป่วย รับข้อมูลอัปเดตตามเวลาจริงเกี่ยวกับอาการ ยา และการนัดหมาย ทั้งหมดในที่เดียว",
          },
          assistant: {
            title: "ผู้ช่วย AI สำหรับทีมของคุณ",
            description:
              "รับข้อมูลเชิงลึกที่ขับเคลื่อนด้วยข้อมูลและการวิเคราะห์แนวโน้มเพื่อเตรียมพร้อมสำหรับการไปพบแพทย์ รู้สึกมั่นใจเมื่อรู้ว่าควรถามคำถามอะไรและจะสนับสนุนพวกเขาได้ดีที่สุดอย่างไร",
          },
        },
      },
      howItWorks: {
        heading: "การเริ่มต้นนั้นง่ายมาก",
        description:
          "ไม่จำเป็นต้องตั้งค่าหรือฝึกอบรมที่ซับซ้อน เพียงไม่กี่ขั้นตอนง่ายๆ ก็เริ่มประสานงานการดูแลได้แล้ว",
        steps: {
          create: {
            step: "1",
            title: "สร้างบัญชีของคุณ",
            description:
              "การสมัครเป็นผู้ป่วยหรือสมาชิกทีมสนับสนุนนั้นรวดเร็วและง่ายดาย ใช้เวลาน้อยกว่าสองนาที",
          },
          connect: {
            step: "2",
            title: "เชื่อมต่อแวดวงการดูแลของคุณ",
            description:
              "ผู้ป่วยสามารถเชิญครอบครัว เพื่อน หรือผู้ดูแลให้เข้าร่วมแวดวงของตนได้ สมาชิกทีมสนับสนุนเพียงแค่ยอมรับคำเชิญเพื่อเชื่อมต่อ",
          },
          manage: {
            step: "3",
            title: "จัดการเส้นทางสุขภาพของคุณร่วมกัน",
            description:
              "เริ่มอัปโหลดเอกสาร ติดตามอาการ ส่งข้อความอย่างปลอดภัย และรับข้อมูลเชิงลึกที่เป็นประโยชน์ซึ่งขับเคลื่อนโดย AI",
          },
        },
      },
      testimonials: {
        heading: "เรื่องราวที่แท้จริงของความหวังและการเสริมพลัง",
        description: "รับฟังจากผู้ป่วยและครอบครัวที่ได้ค้นพบเส้นทางใหม่ไปข้างหน้ากับ Polaris",
        list: {
          sarah: {
            quote:
              "Polaris พบการทดลองทางคลินิกที่ฉันไม่มีทางค้นพบได้ด้วยตัวเอง AI ช่วยให้ฉันเข้าใจว่ามันจะช่วยสถานการณ์เฉพาะของฉันได้อย่างไร และครอบครัวของฉันก็อยู่ที่นั่นเพื่อสนับสนุนการตัดสินใจของฉัน มันทำให้เรามีความหวังมาก",
            author: "ซาราห์ เอ็ม",
            role: "ผู้ป่วย",
          },
          david: {
            quote:
              "การวิเคราะห์ของ AI ได้เปิดเผยแนวทางการรักษาใหม่ที่แพทย์ของแม่ฉันไม่ได้พิจารณา เรานำข้อมูลไปในการนัดหมายครั้งต่อไปของเธอ และมันนำไปสู่การเปลี่ยนแปลงในเชิงบวกในแผนการรักษาของเธอ",
            author: "เดวิด แอล",
            role: "ลูกชายและผู้สนับสนุน",
          },
          jennifer: {
            quote:
              "ทุกสัปดาห์ Polaris จะให้ข้อมูลการวิจัยล่าสุดที่เกี่ยวข้องกับอาการของพ่อฉัน เรารู้สึกมีพลังมากขึ้นเมื่อรู้ว่าเราไม่ได้พลาดทางเลือกที่อาจเปลี่ยนแปลงชีวิตได้ แดชบอร์ดช่วยให้ทั้งครอบครัวของเราอยู่ในหน้าเดียวกัน",
            author: "เจนนิเฟอร์ เค",
            role: "ลูกสาวและผู้ประสานงานการดูแล",
          },
        },
      },
      cta: {
        heading: "เริ่มต้นการเดินทางของคุณสู่ทางเลือกการรักษาที่ดีกว่าวันนี้",
        description:
          "เข้าร่วมชุมชนของผู้ป่วยที่ค้นพบความหวังใหม่ผ่านการวิจัยที่ขับเคลื่อนด้วย AI และการจับคู่การทดลองทางคลินิก ทั้งหมดนี้ในขณะที่รายล้อมไปด้วยความรักและการสนับสนุนจากครอบครัวและเพื่อน ๆ",
        primaryCta: "เริ่มต้นการเดินทางของคุณฟรี",
        secondaryCta: "ลงชื่อเข้าใช้บัญชีของคุณ",
        footnote: "เริ่มต้นฟรี • ไม่ต้องใช้บัตรเครดิต • คุณเป็นผู้ควบคุม",
      },
      footer: {
        description:
          "ช่วยให้คุณและคนที่คุณรักนำทางไปสู่สุขภาพที่ดีขึ้นด้วย AI ที่มีความเห็นอกเห็นใจและการสนับสนุนจากชุมชน",
        product: {
          title: "ผลิตภัณฑ์",
          links: {
            patients: "สำหรับผู้ป่วยและครอบครัว",
            support: "สำหรับทีมสนับสนุน",
            features: "คุณสมบัติ",
            pricing: "ราคา",
          },
        },
        company: {
          title: "บริษัท",
          links: {
            about: "เกี่ยวกับเรา",
            privacy: "นโยบายความเป็นส่วนตัว",
            terms: "ข้อกำหนดในการให้บริการ",
            security: "ความปลอดภัย",
          },
        },
        support: {
          title: "การสนับสนุน",
          links: {
            docs: "เอกสารประกอบ",
            help: "ศูนย์ช่วยเหลือ",
            contact: "ติดต่อเรา",
          },
        },
        legal:
          "© {year} {app}. สงวนลิขสิทธิ์. บริการนี้มีไว้สำหรับวัตถุประสงค์ในการให้ข้อมูลเท่านั้น และไม่ใช่สิ่งทดแทนคำแนะนำทางการแพทย์ การวินิจฉัย หรือการรักษาจากผู้เชี่ยวชาญ. ขอคำแนะนำจากแพทย์หรือผู้ให้บริการด้านสุขภาพที่มีคุณสมบัติเหมาะสมเสมอหากมีคำถามใดๆ เกี่ยวกับภาวะทางการแพทย์.",
      },
    },
    auth: {
      common: {
        emailLabel: "อีเมล",
        passwordLabel: "รหัสผ่าน",
        nameLabel: "ชื่อเต็ม",
        newPasswordLabel: "รหัสผ่านใหม่",
        confirmPasswordLabel: "ยืนยันรหัสผ่านใหม่",
        emailPlaceholder: "your.email@example.com",
        passwordPlaceholder: "ป้อนรหัสผ่านของคุณ",
        namePlaceholder: "ป้อนชื่อเต็มของคุณ",
        forgotPasswordLink: "ลืมรหัสผ่านของคุณ?",
        backToSignIn: "กลับไปที่หน้าลงชื่อเข้าใช้",
        orContinue: "หรือดำเนินการต่อด้วย",
        socialLoginWith: "ดำเนินการต่อด้วย {provider}",
        sessionExpired:
          "เพื่อความปลอดภัยของคุณ เซสชันของคุณหมดอายุแล้ว โปรดลงชื่อเข้าใช้อีกครั้งเพื่อดำเนินการต่อ",
      },
      signIn: {
        title: "ยินดีต้อนรับกลับ",
        description: "ลงชื่อเข้าใช้บัญชีของคุณเพื่อเดินทางต่อ",
        button: "ลงชื่อเข้าใช้",
        buttonLoading: "กำลังลงชื่อเข้าใช้...",
        noAccount: "ไม่มีบัญชี?",
        noAccountCta: "สร้างบัญชีตอนนี้",
      },
      signUp: {
        title: "สร้างบัญชีของคุณ",
        description:
          "เข้าร่วมชุมชนของเราเพื่อรับข้อมูลเชิงลึกและการสนับสนุนด้านสุขภาพส่วนบุคคล เริ่มต้นได้ฟรี",
        roleLegend: "วันนี้คุณเข้าร่วมกับเราในฐานะอะไร?",
        roleHelper:
          "ข้อมูลนี้ช่วยให้เราปรับเปลี่ยนประสบการณ์ของคุณให้เป็นส่วนตัว 'ทีมสนับสนุน' รวมถึงครอบครัว เพื่อน และทุกคนที่ช่วยดูแล",
        roles: {
          patient: {
            label: "ฉันเป็นผู้ป่วยหรือสมาชิกในครอบครัว",
            description: "ฉันกำลังเดินทางด้านสุขภาพเพื่อตัวเองหรือคนที่คุณรัก",
          },
          caregiver_support: {
            label: "ฉันเป็นสมาชิกของทีมสนับสนุน",
            description: "ฉันกำลังช่วยเหลือใครบางคนโดยการให้การดูแลและการสนับสนุน",
          },
        },
        button: "สร้างบัญชี",
        buttonLoading: "กำลังสร้างบัญชี...",
        terms: {
          template: "การดำเนินการต่อแสดงว่าคุณยอมรับ {terms} และ {privacy} ของเรา",
          agreement:
            "ฉันได้อ่านและยอมรับ {terms} และ {privacy} และรับทราบ {medicalDisclaimer}",
          termsLabel: "ข้อกำหนดในการให้บริการ",
          privacyLabel: "นโยบายความเป็นส่วนตัว",
          medicalDisclaimerLabel: "ข้อจำกัดความรับผิดทางการแพทย์",
        },
        hasAccount: "มีบัญชีอยู่แล้ว?",
        hasAccountCta: "ลงชื่อเข้าใช้ที่นี่",
      },
      forgotPassword: {
        title: "ลืมรหัสผ่านของคุณ?",
        description: "ไม่มีปัญหา ป้อนที่อยู่อีเมลของคุณด้านล่างแล้วเราจะส่งลิงก์เพื่อรีเซ็ตให้คุณ",
        placeholder: "ป้อนที่อยู่อีเมลของคุณ",
        button: "ส่งลิงก์รีเซ็ต",
        buttonLoading: "กำลังส่ง...",
      },
      resetPassword: {
        title: "ตั้งรหัสผ่านใหม่",
        description:
          "สร้างรหัสผ่านใหม่ที่คาดเดายากสำหรับบัญชีของคุณ ต้องมีความยาวอย่างน้อย 8 ตัวอักษร",
        button: "รีเซ็ตรหัสผ่าน",
        buttonLoading: "กำลังรีเซ็ต...",
      },
      completeProfile: {
        titleTemplate: "ยินดีต้อนรับ {name}! มาตั้งค่าโปรไฟล์ของคุณกัน",
        description:
          "รายละเอียดเพิ่มเติมเล็กน้อยจะช่วยให้เราปรับแต่งประสบการณ์ของคุณและเชื่อมต่อคุณกับแหล่งข้อมูลที่เหมาะสม",
        roleLegend: "บทบาทหลักของคุณคืออะไร?",
        roleHelper:
          "ข้อมูลนี้ช่วยให้เราเข้าใจว่าคุณจะใช้ Polaris อย่างไร คุณสามารถเปลี่ยนแปลงได้ตลอดเวลาในภายหลัง",
        button: "กรอกโปรไฟล์ให้สมบูรณ์",
        buttonLoading: "กำลังบันทึก...",
      },
    },
    notFound: {
      message: "อุ๊ย! เราไม่พบหน้านั้น",
      detail:
        "ดูเหมือนว่าหน้าที่คุณกำลังมองหาไม่มีอยู่หรืออาจถูกย้ายไปแล้ว ให้เราช่วยคุณกลับไปที่เส้นทางที่ถูกต้อง",
    },
    todos: {
      title: "งาน",
      addTask: "เพิ่มงาน",
      createTaskTitle: "สร้างงานใหม่",
      createTaskDescription:
        "เพิ่มงานใหม่พร้อมรายละเอียด ลำดับความสำคัญ และวันที่ครบกำหนด",
      noTasksFound: "ไม่พบงาน",
      noTasksFoundDetail: "ลองปรับตัวกรองของคุณหรือสร้างงานใหม่",
      filters: {
        allTasks: "งานทั้งหมด",
        overdue: "เลยกำหนด",
        dueToday: "ครบกำหนดวันนี้",
        thisWeek: "สัปดาห์นี้",
        completed: "เสร็จแล้ว",
        allPriorities: "ทุกระดับความสำคัญ",
        urgent: "เร่งด่วน",
        high: "สูง",
        normal: "ปกติ",
        low: "ต่ำ",
        allCategories: "ทุกหมวดหมู่",
        medication: "ยา",
        appointment: "นัดหมาย",
        exercise: "ออกกำลังกาย",
        diet: "อาหาร",
        labWork: "งานทดลอง",
        other: "อื่นๆ",
      },
      form: {
        taskTitle: "ชื่องาน",
        taskTitlePlaceholder: "ป้อนคำอธิบายงาน",
        priority: "ลำดับความสำคัญ",
        selectPriority: "เลือกลำดับความสำคัญ",
        category: "หมวดหมู่",
        selectCategory: "เลือกหมวดหมู่",
        dueDate: "วันที่ครบกำหนด (ไม่บังคับ)",
        notes: "หมายเหตุ (ไม่บังคับ)",
        notesPlaceholder: "เพิ่มรายละเอียดหรือคำแนะนำเพิ่มเติม",
        addTask: "เพิ่มงาน",
        addingTask: "กำลังเพิ่ม...",
      },
      item: {
        overdueBy: "เลยกำหนดมาแล้ว",
        due: "ครบกำหนด",
      },
    },
    userNav: {
      homePage: "หน้าแรก",
      accountSettings: "การตั้งค่าบัญชี",
      adminPanel: "แผงผู้ดูแลระบบ",
      logout: "ออกจากระบบ",
    },
    dashboard: {
      title: "แดชบอร์ด",
      uploadDocument: "อัปโหลดเอกสาร",
      reviewTimeline: "ตรวจสอบไทม์ไลน์",
      inviteSupportTeam: "เชิญสมาชิกทีมสนับสนุน",
      getSecondOpinion: "รับความเห็นที่สอง",
      greeting: "สวัสดี {preferredName}!",
      overview: {
        title: "แดชบอร์ดของคุณ",
        breadcrumb: "ภาพรวม",
        welcomeBack: "ยินดีต้อนรับกลับ",
        healthSummary: "นี่คือสรุปสุขภาพปัจจุบันของคุณ",
        pendingReviews: "รอการตรวจสอบ",
        document: "เอกสาร",
        documents: "เอกสาร",
        upcomingEvents: "กิจกรรมที่จะเกิดขึ้น",
        none: "ไม่มี",
        assistantStatus: "สถานะผู้ช่วย",
        ready: "พร้อม",
        wakingUp: "กำลังปลุก",
        totalDocuments: "เอกสารทั้งหมด",
        timelineEventsTracked: "เหตุการณ์ในไทม์ไลน์ที่ติดตาม",
        biomarkersTracked: "ไบโอมาร์คเกอร์ที่ติดตาม",
        selfReportsThisWeek: "รายงานตนเองในสัปดาห์นี้",
        latestDocuments: "เอกสารล่าสุด",
        latestDocumentsDescription: "เอกสารที่คุณเพิ่มล่าสุดและสถานะของเอกสาร",
        buildYourHealthRecord: "สร้างบันทึกสุขภาพของคุณ",
        buildYourHealthRecordDescription:
          "เริ่มต้นด้วยการอัปโหลดบันทึกทางการแพทย์ฉบับแรกของคุณ Polaris จะจัดระเบียบและสร้างสรุปและรายการไทม์ไลน์ให้คุณโดยอัตโนมัติ",
        uploadDocumentAction: "อัปโหลดเอกสาร",
        autoExtractTip:
          "Polaris จะดึงข้อมูลการวินิจฉัย ยา และไบโอมาร์คเกอร์โดยอัตโนมัติเพื่อให้ปรากฏทั่วทั้งฮับภายในไม่กี่วินาที",
        untitledDocument: "เอกสารไม่มีชื่อ",
        uploaded: "อัปโหลดแล้ว",
        recentTimelineEvents: "เหตุการณ์ล่าสุดในไทม์ไลน์",
        recentTimelineEventsDescription:
          "เหตุการณ์สำคัญและกิจกรรมจากเส้นทางสุขภาพของคุณ",
        timelineStartsHere: "ไทม์ไลน์สุขภาพของคุณเริ่มต้นที่นี่",
        timelineStartsHereDescription:
          "เมื่อคุณเพิ่มเอกสาร เหตุการณ์สำคัญจะปรากฏขึ้นโดยอัตโนมัติ คุณยังสามารถเพิ่มกิจกรรมของคุณเองได้ เช่น การนัดหมายหรือการรักษา",
        openTimeline: "เปิดไทม์ไลน์",
        visitBrief: "ต้องการสรุปการเยี่ยมชมหรือไม่?",
        visitBriefDescription:
          "เริ่มรายการไทม์ไลน์เพื่อสร้างสรุปที่พิมพ์ได้สำหรับการนัดหมายครั้งต่อไปของคุณ",
        createTimelineEntry: "สร้างรายการไทม์ไลน์",
        biomarkerHighlights: "ไฮไลท์ไบโอมาร์คเกอร์",
        biomarkerHighlightsDescription:
          "ผลการตรวจทางห้องปฏิบัติการล่าสุดและข้อมูลเชิงลึกที่ขับเคลื่อนด้วย AI",
        trackedBiomarker: "ไบโอมาร์คเกอร์ที่ติดตาม",
        trackedBiomarkers: "ไบโอมาร์คเกอร์ที่ติดตาม",
        flaggedValue: "ค่าที่ถูกตั้งค่าสถานะ",
        flaggedValues: "ค่าที่ถูกตั้งค่าสถานะ",
        trackFirstBiomarker: "ติดตามไบโอมาร์คเกอร์แรกของคุณ",
        trackFirstBiomarkerDescription:
          "บันทึกผลการตรวจทางห้องปฏิบัติการล่าสุดเพื่อติดตามแนวโน้มและรับการแจ้งเตือนที่ขับเคลื่อนด้วย AI เกี่ยวกับการเปลี่ยนแปลงที่สำคัญ",
        logBiomarker: "บันทึกไบโอมาร์คเกอร์",
        baselineLabsTip:
          "นำผลการตรวจทางห้องปฏิบัติการพื้นฐานจาก 90 วันที่ผ่านมา—Polaris จะเน้นค่าที่อยู่นอกช่วงทันที",
        observed: "สังเกต",
        range: "ช่วง",
        selfReportedNotes: "บันทึกที่รายงานด้วยตนเอง",
        selfReportedNotesDescription: "รายการอาการและบันทึกล่าสุดของคุณ",
        entryLogged: "รายการที่บันทึก",
        entriesLogged: "รายการที่บันทึก",
        categoryTracked: "หมวดหมู่ที่ติดตาม",
        categoriesTracked: "หมวดหมู่ที่ติดตาม",
        highSeverityNote: "บันทึกความรุนแรงสูง",
        highSeverityNotes: "บันทึกความรุนแรงสูง",
        captureHowYouFeel: "บันทึกความรู้สึกของคุณ",
        captureHowYouFeelDescription:
          "บันทึกสั้นๆ ประจำวันช่วยให้ทีมดูแลของคุณเห็นว่าอะไรได้ผล เริ่มจากอาการ อารมณ์ หรือผลของยา",
        addSelfReport: "เพิ่มรายงานตนเอง",
        sharingPatternTip:
          "กำลังแบ่งปันรูปแบบกับทีมสนับสนุนของคุณหรือไม่? แท็กบันทึกของคุณเพื่อให้พวกเขาได้รับการอัปเดตในบทสรุปของพวกเขา",
        symptom: "อาการ:",
        unableToLoadDashboard: "ไม่สามารถโหลดแดชบอร์ดได้",
        unableToLoadDashboardDescription: "โปรดรีเฟรชหน้าหรือลองอีกครั้งในอีกสักครู่",
      },
      caregiver: {
        title: "แดชบอร์ดทีมสนับสนุน",
        breadcrumb: "ภาพรวม",
        welcomeBack: "ยินดีต้อนรับกลับ, {name}!",
        supportingPatient: "คุณกำลังสนับสนุนผู้ป่วย {count} คน",
        supportingPatients: "คุณกำลังสนับสนุนผู้ป่วย {count} คน",
        description:
          "นี่คือพื้นที่ของคุณในการจัดการคำเชิญ ตรวจสอบการอัปเดต และสื่อสารอย่างปลอดภัย",
        activePatients: "ผู้ป่วยที่ใช้งานอยู่",
        secureAccess: "คุณมีการเข้าถึงที่ปลอดภัย",
        pendingInvitations: "คำเชิญที่รอดำเนินการ",
        waitingResponse: "กำลังรอการตอบกลับของคุณ",
        unreadThreads: "เธรดที่ยังไม่ได้อ่าน",
        newMessages: "ข้อความใหม่ที่ต้องตรวจสอบ",
        activePatientsCount: "ผู้ป่วยที่ใช้งานอยู่ ({count})",
        secureAccessDescription: "คุณมีการเข้าถึงที่ปลอดภัยสำหรับผู้ป่วยต่อไปนี้",
        readyToSupport: "พร้อมที่จะสนับสนุน",
        readyToSupportDescription:
          "เมื่อผู้ป่วยยอมรับคำเชิญของคุณให้เข้าร่วมทีมดูแลของพวกเขา พวกเขาจะปรากฏที่นี่",
        pendingInvitationsCount: "คำเชิญที่รอดำเนินการ ({count})",
        acceptInvitations:
          "ยอมรับคำเชิญเหล่านี้เพื่อเริ่มทำงานร่วมกันในการเดินทางด้านสุขภาพของพวกเขา",
        allCaughtUp: "ทันทั้งหมดแล้ว",
        noPendingInvitations: "คุณไม่มีคำเชิญที่รอดำเนินการในขณะนี้",
        relationship: "ความสัมพันธ์:",
        unreadMessages: "ข้อความที่ยังไม่ได้อ่าน",
        upToDate: "เป็นปัจจุบัน",
        joined: "เข้าร่วมแล้ว",
        invited: "ได้รับเชิญ",
        viewMessages: "ดูข้อความ",
        manageAccess: "จัดการการเข้าถึง",
        invitationPending: "คำเชิญรอดำเนินการ",
        reviewInvitation: "ตรวจสอบคำเชิญ",
        justNow: "เมื่อสักครู่",
      },
      documents: {
        title: "ศูนย์เอกสาร",
        breadcrumb: "เอกสาร",
        pageTitle: "ศูนย์เอกสารของคุณ",
        pageDescription:
          "นี่คือพื้นที่ส่วนกลางสำหรับบันทึกสุขภาพทั้งหมดของคุณ ติดตามสถานะและดูข้อมูลเชิงลึกที่ขับเคลื่อนด้วย AI เมื่อมีการสร้างขึ้น",
        detail: {
          metaTitle: "เอกสาร",
          metaTitleDocument: "เอกสาร",
          breadcrumb: "เอกสาร",
          breadcrumbDocument: "รายละเอียดเอกสาร",
          backToDocuments: "กลับไปที่เอกสาร",
          document: "เอกสาร",
          documentDetail: "รายละเอียดเอกสาร",
          uploaded: "อัปโหลดแล้ว",
          source: "แหล่งที่มา",
          assistantQuickTake: "สรุปโดยผู้ช่วย",
          notSummarized: "เอกสารนี้ยังไม่ได้สรุป ลองนำเข้าอีกครั้งเพื่อสร้างมุมมองแบบเล่าเรื่อง",
          tokensProcessed: "ประมวลผลแล้ว {count} โทเค็น",
          highlightedFindings: "ผลการค้นพบที่ไฮไลต์",
          fullText: "ข้อความเต็ม",
          clinicalNotes: "บันทึกทางคลินิก",
          original: "ต้นฉบับ",
          inlineViewer: "โปรแกรมดูในหน้า",
          structuredTextNotAvailable:
            "ยังไม่มีข้อความที่มีโครงสร้างสำหรับเอกสารนี้ ลองนำเข้าอีกครั้งหลังจาก OCR เสร็จสิ้น",
          reviewTab: "ตรวจทาน",
          reviewInstructions:
            "แก้ไขสรุป Markdown ด้านล่าง การเปลี่ยนแปลงจะเข้ามาแทนที่ผลลัพธ์ของ Gemini ที่แสดงในแท็บข้อความเต็ม",
          reviewPlaceholder: "เพิ่ม Markdown ที่จัดรูปแบบเรียบร้อยเพื่อให้ผู้ป่วยและผู้ช่วยอ่าน",
          markAsReviewed: "ทำเครื่องหมายว่ารีวิวแล้ว",
          reviewOptionalLabel: "ขั้นตอนทางเลือก",
          notReviewedYet: "ยังไม่ได้รีวิว",
          reviewStatusNotReviewed: "ยังไม่รีวิว",
          reviewedByCareTeam: "ทีมดูแลได้รีวิวแล้ว",
          reprocessWithGemini: "ประมวลผลใหม่ด้วย Gemini",
          reprocessing: "กำลังประมวลผลใหม่…",
          extractionDetails: "รายละเอียดการดึงข้อมูล",
          extractionModelLabel: "โมเดล",
          extractionLatencyLabel: "เวลาแฝง",
          extractionFileSizeLabel: "ขนาดไฟล์",
          extractionStrategyLabel: "กลยุทธ์",
          extractionReviewedLabel: "สถานะการรีวิว",
          manualReviewLabel: "รีวิวด้วยตนเอง",
          geminiPdfLabel: "Gemini PDF",
          geminiImageLabel: "ภาพ Gemini",
          downloadOriginal: "ดาวน์โหลดต้นฉบับ",
          addNotePlaceholder: "เพิ่มบันทึกหรือข้อสังเกต...",
          contextOptional: "บริบท (ไม่บังคับ)",
          useSelectedText: "ใช้ข้อความที่เลือก",
          pasteExcerptPlaceholder:
            "วางข้อความที่ตัดตอนมาที่เกี่ยวข้องหรือให้ Polaris จับภาพไฮไลต์",
          maxCharacters: "สูงสุด 500 ตัวอักษร การเลือกจะถูกบันทึกพร้อมกับบันทึกของคุณ",
          saving: "กำลังบันทึก...",
          saveNote: "บันทึกโน้ต",
          notesAndHighlights: "บันทึกและไฮไลต์",
          noAnnotations:
            "ยังไม่มีคำอธิบายประกอบ บันทึกประเด็นสำคัญหรือคำถามเพื่อหารือกับทีมดูแลของคุณ",
          added: "เพิ่มแล้ว",
          documentMetadata: "ข้อมูลเมตาของเอกสาร",
          operationalDetails: "รายละเอียดการดำเนินงานและการติดตาม",
          priority: "ลำดับความสำคัญ",
          version: "v{version}",
          uploadedLabel: "อัปโหลดแล้ว",
          checksum: "Checksum",
          lastUpdate: "อัปเดตล่าสุด",
          archived: "เก็บถาวรแล้ว",
          downloadOriginalButton: "ดาวน์โหลดต้นฉบับ",
          openInNewTab: "เปิดในแท็บใหม่",
          documentDetails: "รายละเอียดเอกสาร",
          titleLabel: "หัวข้อ",
          titlePlaceholder: "เช่น รายงาน MRI",
          documentTypeLabel: "ประเภทเอกสาร",
          documentTypePlaceholder: "ผลตรวจทางห้องปฏิบัติการ, การถ่ายภาพ, การส่งต่อ...",
          saveChanges: "บันทึกการเปลี่ยนแปลง",
          retryIngestion: "ลองนำเข้าอีกครั้ง",
          jobStatus: {
            completed: "เสร็จสมบูรณ์",
            failed: "ล้มเหลว",
            canceled: "ยกเลิกแล้ว",
            needsManualReview: "ต้องการการตรวจสอบด้วยตนเอง",
            queued: "อยู่ในคิว",
            processing: "กำลังประมวลผล...",
            contentIngestion: "กำลังนำเข้าเนื้อหา...",
            geminiExtraction: "กำลังสกัด Gemini...",
            structuredExtraction: "กำลังสกัดแบบมีโครงสร้าง...",
            entityPersistence: "กำลังจัดเก็บเอนทิตี...",
          },
          requeuing: "กำลังจัดคิวใหม่...",
          retryIngestionDescription:
            "ส่งเอกสารนี้อีกครั้งไปยังคิวการนำเข้า ใช้ในกรณีที่ติดขัดในการประมวลผลหรือล้มเหลวเมื่อเร็วๆ นี้",
          returnToStandardPriority: "กลับสู่ลำดับความสำคัญมาตรฐาน",
          escalateToHighPriority: "ยกระดับเป็นลำดับความสำคัญสูง",
          standardPriorityDescription:
            "ลำดับความสำคัญมาตรฐานจะส่งเอกสารผ่านคิวแบตช์ปกติ",
          highPriorityDescription: "ลำดับความสำคัญสูงจะย้ายเอกสารไปยังคิวเร่งด่วน",
          updating: "กำลังอัปเดต...",
          dangerZone: "โซนอันตราย",
          dangerZoneDescription: "การลบจะลบเอกสารนี้และข้อมูลเชิงลึกที่เกี่ยวข้อง",
          deleteDocument: "ลบเอกสาร",
          deleteDocumentTitle: "ลบเอกสารนี้หรือไม่",
          deleteDocumentDescription:
            "การกระทำนี้ไม่สามารถยกเลิกได้ ไฟล์ต้นฉบับ คำอธิบายประกอบ และข้อมูลเชิงลึกของ AI จะถูกลบออก",
          cancel: "ยกเลิก",
          delete: "ลบ",
          deleting: "กำลังลบ...",
          aiInsight: "ข้อมูลเชิงลึกของ AI",
          summariesGenerated: "สรุปที่สร้างจากเนื้อหาเอกสารที่สมบูรณ์",
          notProcessed: "เอกสารนี้ยังไม่ได้รับการประมวลผลโดยผู้ช่วย",
          tokensProcessedLabel: "โทเค็นที่ประมวลผล: {count}",
          processingHistory: "ประวัติการประมวลผล",
          queueAttempts: "ความพยายามในคิว การลองใหม่ และข้อมูลข้อผิดพลาด",
          noJobs: "ยังไม่มีการบันทึกงานสำหรับเอกสารนี้",
          queued: "อยู่ในคิว",
          status: "สถานะ",
          attempts: "ความพยายาม",
          completed: "เสร็จสมบูรณ์",
          error: "ข้อผิดพลาด",
          extractedEntities: "เอนทิตีที่แยกออกมา",
          structuredValues: "ค่าที่มีโครงสร้างที่บันทึกระหว่างการวิเคราะห์",
          noEntities: "ไม่มีการแยกเอนทิตีที่มีโครงสร้าง",
          type: "ประเภท",
          value: "ค่า",
          confidence: "ความเชื่อมั่น",
          revisionHistory: "ประวัติการแก้ไข",
          loggedActions: "การดำเนินการที่บันทึกและเหตุการณ์เวอร์ชันสำหรับเอกสารนี้",
          exportAudit: "ส่งออกการตรวจสอบ (CSV)",
          noRevisions: "ยังไม่มีการบันทึกเหตุการณ์การแก้ไข",
        },
      },
      assistant: {
        breadcrumb: "Assistant",
        heroTitle: "AI Assistant Workspace",
        heroDescription:
          "Continue conversations, tap quick prompts, and stream real-time AI responses with intelligent context awareness.",
        sidebar: {
          title: "Conversations",
          description: "Jump back into a previous thread or start fresh.",
          newChatAria: "Start a new chat",
          empty:
            "No conversations yet. Start a new chat to begin your AI-powered journey.",
        },
        header: {
          newConversation: "New Conversation",
          updatedAgo: "Updated {distance}",
          readyFirstMessage: "Ready for your first message",
          messagesCount: "{count} messages",
        },
        input: {
          placeholder:
            "Ask the assistant for summaries, next steps, or follow-ups…",
        },
        toasts: {
          sendFailed: "Failed to send message. Please try again.",
          selectConversation: "Select a conversation before sending a message.",
          waitStreaming: "Please wait for the current response to finish.",
        },
        stats: {
          online: "Online & Ready",
          idle: "Idle",
          prompts: "Prompts",
          responses: "Responses",
          thisWeek: "this week",
          flagged: "Flagged",
          biomarkers: "biomarkers",
          latestDoc: "Latest doc:",
          untitled: "Untitled",
          nextEvent: "Next event:",
          onDate: "on",
        },
        empty: {
          title: "Start Your Conversation",
          description:
            "Ask about your documents, prepare for upcoming visits, or request support team-ready summaries. Your AI assistant is here to help you every step of the way.",
          features: {
            documentAnalysis: "Document Analysis",
            visitPreparation: "Visit Preparation",
            healthSummaries: "Health Summaries",
            biomarkerInsights: "Biomarker Insights",
          },
        },
      },
      messages: {
        breadcrumb: "Messages",
        pageTitle: "Secure Messaging",
        pageDescriptionPatient: "Communicate securely with your support team.",
        pageDescriptionCaregiver: "Communicate securely with your patients.",
        threadsTitle: "Conversations",
        emptyThreads: {
          title: "No conversations yet",
          descriptionPatient:
            "Start by inviting a support team member to your care circle.",
          descriptionCaregiver:
            "Wait for a patient to invite you to their support team.",
        },
        selectThread: {
          title: "Select a conversation",
          description: "Choose a conversation from the list to view messages.",
        },
        threadItem: {
          noMessages: "No messages yet",
        },
        input: {
          label: "Type your message",
          placeholder: "Type your message... (Cmd/Ctrl + Enter to send)",
          shortcutHint: "Press Cmd/Ctrl + Enter to send",
          sendAria: "Send message",
        },
        toasts: {
          sent: "Message sent",
          sentLive: "Message sent successfully",
          sendFailed: "Failed to send message",
        },
      },
      caregivers: {
        breadcrumb: "Support Team",
        pageTitle: "My Support Team",
        pageDescriptionTemplate:
          "{name}, invite family members or friends to access your health data securely. You control who sees what and can revoke access anytime.",
        invite: {
          title: "Invite a Support Team Member",
          description:
            "Send an invitation email. They'll need to create an account or sign in to accept.",
          form: {
            emailLabel: "Email",
            emailPlaceholder: "support@example.com",
            relationshipLabel: "Relationship (optional)",
            relationshipPlaceholder: "Mom, spouse, friend…",
            sendButton: "Send Invitation",
          },
        },
        empty: {
          title: "No support team members yet",
          description:
            "Invite someone to support you by sharing your health data securely.",
        },
        active: {
          title: "Active Support Team ({count})",
          description:
            "These support team members have accepted and can access your data.",
        },
        pending: {
          title: "Pending Invitations ({count})",
          description:
            "Waiting for support team members to accept their invitations.",
        },
        revoked: {
          title: "Revoked Access ({count})",
        },
        card: {
          access: {
            canEditTitle: "Can edit data",
            canEditDescription: "This member can add or modify your data.",
            viewOnlyTitle: "View-only access",
            viewOnlyDescription:
              "This member can view updates but can’t edit them.",
            editToggleLabel: "Edit rights",
            editToggleAriaEnable: "Enable edit rights for {name}",
            editToggleAriaDisable: "Disable edit rights for {name}",
          },
          meta: {
            invited: "Invited {time}",
            accepted: "Accepted {time}",
            revoked: "Revoked {time}",
          },
          revokeButton: "Revoke Access",
          sendingInvitation: "Sending invitation...",
          pending: "pending",
          status: {
            pending: "Pending",
            accepted: "Accepted",
            revoked: "Revoked",
          },
        },
        toasts: {
          inviteSent: "Invitation sent",
          accessRevoked: "Access revoked",
          permissionsUpdated: "Support team permissions updated",
        },
      },
      patients: {
        breadcrumb: "My Patients",
        pageTitle: "My Patients",
        pageDescriptionTemplate:
          "{name}, you have secure access to the health data of patients who have invited you. You can view their health records and communicate via secure messaging.",
        empty: {
          title: "No patients yet",
          description:
            "Wait for a patient to invite you to their support team. Once they accept, you'll see them here.",
        },
        active: {
          title: "Active Patients ({count})",
          description:
            "You have access to these patients' health data and messaging.",
        },
        pending: {
          title: "Pending Invitations ({count})",
          description:
            "These patients have invited you but you haven't accepted yet.",
        },
        card: {
          relationshipPrefix: "Relationship: {relationship}",
          status: {
            pending: "Pending",
            accepted: "Accepted",
            revoked: "Revoked",
          },
          meta: { invited: "Invited {time}", accepted: "Accepted {time}" },
          actions: {
            message: "Message",
            acceptInvitation: "Accept Invitation",
          },
          pending: "pending",
        },
      },
      timeline: {
        breadcrumb: "Timeline",
        pageTitle: "Your Health Timeline",
        pageDescription:
          "A chronological view of your health journey, including key events, documents, and milestones.",
        filters: {
          label: "Filter timeline events",
          placeholder: "Filter by event type",
          allEvents: "All events",
        },
        views: { enhanced: "Enhanced View", classic: "Classic View" },
        showingCount: "Showing {filtered} of {total} events.",
        actions: { print: "Print Timeline", exportCsv: "Export CSV" },
        empty:
          "No events match this filter. Your timeline will build automatically as you add documents and other health information.",
        group: { unscheduled: "Unscheduled" },
        event: { sourceLinked: "Source: Linked Document" },
        csv: {
          headers: {
            date: "Date",
            type: "Type",
            title: "Title",
            description: "Description",
            documentId: "Document ID",
          },
        },
      },
      selfReports: {
        breadcrumb: "Self reports",
        pageTitle: "Self-reported notes",
        pageDescription:
          "Daily symptoms, wellbeing updates, and patient-entered notes.",
        filter: {
          label: "Filter self reports",
          placeholder: "Filter by category",
          all: "All categories",
        },
        empty:
          "No self reports available for this filter. Add a new note to keep the assistant in the loop.",
        list: { symptom: "Symptom: {value}", severity: "Severity: {value}" },
        dialog: {
          trigger: "Add note",
          title: "Add self report",
          description:
            "Log a quick update so the assistant and your care team can monitor trends between visits.",
          form: {
            categoryLabel: "Category",
            categoryPlaceholder: "e.g. symptom, mood",
            categorySuggestionsLabel: "Suggested categories",
            categorySuggestions: {
              symptom: "Symptom",
              mood: "Mood",
              medication: "Medication",
              treatment: "Treatment",
              sleep: "Sleep",
              energy: "Energy",
            },
            recordedLabel: "Recorded on",
            symptomLabel: "Symptom (optional)",
            symptomPlaceholder: "What changed?",
            severityLabel: "Severity",
            severityPlaceholder: "Select severity",
            notesLabel: "Notes",
            notesPlaceholder:
              "Share what you noticed, how you feel, or anything worth flagging.",
            saveButton: "Save note",
            saving: "Saving...",
            cancel: "Cancel",
          },
        },
        toasts: {
          saved: "Self report captured.",
          saveError: "We couldn't save that note. Please try again.",
          invalid: "Check the highlighted fields and try again.",
        },
      },
      trials: {
        breadcrumb: "Trials",
        pageTitle: "Clinical Trial Discovery",
        pageDescriptionTemplate:
          "{name}, these matches blend Polaris recommendations with deep research. Walk through eligibility, apply filters, and create a summary you can share confidently.",
        empty: {
          title: "Finding Your Trial Matches",
          description:
            "As Polaris analyzes your health records, potential clinical trials that match your unique profile will appear here.",
          ctaLabel: "Return to documents",
        },
        wizard: {
          eligibility: {
            title: "Assess Eligibility",
            description:
              "Review your top matches and see how your profile aligns.",
          },
          filters: {
            title: "Filter & Shortlist",
            description:
              "Use filters like location and trial phase to narrow your list.",
          },
          share: {
            title: "Share Summary",
            description:
              "Generate a shareable summary for your doctor or support team.",
          },
        },
        hero: {
          title: "Clinical Trial Discovery Wizard",
          descriptionTemplate:
            "{name}, these matches blend Polaris recommendations with deep research. Walk through eligibility, apply filters, and create a summary you can share confidently.",
        },
        eligibility: {
          headerTitle: "Your Top Matches",
          headerDescriptionTemplate:
            "Polaris analyzed {total} trials and highlighted these strong matches based on your unique health profile.",
          continueToFilters: "Continue to filters",
          labels: {
            location: "Location",
            score: "Score",
            matchedCriteria: "Matched criteria",
            noCriteria: "No criteria listed",
            nextSteps: "Next Steps / Missing Info",
            nothingOutstanding: "Nothing outstanding",
            matchedOn: "Matched {time}",
          },
          infoTitle: "How Polaris Scores Your Matches",
          infoDescription:
            "Our scoring considers your biomarkers, condition stage, prior therapies, and location. Trials with a high score are often a strong fit and may require only a few more details to confirm eligibility.",
          badge: {
            recommendation: "Polaris recommendation",
            research: "Deep research",
          },
          statusUnknown: "Status unknown",
        },
        filters: {
          headerTitle: "Filter & Shortlist",
          subtextTemplate:
            "Showing {shown} of {total} matches. Select trials you want to include in your shareable summary.",
          actions: {
            selectAllFiltered: "Select All Filtered",
            clearSelection: "Clear selection",
            continueToShare: "Continue to share",
          },
          groups: {
            location: "Location",
            decision: "Decision",
            status: "Status",
            all: "All",
          },
          card: {
            sourceRecommendation: "Recommendation",
            sourceResearch: "Deep research",
            statusUnknown: "Status unknown",
            phasePrefix: "Phase {phase}",
            remote: "Remote",
            scoreLabel: "Score {score}",
            includeInSummary: "Include in summary",
            selected: "Selected",
            addToSummary: "Add to summary",
          },
          empty:
            "No trials match the current filters. Try broadening the criteria.",
        },
        share: {
          headerTitle: "Shareable Summary",
          headerDescription:
            "Select which trials to highlight and generate a clipboard-ready briefing for support team members or clinicians.",
          actions: {
            back: "Back",
            preparing: "Preparing…",
            copySummary: "Copy summary ({count})",
          },
          info: {
            title: "Why Share This Summary?",
            description:
              "This summary bundles trial highlights, eligibility scores, and key details so your care team can act quickly. You can also give this summary to the Polaris Assistant to get help with next steps.",
            openAssistant: "Open assistant workspace",
          },
          selectedTrials: "Selected trials",
          adjustFilters:
            "Adjust filters to see trials you can include in the summary.",
          summaryPreview: "Summary preview",
          readyBadge: "Ready to share",
          placeholder:
            "Select trials and choose “Copy summary” to generate a shareable briefing.",
          toasts: {
            copied: "Summary copied to clipboard.",
            readyTitle: "Summary ready",
            readyDescription: "Copy manually from the preview below.",
            selectAtLeastOne: "Select at least one trial to include.",
          },
        },
        detailModal: {
          title: "Trial Details",
          viewOnCtGov: "View on ClinicalTrials.gov",
          close: "Close",
          sections: {
            overview: "Overview",
            eligibility: "Eligibility Assessment",
            criteria: "Matched Criteria",
            missingInfo: "Missing Information",
          },
          labels: {
            nctId: "NCT ID",
            title: "Title",
            status: "Status",
            phase: "Phase",
            location: "Location",
            sponsor: "Sponsor",
            decision: "Decision",
            rationale: "Rationale",
            matchLevel: "Match Level",
            score: "Score",
            matchedOn: "Matched on",
            source: "Source",
            none: "None",
            notSpecified: "Not specified",
          },
        },
      },
      guidelines: {
        breadcrumb: "Guidelines",
        pageTitle: "Guideline Analysis",
        pageDescription:
          "Polaris translates established clinical guidelines (from sources like NCCN) into actionable scorecards. This helps you see how your care plan aligns and where you might need to follow up with your doctor.",
        empty: {
          title: "Ready for Your Guideline Analysis",
          description:
            "As you add more health records, Polaris will compare your care plan against established clinical guidelines and show you how it aligns.",
          cta: "Upload documents",
        },
        secondOpinion: {
          title: "رأي ثانٍ بالذكاء الاصطناعي",
          form: {
            placeholder: "اختياري: اكتب أسئلة أو مخاوف محددة",
            generate: "إنشاء رأي ثانٍ",
            generating: "جارٍ إنشاء الرأي الثاني…",
          },
          toasts: {
            draftedTitle: "تم إعداد الرأي الثاني",
            draftedDescription:
              "أضفنا ملخصًا موجّهًا للأطباء لهذا الدليل الإرشادي.",
            errorTitle: "تعذّر إنشاء الرأي الثاني",
            errorDescription: "يرجى المحاولة لاحقًا.",
          },
          display: {
            draftedAtTemplate: "تمت صياغته {time}",
            recently: "مؤخرًا",
            clinicianOverview: "ملخص سريري",
            keyFindings: "النتائج الرئيسية",
            concerns: "المخاوف",
            recommendedActions: "الإجراءات الموصى بها",
            questionsForOncologist: "أسئلة للطبيب المختص بالأورام",
            promptedWithPrefix: "تم التحفيز بـ:",
          },
        },
        header: {
          badgePending: "insight pending",
          updated: "Updated {time}",
          ringAverageLabel: "Average Alignment",
          ringAverageCaption: "Average score for all: {avg}/100",
          aligned: "aligned",
          partial: "partial progress",
          needsAttention: "need attention",
        },
        howItWorks: {
          title: "How This Analysis Works",
          description:
            "We compare your documented therapies, biomarkers, and follow-up plans against the established clinical pathway for your condition. The scorecards highlight what’s on track, what’s partially complete, and which parts of the guideline may require a discussion with your doctor.",
          badges: {
            nccn: "NCCN-referenced",
            sourced: "Document sourced",
            readyToShare: "Ready to Share",
          },
          actions: {
            askAssistant: "Ask the assistant",
            askAssistantToastTitle: "Assistant ready",
            askAssistantToastDesc:
              "Tell the assistant which guideline to deep dive and it will draft talking points.",
            reviewDocuments: "Review source documents",
            restart: "Restart guideline analysis",
            restartPending: "Restarting...",
            restartToastTitle: "Restart requested",
            restartToastDescription:
              "We're rebuilding the NCCN scorecards. Refresh this page in a bit to see updated results.",
            restartToastErrorTitle: "Restart failed",
            restartToastErrorDescription:
              "We couldn't restart the guideline analysis. Try again in a minute or contact support.",
            analyzeToastTitle: "تم بدء تحليل الإرشادات",
            analyzeToastDescription:
              "نعيد بناء مواءمة NCCN الآن. حدّث الصفحة بعد قليل.",
            analyzeToastErrorTitle: "تعذّر بدء التحليل",
            analyzeToastErrorDescription:
              "يرجى المحاولة مرة أخرى أو التواصل مع الدعم.",
          },
        },
        card: {
          alignmentLabel: "Guideline Alignment",
          updated: "Updated {time}",
          sections: {
            summary: "Summary",
            recommendations: "Recommendations",
            gaps: "Gaps to address",
            education: "Education",
          },
          statusPending: "status pending",
          status: {
            analysisFailed: "การวิเคราะห์ล้มเหลว",
            initializing: "กำลังเริ่มต้น...",
            loadingContext: "กำลังโหลดข้อมูลผู้ป่วย...",
            analyzingCompliance: "กำลังวิเคราะห์การปฏิบัติตาม...",
            pending: "รอดำเนินการ...",
          },
          alignmentScore: "Alignment Score: {score} / 100",
        },
      },
      deepSearch: {
        breadcrumb: "البحث العميق",
        pageTitle: "بحث عميق",
        pageDescription:
          "تشغيل سير عمل متكرر لـ Gemini + Google Search لاستخراج خيارات علاج حديثة وأدلة سريرية ومراجع ملائمة لملفك.",
        newSearch: {
          label: "عمّ نبحث؟",
          title: "ابدأ بحثًا جديدًا",
          description: "اشرح السؤال السريري أو القرار الذي تريد استكشافه.",
          placeholder:
            "مثال: دراسة العلاجات الموجّهة واستراتيجيات الدمج لسرطان الثدي ER+/HER2- النقيلي بعد تقدّم CDK4/6.",
          button: "ابدأ البحث العميق",
          buttonLoading: "جارٍ بدء البحث العميق…",
          helper:
            "سنُجري بحثًا عميقًا من ثلاث جولات باستخدام Google Search Grounding: نبدأ واسعًا، ثم نتعمق في المسارات الواعدة، ثم نتحقق بالدراسات الحالة والتجارب السريرية.",
          badges: {
            geminiWithSearch: "Gemini 3.0 + بحث Google",
            rounds: "الجولات: 3",
            references: "المراجع: اقتباسات مضمّنة + مصادر منسّقة",
          },
          toastSuccess:
            "تمت إضافة البحث العميق إلى قائمة الانتظار. سنبلغك عند الاكتمال.",
          toastError: "تعذّر بدء البحث العميق. حاول مجددًا.",
        },
        previousSearches: {
          title: "عمليات البحث السابقة",
          description:
            "حدّد تقريرًا للاطّلاع على النتائج الكاملة وتفصيل الجولات والمراجع.",
          empty: "لا توجد عمليات بحث بعد. ابدأ البحث العميق الأول أعلاه.",
        },
        reportViewer: {
          disclaimer:
            "ينفّذ البحث العميق ثلاث جولات تلقائية. لا تُعد النتائج بديلاً عن الاستشارة الطبية.",
          emptyTitle: "تقرير البحث العميق",
          emptyDescription: "اختر بحثًا سابقًا لمراجعة النتائج.",
          emptyHelper:
            "ابدأ بحثًا عميقًا جديدًا لإنشاء تقرير مخصّص مع اقتباسات مضمّنة.",
          headerTitle: "Gemini للبحث العميق",
          status: {
            completed: "เสร็จสิ้น",
            failed: "ล้มเหลว",
            researching: "กำลังค้นหา",
            queued: "อยู่ในคิว",
            round1: "รอบที่ 1: การสแกนภาพรวม (กว้าง)",
            round2: "รอบที่ 2: การวิเคราะห์เชิงลึก",
            round3: "รอบที่ 3: การตรวจสอบ",
            generating: "กำลังสร้างรายงานขั้นสุดท้าย...",
          },
          progressLabel: "تقدّم الجولة",
          patientContext: {
            title: "سياق المريض",
            description:
              "مقتطف وسجلّات المؤشرات الحيوية المرسلة إلى عامل البحث.",
            contextTitle: "مقتطف السياق",
            contextEmpty: "لا يتوفر مقتطف سياق.",
            biomarkerTitle: "ملخص المؤشرات الحيوية",
            biomarkerEmpty: "لا توجد بيانات مؤشرات حيوية.",
          },
          rounds: {
            title: "جولات البحث",
            description: "كل جولة تُبنى على السابقة لاستخراج أدلّة أعلى جودة.",
            awaitingFirst: "بانتظار نتائج الجولة الأولى…",
            queuedTemplate: "ما زال قيد الانتظار {count} جولة.",
            badgeTemplate: "جولة {n}",
            inProgress: "قيد التنفيذ",
            toggleDetails: "تبديل تفاصيل الجولة",
            queryPrefix: "الاستعلام:",
            keyFindings: "النتائج الرئيسية",
            recommendationsTitle: "الخطوات التالية المقترحة",
          },
          mainReport: {
            title: "التقرير الرئيسي",
            description:
              "تصدير Markdown يتم توليده بعد اكتمال جميع الجولات. يتضمن اقتباسات مضمّنة.",
            pending: "سيظهر التقرير النهائي بعد اكتمال جميع الجولات.",
          },
          references: {
            title: "المراجع",
            description: "ترتبط الاقتباسات المضمّنة بقائمة المصادر أدناه.",
          },
        },
        reportCard: {
          status: {
            queued: "قيد الانتظار",
            processing: "قيد المعالجة",
            completed: "مكتمل",
            failed: "فشل",
          },
          inProgress: "قيد التنفيذ",
          citationsLabel: "اقتباسات",
          readyLabel: "التقرير جاهز",
          roundProgressTemplate: "تقدّم الجولة {done} / {total}",
        },
        citations: {
          empty: "ستظهر الاقتباسات هنا بعد اكتمال جولة واحدة على الأقل.",
          viewSource: "عرض المصدر",
          publishedPrefix: "نُشر ",
          accessedPrefix: "تم الوصول في ",
        },
      },
      marketplace: {
        breadcrumb: "Data marketplace",
        pageTitle: "Data contribution marketplace",
        pageDescriptionTemplate:
          "{name}, Polaris lets you opt into research on your terms. Review campaigns, control consent, and track payouts in one place.",
        empty: {
          title: "No contribution campaigns available",
          description:
            "You’ll see eligible research campaigns here once Polaris has enough structured data to match you.",
          cta: "Review documents",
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
            "Nightly automation compares cohort filters against your latest records. Review the matches below before granting consent.",
          empty:
            "No cohort matches yet. Upload new records or check back after the next refresh.",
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
            title: "Reward ledger",
            empty:
              "No payouts recorded yet. As batches reconcile, entries will appear here.",
            table: {
              amount: "Amount",
              type: "Type",
              status: "Status",
              notes: "Notes",
            },
          },
          exports: {
            title: "Transparency timeline",
            empty:
              "No exports have been performed yet. Once data is shared, you’ll see records with payment references.",
            table: {
              exported: "Exported",
              dataTypes: "Data types",
              records: "Records",
              paymentStatus: "Payment status",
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
        breadcrumb: "Biomarkers",
        pageTitle: "Biomarker Tracking",
        pageDescription:
          "Track your lab results over time, see how they compare to reference ranges, and get AI-powered alerts on important changes.",
        header: {
          showingTemplate:
            "Showing {biomarkers} biomarker(s) · {readings} total readings · {flagged} outside range",
          toggleAll: "Show all",
          toggleFlaggedOnly: "Outside Range Only",
        },
        empty:
          "No results for this filter. Add your first lab result to start tracking your trends.",
        table: {
          biomarker: "Biomarker",
          trend: "Trend",
          latestValue: "Latest value",
          referenceRange: "Reference range",
          date: "Date",
          status: "Status",
        },
        card: {
          readingsCount: "{count} reading(s)",
          trendAria: "Biomarker trend for {biomarker}",
          latestValue: "Latest value",
          referenceRange: "Reference range",
          date: "Date",
          status: "Status",
        },
        status: {
          noRange: "No Range Set",
          noRangeHelper: "Reference range not provided",
          above: "Above range",
          aboveHelper: "Target ≤ {max}",
          below: "Below range",
          belowHelper: "Target ≥ {min}",
          within: "Within range",
          withinHelper: "On target",
        },
        dialog: {
          trigger: "Add reading",
          title: "Add biomarker reading",
          description:
            "Log a new lab result to keep your trends up-to-date and get immediate feedback on how it compares to reference ranges.",
          form: {
            biomarkerLabel: "Biomarker",
            biomarkerPlaceholder: "e.g. CA-125",
            valueLabel: "Value",
            unitLabel: "Unit",
            unitPlaceholder: "mg/dL",
            refMinLabel: "Reference Range (Min)",
            refMaxLabel: "Reference Range (Max)",
            optionalPlaceholder: "Optional",
            observedLabel: "Observed on",
            saveButton: "Save reading",
            saving: "Saving...",
            cancel: "Cancel",
          },
        },
        toasts: {
          saved: "Biomarker reading saved.",
          saveError: "We couldn't save that biomarker reading. Try again.",
          invalid: "Please review the highlighted fields.",
        },
      },

      settings: {
        menu: {
          account: "Account",
          appearance: "Appearance",
          connections: "Connections",
          notifications: "Notifications",
          sessions: "Sessions",
          password: "Password",
        },
        pages: {
          account: {
            title: "Account",
            avatar: "Avatar",
            clickToChange: "Click avatar to change profile picture.",
            nameEmail: "Name & Email address",
            currentSignIn: "Current sign in",
            signedInAs: "You are signed in as {email}",
            deleteAccount: "Delete account",
            deleteDescription: "Permanently delete your account.",
          },
          appearance: {
            title: "Appearance",
            description:
              "Customize the appearance of the app. Automatically switch between day and night themes.",
          },
          connections: {
            title: "Connections",
            description:
              "You can connect your account to third-party services below.",
          },
          notifications: {
            title: "Notifications",
            description:
              "Choose how Polaris should remind you about care updates.",
            form: {
              cardTitle: "Reminder preferences",
              cardDescription:
                "Configure cadence, delivery channels, and reminder times.",
              enableLabel: "Enable reminders",
              enableDescription:
                "Reminders include daily digests of documents, AI summaries, and trial matches.",
              cadenceLabel: "Cadence",
              sendTimeLabel: "Reminder time (UTC)",
              timezoneLabel: "Timezone",
              timezoneFootnote:
                "Timezone selection is stored for future localisation.",
              channelsLabel: "Delivery channels",
              cadenceOptions: {
                daily: "Daily",
                weekly: "Weekly",
                monthly: "Monthly",
              },
              channelNames: { email: "Email", sms: "SMS", push: "Push" },
              save: "Save preferences",
              saving: "Saving...",
            },
            upcoming: {
              title: "Upcoming schedule",
              description: "Track the next planned send and recent deliveries.",
              nextReminder: "Next reminder",
              disabled: "Reminders are currently disabled.",
              recentTitle: "Recent deliveries",
              recentEmpty: "No reminder deliveries recorded yet.",
            },
          },
          email: {
            title: "Email Notifications",
            description:
              "Manage your email notification preferences and subscription.",
            cardTitle: "Email Settings",
            cardDescription:
              "Configure how and when you receive email notifications.",
            save: "Save Preferences",
            saving: "Saving...",
            enableLabel: "Enable Email Notifications",
            enableDescription: "Receive email notifications from Polaris",
            frequencyLabel: "Notification Frequency",
            frequencyHelp: "Choose how often you want to receive notifications",
            digestTimeLabel: "Digest Time",
            digestTimeHelp: "What time would you like to receive your digest?",
            categoriesLabel: "Notification Categories",
            categoriesDescription:
              "Choose which types of notifications you want to receive.",
            frequencyOptions: {
              instant: "Immediate",
              daily: "Daily",
              weekly: "Weekly",
              never: "Never",
            },
            categories: {
              appointments: {
                name: "Appointments",
                description:
                  "Receive notifications about upcoming appointments",
              },
              documents: {
                name: "Documents",
                description: "Get notified when new documents are uploaded",
              },
              messages: {
                name: "Messages",
                description: "Alerts for new messages from your care team",
              },
              biomarkers: {
                name: "Biomarkers",
                description: "Notifications for biomarker results and alerts",
              },
              tasks: {
                name: "Tasks & Reminders",
                description: "Reminders for tasks and due dates",
              },
              system: {
                name: "System Notifications",
                description:
                  "Important system updates and account notifications",
              },
              marketing: {
                name: "Marketing & Updates",
                description: "Product updates, tips, and newsletters",
              },
            },
          },
          password: {
            title: "Password",
            changeTitle: "Change your password",
            changeDescription:
              "If you have already set your password, you can update it here. If you have forgotten your password, please reset it below.",
            resetTitle: "Reset your password",
            resetDescription:
              "If you have forgotten your password, you can reset it here. Alternatively, if have signed up via Github / Google and more, you can set your password here too.",
            resetCta: "Reset password ↗",
          },
          sessions: {
            title: "Sessions",
            description:
              "If necessary, you can sign out of all other browser sessions. Some of your recent sessions are listed below, but this list may not be complete. If you think your account has been compromised, you should also update your password.",
          },
        },
      },
    },
  },
  vi: {
    languageName: "Tiếng Việt",
    common: {
      home: "Trang chủ",
      actions: {
        signIn: "Đăng nhập",
        signUp: "Đăng ký",
        getStarted: "Bắt đầu miễn phí",
        startFreeToday: "Bắt đầu miễn phí ngay",
        seeHowItWorks: "Xem cách hoạt động",
      },
      languageSwitcher: {
        label: "Ngôn ngữ",
        placeholder: "Chọn ngôn ngữ",
      },
      passwordField: {
        show: "Hiện mật khẩu",
        hide: "Ẩn mật khẩu",
      },
    },
    landing: {
      hero: {
        badge: "Định hướng Nghiên cứu & Thử nghiệm Lâm sàng",
        title: "Tự tin làm chủ hành trình sức khỏe",
        highlight:
          "Hành trình của bạn. Quyết định của bạn. Chúng tôi đồng hành.",
        description:
          "Polaris ở đây để hỗ trợ bạn và những người thân yêu. Trí tuệ nhân tạo tận tâm của chúng tôi cung cấp những thông tin rõ ràng, được cá nhân hóa, giúp bạn đưa ra quyết định sáng suốt và tự tin về sức khỏe của mình trên mọi chặng đường.",
        primaryCta: "Bắt đầu hành trình ngay",
        secondaryCta: "Tìm hiểu thêm",
        trustBadges: [
          "Miễn phí bắt đầu",
          "Không cần thẻ tín dụng",
          "Quyền riêng tư là ưu tiên hàng đầu",
        ],
      },
      patients: {
        badge: "Dành cho Bệnh nhân & Gia đình",
        heading: "Cùng khám phá các lựa chọn điều trị tốt hơn.",
        description:
          "Kết hợp khả năng phân tích AI tiên tiến với sự ấm áp từ mạng lưới hỗ trợ của bạn, Polaris là người bạn đồng hành từ việc thấu hiểu chẩn đoán đến khám phá các thử nghiệm lâm sàng mang lại hy vọng mới.",
        cta: "Bắt đầu hành trình",
        features: {
          aiCompanion: {
            title: "Trợ lý sức khỏe AI cá nhân",
            description:
              "Trợ lý AI luôn lắng nghe và thấu hiểu câu chuyện sức khỏe của bạn. Hệ thống giúp làm rõ các nghiên cứu, giải thích kết quả xét nghiệm, chuẩn bị cho các cuộc hẹn và nhẹ nhàng hướng dẫn bạn tới các lựa chọn điều trị và thử nghiệm lâm sàng phù hợp.",
          },
          supportTeam: {
            title: "Mạng lưới hỗ trợ luôn bên cạnh",
            description:
              "Bạn không bao giờ đơn độc. Dễ dàng mời gia đình và bạn bè giúp quản lý cuộc hẹn, theo dõi tiến trình và cùng nhau đưa ra những quyết định quan trọng.",
          },
          documentHub: {
            title: "Kho lưu trữ tài liệu an toàn",
            description:
              "Nơi an toàn và đơn giản để tải lên, sắp xếp và chia sẻ hồ sơ y tế. Từ kết quả xét nghiệm đến hình ảnh chẩn đoán, mọi thứ đều được tổ chức khoa học và sẵn sàng bất cứ khi nào bạn cần.",
          },
        },
      },
      caregivers: {
        badge: "Dành cho Nhóm hỗ trợ",
        heading: "Hỗ trợ người thân yêu với sự rõ ràng và tự tin.",
        description:
          "Dù bạn là người thân, bạn bè hay người chăm sóc chuyên nghiệp, Polaris cung cấp các công cụ và thông tin chi tiết giúp bạn mang lại sự hỗ trợ tốt nhất.",
        cta: "Tham gia Nhóm hỗ trợ",
        features: {
          monitor: {
            title: "Cái nhìn toàn diện về hành trình điều trị",
            description:
              "Bảng điều khiển thống nhất hiển thị trạng thái của mọi bệnh nhân bạn hỗ trợ, giúp bạn nắm bắt thông tin nhanh chóng mà không cần gọi điện hay nhắn tin liên tục.",
          },
          coordinate: {
            title: "Phối hợp chăm sóc liền mạch",
            description:
              "Trao đổi trực tiếp và an toàn với bệnh nhân. Nhận cập nhật thời gian thực về triệu chứng, thuốc và lịch hẹn, tất cả tại một nơi.",
          },
          assistant: {
            title: "Trợ lý AI cho nhóm của bạn",
            description:
              "Nhận thông tin chi tiết dựa trên dữ liệu và phân tích xu hướng để chuẩn bị cho các lần thăm khám. Tự tin hơn khi biết cần hỏi gì và cách hỗ trợ tốt nhất.",
          },
        },
      },
      howItWorks: {
        heading: "Bắt đầu thật đơn giản",
        description:
          "Không cần cài đặt phức tạp. Chỉ vài bước đơn giản để bắt đầu phối hợp chăm sóc.",
        steps: {
          create: {
            step: "1",
            title: "Tạo tài khoản",
            description:
              "Đăng ký làm bệnh nhân hoặc thành viên nhóm hỗ trợ rất nhanh chóng - chỉ mất chưa đầy hai phút.",
          },
          connect: {
            step: "2",
            title: "Kết nối mạng lưới chăm sóc",
            description:
              "Bệnh nhân mời gia đình, bạn bè hoặc người chăm sóc tham gia. Thành viên nhóm hỗ trợ chỉ cần chấp nhận lời mời để kết nối.",
          },
          manage: {
            step: "3",
            title: "Cùng quản lý hành trình sức khỏe",
            description:
              "Bắt đầu tải lên tài liệu, theo dõi triệu chứng, nhắn tin bảo mật và nhận những thông tin hữu ích từ AI.",
          },
        },
      },
      testimonials: {
        heading: "Những câu chuyện về hy vọng và sự trao quyền",
        description:
          "Lắng nghe chia sẻ từ những bệnh nhân và gia đình đã tìm thấy con đường mới cùng Polaris.",
        list: {
          sarah: {
            quote:
              "Polaris đã tìm thấy một thử nghiệm lâm sàng mà tôi không bao giờ tự tìm được. AI giúp tôi hiểu nó phù hợp thế nào với tình trạng của mình, và gia đình tôi đã ở đó để ủng hộ. Điều đó mang lại cho chúng tôi rất nhiều hy vọng.",
            author: "Sarah M.",
            role: "Bệnh nhân",
          },
          david: {
            quote:
              "Phân tích của AI đã phát hiện một hướng điều trị mới mà bác sĩ chưa đề cập. Chúng tôi mang thông tin đến cuộc hẹn tiếp theo, và nó đã dẫn đến thay đổi tích cực trong phác đồ điều trị của mẹ.",
            author: "David L.",
            role: "Con trai & Người hỗ trợ",
          },
          jennifer: {
            quote:
              "Mỗi tuần, Polaris cung cấp nghiên cứu mới nhất liên quan đến bệnh của bố. Chúng tôi cảm thấy chủ động hơn khi biết mình không bỏ lỡ các cơ hội có thể thay đổi cuộc sống. Bảng điều khiển giúp cả nhà luôn nắm bắt được tình hình.",
            author: "Jennifer K.",
            role: "Con gái & Điều phối viên chăm sóc",
          },
        },
      },
      cta: {
        heading:
          "Bắt đầu hành trình hướng tới các lựa chọn điều trị tốt hơn ngay hôm nay.",
        description:
          "Tham gia cộng đồng bệnh nhân tìm thấy hy vọng mới thông qua nghiên cứu AI và kết nối thử nghiệm lâm sàng, trong vòng tay yêu thương và hỗ trợ của gia đình, bạn bè.",
        primaryCta: "Bắt đầu miễn phí",
        secondaryCta: "Đăng nhập",
        footnote:
          "Miễn phí bắt đầu • Không cần thẻ tín dụng • Bạn nắm quyền kiểm soát",
      },
      footer: {
        description:
          "Giúp bạn và người thân điều hướng con đường đến sức khỏe tốt hơn với AI tận tâm và sự hỗ trợ từ cộng đồng.",
        product: {
          title: "Sản phẩm",
          links: {
            patients: "Dành cho Bệnh nhân & Gia đình",
            support: "Dành cho Nhóm hỗ trợ",
            features: "Tính năng",
            pricing: "Bảng giá",
          },
        },
        company: {
          title: "Công ty",
          links: {
            about: "Về chúng tôi",
            privacy: "Chính sách bảo mật",
            terms: "Điều khoản dịch vụ",
            security: "Bảo mật",
          },
        },
        support: {
          title: "Hỗ trợ",
          links: {
            docs: "Tài liệu",
            help: "Trung tâm trợ giúp",
            contact: "Liên hệ",
          },
        },
        legal:
          "© {year} {app}. Bảo lưu mọi quyền. Dịch vụ này chỉ dành cho mục đích thông tin và không thay thế cho lời khuyên, chẩn đoán hoặc điều trị y tế chuyên nghiệp. Luôn tìm kiếm lời khuyên của bác sĩ hoặc chuyên gia y tế nếu có bất kỳ câu hỏi nào liên quan đến tình trạng sức khỏe.",
      },
    },
    auth: {
      common: {
        emailLabel: "Email",
        passwordLabel: "Mật khẩu",
        nameLabel: "Họ và tên",
        newPasswordLabel: "Mật khẩu mới",
        confirmPasswordLabel: "Xác nhận mật khẩu mới",
        emailPlaceholder: "email.cua.ban@example.com",
        passwordPlaceholder: "Nhập mật khẩu",
        namePlaceholder: "Nhập họ và tên",
        forgotPasswordLink: "Quên mật khẩu?",
        backToSignIn: "Quay lại Đăng nhập",
        orContinue: "Hoặc tiếp tục với",
        socialLoginWith: "Tiếp tục với {provider}",
        sessionExpired:
          "Vì lý do bảo mật, phiên làm việc đã hết hạn. Vui lòng đăng nhập lại.",
      },
      signIn: {
        title: "Chào mừng bạn trở lại",
        description: "Đăng nhập để tiếp tục hành trình sức khỏe.",
        button: "Đăng nhập",
        buttonLoading: "Đang đăng nhập...",
        noAccount: "Chưa có tài khoản?",
        noAccountCta: "Tạo tài khoản mới",
      },
      signUp: {
        title: "Đăng ký tài khoản",
        description:
          "Tham gia cộng đồng để nhận thông tin sức khỏe và hỗ trợ được cá nhân hóa. Bắt đầu hoàn toàn miễn phí.",
        roleLegend: "Bạn tham gia với vai trò nào?",
        roleHelper:
          "Thông tin này giúp chúng tôi cá nhân hóa trải nghiệm cho bạn. 'Nhóm hỗ trợ' bao gồm gia đình, bạn bè và những người tham gia chăm sóc.",
        roles: {
          patient: {
            label: "Tôi là Bệnh nhân hoặc Người nhà",
            description:
              "Tôi đang tìm kiếm hỗ trợ sức khỏe cho bản thân hoặc người thân.",
          },
          caregiver_support: {
            label: "Tôi thuộc Nhóm hỗ trợ",
            description: "Tôi tham gia để hỗ trợ và chăm sóc cho người khác.",
          },
        },
        button: "Tạo tài khoản",
        buttonLoading: "Đang tạo tài khoản...",
        terms: {
          template:
            "Khi tiếp tục, bạn đồng ý với {terms} và {privacy} của chúng tôi.",
          agreement:
            "Tôi đã đọc và đồng ý với {terms} và {privacy}, đồng thời xác nhận {medicalDisclaimer}.",
          termsLabel: "Điều khoản dịch vụ",
          privacyLabel: "Chính sách bảo mật",
          medicalDisclaimerLabel: "Tuyên bố miễn trừ trách nhiệm y tế",
        },
        hasAccount: "Đã có tài khoản?",
        hasAccountCta: "Đăng nhập tại đây",
      },
      forgotPassword: {
        title: "Quên mật khẩu?",
        description:
          "Đừng lo. Hãy nhập địa chỉ email của bạn và chúng tôi sẽ gửi liên kết đặt lại mật khẩu.",
        placeholder: "Nhập địa chỉ email",
        button: "Gửi liên kết đặt lại",
        buttonLoading: "Đang gửi...",
      },
      resetPassword: {
        title: "Đặt mật khẩu mới",
        description:
          "Tạo mật khẩu mới đủ mạnh cho tài khoản của bạn. Mật khẩu phải có ít nhất 8 ký tự.",
        button: "Đặt lại mật khẩu",
        buttonLoading: "Đang đặt lại...",
      },
      completeProfile: {
        titleTemplate: "Xin chào, {name}! Hãy hoàn tất hồ sơ của bạn.",
        description:
          "Một vài thông tin bổ sung sẽ giúp chúng tôi tối ưu trải nghiệm và kết nối bạn với các nguồn lực phù hợp.",
        roleLegend: "Vai trò chính của bạn là gì?",
        roleHelper:
          "Điều này giúp chúng tôi hiểu cách bạn sẽ sử dụng Polaris. Bạn có thể thay đổi sau.",
        button: "Hoàn tất hồ sơ",
        buttonLoading: "Đang lưu...",
      },
    },
    notFound: {
      message: "Ôi! Chúng tôi không thể tìm thấy trang đó.",
      detail:
        "Có vẻ như trang bạn đang tìm kiếm không tồn tại hoặc có thể đã bị di chuyển. Hãy để chúng tôi giúp bạn quay lại đúng hướng.",
    },
    todos: {
      title: "Việc cần làm",
      addTask: "Thêm việc mới",
      createTaskTitle: "Tạo công việc mới",
      createTaskDescription:
        "Thêm công việc mới với chi tiết, mức độ ưu tiên và hạn hoàn thành.",
      noTasksFound: "Chưa có công việc nào",
      noTasksFoundDetail: "Hãy thử thay đổi bộ lọc hoặc tạo công việc mới.",
      filters: {
        allTasks: "Tất cả",
        overdue: "Quá hạn",
        dueToday: "Hạn hôm nay",
        thisWeek: "Tuần này",
        completed: "Đã xong",
        allPriorities: "Mọi ưu tiên",
        urgent: "Khẩn cấp",
        high: "Cao",
        normal: "Bình thường",
        low: "Thấp",
        allCategories: "Tất cả danh mục",
        medication: "Thuốc",
        appointment: "Cuộc hẹn",
        exercise: "Vận động",
        diet: "Dinh dưỡng",
        labWork: "Xét nghiệm",
        other: "Khác",
      },
      form: {
        taskTitle: "Tên công việc",
        taskTitlePlaceholder: "Nhập nội dung công việc",
        priority: "Độ ưu tiên",
        selectPriority: "Chọn độ ưu tiên",
        category: "Danh mục",
        selectCategory: "Chọn danh mục",
        dueDate: "Hạn hoàn thành (Tùy chọn)",
        notes: "Ghi chú (Tùy chọn)",
        notesPlaceholder: "Thêm chi tiết hoặc hướng dẫn",
        addTask: "Thêm công việc",
        addingTask: "Đang thêm...",
      },
      item: {
        overdueBy: "Quá hạn",
        due: "Hạn",
      },
    },
    userNav: {
      homePage: "Trang chủ",
      accountSettings: "Cài đặt tài khoản",
      adminPanel: "Trang quản trị",
      logout: "Đăng xuất",
    },
    dashboard: {
      title: "Bảng điều khiển",
      uploadDocument: "Tải lên tài liệu",
      reviewTimeline: "Xem lại dòng thời gian",
      inviteSupportTeam: "Mời thành viên nhóm hỗ trợ",
      getSecondOpinion: "Tham khảo ý kiến thứ hai",
      greeting: "Xin chào, {preferredName}!",
      deepSearch: deepSearchVi,
      overview: {
        title: "Tổng quan",
        breadcrumb: "Tổng quan",
        welcomeBack: "Chào mừng bạn trở lại",
        healthSummary: "Tóm tắt tình trạng sức khỏe hiện tại.",
        pendingReviews: "Đang chờ xem xét",
        document: "Tài liệu",
        documents: "Tài liệu",
        upcomingEvents: "Sự kiện sắp tới",
        none: "Không có",
        assistantStatus: "Trạng thái trợ lý",
        ready: "Sẵn sàng",
        wakingUp: "Đang khởi động",
        totalDocuments: "Tổng số tài liệu",
        timelineEventsTracked: "Sự kiện đã theo dõi",
        biomarkersTracked: "Chỉ số sinh học",
        selfReportsThisWeek: "Báo cáo tuần này",
        latestDocuments: "Tài liệu mới nhất",
        latestDocumentsDescription:
          "Các tài liệu bạn vừa thêm và trạng thái xử lý.",
        buildYourHealthRecord: "Xây dựng hồ sơ sức khỏe",
        buildYourHealthRecordDescription:
          "Bắt đầu bằng cách tải lên hồ sơ y tế đầu tiên. Polaris sẽ tự động sắp xếp và tạo tóm tắt cũng như dòng thời gian cho bạn.",
        uploadDocumentAction: "Tải lên tài liệu",
        autoExtractTip:
          "Polaris tự động trích xuất chẩn đoán, thuốc và chỉ số sinh học trong vài giây.",
        untitledDocument: "Tài liệu chưa có tiêu đề",
        uploaded: "Đã tải lên",
        recentTimelineEvents: "Hoạt động gần đây",
        recentTimelineEventsDescription:
          "Các mốc quan trọng từ hành trình sức khỏe của bạn.",
        timelineStartsHere: "Hành trình sức khỏe bắt đầu từ đây",
        timelineStartsHereDescription:
          "Khi bạn thêm tài liệu, các sự kiện quan trọng sẽ tự động xuất hiện. Bạn cũng có thể tự thêm các sự kiện như cuộc hẹn hoặc đợt điều trị.",
        openTimeline: "Mở dòng thời gian",
        visitBrief: "Cần tóm tắt cho buổi khám?",
        visitBriefDescription:
          "Tạo bản tóm tắt sức khỏe để mang theo trong cuộc hẹn tiếp theo của bạn.",
        createTimelineEntry: "Thêm sự kiện mới",
        biomarkerHighlights: "Chỉ số sinh học nổi bật",
        biomarkerHighlightsDescription:
          "Kết quả xét nghiệm mới nhất và phân tích từ AI.",
        trackedBiomarker: "chỉ số theo dõi",
        trackedBiomarkers: "chỉ số theo dõi",
        flaggedValue: "giá trị đáng chú ý",
        flaggedValues: "giá trị đáng chú ý",
        trackFirstBiomarker: "Theo dõi chỉ số đầu tiên",
        trackFirstBiomarkerDescription:
          "Ghi lại kết quả xét nghiệm để theo dõi xu hướng và nhận cảnh báo từ AI về những thay đổi quan trọng.",
        logBiomarker: "Ghi chỉ số mới",
        baselineLabsTip:
          "Nhập kết quả xét nghiệm trong 90 ngày qua — Polaris sẽ giúp bạn phát hiện ngay các giá trị bất thường.",
        observed: "Kết quả",
        range: "Phạm vi tham chiếu",
        selfReportedNotes: "Ghi chú cá nhân",
        selfReportedNotesDescription:
          "Các triệu chứng và ghi chú bạn đã nhập gần đây.",
        entryLogged: "mục đã ghi",
        entriesLogged: "mục đã ghi",
        categoryTracked: "danh mục",
        categoriesTracked: "danh mục",
        highSeverityNote: "ghi chú quan trọng",
        highSeverityNotes: "ghi chú quan trọng",
        captureHowYouFeel: "Bạn cảm thấy thế nào?",
        captureHowYouFeelDescription:
          "Ghi chú hàng ngày giúp đội ngũ chăm sóc nắm bắt tình hình. Bắt đầu với triệu chứng, tâm trạng hoặc phản ứng thuốc.",
        addSelfReport: "Thêm ghi chú",
        sharingPatternTip:
          "Muốn chia sẻ với nhóm hỗ trợ? Gắn thẻ ghi chú để họ nhận được cập nhật.",
        symptom: "Triệu chứng:",
        unableToLoadDashboard: "Không thể tải bảng điều khiển",
        unableToLoadDashboardDescription:
          "Vui lòng làm mới trang hoặc thử lại sau.",
      },
      caregiver: {
        title: "Bảng điều khiển của nhóm hỗ trợ",
        breadcrumb: "Tổng quan",
        welcomeBack: "Chào mừng trở lại, {name}!",
        supportingPatient: "Bạn đang hỗ trợ {count} bệnh nhân.",
        supportingPatients: "Bạn đang hỗ trợ {count} bệnh nhân.",
        description:
          "Đây là không gian của bạn để quản lý lời mời, xem lại cập nhật và giao tiếp an toàn.",
        activePatients: "Bệnh nhân đang hoạt động",
        secureAccess: "Bạn có quyền truy cập an toàn",
        pendingInvitations: "Lời mời đang chờ xử lý",
        waitingResponse: "Đang chờ phản hồi của bạn",
        unreadThreads: "Chủ đề chưa đọc",
        newMessages: "Tin nhắn mới cần xem lại",
        activePatientsCount: "Bệnh nhân đang hoạt động ({count})",
        secureAccessDescription:
          "Bạn có quyền truy cập an toàn vào các bệnh nhân sau.",
        readyToSupport: "Sẵn sàng hỗ trợ",
        readyToSupportDescription:
          "Khi một bệnh nhân chấp nhận lời mời của bạn để tham gia nhóm chăm sóc của họ, họ sẽ xuất hiện ở đây.",
        pendingInvitationsCount: "Lời mời đang chờ xử lý ({count})",
        acceptInvitations:
          "Chấp nhận những lời mời này để bắt đầu hợp tác trong hành trình sức khỏe của họ.",
        allCaughtUp: "Tất cả đã được xử lý",
        noPendingInvitations: "Bạn không có lời mời nào đang chờ xử lý.",
        relationship: "Mối quan hệ:",
        unreadMessages: "Tin nhắn chưa đọc",
        upToDate: "Cập nhật",
        joined: "Đã tham gia",
        invited: "Đã mời",
        viewMessages: "Xem tin nhắn",
        manageAccess: "Quản lý quyền truy cập",
        invitationPending: "Lời mời đang chờ xử lý",
        reviewInvitation: "Xem lại lời mời",
        justNow: "vừa xong",
      },
      documents: {
        title: "Trung tâm tài liệu",
        breadcrumb: "Tài liệu",
        pageTitle: "Trung tâm tài liệu của bạn",
        pageDescription:
          "Đây là không gian trung tâm của bạn cho tất cả các hồ sơ sức khỏe. Theo dõi trạng thái của chúng và xem các thông tin chi tiết do AI cung cấp khi chúng được tạo ra.",
        detail: {
          metaTitle: "Tài liệu",
          metaTitleDocument: "Tài liệu",
          breadcrumb: "Tài liệu",
          breadcrumbDocument: "Chi tiết tài liệu",
          backToDocuments: "Quay lại tài liệu",
          document: "Tài liệu",
          documentDetail: "Chi tiết tài liệu",
          uploaded: "Đã tải lên",
          source: "Nguồn",
          assistantQuickTake: "Tóm tắt nhanh của trợ lý",
          notSummarized:
            "Tài liệu này chưa được tóm tắt. Thử lại quá trình nhập liệu để tạo chế độ xem tường thuật.",
          tokensProcessed: "{count} mã thông báo đã được xử lý",
          highlightedFindings: "Những phát hiện nổi bật",
          fullText: "Toàn văn",
          clinicalNotes: "Ghi chú lâm sàng",
          original: "Bản gốc",
          inlineViewer: "Trình xem nội tuyến",
          structuredTextNotAvailable:
            "Văn bản có cấu trúc chưa có sẵn cho tài liệu này. Thử lại quá trình nhập liệu sau khi OCR hoàn tất.",
          reviewTab: "Xem lại",
          reviewInstructions:
            "Chỉnh sửa bản tóm tắt Markdown bên dưới. Các thay đổi sẽ thay thế kết quả Gemini hiển thị ở tab Toàn văn.",
          reviewPlaceholder:
            "Thêm Markdown đã tinh chỉnh để bệnh nhân và trợ lý có thể đọc.",
          markAsReviewed: "Đánh dấu đã xem",
          reviewOptionalLabel: "Bước tùy chọn",
          notReviewedYet: "Chưa được xem lại.",
          reviewStatusNotReviewed: "Chưa xem",
          reviewedByCareTeam: "Được đội ngũ chăm sóc xem lại",
          reprocessWithGemini: "Xử lý lại bằng Gemini",
          reprocessing: "Đang xử lý lại…",
          extractionDetails: "Chi tiết trích xuất",
          extractionModelLabel: "Mô hình",
          extractionLatencyLabel: "Độ trễ",
          extractionFileSizeLabel: "Kích thước tệp",
          extractionStrategyLabel: "Chiến lược",
          extractionReviewedLabel: "Trạng thái xem lại",
          manualReviewLabel: "Xem lại thủ công",
          geminiPdfLabel: "Gemini PDF",
          geminiImageLabel: "Hình ảnh Gemini",
          downloadOriginal: "Tải xuống bản gốc",
          addNotePlaceholder: "Thêm ghi chú hoặc quan sát...",
          contextOptional: "Bối cảnh (tùy chọn)",
          useSelectedText: "Sử dụng văn bản đã chọn",
          pasteExcerptPlaceholder:
            "Dán đoạn trích liên quan hoặc để Polaris ghi lại một điểm nổi bật.",
          maxCharacters:
            "Tối đa 500 ký tự. Lựa chọn được lưu cùng với ghi chú của bạn.",
          saving: "Đang lưu...",
          saveNote: "Lưu ghi chú",
          notesAndHighlights: "Ghi chú & điểm nổi bật",
          noAnnotations:
            "Chưa có chú thích nào. Ghi lại những điểm chính hoặc câu hỏi để thảo luận với nhóm chăm sóc của bạn.",
          added: "Đã thêm",
          documentMetadata: "Siêu dữ liệu tài liệu",
          operationalDetails: "Chi tiết hoạt động và theo dõi.",
          priority: "ưu tiên",
          version: "v{version}",
          uploadedLabel: "Đã tải lên",
          checksum: "Tổng kiểm tra",
          lastUpdate: "Cập nhật lần cuối",
          archived: "Đã lưu trữ",
          downloadOriginalButton: "Tải xuống bản gốc",
          openInNewTab: "Mở trong tab mới",
          documentDetails: "Chi tiết tài liệu",
          titleLabel: "Tiêu đề",
          titlePlaceholder: "ví dụ: báo cáo MRI",
          documentTypeLabel: "Loại tài liệu",
          documentTypePlaceholder:
            "Kết quả xét nghiệm, hình ảnh, giấy giới thiệu...",
          saveChanges: "Lưu thay đổi",
          retryIngestion: "Thử lại quá trình nhập liệu",
          jobStatus: {
            completed: "Hoàn thành",
            failed: "Thất bại",
            canceled: "Đã hủy",
            needsManualReview: "Cần xem xét thủ công",
            queued: "Đang chờ trong hàng đợi",
            processing: "Đang xử lý...",
            contentIngestion: "Đang nhập nội dung...",
            geminiExtraction: "Đang trích xuất Gemini...",
            structuredExtraction: "Đang trích xuất có cấu trúc...",
            entityPersistence: "Đang lưu trữ thực thể...",
          },
          requeuing: "Đang xếp hàng lại...",
          retryIngestionDescription:
            "Gửi lại tài liệu này vào hàng đợi nhập liệu. Sử dụng nếu nó bị kẹt trong quá trình xử lý hoặc gần đây đã thất bại.",
          returnToStandardPriority: "Quay lại mức độ ưu tiên tiêu chuẩn",
          escalateToHighPriority: "Nâng lên mức độ ưu tiên cao",
          standardPriorityDescription:
            "Mức độ ưu tiên tiêu chuẩn định tuyến tài liệu qua hàng đợi xử lý hàng loạt thông thường.",
          highPriorityDescription:
            "Mức độ ưu tiên cao sẽ chuyển tài liệu đến hàng đợi ưu tiên.",
          updating: "Đang cập nhật...",
          dangerZone: "Vùng nguy hiểm",
          dangerZoneDescription:
            "Xóa sẽ xóa tài liệu này và các thông tin chi tiết liên quan.",
          deleteDocument: "Xóa tài liệu",
          deleteDocumentTitle: "Xóa tài liệu này?",
          deleteDocumentDescription:
            "Hành động này không thể hoàn tác. Tệp gốc, chú thích và thông tin chi tiết của AI sẽ bị xóa.",
          cancel: "Hủy",
          delete: "Xóa",
          deleting: "Đang xóa...",
          aiInsight: "Thông tin chi tiết của AI",
          summariesGenerated:
            "Tóm tắt được tạo từ nội dung tài liệu được làm phong phú.",
          notProcessed: "Tài liệu này chưa được trợ lý xử lý.",
          tokensProcessedLabel: "Mã thông báo đã xử lý: {count}",
          processingHistory: "Lịch sử xử lý",
          queueAttempts:
            "Số lần thử trong hàng đợi, số lần thử lại và thông tin lỗi.",
          noJobs: "Chưa có công việc nào được ghi lại cho tài liệu này.",
          queued: "Đã xếp hàng",
          status: "Trạng thái",
          attempts: "Số lần thử",
          completed: "Đã hoàn thành",
          error: "Lỗi",
          extractedEntities: "Các thực thể được trích xuất",
          structuredValues:
            "Các giá trị có cấu trúc được ghi lại trong quá trình phân tích.",
          noEntities: "Không có thực thể có cấu trúc nào được trích xuất.",
          type: "Loại",
          value: "Giá trị",
          confidence: "Độ tin cậy",
          revisionHistory: "Lịch sử sửa đổi",
          loggedActions:
            "Các hành động đã ghi và các sự kiện phiên bản cho tài liệu này.",
          exportAudit: "Xuất kiểm toán (CSV)",
          noRevisions: "Chưa có sự kiện sửa đổi nào được ghi lại.",
        },
      },
      assistant: {
        breadcrumb: "Trợ lý",
        heroTitle: "Không gian Trợ lý AI",
        heroDescription:
          "Tiếp tục hội thoại, sử dụng gợi ý nhanh và nhận phản hồi AI thời gian thực với khả năng nhận biết ngữ cảnh thông minh.",
        sidebar: {
          title: "Hội thoại",
          description: "Quay lại chủ đề cũ hoặc bắt đầu mới.",
          newChatAria: "Bắt đầu trò chuyện mới",
          empty:
            "Chưa có cuộc hội thoại nào. Bắt đầu trò chuyện mới để khởi đầu hành trình cùng AI.",
        },
        header: {
          newConversation: "Cuộc hội thoại mới",
          updatedAgo: "Cập nhật {distance}",
          readyFirstMessage: "Sẵn sàng cho tin nhắn đầu tiên",
          messagesCount: "{count} tin nhắn",
        },
        input: {
          placeholder:
            "Hỏi trợ lý về tóm tắt, bước tiếp theo, hoặc thông tin chi tiết...",
        },
        toasts: {
          sendFailed: "Gửi tin nhắn thất bại. Vui lòng thử lại.",
          selectConversation: "Chọn một cuộc hội thoại trước khi gửi tin nhắn.",
          waitStreaming: "Vui lòng đợi phản hồi hiện tại hoàn tất.",
        },
        stats: {
          online: "Trực tuyến & Sẵn sàng",
          idle: "Nhàn rỗi",
          prompts: "Câu hỏi",
          responses: "Phản hồi",
          thisWeek: "tuần này",
          flagged: "Đã gắn cờ",
          biomarkers: "chỉ số",
          latestDoc: "Tài liệu mới:",
          untitled: "Không tiêu đề",
          nextEvent: "Sự kiện tiếp:",
          onDate: "vào",
        },
        empty: {
          title: "Bắt đầu cuộc trò chuyện",
          description:
            "Hỏi về tài liệu của bạn, chuẩn bị cho các lần thăm khám, hoặc yêu cầu tóm tắt cho nhóm hỗ trợ. Trợ lý AI luôn sẵn sàng hỗ trợ bạn trên mọi bước đường.",
          features: {
            documentAnalysis: "Phân tích tài liệu",
            visitPreparation: "Chuẩn bị thăm khám",
            healthSummaries: "Tóm tắt sức khỏe",
            biomarkerInsights: "Thông tin chỉ số sinh học",
          },
        },
      },
      messages: {
        breadcrumb: "Tin nhắn",
        pageTitle: "Tin nhắn bảo mật",
        pageDescriptionPatient: "Trao đổi an toàn với nhóm hỗ trợ của bạn.",
        pageDescriptionCaregiver: "Trao đổi an toàn với bệnh nhân của bạn.",
        threadsTitle: "Hội thoại",
        emptyThreads: {
          title: "Chưa có tin nhắn",
          descriptionPatient:
            "Bắt đầu bằng cách mời một thành viên nhóm hỗ trợ vào vòng tròn chăm sóc của bạn.",
          descriptionCaregiver:
            "Chờ bệnh nhân mời bạn tham gia nhóm hỗ trợ của họ.",
        },
        selectThread: {
          title: "Chọn một cuộc hội thoại",
          description: "Chọn từ danh sách để xem tin nhắn.",
        },
        threadItem: {
          noMessages: "Chưa có tin nhắn",
        },
        input: {
          label: "Nhập tin nhắn",
          placeholder: "Nhập tin nhắn... (Cmd/Ctrl + Enter để gửi)",
          shortcutHint: "Nhấn Cmd/Ctrl + Enter để gửi",
          sendAria: "Gửi tin nhắn",
        },
        toasts: {
          sent: "Đã gửi tin nhắn",
          sentLive: "Gửi tin nhắn thành công",
          sendFailed: "Gửi tin nhắn thất bại",
        },
      },
      caregivers: {
        breadcrumb: "Nhóm hỗ trợ",
        pageTitle: "Nhóm hỗ trợ của tôi",
        pageDescriptionTemplate:
          "{name}, mời người thân hoặc bạn bè truy cập dữ liệu sức khỏe của bạn một cách an toàn. Bạn kiểm soát ai xem gì và có thể thu hồi quyền truy cập bất cứ lúc nào.",
        invite: {
          title: "Mời thành viên Nhóm hỗ trợ",
          description:
            "Gửi email mời. Họ sẽ cần tạo tài khoản hoặc đăng nhập để chấp nhận.",
          form: {
            emailLabel: "Email",
            emailPlaceholder: "hotro@example.com",
            relationshipLabel: "Mối quan hệ (tùy chọn)",
            relationshipPlaceholder: "Mẹ, vợ/chồng, bạn bè...",
            sendButton: "Gửi lời mời",
          },
        },
        empty: {
          title: "Chưa có thành viên nhóm hỗ trợ",
          description:
            "Mời ai đó hỗ trợ bạn bằng cách chia sẻ dữ liệu sức khỏe một cách an toàn.",
        },
        active: {
          title: "Nhóm hỗ trợ đang hoạt động ({count})",
          description:
            "Những thành viên này đã chấp nhận và có thể truy cập dữ liệu của bạn.",
        },
        pending: {
          title: "Lời mời đang chờ ({count})",
          description: "Đang chờ thành viên nhóm hỗ trợ chấp nhận lời mời.",
        },
        revoked: {
          title: "Đã thu hồi quyền truy cập ({count})",
        },
        card: {
          access: {
            canEditTitle: "Có thể chỉnh sửa",
            canEditDescription:
              "Thành viên này có thể thêm hoặc sửa dữ liệu của bạn.",
            viewOnlyTitle: "Chỉ xem",
            viewOnlyDescription:
              "Thành viên này chỉ có thể xem cập nhật, không thể chỉnh sửa.",
            editToggleLabel: "Quyền chỉnh sửa",
            editToggleAriaEnable: "Bật quyền chỉnh sửa cho {name}",
            editToggleAriaDisable: "Tắt quyền chỉnh sửa cho {name}",
          },
          meta: {
            invited: "Đã mời {time}",
            accepted: "Đã chấp nhận {time}",
            revoked: "Đã thu hồi {time}",
          },
          revokeButton: "Thu hồi quyền",
          sendingInvitation: "Đang gửi lời mời...",
          pending: "đang chờ",
          status: {
            pending: "Đang chờ",
            accepted: "Đã chấp nhận",
            revoked: "Đã thu hồi",
          },
        },
        toasts: {
          inviteSent: "Đã gửi lời mời",
          accessRevoked: "Đã thu hồi quyền truy cập",
          permissionsUpdated: "Đã cập nhật quyền hạn nhóm hỗ trợ",
        },
      },
      patients: {
        breadcrumb: "Bệnh nhân của tôi",
        pageTitle: "Bệnh nhân của tôi",
        pageDescriptionTemplate:
          "{name}, bạn có quyền truy cập an toàn vào dữ liệu sức khỏe của những bệnh nhân đã mời bạn. Bạn có thể xem hồ sơ sức khỏe và trao đổi qua tin nhắn bảo mật.",
        empty: {
          title: "Chưa có bệnh nhân",
          description:
            "Chờ bệnh nhân mời bạn vào nhóm hỗ trợ. Khi họ chấp nhận, bạn sẽ thấy họ ở đây.",
        },
        active: {
          title: "Bệnh nhân đang theo dõi ({count})",
          description:
            "Bạn có quyền truy cập dữ liệu sức khỏe và tin nhắn của những bệnh nhân này.",
        },
        pending: {
          title: "Lời mời đang chờ ({count})",
          description:
            "Những bệnh nhân này đã mời bạn nhưng bạn chưa chấp nhận.",
        },
        card: {
          relationshipPrefix: "Mối quan hệ: {relationship}",
          status: {
            pending: "Đang chờ",
            accepted: "Đã chấp nhận",
            revoked: "Đã thu hồi",
          },
          meta: { invited: "Đã mời {time}", accepted: "Đã chấp nhận {time}" },
          actions: {
            message: "Nhắn tin",
            acceptInvitation: "Chấp nhận lời mời",
          },
          pending: "đang chờ",
        },
      },
      timeline: {
        breadcrumb: "Dòng thời gian",
        pageTitle: "Dòng thời gian sức khỏe",
        pageDescription:
          "Chế độ xem theo trình tự thời gian về hành trình sức khỏe của bạn, bao gồm các sự kiện chính, tài liệu và các mốc quan trọng.",
        filters: {
          label: "Lọc sự kiện",
          placeholder: "Lọc theo loại sự kiện",
          allEvents: "Tất cả sự kiện",
        },
        views: { enhanced: "Chế độ Nâng cao", classic: "Chế độ Cổ điển" },
        showingCount: "Đang hiển thị {filtered} trên {total} sự kiện.",
        actions: { print: "In Dòng thời gian", exportCsv: "Xuất CSV" },
        empty:
          "Không có sự kiện nào phù hợp với bộ lọc này. Dòng thời gian sẽ tự động cập nhật khi bạn thêm tài liệu và thông tin sức khỏe khác.",
        group: { unscheduled: "Chưa lên lịch" },
        event: { sourceLinked: "Nguồn: Tài liệu liên kết" },
        csv: {
          headers: {
            date: "Ngày",
            type: "Loại",
            title: "Tiêu đề",
            description: "Mô tả",
            documentId: "ID Tài liệu",
          },
        },
      },
      selfReports: {
        breadcrumb: "Báo cáo tự thân",
        pageTitle: "Ghi chú tự báo cáo",
        pageDescription:
          "Triệu chứng hàng ngày, cập nhật sức khỏe và ghi chú cá nhân.",
        filter: {
          label: "Lọc báo cáo",
          placeholder: "Lọc theo danh mục",
          all: "Tất cả danh mục",
        },
        empty:
          "Không có báo cáo nào cho bộ lọc này. Thêm ghi chú mới để cập nhật cho trợ lý.",
        list: { symptom: "Triệu chứng: {value}", severity: "Mức độ: {value}" },
        dialog: {
          trigger: "Thêm ghi chú",
          title: "Thêm báo cáo tự thân",
          description:
            "Ghi lại cập nhật nhanh để trợ lý và nhóm chăm sóc có thể theo dõi xu hướng giữa các lần khám.",
          form: {
            categoryLabel: "Danh mục",
            categoryPlaceholder: "ví dụ: triệu chứng, tâm trạng",
            categorySuggestionsLabel: "Danh mục gợi ý",
            categorySuggestions: {
              symptom: "Triệu chứng",
              mood: "Tâm trạng",
              medication: "Thuốc",
              treatment: "Điều trị",
              sleep: "Giấc ngủ",
              energy: "Năng lượng",
            },
            recordedLabel: "Ghi nhận lúc",
            symptomLabel: "Triệu chứng (tùy chọn)",
            symptomPlaceholder: "Có gì thay đổi?",
            severityLabel: "Mức độ",
            severityPlaceholder: "Chọn mức độ",
            notesLabel: "Ghi chú",
            notesPlaceholder:
              "Chia sẻ những gì bạn nhận thấy, cảm giác của bạn hoặc bất cứ điều gì đáng lưu ý.",
            saveButton: "Lưu ghi chú",
            saving: "Đang lưu...",
            cancel: "Hủy",
          },
        },
        toasts: {
          saved: "Đã lưu báo cáo.",
          saveError: "Không thể lưu ghi chú. Vui lòng thử lại.",
          invalid: "Kiểm tra các trường được đánh dấu và thử lại.",
        },
      },
      trials: {
        breadcrumb: "Thử nghiệm lâm sàng",
        pageTitle: "Khám phá thử nghiệm lâm sàng",
        pageDescriptionTemplate:
          "{name}, các kết quả này kết hợp đề xuất từ Polaris với nghiên cứu chuyên sâu. Xem xét tính đủ điều kiện, áp dụng bộ lọc và tạo tóm tắt để chia sẻ một cách tự tin.",
        empty: {
          title: "Đang tìm kiếm thử nghiệm phù hợp",
          description:
            "Khi Polaris phân tích hồ sơ sức khỏe của bạn, các thử nghiệm lâm sàng tiềm năng phù hợp với hồ sơ độc nhất của bạn sẽ xuất hiện tại đây.",
          ctaLabel: "Quay lại tài liệu",
        },
        wizard: {
          eligibility: {
            title: "Đánh giá tính đủ điều kiện",
            description:
              "Xem lại các kết quả phù hợp nhất và kiểm tra mức độ tương thích với hồ sơ của bạn.",
          },
          filters: {
            title: "Lọc & Chọn lọc",
            description:
              "Sử dụng bộ lọc như địa điểm và giai đoạn thử nghiệm để thu hẹp danh sách.",
          },
          share: {
            title: "Chia sẻ tóm tắt",
            description:
              "Tạo bản tóm tắt có thể chia sẻ cho bác sĩ hoặc nhóm hỗ trợ của bạn.",
          },
        },
        hero: {
          title: "Trình hướng dẫn khám phá thử nghiệm",
          descriptionTemplate:
            "{name}, các kết quả này kết hợp đề xuất từ Polaris với nghiên cứu chuyên sâu. Xem xét tính đủ điều kiện, áp dụng bộ lọc và tạo tóm tắt để chia sẻ một cách tự tin.",
        },
        eligibility: {
          headerTitle: "Kết quả phù hợp nhất",
          headerDescriptionTemplate:
            "Polaris đã phân tích {total} thử nghiệm và làm nổi bật những kết quả phù hợp nhất dựa trên hồ sơ sức khỏe của bạn.",
          continueToFilters: "Tiếp tục đến bộ lọc",
          labels: {
            location: "Địa điểm",
            score: "Điểm số",
            matchedCriteria: "Tiêu chí phù hợp",
            noCriteria: "Không có tiêu chí được liệt kê",
            nextSteps: "Bước tiếp theo / Thiếu thông tin",
            nothingOutstanding: "Không có vấn đề tồn đọng",
            matchedOn: "Đã khớp {time}",
          },
          infoTitle: "Cách Polaris chấm điểm",
          infoDescription:
            "Hệ thống chấm điểm dựa trên chỉ số sinh học, giai đoạn bệnh, các liệu pháp trước đây và địa điểm. Các thử nghiệm có điểm cao thường rất phù hợp và có thể chỉ cần thêm vài chi tiết để xác nhận đủ điều kiện.",
          badge: {
            recommendation: "Đề xuất từ Polaris",
            research: "Nghiên cứu chuyên sâu",
          },
          statusUnknown: "Trạng thái không xác định",
        },
        filters: {
          headerTitle: "Lọc & Chọn lọc",
          subtextTemplate:
            "Đang hiển thị {shown} trên {total} kết quả. Chọn các thử nghiệm bạn muốn đưa vào bản tóm tắt chia sẻ.",
          actions: {
            selectAllFiltered: "Chọn tất cả",
            clearSelection: "Xóa lựa chọn",
            continueToShare: "Tiếp tục để chia sẻ",
          },
          groups: {
            location: "Địa điểm",
            decision: "Quyết định",
            status: "Trạng thái",
            all: "Tất cả",
          },
          card: {
            sourceRecommendation: "Đề xuất",
            sourceResearch: "Nghiên cứu sâu",
            statusUnknown: "Trạng thái không xác định",
            phasePrefix: "Giai đoạn {phase}",
            remote: "Từ xa",
            scoreLabel: "Điểm {score}",
            includeInSummary: "Đưa vào tóm tắt",
            selected: "Đã chọn",
            addToSummary: "Thêm vào tóm tắt",
          },
          empty:
            "Không có thử nghiệm nào phù hợp với bộ lọc hiện tại. Hãy thử mở rộng tiêu chí.",
        },
        share: {
          headerTitle: "Tóm tắt chia sẻ",
          headerDescription:
            "Chọn các thử nghiệm để làm nổi bật và tạo bản tóm tắt sẵn sàng sao chép cho nhóm hỗ trợ hoặc bác sĩ lâm sàng.",
          actions: {
            back: "Quay lại",
            preparing: "Đang chuẩn bị...",
            copySummary: "Sao chép tóm tắt ({count})",
          },
          info: {
            title: "Tại sao nên chia sẻ tóm tắt này?",
            description:
              "Bản tóm tắt này tập hợp các điểm nổi bật của thử nghiệm, điểm đủ điều kiện và chi tiết quan trọng để nhóm chăm sóc của bạn có thể hành động nhanh chóng. Bạn cũng có thể đưa tóm tắt này cho Trợ lý Polaris để được giúp đỡ về các bước tiếp theo.",
            openAssistant: "Mở không gian trợ lý",
          },
          selectedTrials: "Thử nghiệm đã chọn",
          adjustFilters:
            "Điều chỉnh bộ lọc để xem thêm thử nghiệm có thể đưa vào tóm tắt.",
          summaryPreview: "Xem trước tóm tắt",
          readyBadge: "Sẵn sàng chia sẻ",
          placeholder:
            "Chọn thử nghiệm và nhấn “Sao chép tóm tắt” để tạo nội dung chia sẻ.",
          toasts: {
            copied: "Đã sao chép tóm tắt vào bộ nhớ tạm.",
            readyTitle: "Tóm tắt đã sẵn sàng",
            readyDescription: "Sao chép thủ công từ bản xem trước bên dưới.",
            selectAtLeastOne: "Chọn ít nhất một thử nghiệm để bao gồm.",
          },
        },
        detailModal: {
          title: "Chi tiết thử nghiệm",
          viewOnCtGov: "Xem trên ClinicalTrials.gov",
          close: "Đóng",
          sections: {
            overview: "Tổng quan",
            eligibility: "Đánh giá tính đủ điều kiện",
            criteria: "Tiêu chí phù hợp",
            missingInfo: "Thông tin còn thiếu",
          },
          labels: {
            nctId: "Mã NCT",
            title: "Tiêu đề",
            status: "Trạng thái",
            phase: "Giai đoạn",
            location: "Địa điểm",
            sponsor: "Nhà tài trợ",
            decision: "Quyết định",
            rationale: "Lý do",
            matchLevel: "Mức độ phù hợp",
            score: "Điểm số",
            matchedOn: "Đã khớp vào",
            source: "Nguồn",
            none: "Không có",
            notSpecified: "Không xác định",
          },
        },
      },
      guidelines: {
        breadcrumb: "Phác đồ điều trị",
        pageTitle: "Phân tích phác đồ chuẩn",
        pageDescription:
          "Polaris đối chiếu kế hoạch điều trị của bạn với các hướng dẫn lâm sàng uy tín (như NCCN) để tạo ra bảng điểm hành động. Điều này giúp bạn hiểu rõ mức độ tuân thủ phác đồ và những điểm cần thảo luận thêm với bác sĩ.",
        empty: {
          title: "Sẵn sàng phân tích phác đồ",
          description:
            "Khi bạn thêm nhiều hồ sơ sức khỏe hơn, Polaris sẽ so sánh kế hoạch chăm sóc của bạn với các hướng dẫn lâm sàng đã được thiết lập và cho bạn thấy mức độ phù hợp.",
          cta: "Tải lên tài liệu",
        },
        header: {
          badgePending: "đang chờ phân tích",
          updated: "Cập nhật {time}",
          ringAverageLabel: "Mức độ phù hợp trung bình",
          ringAverageCaption: "Điểm trung bình: {avg}/100",
          aligned: "phù hợp",
          partial: "một phần",
          needsAttention: "cần chú ý",
        },
        howItWorks: {
          title: "Phân tích hoạt động như thế nào",
          description:
            "Chúng tôi so sánh các liệu pháp, chỉ số sinh học và kế hoạch theo dõi được ghi lại của bạn với lộ trình lâm sàng tiêu chuẩn cho tình trạng của bạn. Bảng điểm làm nổi bật những gì đang đi đúng hướng, những gì hoàn thành một phần và phần nào của hướng dẫn có thể cần thảo luận với bác sĩ.",
          badges: {
            nccn: "Tham chiếu NCCN",
            sourced: "Nguồn từ tài liệu",
            readyToShare: "Sẵn sàng chia sẻ",
          },
          actions: {
            askAssistant: "Hỏi trợ lý",
            askAssistantToastTitle: "Trợ lý đã sẵn sàng",
            askAssistantToastDesc:
              "Yêu cầu trợ lý đi sâu vào hướng dẫn nào và nó sẽ soạn thảo các điểm thảo luận.",
            reviewDocuments: "Xem lại tài liệu nguồn",
            restart: "Khởi động lại phân tích",
            restartPending: "Đang khởi động lại...",
            restartToastTitle: "Đã yêu cầu khởi động lại",
            restartToastDescription:
              "Chúng tôi đang xây dựng lại bảng điểm NCCN. Hãy làm mới trang sau một chút để xem kết quả cập nhật.",
            restartToastErrorTitle: "Khởi động lại thất bại",
            restartToastErrorDescription:
              "Không thể khởi động lại phân tích hướng dẫn. Vui lòng thử lại sau hoặc liên hệ hỗ trợ.",
          },
        },
        card: {
          alignmentLabel: "Mức độ phù hợp",
          updated: "Cập nhật {time}",
          sections: {
            summary: "Tóm tắt",
            recommendations: "Khuyến nghị",
            gaps: "Khoảng trống cần giải quyết",
            education: "Thông tin giáo dục",
          },
          statusPending: "trạng thái chờ",
          status: {
            analysisFailed: "Phân tích thất bại",
            initializing: "Đang khởi tạo...",
            loadingContext: "Đang tải ngữ cảnh bệnh nhân...",
            analyzingCompliance: "Đang phân tích tuân thủ...",
            pending: "Đang chờ xử lý...",
          },
          alignmentScore: "Điểm phù hợp: {score} / 100",
        },
      },
      marketplace: {
        breadcrumb: "Data marketplace",
        pageTitle: "Data contribution marketplace",
        pageDescriptionTemplate:
          "{name}, Polaris lets you opt into research on your terms. Review campaigns, control consent, and track payouts in one place.",
        empty: {
          title: "No contribution campaigns available",
          description:
            "You’ll see eligible research campaigns here once Polaris has enough structured data to match you.",
          cta: "Review documents",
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
            "Nightly automation compares cohort filters against your latest records. Review the matches below before granting consent.",
          empty:
            "No cohort matches yet. Upload new records or check back after the next refresh.",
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
            title: "Reward ledger",
            empty:
              "No payouts recorded yet. As batches reconcile, entries will appear here.",
            table: {
              amount: "Amount",
              type: "Type",
              status: "Status",
              notes: "Notes",
            },
          },
          exports: {
            title: "Transparency timeline",
            empty:
              "No exports have been performed yet. Once data is shared, you’ll see records with payment references.",
            table: {
              exported: "Exported",
              dataTypes: "Data types",
              records: "Records",
              paymentStatus: "Payment status",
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
        breadcrumb: "Biomarkers",
        pageTitle: "Biomarker Tracking",
        pageDescription:
          "Track your lab results over time, see how they compare to reference ranges, and get AI-powered alerts on important changes.",
        header: {
          showingTemplate:
            "Showing {biomarkers} biomarker(s) · {readings} total readings · {flagged} outside range",
          toggleAll: "Show all",
          toggleFlaggedOnly: "Outside Range Only",
        },
        empty:
          "No results for this filter. Add your first lab result to start tracking your trends.",
        table: {
          biomarker: "Biomarker",
          trend: "Trend",
          latestValue: "Latest value",
          referenceRange: "Reference range",
          date: "Date",
          status: "Status",
        },
        card: {
          readingsCount: "{count} reading(s)",
          trendAria: "Biomarker trend for {biomarker}",
          latestValue: "Latest value",
          referenceRange: "Reference range",
          date: "Date",
          status: "Status",
        },
        status: {
          noRange: "No Range Set",
          noRangeHelper: "Reference range not provided",
          above: "Above range",
          aboveHelper: "Target ≤ {max}",
          below: "Below range",
          belowHelper: "Target ≥ {min}",
          within: "Within range",
          withinHelper: "On target",
        },
        dialog: {
          trigger: "Add reading",
          title: "Add biomarker reading",
          description:
            "Log a new lab result to keep your trends up-to-date and get immediate feedback on how it compares to reference ranges.",
          form: {
            biomarkerLabel: "Biomarker",
            biomarkerPlaceholder: "e.g. CA-125",
            valueLabel: "Value",
            unitLabel: "Unit",
            unitPlaceholder: "mg/dL",
            refMinLabel: "Reference Range (Min)",
            refMaxLabel: "Reference Range (Max)",
            optionalPlaceholder: "Optional",
            observedLabel: "Observed on",
            saveButton: "Save reading",
            saving: "Saving...",
            cancel: "Cancel",
          },
        },
        toasts: {
          saved: "Biomarker reading saved.",
          saveError: "We couldn't save that biomarker reading. Try again.",
          invalid: "Please review the highlighted fields.",
        },
      },

      settings: {
        menu: {
          account: "Account",
          appearance: "Appearance",
          connections: "Connections",
          notifications: "Notifications",
          sessions: "Sessions",
          password: "Password",
        },
        pages: {
          account: {
            title: "Account",
            avatar: "Avatar",
            clickToChange: "Click avatar to change profile picture.",
            nameEmail: "Name & Email address",
            currentSignIn: "Current sign in",
            signedInAs: "You are signed in as {email}",
            deleteAccount: "Delete account",
            deleteDescription: "Permanently delete your account.",
          },
          appearance: {
            title: "Appearance",
            description:
              "Customize the appearance of the app. Automatically switch between day and night themes.",
          },
          connections: {
            title: "Connections",
            description:
              "You can connect your account to third-party services below.",
          },
          notifications: {
            title: "Notifications",
            description:
              "Choose how Polaris should remind you about care updates.",
            form: {
              cardTitle: "Reminder preferences",
              cardDescription:
                "Configure cadence, delivery channels, and reminder times.",
              enableLabel: "Enable reminders",
              enableDescription:
                "Reminders include daily digests of documents, AI summaries, and trial matches.",
              cadenceLabel: "Cadence",
              sendTimeLabel: "Reminder time (UTC)",
              timezoneLabel: "Timezone",
              timezoneFootnote:
                "Timezone selection is stored for future localisation.",
              channelsLabel: "Delivery channels",
              cadenceOptions: {
                daily: "Daily",
                weekly: "Weekly",
                monthly: "Monthly",
              },
              channelNames: { email: "Email", sms: "SMS", push: "Push" },
              save: "Save preferences",
              saving: "Saving...",
            },
            upcoming: {
              title: "Upcoming schedule",
              description: "Track the next planned send and recent deliveries.",
              nextReminder: "Next reminder",
              disabled: "Reminders are currently disabled.",
              recentTitle: "Recent deliveries",
              recentEmpty: "No reminder deliveries recorded yet.",
            },
          },
          email: {
            title: "Email Notifications",
            description:
              "Manage your email notification preferences and subscription.",
            cardTitle: "Email Settings",
            cardDescription:
              "Configure how and when you receive email notifications.",
            save: "Save Preferences",
            saving: "Saving...",
            enableLabel: "Enable Email Notifications",
            enableDescription: "Receive email notifications from Polaris",
            frequencyLabel: "Notification Frequency",
            frequencyHelp: "Choose how often you want to receive notifications",
            digestTimeLabel: "Digest Time",
            digestTimeHelp: "What time would you like to receive your digest?",
            categoriesLabel: "Notification Categories",
            categoriesDescription:
              "Choose which types of notifications you want to receive.",
            frequencyOptions: {
              instant: "Immediate",
              daily: "Daily",
              weekly: "Weekly",
              never: "Never",
            },
            categories: {
              appointments: {
                name: "Appointments",
                description:
                  "Receive notifications about upcoming appointments",
              },
              documents: {
                name: "Documents",
                description: "Get notified when new documents are uploaded",
              },
              messages: {
                name: "Messages",
                description: "Alerts for new messages from your care team",
              },
              biomarkers: {
                name: "Biomarkers",
                description: "Notifications for biomarker results and alerts",
              },
              tasks: {
                name: "Tasks & Reminders",
                description: "Reminders for tasks and due dates",
              },
              system: {
                name: "System Notifications",
                description:
                  "Important system updates and account notifications",
              },
              marketing: {
                name: "Marketing & Updates",
                description: "Product updates, tips, and newsletters",
              },
            },
          },
          password: {
            title: "Password",
            changeTitle: "Change your password",
            changeDescription:
              "If you have already set your password, you can update it here. If you have forgotten your password, please reset it below.",
            resetTitle: "Reset your password",
            resetDescription:
              "If you have forgotten your password, you can reset it here. Alternatively, if have signed up via Github / Google and more, you can set your password here too.",
            resetCta: "Reset password ↗",
          },
          sessions: {
            title: "Sessions",
            description:
              "If necessary, you can sign out of all other browser sessions. Some of your recent sessions are listed below, but this list may not be complete. If you think your account has been compromised, you should also update your password.",
          },
        },
      },
    },
  },
  ar: {
    languageName: "العربية",
    common: {
      home: "الرئيسية",
      actions: {
        signIn: "تسجيل الدخول",
        signUp: "إنشاء حساب",
        getStarted: "ابدأ مجانًا",
        startFreeToday: "ابدأ مجانًا اليوم",
        seeHowItWorks: "كيف يعمل",
      },
      languageSwitcher: {
        label: "اللغة",
        placeholder: "اختر لغة",
      },
      passwordField: {
        show: "إظهار كلمة المرور",
        hide: "إخفاء كلمة المرور",
      },
    },
    landing: {
      hero: {
        badge: "إرشادات من خلال الأبحاث والتجارب السريرية",
        title: "تنقل في رحلتك الصحية بثقة",
        highlight: "رحلتك، قراراتك، دعمنا",
        description:
          "بولاريس هنا لدعمك أنت وأحبائك. تقدم منظومة الذكاء الاصطناعي المتعاطفة لدينا رؤى واضحة وشخصية، مما يمكّنك من اتخاذ قرارات مستنيرة وواثقة بشأن صحتك، في كل خطوة على الطريق.",
        primaryCta: "ابدأ رحلتk",
        secondaryCta: "تعرف على كيفية مساعدتنا",
        trustBadges: [
          "البدء مجاني دائمًا",
          "لا حاجة لبطاقة ائتمان",
          "خصوصيتك هي أولويتنا القصوى",
        ],
      },
      patients: {
        badge: "للمرضى والعائلات",
        heading: "اكتشاف خيارات علاج أفضل معًا.",
        description:
          "من خلال الجمع بين تحليل الذكاء الاصطناعي المتقدم ودفء شبكة الدعم الخاصة بك، فإن بولاريس هو شريكك من فهم التشخيص إلى استكشاف التجارب السريرية التي تجلب أملًا جديدًا.",
        cta: "ابدأ رحلة المريض الخاصة بك",
        features: {
          aiCompanion: {
            title: "رفيقك الصحي الشخصي بالذكاء الاصطناعي",
            description:
              "رفيقك في الذكاء الاصطناعي موجود هنا للاستماع وفهم قصة صحتك الكاملة. يساعد في توضيح الأبحاث وشرح نتائج الاختبارات وإعدادك للمواعيد وإرشادك بلطف نحو خيارات العلاج الشخصية والتجارب السريرية.",
          },
          supportTeam: {
            title: "دائرة دعمك، قريبة دائمًا",
            description:
              "أنت لست وحدك أبدًا في هذه الرحلة. قم بدعوة العائلة والأصدقاء بسهولة لمساعدتك في إدارة المواعيد وتتبع تقدمك واتخاذ القرارات المهمة معك معًا.",
          },
          documentHub: {
            title: "مركز المستندات الآمن الخاص بك",
            description:
              "مكان آمن وبسيط لتحميل وتنظيم ومشاركة مستنداتك الطبية. من نتائج المختبر إلى تقارير التصوير، يتم تنظيم كل شيء ويمكن الوصول إليه متى احتجت إليه.",
          },
        },
      },
      caregivers: {
        badge: "لفريق الدعم الخاص بك",
        heading: "ادعم من تحب بوضوح وثقة.",
        description:
          "سواء كنت فردًا من العائلة أو صديقًا أو مقدم رعاية محترفًا، يوفر بولاريس الأدوات والرؤى التي تحتاجها لتقديم أفضل دعم ممكن.",
        cta: "انضم إلى فريق الدعم",
        features: {
          monitor: {
            title: "نظرة واضحة على رحلتهم",
            description:
              "تُظهر لك لوحة معلومات واحدة مشتركة حالة كل مريض دعاك، حتى تتمكن من البقاء على اطلاع في لمحة دون الحاجة إلى الاتصال أو إرسال رسالة نصية.",
          },
          coordinate: {
            title: "تنسيق رعاية سلس",
            description:
              "تواصل بشكل مباشر وآمن مع المرضى. احصل على تحديثات في الوقت الفعلي حول الأعراض والأدوية والمواعيد، كل ذلك في مكان واحد.",
          },
          assistant: {
            title: "مساعد ذكاء اصطناعي لفريقك",
            description:
              "احصل على رؤى تعتمد على البيانات وتحليل الاتجاهات للتحضير لزيارات الطبيب. اشعر بالثقة مع العلم بالأسئلة التي يجب طرحها وكيفية دعمهم على أفضل وجه.",
          },
        },
      },
      howItWorks: {
        heading: "البدء بسيط",
        description:
          "لا حاجة إلى إعداد أو تدريب معقد. فقط بضع خطوات سهلة لبدء تنسيق الرعاية.",
        steps: {
          create: {
            step: "1",
            title: "أنشئ حسابك",
            description:
              "التسجيل كمريض أو عضو في فريق الدعم سريع وسهل - يستغرق أقل من دقيقتين.",
          },
          connect: {
            step: "2",
            title: "เชื่อมต่อแวดวงการดูแลของคุณ",
            description:
              "يمكن للمرضى دعوة العائلة أو الأصدقاء أو مقدمي الرعاية للانضمام إلى دائرتهم. يقبل أعضاء فريق الدعم ببساطة الدعوة للاتصال.",
          },
          manage: {
            step: "3",
            title: "إدارة رحلتك الصحية معًا",
            description:
              "ابدأ في تحميل المستندات وتتبع الأعراض والمراسلة الآمنة وتلقي رؤى مفيدة مدعومة بالذكاء الاصطناعي.",
          },
        },
      },
      testimonials: {
        heading: "قصص حقيقية عن الأمل والتمكين",
        description:
          "استمع إلى المرضى والعائلات الذين وجدوا مسارات جديدة للمضي قدمًا مع بولاريس.",
        list: {
          sarah: {
            quote:
              "وجد بولاريس تجربة سريرية لم أكن لأكتشفها بمفردي أبدًا. ساعدني الذكاء الاصطناعي على فهم كيف يمكن أن يساعد وضعي المحدد، وكانت عائلتي هناك لدعم قراري. لقد جلب لنا الكثير من الأمل.",
            author: "سارة م.",
            role: "مريض",
          },
          david: {
            quote:
              "كشف تحليل الذكاء الاصطناعي عن نهج علاجي جديد لم يفكر فيه طبيب والدتي. أحضرنا المعلومات إلى موعدها التالي، وأدى ذلك إلى تغيير إيجابي في خطة علاجها.",
            author: "ديفيد ل.",
            role: "ابن وداعم",
          },
          jennifer: {
            quote:
              "يقدم بولاريس كل أسبوع أحدث الأبحاث ذات الصلة بحالة والدي. نشعر بمزيد من القوة مع العلم أننا لا نفوت الخيارات التي قد تغير حياتنا. تبقينا لوحة المعلومات جميعًا على نفس الصفحة.",
            author: "جينيفر ك.",
            role: "ابنة ومنسقة رعاية",
          },
        },
      },
      cta: {
        heading: "ابدأ رحلتك نحو خيارات علاج أفضل اليوم.",
        description:
          "انضم إلى مجتمع من المرضى يجدون أملًا جديدًا من خلال الأبحاث المدعومة بالذكاء الاصطناعي ومطابقة التجارب السريرية، كل ذلك بينما تكون محاطًا بحب ودعم العائلة والأصدقاء.",
        primaryCta: "ابدأ رحلتك مجانًا",
        secondaryCta: "تسجيل الدخول إلى حسابك",
        footnote: "البدء مجاني • لا حاجة لبطاقة ائتمان • أنت المتحكم",
      },
      footer: {
        description:
          "مساعدتك أنت وأحبائك على التنقل في طريق menujuสุขภาพที่ดีขึ้นด้วย AI ที่มีความเห็นอกเห็นใจและการสนับสนุนจากชุมชน.",
        product: {
          title: "المنتج",
          links: {
            patients: "للمرضى والعائلات",
            support: "لفرق الدعم",
            features: "الميزات",
            pricing: "التسعير",
          },
        },
        company: {
          title: "الشركة",
          links: {
            about: "معلومات عنا",
            privacy: "سياسة الخصوصية",
            terms: "شروط الخدمة",
            security: "الأمان",
          },
        },
        support: {
          title: "الدعم",
          links: {
            docs: "التوثيق",
            help: "مركز المساعدة",
            contact: "اتصل بنا",
          },
        },
        legal:
          "© {year} {app}. كل الحقوق محفوظة. هذه الخدمة مخصصة لأغراض إعلامية فقط وليست بديلاً عن المشورة الطبية المتخصصة أو التشخيص أو العلاج. اطلب دائمًا مشورة طبيبك أو غيره من مقدمي الرعاية الصحية المؤهلين بشأن أي أسئلة قد تكون لديك بشأن حالة طبية.",
      },
    },
    auth: {
      common: {
        emailLabel: "البريد الإلكتروني",
        passwordLabel: "كلمة المرور",
        nameLabel: "الاسم الكامل",
        newPasswordLabel: "كلمة المرور الجديدة",
        confirmPasswordLabel: "تأكيد كلمة المرور الجديدة",
        emailPlaceholder: "your.email@example.com",
        passwordPlaceholder: "أدخل كلمة المرور الخاصة بك",
        namePlaceholder: "أدخل اسمك الكامل",
        forgotPasswordLink: "هل نسيت كلمة المرور؟",
        backToSignIn: "العودة إلى تسجيل الدخول",
        orContinue: "أو المتابعة عبر",
        socialLoginWith: "متابعة باستخدام {provider}",
        sessionExpired:
          "لأمانك، انتهت صلاحية جلستك. يرجى تسجيل الدخول مرة أخرى للمتابعة.",
      },
      signIn: {
        title: "مرحبًا بعودتك",
        description: "سجل الدخول إلى حسابك لمواصلة رحلتك.",
        button: "تسجيل الدخول",
        buttonLoading: "جارٍ تسجيل الدخول...",
        noAccount: "ليس لديك حساب؟",
        noAccountCta: "أنشئ واحدًا الآن",
      },
      signUp: {
        title: "أنشئ حسابك",
        description:
          "انضم إلى مجتمعنا للحصول على رؤى صحية ودعم شخصي. البدء مجاني.",
        roleLegend: "كيف تنضم إلينا اليوم؟",
        roleHelper:
          "يساعدنا هذا في تخصيص تجربتك. يشمل 'فريق الدعم' العائلة والأصدقاء وأي شخص يساعد في الرعاية.",
        roles: {
          patient: {
            label: "أنا مريض أو فرد من العائلة",
            description: "أنا أتصفح رحلة صحية لنفسي أو لأحد أفراد أسرتي.",
          },
          caregiver_support: {
            label: "أنا عضو في فريق دعم",
            description: "أنا أساعد شخصًا ما من خلال تقديم الرعاية والدعم.",
          },
        },
        button: "إنشاء حساب",
        buttonLoading: "جارٍ إنشاء الحساب...",
        terms: {
          template:
            "من خلال المتابعة، فإنك توافق على {terms} و {privacy} الخاصة بنا.",
          agreement:
            "لقد قرأت ووافقت على {terms} و {privacy}، وأقر بـ {medicalDisclaimer}.",
          termsLabel: "شروط الخدمة",
          privacyLabel: "سياسة الخصوصية",
          medicalDisclaimerLabel: "إخلاء المسؤولية الطبية",
        },
        hasAccount: "هل لديك حساب بالفعل؟",
        hasAccountCta: "تسجيل الدخول هنا",
      },
      forgotPassword: {
        title: "هل نسيت كلمة المرور؟",
        description:
          "لا مشكلة. أدخل عنوان بريدك الإلكتروني أدناه وسنرسل لك رابطًا لإعادة تعيينه.",
        placeholder: "أدخل عنوان بريدك الإلكتروني",
        button: "إرسال رابط إعادة التعيين",
        buttonLoading: "جارٍ الإرسال...",
      },
      resetPassword: {
        title: "تعيين كلمة مرور جديدة",
        description:
          "أنشئ كلمة مرور جديدة وقوية لحسابك. يجب أن تتكون من 8 أحرف على الأقل.",
        button: "إعادة تعيين كلمة المرور",
        buttonLoading: "جارٍ إعادة التعيين...",
      },
      completeProfile: {
        titleTemplate: "مرحبًا بك، {name}! لنقم بإعداد ملفك الشخصي.",
        description:
          "ستساعدنا بعض التفاصيل الإضافية على تخصيص تجربتك وربطك بالموارد المناسبة.",
        roleLegend: "ما هو دورك الأساسي؟",
        roleHelper:
          "يساعدنا هذا على فهم كيفية استخدامك لـ Polaris. يمكنك دائمًا تغيير هذا لاحقًا.",
        button: "إكمال الملف الشخصي",
        buttonLoading: "جارٍ الحفظ...",
      },
    },
    notFound: {
      message: "عفوًا! لا يمكننا العثور على تلك الصفحة.",
      detail:
        "يبدو أن الصفحة التي تبحث عنها غير موجودة أو ربما تم نقلها. دعنا نعيدك إلى المسار الصحيح.",
    },
    todos: {
      title: "المهام",
      addTask: "إضافة مهمة",
      createTaskTitle: "إنشاء مهمة جديدة",
      createTaskDescription:
        "أضف مهمة جديدة مع التفاصيل والأولوية وتاريخ الاستحقاق.",
      noTasksFound: "لم يتم العثور على مهام",
      noTasksFoundDetail: "حاول تعديل عوامل التصفية أو إنشاء مهمة جديدة.",
      filters: {
        allTasks: "كل المهام",
        overdue: "متأخرة",
        dueToday: "تستحق اليوم",
        thisWeek: "هذا الاسبوع",
        completed: "مكتملة",
        allPriorities: "كل الأولويات",
        urgent: "عاجل",
        high: "عالية",
        normal: "عادية",
        low: "منخفضة",
        allCategories: "كل الفئات",
        medication: "الدواء",
        appointment: "موعد",
        exercise: "تمرين",
        diet: "حمية",
        labWork: "تحاليل مخبرية",
        other: "أخرى",
      },
      form: {
        taskTitle: "عنوان المهمة",
        taskTitlePlaceholder: "أدخل وصف المهمة",
        priority: "الأولوية",
        selectPriority: "اختر الأولوية",
        category: "الفئة",
        selectCategory: "اختر الفئة",
        dueDate: "تاريخ الاستحقاق (اختياري)",
        notes: "ملاحظات (اختياري)",
        notesPlaceholder: "أضف تفاصيل أو تعليمات إضافية",
        addTask: "إضافة مهمة",
        addingTask: "جارٍ الإضافة...",
      },
      item: {
        overdueBy: "متأخرة بـ",
        due: "تستحق",
      },
    },
    userNav: {
      homePage: "الصفحة الرئيسية",
      accountSettings: "إعدادات الحساب",
      adminPanel: "لوحة الإدارة",
      logout: "تسجيل الخروج",
    },
    dashboard: {
      title: "لوحة التحكم",
      uploadDocument: "تحميل مستند",
      reviewTimeline: "مراجعة الخط الزمني",
      inviteSupportTeam: "دعوة عضو فريق الدعم",
      getSecondOpinion: "الحصول على رأي ثان",
      greeting: "مرحباً، {preferredName}!",
      deepSearch: deepSearchAr,
      overview: {
        title: "لوحة التحكم الخاصة بك",
        breadcrumb: "نظرة عامة",
        welcomeBack: "مرحباً بعودتك",
        healthSummary: "إليك ملخص صحتك الحالي.",
        pendingReviews: "المراجعات المعلقة",
        document: "مستند",
        documents: "مستندات",
        upcomingEvents: "الأحداث القادمة",
        none: "لا يوجد",
        assistantStatus: "حالة المساعد",
        ready: "جاهز",
        wakingUp: "يستيقظ",
        totalDocuments: "إجمالي المستندات",
        timelineEventsTracked: "أحداث الخط الزمني المتعقبة",
        biomarkersTracked: "المؤشرات الحيوية المتعقبة",
        selfReportsThisWeek: "التقارير الذاتية هذا الأسبوع",
        latestDocuments: "أحدث المستندات",
        latestDocumentsDescription: "المستندات التي أضفتها مؤخراً وحالتها.",
        buildYourHealthRecord: "أنشئ سجلك الصحي",
        buildYourHealthRecordDescription:
          "ابدأ بتحميل سجلك الطبي الأول. سيقوم Polaris بتنظيمه تلقائياً وإنشاء ملخصات وإدخالات للخط الزمني لك.",
        uploadDocumentAction: "تحميل مستند",
        autoExtractTip:
          "يقوم Polaris باستخراج التشخيصات والأدوية والمؤشرات الحيوية تلقائياً بحيث تظهر عبر المحور في غضون ثوانٍ.",
        untitledDocument: "مستند بدون عنوان",
        uploaded: "تم التحميل",
        recentTimelineEvents: "أحداث الخط الزمني الأخيرة",
        recentTimelineEventsDescription:
          "المعالم والأنشطة الرئيسية من رحلتك الصحية.",
        timelineStartsHere: "يبدأ خطك الزمني الصحي من هنا",
        timelineStartsHereDescription:
          "عند إضافة المستندات، ستظهر المعالم الرئيسية تلقائياً. يمكنك أيضاً إضافة الأحداث الخاصة بك، مثل المواعيد أو العلاجات.",
        openTimeline: "افتح الخط الزمني",
        visitBrief: "هل تحتاج إلى ملخص زيارة؟",
        visitBriefDescription:
          "ابدأ إدخالاً في الخط الزمني لإنشاء ملخص قابل للطباعة لموعدك التالي.",
        createTimelineEntry: "إنشاء إدخال في الخط الزمني",
        biomarkerHighlights: "أبرز المؤشرات الحيوية",
        biomarkerHighlightsDescription:
          "أحدث نتائج المختبر الخاصة بك والرؤى المدعومة بالذكاء الاصطناعي.",
        trackedBiomarker: "مؤشر حيوي متعقب",
        trackedBiomarkers: "مؤشرات حيوية متعقبة",
        flaggedValue: "قيمة معلمة",
        flaggedValues: "قيم معلمة",
        trackFirstBiomarker: "تتبع أول مؤشر حيوي لك",
        trackFirstBiomarkerDescription:
          "سجل نتيجة مختبر حديثة لتتبع الاتجاهات والحصول على تنبيهات مدعومة بالذكاء الاصطناعي بشأن التغييرات المهمة.",
        logBiomarker: "تسجيل مؤشر حيوي",
        baselineLabsTip:
          "أحضر نتائج المختبر الأساسية من آخر 90 يوماً - سيسلط Polaris الضوء على القيم خارج النطاق على الفور.",
        observed: "لوحظ",
        range: "نطاق",
        selfReportedNotes: "ملاحظات مبلغ عنها ذاتياً",
        selfReportedNotesDescription: "إدخالات الأعراض والملاحظات الأخيرة.",
        entryLogged: "تم تسجيل الإدخال",
        entriesLogged: "تم تسجيل الإدخالات",
        categoryTracked: "فئة متعقبة",
        categoriesTracked: "فئات متعقبة",
        highSeverityNote: "ملاحظة ذات أهمية عالية",
        highSeverityNotes: "ملاحظات ذات أهمية عالية",
        captureHowYouFeel: "سجل شعورك",
        captureHowYouFeelDescription:
          "تساعد الملاحظات اليومية القصيرة فريق الرعاية الخاص بك على معرفة ما ينجح. ابدأ بالأعراض أو الحالة المزاجية أو آثار الأدوية.",
        addSelfReport: "إضافة تقرير ذاتي",
        sharingPatternTip:
          "هل تشارك نمطاً مع فريق الدعم الخاص بك؟ ضع علامة على ملاحظتك حتى يتلقوا التحديث في إحاطتهم.",
        symptom: "عرض:",
        unableToLoadDashboard: "تعذر تحميل لوحة التحكم",
        unableToLoadDashboardDescription:
          "يرجى تحديث الصفحة أو المحاولة مرة أخرى في غضون لحظات قليلة.",
      },
      caregiver: {
        title: "لوحة تحكم فريق الدعم",
        breadcrumb: "نظرة عامة",
        welcomeBack: "مرحباً بعودتك، {name}!",
        supportingPatient: "أنت تدعم {count} مريض.",
        supportingPatients: "أنت تدعم {count} مرضى.",
        description:
          "هذا هو مكانك لإدارة الدعوات ومراجعة التحديثات والتواصل بأمان.",
        activePatients: "المرضى النشطون",
        secureAccess: "لديك وصول آمن",
        pendingInvitations: "الدعوات المعلقة",
        waitingResponse: "في انتظار ردك",
        unreadThreads: "المواضيع غير المقروءة",
        newMessages: "رسائل جديدة للمراجعة",
        activePatientsCount: "المرضى النشطون ({count})",
        secureAccessDescription: "لديك وصول آمن إلى المرضى التاليين.",
        readyToSupport: "جاهز للدعم",
        readyToSupportDescription:
          "بمجرد قبول المريض لدعوتك للانضمام إلى فريق الرعاية الخاص به، سيظهر هنا.",
        pendingInvitationsCount: "الدعوات المعلقة ({count})",
        acceptInvitations: "اقبل هذه الدعوات لبدء التعاون في رحلتهم الصحية.",
        allCaughtUp: "تمت المتابعة بالكامل",
        noPendingInvitations: "ليس لديك دعوات معلقة في الوقت الحالي.",
        relationship: "العلاقة:",
        unreadMessages: "رسائل غير مقروءة",
        upToDate: "محدث",
        joined: "انضم",
        invited: "مدعو",
        viewMessages: "عرض الرسائل",
        manageAccess: "إدارة الوصول",
        invitationPending: "الدعوة معلقة",
        reviewInvitation: "مراجعة الدعوة",
        justNow: "الآن",
      },
      documents: {
        title: "مركز المستندات",
        breadcrumb: "المستندات",
        pageTitle: "مركز المستندات الخاص بك",
        pageDescription:
          "هذا هو مكانك المركزي لجميع السجلات الصحية. تتبع حالتها واطلع على الرؤى المدعومة بالذكاء الاصطناعي عند إنشائها.",
        detail: {
          metaTitle: "مستند",
          metaTitleDocument: "المستندات",
          breadcrumb: "المستندات",
          breadcrumbDocument: "تفاصيل المستند",
          backToDocuments: "العودة إلى المستندات",
          document: "مستند",
          documentDetail: "تفاصيل المستند",
          uploaded: "تم التحميل",
          source: "المصدر",
          assistantQuickTake: "نظرة سريعة من المساعد",
          notSummarized:
            "لم يتم تلخيص هذا المستند بعد. أعد محاولة الاستيعاب لإنشاء عرض سردي.",
          tokensProcessed: "تمت معالجة {count} رمز",
          highlightedFindings: "النتائج المميزة",
          fullText: "النص الكامل",
          clinicalNotes: "ملاحظات سريرية",
          original: "الأصلي",
          inlineViewer: "عارض مضمن",
          structuredTextNotAvailable:
            "النص المهيكل غير متوفر لهذا المستند بعد. أعد محاولة الاستيعاب بمجرد اكتمال التعرف الضوئي على الحروف.",
          reviewTab: "مراجعة",
          reviewInstructions:
            "حرّر ملخص Markdown أدناه. ستستبدل التغييرات مخرجات Gemini الظاهرة في تبويب النص الكامل.",
          reviewPlaceholder:
            "أضف نسخة Markdown المنسقة التي تريد أن يقرأها المرضى والمساعد.",
          markAsReviewed: "وضع علامة تمت المراجعة",
          reviewOptionalLabel: "خطوة اختيارية",
          notReviewedYet: "لم تتم المراجعة بعد.",
          reviewStatusNotReviewed: "غير مُراجع",
          reviewedByCareTeam: "مراجع من فريق الرعاية",
          reprocessWithGemini: "إعادة المعالجة عبر Gemini",
          reprocessing: "جارٍ إعادة المعالجة…",
          extractionDetails: "تفاصيل الاستخراج",
          extractionModelLabel: "النموذج",
          extractionLatencyLabel: "زمن الاستجابة",
          extractionFileSizeLabel: "حجم الملف",
          extractionStrategyLabel: "الاستراتيجية",
          extractionReviewedLabel: "المراجعة",
          manualReviewLabel: "مراجعة يدوية",
          geminiPdfLabel: "Gemini PDF",
          geminiImageLabel: "صورة Gemini",
          downloadOriginal: "تنزيل الأصلي",
          addNotePlaceholder: "أضف ملاحظة أو ملاحظة...",
          contextOptional: "السياق (اختياري)",
          useSelectedText: "استخدام النص المحدد",
          pasteExcerptPlaceholder:
            "الصق مقتطفًا ذا صلة أو دع Polaris يلتقط تمييزًا.",
          maxCharacters: "500 حرف كحد أقصى. يتم حفظ التحديد مع ملاحظتك.",
          saving: "جارٍ الحفظ...",
          saveNote: "حفظ الملاحظة",
          notesAndHighlights: "الملاحظات والإبرازات",
          noAnnotations:
            "لا توجد تعليقات توضيحية حتى الآن. التقط الوجبات السريعة أو الأسئلة لمناقشتها مع فريق الرعاية الخاص بك.",
          added: "تمت الإضافة",
          documentMetadata: "البيانات الوصفية للمستند",
          operationalDetails: "التفاصيل التشغيلية والتتبع.",
          priority: "أولوية",
          version: "v{version}",
          uploadedLabel: "تم التحميل",
          checksum: "المجموع الاختباري",
          lastUpdate: "آخر تحديث",
          archived: "مؤرشف",
          downloadOriginalButton: "تنزيل الأصلي",
          openInNewTab: "فتح في علامة تبويب جديدة",
          documentDetails: "تفاصيل المستند",
          titleLabel: "العنوان",
          titlePlaceholder: "على سبيل المثال تقرير التصوير بالرنين المغناطيسي",
          documentTypeLabel: "نوع المستند",
          documentTypePlaceholder: "نتيجة مختبر، تصوير، إحالة...",
          saveChanges: "حفظ التغييرات",
          retryIngestion: "إعادة محاولة الاستيعاب",
          jobStatus: {
            completed: "مكتمل",
            failed: "فشل",
            canceled: "ملغى",
            needsManualReview: "يحتاج إلى مراجعة يدوية",
            queued: "في قائمة الانتظار",
            processing: "جارٍ المعالجة...",
            contentIngestion: "جارٍ استيعاب المحتوى...",
            geminiExtraction: "جارٍ استخراج Gemini...",
            structuredExtraction: "جارٍ الاستخراج المهيكل...",
            entityPersistence: "جارٍ استمرار الكيان...",
          },
          requeuing: "إعادة الانتظار...",
          retryIngestionDescription:
            "يعيد إرسال هذا المستند إلى قائمة انتظار الاستيعاب. استخدمه إذا كان عالقًا في المعالجة أو فشل مؤخرًا.",
          returnToStandardPriority: "العودة إلى الأولوية القياسية",
          escalateToHighPriority: "تصعيد إلى أولوية عالية",
          standardPriorityDescription:
            "الأولوية القياسية توجه المستند عبر قائمة انتظار الدُفعات المعتادة.",
          highPriorityDescription:
            "الأولوية العالية تنقل المستند إلى قائمة الانتظar المعجلة.",
          updating: "جارٍ التحديث...",
          dangerZone: "منطقة الخطر",
          dangerZoneDescription:
            "يؤدي الحذف إلى إزالة هذا المستند والرؤى المرتبطة به.",
          deleteDocument: "حذف المستند",
          deleteDocumentTitle: "هل تريد حذف هذا المستند؟",
          deleteDocumentDescription:
            "لا يمكن التراجع عن هذا الإجراء. سيتم حذف الملف الأصلي والتعليقات التوضيحية ورؤى الذكاء الاصطناعي.",
          cancel: "إلغاء",
          delete: "حذف",
          deleting: "جارٍ الحذف...",
          aiInsight: "رؤية الذكاء الاصطناعي",
          summariesGenerated: "ملخصات تم إنشاؤها من محتويات المستند المخصبة.",
          notProcessed: "لم تتم معالجة هذا المستند بواسطة المساعد بعد.",
          tokensProcessedLabel: "الرموز المميزة التي تمت معالجتها: {count}",
          processingHistory: "سجل المعالجة",
          queueAttempts:
            "محاولات قائمة الانتظار وإعادة المحاولة ومعلومات الخطأ.",
          noJobs: "لم يتم تسجيل أي وظائف لهذا المستند بعد.",
          queued: "في قائمة الانتظار",
          status: "الحالة",
          attempts: "المحاولات",
          completed: "مكتمل",
          error: "خطأ",
          extractedEntities: "الكيانات المستخرجة",
          structuredValues: "القيم المهيكلة التي تم التقاطها أثناء التحليل.",
          noEntities: "لم يتم استخراج أي كيانات مهيكلة.",
          type: "النوع",
          value: "القيمة",
          confidence: "الثقة",
          revisionHistory: "سجل المراجعة",
          loggedActions: "الإجراءات المسجلة وأحداث الإصدار لهذا المستند.",
          exportAudit: "تصدير التدقيق (CSV)",
          noRevisions: "لم يتم تسجيل أي أحداث مراجعة بعد.",
        },
      },
      assistant: {
        breadcrumb: "Assistant",
        heroTitle: "AI Assistant Workspace",
        heroDescription:
          "Continue conversations, tap quick prompts, and stream real-time AI responses with intelligent context awareness.",
        sidebar: {
          title: "Conversations",
          description: "Jump back into a previous thread or start fresh.",
          newChatAria: "Start a new chat",
          empty:
            "No conversations yet. Start a new chat to begin your AI-powered journey.",
        },
        header: {
          newConversation: "New Conversation",
          updatedAgo: "Updated {distance}",
          readyFirstMessage: "Ready for your first message",
          messagesCount: "{count} messages",
        },
        input: {
          placeholder:
            "Ask the assistant for summaries, next steps, or follow-ups…",
        },
        toasts: {
          sendFailed: "Failed to send message. Please try again.",
          selectConversation: "Select a conversation before sending a message.",
          waitStreaming: "Please wait for the current response to finish.",
        },
        stats: {
          online: "Online & Ready",
          idle: "Idle",
          prompts: "Prompts",
          responses: "Responses",
          thisWeek: "this week",
          flagged: "Flagged",
          biomarkers: "biomarkers",
          latestDoc: "Latest doc:",
          untitled: "Untitled",
          nextEvent: "Next event:",
          onDate: "on",
        },
        empty: {
          title: "Start Your Conversation",
          description:
            "Ask about your documents, prepare for upcoming visits, or request support team-ready summaries. Your AI assistant is here to help you every step of the way.",
          features: {
            documentAnalysis: "Document Analysis",
            visitPreparation: "Visit Preparation",
            healthSummaries: "Health Summaries",
            biomarkerInsights: "Biomarker Insights",
          },
        },
      },
      messages: {
        breadcrumb: "Messages",
        pageTitle: "Secure Messaging",
        pageDescriptionPatient: "Communicate securely with your support team.",
        pageDescriptionCaregiver: "Communicate securely with your patients.",
        threadsTitle: "Conversations",
        emptyThreads: {
          title: "No conversations yet",
          descriptionPatient:
            "Start by inviting a support team member to your care circle.",
          descriptionCaregiver:
            "Wait for a patient to invite you to their support team.",
        },
        selectThread: {
          title: "Select a conversation",
          description: "Choose a conversation from the list to view messages.",
        },
        threadItem: {
          noMessages: "No messages yet",
        },
        input: {
          label: "Type your message",
          placeholder: "Type your message... (Cmd/Ctrl + Enter to send)",
          shortcutHint: "Press Cmd/Ctrl + Enter to send",
          sendAria: "Send message",
        },
        toasts: {
          sent: "Message sent",
          sentLive: "Message sent successfully",
          sendFailed: "Failed to send message",
        },
      },
      caregivers: {
        breadcrumb: "Support Team",
        pageTitle: "My Support Team",
        pageDescriptionTemplate:
          "{name}, invite family members or friends to access your health data securely. You control who sees what and can revoke access anytime.",
        invite: {
          title: "Invite a Support Team Member",
          description:
            "Send an invitation email. They'll need to create an account or sign in to accept.",
          form: {
            emailLabel: "Email",
            emailPlaceholder: "support@example.com",
            relationshipLabel: "Relationship (optional)",
            relationshipPlaceholder: "Mom, spouse, friend…",
            sendButton: "Send Invitation",
          },
        },
        empty: {
          title: "No support team members yet",
          description:
            "Invite someone to support you by sharing your health data securely.",
        },
        active: {
          title: "Active Support Team ({count})",
          description:
            "These support team members have accepted and can access your data.",
        },
        pending: {
          title: "Pending Invitations ({count})",
          description:
            "Waiting for support team members to accept their invitations.",
        },
        revoked: {
          title: "Revoked Access ({count})",
        },
        card: {
          access: {
            canEditTitle: "Can edit data",
            canEditDescription: "This member can add or modify your data.",
            viewOnlyTitle: "View-only access",
            viewOnlyDescription:
              "This member can view updates but can’t edit them.",
            editToggleLabel: "Edit rights",
            editToggleAriaEnable: "Enable edit rights for {name}",
            editToggleAriaDisable: "Disable edit rights for {name}",
          },
          meta: {
            invited: "Invited {time}",
            accepted: "Accepted {time}",
            revoked: "Revoked {time}",
          },
          revokeButton: "Revoke Access",
          sendingInvitation: "Sending invitation...",
          pending: "pending",
          status: {
            pending: "Pending",
            accepted: "Accepted",
            revoked: "Revoked",
          },
        },
        toasts: {
          inviteSent: "Invitation sent",
          accessRevoked: "Access revoked",
          permissionsUpdated: "Support team permissions updated",
        },
      },
      patients: {
        breadcrumb: "My Patients",
        pageTitle: "My Patients",
        pageDescriptionTemplate:
          "{name}, you have secure access to the health data of patients who have invited you. You can view their health records and communicate via secure messaging.",
        empty: {
          title: "No patients yet",
          description:
            "Wait for a patient to invite you to their support team. Once they accept, you'll see them here.",
        },
        active: {
          title: "Active Patients ({count})",
          description:
            "You have access to these patients' health data and messaging.",
        },
        pending: {
          title: "Pending Invitations ({count})",
          description:
            "These patients have invited you but you haven't accepted yet.",
        },
        card: {
          relationshipPrefix: "Relationship: {relationship}",
          status: {
            pending: "Pending",
            accepted: "Accepted",
            revoked: "Revoked",
          },
          meta: { invited: "Invited {time}", accepted: "Accepted {time}" },
          actions: {
            message: "Message",
            acceptInvitation: "Accept Invitation",
          },
          pending: "pending",
        },
      },
      timeline: {
        breadcrumb: "Timeline",
        pageTitle: "Your Health Timeline",
        pageDescription:
          "A chronological view of your health journey, including key events, documents, and milestones.",
        filters: {
          label: "Filter timeline events",
          placeholder: "Filter by event type",
          allEvents: "All events",
        },
        views: { enhanced: "Enhanced View", classic: "Classic View" },
        showingCount: "Showing {filtered} of {total} events.",
        actions: { print: "Print Timeline", exportCsv: "Export CSV" },
        empty:
          "No events match this filter. Your timeline will build automatically as you add documents and other health information.",
        group: { unscheduled: "Unscheduled" },
        event: { sourceLinked: "Source: Linked Document" },
        csv: {
          headers: {
            date: "Date",
            type: "Type",
            title: "Title",
            description: "Description",
            documentId: "Document ID",
          },
        },
      },
      selfReports: {
        breadcrumb: "Self reports",
        pageTitle: "Self-reported notes",
        pageDescription:
          "Daily symptoms, wellbeing updates, and patient-entered notes.",
        filter: {
          label: "Filter self reports",
          placeholder: "Filter by category",
          all: "All categories",
        },
        empty:
          "No self reports available for this filter. Add a new note to keep the assistant in the loop.",
        list: { symptom: "Symptom: {value}", severity: "Severity: {value}" },
        dialog: {
          trigger: "Add note",
          title: "Add self report",
          description:
            "Log a quick update so the assistant and your care team can monitor trends between visits.",
          form: {
            categoryLabel: "Category",
            categoryPlaceholder: "e.g. symptom, mood",
            categorySuggestionsLabel: "Suggested categories",
            categorySuggestions: {
              symptom: "Symptom",
              mood: "Mood",
              medication: "Medication",
              treatment: "Treatment",
              sleep: "Sleep",
              energy: "Energy",
            },
            recordedLabel: "Recorded on",
            symptomLabel: "Symptom (optional)",
            symptomPlaceholder: "What changed?",
            severityLabel: "Severity",
            severityPlaceholder: "Select severity",
            notesLabel: "Notes",
            notesPlaceholder:
              "Share what you noticed, how you feel, or anything worth flagging.",
            saveButton: "Save note",
            saving: "Saving...",
            cancel: "Cancel",
          },
        },
        toasts: {
          saved: "Self report captured.",
          saveError: "We couldn't save that note. Please try again.",
          invalid: "Check the highlighted fields and try again.",
        },
      },
      trials: {
        breadcrumb: "Trials",
        pageTitle: "Clinical Trial Discovery",
        pageDescriptionTemplate:
          "{name}, these matches blend Polaris recommendations with deep research. Walk through eligibility, apply filters, and create a summary you can share confidently.",
        empty: {
          title: "Finding Your Trial Matches",
          description:
            "As Polaris analyzes your health records, potential clinical trials that match your unique profile will appear here.",
          ctaLabel: "Return to documents",
        },
        wizard: {
          eligibility: {
            title: "Assess Eligibility",
            description:
              "Review your top matches and see how your profile aligns.",
          },
          filters: {
            title: "Filter & Shortlist",
            description:
              "Use filters like location and trial phase to narrow your list.",
          },
          share: {
            title: "Share Summary",
            description:
              "Generate a shareable summary for your doctor or support team.",
          },
        },
        hero: {
          title: "Clinical Trial Discovery Wizard",
          descriptionTemplate:
            "{name}, these matches blend Polaris recommendations with deep research. Walk through eligibility, apply filters, and create a summary you can share confidently.",
        },
        eligibility: {
          headerTitle: "Your Top Matches",
          headerDescriptionTemplate:
            "Polaris analyzed {total} trials and highlighted these strong matches based on your unique health profile.",
          continueToFilters: "Continue to filters",
          labels: {
            location: "Location",
            score: "Score",
            matchedCriteria: "Matched criteria",
            noCriteria: "No criteria listed",
            nextSteps: "Next Steps / Missing Info",
            nothingOutstanding: "Nothing outstanding",
            matchedOn: "Matched {time}",
          },
          infoTitle: "How Polaris Scores Your Matches",
          infoDescription:
            "Our scoring considers your biomarkers, condition stage, prior therapies, and location. Trials with a high score are often a strong fit and may require only a few more details to confirm eligibility.",
          badge: {
            recommendation: "Polaris recommendation",
            research: "Deep research",
          },
          statusUnknown: "Status unknown",
        },
        filters: {
          headerTitle: "Filter & Shortlist",
          subtextTemplate:
            "Showing {shown} of {total} matches. Select trials you want to include in your shareable summary.",
          actions: {
            selectAllFiltered: "Select All Filtered",
            clearSelection: "Clear selection",
            continueToShare: "Continue to share",
          },
          groups: {
            location: "Location",
            decision: "Decision",
            status: "Status",
            all: "All",
          },
          card: {
            sourceRecommendation: "Recommendation",
            sourceResearch: "Deep research",
            statusUnknown: "Status unknown",
            phasePrefix: "Phase {phase}",
            remote: "Remote",
            scoreLabel: "Score {score}",
            includeInSummary: "Include in summary",
            selected: "Selected",
            addToSummary: "Add to summary",
          },
          empty:
            "No trials match the current filters. Try broadening the criteria.",
        },
        share: {
          headerTitle: "Shareable Summary",
          headerDescription:
            "Select which trials to highlight and generate a clipboard-ready briefing for support team members or clinicians.",
          actions: {
            back: "Back",
            preparing: "Preparing…",
            copySummary: "Copy summary ({count})",
          },
          info: {
            title: "Why Share This Summary?",
            description:
              "This summary bundles trial highlights, eligibility scores, and key details so your care team can act quickly. You can also give this summary to the Polaris Assistant to get help with next steps.",
            openAssistant: "Open assistant workspace",
          },
          selectedTrials: "Selected trials",
          adjustFilters:
            "Adjust filters to see trials you can include in the summary.",
          summaryPreview: "Summary preview",
          readyBadge: "Ready to share",
          placeholder:
            "Select trials and choose “Copy summary” to generate a shareable briefing.",
          toasts: {
            copied: "Summary copied to clipboard.",
            readyTitle: "Summary ready",
            readyDescription: "Copy manually from the preview below.",
            selectAtLeastOne: "Select at least one trial to include.",
          },
        },
        detailModal: {
          title: "Trial Details",
          viewOnCtGov: "View on ClinicalTrials.gov",
          close: "Close",
          sections: {
            overview: "Overview",
            eligibility: "Eligibility Assessment",
            criteria: "Matched Criteria",
            missingInfo: "Missing Information",
          },
          labels: {
            nctId: "NCT ID",
            title: "Title",
            status: "Status",
            phase: "Phase",
            location: "Location",
            sponsor: "Sponsor",
            decision: "Decision",
            rationale: "Rationale",
            matchLevel: "Match Level",
            score: "Score",
            matchedOn: "Matched on",
            source: "Source",
            none: "None",
            notSpecified: "Not specified",
          },
        },
      },
      guidelines: {
        breadcrumb: "Guidelines",
        pageTitle: "Guideline Analysis",
        pageDescription:
          "Polaris translates established clinical guidelines (from sources like NCCN) into actionable scorecards. This helps you see how your care plan aligns and where you might need to follow up with your doctor.",
        empty: {
          title: "Ready for Your Guideline Analysis",
          description:
            "As you add more health records, Polaris will compare your care plan against established clinical guidelines and show you how it aligns.",
          cta: "Upload documents",
        },
        header: {
          badgePending: "insight pending",
          updated: "Updated {time}",
          ringAverageLabel: "Average Alignment",
          ringAverageCaption: "Average score for all: {avg}/100",
          aligned: "aligned",
          partial: "partial progress",
          needsAttention: "need attention",
        },
        howItWorks: {
          title: "How This Analysis Works",
          description:
            "We compare your documented therapies, biomarkers, and follow-up plans against the established clinical pathway for your condition. The scorecards highlight what’s on track, what’s partially complete, and which parts of the guideline may require a discussion with your doctor.",
          badges: {
            nccn: "NCCN-referenced",
            sourced: "Document sourced",
            readyToShare: "Ready to Share",
          },
          actions: {
            askAssistant: "Ask the assistant",
            askAssistantToastTitle: "Assistant ready",
            askAssistantToastDesc:
              "Tell the assistant which guideline to deep dive and it will draft talking points.",
            reviewDocuments: "Review source documents",
            restart: "Restart guideline analysis",
            restartPending: "Restarting...",
            restartToastTitle: "Restart requested",
            restartToastDescription:
              "We're rebuilding the NCCN scorecards. Refresh this page in a bit to see updated results.",
            restartToastErrorTitle: "Restart failed",
            restartToastErrorDescription:
              "We couldn't restart the guideline analysis. Try again in a minute or contact support.",
          },
        },
        card: {
          alignmentLabel: "Guideline Alignment",
          updated: "Updated {time}",
          sections: {
            summary: "Summary",
            recommendations: "Recommendations",
            gaps: "Gaps to address",
            education: "Education",
          },
          statusPending: "status pending",
          status: {
            analysisFailed: "فشل التحليل",
            initializing: "جاري التهيئة...",
            loadingContext: "جاري تحميل سياق المريض...",
            analyzingCompliance: "جاري تحليل الامتثال...",
            pending: "قيد الانتظار...",
          },
          alignmentScore: "Alignment Score: {score} / 100",
        },
      },
      marketplace: {
        breadcrumb: "Data marketplace",
        pageTitle: "Data contribution marketplace",
        pageDescriptionTemplate:
          "{name}, Polaris lets you opt into research on your terms. Review campaigns, control consent, and track payouts in one place.",
        empty: {
          title: "No contribution campaigns available",
          description:
            "You’ll see eligible research campaigns here once Polaris has enough structured data to match you.",
          cta: "Review documents",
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
            "Nightly automation compares cohort filters against your latest records. Review the matches below before granting consent.",
          empty:
            "No cohort matches yet. Upload new records or check back after the next refresh.",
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
            title: "Reward ledger",
            empty:
              "No payouts recorded yet. As batches reconcile, entries will appear here.",
            table: {
              amount: "Amount",
              type: "Type",
              status: "Status",
              notes: "Notes",
            },
          },
          exports: {
            title: "Transparency timeline",
            empty:
              "No exports have been performed yet. Once data is shared, you’ll see records with payment references.",
            table: {
              exported: "Exported",
              dataTypes: "Data types",
              records: "Records",
              paymentStatus: "Payment status",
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
        breadcrumb: "Biomarkers",
        pageTitle: "Biomarker Tracking",
        pageDescription:
          "Track your lab results over time, see how they compare to reference ranges, and get AI-powered alerts on important changes.",
        header: {
          showingTemplate:
            "Showing {biomarkers} biomarker(s) · {readings} total readings · {flagged} outside range",
          toggleAll: "Show all",
          toggleFlaggedOnly: "Outside Range Only",
        },
        empty:
          "No results for this filter. Add your first lab result to start tracking your trends.",
        table: {
          biomarker: "Biomarker",
          trend: "Trend",
          latestValue: "Latest value",
          referenceRange: "Reference range",
          date: "Date",
          status: "Status",
        },
        card: {
          readingsCount: "{count} reading(s)",
          trendAria: "Biomarker trend for {biomarker}",
          latestValue: "Latest value",
          referenceRange: "Reference range",
          date: "Date",
          status: "Status",
        },
        status: {
          noRange: "No Range Set",
          noRangeHelper: "Reference range not provided",
          above: "Above range",
          aboveHelper: "Target ≤ {max}",
          below: "Below range",
          belowHelper: "Target ≥ {min}",
          within: "Within range",
          withinHelper: "On target",
        },
        dialog: {
          trigger: "Add reading",
          title: "Add biomarker reading",
          description:
            "Log a new lab result to keep your trends up-to-date and get immediate feedback on how it compares to reference ranges.",
          form: {
            biomarkerLabel: "Biomarker",
            biomarkerPlaceholder: "e.g. CA-125",
            valueLabel: "Value",
            unitLabel: "Unit",
            unitPlaceholder: "mg/dL",
            refMinLabel: "Reference Range (Min)",
            refMaxLabel: "Reference Range (Max)",
            optionalPlaceholder: "Optional",
            observedLabel: "Observed on",
            saveButton: "Save reading",
            saving: "Saving...",
            cancel: "Cancel",
          },
        },
        toasts: {
          saved: "Biomarker reading saved.",
          saveError: "We couldn't save that biomarker reading. Try again.",
          invalid: "Please review the highlighted fields.",
        },
      },

      settings: {
        menu: {
          account: "Account",
          appearance: "Appearance",
          connections: "Connections",
          notifications: "Notifications",
          sessions: "Sessions",
          password: "Password",
        },
        pages: {
          account: {
            title: "Account",
            avatar: "Avatar",
            clickToChange: "Click avatar to change profile picture.",
            nameEmail: "Name & Email address",
            currentSignIn: "Current sign in",
            signedInAs: "You are signed in as {email}",
            deleteAccount: "Delete account",
            deleteDescription: "Permanently delete your account.",
          },
          appearance: {
            title: "Appearance",
            description:
              "Customize the appearance of the app. Automatically switch between day and night themes.",
          },
          connections: {
            title: "Connections",
            description:
              "You can connect your account to third-party services below.",
          },
          notifications: {
            title: "Notifications",
            description:
              "Choose how Polaris should remind you about care updates.",
            form: {
              cardTitle: "Reminder preferences",
              cardDescription:
                "Configure cadence, delivery channels, and reminder times.",
              enableLabel: "Enable reminders",
              enableDescription:
                "Reminders include daily digests of documents, AI summaries, and trial matches.",
              cadenceLabel: "Cadence",
              sendTimeLabel: "Reminder time (UTC)",
              timezoneLabel: "Timezone",
              timezoneFootnote:
                "Timezone selection is stored for future localisation.",
              channelsLabel: "Delivery channels",
              cadenceOptions: {
                daily: "Daily",
                weekly: "Weekly",
                monthly: "Monthly",
              },
              channelNames: { email: "Email", sms: "SMS", push: "Push" },
              save: "Save preferences",
              saving: "Saving...",
            },
            upcoming: {
              title: "Upcoming schedule",
              description: "Track the next planned send and recent deliveries.",
              nextReminder: "Next reminder",
              disabled: "Reminders are currently disabled.",
              recentTitle: "Recent deliveries",
              recentEmpty: "No reminder deliveries recorded yet.",
            },
          },
          email: {
            title: "Email Notifications",
            description:
              "Manage your email notification preferences and subscription.",
            cardTitle: "Email Settings",
            cardDescription:
              "Configure how and when you receive email notifications.",
            save: "Save Preferences",
            saving: "Saving...",
            enableLabel: "Enable Email Notifications",
            enableDescription: "Receive email notifications from Polaris",
            frequencyLabel: "Notification Frequency",
            frequencyHelp: "Choose how often you want to receive notifications",
            digestTimeLabel: "Digest Time",
            digestTimeHelp: "What time would you like to receive your digest?",
            categoriesLabel: "Notification Categories",
            categoriesDescription:
              "Choose which types of notifications you want to receive.",
            frequencyOptions: {
              instant: "Immediate",
              daily: "Daily",
              weekly: "Weekly",
              never: "Never",
            },
            categories: {
              appointments: {
                name: "Appointments",
                description:
                  "Receive notifications about upcoming appointments",
              },
              documents: {
                name: "Documents",
                description: "Get notified when new documents are uploaded",
              },
              messages: {
                name: "Messages",
                description: "Alerts for new messages from your care team",
              },
              biomarkers: {
                name: "Biomarkers",
                description: "Notifications for biomarker results and alerts",
              },
              tasks: {
                name: "Tasks & Reminders",
                description: "Reminders for tasks and due dates",
              },
              system: {
                name: "System Notifications",
                description:
                  "Important system updates and account notifications",
              },
              marketing: {
                name: "Marketing & Updates",
                description: "Product updates, tips, and newsletters",
              },
            },
          },
          password: {
            title: "Password",
            changeTitle: "Change your password",
            changeDescription:
              "If you have already set your password, you can update it here. If you have forgotten your password, please reset it below.",
            resetTitle: "Reset your password",
            resetDescription:
              "If you have forgotten your password, you can reset it here. Alternatively, if have signed up via Github / Google and more, you can set your password here too.",
            resetCta: "Reset password ↗",
          },
          sessions: {
            title: "Sessions",
            description:
              "If necessary, you can sign out of all other browser sessions. Some of your recent sessions are listed below, but this list may not be complete. If you think your account has been compromised, you should also update your password.",
          },
        },
      },
    },
  },
};
