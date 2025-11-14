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
      termsLabel: string;
      privacyLabel: string;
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
    greeting: string;
    sidebar?: {
      patientHub: string;
      carePlanVersionTemplate: string; // Care plan v{version}
      items: {
        overview: string;
        documents: string;
        selfReports: string;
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
      items: { overview: string; myPatients: string; messages: string };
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
        status: {
          pending: string;
          active: string;
          revoked: string;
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
          table: {
            exported: string;
            dataTypes: string;
            records: string;
            paymentStatus: string;
          };
        };
        batches: {
          title: string;
          caption: string;
          table: {
            batch: string;
            processor: string;
            items: string;
            submitted: string;
            status: string;
          };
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
      };
      reportViewer: {
        disclaimer: string;
        emptyTitle?: string;
        emptyDescription?: string;
        emptyHelper?: string;
        headerTitle?: string;
        status?: { completed: string; failed: string; researching: string };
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
        alignmentScore: string;
      };
    };
  };
};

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
        badge: "AI-Driven Research & Trial Matching",
        title: "Master Your Health Journey",
        highlight: "Powered by AI, Driven by You",
        description:
          "Polaris puts you and your family in control. Our AI provides deep, personalized insights so you can move beyond passive acceptance and make confident, informed decisions about your health.",
        primaryCta: "Start Free Today",
        secondaryCta: "See How It Works",
        trustBadges: [
          "Free to start",
          "No credit card needed",
          "HIPAA-ready security",
        ],
      },
      patients: {
        badge: "For Patients",
        heading: "We're here to help you find better treatment options",
        description:
          "Combining cutting-edge AI research analysis with the support of your loved ones, Polaris guides you from understanding your diagnosis to finding clinical trials that could offer hope.",
        cta: "Get Started as a Patient",
        features: {
          aiCompanion: {
            title: "Personalized AI Health Companion",
            description:
              "Your AI assistant understands your complete health story. It analyzes research, explains test results, prepares you for doctor visits, and identifies personalized treatment options and clinical trials.",
          },
          supportTeam: {
            title: "Your Support Team, Always There",
            description:
              "You're never alone. Invite family and friends to help navigate appointments, track treatments, and make informed decisions together.",
          },
          documentHub: {
            title: "Centralized Document Hub",
            description:
              "Securely upload, organize, and share medical documents. From lab results to imaging reports, have everything in one place for easy access.",
          },
        },
      },
      caregivers: {
        badge: "For Support Teams",
        heading: "Support the ones you love with confidence",
        description:
          "Whether you're caring for family or friends, Polaris gives you the tools and insights to provide the best support possible.",
        cta: "Join the Support Team",
        features: {
          monitor: {
            title: "Monitor Multiple Patients",
            description:
              "Dashboard view of all patients who've invited you. See status at a glance, no calls or texts needed.",
          },
          coordinate: {
            title: "Coordinate Care Seamlessly",
            description:
              "Direct messaging with patients. Get real-time updates on symptoms, medications, and appointments.",
          },
          assistant: {
            title: "AI Assistant for Support Teams",
            description:
              "Get data-driven insights, trend analysis, and prep for doctor visits. Know what questions to ask.",
          },
        },
      },
      howItWorks: {
        heading: "Get started in minutes",
        description:
          "No complicated setup. No training required. Just sign up and start coordinating care.",
        steps: {
          create: {
            step: "1",
            title: "Create your account",
            description:
              "Sign up as a patient or support team member. It takes less than 2 minutes.",
          },
          connect: {
            step: "2",
            title: "Connect your care team",
            description:
              "Patients invite family, friends, or support team members. Support teams accept invitations from patients.",
          },
          manage: {
            step: "3",
            title: "Start managing health together",
            description:
              "Upload documents, track symptoms, message securely, and get AI-powered insights.",
          },
        },
      },
      testimonials: {
        heading: "Real stories of hope and better outcomes",
        description:
          "Patients and families who discovered new treatment options through Polaris's AI-driven research and trial matching.",
        list: {
          sarah: {
            quote:
              "Polaris matched me with a clinical trial I never would have found on my own. The AI explained how it could help my specific case, and my family was there to help me make the decision. It gave us hope.",
            author: "Sarah M.",
            role: "Cancer Patient",
          },
          david: {
            quote:
              "The AI research analysis found a new treatment approach that my mom's doctor hadn't mentioned yet. We brought it to her appointment and it completely changed her treatment plan for the better.",
            author: "David L.",
            role: "Supporting His Mother",
          },
          jennifer: {
            quote:
              "Every week, Polaris shows us the latest research relevant to my dad's condition. We feel empowered knowing we're not missing potentially life-changing treatments. The support dashboard keeps our whole family informed.",
            author: "Jennifer K.",
            role: "Daughter & Care Coordinator",
          },
        },
      },
      cta: {
        heading: "Start your journey to better treatment options today",
        description:
          "Join patients discovering new hope through AI-driven research analysis and clinical trial matching—backed by the support of their loved ones every step of the way.",
        primaryCta: "Start Free Today",
        secondaryCta: "Sign In",
        footnote: "Free to start • No credit card required • Cancel anytime",
      },
      footer: {
        description:
          "Helping patients navigate their treatment journey with AI-driven research and the support of loved ones.",
        product: {
          title: "Product",
          links: {
            patients: "For Patients",
            support: "For Support Teams",
            features: "Features",
            pricing: "Pricing",
          },
        },
        company: {
          title: "Company",
          links: {
            about: "About",
            privacy: "Privacy",
            terms: "Terms",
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
          "© {year} {app}. Built with Cloudflare Workers, Drizzle ORM, and React Router.",
      },
    },
    auth: {
      common: {
        emailLabel: "Email",
        passwordLabel: "Password",
        nameLabel: "Name",
        newPasswordLabel: "New Password",
        confirmPasswordLabel: "Confirm New Password",
        emailPlaceholder: "john@doe.com",
        passwordPlaceholder: "••••••••••",
        namePlaceholder: "John Doe",
        forgotPasswordLink: "Forgot your password?",
        backToSignIn: "← Back to sign in",
        orContinue: "Or continue with",
        socialLoginWith: "Login with {provider}",
        sessionExpired:
          "Your session expired for a sensitive action. Please sign in again to continue.",
      },
      signIn: {
        title: "Sign in to your account",
        description: "Welcome back! Please sign in to continue.",
        button: "Sign In",
        buttonLoading: "Signing in...",
        noAccount: "Don't have an account?",
        noAccountCta: "Sign up",
      },
      signUp: {
        title: "Create your account",
        description:
          "Tell us if you're the patient or part of the support team so we can tailor Polaris.",
        roleLegend: "Who’s signing up today?",
        roleHelper:
          "Choose the role that fits best. Support Team includes family, friends, and care professionals who help manage treatment.",
        roles: {
          patient: {
            label: "Patient or Family",
            description:
              "I’m living with cancer or helping my family manage the treatment journey.",
          },
          caregiver_support: {
            label: "Support Team",
            description:
              "I’m part of the patient’s support network — family, friends, or care professionals.",
          },
        },
        button: "Sign Up",
        buttonLoading: "Signing up...",
        terms: {
          template:
            "By clicking continue, you agree to our {terms} and {privacy}.",
          termsLabel: "Terms of Service",
          privacyLabel: "Privacy Policy",
        },
        hasAccount: "Already have an account?",
        hasAccountCta: "Sign in",
      },
      forgotPassword: {
        title: "Forgot your password?",
        description:
          "Enter your email address and we will send you a password reset link.",
        placeholder: "Enter your email",
        button: "Send reset link",
        buttonLoading: "Sending reset link...",
      },
      resetPassword: {
        title: "Reset your password",
        description:
          "Enter your new password below, minimum 8 characters, maximum 32 characters.",
        button: "Reset Password",
        buttonLoading: "Resetting password...",
      },
      completeProfile: {
        titleTemplate: "Hi {name}, let’s personalize Polaris",
        description:
          "Tell us if you’re the patient or part of the support team so we can tailor the dashboard.",
        roleLegend: "Select the role that fits you best",
        roleHelper:
          "Support Team includes family, friends, and health professionals helping manage care.",
        button: "Save and continue",
        buttonLoading: "Updating role...",
      },
    },
    notFound: {
      message: "Oops! Page Not Found.",
      detail:
        "It seems like the page you're looking for does not exist or might have been removed.",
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
      greeting: "Hi, {preferredName}!",
      sidebar: {
        patientHub: "Patient Hub",
        carePlanVersionTemplate: "Care plan v{version}",
        items: {
          overview: "Overview",
          documents: "Document Hub",
          selfReports: "Self Reports",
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
        items: { overview: "Overview", myPatients: "My Patients", messages: "Messages" },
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
          label: "筛选时间线事件",
          placeholder: "按事件类型筛选",
          allEvents: "所有事件",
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
          label: "筛选自我报告",
          placeholder: "按类别筛选",
          all: "所有类别",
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
            geminiWithSearch: "Gemini 2.5 + Google Search",
            rounds: "Rounds: 3",
            references: "References: inline citations + curated sources",
          },
          toastSuccess: "Deep Search queued. We'll notify you when it completes.",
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
          },
          progressLabel: "Round progress",
          patientContext: {
            title: "Patient context",
            description: "Snapshot + biomarkers shared with the research worker.",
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
          "Labs pulled from your processed documents land here automatically so you can monitor trends, compare to reference ranges, and get alerts. Add a manual reading anytime.",
        header: {
          showingTemplate:
            "Showing {biomarkers} biomarker(s) · {readings} total readings · {flagged} outside range",
          toggleAll: "显示全部",
          toggleFlaggedOnly: "仅超出范围",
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
                  emptySubtitle:
                    "Your notification activity will appear here",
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
        badge: "AI 驱动的科研与临床试验匹配",
        title: "掌控你的康复旅程",
        highlight: "AI 赋能，由你主导",
        description:
          "Polaris 让你与家人真正掌握主动。AI 提供深入且个性化的洞察，帮助你跳脱被动接受，自信且清楚地做出健康决定。",
        primaryCta: "立即免费体验",
        secondaryCta: "了解运作方式",
        trustBadges: ["免费使用", "无需信用卡", "符合 HIPAA 安全规范"],
      },
      patients: {
        badge: "患者专属",
        heading: "我们协助你找到更合适的治疗选择",
        description:
          "将前沿 AI 研究分析与家人支持结合，Polaris 陪你从理解诊断到寻找可能带来希望的临床试验。",
        cta: "以患者身份开始",
        features: {
          aiCompanion: {
            title: "个性化 AI 健康助手",
            description:
              "助手理解你的完整病程，解读研究、说明检验结果、协助准备问诊，并寻找客制化治疗与临床试验。",
          },
          supportTeam: {
            title: "随时在线的支持团队",
            description:
              "你永远不孤单。邀请家人好友一起管理预约、追踪治疗，并共同做出明智决定。",
          },
          documentHub: {
            title: "集中式文件资料库",
            description:
              "安全上传、整理与分享所有医疗文件。从化验报告到影像资料，一处即可随时存取。",
          },
        },
      },
      caregivers: {
        badge: "支持团队",
        heading: "更有信心地陪伴所爱之人",
        description:
          "无论你照顾家人或朋友，Polaris 都提供工具与洞察，帮助你给出最周到的支持。",
        cta: "加入支持团队",
        features: {
          monitor: {
            title: "同时关注多位患者",
            description:
              "受邀患者集中在一个仪表板上，一眼掌握状态，无需电话或讯息确认。",
          },
          coordinate: {
            title: "顺畅协调照护",
            description: "与患者即时沟通，随时掌握症状、用药与预约更新。",
          },
          assistant: {
            title: "支持团队专属 AI 助理",
            description:
              "取得数据洞察、趋势分析与就诊准备提示，清楚知道下一步该问什么。",
          },
        },
      },
      howItWorks: {
        heading: "几分钟即可上手",
        description: "无需复杂设置或培训，注册后立刻开始协同照护。",
        steps: {
          create: {
            step: "1",
            title: "建立账户",
            description: "以患者或支持团队身份注册，只需不到两分钟。",
          },
          connect: {
            step: "2",
            title: "连接照护团队",
            description: "患者邀请家人好友加入；支持团队接受邀请即可。",
          },
          manage: {
            step: "3",
            title: "共同管理健康",
            description: "上传文件、追踪症状、安全沟通，并获取 AI 洞察。",
          },
        },
      },
      testimonials: {
        heading: "真实故事带来希望与更好结果",
        description:
          "患者与家庭透过 Polaris 的 AI 研究分析与试验匹配，找到新的治疗选择。",
        list: {
          sarah: {
            quote:
              "Polaris 帮我找到一个原本绝不会注意到的临床试验。AI 说明它如何对我的情况有帮助，家人也陪在旁协助做决定，让我们重新看到希望。",
            author: "Sarah M.",
            role: "癌症患者",
          },
          david: {
            quote:
              "AI 的研究分析发现了母亲主治医师尚未提及的治疗方向。我们带着结果去门诊，治疗计划因此往更好的方向调整。",
            author: "David L.",
            role: "陪伴母亲的家属",
          },
          jennifer: {
            quote:
              "每周 Polaris 都会呈现与父亲状况相关的最新研究。我们知道自己没有错过潜在关键的疗法，支持团队仪表板也让全家都能掌握进度。",
            author: "Jennifer K.",
            role: "女儿与照护协调者",
          },
        },
      },
      cta: {
        heading: "现在就开启更佳治疗路径",
        description:
          "加入越来越多的患者，透过 AI 研究分析与临床试验匹配找到新的希望，并在家人支持下迈出每一步。",
        primaryCta: "立即免费体验",
        secondaryCta: "登录",
        footnote: "免费使用 · 无需信用卡 · 随时可取消",
      },
      footer: {
        description: "以 AI 与家人支持，陪伴患者走过治疗旅程。",
        product: {
          title: "产品",
          links: {
            patients: "患者方案",
            support: "支持团队",
            features: "功能",
            pricing: "定价",
          },
        },
        company: {
          title: "公司",
          links: {
            about: "关于我们",
            privacy: "隐私",
            terms: "条款",
            security: "安全",
          },
        },
        support: {
          title: "支持",
          links: {
            docs: "技术文档",
            help: "帮助中心",
            contact: "联系我们",
          },
        },
        legal:
          "© {year} {app}。基于 Cloudflare Workers、Drizzle ORM 与 React Router 构建。",
      },
    },
    auth: {
      common: {
        emailLabel: "邮箱",
        passwordLabel: "密码",
        nameLabel: "姓名",
        newPasswordLabel: "新密码",
        confirmPasswordLabel: "确认新密码",
        emailPlaceholder: "zhangsan@example.com",
        passwordPlaceholder: "••••••••••",
        namePlaceholder: "张三",
        forgotPasswordLink: "忘记密码？",
        backToSignIn: "← 返回登录",
        orContinue: "或使用以下方式继续",
        socialLoginWith: "使用 {provider} 登录",
        sessionExpired: "由于敏感操作，你的会话已过期。请重新登录以继续。",
      },
      signIn: {
        title: "登录你的账号",
        description: "欢迎回来！请先登录。",
        button: "登录",
        buttonLoading: "正在登录...",
        noAccount: "还没有账号？",
        noAccountCta: "立即注册",
      },
      signUp: {
        title: "创建你的账号",
        description: "告诉我们你是患者还是支持团队成员，以便个性化 Polaris。",
        roleLegend: "今天是谁在注册？",
        roleHelper:
          "选择最贴合的身份。支持团队包含家人、朋友与协助治疗的专业人士。",
        roles: {
          patient: {
            label: "患者或家属",
            description: "我正在与癌症共处，或协助家人管理治疗旅程。",
          },
          caregiver_support: {
            label: "支持团队",
            description: "我是患者支持网络的一员——家人、朋友或护理专业人员。",
          },
        },
        button: "注册",
        buttonLoading: "正在注册...",
        terms: {
          template: "点击继续即表示你同意我们的 {terms} 与 {privacy}。",
          termsLabel: "服务条款",
          privacyLabel: "隐私政策",
        },
        hasAccount: "已经有账号？",
        hasAccountCta: "登录",
      },
      forgotPassword: {
        title: "忘记密码？",
        description: "输入邮箱地址，我们会寄出密码重设链接。",
        placeholder: "输入邮箱",
        button: "发送重设链接",
        buttonLoading: "正在发送...",
      },
      resetPassword: {
        title: "重设密码",
        description: "请输入 8-32 个字符的新密码。",
        button: "重设密码",
        buttonLoading: "正在重设...",
      },
      completeProfile: {
        titleTemplate: "嗨 {name}，让我们为你定制 Polaris",
        description: "告诉我们你是患者还是支持团队成员，以便我们个性化仪表板。",
        roleLegend: "选择最适合你的身份",
        roleHelper: "支持团队包含协助照护的家人、朋友与医疗专业人员。",
        button: "保存并继续",
        buttonLoading: "正在更新角色...",
      },
    },
    notFound: {
      message: "哎呀！找不到此页面。",
      detail: "您要查找的页面似乎不存在或已被删除。",
    },
    todos: {
      title: "任务",
      addTask: "添加任务",
      createTaskTitle: "创建新任务",
      createTaskDescription: "添加一个包含详细信息、优先级和截止日期的新任务。",
      noTasksFound: "未找到任务",
      noTasksFoundDetail: "请尝试调整筛选器或创建新任务。",
      filters: {
        allTasks: "所有任务",
        overdue: "已逾期",
        dueToday: "今天到期",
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
        diet: "饮食",
        labWork: "化验",
        other: "其他",
      },
      form: {
        taskTitle: "任务标题",
        taskTitlePlaceholder: "输入任务描述",
        priority: "优先级",
        selectPriority: "选择优先级",
        category: "类别",
        selectCategory: "选择类别",
        dueDate: "截止日期（可选）",
        notes: "备注（可选）",
        notesPlaceholder: "添加其他详细信息或说明",
        addTask: "添加任务",
        addingTask: "正在添加...",
      },
      item: {
        overdueBy: "已逾期",
        due: "截止于",
      },
    },
    userNav: {
      homePage: "主页",
      accountSettings: "账户设置",
      adminPanel: "管理面板",
      logout: "登出",
    },
    dashboard: {
      title: "仪表板",
      uploadDocument: "上传文件",
      reviewTimeline: "查看时间线",
      inviteSupportTeam: "邀请支持团队成员",
      greeting: "嗨，{preferredName}！",
      sidebar: {
        patientHub: "患者中心",
        carePlanVersionTemplate: "照护计划 v{version}",
        items: {
          overview: "概览",
          documents: "文件中心",
          selfReports: "自我报告",
          timeline: "时间线",
          biomarkers: "生物标志物",
          guidelines: "指南",
          deepSearch: "深度搜索",
          trials: "临床试验",
          assistant: "助手",
          marketplace: "研发贡献",
        },
      },
      sidebarCaregiver: {
        supportHub: "支持团队中心",
        patientsCountTemplate: "患者（{count}）",
        items: { overview: "概览", myPatients: "我的患者", messages: "消息" },
        roleCard: {
          title: "支持团队角色",
          description: "你可以访问患者健康数据，并通过消息进行安全沟通。",
        },
      },
      overview: {
        title: "您的仪表板",
        breadcrumb: "概览",
        welcomeBack: "欢迎回来",
        healthSummary: "这是您当前的健康摘要。",
        pendingReviews: "待处理的审查",
        document: "文件",
        documents: "文件",
        upcomingEvents: "即将到来的事件",
        none: "无",
        assistantStatus: "助手状态",
        ready: "准备就绪",
        wakingUp: "正在唤醒",
        totalDocuments: "总文件数",
        timelineEventsTracked: "已跟踪的时间线事件",
        biomarkersTracked: "已跟踪的生物标志物",
        selfReportsThisWeek: "本周自我报告",
        latestDocuments: "最新文件",
        latestDocumentsDescription: "您最近添加的文件及其状态。",
        buildYourHealthRecord: "建立您的健康记录",
        buildYourHealthRecordDescription:
          "从上传您的第一份医疗记录开始。Polaris将自动整理并为您生成摘要和时间线条目。",
        uploadDocumentAction: "上传文件",
        autoExtractTip:
          "Polaris会自动提取诊断、药物和生物标志物，使它们在几秒钟内出现在整个中心。",
        untitledDocument: "无标题文件",
        uploaded: "已上传",
        recentTimelineEvents: "最近的时间线事件",
        recentTimelineEventsDescription: "您健康旅程中的关键里程碑和活动。",
        timelineStartsHere: "您的健康时间线从这里开始",
        timelineStartsHereDescription:
          "当您添加文件时，关键里程碑将自动出现。您还可以添加自己的事件，如约会或治疗。",
        openTimeline: "打开时间线",
        visitBrief: "需要访问摘要吗？",
        visitBriefDescription:
          "开始一个时间线条目，为您的下一次预约生成可打印的摘要。",
        createTimelineEntry: "创建时间线条目",
        biomarkerHighlights: "生物标志物亮点",
        biomarkerHighlightsDescription: "您最新的实验室结果和AI驱动的见解。",
        trackedBiomarker: "已跟踪的生物标志物",
        trackedBiomarkers: "已跟踪的生物标志物",
        flaggedValue: "标记值",
        flaggedValues: "标记值",
        trackFirstBiomarker: "跟踪您的第一个生物标志物",
        trackFirstBiomarkerDescription:
          "记录最近的实验室结果以跟踪趋势并获得有关重要变化的AI驱动警报。",
        logBiomarker: "记录生物标志物",
        baselineLabsTip:
          "带来过去90天的基线实验室数据—Polaris将立即突出显示超出范围的值。",
        observed: "观察到",
        range: "范围",
        selfReportedNotes: "自我报告的笔记",
        selfReportedNotesDescription: "您最近的症状条目和笔记。",
        entryLogged: "条目已记录",
        entriesLogged: "条目已记录",
        categoryTracked: "类别已跟踪",
        categoriesTracked: "类别已跟踪",
        highSeverityNote: "高严重性笔记",
        highSeverityNotes: "高严重性笔记",
        captureHowYouFeel: "捕捉您的感受",
        captureHowYouFeelDescription:
          "简短的每日笔记可帮助您的护理团队了解哪些方法有效。从症状、情绪或药物效果开始。",
        addSelfReport: "添加自我报告",
        sharingPatternTip:
          "与您的支持团队共享模式？标记您的笔记，以便他们在简报中收到更新。",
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
        description: "这是您管理邀请、查看更新和安全通信的空间。",
        activePatients: "活跃患者",
        secureAccess: "您拥有安全访问权限",
        pendingInvitations: "待处理的邀请",
        waitingResponse: "等待您的回复",
        unreadThreads: "未读线程",
        newMessages: "有新消息待查阅",
        activePatientsCount: "活跃患者 ({count})",
        secureAccessDescription: "您可以安全地访问以下患者。",
        readyToSupport: "准备支持",
        readyToSupportDescription:
          "一旦患者接受您加入其护理团队的邀请，他们将显示在此处。",
        pendingInvitationsCount: "待处理的邀请 ({count})",
        acceptInvitations: "接受这些邀请，开始在他们的健康旅程中进行协作。",
        allCaughtUp: "全部处理完毕",
        noPendingInvitations: "您目前没有待处理的邀请。",
        relationship: "关系：",
        unreadMessages: "未读消息",
        upToDate: "最新",
        joined: "已加入",
        invited: "已邀请",
        viewMessages: "查看消息",
        manageAccess: "管理访问权限",
        invitationPending: "邀请待处理",
        reviewInvitation: "查看邀请",
        justNow: "刚才",
      },
      documents: {
        title: "文档中心",
        breadcrumb: "文档",
        pageTitle: "您的文档中心",
        pageDescription:
          "这是您所有健康记录的中央空间。跟踪其状态并查看生成的AI驱动的见解。",
        upload: {
          dragDrop: "将文档拖放到此处，或 ",
          browse: "浏览文件",
          acceptsTemplate: "支持 PDF、JPEG、PNG · 单个文件最大 {size}MB",
          features: {
            triage: {
              title: "智能分拣",
              description: "上传后立即进入 AI 提取队列。",
            },
            storage: {
              title: "安全存储",
              description:
                "文件静态加密，且不会离开你的 Cloudflare 区域。",
            },
          },
        },
        detail: {
          metaTitle: "文档",
          metaTitleDocument: "文档",
          breadcrumb: "文档",
          breadcrumbDocument: "文档详细信息",
          backToDocuments: "返回文档",
          document: "文档",
          documentDetail: "文档详细信息",
          uploaded: "已上传",
          source: "来源",
          assistantQuickTake: "助手快速摘要",
          notSummarized: "此文档尚未摘要。重试提取以生成叙述视图。",
          tokensProcessed: "已处理 {count} 个令牌",
          highlightedFindings: "突出显示的发现",
          fullText: "全文",
          clinicalNotes: "临床笔记",
          original: "原始文件",
          inlineViewer: "内联查看器",
          structuredTextNotAvailable:
            "此文档的结构化文本尚不可用。OCR完成后重试提取。",
          reviewTab: "审阅",
          reviewInstructions:
            "在下方编辑 Markdown 摘要。更改内容将替换“全文”选项卡中显示的 Gemini 输出。",
          reviewPlaceholder: "添加整理后的 Markdown，供患者和助手查看。",
          markAsReviewed: "标记为已审阅",
          reviewOptionalLabel: "可选步骤",
          notReviewedYet: "尚未审阅。",
          reviewStatusNotReviewed: "未审阅",
          reviewedByCareTeam: "护理团队已审阅",
          reprocessWithGemini: "使用 Gemini 重新处理",
          reprocessing: "正在重新处理…",
          extractionDetails: "提取详情",
          extractionModelLabel: "模型",
          extractionLatencyLabel: "延迟",
          extractionFileSizeLabel: "文件大小",
          extractionStrategyLabel: "策略",
          extractionReviewedLabel: "审阅状态",
          manualReviewLabel: "手动审阅",
          geminiPdfLabel: "Gemini PDF",
          geminiImageLabel: "Gemini 图像",
          downloadOriginal: "下载原始文件",
          addNotePlaceholder: "添加注释或观察...",
          contextOptional: "上下文（可选）",
          useSelectedText: "使用选定的文本",
          pasteExcerptPlaceholder: "粘贴相关摘录或让Polaris捕获重点。",
          maxCharacters: "最多500个字符。选择将与您的笔记一起保存。",
          saving: "正在保存...",
          saveNote: "保存笔记",
          notesAndHighlights: "笔记和重点",
          noAnnotations: "尚无注释。捕获要点或问题与您的护理团队讨论。",
          added: "已添加",
          documentMetadata: "文档元数据",
          operationalDetails: "操作细节和跟踪。",
          priority: "优先级",
          version: "v{version}",
          uploadedLabel: "已上传",
          checksum: "校验和",
          lastUpdate: "最后更新",
          archived: "已存档",
          downloadOriginalButton: "下载原始文件",
          openInNewTab: "在新标签页中打开",
          documentDetails: "文档详细信息",
          titleLabel: "标题",
          titlePlaceholder: "例如 MRI报告",
          documentTypeLabel: "文档类型",
          documentTypePlaceholder: "实验室结果、影像、转诊...",
          saveChanges: "保存更改",
          retryIngestion: "重试提取",
          requeuing: "正在重新排队...",
          retryIngestionDescription:
            "将此文档重新发送到提取队列。如果处理卡住或最近失败，请使用此功能。",
          returnToStandardPriority: "恢复为标准优先级",
          escalateToHighPriority: "提升为高优先级",
          standardPriorityDescription: "标准优先级通过常规批处理队列路由文档。",
          highPriorityDescription: "高优先级将文档移动到加速队列。",
          updating: "正在更新...",
          dangerZone: "危险区域",
          dangerZoneDescription: "删除此文档将删除关联的见解。",
          deleteDocument: "删除文档",
          deleteDocumentTitle: "删除此文档？",
          deleteDocumentDescription:
            "此操作无法撤消。原始文件、注释和AI见解将被删除。",
          cancel: "取消",
          delete: "删除",
          deleting: "正在删除...",
          aiInsight: "AI见解",
          summariesGenerated: "从丰富的文档内容生成的摘要。",
          notProcessed: "此文档尚未由助手处理。",
          tokensProcessedLabel: "已处理令牌：{count}",
          processingHistory: "处理历史",
          queueAttempts: "队列尝试、重试和错误信息。",
          noJobs: "此文档尚无作业记录。",
          queued: "已排队",
          status: "状态",
          attempts: "尝试次数",
          completed: "已完成",
          error: "错误",
          extractedEntities: "提取的实体",
          structuredValues: "分析期间捕获的结构化值。",
          noEntities: "未提取结构化实体。",
          type: "类型",
          value: "值",
          confidence: "置信度",
          revisionHistory: "修订历史",
          loggedActions: "此文档的日志操作和版本事件。",
          exportAudit: "导出审计（CSV）",
          noRevisions: "尚无修订事件记录。",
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
          all: "全部时间",
          last3m: "近 3 个月",
          last6m: "近 6 个月",
          last1y: "近 1 年",
        },
        dateAgo: {
          today: "今天",
          daysAgoTemplate: "{count} 天前",
        },
        moreEventsTemplate: "+{count} 个事件",
        eventTypes: {
          milestone: "里程碑",
          document: "文档",
          biomarker: "生物标志物",
          appointment: "预约",
          treatment: "治疗",
          alert: "警报",
          medication: "用药",
          diagnosis: "诊断",
          test: "检查",
          scan: "影像",
          consultation: "会诊",
          surgery: "手术",
        },
        status: {
          completed: "已完成",
          pending: "待处理",
          cancelled: "已取消",
          upcoming: "即将进行",
        },
        severity: {
          low: "低",
          medium: "中",
          high: "高",
        },
        filters: {
          label: "Filtrer les événements de la chronologie",
          placeholder: "Filtrer par type d’événement",
          allEvents: "Tous les événements",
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
            status: "状态",
          },
        },
      },
      selfReports: {
        breadcrumb: "Self reports",
        pageTitle: "Self-reported notes",
        pageDescription:
          "Daily symptoms, wellbeing updates, and patient-entered notes.",
        filter: {
          label: "Filtrer les auto‑rapports",
          placeholder: "Filtrer par catégorie",
          all: "Toutes les catégories",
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
            draftedDescription:
              "我们已为该指南添加面向临床的意见。",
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
            analyzeToastDescription:
              "正在重建 NCCN 对齐度，请稍后刷新查看。",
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
            geminiWithSearch: "Gemini 2.5 + Google 搜索",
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
          disclaimer:
            "深度搜索包含 3 个自动研究轮次。结果不构成医疗建议。",
          emptyTitle: "深度搜索报告",
          emptyDescription: "选择一个以往搜索查看结果。",
          emptyHelper:
            "开始一个新的深度搜索以生成带内联引文的研究报告。",
          headerTitle: "Gemini 深度搜索",
          status: { completed: "已完成", failed: "失败", researching: "研究中" },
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
            description:
              "每一轮都基于上一轮，逐步发现质量更高的证据。",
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
            description:
              "所有轮次完成后生成的 Markdown 导出，包含内联引文。",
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
        badge: "Recherche et essais cliniques propulsés par l’IA",
        title: "Maîtrisez votre parcours de santé",
        highlight: "Propulsé par l’IA, guidé par vous",
        description:
          "Polaris remet les rênes entre vos mains. Notre IA livre des informations profondes et personnalisées pour dépasser l’acceptation passive et prendre des décisions éclairées avec assurance.",
        primaryCta: "Essayez gratuitement dès aujourd’hui",
        secondaryCta: "Voir le fonctionnement",
        trustBadges: [
          "Accès gratuit au départ",
          "Aucune carte requise",
          "Sécurité conforme HIPAA",
        ],
      },
      patients: {
        badge: "Pour les patients",
        heading:
          "Nous vous aidons à trouver de meilleures options thérapeutiques",
        description:
          "En combinant l’analyse de recherche la plus récente et le soutien de vos proches, Polaris vous accompagne de la compréhension du diagnostic jusqu’à la découverte d’essais cliniques porteurs d’espoir.",
        cta: "Commencer en tant que patient",
        features: {
          aiCompanion: {
            title: "Compagnon santé IA personnalisé",
            description:
              "Votre assistant IA comprend toute votre histoire médicale. Il analyse les publications, explique les résultats, prépare les rendez-vous et repère des traitements ainsi que des essais adaptés.",
          },
          supportTeam: {
            title: "Votre cercle de soutien, toujours présent",
            description:
              "Vous n’êtes jamais seul. Invitez famille et amis pour organiser les rendez-vous, suivre les traitements et décider ensemble.",
          },
          documentHub: {
            title: "Centre documentaire centralisé",
            description:
              "Importez, classez et partagez vos dossiers en toute sécurité. Analyses, imageries et comptes rendus restent accessibles en un même endroit.",
          },
        },
      },
      caregivers: {
        badge: "Pour les aidants",
        heading: "Soutenez vos proches avec confiance",
        description:
          "Qu’il s’agisse d’un membre de la famille ou d’un ami, Polaris offre les outils et les éclairages nécessaires pour fournir le meilleur accompagnement possible.",
        cta: "Rejoindre l’équipe de soutien",
        features: {
          monitor: {
            title: "Suivez plusieurs patients",
            description:
              "Une vue tableau de bord pour chaque patient qui vous a invité. Surveillez la situation sans appels ni messages.",
          },
          coordinate: {
            title: "Coordonnez les soins sans friction",
            description:
              "Discutez directement avec les patients. Recevez des mises à jour en temps réel sur les symptômes, traitements et rendez-vous.",
          },
          assistant: {
            title: "Assistant IA pour équipes de soutien",
            description:
              "Accédez aux tendances, aux analyses et aux rappels avant consultation pour savoir exactement quelles questions poser.",
          },
        },
      },
      howItWorks: {
        heading: "Prêt en quelques minutes",
        description:
          "Aucune configuration complexe ni formation. Inscrivez-vous et commencez à coordonner les soins immédiatement.",
        steps: {
          create: {
            step: "1",
            title: "Créez votre compte",
            description:
              "Inscrivez-vous en tant que patient ou membre du soutien en moins de deux minutes.",
          },
          connect: {
            step: "2",
            title: "Connectez votre équipe",
            description:
              "Les patients invitent famille et amis. Les aidants acceptent simplement l’invitation.",
          },
          manage: {
            step: "3",
            title: "Gérez la santé ensemble",
            description:
              "Importez des documents, suivez les symptômes, discutez en toute sécurité et profitez d’insights IA.",
          },
        },
      },
      testimonials: {
        heading: "Des témoignages d’espoir et de meilleurs résultats",
        description:
          "Des patients et familles qui ont découvert de nouvelles options grâce à la recherche et au matching d’essais cliniques par IA.",
        list: {
          sarah: {
            quote:
              "Polaris m’a orientée vers un essai clinique que je n’aurais jamais trouvé seule. L’IA a expliqué en quoi il convenait à mon cas, et ma famille m’a aidée à décider. Cela nous a redonné espoir.",
            author: "Sarah M.",
            role: "Patiente atteinte de cancer",
          },
          david: {
            quote:
              "L’analyse IA a mis en lumière une nouvelle approche thérapeutique que le médecin de ma mère n’avait pas encore évoquée. Nous l’avons apportée en consultation et le plan de traitement s’en est trouvé amélioré.",
            author: "David L.",
            role: "Accompagne sa mère",
          },
          jennifer: {
            quote:
              "Chaque semaine, Polaris nous montre les recherches pertinentes pour l’état de mon père. Nous savons que nous ne passons pas à côté de traitements importants et notre famille reste synchronisée grâce au tableau de bord.",
            author: "Jennifer K.",
            role: "Fille et coordinatrice de soins",
          },
        },
      },
      cta: {
        heading: "Entamez dès aujourd’hui un parcours de soins plus riche",
        description:
          "Rejoignez les patients qui trouvent un nouvel espoir grâce à l’analyse de recherche et au matching d’essais cliniques par IA, soutenus par leurs proches à chaque étape.",
        primaryCta: "Essayez gratuitement dès aujourd’hui",
        secondaryCta: "Se connecter",
        footnote:
          "Offre gratuite • Sans carte bancaire • Résiliable à tout moment",
      },
      footer: {
        description:
          "Nous aidons les patients à naviguer leur parcours de soins grâce à l’IA et au soutien de leurs proches.",
        product: {
          title: "Produit",
          links: {
            patients: "Pour les patients",
            support: "Pour les aidants",
            features: "Fonctionnalités",
            pricing: "Tarifs",
          },
        },
        company: {
          title: "Entreprise",
          links: {
            about: "À propos",
            privacy: "Confidentialité",
            terms: "Conditions",
            security: "Sécurité",
          },
        },
        support: {
          title: "Support",
          links: {
            docs: "Documentation",
            help: "Centre d’aide",
            contact: "Contactez-nous",
          },
        },
        legal:
          "© {year} {app}. Construit avec Cloudflare Workers, Drizzle ORM et React Router.",
      },
    },
    auth: {
      common: {
        emailLabel: "E-mail",
        passwordLabel: "Mot de passe",
        nameLabel: "Nom",
        newPasswordLabel: "Nouveau mot de passe",
        confirmPasswordLabel: "Confirmez le mot de passe",
        emailPlaceholder: "prenom@exemple.com",
        passwordPlaceholder: "••••••••••",
        namePlaceholder: "Jean Dupont",
        forgotPasswordLink: "Mot de passe oublié ?",
        backToSignIn: "← Retour à la connexion",
        orContinue: "Ou continuer avec",
        socialLoginWith: "Se connecter avec {provider}",
        sessionExpired:
          "Votre session a expiré pour une action sensible. Veuillez vous reconnecter.",
      },
      signIn: {
        title: "Connectez-vous à votre compte",
        description: "Ravi de vous revoir. Merci de vous identifier.",
        button: "Se connecter",
        buttonLoading: "Connexion...",
        noAccount: "Pas encore de compte ?",
        noAccountCta: "Inscrivez-vous",
      },
      signUp: {
        title: "Créez votre compte",
        description:
          "Indiquez si vous êtes le patient ou un membre de l’équipe de soutien afin de personnaliser Polaris.",
        roleLegend: "Qui s’inscrit aujourd’hui ?",
        roleHelper:
          "Choisissez le rôle qui vous décrit le mieux. L’équipe de soutien inclut famille, amis ou professionnels de santé.",
        roles: {
          patient: {
            label: "Patient ou proche",
            description:
              "Je vis avec le cancer ou j’aide ma famille à gérer notre parcours de soins.",
          },
          caregiver_support: {
            label: "Équipe de soutien",
            description:
              "Je fais partie du réseau du patient — famille, amis ou professionnels.",
          },
        },
        button: "Créer un compte",
        buttonLoading: "Création du compte...",
        terms: {
          template:
            "En continuant, vous acceptez nos {terms} et notre {privacy}.",
          termsLabel: "Conditions d’utilisation",
          privacyLabel: "Politique de confidentialité",
        },
        hasAccount: "Déjà inscrit ?",
        hasAccountCta: "Se connecter",
      },
      forgotPassword: {
        title: "Mot de passe oublié ?",
        description:
          "Saisissez votre adresse e-mail et nous vous enverrons un lien de réinitialisation.",
        placeholder: "Votre e-mail",
        button: "Envoyer le lien",
        buttonLoading: "Envoi en cours...",
      },
      resetPassword: {
        title: "Réinitialisez votre mot de passe",
        description:
          "Choisissez un nouveau mot de passe entre 8 et 32 caractères.",
        button: "Réinitialiser",
        buttonLoading: "Réinitialisation...",
      },
      completeProfile: {
        titleTemplate: "Bonjour {name}, personnalisons Polaris",
        description:
          "Indiquez si vous êtes patient ou membre du soutien pour adapter votre tableau de bord.",
        roleLegend: "Choisissez le rôle qui vous convient",
        roleHelper:
          "L’équipe de soutien inclut famille, amis et professionnels impliqués.",
        button: "Enregistrer et continuer",
        buttonLoading: "Mise à jour du rôle...",
      },
    },
    notFound: {
      message: "Oups ! Page non trouvée.",
      detail:
        "Il semble que la page que vous recherchez n'existe pas ou a peut-être été supprimée.",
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
      greeting: "Bonjour, {preferredName} !",
      sidebar: {
        patientHub: "Espace patient",
        carePlanVersionTemplate: "Plan de soins v{version}",
        items: {
          overview: "Aperçu",
          documents: "Centre de documents",
          selfReports: "Auto‑évaluations",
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
            analyzeToastTitle: "Analyse des lignes directrices démarrée",
            analyzeToastDescription:
              "Reconstruction de l’alignement NCCN en cours. Actualisez bientôt.",
            analyzeToastErrorTitle: "Impossible de démarrer l’analyse",
            analyzeToastErrorDescription:
              "Réessayez ou contactez le support.",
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
        badge: "KI-gestützte Forschung & Studienvermittlung",
        title: "Behalte deine Gesundheitsreise im Griff",
        highlight: "Von KI unterstützt, von dir bestimmt",
        description:
          "Polaris gibt dir und deiner Familie die Kontrolle zurück. Unsere KI liefert tiefe, personalisierte Einblicke, damit du nicht länger nur reagierst, sondern fundierte Entscheidungen treffen kannst.",
        primaryCta: "Heute kostenlos starten",
        secondaryCta: "So funktioniert es",
        trustBadges: [
          "Kostenlos beginnen",
          "Keine Kreditkarte nötig",
          "HIPAA-konforme Sicherheit",
        ],
      },
      patients: {
        badge: "Für Patient:innen",
        heading: "Wir helfen dir, bessere Behandlungsoptionen zu finden",
        description:
          "Durch modernste KI-Forschung und das Netzwerk deiner Liebsten begleitet dich Polaris vom Verständnis der Diagnose bis zur Suche nach passenden klinischen Studien.",
        cta: "Als Patient:in starten",
        features: {
          aiCompanion: {
            title: "Personalisierter KI-Gesundheitsbegleiter",
            description:
              "Dein KI-Assistent kennt deine Krankengeschichte, analysiert Studien, erklärt Befunde, bereitet Arzttermine vor und findet individuelle Therapien sowie Studien.",
          },
          supportTeam: {
            title: "Dein Support-Team, immer erreichbar",
            description:
              "Du bist nicht allein. Lade Familie und Freund:innen ein, Termine zu koordinieren, Therapien zu verfolgen und gemeinsam zu entscheiden.",
          },
          documentHub: {
            title: "Zentrales Dokumentencenter",
            description:
              "Lade medizinische Unterlagen sicher hoch, organisiere sie und teile sie. Laborwerte, Bildgebung und Berichte bleiben an einem Ort verfügbar.",
          },
        },
      },
      caregivers: {
        badge: "Für Unterstützer:innen",
        heading: "Begleite deine Liebsten mit Zuversicht",
        description:
          "Ob Familienmitglied oder Freund: Polaris liefert Werkzeuge und Einblicke, damit du bestmöglich unterstützen kannst.",
        cta: "Support-Team beitreten",
        features: {
          monitor: {
            title: "Mehrere Patient:innen im Blick",
            description:
              "Dashboard-Ansicht für alle, die dich eingeladen haben. Status auf einen Blick – ganz ohne Anrufe oder Nachrichten.",
          },
          coordinate: {
            title: "Pflege mühelos koordinieren",
            description:
              "Direkte Nachrichten mit Patient:innen. Erhalte Echtzeit-Updates zu Symptomen, Medikamenten und Terminen.",
          },
          assistant: {
            title: "KI-Assistent für Support-Teams",
            description:
              "Erhalte datenbasierte Insights, Trendanalysen und Vorbereitungshilfen für Arztbesuche – inklusive Fragenleitfaden.",
          },
        },
      },
      howItWorks: {
        heading: "In Minuten einsatzbereit",
        description:
          "Keine komplexe Einrichtung, keine Schulung. Einfach registrieren und mit der Koordination beginnen.",
        steps: {
          create: {
            step: "1",
            title: "Konto erstellen",
            description:
              "Registriere dich als Patient:in oder Unterstützer:in in unter zwei Minuten.",
          },
          connect: {
            step: "2",
            title: "Team verbinden",
            description:
              "Patient:innen laden Familie und Freund:innen ein. Unterstützer:innen akzeptieren die Einladung.",
          },
          manage: {
            step: "3",
            title: "Gesundheit gemeinsam managen",
            description:
              "Dokumente hochladen, Symptome verfolgen, sicher chatten und KI-Insights erhalten.",
          },
        },
      },
      testimonials: {
        heading: "Echte Geschichten voller Hoffnung",
        description:
          "Patient:innen und Familien, die dank KI-Forschung neue Therapien und Studien gefunden haben.",
        list: {
          sarah: {
            quote:
              "Polaris hat mich auf eine klinische Studie aufmerksam gemacht, die ich selbst nie gefunden hätte. Die KI erklärte, warum sie zu meinem Fall passt, und meine Familie half bei der Entscheidung. Das schenkte uns Hoffnung.",
            author: "Sarah M.",
            role: "Krebspatientin",
          },
          david: {
            quote:
              "Die Analyse entdeckte einen neuen Therapieansatz, den der Arzt meiner Mutter noch nicht erwähnt hatte. Wir brachten ihn zum Termin mit – der Behandlungsplan wurde dadurch deutlich verbessert.",
            author: "David L.",
            role: "Begleiter seiner Mutter",
          },
          jennifer: {
            quote:
              "Jede Woche zeigt uns Polaris die aktuellste Forschung zu der Erkrankung meines Vaters. Wir fühlen uns sicher, nichts zu verpassen, und das Dashboard hält unsere ganze Familie informiert.",
            author: "Jennifer K.",
            role: "Tochter & Care-Coordinatorin",
          },
        },
      },
      cta: {
        heading: "Starte jetzt deinen Weg zu besseren Therapien",
        description:
          "Schließe dich den Patient:innen an, die mit KI-Analysen und Studienmatching neue Hoffnung finden – unterstützt von ihren Liebsten.",
        primaryCta: "Heute kostenlos starten",
        secondaryCta: "Anmelden",
        footnote: "Kostenlos • Keine Karte nötig • Jederzeit kündbar",
      },
      footer: {
        description:
          "Wir helfen Patient:innen, ihren Behandlungsweg mit KI und familiärer Unterstützung zu meistern.",
        product: {
          title: "Produkt",
          links: {
            patients: "Für Patient:innen",
            support: "Für Unterstützer:innen",
            features: "Funktionen",
            pricing: "Preise",
          },
        },
        company: {
          title: "Unternehmen",
          links: {
            about: "Über uns",
            privacy: "Datenschutz",
            terms: "Bedingungen",
            security: "Sicherheit",
          },
        },
        support: {
          title: "Support",
          links: {
            docs: "Dokumentation",
            help: "Hilfe-Center",
            contact: "Kontakt",
          },
        },
        legal:
          "© {year} {app}. Erstellt mit Cloudflare Workers, Drizzle ORM und React Router.",
      },
    },
    auth: {
      common: {
        emailLabel: "E-Mail",
        passwordLabel: "Passwort",
        nameLabel: "Name",
        newPasswordLabel: "Neues Passwort",
        confirmPasswordLabel: "Passwort bestätigen",
        emailPlaceholder: "max@example.com",
        passwordPlaceholder: "••••••••••",
        namePlaceholder: "Max Mustermann",
        forgotPasswordLink: "Passwort vergessen?",
        backToSignIn: "← Zurück zur Anmeldung",
        orContinue: "Oder weiter mit",
        socialLoginWith: "Anmelden mit {provider}",
        sessionExpired:
          "Deine Sitzung ist für eine sensible Aktion abgelaufen. Bitte erneut anmelden.",
      },
      signIn: {
        title: "Melde dich bei deinem Konto an",
        description: "Willkommen zurück! Bitte melde dich an.",
        button: "Anmelden",
        buttonLoading: "Anmeldung läuft...",
        noAccount: "Noch kein Konto?",
        noAccountCta: "Registrieren",
      },
      signUp: {
        title: "Erstelle dein Konto",
        description:
          "Sag uns, ob du Patient:in oder Unterstützer:in bist, damit Polaris personalisiert werden kann.",
        roleLegend: "Wer registriert sich heute?",
        roleHelper:
          "Wähle die Rolle, die am besten passt. Das Support-Team umfasst Familie, Freund:innen und Fachkräfte.",
        roles: {
          patient: {
            label: "Patient:in oder Angehörige:r",
            description:
              "Ich lebe mit Krebs oder unterstütze meine Familie bei unserer Behandlung.",
          },
          caregiver_support: {
            label: "Support-Team",
            description:
              "Ich gehöre zum Netzwerk des Patienten – Familie, Freund:in oder Fachperson.",
          },
        },
        button: "Registrieren",
        buttonLoading: "Registrierung läuft...",
        terms: {
          template:
            "Mit „Weiter“ stimmst du unseren {terms} und unserer {privacy} zu.",
          termsLabel: "Nutzungsbedingungen",
          privacyLabel: "Datenschutzerklärung",
        },
        hasAccount: "Bereits ein Konto?",
        hasAccountCta: "Anmelden",
      },
      forgotPassword: {
        title: "Passwort vergessen?",
        description:
          "Gib deine E-Mail-Adresse ein und wir senden dir einen Link zum Zurücksetzen.",
        placeholder: "E-Mail eingeben",
        button: "Link senden",
        buttonLoading: "Sende...",
      },
      resetPassword: {
        title: "Setze dein Passwort zurück",
        description: "Dein neues Passwort muss 8–32 Zeichen lang sein.",
        button: "Passwort zurücksetzen",
        buttonLoading: "Wird zurückgesetzt...",
      },
      completeProfile: {
        titleTemplate: "Hallo {name}, lass uns Polaris personalisieren",
        description:
          "Sag uns, ob du Patient:in oder Teil des Support-Teams bist, damit wir das Dashboard anpassen können.",
        roleLegend: "Wähle die passende Rolle",
        roleHelper:
          "Zum Support-Team zählen Familie, Freund:innen und Gesundheitsprofis.",
        button: "Speichern und weiter",
        buttonLoading: "Rolle wird aktualisiert...",
      },
    },
    notFound: {
      message: "Hoppla! Seite nicht gefunden.",
      detail:
        "Die gesuchte Seite scheint nicht zu existieren oder wurde möglicherweise entfernt.",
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
      greeting: "Hallo, {preferredName}!",
      sidebar: {
        patientHub: "Patientenbereich",
        carePlanVersionTemplate: "Versorgungsplan v{version}",
        items: {
          overview: "Übersicht",
          documents: "Dokumenten‑Hub",
          selfReports: "Selbstberichte",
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
          acceptsTemplate: "Unterstützt PDF, JPEG, PNG · jeweils bis zu {size} MB",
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
          description: "Beschreiben Sie die klinische Fragestellung oder Entscheidung.",
          placeholder:
            "Beispiel: Zielgerichtete Therapien und Kombinationsstrategien für metastasierten ER+/HER2- Brustkrebs nach CDK4/6‑Progress.",
          button: "Tiefensuche starten",
          buttonLoading: "Tiefensuche wird gestartet…",
          helper:
            "Wir führen drei Runden einer Gemini‑Tiefensuche mit Google‑Grounding durch: breit starten, vielversprechende Spuren vertiefen, anschließend mit Fallberichten und Studien validieren.",
          badges: {
            geminiWithSearch: "Gemini 2.5 + Google Search",
            rounds: "Runden: 3",
            references: "Referenzen: Inline‑Zitate + kuratierte Quellen",
          },
          toastSuccess:
            "Tiefensuche in die Warteschlange gestellt. Wir benachrichtigen Sie nach Abschluss.",
          toastError: "Tiefensuche konnte nicht gestartet werden. Bitte erneut versuchen.",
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
          emptyDescription: "Wählen Sie eine frühere Suche, um Ergebnisse anzuzeigen.",
          emptyHelper:
            "Starten Sie eine neue Tiefensuche, um einen Bericht mit Inline‑Zitaten zu generieren.",
          headerTitle: "Gemini Tiefensuche",
          status: {
            completed: "Abgeschlossen",
            failed: "Fehlgeschlagen",
            researching: "Recherche läuft",
          },
          progressLabel: "Rundenfortschritt",
          patientContext: {
            title: "Patientenkontext",
            description: "Schnappschuss + Biomarker, die dem Recherche‑Worker übermittelt wurden.",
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
            pending: "Der Abschlussbericht erscheint, sobald alle Runden beendet sind.",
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
        badge: "AI による研究解析と臨床試験マッチング",
        title: "自分の治療の旅を主導しよう",
        highlight: "AI が支え、あなたが舵を取る",
        description:
          "Polaris はあなたと家族に主導権を取り戻します。AI が深く個別化された洞察を提供し、受け身ではなく自信をもって健康を選択できるようにします。",
        primaryCta: "今すぐ無料で始める",
        secondaryCta: "仕組みを見る",
        trustBadges: [
          "無料で利用開始",
          "クレジットカード不要",
          "HIPAA に準拠したセキュリティ",
        ],
      },
      patients: {
        badge: "患者向け",
        heading: "より良い治療選択を見つけるお手伝いをします",
        description:
          "最先端の AI 研究解析と大切な人のサポートを組み合わせ、診断の理解から希望につながる臨床試験探しまで Polaris が伴走します。",
        cta: "患者として始める",
        features: {
          aiCompanion: {
            title: "パーソナライズされた AI ヘルスコンパニオン",
            description:
              "AI アシスタントがあなたの全ての経過を把握。研究を読み解き、検査結果を説明し、受診準備を整え、個別の治療や臨床試験を提案します。",
          },
          supportTeam: {
            title: "いつでもそばにいるサポートチーム",
            description:
              "家族や友人を招待して、予約や治療の進捗を一緒に管理。大事な決断もみんなで納得して行えます。",
          },
          documentHub: {
            title: "医療ドキュメントを一元管理",
            description:
              "検査結果から画像データまで、安全にアップロードして整理・共有。必要な情報をいつでもまとめて確認できます。",
          },
        },
      },
      caregivers: {
        badge: "サポートチーム向け",
        heading: "大切な人を安心して支えられるように",
        description:
          "家族でも友人でも、Polaris は最善のサポートを行うためのツールと洞察を提供します。",
        cta: "サポートチームに参加",
        features: {
          monitor: {
            title: "複数の患者を一目で把握",
            description:
              "招待された患者をダッシュボードで一覧表示。電話やメッセージなしで状況を確認できます。",
          },
          coordinate: {
            title: "ケアをスムーズに調整",
            description:
              "患者と直接メッセージをやり取りし、症状・薬・予定をリアルタイムで共有。",
          },
          assistant: {
            title: "サポートチームのための AI アシスタント",
            description:
              "データに基づく洞察やトレンド、受診準備のポイントを提供し、聞くべき質問がすぐにわかります。",
          },
        },
      },
      howItWorks: {
        heading: "数分でスタート",
        description:
          "複雑な設定やトレーニングは不要。登録すればすぐにケアの調整を始められます。",
        steps: {
          create: {
            step: "1",
            title: "アカウント作成",
            description:
              "患者またはサポートメンバーとして登録。所要時間は 2 分以内です。",
          },
          connect: {
            step: "2",
            title: "ケアチームをつなぐ",
            description:
              "患者は家族や友人を招待。サポート側は招待を承諾するだけです。",
          },
          manage: {
            step: "3",
            title: "一緒に健康を管理",
            description:
              "書類のアップロード、症状トラッキング、安全なメッセージ、AI インサイトを活用。",
          },
        },
      },
      testimonials: {
        heading: "希望と成果につながったリアルな声",
        description:
          "Polaris の AI 研究解析と試験マッチングで新しい選択肢を見つけた患者と家族のストーリーです。",
        list: {
          sarah: {
            quote:
              "Polaris が、私一人では辿り着けなかった臨床試験を紹介してくれました。AI が私のケースにどう役立つか説明してくれ、家族も一緒に決断を支えてくれました。希望が戻りました。",
            author: "Sarah M.",
            role: "がん患者",
          },
          david: {
            quote:
              "AI 解析が、母の主治医がまだ話していなかった新しい治療方針を見つけました。診察に持参したことで、治療計画が大きく良い方向に変わりました。",
            author: "David L.",
            role: "母を支える家族",
          },
          jennifer: {
            quote:
              "毎週 Polaris が父の病状に関連する最新研究を届けてくれるので、重要な治療機会を逃していないと実感できます。サポート用ダッシュボードで家族全員が情報を共有できています。",
            author: "Jennifer K.",
            role: "娘・ケアコーディネーター",
          },
        },
      },
      cta: {
        heading: "今こそ、より良い治療への一歩を",
        description:
          "AI 研究分析と臨床試験マッチングで新たな希望を見つけた患者たちに加わり、家族の支えとともに前進しましょう。",
        primaryCta: "今すぐ無料で始める",
        secondaryCta: "ログイン",
        footnote: "無料で開始 • クレジットカード不要 • いつでも解約可",
      },
      footer: {
        description: "AI と家族の支えで、患者の治療の旅を導きます。",
        product: {
          title: "プロダクト",
          links: {
            patients: "患者向け",
            support: "サポートチーム向け",
            features: "機能",
            pricing: "料金",
          },
        },
        company: {
          title: "会社情報",
          links: {
            about: "会社概要",
            privacy: "プライバシー",
            terms: "利用規約",
            security: "セキュリティ",
          },
        },
        support: {
          title: "サポート",
          links: {
            docs: "ドキュメント",
            help: "ヘルプセンター",
            contact: "お問い合わせ",
          },
        },
        legal:
          "© {year} {app}。Cloudflare Workers、Drizzle ORM、React Router で構築されています。",
      },
    },
    auth: {
      common: {
        emailLabel: "メールアドレス",
        passwordLabel: "パスワード",
        nameLabel: "氏名",
        newPasswordLabel: "新しいパスワード",
        confirmPasswordLabel: "新しいパスワードの確認",
        emailPlaceholder: "taro@example.com",
        passwordPlaceholder: "••••••••••",
        namePlaceholder: "山田太郎",
        forgotPasswordLink: "パスワードをお忘れですか？",
        backToSignIn: "← ログインに戻る",
        orContinue: "または以下で続行",
        socialLoginWith: "{provider} でログイン",
        sessionExpired:
          "重要な操作のためセッションが期限切れになりました。再度ログインしてください。",
      },
      signIn: {
        title: "アカウントにログイン",
        description: "お帰りなさい。ログインして続行してください。",
        button: "ログイン",
        buttonLoading: "ログイン中...",
        noAccount: "アカウントをお持ちでない場合",
        noAccountCta: "新規登録",
      },
      signUp: {
        title: "アカウントを作成",
        description:
          "患者として参加するか、サポートチームかを教えてください。Polaris を最適化します。",
        roleLegend: "今日はどなたが登録しますか？",
        roleHelper:
          "最も近い役割を選択してください。サポートチームには家族・友人・医療従事者が含まれます。",
        roles: {
          patient: {
            label: "患者または家族",
            description:
              "がんと向き合っている、もしくは家族の治療を支援しています。",
          },
          caregiver_support: {
            label: "サポートチーム",
            description:
              "患者を支えるネットワークの一員です（家族・友人・ケア専門職など）。",
          },
        },
        button: "登録",
        buttonLoading: "登録中...",
        terms: {
          template:
            "続行をクリックすると {terms} と {privacy} に同意したことになります。",
          termsLabel: "利用規約",
          privacyLabel: "プライバシーポリシー",
        },
        hasAccount: "すでにアカウントをお持ちですか？",
        hasAccountCta: "ログイン",
      },
      forgotPassword: {
        title: "パスワードをお忘れですか？",
        description:
          "メールアドレスを入力すると、リセット用リンクをお送りします。",
        placeholder: "メールアドレス",
        button: "リセットリンクを送信",
        buttonLoading: "送信中...",
      },
      resetPassword: {
        title: "パスワードを再設定",
        description: "8〜32 文字の新しいパスワードを入力してください。",
        button: "パスワードを再設定",
        buttonLoading: "再設定中...",
      },
      completeProfile: {
        titleTemplate: "{name} さん、Polaris をあなた仕様にしましょう",
        description:
          "患者なのか、サポートチームなのかを教えていただくと、ダッシュボードを最適化できます。",
        roleLegend: "自分に合う役割を選択",
        roleHelper:
          "サポートチームには、ケアに関わる家族・友人・医療スタッフが含まれます。",
        button: "保存して続行",
        buttonLoading: "役割を更新しています...",
      },
    },
    notFound: {
      message: "おっと！ページが見つかりません。",
      detail: "お探しのページは存在しないか、削除された可能性があります。",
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
      greeting: "こんにちは、{preferredName}さん！",
      sidebar: {
        patientHub: "患者ハブ",
        carePlanVersionTemplate: "ケアプラン v{version}",
        items: {
          overview: "概要",
          documents: "ドキュメント",
          selfReports: "セルフレポート",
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
        items: { overview: "概要", myPatients: "担当患者", messages: "メッセージ" },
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
          description:
            "検討中の臨床的な疑問や判断を記述してください。",
          placeholder:
            "例：CDK4/6 進行後の転移性 ER+/HER2- 乳がんに対する分子標的治療と併用戦略を検討。",
          button: "ディープサーチを開始",
          buttonLoading: "ディープサーチを開始中…",
          helper:
            "Google Search Grounding を用いた 3 ラウンドの Gemini ディープサーチを実行します。広く調べ、有望な手がかりを深掘りし、症例・臨床試験で検証します。",
          badges: {
            geminiWithSearch: "Gemini 2.5 + Google 検索",
            rounds: "ラウンド: 3",
            references: "参考: インライン引用 + 精選ソース",
          },
          toastSuccess:
            "ディープサーチをキューに追加しました。完了次第お知らせします。",
          toastError: "ディープサーチを開始できませんでした。再試行してください。",
        },
        previousSearches: {
          title: "過去の検索",
          description:
            "レポートを選択して、結果の全文・ラウンド別の内訳・参考文献を表示します。",
          empty: "まだ検索がありません。まずはディープサーチを開始してください。",
        },
        reportViewer: {
          disclaimer:
            "ディープサーチは自動で 3 つのリサーチラウンドを実行します。結果は医療上の助言に代わるものではありません。",
          emptyTitle: "ディープサーチ レポート",
          emptyDescription: "過去の検索を選択すると結果を表示します。",
          emptyHelper:
            "インライン引用付きのカスタムレポートを生成するには、新しいディープサーチを開始してください。",
          headerTitle: "Gemini ディープサーチ",
          status: { completed: "完了", failed: "失敗", researching: "調査中" },
          progressLabel: "ラウンド進捗",
          patientContext: {
            title: "患者コンテキスト",
            description: "リサーチワーカーに共有したスナップショットとバイオマーカー。",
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
                  description:
                    "直近7日間のメール通知アクティビティ",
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
                headerDescription:
                  "メール通知の履歴と配信ステータスを表示",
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
                emptyWillAppear:
                  "通知が送信されると、ここに表示されます",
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
        badge: "AI 기반 연구 분석 & 임상시험 매칭",
        title: "나의 치료 여정을 스스로 설계하세요",
        highlight: "AI 가 돕고, 당신이 이끕니다",
        description:
          "Polaris 는 당신과 가족에게 주도권을 돌려드립니다. 맞춤형 인사이트를 제공해 수동적인 수용을 넘어, 확신을 가지고 건강을 선택할 수 있도록 돕습니다.",
        primaryCta: "지금 무료로 시작하기",
        secondaryCta: "동작 방식 보기",
        trustBadges: ["무료 시작", "신용카드 불필요", "HIPAA 수준 보안"],
      },
      patients: {
        badge: "환자용",
        heading: "더 나은 치료 옵션을 찾도록 돕습니다",
        description:
          "최신 AI 연구 분석과 가족의 응원을 결합해, Polaris 가 진단 이해부터 희망을 주는 임상시험 탐색까지 동행합니다.",
        cta: "환자로 시작하기",
        features: {
          aiCompanion: {
            title: "맞춤형 AI 건강 파트너",
            description:
              "AI 어시스턴트가 전체 치료 기록을 이해하고, 연구를 해석하며, 검사 결과를 설명하고, 진료 준비와 맞춤 치료·임상시험을 제안합니다.",
          },
          supportTeam: {
            title: "언제나 곁에 있는 지원팀",
            description:
              "혼자가 아닙니다. 가족과 친구를 초대해 일정과 치료를 함께 관리하고, 중요한 결정을 함께 내릴 수 있습니다.",
          },
          documentHub: {
            title: "의료 문서 통합 보관",
            description:
              "검사 결과부터 영상 자료까지 안전하게 업로드, 정리, 공유하여 한 곳에서 쉽고 빠르게 확인하세요.",
          },
        },
      },
      caregivers: {
        badge: "지원팀용",
        heading: "사랑하는 사람을 더 든든하게 지원하세요",
        description:
          "가족이든 친구든 Polaris 는 최선의 지원을 위한 도구와 통찰을 제공합니다.",
        cta: "지원팀 합류하기",
        features: {
          monitor: {
            title: "여러 환자를 한눈에",
            description:
              "나를 초대한 모든 환자를 대시보드에서 볼 수 있어 전화나 메시지 없이도 상태를 파악합니다.",
          },
          coordinate: {
            title: "케어를 매끄럽게 조율",
            description:
              "환자와 직접 메시지를 주고받으며 증상, 약물, 일정을 실시간으로 공유합니다.",
          },
          assistant: {
            title: "지원팀을 위한 AI 어시스턴트",
            description:
              "데이터 기반 인사이트, 트렌드 분석, 진료 준비 포인트를 제공해 꼭 물어봐야 할 질문을 알려줍니다.",
          },
        },
      },
      howItWorks: {
        heading: "몇 분이면 충분합니다",
        description:
          "복잡한 설정이나 교육이 필요 없습니다. 가입 후 바로 케어를 조율하세요.",
        steps: {
          create: {
            step: "1",
            title: "계정 만들기",
            description: "환자 또는 지원팀으로 2분 이내 간편하게 가입합니다.",
          },
          connect: {
            step: "2",
            title: "케어팀 연결",
            description:
              "환자가 가족과 친구를 초대하면 지원팀은 초대만 수락하면 됩니다.",
          },
          manage: {
            step: "3",
            title: "함께 건강 관리",
            description:
              "문서를 업로드하고, 증상을 기록하며, 안전하게 소통하고 AI 인사이트를 받습니다.",
          },
        },
      },
      testimonials: {
        heading: "희망과 더 나은 결과를 만든 실제 이야기",
        description:
          "Polaris 의 AI 연구 분석과 시험 매칭으로 새로운 치료 기회를 찾은 환자와 가족의 목소리입니다.",
        list: {
          sarah: {
            quote:
              "Polaris 덕분에 스스로는 절대 찾지 못했을 임상시험을 알게 되었습니다. AI 가 제 상황에 어떻게 도움이 되는지 설명했고, 가족과 함께 결정을 내릴 수 있었습니다. 다시 희망을 느꼈습니다.",
            author: "Sarah M.",
            role: "암 환자",
          },
          david: {
            quote:
              "AI 분석이 어머니 담당의가 아직 언급하지 않은 새로운 치료법을 찾아냈습니다. 진료에 가져가 설명했더니 치료 계획이 훨씬 좋아졌습니다.",
            author: "David L.",
            role: "어머니를 돕는 가족",
          },
          jennifer: {
            quote:
              "매주 Polaris 가 아버지 상태와 관련된 최신 연구를 요약해 줍니다. 중요한 치료 기회를 놓치지 않고 있다는 확신이 생겼고, 지원 대시보드 덕분에 가족 모두가 정보를 공유합니다.",
            author: "Jennifer K.",
            role: "딸 & 케어 코디네이터",
          },
        },
      },
      cta: {
        heading: "지금 더 나은 치료 여정을 시작하세요",
        description:
          "AI 연구 분석과 임상시험 매칭으로 새로운 희망을 얻은 환자들과 함께 하세요. 가족의 응원과 함께 매 순간을 나아갈 수 있습니다.",
        primaryCta: "지금 무료로 시작하기",
        secondaryCta: "로그인",
        footnote: "무료 시작 • 카드 불필요 • 언제든 해지 가능",
      },
      footer: {
        description: "AI 와 가족의 지원으로 환자의 치료 여정을 안내합니다.",
        product: {
          title: "제품",
          links: {
            patients: "환자용",
            support: "지원팀용",
            features: "기능",
            pricing: "요금제",
          },
        },
        company: {
          title: "회사",
          links: {
            about: "회사 소개",
            privacy: "개인정보",
            terms: "이용약관",
            security: "보안",
          },
        },
        support: {
          title: "지원",
          links: {
            docs: "문서",
            help: "헬프센터",
            contact: "문의하기",
          },
        },
        legal:
          "© {year} {app}. Cloudflare Workers, Drizzle ORM, React Router 로 구축되었습니다.",
      },
    },
    auth: {
      common: {
        emailLabel: "이메일",
        passwordLabel: "비밀번호",
        nameLabel: "이름",
        newPasswordLabel: "새 비밀번호",
        confirmPasswordLabel: "비밀번호 확인",
        emailPlaceholder: "kim@example.com",
        passwordPlaceholder: "••••••••••",
        namePlaceholder: "김폴라",
        forgotPasswordLink: "비밀번호를 잊으셨나요?",
        backToSignIn: "← 로그인으로 돌아가기",
        orContinue: "또는 다음으로 계속",
        socialLoginWith: "{provider}로 로그인",
        sessionExpired:
          "보안이 필요한 작업 때문에 세션이 만료되었습니다. 다시 로그인해 주세요.",
      },
      signIn: {
        title: "계정에 로그인",
        description: "다시 오신 것을 환영합니다. 계속하려면 로그인하세요.",
        button: "로그인",
        buttonLoading: "로그인 중...",
        noAccount: "계정이 없으신가요?",
        noAccountCta: "회원가입",
      },
      signUp: {
        title: "계정을 만들어 보세요",
        description:
          "환자인지 지원팀인지 알려주시면 Polaris 를 맞춤 설정해 드립니다.",
        roleLegend: "오늘 가입하는 분은 누구인가요?",
        roleHelper:
          "가장 잘 맞는 역할을 선택하세요. 지원팀에는 가족, 친구, 의료 전문가가 포함됩니다.",
        roles: {
          patient: {
            label: "환자 또는 가족",
            description:
              "암과 함께 살고 있거나 가족의 치료 여정을 돕고 있습니다.",
          },
          caregiver_support: {
            label: "지원팀",
            description:
              "환자를 돕는 네트워크의 일원입니다 — 가족, 친구 또는 케어 전문가.",
          },
        },
        button: "회원가입",
        buttonLoading: "가입 중...",
        terms: {
          template:
            "계속 진행하면 {terms} 및 {privacy} 에 동의하는 것으로 간주됩니다.",
          termsLabel: "서비스 약관",
          privacyLabel: "개인정보 처리방침",
        },
        hasAccount: "이미 계정이 있으신가요?",
        hasAccountCta: "로그인",
      },
      forgotPassword: {
        title: "비밀번호 찾기",
        description: "이메일 주소를 입력하면 재설정 링크를 보내드립니다.",
        placeholder: "이메일 입력",
        button: "재설정 링크 보내기",
        buttonLoading: "전송 중...",
      },
      resetPassword: {
        title: "비밀번호 재설정",
        description: "8~32자의 새 비밀번호를 입력하세요.",
        button: "비밀번호 재설정",
        buttonLoading: "재설정 중...",
      },
      completeProfile: {
        titleTemplate: "{name}님, Polaris 를 맞춤 설정해 볼까요?",
        description:
          "환자인지 지원팀인지 알려주시면 대시보드를 개인화해 드립니다.",
        roleLegend: "나에게 맞는 역할 선택",
        roleHelper:
          "지원팀에는 가족, 친구, 의료진 등 케어를 돕는 모두가 포함됩니다.",
        button: "저장하고 계속",
        buttonLoading: "역할을 업데이트하는 중...",
      },
    },
    notFound: {
      message: "앗! 페이지를 찾을 수 없습니다.",
      detail: "찾고 있는 페이지가 존재하지 않거나 제거되었을 수 있습니다.",
    },
    todos: {
      title: "작업",
      addTask: "작업 추가",
      createTaskTitle: "새 작업 만들기",
      createTaskDescription:
        "세부 정보, 우선 순위 및 기한이 포함된 새 작업을 추가합니다.",
      noTasksFound: "작업을 찾을 수 없습니다",
      noTasksFoundDetail: "필터를 조정하거나 새 작업을 만드십시오.",
      filters: {
        allTasks: "모든 작업",
        overdue: "기한 초과",
        dueToday: "오늘 마감",
        thisWeek: "이번 주",
        completed: "완료됨",
        allPriorities: "모든 우선 순위",
        urgent: "긴급",
        high: "높음",
        normal: "보통",
        low: "낮음",
        allCategories: "모든 카테고리",
        medication: "약물",
        appointment: "약속",
        exercise: "운동",
        diet: "식단",
        labWork: "검사",
        other: "기타",
      },
      form: {
        taskTitle: "작업 제목",
        taskTitlePlaceholder: "작업 설명 입력",
        priority: "우선 순위",
        selectPriority: "우선 순위 선택",
        category: "카테고리",
        selectCategory: "카테고리 선택",
        dueDate: "기한 (선택 사항)",
        notes: "메모 (선택 사항)",
        notesPlaceholder: "추가 세부 정보 또는 지침 추가",
        addTask: "작업 추가",
        addingTask: "추가 중...",
      },
      item: {
        overdueBy: "기한 초과",
        due: "기한",
      },
    },
    userNav: {
      homePage: "홈페이지",
      accountSettings: "계정 설정",
      adminPanel: "관리자 패널",
      logout: "로그아웃",
    },
    dashboard: {
      title: "대시보드",
      uploadDocument: "문서 업로드",
      reviewTimeline: "타임라인 검토",
      inviteSupportTeam: "지원팀 멤버 초대",
      greeting: "안녕하세요, {preferredName}님!",
      overview: {
        title: "대시보드",
        breadcrumb: "개요",
        welcomeBack: "다시 오신 것을 환영합니다",
        healthSummary: "현재 건강 요약입니다.",
        pendingReviews: "검토 대기 중",
        document: "문서",
        documents: "문서",
        upcomingEvents: "예정된 이벤트",
        none: "없음",
        assistantStatus: "어시스턴트 상태",
        ready: "준비 완료",
        wakingUp: "준비 중",
        totalDocuments: "총 문서 수",
        timelineEventsTracked: "추적된 타임라인 이벤트",
        biomarkersTracked: "추적된 바이오마커",
        selfReportsThisWeek: "이번 주 자가 보고",
        latestDocuments: "최신 문서",
        latestDocumentsDescription: "최근에 추가된 문서 및 상태입니다.",
        buildYourHealthRecord: "건강 기록 만들기",
        buildYourHealthRecordDescription:
          "첫 번째 의료 기록을 업로드하여 시작하세요. Polaris가 자동으로 정리하고 요약 및 타임라인 항목을 생성합니다.",
        uploadDocumentAction: "문서 업로드",
        autoExtractTip:
          "Polaris는 진단, 약물 및 바이오마커를 자동으로 추출하여 몇 초 내에 허브 전체에 표시합니다.",
        untitledDocument: "제목 없는 문서",
        uploaded: "업로드됨",
        recentTimelineEvents: "최근 타임라인 이벤트",
        recentTimelineEventsDescription:
          "건강 여정의 주요 마일스톤 및 활동입니다.",
        timelineStartsHere: "건강 타임라인이 여기서 시작됩니다",
        timelineStartsHereDescription:
          "문서를 추가하면 주요 마일스톤이 자동으로 나타납니다. 약속이나 치료와 같은 자신만의 이벤트를 추가할 수도 있습니다.",
        openTimeline: "타임라인 열기",
        visitBrief: "방문 요약이 필요하신가요?",
        visitBriefDescription:
          "다음 약속을 위해 인쇄 가능한 요약을 생성하려면 타임라인 항목을 시작하세요.",
        createTimelineEntry: "타임라인 항목 만들기",
        biomarkerHighlights: "바이오마커 하이라이트",
        biomarkerHighlightsDescription:
          "최신 실험실 결과 및 AI 기반 통찰력입니다.",
        trackedBiomarker: "추적된 바이오마커",
        trackedBiomarkers: "추적된 바이오마커",
        flaggedValue: "플래그가 지정된 값",
        flaggedValues: "플래그가 지정된 값",
        trackFirstBiomarker: "첫 번째 바이오마커 추적",
        trackFirstBiomarkerDescription:
          "최신 실험실 결과를 기록하여 추세를 추적하고 중요한 변경 사항에 대한 AI 기반 알림을 받으세요.",
        logBiomarker: "바이오마커 기록",
        baselineLabsTip:
          "지난 90일간의 기준 실험실 결과를 가져오세요. Polaris가 범위를 벗어난 값을 즉시 강조 표시합니다.",
        observed: "관찰됨",
        range: "범위",
        selfReportedNotes: "자가 보고 노트",
        selfReportedNotesDescription: "최근 증상 항목 및 노트입니다.",
        entryLogged: "항목 기록됨",
        entriesLogged: "항목 기록됨",
        categoryTracked: "추적된 카테고리",
        categoriesTracked: "추적된 카테고리",
        highSeverityNote: "높은 심각도 노트",
        highSeverityNotes: "높은 심각도 노트",
        captureHowYouFeel: "기분을 기록하세요",
        captureHowYouFeelDescription:
          "짧은 일일 노트는 치료 팀이 무엇이 효과가 있는지 확인하는 데 도움이 됩니다. 증상, 기분 또는 약물 효과부터 시작하세요.",
        addSelfReport: "자가 보고 추가",
        sharingPatternTip:
          "지원팀과 패턴을 공유하고 있나요? 노트에 태그를 지정하여 브리핑에서 업데이트를 받도록 하세요.",
        symptom: "증상:",
        unableToLoadDashboard: "대시보드를 로드할 수 없습니다",
        unableToLoadDashboardDescription:
          "페이지를 새로고침하거나 잠시 후 다시 시도해 주세요.",
      },
      caregiver: {
        title: "지원팀 대시보드",
        breadcrumb: "개요",
        welcomeBack: "다시 오신 것을 환영합니다, {name}님!",
        supportingPatient: "{count}명의 환자를 지원하고 있습니다.",
        supportingPatients: "{count}명의 환자를 지원하고 있습니다.",
        description:
          "이곳에서 초대를 관리하고, 업데이트를 검토하며, 안전하게 소통할 수 있습니다.",
        activePatients: "활성 환자",
        secureAccess: "안전한 접근 권한이 있습니다",
        pendingInvitations: "대기 중인 초대",
        waitingResponse: "응답을 기다리는 중",
        unreadThreads: "읽지 않은 스레드",
        newMessages: "검토할 새 메시지",
        activePatientsCount: "활성 환자 ({count})",
        secureAccessDescription: "다음 환자에게 안전하게 접근할 수 있습니다.",
        readyToSupport: "지원 준비 완료",
        readyToSupportDescription:
          "환자가 귀하의 치료팀 합류 초대를 수락하면 여기에 표시됩니다.",
        pendingInvitationsCount: "대기 중인 초대 ({count})",
        acceptInvitations: "이 초대를 수락하여 건강 여정에 협력하세요.",
        allCaughtUp: "모두 처리됨",
        noPendingInvitations: "현재 대기 중인 초대가 없습니다.",
        relationship: "관계:",
        unreadMessages: "읽지 않은 메시지",
        upToDate: "최신 상태",
        joined: "합류함",
        invited: "초대됨",
        viewMessages: "메시지 보기",
        manageAccess: "접근 관리",
        invitationPending: "초대 대기 중",
        reviewInvitation: "초대 검토",
        justNow: "방금",
      },
      documents: {
        title: "문서 허브",
        breadcrumb: "문서",
        pageTitle: "문서 허브",
        pageDescription:
          "이곳은 모든 건강 기록을 위한 중앙 공간입니다. 상태를 추적하고 생성되는 AI 기반 통찰력을 확인하세요.",
        detail: {
          metaTitle: "문서",
          metaTitleDocument: "문서",
          breadcrumb: "문서",
          breadcrumbDocument: "문서 세부 정보",
          backToDocuments: "문서로 돌아가기",
          document: "문서",
          documentDetail: "문서 세부 정보",
          uploaded: "업로드됨",
          source: "소스",
          assistantQuickTake: "어시스턴트 빠른 요약",
          notSummarized:
            "이 문서는 아직 요약되지 않았습니다. 내러티브 뷰를 생성하려면 수집을 다시 시도하세요.",
          tokensProcessed: "{count}개의 토큰이 처리되었습니다.",
          highlightedFindings: "주요 결과",
          fullText: "전체 텍스트",
          clinicalNotes: "임상 노트",
          original: "원본",
          inlineViewer: "인라인 뷰어",
          structuredTextNotAvailable:
            "이 문서에 대한 구조화된 텍스트는 아직 사용할 수 없습니다. OCR이 완료되면 수집을 다시 시도하세요.",
          reviewTab: "검토",
          reviewInstructions:
            "아래에서 Markdown 요약을 수정하세요. 변경 사항은 전체 텍스트 탭에 표시되는 Gemini 결과를 대체합니다.",
          reviewPlaceholder:
            "환자와 어시스턴트가 읽을 수 있도록 정리된 Markdown을 입력하세요.",
          markAsReviewed: "검토 완료로 표시",
          reviewOptionalLabel: "선택 단계",
          notReviewedYet: "아직 검토되지 않았습니다.",
          reviewStatusNotReviewed: "미검토",
          reviewedByCareTeam: "케어팀 검토 완료",
          reprocessWithGemini: "Gemini로 다시 처리",
          reprocessing: "다시 처리 중…",
          extractionDetails: "추출 세부정보",
          extractionModelLabel: "모델",
          extractionLatencyLabel: "지연 시간",
          extractionFileSizeLabel: "파일 크기",
          extractionStrategyLabel: "전략",
          extractionReviewedLabel: "검토 여부",
          manualReviewLabel: "수동 검토",
          geminiPdfLabel: "Gemini PDF",
          geminiImageLabel: "Gemini 이미지",
          downloadOriginal: "원본 다운로드",
          addNotePlaceholder: "메모 또는 관찰 추가...",
          contextOptional: "컨텍스트(선택 사항)",
          useSelectedText: "선택한 텍스트 사용",
          pasteExcerptPlaceholder:
            "관련 발췌문을 붙여넣거나 Polaris가 하이라이트를 캡처하도록 하세요.",
          maxCharacters: "최대 500자. 선택 항목은 메모와 함께 저장됩니다.",
          saving: "저장 중...",
          saveNote: "메모 저장",
          notesAndHighlights: "메모 및 하이라이트",
          noAnnotations:
            "아직 주석이 없습니다. 치료팀과 논의할 요점이나 질문을 캡처하세요.",
          added: "추가됨",
          documentMetadata: "문서 메타데이터",
          operationalDetails: "운영 세부 정보 및 추적.",
          priority: "우선 순위",
          version: "v{version}",
          uploadedLabel: "업로드됨",
          checksum: "체크섬",
          lastUpdate: "마지막 업데이트",
          archived: "보관됨",
          downloadOriginalButton: "원본 다운로드",
          openInNewTab: "새 탭에서 열기",
          documentDetails: "문서 세부 정보",
          titleLabel: "제목",
          titlePlaceholder: "예: MRI 보고서",
          documentTypeLabel: "문서 유형",
          documentTypePlaceholder: "실험실 결과, 영상, 의뢰서...",
          saveChanges: "변경 사항 저장",
          retryIngestion: "수집 재시도",
          requeuing: "다시 대기열에 추가 중...",
          retryIngestionDescription:
            "이 문서를 수집 대기열에 다시 보냅니다. 처리가 중단되거나 최근에 실패한 경우 사용하세요.",
          returnToStandardPriority: "표준 우선 순위로 되돌리기",
          escalateToHighPriority: "높은 우선 순위로 격상",
          standardPriorityDescription:
            "표준 우선 순위는 일반적인 일괄 처리 대기열을 통해 문서를 라우팅합니다.",
          highPriorityDescription:
            "높은 우선 순위는 문서를 신속 처리 대기열로 이동합니다.",
          updating: "업데이트 중...",
          dangerZone: "위험 구역",
          dangerZoneDescription:
            "삭제하면 이 문서와 관련된 통찰력이 제거됩니다.",
          deleteDocument: "문서 삭제",
          deleteDocumentTitle: "이 문서를 삭제하시겠습니까?",
          deleteDocumentDescription:
            "이 작업은 취소할 수 없습니다. 원본 파일, 주석 및 AI 통찰력이 제거됩니다.",
          cancel: "취소",
          delete: "삭제",
          deleting: "삭제 중...",
          aiInsight: "AI 통찰력",
          summariesGenerated: "보강된 문서 내용에서 생성된 요약입니다.",
          notProcessed: "이 문서는 아직 어시스턴트가 처리하지 않았습니다.",
          tokensProcessedLabel: "처리된 토큰: {count}",
          processingHistory: "처리 내역",
          queueAttempts: "대기열 시도, 재시도 및 오류 정보.",
          noJobs: "이 문서에 대해 기록된 작업이 아직 없습니다.",
          queued: "대기열에 추가됨",
          status: "상태",
          attempts: "시도",
          completed: "완료됨",
          error: "오류",
          extractedEntities: "추출된 엔터티",
          structuredValues: "분석 중에 캡처된 구조화된 값입니다.",
          noEntities: "구조화된 엔터티가 추출되지 않았습니다.",
          type: "유형",
          value: "값",
          confidence: "신뢰도",
          revisionHistory: "개정 내역",
          loggedActions: "이 문서에 대한 기록된 작업 및 버전 이벤트입니다.",
          exportAudit: "감사 내보내기(CSV)",
          noRevisions: "아직 기록된 개정 이벤트가 없습니다.",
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
          title: "Pendapat kedua AI",
          form: {
            placeholder: "Pilihan: senaraikan soalan atau kebimbangan khusus",
            generate: "Jana pendapat kedua",
            generating: "Menjana pendapat kedua…",
          },
          toasts: {
            draftedTitle: "Pendapat kedua dijana",
            draftedDescription:
              "Kami telah menambah ringkasan berfokus klinikal untuk garis panduan ini.",
            errorTitle: "Tidak dapat menjana pendapat kedua",
            errorDescription: "Sila cuba lagi sebentar.",
          },
          display: {
            draftedAtTemplate: "Disediakan {time}",
            recently: "baru-baru ini",
            clinicianOverview: "Gambaran klinikal",
            keyFindings: "Penemuan utama",
            concerns: "Kebimbangan",
            recommendedActions: "Tindakan yang disyorkan",
            questionsForOncologist: "Soalan untuk pakar onkologi",
            promptedWithPrefix: "Digesa dengan:",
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
            analyzeToastTitle: "Analisis garis panduan dimulakan",
            analyzeToastDescription:
              "Menjana semula penjajaran NCCN. Segarkan halaman sebentar lagi.",
            analyzeToastErrorTitle: "Tidak dapat memulakan analisis",
            analyzeToastErrorDescription:
              "Sila cuba lagi atau hubungi sokongan.",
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
        breadcrumb: "Carian Mendalam",
        pageTitle: "Penyelidikan Carian Mendalam",
        pageDescription:
          "Jalankan aliran kerja Gemini + Google Search berulang untuk menemui pilihan rawatan terkini, bukti klinikal dan sitasi yang disesuaikan dengan profil anda.",
        newSearch: {
          label: "Topik apa yang perlu kami teliti?",
          title: "Mulakan carian baharu",
          description:
            "Terangkan soalan klinikal atau keputusan yang ingin anda terokai.",
          placeholder:
            "Contoh: Teliti terapi disasar dan strategi kombinasi untuk kanser payudara ER+/HER2- metastatik selepas progresi CDK4/6.",
          button: "Mulakan Carian Mendalam",
          buttonLoading: "Memulakan Carian Mendalam…",
          helper:
            "Kami akan menjalankan 3 pusingan carian mendalam Gemini dengan Google Search Grounding: mula luas, dalami petunjuk menjanjikan, kemudian sahkan dengan kajian kes dan ujian klinikal.",
          badges: {
            geminiWithSearch: "Gemini 2.5 + Carian Google",
            rounds: "Pusingan: 3",
            references: "Rujukan: sitasi sebaris + sumber terpilih",
          },
          toastSuccess:
            "Carian Mendalam telah dimasukkan ke dalam giliran. Kami akan memaklumkan apabila selesai.",
          toastError:
            "Tidak dapat memulakan Carian Mendalam. Sila cuba lagi.",
        },
        previousSearches: {
          title: "Carian terdahulu",
          description:
            "Pilih laporan untuk melihat hasil penuh, perincian pusingan, dan rujukan.",
          empty:
            "Belum ada carian. Mulakan Carian Mendalam pertama anda di atas.",
        },
        reportViewer: {
          disclaimer:
            "Carian Mendalam menjalankan tiga pusingan automatik. Keputusan bukan pengganti nasihat perubatan.",
          emptyTitle: "Laporan Carian Mendalam",
          emptyDescription: "Pilih carian terdahulu untuk melihat hasil.",
          emptyHelper:
            "Mulakan carian mendalam baharu untuk menjana laporan tersuai dengan sitasi sebaris.",
          headerTitle: "Gemini Carian Mendalam",
          status: {
            completed: "Selesai",
            failed: "Gagal",
            researching: "Sedang meneliti",
          },
          progressLabel: "Kemajuan pusingan",
          patientContext: {
            title: "Konteks pesakit",
            description:
              "Gambaran ringkas + biomarker yang dikongsi dengan pekerja penyelidikan.",
            contextTitle: "Gambaran konteks",
            contextEmpty: "Tiada gambaran konteks.",
            biomarkerTitle: "Ringkasan biomarker",
            biomarkerEmpty: "Tiada data biomarker.",
          },
          rounds: {
            title: "Pusingan penyelidikan",
            description:
              "Setiap pusingan dibina atas pusingan sebelumnya untuk mengeluarkan bukti berkualiti tinggi.",
            awaitingFirst: "Menunggu hasil pusingan pertama…",
            queuedTemplate: "Masih menunggu {count} pusingan.",
            badgeTemplate: "Pusingan {n}",
            inProgress: "Sedang berlangsung",
            toggleDetails: "Togol butiran pusingan",
            queryPrefix: "Kueri:",
            keyFindings: "Penemuan utama",
            recommendationsTitle: "Langkah seterusnya yang disyorkan",
          },
          mainReport: {
            title: "Laporan utama",
            description:
              "Eksport Markdown yang dijana selepas semua pusingan selesai. Termasuk sitasi sebaris.",
            pending: "Laporan akhir akan muncul selepas semua pusingan selesai.",
          },
          references: {
            title: "Rujukan",
            description:
              "Sitasi sebaris dipadankan dengan senarai sumber di bawah.",
          },
        },
        reportCard: {
          status: {
            queued: "Dalam giliran",
            processing: "Sedang diproses",
            completed: "Selesai",
            failed: "Gagal",
          },
          inProgress: "Sedang berlangsung",
          citationsLabel: "sitasi",
          readyLabel: "Laporan sedia",
          roundProgressTemplate: "Kemajuan pusingan {done} / {total}",
        },
        citations: {
          empty:
            "Sitasi akan dipaparkan di sini selepas sekurang-kurangnya satu pusingan selesai.",
          viewSource: "Lihat sumber",
          publishedPrefix: "Diterbitkan ",
          accessedPrefix: "Diakses ",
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
              errorTitle: "Fehler",
              errorDescription:
                "Benachrichtigungsstatistiken konnten nicht geladen werden.",
              cards: {
                totalTitle: "Insgesamt gesendet",
                totalSubtitle: "E‑Mail‑Benachrichtigungen gesamt",
                deliveredTitle: "Zugestellt",
                deliveredSubtitle: "Zustellquote {rate} %",
                failedTitle: "Fehlgeschlagen",
                failedSubtitle: "Fehlerrate {rate} %",
                pendingTitle: "Ausstehend",
                pendingSubtitle: "Wartet auf Zustellung",
              },
              activity: {
                title: "Neueste Aktivität",
                description: "E‑Mail‑Benachrichtigungen der letzten 7 Tage",
                legendDaily: "Tägliche Aktivität",
                legendSent: "Gesendet",
                legendFailed: "Fehlgeschlagen",
                emptyTitle: "Keine jüngste Aktivität",
                emptySubtitle:
                  "Ihre Benachrichtigungsaktivität erscheint hier",
              },
              quick: {
                title: "Leistungskennzahlen",
                description: "Kennzahlen zur E‑Mail‑Zustellung",
                successRate: "Zustellrate",
                avgDaily: "Durchschnittliche tägliche E‑Mails",
                perDaySuffix: "/Tag",
                systemHealth: "Systemzustand",
                healthGood: "Gut",
                healthNeedsAttention: "Benötigt Aufmerksamkeit",
              },
            },
            history: {
              errorTitle: "Fehler",
              errorDescription:
                "Benachrichtigungsverlauf konnte nicht geladen werden.",
              headerTitle: "E‑Mail‑Verlauf",
              headerDescription:
                "Verlauf Ihrer E‑Mail‑Benachrichtigungen und Zustellstatus anzeigen",
              totalTemplate: "{count} Benachrichtigungen gesamt",
              searchPlaceholder: "Benachrichtigungen durchsuchen…",
              statusPlaceholder: "Nach Status filtern",
              filterAll: "Alle Status",
              filterSent: "Gesendet",
              filterFailed: "Fehlgeschlagen",
              filterPending: "Ausstehend",
              filterCancelled: "Abgebrochen",
              emptyTitle: "Keine Benachrichtigungen gefunden",
              emptyAdjustFilters: "Passen Sie Ihre Filter an",
              emptyWillAppear:
                "Sobald Benachrichtigungen gesendet wurden, erscheinen sie hier",
              loadMore: "Mehr laden (kommt bald)",
              item: {
                toPrefix: "An: ",
                sentTemplate: "Gesendet am {date}",
                createdTemplate: "Erstellt am {date}",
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
        badge: "Riset dan kecocokan uji klinis bertenaga AI",
        title: "Kendalikan perjalanan kesehatanmu",
        highlight: "Didukung AI, dipimpin olehmu",
        description:
          "Polaris memberi kendali penuh kepada kamu dan keluarga. AI kami menghadirkan wawasan mendalam yang dipersonalisasi agar kamu dapat mengambil keputusan kesehatan dengan percaya diri.",
        primaryCta: "Mulai gratis hari ini",
        secondaryCta: "Lihat cara kerja",
        trustBadges: [
          "Gratis digunakan",
          "Tanpa kartu kredit",
          "Keamanan setara HIPAA",
        ],
      },
      patients: {
        badge: "Untuk pasien",
        heading: "Kami bantu menemukan opsi perawatan yang lebih baik",
        description:
          "Dengan menggabungkan analisis riset AI dan dukungan orang terdekat, Polaris menemanimu dari memahami diagnosis hingga menjangkau uji klinis yang memberi harapan.",
        cta: "Mulai sebagai pasien",
        features: {
          aiCompanion: {
            title: "Pendamping kesehatan AI pribadi",
            description:
              "Asisten AI memahami riwayat lengkapmu, menganalisis riset, menjelaskan hasil tes, menyiapkan kunjungan dokter, dan mencari terapi atau uji klinis yang paling relevan.",
          },
          supportTeam: {
            title: "Tim dukungan yang selalu hadir",
            description:
              "Kamu tidak sendirian. Ajak keluarga dan sahabat untuk membantu mengatur janji, memantau terapi, dan mengambil keputusan bersama.",
          },
          documentHub: {
            title: "Pusat dokumen terpadu",
            description:
              "Unggah, rapikan, dan bagikan semua berkas medis secara aman. Dari hasil lab hingga imaging, semuanya tersedia di satu tempat.",
          },
        },
      },
      caregivers: {
        badge: "Untuk tim pendukung",
        heading: "Dukung orang tersayang dengan percaya diri",
        description:
          "Baik kamu merawat keluarga maupun teman, Polaris memberi alat dan wawasan agar dukunganmu selalu maksimal.",
        cta: "Gabung tim dukungan",
        features: {
          monitor: {
            title: "Pantau beberapa pasien",
            description:
              "Dasbor menampilkan seluruh pasien yang mengundangmu. Lihat status tanpa perlu telepon atau chat.",
          },
          coordinate: {
            title: "Koordinasi perawatan yang mulus",
            description:
              "Kirim pesan langsung dengan pasien dan terima pembaruan gejala, obat, dan jadwal secara real time.",
          },
          assistant: {
            title: "Asisten AI untuk tim dukungan",
            description:
              "Dapatkan insight berbasis data, analisis tren, dan panduan persiapan kunjungan agar tahu pertanyaan apa yang harus diajukan.",
          },
        },
      },
      howItWorks: {
        heading: "Siap dipakai dalam hitungan menit",
        description:
          "Tidak perlu konfigurasi rumit atau pelatihan panjang. Daftar dan langsung koordinasikan perawatan.",
        steps: {
          create: {
            step: "1",
            title: "Buat akunmu",
            description:
              "Daftar sebagai pasien atau anggota dukungan. Kurang dari dua menit.",
          },
          connect: {
            step: "2",
            title: "Hubungkan tim perawatan",
            description:
              "Pasien mengundang keluarga/sahabat. Tim dukungan cukup menerima undangan.",
          },
          manage: {
            step: "3",
            title: "Kelola kesehatan bersama",
            description:
              "Unggah dokumen, catat gejala, kirim pesan aman, dan dapatkan wawasan bertenaga AI.",
          },
        },
      },
      testimonials: {
        heading: "Kisah nyata penuh harapan",
        description:
          "Pasien dan keluarga yang menemukan opsi perawatan baru berkat riset AI dan pencocokan uji klinis dari Polaris.",
        list: {
          sarah: {
            quote:
              "Polaris menemukan uji klinis yang tak mungkin saya temukan sendiri. AI menjelaskan mengapa cocok untuk kasus saya dan keluarga membantu mengambil keputusan. Kami kembali punya harapan.",
            author: "Sarah M.",
            role: "Pasien kanker",
          },
          david: {
            quote:
              "Analisis AI menemukan pendekatan terapi baru yang belum dibahas dokter mama. Kami membawanya ke janji temu dan rencana perawatannya berubah menjadi jauh lebih baik.",
            author: "David L.",
            role: "Mendampingi ibunya",
          },
          jennifer: {
            quote:
              "Setiap minggu Polaris menunjukkan riset terbaru yang relevan dengan kondisi ayah saya. Kami yakin tidak melewatkan terapi penting dan dasbor dukungan membuat seluruh keluarga tetap sinkron.",
            author: "Jennifer K.",
            role: "Anak & koordinator perawatan",
          },
        },
      },
      cta: {
        heading: "Mulai perjalanan menuju perawatan terbaik hari ini",
        description:
          "Bergabunglah dengan pasien yang menemukan harapan baru melalui analisis riset dan pencocokan uji klinis berbasis AI, ditemani keluarga setiap langkah.",
        primaryCta: "Mulai gratis hari ini",
        secondaryCta: "Masuk",
        footnote:
          "Gratis digunakan • Tanpa kartu kredit • Bisa berhenti kapan saja",
      },
      footer: {
        description:
          "Kami membantu pasien menavigasi perjalanan perawatan dengan riset AI dan dukungan orang tercinta.",
        product: {
          title: "Produk",
          links: {
            patients: "Untuk pasien",
            support: "Untuk tim dukungan",
            features: "Fitur",
            pricing: "Harga",
          },
        },
        company: {
          title: "Perusahaan",
          links: {
            about: "Tentang kami",
            privacy: "Privasi",
            terms: "Syarat",
            security: "Keamanan",
          },
        },
        support: {
          title: "Bantuan",
          links: {
            docs: "Dokumentasi",
            help: "Pusat bantuan",
            contact: "Hubungi kami",
          },
        },
        legal:
          "© {year} {app}. Dibangun dengan Cloudflare Workers, Drizzle ORM, dan React Router.",
      },
    },
    auth: {
      common: {
        emailLabel: "Email",
        passwordLabel: "Kata sandi",
        nameLabel: "Nama",
        newPasswordLabel: "Kata sandi baru",
        confirmPasswordLabel: "Konfirmasi kata sandi",
        emailPlaceholder: "andi@example.com",
        passwordPlaceholder: "••••••••••",
        namePlaceholder: "Andi Wijaya",
        forgotPasswordLink: "Lupa kata sandi?",
        backToSignIn: "← Kembali ke halaman masuk",
        orContinue: "Atau lanjut dengan",
        socialLoginWith: "Masuk dengan {provider}",
        sessionExpired:
          "Sesi Anda berakhir untuk tindakan sensitif. Silakan masuk kembali.",
      },
      signIn: {
        title: "Masuk ke akun Anda",
        description: "Selamat datang kembali! Silakan masuk untuk melanjutkan.",
        button: "Masuk",
        buttonLoading: "Sedang masuk...",
        noAccount: "Belum punya akun?",
        noAccountCta: "Daftar",
      },
      signUp: {
        title: "Buat akun Anda",
        description:
          "Beritahu kami apakah Anda pasien atau anggota dukungan agar Polaris dapat dipersonalisasi.",
        roleLegend: "Siapa yang mendaftar hari ini?",
        roleHelper:
          "Pilih peran yang paling sesuai. Tim dukungan mencakup keluarga, teman, dan tenaga profesional yang membantu perawatan.",
        roles: {
          patient: {
            label: "Pasien atau keluarga",
            description:
              "Saya hidup dengan kanker atau membantu keluarga menjalani perawatan.",
          },
          caregiver_support: {
            label: "Tim dukungan",
            description:
              "Saya bagian dari jaringan dukungan pasien — keluarga, teman, atau tenaga profesional.",
          },
        },
        button: "Daftar",
        buttonLoading: "Mendaftarkan...",
        terms: {
          template:
            "Dengan melanjutkan, Anda menyetujui {terms} dan {privacy} kami.",
          termsLabel: "Ketentuan layanan",
          privacyLabel: "Kebijakan privasi",
        },
        hasAccount: "Sudah punya akun?",
        hasAccountCta: "Masuk",
      },
      forgotPassword: {
        title: "Lupa kata sandi?",
        description: "Masukkan email Anda dan kami akan mengirim tautan reset.",
        placeholder: "Masukkan email",
        button: "Kirim tautan reset",
        buttonLoading: "Mengirim...",
      },
      resetPassword: {
        title: "Atur ulang kata sandi",
        description: "Masukkan kata sandi baru (8-32 karakter).",
        button: "Atur ulang",
        buttonLoading: "Memproses...",
      },
      completeProfile: {
        titleTemplate: "Halo {name}, mari personalisasi Polaris",
        description:
          "Beritahu kami apakah Anda pasien atau anggota dukungan agar dasbor disesuaikan.",
        roleLegend: "Pilih peran yang paling cocok",
        roleHelper:
          "Tim dukungan mencakup keluarga, teman, dan tenaga kesehatan yang membantu.",
        button: "Simpan dan lanjutkan",
        buttonLoading: "Memperbarui peran...",
      },
    },
    notFound: {
      message: "Ups! Halaman tidak ditemukan.",
      detail:
        "Sepertinya halaman yang Anda cari tidak ada atau mungkin telah dihapus.",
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
            draftedDescription:
              "เราได้เพิ่มสรุปเชิงคลินิกสำหรับแนวทางนี้แล้ว",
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
            analyzeToastErrorDescription:
              "โปรดลองอีกครั้งหรือติดต่อฝ่ายสนับสนุน",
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
          description:
            "อธิบายคำถามทางคลินิกหรือการตัดสินใจที่คุณกำลังสำรวจ",
          placeholder:
            "ตัวอย่าง: สำรวจการรักษาแบบมุ่งเป้าและกลยุทธ์การผสมผสานสำหรับมะเร็งเต้านม ER+/HER2- ระยะแพร่กระจายหลังจากล้มเหลวต่อ CDK4/6",
          button: "เริ่มการค้นหาเชิงลึก",
          buttonLoading: "กำลังเริ่มการค้นหาเชิงลึก…",
          helper:
            "เราจะรันการค้นหาเชิงลึก Gemini 3 รอบโดยอาศัย Google Search Grounding: เริ่มกว้าง → เจาะลึกเส้นทางที่มีศักยภาพ → ตรวจสอบกับเคสและการทดลองทางคลินิก",
          badges: {
            geminiWithSearch: "Gemini 2.5 + Google Search",
            rounds: "รอบ: 3",
            references: "แหล่งอ้างอิง: การอ้างอิงแบบอินไลน์ + แหล่งข้อมูลคัดสรร",
          },
          toastSuccess:
            "เพิ่มการค้นหาเชิงลึกลงในคิวแล้ว เราจะแจ้งให้ทราบเมื่อเสร็จสิ้น",
          toastError:
            "ไม่สามารถเริ่มการค้นหาเชิงลึกได้ โปรดลองอีกครั้ง",
        },
        previousSearches: {
          title: "การค้นหาก่อนหน้า",
          description:
            "เลือกบทรายงานเพื่อดูผลลัพธ์ฉบับเต็ม รายละเอียดแต่ละรอบ และแหล่งอ้างอิง",
          empty:
            "ยังไม่มีการค้นหา เริ่มการค้นหาเชิงลึกครั้งแรกของคุณด้านบน",
        },
        reportViewer: {
          disclaimer:
            "การค้นหาเชิงลึกจะทำงานอัตโนมัติ 3 รอบ ผลลัพธ์ไม่ใช่คำแนะนำทางการแพทย์",
          emptyTitle: "รายงานการค้นหาเชิงลึก",
          emptyDescription: "เลือกการค้นหาก่อนหน้าเพื่อดูผลลัพธ์",
          emptyHelper:
            "เริ่มการค้นหาเชิงลึกใหม่เพื่อสร้างรายงานวิจัยพร้อมการอ้างอิงแบบอินไลน์",
          headerTitle: "Gemini การค้นหาเชิงลึก",
          status: {
            completed: "เสร็จสิ้น",
            failed: "ล้มเหลว",
            researching: "กำลังค้นหา",
          },
          progressLabel: "ความคืบหน้าของรอบ",
          patientContext: {
            title: "บริบทของผู้ป่วย",
            description:
              "สแน็ปช็อตและข้อมูลชีวตัวบ่งชี้ที่แชร์กับตัวประมวลผลงานวิจัย",
            contextTitle: "สแน็ปช็อตบริบท",
            contextEmpty: "ยังไม่มีสแน็ปช็อตบริบท",
            biomarkerTitle: "สรุปชีวตัวบ่งชี้",
            biomarkerEmpty: "ไม่มีข้อมูลชีวตัวบ่งชี้",
          },
          rounds: {
            title: "รอบการวิจัย",
            description:
              "แต่ละรอบสร้างต่อจากรอบก่อนหน้าเพื่อค้นหาหลักฐานที่มีคุณภาพสูงขึ้น",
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
            description:
              "การอ้างอิงแบบอินไลน์เชื่อมโยงกับรายชื่อแหล่งที่มาด้านล่าง",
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
          empty:
            "การอ้างอิงจะแสดงที่นี่เมื่ออย่างน้อยหนึ่งรอบเสร็จสิ้น",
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
        badge: "Penyelidikan & padanan ujian klinikal dipacu AI",
        title: "Kuasai perjalanan kesihatan anda",
        highlight: "Dikuasakan AI, diterajui anda",
        description:
          "Polaris mengembalikan kawalan kepada anda dan keluarga. AI kami memberikan maklumat mendalam yang diperibadikan supaya anda boleh membuat keputusan kesihatan dengan yakin.",
        primaryCta: "Mulakan percuma hari ini",
        secondaryCta: "Lihat cara ia berfungsi",
        trustBadges: [
          "Percuma untuk bermula",
          "Tiada kad kredit diperlukan",
          "Keselamatan setara HIPAA",
        ],
      },
      patients: {
        badge: "Untuk pesakit",
        heading: "Kami bantu anda temui pilihan rawatan yang lebih baik",
        description:
          "Dengan menggabungkan analisis penyelidikan AI dan sokongan insan tersayang, Polaris memimpin anda daripada memahami diagnosis hingga menemui ujian klinikal yang membawa harapan.",
        cta: "Mulakan sebagai pesakit",
        features: {
          aiCompanion: {
            title: "Rakan kesihatan AI peribadi",
            description:
              "Pembantu AI memahami keseluruhan sejarah kesihatan anda, menganalisis kajian, menerangkan keputusan ujian, menyediakan lawatan doktor dan mencari rawatan serta ujian klinikal yang paling sesuai.",
          },
          supportTeam: {
            title: "Pasukan sokongan sentiasa bersama",
            description:
              "Anda tidak keseorangan. Jemput keluarga dan rakan untuk membantu mengurus janji temu, menjejaki rawatan dan membuat keputusan bersama.",
          },
          documentHub: {
            title: "Hab dokumen berpusat",
            description:
              "Muat naik, susun dan kongsi semua dokumen perubatan dengan selamat. Segala keputusan makmal hingga gambar radiologi boleh diakses di satu tempat.",
          },
        },
      },
      caregivers: {
        badge: "Untuk pasukan sokongan",
        heading: "Sokong insan tersayang dengan keyakinan",
        description:
          "Sama ada anda menjaga keluarga atau rakan, Polaris menyediakan alat serta pandangan untuk memberi sokongan terbaik.",
        cta: "Sertai pasukan sokongan",
        features: {
          monitor: {
            title: "Pantau ramai pesakit",
            description:
              "Pandangan papan pemuka untuk semua pesakit yang menjemput anda. Lihat status tanpa panggilan atau mesej.",
          },
          coordinate: {
            title: "Koordinasi penjagaan tanpa halangan",
            description:
              "Berhubung terus dengan pesakit dan terima kemas kini gejala, ubat serta janji temu secara masa nyata.",
          },
          assistant: {
            title: "Pembantu AI untuk pasukan sokongan",
            description:
              "Dapatkan pandangan berasaskan data, analisis trend dan panduan persediaan sebelum temujanji supaya anda tahu soalan yang patut ditanya.",
          },
        },
      },
      howItWorks: {
        heading: "Sedia digunakan dalam beberapa minit",
        description:
          "Tiada konfigurasi rumit atau latihan panjang. Daftar dan mula mengkoordinasi penjagaan serta-merta.",
        steps: {
          create: {
            step: "1",
            title: "Cipta akaun anda",
            description:
              "Daftar sebagai pesakit atau ahli sokongan dalam masa kurang dua minit.",
          },
          connect: {
            step: "2",
            title: "Hubungkan pasukan penjagaan",
            description:
              "Pesakit menjemput keluarga dan rakan. Pasukan sokongan hanya perlu menerima jemputan.",
          },
          manage: {
            step: "3",
            title: "Urus kesihatan bersama",
            description:
              "Muat naik dokumen, jejak gejala, berbual dengan selamat dan terima pandangan berkuasa AI.",
          },
        },
      },
      testimonials: {
        heading: "Kisah benar penuh harapan",
        description:
          "Pesakit dan keluarga yang menemui pilihan rawatan baharu melalui analisis penyelidikan serta padanan ujian klinikal AI oleh Polaris.",
        list: {
          sarah: {
            quote:
              "Polaris mencadangkan ujian klinikal yang tidak akan saya temui sendiri. AI menerangkan bagaimana ia sesuai dengan keadaan saya dan keluarga membantu membuat keputusan. Ia mengembalikan harapan kami.",
            author: "Sarah M.",
            role: "Pesakit kanser",
          },
          david: {
            quote:
              "Analisis AI menemui pendekatan rawatan baharu yang belum disebut doktor ibu saya. Kami membawanya ke temujanji dan pelan rawatan berubah menjadi lebih baik.",
            author: "David L.",
            role: "Menyokong ibunya",
          },
          jennifer: {
            quote:
              "Setiap minggu Polaris berkongsi kajian terkini yang relevan dengan keadaan ayah saya. Kami yakin tidak terlepas rawatan penting dan papan pemuka sokongan memastikan seluruh keluarga maklum.",
            author: "Jennifer K.",
            role: "Anak & koordinator penjagaan",
          },
        },
      },
      cta: {
        heading: "Mulakan perjalanan ke arah rawatan lebih baik hari ini",
        description:
          "Sertai pesakit yang menemui harapan baharu melalui analisis penyelidikan dan padanan ujian klinikal berasaskan AI, dengan sokongan keluarga setiap langkah.",
        primaryCta: "Mulakan percuma hari ini",
        secondaryCta: "Log masuk",
        footnote: "Percuma • Tiada kad kredit • Boleh batal bila-bila masa",
      },
      footer: {
        description:
          "Kami membantu pesakit merentasi perjalanan rawatan dengan AI dan sokongan insan tersayang.",
        product: {
          title: "Produk",
          links: {
            patients: "Untuk pesakit",
            support: "Untuk pasukan sokongan",
            features: "Ciri-ciri",
            pricing: "Harga",
          },
        },
        company: {
          title: "Syarikat",
          links: {
            about: "Tentang kami",
            privacy: "Privasi",
            terms: "Terma",
            security: "Keselamatan",
          },
        },
        support: {
          title: "Sokongan",
          links: {
            docs: "Dokumentasi",
            help: "Pusat bantuan",
            contact: "Hubungi kami",
          },
        },
        legal:
          "© {year} {app}. Dibangunkan menggunakan Cloudflare Workers, Drizzle ORM dan React Router.",
      },
    },
    auth: {
      common: {
        emailLabel: "E-mel",
        passwordLabel: "Kata laluan",
        nameLabel: "Nama",
        newPasswordLabel: "Kata laluan baharu",
        confirmPasswordLabel: "Sahkan kata laluan",
        emailPlaceholder: "akmal@example.com",
        passwordPlaceholder: "••••••••••",
        namePlaceholder: "Akmal Aziz",
        forgotPasswordLink: "Terlupa kata laluan?",
        backToSignIn: "← Kembali ke log masuk",
        orContinue: "Atau teruskan dengan",
        socialLoginWith: "Log masuk dengan {provider}",
        sessionExpired:
          "Sesi anda tamat untuk tindakan sensitif. Sila log masuk semula.",
      },
      signIn: {
        title: "Log masuk ke akaun anda",
        description: "Selamat kembali! Sila log masuk untuk meneruskan.",
        button: "Log masuk",
        buttonLoading: "Sedang log masuk...",
        noAccount: "Belum ada akaun?",
        noAccountCta: "Daftar",
      },
      signUp: {
        title: "Cipta akaun anda",
        description:
          "Maklumkan sama ada anda pesakit atau ahli sokongan supaya Polaris dapat diperibadikan.",
        roleLegend: "Siapa yang mendaftar hari ini?",
        roleHelper:
          "Pilih peranan yang paling sesuai. Pasukan sokongan merangkumi keluarga, rakan dan profesional penjagaan.",
        roles: {
          patient: {
            label: "Pesakit atau keluarga",
            description:
              "Saya hidup dengan kanser atau membantu keluarga mengurus rawatan.",
          },
          caregiver_support: {
            label: "Pasukan sokongan",
            description:
              "Saya sebahagian daripada jaringan sokongan pesakit — keluarga, rakan atau profesional.",
          },
        },
        button: "Daftar",
        buttonLoading: "Mendaftar...",
        terms: {
          template:
            "Dengan meneruskan, anda bersetuju dengan {terms} dan {privacy} kami.",
          termsLabel: "Terma perkhidmatan",
          privacyLabel: "Dasar privasi",
        },
        hasAccount: "Sudah mempunyai akaun?",
        hasAccountCta: "Log masuk",
      },
      forgotPassword: {
        title: "Terlupa kata laluan?",
        description:
          "Masukkan alamat e-mel anda dan kami akan menghantar pautan set semula.",
        placeholder: "Masukkan e-mel",
        button: "Hantar pautan set semula",
        buttonLoading: "Menghantar...",
      },
      resetPassword: {
        title: "Tetapkan semula kata laluan",
        description: "Masukkan kata laluan baharu (8-32 aksara).",
        button: "Tetapkan semula",
        buttonLoading: "Menetapkan...",
      },
      completeProfile: {
        titleTemplate: "Hai {name}, mari peribadikan Polaris",
        description:
          "Maklumkan sama ada anda pesakit atau ahli sokongan supaya papan pemuka disesuaikan.",
        roleLegend: "Pilih peranan yang paling tepat",
        roleHelper:
          "Pasukan sokongan merangkumi keluarga, rakan dan profesional kesihatan yang membantu.",
        button: "Simpan dan teruskan",
        buttonLoading: "Mengemas kini peranan...",
      },
    },
    notFound: {
      message: "Alamak! Halaman tidak ditemui.",
      detail:
        "Nampaknya halaman yang anda cari tidak wujud atau mungkin telah dialih keluar.",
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
            geminiWithSearch: "Gemini 2.5 + Google Search",
            rounds: "Vòng: 3",
            references: "Tài liệu tham khảo: trích dẫn nội tuyến + nguồn chọn lọc",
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
            completed: "Hoàn tất",
            failed: "Thất bại",
            researching: "Đang nghiên cứu",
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
          empty:
            "Trích dẫn sẽ xuất hiện ở đây khi ít nhất một vòng hoàn tất.",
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
        badge: "การวิจัยและการจับคู่ทดลองทางคลินิกด้วย AI",
        title: "ควบคุมเส้นทางสุขภาพของคุณเอง",
        highlight: "มี AI คอยหนุน แต่คุณคือผู้นำ",
        description:
          "Polaris ส่งมอบอำนาจคืนให้คุณและครอบครัว AI ของเรามอบข้อมูลเชิงลึกที่ลึกซึ้งและตรงตัว เพื่อให้คุณตัดสินใจด้านสุขภาพได้อย่างมั่นใจ",
        primaryCta: "เริ่มใช้ฟรีวันนี้",
        secondaryCta: "ดูวิธีการทำงาน",
        trustBadges: ["เริ่มใช้ฟรี", "ไม่ต้องใช้บัตรเครดิต", "ปลอดภัยตามมาตรฐาน HIPAA"],
      },
      patients: {
        badge: "สำหรับผู้ป่วย",
        heading: "เราช่วยให้คุณค้นหาทางเลือกการรักษาที่ดีกว่า",
        description:
          "ผสานการวิเคราะห์งานวิจัยด้วย AI กับแรงสนับสนุนจากคนรอบตัว Polaris อยู่ข้างคุณตั้งแต่ทำความเข้าใจวินิจฉัยไปจนถึงค้นหาแหล่งทดลองที่ให้ความหวัง",
        cta: "เริ่มต้นในฐานะผู้ป่วย",
        features: {
          aiCompanion: {
            title: "ผู้ช่วยสุขภาพ AI ส่วนตัว",
            description:
              "ผู้ช่วย AI เข้าใจประวัติสุขภาพทั้งหมด วิเคราะห์งานวิจัย อธิบายผลตรวจ เตรียมตัวพบแพทย์ และค้นหาการรักษาหรือการทดลองที่เหมาะกับคุณที่สุด",
          },
          supportTeam: {
            title: "ทีมสนับสนุนที่อยู่เสมอ",
            description:
              "คุณไม่ต้องเดินลำพัง เชิญครอบครัวและเพื่อนมาช่วยจัดการนัดหมาย ติดตามการรักษา และตัดสินใจร่วมกัน",
          },
          documentHub: {
            title: "ศูนย์รวมเอกสารการแพทย์",
            description:
              "อัปโหลด จัดระเบียบ และแชร์เอกสารทางการแพทย์อย่างปลอดภัย ทั้งผลแล็บและภาพถ่ายรังสีในที่เดียว",
          },
        },
      },
      caregivers: {
        badge: "สำหรับทีมสนับสนุน",
        heading: "สนับสนุนคนที่คุณรักอย่างมั่นใจ",
        description:
          "ไม่ว่าจะดูแลครอบครัวหรือเพื่อน Polaris มอบเครื่องมือและมุมมองเพื่อให้การดูแลดีที่สุด",
        cta: "เข้าร่วมทีมสนับสนุน",
        features: {
          monitor: {
            title: "ดูแลผู้ป่วยหลายคนได้พร้อมกัน",
            description:
              "แดชบอร์ดรวมผู้ป่วยทุกคนที่เชิญคุณมา เห็นสถานะได้ทันทีโดยไม่ต้องโทรหรือแชต",
          },
          coordinate: {
            title: "ประสานงานการดูแลอย่างลื่นไหล",
            description:
              "สนทนาโดยตรงกับผู้ป่วย รับอัปเดตอาการ ยา และนัดหมายแบบเรียลไทม์",
          },
          assistant: {
            title: "ผู้ช่วย AI สำหรับทีมสนับสนุน",
            description:
              "รับอินไซต์จากข้อมูล การวิเคราะห์แนวโน้ม และคำแนะนำก่อนพบแพทย์ เพื่อรู้ว่าควรถามอะไร",
          },
        },
      },
      howItWorks: {
        heading: "พร้อมใช้งานในไม่กี่นาที",
        description: "ไม่ต้องตั้งค่าซับซ้อนหรือฝึกอบรมนาน แค่สมัครแล้วเริ่มประสานการดูแลได้ทันที",
        steps: {
          create: {
            step: "1",
            title: "สร้างบัญชี",
            description: "สมัครในฐานะผู้ป่วยหรือทีมสนับสนุน ใช้เวลาไม่ถึง 2 นาที",
          },
          connect: {
            step: "2",
            title: "เชื่อมต่อทีมการดูแล",
            description: "ผู้ป่วยเชิญครอบครัวและเพื่อน ทีมสนับสนุนเพียงตอบรับคำเชิญ",
          },
          manage: {
            step: "3",
            title: "ดูแลสุขภาพร่วมกัน",
            description:
              "อัปโหลดเอกสาร ติดตามอาการ สนทนาอย่างปลอดภัย และรับข้อมูลเชิงลึกจาก AI",
          },
        },
      },
      testimonials: {
        heading: "เรื่องจริงที่เติมเต็มด้วยความหวัง",
        description:
          "ผู้ป่วยและครอบครัวที่พบทางเลือกใหม่ผ่านการวิเคราะห์งานวิจัยและการจับคู่การทดลองของ Polaris",
        list: {
          sarah: {
            quote:
              "Polaris แนะนำการทดลองที่ฉันคงไม่เจอเอง AI อธิบายว่ามันช่วยกรณีของฉันได้อย่างไร และครอบครัวก็ช่วยตัดสินใจ มันทำให้เราเห็นความหวังอีกครั้ง",
            author: "Sarah M.",
            role: "ผู้ป่วยมะเร็ง",
          },
          david: {
            quote:
              "AI ค้นพบแนวทางรักษาใหม่ที่หมอของแม่ยังไม่ได้พูดถึง เราพาไปคุยในนัดถัดไปและแผนการรักษาก็ดีขึ้นมาก",
            author: "David L.",
            role: "ลูกชายที่ดูแลแม่",
          },
          jennifer: {
            quote:
              "ทุกสัปดาห์ Polaris แสดงงานวิจัยล่าสุดที่เกี่ยวข้องกับอาการของพ่อ เรามั่นใจว่าไม่พลาดโอกาสรักษาที่สำคัญ และแดชบอร์ดช่วยให้ทุกคนในครอบครัวรับรู้ไปพร้อมกัน",
            author: "Jennifer K.",
            role: "ลูกสาว & ผู้ประสานงานการดูแล",
          },
        },
      },
      cta: {
        heading: "เริ่มต้นเส้นทางสู่การรักษาที่ดีกว่า",
        description:
          "เข้าร่วมผู้ป่วยที่ค้นพบความหวังใหม่ผ่านการวิเคราะห์งานวิจัยและการจับคู่ทดลองด้วย AI พร้อมแรงหนุนจากคนใกล้ตัวทุกก้าว",
        primaryCta: "เริ่มใช้ฟรีวันนี้",
        secondaryCta: "เข้าสู่ระบบ",
        footnote: "ใช้ฟรี • ไม่ต้องใช้บัตรเครดิต • ยกเลิกได้ทุกเมื่อ",
      },
      footer: {
        description: "ช่วยผู้ป่วยนำทางการรักษาด้วยการวิจัย AI และแรงสนับสนุนจากคนรัก",
        product: {
          title: "ผลิตภัณฑ์",
          links: {
            patients: "สำหรับผู้ป่วย",
            support: "สำหรับทีมสนับสนุน",
            features: "คุณสมบัติ",
            pricing: "ราคา",
          },
        },
        company: {
          title: "บริษัท",
          links: {
            about: "เกี่ยวกับเรา",
            privacy: "ความเป็นส่วนตัว",
            terms: "ข้อกำหนด",
            security: "ความปลอดภัย",
          },
        },
        support: {
          title: "การสนับสนุน",
          links: {
            docs: "เอกสาร",
            help: "ศูนย์ช่วยเหลือ",
            contact: "ติดต่อเรา",
          },
        },
        legal:
          "© {year} {app}. พัฒนาโดย Cloudflare Workers, Drizzle ORM และ React Router.",
      },
    },
    auth: {
      common: {
        emailLabel: "อีเมล",
        passwordLabel: "รหัสผ่าน",
        nameLabel: "ชื่อ",
        newPasswordLabel: "รหัสผ่านใหม่",
        confirmPasswordLabel: "ยืนยันรหัสผ่าน",
        emailPlaceholder: "suda@example.com",
        passwordPlaceholder: "••••••••••",
        namePlaceholder: "สุดา สายใจ",
        forgotPasswordLink: "ลืมรหัสผ่าน?",
        backToSignIn: "← กลับไปหน้าเข้าสู่ระบบ",
        orContinue: "หรือดำเนินต่อด้วย",
        socialLoginWith: "เข้าสู่ระบบด้วย {provider}",
        sessionExpired: "เซสชันหมดอายุเนื่องจากการดำเนินการที่สำคัญ กรุณาเข้าสู่ระบบอีกครั้ง",
      },
      signIn: {
        title: "เข้าสู่บัญชีของคุณ",
        description: "ยินดีต้อนรับกลับ กรุณาเข้าสู่ระบบเพื่อดำเนินการต่อ",
        button: "เข้าสู่ระบบ",
        buttonLoading: "กำลังเข้าสู่ระบบ...",
        noAccount: "ยังไม่มีบัญชี?",
        noAccountCta: "สมัครสมาชิก",
      },
      signUp: {
        title: "สร้างบัญชีของคุณ",
        description: "บอกเราว่าคุณเป็นผู้ป่วยหรือสมาชิกทีมสนับสนุนเพื่อให้ Polaris ปรับตามคุณ",
        roleLegend: "วันนี้ใครกำลังลงทะเบียน?",
        roleHelper:
          "เลือกบทบาทที่ใกล้เคียงที่สุด ทีมสนับสนุนรวมถึงครอบครัว เพื่อน และผู้เชี่ยวชาญด้านการดูแล",
        roles: {
          patient: {
            label: "ผู้ป่วยหรือครอบครัว",
            description: "ฉันกำลังต่อสู้กับมะเร็งหรือช่วยครอบครัววางแผนการรักษา",
          },
          caregiver_support: {
            label: "ทีมสนับสนุน",
            description:
              "ฉันเป็นส่วนหนึ่งของทีมสนับสนุนผู้ป่วย ทั้งครอบครัว เพื่อน หรือผู้เชี่ยวชาญ",
          },
        },
        button: "สมัครสมาชิก",
        buttonLoading: "กำลังสมัคร...",
        terms: {
          template: "เมื่อดำเนินการต่อ ถือว่าคุณยอมรับ {terms} และ {privacy} ของเรา",
          termsLabel: "ข้อกำหนดการใช้บริการ",
          privacyLabel: "นโยบายความเป็นส่วนตัว",
        },
        hasAccount: "มีบัญชีแล้ว?",
        hasAccountCta: "เข้าสู่ระบบ",
      },
      forgotPassword: {
        title: "ลืมรหัสผ่าน?",
        description: "กรอกอีเมลของคุณ เราจะส่งลิงก์รีเซ็ตให้",
        placeholder: "กรอกอีเมล",
        button: "ส่งลิงก์รีเซ็ต",
        buttonLoading: "กำลังส่ง...",
      },
      resetPassword: {
        title: "รีเซ็ตรหัสผ่าน",
        description: "กรุณากรอกรหัสผ่านใหม่ 8-32 ตัวอักษร",
        button: "รีเซ็ตรหัสผ่าน",
        buttonLoading: "กำลังรีเซ็ต...",
      },
      completeProfile: {
        titleTemplate: "สวัสดี {name} มาปรับ Polaris ให้ตรงใจคุณ",
        description: "บอกเราว่าคุณเป็นผู้ป่วยหรือทีมสนับสนุน เพื่อให้แดชบอร์ดเหมาะกับคุณ",
        roleLegend: "เลือกบทบาทที่เหมาะกับคุณที่สุด",
        roleHelper: "ทีมสนับสนุนรวมทุกคนที่ช่วยดูแล ทั้งครอบครัว เพื่อน และบุคลากรการแพทย์",
        button: "บันทึกและดำเนินการต่อ",
        buttonLoading: "กำลังอัปเดตบทบาท...",
      },
    },
    notFound: {
      message: "อุ๊ย! ไม่พบหน้า",
      detail: "ดูเหมือนว่าหน้าที่คุณกำลังมองหาไม่มีอยู่หรืออาจถูกลบไปแล้ว",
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
            geminiWithSearch: "Gemini 2.5 + بحث Google",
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
          empty:
            "لا توجد عمليات بحث بعد. ابدأ البحث العميق الأول أعلاه.",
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
            completed: "مكتمل",
            failed: "فشل",
            researching: "جارٍ البحث",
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
            description:
              "كل جولة تُبنى على السابقة لاستخراج أدلّة أعلى جودة.",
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
            description:
              "ترتبط الاقتباسات المضمّنة بقائمة المصادر أدناه.",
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
          empty:
            "ستظهر الاقتباسات هنا بعد اكتمال جولة واحدة على الأقل.",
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
        startFreeToday: "Bắt đầu miễn phí hôm nay",
        seeHowItWorks: "Xem cách hoạt động",
      },
      languageSwitcher: {
        label: "Ngôn ngữ",
        placeholder: "Chọn ngôn ngữ",
      },
      passwordField: {
        show: "Hiển thị mật khẩu",
        hide: "Ẩn mật khẩu",
      },
    },
    landing: {
      hero: {
        badge: "Nghiên cứu & ghép thử nghiệm lâm sàng bằng AI",
        title: "Làm chủ hành trình sức khỏe của bạn",
        highlight: "AI hỗ trợ, bạn quyết định",
        description:
          "Polaris trao lại quyền chủ động cho bạn và gia đình. AI cung cấp insight sâu sắc mang tính cá nhân hóa để bạn đưa ra quyết định y tế với sự tự tin.",
        primaryCta: "Bắt đầu miễn phí hôm nay",
        secondaryCta: "Xem cách hoạt động",
        trustBadges: [
          "Miễn phí khi bắt đầu",
          "Không cần thẻ tín dụng",
          "Bảo mật đạt chuẩn HIPAA",
        ],
      },
      patients: {
        badge: "Dành cho bệnh nhân",
        heading: "Chúng tôi giúp bạn tìm phương án điều trị tốt hơn",
        description:
          "Kết hợp phân tích nghiên cứu bằng AI và sự hỗ trợ từ người thân, Polaris đồng hành cùng bạn từ lúc hiểu chẩn đoán cho đến khi tìm thấy thử nghiệm lâm sàng mang lại hy vọng.",
        cta: "Bắt đầu với tư cách bệnh nhân",
        features: {
          aiCompanion: {
            title: "Trợ lý sức khỏe AI cá nhân",
            description:
              "Trợ lý AI hiểu toàn bộ hồ sơ của bạn, phân tích nghiên cứu, giải thích kết quả xét nghiệm, chuẩn bị cho buổi khám và tìm ra liệu pháp cùng thử nghiệm phù hợp nhất.",
          },
          supportTeam: {
            title: "Đội ngũ hỗ trợ luôn đồng hành",
            description:
              "Bạn không bao giờ đơn độc. Hãy mời gia đình, bạn bè cùng quản lý lịch hẹn, theo dõi điều trị và ra quyết định chung.",
          },
          documentHub: {
            title: "Trung tâm tài liệu tập trung",
            description:
              "Tải lên, sắp xếp và chia sẻ toàn bộ hồ sơ y tế an toàn. Kết quả xét nghiệm đến hình ảnh chẩn đoán đều được lưu trữ tại một nơi.",
          },
        },
      },
      caregivers: {
        badge: "Dành cho người chăm sóc",
        heading: "Hỗ trợ người thân với sự an tâm",
        description:
          "Dù bạn là thành viên gia đình hay bạn bè, Polaris cung cấp công cụ và thông tin để hỗ trợ tốt nhất.",
        cta: "Tham gia đội hỗ trợ",
        features: {
          monitor: {
            title: "Theo dõi nhiều bệnh nhân",
            description:
              "Bảng điều khiển hiển thị mọi bệnh nhân đã mời bạn. Nắm bắt tình trạng chỉ trong một cái nhìn, không cần gọi điện hay nhắn tin.",
          },
          coordinate: {
            title: "Phối hợp chăm sóc liền mạch",
            description:
              "Nhắn tin trực tiếp với bệnh nhân, nhận cập nhật về triệu chứng, thuốc men và lịch hẹn theo thời gian thực.",
          },
          assistant: {
            title: "Trợ lý AI cho đội hỗ trợ",
            description:
              "Nhận insight dựa trên dữ liệu, phân tích xu hướng và gợi ý chuẩn bị trước buổi khám để biết cần hỏi điều gì.",
          },
        },
      },
      howItWorks: {
        heading: "Sẵn sàng trong vài phút",
        description:
          "Không cần thiết lập phức tạp hay đào tạo dài. Đăng ký là có thể bắt đầu phối hợp chăm sóc ngay.",
        steps: {
          create: {
            step: "1",
            title: "Tạo tài khoản",
            description:
              "Đăng ký với tư cách bệnh nhân hoặc thành viên hỗ trợ. Chỉ mất chưa đến 2 phút.",
          },
          connect: {
            step: "2",
            title: "Kết nối đội ngũ chăm sóc",
            description:
              "Bệnh nhân mời gia đình, bạn bè. Đội hỗ trợ chỉ cần chấp nhận lời mời.",
          },
          manage: {
            step: "3",
            title: "Quản lý sức khỏe cùng nhau",
            description:
              "Tải tài liệu, theo dõi triệu chứng, nhắn tin an toàn và nhận insight từ AI.",
          },
        },
      },
      testimonials: {
        heading: "Những câu chuyện có thật đầy hy vọng",
        description:
          "Bệnh nhân và gia đình tìm thấy lựa chọn mới nhờ phân tích nghiên cứu và ghép thử nghiệm lâm sàng bằng AI của Polaris.",
        list: {
          sarah: {
            quote:
              "Polaris đã giới thiệu cho tôi một thử nghiệm mà tự tôi sẽ không bao giờ tìm thấy. AI giải thích vì sao nó phù hợp với trường hợp của tôi và gia đình giúp tôi đưa ra quyết định. Chúng tôi có lại hy vọng.",
            author: "Sarah M.",
            role: "Bệnh nhân ung thư",
          },
          david: {
            quote:
              "Phân tích AI phát hiện một hướng điều trị mới mà bác sĩ của mẹ tôi chưa đề cập. Chúng tôi mang theo đến buổi hẹn và kế hoạch điều trị đã thay đổi tích cực.",
            author: "David L.",
            role: "Người hỗ trợ mẹ",
          },
          jennifer: {
            quote:
              "Mỗi tuần Polaris gửi những nghiên cứu mới nhất liên quan đến tình trạng của bố tôi. Chúng tôi yên tâm rằng mình không bỏ lỡ cơ hội điều trị quan trọng và bảng điều khiển giúp cả gia đình nắm thông tin cùng lúc.",
            author: "Jennifer K.",
            role: "Con gái & điều phối viên chăm sóc",
          },
        },
      },
      cta: {
        heading: "Khởi đầu hành trình điều trị tốt hơn ngay hôm nay",
        description:
          "Gia nhập cộng đồng bệnh nhân tìm thấy hy vọng mới qua nghiên cứu và ghép thử nghiệm lâm sàng dựa trên AI, cùng sự đồng hành của gia đình ở mỗi bước.",
        primaryCta: "Bắt đầu miễn phí hôm nay",
        secondaryCta: "Đăng nhập",
        footnote: "Miễn phí • Không cần thẻ tín dụng • Hủy bất cứ lúc nào",
      },
      footer: {
        description:
          "Hỗ trợ bệnh nhân điều hướng hành trình điều trị với nghiên cứu AI và sự đồng hành của người thân.",
        product: {
          title: "Sản phẩm",
          links: {
            patients: "Cho bệnh nhân",
            support: "Cho đội hỗ trợ",
            features: "Tính năng",
            pricing: "Giá",
          },
        },
        company: {
          title: "Công ty",
          links: {
            about: "Giới thiệu",
            privacy: "Quyền riêng tư",
            terms: "Điều khoản",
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
          "© {year} {app}. Xây dựng bằng Cloudflare Workers, Drizzle ORM và React Router.",
      },
    },
    auth: {
      common: {
        emailLabel: "Email",
        passwordLabel: "Mật khẩu",
        nameLabel: "Họ tên",
        newPasswordLabel: "Mật khẩu mới",
        confirmPasswordLabel: "Xác nhận mật khẩu",
        emailPlaceholder: "minh@example.com",
        passwordPlaceholder: "••••••••••",
        namePlaceholder: "Minh Trần",
        forgotPasswordLink: "Quên mật khẩu?",
        backToSignIn: "← Quay lại đăng nhập",
        orContinue: "Hoặc tiếp tục với",
        socialLoginWith: "Đăng nhập bằng {provider}",
        sessionExpired:
          "Phiên của bạn đã hết hạn cho thao tác quan trọng. Vui lòng đăng nhập lại.",
      },
      signIn: {
        title: "Đăng nhập tài khoản",
        description: "Chào mừng trở lại! Vui lòng đăng nhập để tiếp tục.",
        button: "Đăng nhập",
        buttonLoading: "Đang đăng nhập...",
        noAccount: "Chưa có tài khoản?",
        noAccountCta: "Đăng ký",
      },
      signUp: {
        title: "Tạo tài khoản của bạn",
        description:
          "Cho chúng tôi biết bạn là bệnh nhân hay thành viên hỗ trợ để Polaris tùy chỉnh phù hợp.",
        roleLegend: "Hôm nay ai đăng ký?",
        roleHelper:
          "Chọn vai trò phù hợp nhất. Đội hỗ trợ gồm gia đình, bạn bè hoặc chuyên gia chăm sóc.",
        roles: {
          patient: {
            label: "Bệnh nhân hoặc người thân",
            description:
              "Tôi đang sống chung với ung thư hoặc hỗ trợ gia đình quản lý điều trị.",
          },
          caregiver_support: {
            label: "Đội hỗ trợ",
            description:
              "Tôi là một phần của mạng lưới hỗ trợ bệnh nhân — gia đình, bạn bè hoặc chuyên gia.",
          },
        },
        button: "Đăng ký",
        buttonLoading: "Đang đăng ký...",
        terms: {
          template:
            "Bằng việc tiếp tục, bạn đồng ý với {terms} và {privacy} của chúng tôi.",
          termsLabel: "Điều khoản dịch vụ",
          privacyLabel: "Chính sách bảo mật",
        },
        hasAccount: "Đã có tài khoản?",
        hasAccountCta: "Đăng nhập",
      },
      forgotPassword: {
        title: "Quên mật khẩu?",
        description:
          "Nhập email của bạn và chúng tôi sẽ gửi liên kết đặt lại mật khẩu.",
        placeholder: "Nhập email",
        button: "Gửi liên kết đặt lại",
        buttonLoading: "Đang gửi...",
      },
      resetPassword: {
        title: "Đặt lại mật khẩu",
        description: "Nhập mật khẩu mới gồm 8–32 ký tự.",
        button: "Đặt lại mật khẩu",
        buttonLoading: "Đang đặt lại...",
      },
      completeProfile: {
        titleTemplate: "Chào {name}, hãy cá nhân hóa Polaris",
        description:
          "Cho biết bạn là bệnh nhân hay đội hỗ trợ để chúng tôi điều chỉnh bảng điều khiển.",
        roleLegend: "Chọn vai trò phù hợp nhất",
        roleHelper:
          "Đội hỗ trợ gồm gia đình, bạn bè và chuyên gia y tế đang giúp bạn.",
        button: "Lưu và tiếp tục",
        buttonLoading: "Đang cập nhật vai trò...",
      },
    },
    notFound: {
      message: "Ôi! Không tìm thấy trang.",
      detail:
        "Có vẻ như trang bạn đang tìm kiếm không tồn tại hoặc có thể đã bị xóa.",
    },
    todos: {
      title: "Nhiệm vụ",
      addTask: "Thêm nhiệm vụ",
      createTaskTitle: "Tạo nhiệm vụ mới",
      createTaskDescription:
        "Thêm một nhiệm vụ mới với các chi tiết, mức độ ưu tiên và ngày hết hạn.",
      noTasksFound: "Không tìm thấy nhiệm vụ nào",
      noTasksFoundDetail:
        "Hãy thử điều chỉnh bộ lọc của bạn hoặc tạo một nhiệm vụ mới.",
      filters: {
        allTasks: "Tất cả nhiệm vụ",
        overdue: "Quá hạn",
        dueToday: "Hết hạn hôm nay",
        thisWeek: "Tuần này",
        completed: "Đã hoàn thành",
        allPriorities: "Tất cả các mức độ ưu tiên",
        urgent: "Khẩn cấp",
        high: "Cao",
        normal: "Bình thường",
        low: "Thấp",
        allCategories: "Tất cả các danh mục",
        medication: "Thuốc",
        appointment: "Cuộc hẹn",
        exercise: "Bài tập",
        diet: "Chế độ ăn",
        labWork: "Xét nghiệm",
        other: "Khác",
      },
      form: {
        taskTitle: "Tiêu đề nhiệm vụ",
        taskTitlePlaceholder: "Nhập mô tả nhiệm vụ",
        priority: "Mức độ ưu tiên",
        selectPriority: "Chọn mức độ ưu tiên",
        category: "Danh mục",
        selectCategory: "Chọn danh mục",
        dueDate: "Ngày hết hạn (Tùy chọn)",
        notes: "Ghi chú (Tùy chọn)",
        notesPlaceholder: "Thêm chi tiết hoặc hướng dẫn bổ sung",
        addTask: "Thêm nhiệm vụ",
        addingTask: "Đang thêm...",
      },
      item: {
        overdueBy: "Quá hạn bởi",
        due: "Hạn chót",
      },
    },
    userNav: {
      homePage: "Trang chủ",
      accountSettings: "Cài đặt tài khoản",
      adminPanel: "Bảng quản trị",
      logout: "Đăng xuất",
    },
    dashboard: {
      title: "Bảng điều khiển",
      uploadDocument: "Tải lên tài liệu",
      reviewTimeline: "Xem lại dòng thời gian",
      inviteSupportTeam: "Mời thành viên nhóm hỗ trợ",
      greeting: "Chào, {preferredName}!",
      overview: {
        title: "Bảng điều khiển của bạn",
        breadcrumb: "Tổng quan",
        welcomeBack: "Chào mừng trở lại",
        healthSummary: "Đây là bản tóm tắt sức khỏe hiện tại của bạn.",
        pendingReviews: "Đang chờ xem xét",
        document: "tài liệu",
        documents: "tài liệu",
        upcomingEvents: "Sự kiện sắp tới",
        none: "Không có",
        assistantStatus: "Trạng thái trợ lý",
        ready: "Sẵn sàng",
        wakingUp: "Đang khởi động",
        totalDocuments: "Tổng số tài liệu",
        timelineEventsTracked: "Sự kiện dòng thời gian được theo dõi",
        biomarkersTracked: "Chỉ số sinh học được theo dõi",
        selfReportsThisWeek: "Báo cáo tự thân trong tuần này",
        latestDocuments: "Tài liệu mới nhất",
        latestDocumentsDescription:
          "Các tài liệu bạn vừa thêm và trạng thái của chúng.",
        buildYourHealthRecord: "Xây dựng hồ sơ sức khỏe của bạn",
        buildYourHealthRecordDescription:
          "Bắt đầu bằng cách tải lên hồ sơ y tế đầu tiên của bạn. Polaris sẽ tự động sắp xếp và tạo tóm tắt cũng như các mục dòng thời gian cho bạn.",
        uploadDocumentAction: "Tải lên tài liệu",
        autoExtractTip:
          "Polaris tự động trích xuất chẩn đoán, thuốc và chỉ số sinh học để chúng xuất hiện trên toàn bộ trung tâm trong vài giây.",
        untitledDocument: "Tài liệu không có tiêu đề",
        uploaded: "Đã tải lên",
        recentTimelineEvents: "Sự kiện dòng thời gian gần đây",
        recentTimelineEventsDescription:
          "Các mốc quan trọng và hoạt động từ hành trình sức khỏe của bạn.",
        timelineStartsHere: "Dòng thời gian sức khỏe của bạn bắt đầu từ đây",
        timelineStartsHereDescription:
          "Khi bạn thêm tài liệu, các mốc quan trọng sẽ tự động xuất hiện. Bạn cũng có thể thêm các sự kiện của riêng mình, như cuộc hẹn hoặc phương pháp điều trị.",
        openTimeline: "Mở dòng thời gian",
        visitBrief: "Cần tóm tắt cuộc hẹn?",
        visitBriefDescription:
          "Bắt đầu một mục dòng thời gian để tạo một bản tóm tắt có thể in cho cuộc hẹn tiếp theo của bạn.",
        createTimelineEntry: "Tạo mục dòng thời gian",
        biomarkerHighlights: "Điểm nổi bật về chỉ số sinh học",
        biomarkerHighlightsDescription:
          "Kết quả xét nghiệm mới nhất của bạn và thông tin chi tiết do AI cung cấp.",
        trackedBiomarker: "chỉ số sinh học được theo dõi",
        trackedBiomarkers: "chỉ số sinh học được theo dõi",
        flaggedValue: "giá trị được gắn cờ",
        flaggedValues: "giá trị được gắn cờ",
        trackFirstBiomarker: "Theo dõi chỉ số sinh học đầu tiên của bạn",
        trackFirstBiomarkerDescription:
          "Ghi lại kết quả xét nghiệm gần đây để theo dõi xu hướng và nhận cảnh báo do AI cung cấp về những thay đổi quan trọng.",
        logBiomarker: "Ghi lại chỉ số sinh học",
        baselineLabsTip:
          "Mang theo kết quả xét nghiệm cơ bản trong 90 ngày qua—Polaris sẽ làm nổi bật các giá trị ngoài phạm vi ngay lập tức.",
        observed: "Quan sát",
        range: "Phạm vi",
        selfReportedNotes: "Ghi chú tự báo cáo",
        selfReportedNotesDescription:
          "Các mục nhập triệu chứng và ghi chú gần đây của bạn.",
        entryLogged: "mục đã ghi",
        entriesLogged: "mục đã ghi",
        categoryTracked: "danh mục được theo dõi",
        categoriesTracked: "danh mục được theo dõi",
        highSeverityNote: "ghi chú mức độ nghiêm trọng cao",
        highSeverityNotes: "ghi chú mức độ nghiêm trọng cao",
        captureHowYouFeel: "Ghi lại cảm giác của bạn",
        captureHowYouFeelDescription:
          "Ghi chú ngắn hàng ngày giúp nhóm chăm sóc của bạn biết được những gì đang hiệu quả. Bắt đầu với các triệu chứng, tâm trạng hoặc tác dụng của thuốc.",
        addSelfReport: "Thêm báo cáo tự thân",
        sharingPatternTip:
          "Chia sẻ một mẫu với nhóm hỗ trợ của bạn? Gắn thẻ ghi chú của bạn để họ nhận được bản cập nhật trong cuộc họp giao ban của họ.",
        symptom: "Triệu chứng:",
        unableToLoadDashboard: "Không thể tải bảng điều khiển",
        unableToLoadDashboardDescription:
          "Vui lòng làm mới trang hoặc thử lại sau vài phút.",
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
        badge: "أبحاث وتجارب سريرية مدعومة بالذكاء الاصطناعي",
        title: "تحكم في رحلتك الصحية",
        highlight: "مدعوم بالذكاء الاصطناعي وموجّه بك",
        description:
          "يعيد Polaris السيطرة إليك وإلى عائلتك. يقدم الذكاء الاصطناعي رؤى عميقة وشخصية لتتخذ قرارات صحية واثقة بدلًا من الاكتفاء بالاستجابة.",
        primaryCta: "ابدأ مجانًا اليوم",
        secondaryCta: "اكتشف كيف يعمل",
        trustBadges: [
          "مجاني للبدء",
          "لا حاجة لبطاقة ائتمان",
          "أمان متوافق مع HIPAA",
        ],
      },
      patients: {
        badge: "للمرضى",
        heading: "نساعدك في العثور على خيارات علاج أفضل",
        description:
          "من خلال دمج تحليلات الأبحاث المتقدمة مع دعم أحبائك، يرافقك Polaris من فهم التشخيص إلى العثور على تجارب سريرية تمنح الأمل.",
        cta: "ابدأ كمريض",
        features: {
          aiCompanion: {
            title: "مرافق صحي ذكي شخصي",
            description:
              "يفهم مساعد الذكاء الاصطناعي تاريخك الصحي بالكامل، ويحلل الأبحاث، ويشرح نتائج الفحوصات، ويجهزك للمواعيد، ويحدد العلاجات والتجارب الأكثر ملاءمة لك.",
          },
          supportTeam: {
            title: "فريق دعم دائمًا معك",
            description:
              "لن تكون وحدك. ادعُ العائلة والأصدقاء للمساعدة في مواعيدك ومتابعة العلاج واتخاذ القرارات معًا.",
          },
          documentHub: {
            title: "مركز مستندات موحد",
            description:
              "قم برفع وتنظيم ومشاركة جميع مستنداتك الطبية بأمان. نتائج المختبر والتصوير متاحة في مكان واحد.",
          },
        },
      },
      caregivers: {
        badge: "لفرق الدعم",
        heading: "ادعم من تحب بثقة",
        description:
          "سواء كنت تعتني بعائلتك أو أصدقائك، يوفر لك Polaris الأدوات والرؤى لتقديم أفضل دعم ممكن.",
        cta: "انضم إلى فريق الدعم",
        features: {
          monitor: {
            title: "راقب عدة مرضى",
            description:
              "يعرض لك لوحة التحكم جميع المرضى الذين دعوك. اطّلع على حالتهم فورًا دون مكالمات أو رسائل.",
          },
          coordinate: {
            title: "نسّق الرعاية بسهولة",
            description:
              "تواصل مباشرة مع المرضى وتلق تحديثات فورية حول الأعراض والأدوية والمواعيد.",
          },
          assistant: {
            title: "مساعد ذكاء اصطناعي لفرق الدعم",
            description:
              "احصل على رؤى مدعومة بالبيانات وتحليلات للاتجاهات ونصائح للاستعداد للمواعيد لتعرف الأسئلة التي يجب طرحها.",
          },
        },
      },
      howItWorks: {
        heading: "جاهز للاستخدام خلال دقائق",
        description:
          "لا إعدادات معقدة ولا تدريب طويل. سجل وابدأ تنسيق الرعاية فورًا.",
        steps: {
          create: {
            step: "1",
            title: "أنشئ حسابك",
            description: "سجل كمريض أو عضو فريق دعم في أقل من دقيقتين.",
          },
          connect: {
            step: "2",
            title: "واصل فريق الرعاية",
            description:
              "يدعو المرضى أحباءهم، ويقبل أعضاء الفريق الدعوة ببساطة.",
          },
          manage: {
            step: "3",
            title: "أدر الصحة معًا",
            description:
              "ارفع المستندات، تتبع الأعراض، تواصل بأمان، واحصل على رؤى مدعومة بالذكاء الاصطناعي.",
          },
        },
      },
      testimonials: {
        heading: "قصص حقيقية عن الأمل ونتائج أفضل",
        description:
          "مرضى وعائلات اكتشفوا خيارات علاج جديدة بفضل تحليلات الأبحاث ومطابقة التجارب السريرية في Polaris.",
        list: {
          sarah: {
            quote:
              "وفّر لي Polaris تجربة سريرية لم أكن لأجدها بمفردي. شرح الذكاء الاصطناعي كيف يمكن أن تناسب حالتي وساعدتني عائلتي في القرار. منحنا ذلك أملًا جديدًا.",
            author: "Sarah M.",
            role: "مريضة سرطان",
          },
          david: {
            quote:
              "كشف التحليل بالذكاء الاصطناعي خطة علاج جديدة لم يذكرها طبيب والدتي بعد. شاركناها في الموعد وتغيّرت خطتها للأفضل.",
            author: "David L.",
            role: "يدعم والدته",
          },
          jennifer: {
            quote:
              "يعرض لنا Polaris أسبوعيًا أحدث الأبحاث المتعلقة بحالة والدي. نشعر أننا لا نفوّت العلاجات المهمة ولوحة الدعم تُبقي العائلة بأكملها على اطلاع.",
            author: "Jennifer K.",
            role: "ابنة ومنسقة رعاية",
          },
        },
      },
      cta: {
        heading: "ابدأ رحلتك نحو خيارات علاج أفضل اليوم",
        description:
          "انضم إلى المرضى الذين وجدوا أملًا جديدًا عبر تحليلات الأبحاث ومطابقة التجارب السريرية بالذكاء الاصطناعي، مع دعم أحبائهم في كل خطوة.",
        primaryCta: "ابدأ مجانًا اليوم",
        secondaryCta: "تسجيل الدخول",
        footnote: "مجاني • لا حاجة لبطاقة • يمكن الإلغاء في أي وقت",
      },
      footer: {
        description:
          "نساعد المرضى في توجيه رحلتهم العلاجية عبر الذكاء الاصطناعي ودعم العائلة.",
        product: {
          title: "المنتج",
          links: {
            patients: "للمرضى",
            support: "لفرق الدعم",
            features: "الميزات",
            pricing: "الأسعار",
          },
        },
        company: {
          title: "الشركة",
          links: {
            about: "من نحن",
            privacy: "الخصوصية",
            terms: "الشروط",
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
          "© {year} {app}. تم بناؤه باستخدام Cloudflare Workers وDrizzle ORM وReact Router.",
      },
    },
    auth: {
      common: {
        emailLabel: "البريد الإلكتروني",
        passwordLabel: "كلمة المرور",
        nameLabel: "الاسم",
        newPasswordLabel: "كلمة المرور الجديدة",
        confirmPasswordLabel: "تأكيد كلمة المرور",
        emailPlaceholder: "ahmad@example.com",
        passwordPlaceholder: "••••••••••",
        namePlaceholder: "أحمد علي",
        forgotPasswordLink: "هل نسيت كلمة المرور؟",
        backToSignIn: "← العودة لتسجيل الدخول",
        orContinue: "أو المتابعة عبر",
        socialLoginWith: "تسجيل الدخول بواسطة {provider}",
        sessionExpired:
          "انتهت جلستك بسبب إجراء حساس. يرجى تسجيل الدخول مرة أخرى.",
      },
      signIn: {
        title: "سجّل دخولك إلى حسابك",
        description: "مرحبًا بعودتك! سجّل الدخول للمتابعة.",
        button: "تسجيل الدخول",
        buttonLoading: "جارٍ تسجيل الدخول...",
        noAccount: "لا تملك حسابًا؟",
        noAccountCta: "أنشئ حسابًا",
      },
      signUp: {
        title: "أنشئ حسابك",
        description:
          "أخبرنا إن كنت المريض أم ضمن فريق الدعم لنخصّص تجربة Polaris لك.",
        roleLegend: "من يقوم بالتسجيل اليوم؟",
        roleHelper:
          "اختر الدور الأنسب لك. يشمل فريق الدعم العائلة والأصدقاء والمتخصصين في الرعاية.",
        roles: {
          patient: {
            label: "مريض أو فرد من العائلة",
            description:
              "أعيش مع السرطان أو أساعد عائلتي في إدارة رحلة العلاج.",
          },
          caregiver_support: {
            label: "فريق الدعم",
            description:
              "أنا جزء من شبكة دعم المريض: عائلة أو أصدقاء أو مختصون.",
          },
        },
        button: "إنشاء حساب",
        buttonLoading: "جارٍ إنشاء الحساب...",
        terms: {
          template: "بالمتابعة، فإنك توافق على {terms} و{privacy} الخاصة بنا.",
          termsLabel: "شروط الخدمة",
          privacyLabel: "سياسة الخصوصية",
        },
        hasAccount: "لديك حساب بالفعل؟",
        hasAccountCta: "تسجيل الدخول",
      },
      forgotPassword: {
        title: "هل نسيت كلمة المرور؟",
        description: "أدخل بريدك الإلكتروني وسنرسل رابط إعادة التعيين.",
        placeholder: "أدخل البريد الإلكتروني",
        button: "إرسال الرابط",
        buttonLoading: "جارٍ الإرسال...",
      },
      resetPassword: {
        title: "إعادة تعيين كلمة المرور",
        description: "أدخل كلمة مرور جديدة تتكون من 8 إلى 32 حرفًا.",
        button: "إعادة التعيين",
        buttonLoading: "جارٍ التعيين...",
      },
      completeProfile: {
        titleTemplate: "مرحبًا {name}، لنجعل Polaris مناسبًا لك",
        description:
          "أخبرنا إن كنت المريض أو ضمن فريق الدعم كي نخصص لوحة التحكم.",
        roleLegend: "اختر الدور الأنسب لك",
        roleHelper:
          "يشمل فريق الدعم العائلة والأصدقاء والمهنيين الصحيين الموثوقين.",
        button: "حفظ ومتابعة",
        buttonLoading: "جارٍ تحديث الدور...",
      },
    },
    notFound: {
      message: "عفوًا! الصفحة غير موجودة.",
      detail: "يبدو أن الصفحة التي تبحث عنها غير موجودة أو ربما تمت إزالتها.",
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
      greeting: "مرحباً، {preferredName}!",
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
