export type LanguageCode =
  | "en"
  | "es"
  | "zh"
  | "zh-Hant"
  | "fr"
  | "de"
  | "ja"
  | "ko"
  | "id"
  | "ms"
  | "th"
  | "vi"
  | "ar";

export type LanguageDirection = "ltr" | "rtl";

import type { SignUpRole } from "~/lib/constants/roles";

type RoleCopy = Record<SignUpRole, { label: string; description: string }>;
type FeatureCopy = { title: string; description: string };
type StepCopy = { step: string; title: string; description: string };
type TestimonialCopy = { quote: string; author: string; role: string };

type FooterColumn<T extends string> = {
  title: string;
  links: Record<T, string>;
};

type LegalDocumentSectionCopy = {
  heading: string;
  content: string[];
};

type LegalCopy = {
  documents: Record<
    "terms" | "privacy" | "medical",
    {
      title: string;
      description: string;
      sections: LegalDocumentSectionCopy[];
    }
  >;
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

type DashboardWorkflowStepCopy = {
  title: string;
  description: string;
  badge: string;
};

type DashboardAdvancedToolCopy = {
  title: string;
  description: string;
  tag: string;
  highlights: string[];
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
      summaryCard?: {
        title: string;
        online: string;
        idle: string;
        updated: string; // Updated {relative}
        updatedFallback: string;
      };
      ui?: {
        quickPrompts: string;
        thinking: string;
        send: string;
      };
    };
  };
  landing: LandingCopy;
  legal: LegalCopy;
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
    avatarAlt?: string;
  };
  admin?: {
    nav: {
      dashboard: string;
      users: string;
      patients: string;
      systemSettings: string;
      roles: string;
      permissions: string;
      settings: string;
      cache: string;
    };
    userMenu: {
      accountSettings: string;
      logout: string;
      avatarAlt: string;
    };
    dashboard: {
      metaTitle: string;
      breadcrumb: string;
      greetingTemplate: string; // {name}
      description: string;
      metrics: {
        totalCampaigns: { title: string; helper: string };
        activeConsents: { title: string; helper: string };
        pendingExports: { title: string; helper: string };
        pendingPayouts: { title: string; helper: string };
      };
      campaignManagement: {
        title: string;
        description: string;
        headers: {
          campaign: string;
          reward: string;
          consents: string;
          pending: string;
          lastExport: string;
          status: string;
          actions: string;
        };
        rewardTypeFallback: string;
        consentsActive: string;
        consentsRevoked: string;
        pendingExportsLabel: string;
        pendingRewardsLabel: string;
        lastExportEmpty: string;
        statusSelectLabel: string;
        queuePayouts: { idle: string; pending: string };
      };
      recentConsents: {
        title: string;
        description: string;
        headers: {
          patient: string;
          campaign: string;
          status: string;
          updated: string;
          export: string;
        };
        statusActive: string;
        statusRevoked: string;
        patientUnknown: string;
        emailUnknown: string;
        exportButtons: { idle: string; pending: string };
      };
      audit: {
        title: string;
        description: string;
        realtime: string;
        empty: string;
        actorSystem: string;
        viewFullLog: string;
      };
      exportJobs: {
        title: string;
        description: string;
        empty: string;
        requestedByTemplate: string; // {name}
        created: string;
        completed: string;
        notAvailable: string;
      };
      paymentBatches: {
        title: string;
        description: string;
        empty: string;
        batchLabelTemplate: string; // {id}
        itemCountTemplate: string; // {count}
        submitted: string;
        notes: string;
        noNotes: string;
      };
      toasts?: {
        statusUpdated: string;
        statusUpdateFailed: string;
        payoutQueued: string;
        payoutQueueFailed: string;
        exportRequested: string;
        exportRequestFailed: string;
      };
    };
  };
  dashboard: {
    title: string;
    uploadDocument: string;
    reviewTimeline: string;
    inviteSupportTeam: string;
    getSecondOpinion: string;
    greeting: string;
    sidebar: {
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
    sidebarCaregiver: {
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
      workflowIllustrations: {
        title: string;
        description: string;
        cta: string;
        steps: {
          uploadRecords: DashboardWorkflowStepCopy;
          seeTimeline: DashboardWorkflowStepCopy;
          reviewGuidelines: DashboardWorkflowStepCopy;
        };
        advanced: {
          title: string;
          badge: string;
          description: string;
          tools: {
            secondOpinion: DashboardAdvancedToolCopy;
            deepSearch: DashboardAdvancedToolCopy;
            trialMatching: DashboardAdvancedToolCopy;
          };
        };
      };
    };
    caregiver: {
      metaTitle: string;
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
        messages?: {
          invalidTypeTemplate: string; // {file}
          tooLargeTemplate: string; // {file}, {size}
          successTemplate: string; // {file}
          unexpectedResponse: string;
          uploadFailed: string;
          unreachable: string;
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
      list?: {
        error: {
          title: string;
          retryLabel: string;
        };
        filters: {
          all: string;
          pending: string;
          processing: string;
          manual_review: string;
          ready: string;
          failed: string;
          archived: string;
        };
        table: {
          document: string;
          status: string;
          priority: string;
          uploaded: string;
          queueStatus: string;
          summary: string;
          aiStatus: string;
          queueStatusNoJobs: string;
          queueStatusWaitingTemplate: string; // Waiting for analysis {time}
          queueStatusNotAvailable: string;
          summaryAwaiting: string;
          aiInsight: string;
          documentUntitled: string;
          documentUnknownType: string;
          mobileViewDetails: string;
          mobileDownload: string;
          mobileShowingTemplate: string; // Showing {count} documents
        };
        empty: {
          message: string;
        };
        rowActions: {
          ariaLabel: string;
          viewDetails: string;
          downloadOriginal: string;
          delete: string;
          confirmTitle: string;
          confirmDescription: string;
          confirmCancel: string;
          confirmDelete: string;
          confirmDeleting: string;
          toastDeleted: string;
        };
      };
    };
    assistant: {
      metaTitle: string;
      actions?: {
        missingSessionId: string;
        unsupportedAction: string;
      };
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
      summaryCard?: {
        title: string;
        online: string;
        idle: string;
        updated: string; // Updated {relative}
        updatedFallback: string;
      };
      ui?: {
        quickPrompts: string;
        thinking: string;
        send: string;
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
      metaTitle: string;
      actions?: {
        inviteErrorRole: string;
        emailRequired: string;
        maxInvitesError: string;
        inviteErrorGeneric: string;
        invalidRequest: string;
        updateError: string;
        revokeError: string;
        respondErrorRole: string;
        respondErrorGeneric: string;
        resendErrorRole: string;
        resendErrorGeneric: string;
        unsupportedAction: string;
        newRequestToast: string;
        newRequestDesc: string;
        successInvite: string;
        successAccessRevoked: string;
        successPermissionsUpdated: string;
        successRequestUpdated: string;
        successResend: string;
      };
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
      matching?: {
        title: string;
        statusLabels: {
          pending: string;
          queued: string;
          processing: string;
          completed: string;
          failed: string;
          idle: string;
        };
        descriptions: {
          recently: string;
          completed: string; // {time}
          failed: string; // {time}
          failedWithError: string; // {time}, {error}
          processing: string;
          queued: string;
          idle: string;
        };
        matches: {
          singular: string; // {count}
          plural: string; // {count}
          none: string;
        };
        updatedLabel: string; // {time}
        assessment: {
          label: string;
          descriptionTemplate: string; // {limit}, {max}, {hint}
          selectAria: string;
          placeholder: string;
          optionTemplate: string; // {count}
          hints: Record<string, string>;
        };
        buttons: {
          running: string;
          rerun: string;
          start: string;
        };
        progressLabel?: string;
        paymentRequiredToast?: string;
      };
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
      filterBar?: {
        country: string;
        decision: string;
        phase: string;
        copySelected: string; // Copy selected ({count})
        showingTemplate: string; // Showing {count} recruiting trials
        all: string;
        preparing: string;
      };
      grouping?: {
        targeted: string;
        immunotherapy: string;
        cell: string;
        other: string;
        trialCount: string;
      };
      card?: {
        matchedCriteria: string;
        missingInfo: string;
        moreTemplate: string; // +{count} more
        selectAria: string;
        score: string;
        recruiting: string;
        assessNow: string;
        assessing: string;
      };
      toasts?: {
        assessmentStarted: string;
        matchingStarted: string;
      };
      payment?: {
        creditsRequiredTitle: string;
        creditsRequiredDesc: string;
        availableCredits: string;
        freeRunsLeft: string;
        purchaseButton: string;
      };
      filters: {
        headerTitle: string;
        subtextTemplate: string; // Showing {shown} of {total} matches...
        recruitingFocus: string; // Focusing on {count} trials currently recruiting.
        recruitingDisabled: string;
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
          recruiting: string;
          statusHint: string;
        };
        card: {
          sourceRecommendation: string;
          sourceResearch: string;
          statusUnknown: string;
          phasePrefix: string; // Phase {phase}
          remote: string;
          scoreLabel: string; // Score {score}
          lastAssessed: string;
          origin: string;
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
      actions?: {
        shareSummaryError: string;
        shareSummaryMismatch: string;
        shareSummaryBuildError: string;
        cloudflareError: string;
        startMatchingError: string;
        trialIdRequired: string;
        nctIdRequired: string;
        trialNotFound: string;
        assessError: string;
        unsupportedAction: string;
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
          whyFit?: string;
          doubleCheck?: string;
          participation?: string;
          nextSteps?: string;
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
          origin: string;
          none: string;
          notSpecified: string;
          matchedCriteria?: string;
          therapyFocus?: string;
          therapyFocusUnknown?: string;
          needsClarification?: string;
          matchStrength?: string;
          matchedUnknown?: string;
        };
        summary?: {
          title: string;
          description: string;
        };
        buttons?: {
          rerun?: string;
          assessing?: string;
        };
        notes?: {
          safety?: string;
          focus?: string;
        };
        fallbacks?: {
          rationale?: string;
          noMissing?: string;
        };
        therapyFocus?: {
          targeted: string;
          immunotherapy: string;
          cell: string;
        };
      };
    };
    biomarkers?: {
      metaTitle: string;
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
        qualitative: string;
        qualitativeHelper: string;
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
      categories?: {
        trendable: { title: string; description: string };
        molecular: { title: string; description: string };
        other: { title: string; description: string };
      };
      historyDialog?: {
        titleTemplate: string; // includes {biomarker}
        descriptionTemplate: string; // includes {count}
        empty: string;
        close: string;
      };
    };
    // NOTE: guidelines definitions are declared below (after deepSearch) to avoid duplication
    settings?: {
      menu: {
        account: string;
        appearance: string;
        language: string;
        connections: string;
        notifications: string;
        email?: string;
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
        language: {
          title: string;
          description: string;
          hint: string;
          save: string;
          saving: string;
        };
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
        suggestions?: string[];
        placeholderTitle?: string;
        placeholderDescription?: string;
        badges: {
          geminiWithSearch: string;
          rounds: string;
          references: string;
        };
        toastSuccess: string;
        toastError: string;
        paymentRequiredToast?: string;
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
      errors?: {
        queryTooShort: string;
        unknownAction: string;
        roundSummaryFallback: string;
      };
      credits?: {
        title: string;
        description: string; // includes {credits}
        available: string; // includes {count}, {s}
        freeTrial: string; // includes {runs}, {s_runs}, {credits}, {s_credits}
        purchase: string;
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
      selection?: {
        step1Title: string;
        step1Description: string;
        getSuggestions: string;
        getSuggestionsLoading: string;
        dividerLabel: string;
        browseAllLabelTemplate: string; // includes {count}
        previousAnalysesTitle: string;
        previousAnalysesAnalyzedTemplate: string; // includes {time}
        selectedGuidelineTitle: string;
        changeButtonLabel: string;
        step2Title: string;
        step2DescriptionTemplate: string; // includes {guideline}
        runAnalysis: string;
        runAnalysisLoading: string;
        dialog: {
          title: string;
          description: string;
          analyzing: string;
          errorHint: string;
          confidenceLabel: string;
          select: string;
          cancel: string;
          browseAll: string;
          emptyLoading: string;
          emptyNoSuggestions: string;
          paymentRequiredToast?: string;
          paymentRequiredMessage?: string;
          snapshotMissingError?: string;
          genericError?: string;
        };
        toasts: {
          guidelineSelectedTemplate: string; // includes {guideline}
        };
        creditsRequired?: {
          title: string;
          descriptionTemplate: string; // includes {credits}
          button: string;
        };
        allGuidelines?: {
          title: string;
          description: string;
        };
      };
      analysis?: {
        inProgressTitle: string;
        inProgressDescriptionFallback: string;
        reportTitle: string;
        reportDescriptionTemplate: string; // includes {guideline} and {time}
        rerunButton: string;
        tabs: {
          overview: string;
          diagnosis: string;
          treatment: string;
          toxicity: string;
          holistic: string;
          questions: string;
        };
        legacyBannerTitle: string;
        legacyBannerDescription: string;
        legacyBannerUpgradeButton: string;
      };
      progress?: {
        title: string;
        stageLabel: string;
        estimatedTime: string;
        takingLonger: string;
        canLeave: string;
        retryAttemptTemplate: string; // includes {current} and {max}
        stages: {
          queued: {
            title: string;
            description: string;
          };
          preparing: {
            title: string;
            description: string;
          };
          analyzing: {
            title: string;
            description: string;
          };
          completed: {
            title: string;
            description: string;
          };
          failed: {
            title: string;
            description: string;
          };
        };
        errors: {
          generic: string;
        };
      };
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
    secondOpinionPage?: {
      title: string;
      description: string;
      emptyTitle: string;
      emptyDescription: string;
      section: {
        latestAnalysisTemplate: string; // includes {time}
        currentPlanDescription?: string;
        latestRecordsTitle?: string;
        latestRecordsSubtitle?: string;
        viewDefaultQuestions?: string;
        cardTitle?: string;
        noReportData?: string;
        inProgressTitle: string;
        inProgressDescriptionFallback: string;
        summaryHeading: string;
        defaultQuestionsHeading: string;
        defaultQuestionsIntro: string;
        defaultQuestionsItems: {
          diagnostic: { title: string; description: string };
          treatment: { title: string; description: string };
          alternatives: { title: string; description: string };
          biomarkers: { title: string; description: string };
          gaps: { title: string; description: string };
        };
      };
      tabs?: {
        overview: string;
        diagnosis: string;
        treatment: string;
        critical: string;
        actions: string;
        candid: string;
      };
      credits?: {
        reserveError: string;
        creditsRequiredTitle: string;
        notEnoughCredits: string;
        couldNotReserve: string;
        availableBalance: string;
        freeTrialRemaining: string;
        purchaseButton: string;
      };
      form: {
        summaryToggleLabel: string;
        questionLabel: string;
        counterTemplate: string; // includes {count}
        placeholder: string;
        helper: string;
        submitLabel: string;
        submitQueuedLabel: string;
        queuedHelper: string;
      };
      list: {
        noOpinionYet: string;
      };
      toasts: {
        queuedTitle: string;
        queuedDescriptionTemplate: string; // includes {guideline}
        errorTitle: string;
        paymentRequired?: string;
      };
      jobs: {
        title: string;
        description: string;
        columns: {
          guideline: string;
          status: string;
          attempts: string;
          queued: string;
          completed: string;
          error: string;
        };
      };
      progress?: {
        title: string;
        stageLabel: string;
        estimatedTime: string;
        takingLonger: string;
        canLeave: string;
        retryAttemptTemplate: string; // includes {current} and {max}
        unknownGuideline?: string;
        stages: {
          queued: {
            title: string;
            description: string;
          };
          loadingAnalysis: {
            title: string;
            description: string;
          };
          generatingOpinion: {
            title: string;
            description: string;
          };
          completed: {
            title: string;
            description: string;
          };
          failed: {
            title: string;
            description: string;
          };
        };
        errors: {
          generic: string;
        };
      };
    };
  };
  supportWorkspace?: {
    assistant: {
      bannerTitle: string;
      bannerDescription: string;
      cardTitle: string;
      cardDescription: string;
      empty: string;
      sidebarTitle: string;
      threadFallbackTitle: string;
      startedTemplate: string; // {distance}
      selectThread: string;
      noMessages: string;
      readOnlyNote: string;
    };
    messages: {
      noThreadTitle: string;
      noThreadDescription: string;
      conversationTitleTemplate: string; // {name}
      unreadBadgeTemplate: string; // {count}
      emptyState: string;
      senderLabels: {
        patient: string;
        you: string;
      };
      statusLabels: {
        read: string;
        sent: string;
      };
      selectThreadPrompt: string;
      quickRepliesLabel: string;
      quickRepliesPlaceholder: string;
      textareaPlaceholder: string;
      send: string;
      sending: string;
      cannedResponses: {
        followUp: { label: string; content: string };
        documentsReviewed: { label: string; content: string };
        appointmentReminder: { label: string; content: string };
        thankYou: { label: string; content: string };
      };
      formatRelativeFallbacks: {
        unknown: string;
        recently: string;
      };
      threadStartedTemplate: string; // {distance}
      noConversationSelected: string;
    };
  };
};

// Deep Search localized sections (reused inside vi/ar dashboard to keep file maintainable)
