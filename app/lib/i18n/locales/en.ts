import { legalDocuments } from "../legal-documents";

export const en = {
  languageName: "English",
  common: {
    home: "Home",
    labels: {
      patient: "Patient",
      you: "You",
    },
    sources: {
      clinicalTrialsGov: "ClinicalTrials.gov",
      nccn: "NCCN",
    },
    roles: {
      patient: "Patient or Family Member",
      caregiver_support: "Support Team",
      caregiver_family_doctor: "Family Doctor",
      caregiver_oncologist: "Oncologist",
      admin: "Administrator",
    },
    recommendations: {
      avoid: "Avoid",
      use_with_caution: "Use with caution",
      acceptable: "Acceptable",
    },
    actions: {
      signIn: "Sign In",
      signUp: "Sign Up",
      getStarted: "Get Started Free",
      startFreeToday: "Start Free Today",
      seeHowItWorks: "See How It Works",
      signOut: "Sign out",
      save: "Save",
      cancel: "Cancel",
      delete: "Delete",
      edit: "Edit",
      view: "View",
      download: "Download",
      upload: "Upload",
      search: "Search",
      filter: "Filter",
      addFilter: "Add Filter",
      export: "Export",
      remove: "Remove",
      clear: "Clear",
      more: "More",
      close: "Close",
      confirm: "Confirm",
      submit: "Submit",
      continue: "Continue",
      back: "Back",
      backToHome: "Back to home",
      goHome: "Go home",
      reloadPage: "Reload page",
      scrollToTop: "Scroll to top",
      scrollToBottom: "Scroll to bottom",
    },
    a11y: {
      breadcrumb: "Breadcrumb",
      analysisProgress: "Analysis progress",
      secondOpinionAnalysisProgress: "Second opinion analysis progress",
    },
    languageSwitcher: {
      label: "Language",
      placeholder: "Select language",
    },
    passwordField: {
      show: "Show password",
      hide: "Hide password",
    },
    colorSchemeToggle: {
      toggleLabel: "Toggle color scheme",
      lightTheme: "Light",
      darkTheme: "Dark",
      systemTheme: "System",
    },
    appLogo: {
      tagline: "Empowering Patients",
    },
    avatarCropper: {
      changeImage: "Change image",
      uploadImage: "Upload image",
      userAvatar: "User avatar",
      defaultAvatar: "Default avatar",
      removeImage: "Remove image",
      uploadImageFile: "Upload image file",
      avatarCropperTitle: "Avatar cropper",
      avatarCropperDescription: "Avatar cropper dialog",
      zoomSlider: "Zoom slider",
      cancel: "Cancel",
      setAvatar: "Set avatar",
    },
    avatarSelector: {
      currentAvatarAlt: "Current avatar",
      fileSizeError: "File size must be less than {maxSize}.",
      fileTypeError: "Only .jpg, .jpeg, .png and .webp formats are supported.",
      changeAvatar: "Change avatar",
      deleteAvatar: "Delete avatar",
      addAvatar: "Add avatar",
    },
    fileUpload: {
      errors: {
        invalidTypeTemplate: 'File "{file}" is not an accepted file type.',
        maxFilesTemplate: "You can only upload a maximum of {maxFiles} files.",
        someFilesTooLargeTemplate:
          "Some files exceed the maximum size of {maxSize}.",
        fileTooLargeTemplateSingle:
          "File exceeds the maximum size of {maxSize}.",
      },
    },
    aiTipBadge: {
      label: "Polaris tip",
    },
    status: {
      loading: "Loading…",
      loadingIndicator: "Loading...",
      saving: "Saving…",
      deleting: "Deleting…",
      signingOut: "Signing out…",
      processing: "Processing…",
      reprocessing: "Reprocessing…",
      updating: "Updating…",
      creating: "Creating…",
      success: "Success",
      error: "Error",
      warning: "Warning",
      info: "Info",
      pending: "Pending",
      ready: "Ready",
      failed: "Failed",
      archived: "Archived",
      open: "Open",
      snoozed: "Snoozed",
      cleared: "Cleared",
    },
    priorities: {
      low: "Low",
      normal: "Normal",
      standard: "Standard",
      medium: "Medium",
      high: "High",
      urgent: "Urgent",
      critical: "Critical",
    },
    messages: {
      pleaseTryAgain: "Please try again",
      noResultsFound: "No results found",
      invalidRequest: "Invalid request",
      failedToLoadImage: "Failed to load image",
      unknown: "Unknown",
      unauthorized: "Unauthorized",
      forbidden: "Forbidden",
      profileIncomplete: "Profile incomplete",
      tooManyRequests: "Too many requests",
      internalServerError: "Internal server error",
      methodNotAllowed: "Method not allowed",
      invalidJsonPayload: "Invalid JSON payload",
      invalidJsonBody: "Invalid JSON body",
      templateRequired: "Template is required",
      patientIdRequired: "Patient ID is required.",
      validationFailed: "Validation failed",
      invalidIntent: "Invalid intent",
      invalidAction: "Invalid action.",
      invalidColorScheme: "Invalid color scheme",
    },
    auditLog: {
      descriptions: {
        viewedWorkspace: "Viewed patient workspace",
        viewedSummary: "Viewed patient summary",
        viewedDocumentsTab: "Viewed documents tab",
        viewedMessagesTab: "Viewed messages tab",
        viewedTasksTab: "Viewed tasks tab",
        viewedAccessTab: "Viewed access tab",
        viewedDocument: "Viewed document",
        viewedDocumentWithTitle: "Viewed document: {title}",
        uploadedDocument: "Uploaded document",
        uploadedDocumentWithTitle: "Uploaded document: {title}",
        approvedExtraction: "Approved AI extraction",
        approvedExtractionWithTitle: "Approved AI extraction for: {title}",
        sentMessage: "Sent message",
        markedMessagesRead: "Marked messages read",
        markedMessagesReadWithCount: "Marked {count} messages as read",
        createdTask: "Created task",
        createdTaskWithTitle: "Created task: {title}",
        updatedTask: "Updated task",
        updatedTaskWithTitle: "Updated task: {title}",
        updatedTaskFieldWithTitle: "Updated {field} for task: {title}",
        movedTask: "Moved task",
        movedTaskWithDetails: 'Moved task "{title}" from {from} to {to}',
        changedAccessWithLevels: "Changed access from {prev} to {newLevel}",
        updatedPermissions: "Updated permissions",
        requestedManageAccess: "Requested manage access",
        approvedManageAccessRequest: "Approved manage access request",
        deniedManageAccessRequest: "Denied manage access request",
        adjustedCredits: "Adjusted credits",
        adjustedCreditsWithAmount: "Adjusted credits by {amount}",
      },
      csvHeaders: {
        id: "ID",
        timestamp: "Timestamp",
        actorName: "Actor Name",
        actorEmail: "Actor Email",
        actorRole: "Actor Role",
        patientName: "Patient Name",
        patientEmail: "Patient Email",
        action: "Action",
        resourceType: "Resource Type",
        resourceId: "Resource ID",
        description: "Description",
      },
    },
    patientContextSnapshot: {
      headings: {
        snapshot: "# Patient Context Snapshot",
        documentSummaries: "## Document Summaries",
        selfReports: "## Self Reports",
        biomarkers: "## Biomarkers",
        timeline: "## Timeline",
        careTasks: "## Care Tasks",
        patientQuestions: "## Patient Questions",
      },
      tables: {
        selfReports: {
          headers: {
            date: "Date",
            category: "Category",
            symptom: "Symptom",
            severity: "Severity",
            notes: "Notes",
          },
        },
        biomarkers: {
          headers: {
            biomarker: "Biomarker",
            value: "Value",
            flagged: "Flagged",
            observed: "Observed",
          },
        },
        timeline: {
          headers: {
            date: "Date",
            type: "Type",
            title: "Title",
            description: "Description",
          },
        },
        careTasks: {
          headers: {
            status: "Status",
            category: "Category",
            priority: "Priority",
            title: "Title",
            due: "Due",
          },
        },
      },
      defaults: {
        notReported: "Not reported",
        unknown: "unknown",
        unknownDate: "an unknown date",
        symptomCategory: "symptom",
        unknownBiomarker: "Unknown biomarker",
        yes: "yes",
        no: "no",
        eventType: "event",
        untitledEvent: "Untitled event",
        done: "done",
        open: "open",
        other: "other",
        normalPriority: "normal",
        untitledTask: "Untitled task",
        dash: "—",
        recent: "recent",
        sourceChat: "assistant-chat",
        sourceDeepSearch: "deep-search",
      },
      documentSummaryUnavailableTemplate:
        "Summary not available yet for document {id}",
      updatedTemplate: " _(updated {date})_",
    },
    tables: {
      defaults: {
        notReported: "Not reported",
        untitledSource: "Untitled source",
      },
      biomarkers: {
        headers: {
          observed: "Observed",
        },
      },
    },
    shortcuts: {
      heading: "Keyboard Shortcuts",
      descriptions: {
        goToDashboard: "Go to Home",
        goToDocuments: "Go to Documents",
        goToMessages: "Go to Messages",
        goToSettings: "Go to Settings",
        search: "Search",
        newDocument: "New Document",
        toggleTheme: "Toggle Theme",
        showHelp: "Show Help",
        formSubmit: "Submit form",
        formCancel: "Cancel",
        formReset: "Reset form",
        table: {
          next: "Next row",
          previous: "Previous row",
          first: "First row",
          last: "Last row",
          select: "Select row",
          open: "Open row",
        },
      },
    },
    pagination: {
      ariaLabel: "Pagination",
      pageOfTemplate: "Page {page} of {total}",
      previous: "Previous",
      next: "Next",
      goToPrevious: "Go to previous page",
      goToNext: "Go to next page",
      morePages: "More pages",
    },
    sidebar: {
      title: "Sidebar",
      mobileDescription: "Displays the mobile sidebar.",
      toggleLabel: "Toggle Sidebar",
    },
    workspace: {
      viewModeLegend: "Workspace view mode",
    },
    brand: {
      polarisIconAlt: "Polaris icon",
      polarisWordmarkAlt: "Polaris wordmark",
      google: "Google",
      github: "GitHub",
    },
    form: {
      name: "Name",
      email: "Email",
      password: "Password",
      confirmPassword: "Confirm Password",
      description: "Description",
    },
    search: {
      quickPlaceholder: "Quick search...",
      recent: "Recent",
    },
    commandPalette: {
      title: "Command Palette",
      description: "Search for a command to run...",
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
      conversation: {
        emptyState: {
          title: "No messages yet",
          description: "Start a conversation to see messages here",
        },
      },
      input: {
        placeholder:
          "Ask the assistant for summaries, next steps, or follow-ups…",
        placeholderGeneric: "What would you like to know?",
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
      summaryCard: {
        title: "Assistant summary",
        online: "Online",
        idle: "Idle",
        updated: "Updated {relative}",
        updatedFallback: "Updated moments ago",
      },
      ui: {
        quickPrompts: "Quick Prompts",
        thinking: "Thinking...",
        thoughtShort: "Thought for a few seconds",
        thoughtDuration: "Thought for {seconds} seconds",
        usedSourcesTemplate: "Used {count} sources",
        send: "Send message",
        previousBranch: "Previous branch",
        nextBranch: "Next branch",
        branchPageTemplate: "{current} of {total}",
      },
      attachments: {
        addPhotosOrFiles: "Add photos or files",
        uploadFiles: "Upload files",
        imageLabel: "Image",
        fileLabel: "Attachment",
        altFallback: "attachment",
        removeAttachmentAria: "Remove attachment",
        errors: {
          accept: "No files match the accepted types.",
          maxFileSize: "All files exceed the maximum size.",
          maxFiles: "Too many files. Some were not added.",
        },
      },
    },
  },
  landing: {
    meta: {
      titleTemplate: "{app} | Empowering Patients",
      description:
        "{app} helps patients and support teams organize medical records, track biomarkers, interpret guidelines, surface additional insights through deep search and research, and explore clinical trial options.",
    },
    hero: {
      badge: "Get everything you need to know",
      title: "AI-driven individualized clinical analysis",
      highlight: "Your decisions, empowered by our support.",
      description:
        "Polaris is always here for you and your family. Our rigorously trained AI delivers clear, personalized insights so you can make informed, confident decisions at every step of treatment.",
      primaryCta: "Start Your Journey",
      secondaryCta: "Learn How We Help",
      trustBadges: [
        "Start free",
        "Free credits on signup",
        "Privacy you can trust",
      ],
    },
    patients: {
      badge: "For Patients and Families",
      heading: "Discovering better treatment options, together.",
      description:
        "Polaris combines advanced AI analysis with expert support—from understanding a diagnosis to exploring clinical trials that bring new hope.",
      cta: "Start Your Patient Journey",
      features: {
        aiCompanion: {
          title: "Your Personal AI Health Companion",
          description:
            "Your AI companion is here to listen and understand your complete health history. It helps clarify research, explain test results, prepare you for appointments, and gently guide you toward personalized treatment options and clinical trials.",
        },
        supportTeam: {
          title: "Your Support Circle, Always Close",
          description:
            "You're never alone on this journey. Easily invite family and friends to help manage appointments, track your progress, and make important decisions with you, together.",
        },
        documentHub: {
          title: "Your Secure Document Hub",
          description:
            "A safe and simple place to upload, organize, and share your medical documents. From lab results to imaging reports, everything is organized and accessible when you need it.",
        },
      },
    },
    caregivers: {
      badge: "For Your Support Team",
      heading: "Support your loved ones with clarity and confidence.",
      description:
        "Whether you're family, a friend, or a professional support team member, Polaris provides you with the tools and information you need to offer the best possible support.",
      cta: "Join a Support Team",
      features: {
        monitor: {
          title: "A Clear View of Their Journey",
          description:
            "A single, shared home page shows you the status of each patient who has invited you, so you can stay informed at a glance without needing to call or message.",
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
        "No complicated setup or training needed. Just a few simple steps to start coordinating care.",
      steps: {
        create: {
          step: "1",
          title: "Create Your Account",
          description:
            "Signing up as a patient or support team member is quick and easy—it takes less than two minutes.",
        },
        connect: {
          step: "2",
          title: "Connect Your Care Circle",
          description:
            "Patients can invite family, friends, or support team members to join their circle. Support team members simply accept the invitation to connect.",
        },
        manage: {
          step: "3",
          title: "Manage Your Health Journey, Together",
          description:
            "Start uploading documents, tracking symptoms, messaging securely, and receiving helpful AI-powered insights.",
        },
      },
    },
    testimonials: {
      heading: "Real stories of hope and empowerment",
      description:
        "Hear from patients and families who have found new paths with Polaris.",
      list: {
        sarah: {
          quote:
            "Polaris found a clinical trial I never would have discovered on my own. The AI helped me understand how it could help my specific situation, and my family was there to support my decision. It brought us so much hope.",
          author: "Sarah M.",
          role: "Patient",
        },
        david: {
          quote:
            "The AI analysis uncovered a new treatment approach that my mother's doctor hadn't considered. We brought the information to her next appointment, and it led to a positive change in her treatment plan.",
          author: "David L.",
          role: "Son and Supporter",
        },
        jennifer: {
          quote:
            "Every week, Polaris provides the latest research relevant to my father's condition. We feel so much more empowered knowing we're not missing potentially life-changing options. The home page keeps our whole family on the same page.",
          author: "Jennifer K.",
          role: "Daughter and Care Coordinator",
        },
      },
    },
    cta: {
      heading: "Start your journey toward better treatment options today.",
      description:
        "Join a community of patients finding new hope through AI-powered research and clinical trial discovery, all while surrounded by the love and support of family and friends.",
      primaryCta: "Start Your Journey Free",
      secondaryCta: "Sign In to Your Account",
      footnote: "Free to start • No credit card required • You're in control",
    },
    footer: {
      description:
        "Helping you and your loved ones navigate the path to better health with compassionate AI and community support.",
      product: {
        title: "Product",
        links: {
          patients: "For Patients and Families",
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
        "© {year} {app}. All rights reserved. This service is for informational purposes only and is not a substitute for professional medical advice, diagnosis, or treatment. Always seek the advice of your physician or other qualified health provider with any questions you may have regarding a medical condition.",
    },
  },
  legal: {
    documents: legalDocuments.en,
  },
  emails: {
    footerCopyright: "© 2025 Polaris Health. All rights reserved.",
    verification: {
      subject: "Verify your Polaris Health account",
      heroTitle: "Welcome to Polaris Health",
      heroSubtitle: "Your healthcare journey starts here",
      heading: "Verify Your Email Address",
      greeting: "Hi {name},",
      intro:
        "Thank you for signing up for Polaris Health! To complete your registration and start managing your health information, please verify your email address by clicking the button below.",
      action: "Verify Email Address",
      copyInstruction: "Or copy and paste this link into your browser:",
      expiryLabel: "Important:",
      expiryDetail:
        "This verification link will expire in 24 hours for your security.",
      ignore:
        "If you didn't create an account with Polaris Health, please disregard this email.",
    },
    passwordReset: {
      subject: "Reset your Polaris Health password",
      heroTitle: "Password Reset",
      heroSubtitle: "Secure your account",
      heading: "Reset Your Password",
      greeting: "Hi {name},",
      intro:
        "We received a request to reset your Polaris Health account password. If you made this request, please click the button below to create a new password.",
      action: "Reset Password",
      copyInstruction: "Or copy and paste this link into your browser:",
      expiryLabel: "Security Notice:",
      expiryDetail:
        "This password reset link will expire in 1 hour for your protection.",
      ignore:
        "If you didn't request a password reset, please ignore this email. Your account remains secure.",
      supportNote:
        "If you need further assistance, please contact our support team.",
    },
    taskReminder: {
      common: {
        greeting: "Hi {name},",
        labels: {
          task: "Task",
          due: "Due",
          priority: "Priority",
          category: "Category",
          notes: "Notes",
          createdBy: "Created by",
        },
        cta: "View Tasks",
        signature: "Best regards,\nThe Polaris Health Team",
      },
      created: {
        subject: "New Task: {title}",
        heading: "New Task Added",
        intro: "A new task has been added:",
        introWithCreator: "A new task has been added by {creator}:",
        closing: "You can view and manage this task anytime.",
      },
      dueSoon: {
        subject: "Reminder: {title} due in 24 hours",
        heading: "Task Due Soon",
        intro: "This is a reminder that the following task is due in 24 hours:",
        closing: "Don't forget to complete this task before the deadline!",
      },
      dueUrgent: {
        subject: "Urgent: {title} due in 1 hour",
        heading: "Urgent Task Reminder",
        intro: "This task is due in 1 hour:",
        closing: "Please complete this task as soon as possible!",
      },
    },
    templates: {
      message_received: {
        subject: "New Message from {{senderName}}",
        html: '<div><p>Hi {{firstName}},</p><p>You have a new message from {{senderName}}.</p><p><strong>Sent:</strong> {{sentTime}}</p><p>{{message}}</p><p><a href="{{messageUrl}}">View message</a></p><p>Best regards,<br/>The Polaris Health Team</p></div>',
        text: "Hi {{firstName}},\nYou have a new message from {{senderName}} (sent {{sentTime}}):\n{{message}}\nView: {{messageUrl}}\n\nBest regards,\nThe Polaris Health Team",
      },
      caregiver_invitation_sent: {
        subject: "{{patientName}} invited you to join their support team",
        html: '<div><p>Hi {{caregiverName}},</p><p>{{patientName}} invited you to join their support team on Polaris Health.</p><p>Role: {{relationship}}</p><p>Invitation expires: {{expirationDate}}</p><p><a href="{{acceptInvitationUrl}}">Accept invitation</a></p><p>Best regards,<br/>The Polaris Health Team</p></div>',
        text: "Hi {{caregiverName}},\n{{patientName}} invited you to join their support team.\nRole: {{relationship}}\nInvitation expires: {{expirationDate}}\nAccept: {{acceptInvitationUrl}}\n\nBest regards,\nThe Polaris Health Team",
      },
      caregiver_invitation_accepted: {
        subject: "{{caregiverName}} accepted your invitation",
        html: '<div><p>Hi {{patientName}},</p><p>{{caregiverName}} accepted your invitation.</p><p>Email: {{caregiverEmail}}</p><p>Relationship: {{relationship}}</p><p><a href="{{caregiversUrl}}">Manage support team</a></p><p>Best regards,<br/>The Polaris Health Team</p></div>',
        text: "Hi {{patientName}},\n{{caregiverName}} accepted your invitation.\nEmail: {{caregiverEmail}}\nRelationship: {{relationship}}\nManage: {{caregiversUrl}}\n\nBest regards,\nThe Polaris Health Team",
      },
      caregiver_invitation_cancelled: {
        subject: "{{patientName}} cancelled your invitation",
        html: "<div><p>Hi {{caregiverName}},</p><p>{{patientName}} cancelled their invitation for you to join their support team.</p><p>If this seems unexpected, please reach out to them directly.</p><p>Best regards,<br/>The Polaris Health Team</p></div>",
        text: "Hi {{caregiverName}},\n{{patientName}} cancelled their invitation for you to join their support team.\nIf this seems unexpected, please reach out to them directly.\n\nBest regards,\nThe Polaris Health Team",
      },
      caregiver_invitation_resent: {
        subject: "Reminder: {{patientName}} invited you to their support team",
        html: '<div><p>Hi {{caregiverName}},</p><p>This is a reminder that {{patientName}} invited you to their support team.</p><p>Role: {{relationship}}</p><p>Invitation expires: {{newExpirationDate}}</p><p><a href="{{acceptInvitationUrl}}">Accept invitation</a></p><p>Best regards,<br/>The Polaris Health Team</p></div>',
        text: "Hi {{caregiverName}},\nReminder: {{patientName}} invited you to their support team.\nRole: {{relationship}}\nInvitation expires: {{newExpirationDate}}\nAccept: {{acceptInvitationUrl}}\n\nBest regards,\nThe Polaris Health Team",
      },
      caregiver_permission_updated: {
        subject: "Your permissions for {{patientName}} have been updated",
        html: '<div><p>Hi {{caregiverName}},</p><p>{{patientName}} updated your permissions.</p><p>Previous: {{previousPermission}}</p><p>New: {{newPermission}}</p><p><a href="{{supportWorkspaceUrl}}">Open support workspace</a></p><p>Best regards,<br/>The Polaris Health Team</p></div>',
        text: "Hi {{caregiverName}},\n{{patientName}} updated your permissions.\nPrevious: {{previousPermission}}\nNew: {{newPermission}}\nOpen workspace: {{supportWorkspaceUrl}}\n\nBest regards,\nThe Polaris Health Team",
      },
      caregiver_access_revoked: {
        subject: "Your access to {{patientName}} was revoked",
        html: "<div><p>Hi {{caregiverName}},</p><p>{{patientName}} revoked your access to their health information.</p><p>If this is unexpected, please contact them directly.</p><p>Best regards,<br/>The Polaris Health Team</p></div>",
        text: "Hi {{caregiverName}},\n{{patientName}} revoked your access to their health information.\nIf this is unexpected, please contact them directly.\n\nBest regards,\nThe Polaris Health Team",
      },
      caregiver_manage_access_approved: {
        subject: "{{patientName}} approved your manage access request",
        html: '<div><p>Hi {{caregiverName}},</p><p>{{patientName}} approved your manage access request. You can now manage documents, messages, and tasks.</p><p><a href="{{supportWorkspaceUrl}}">Open support workspace</a></p><p>Best regards,<br/>The Polaris Health Team</p></div>',
        text: "Hi {{caregiverName}},\n{{patientName}} approved your manage access request. You can now manage documents, messages, and tasks.\nOpen workspace: {{supportWorkspaceUrl}}\n\nBest regards,\nThe Polaris Health Team",
      },
      caregiver_manage_access_denied: {
        subject: "{{patientName}} declined your manage access request",
        html: '<div><p>Hi {{caregiverName}},</p><p>{{patientName}} declined your manage access request. You still have view-only access.</p><p><a href="{{supportWorkspaceUrl}}">Open support workspace</a></p><p>Best regards,<br/>The Polaris Health Team</p></div>',
        text: "Hi {{caregiverName}},\n{{patientName}} declined your manage access request. You still have view-only access.\nOpen workspace: {{supportWorkspaceUrl}}\n\nBest regards,\nThe Polaris Health Team",
      },
      manage_access_request_patient: {
        subject: "{{caregiverName}} requested manage access",
        html: '<div><p>Hi {{patientName}},</p><p>{{caregiverName}} ({{caregiverEmail}}) requested manage-level access to help triage documents and tasks.</p><p><a href="{{dashboardUrl}}">Review request</a></p><p>If you\'ve already responded, you can ignore this email.</p><p>Best regards,<br/>The Polaris Health Team</p></div>',
        text: "Hi {{patientName}},\n{{caregiverName}} ({{caregiverEmail}}) requested manage-level access to help triage documents and tasks.\nReview request: {{dashboardUrl}}\nIf you've already responded, you can ignore this email.\n\nBest regards,\nThe Polaris Health Team",
      },
      manage_access_request_decision: {
        subject: "Your manage access request was {{decision}}",
        html: '<div><p>Hi {{caregiverName}},</p><p>Your manage access request for {{patientName}} was {{decision}}.</p><p><a href="{{dashboardUrl}}">Open workspace</a></p><p>Best regards,<br/>The Polaris Health Team</p></div>',
        text: "Hi {{caregiverName}},\nYour manage access request for {{patientName}} was {{decision}}.\nOpen workspace: {{dashboardUrl}}\n\nBest regards,\nThe Polaris Health Team",
      },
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
      successToast: "Password reset link sent to your email!",
    },
    resetPassword: {
      title: "Set a New Password",
      description:
        "Create a new, strong password for your account. It must be at least 8 characters long.",
      emailLabel: "Email address",
      button: "Reset Password",
      buttonLoading: "Resetting...",
      successToast: "Password reset successfully! Please sign in again.",
    },
    betterError: {
      metaTitle: "Authentication Error",
      title: "Authentication Error",
      descriptionFallback:
        "We encountered an issue while processing your request. Please try again or contact the application owner if the problem persists.",
      actions: {
        signIn: "Go to sign in",
        goHome: "Take me home",
      },
      errorCodeTemplate: "Error code: {code}",
    },
    completeProfile: {
      titleTemplate: "Welcome, {name}! Let's set up your profile.",
      title: "Welcome! Let's set up your profile.",
      description:
        "A few more details will help us tailor your experience and connect you with the right resources.",
      roleLegend: "What is your primary role?",
      roleHelper:
        "This helps us understand how you'll be using Polaris. You can always change this later.",
      button: "Complete Profile",
      buttonLoading: "Saving...",
      errors: {
        agreementRequired: "You must agree to the terms and conditions.",
        saveFailed: "We couldn't save your role just yet. Please try again.",
      },
    },
    errors: {
      invalidFormData: "Invalid form data.",
      verifyEmailBeforeSignIn:
        "Please verify your email address before signing in.",
      resendEmail: "Resend Email",
      signInFailed: "Sign in failed.",
      invalidLoginMethod: "Invalid login method.",
      unexpectedError: "An unexpected error occurred.",
      signUpSuccessful:
        "Sign up successful! Please check your email for a verification link.",
      didntReceiveIt: "Didn't receive it?",
    },
    pageTitles: {
      signIn: "Sign In",
      signUp: "Sign Up",
    },
    resendVerification: {
      title: "Resend Verification Email",
      description:
        "Enter your email address to receive a new verification link",
      emailLabel: "Email address",
      emailPlaceholder: "email@example.com",
      submit: "Send Verification Email",
      submitting: "Sending...",
      tipsTitle: "Didn't receive the email?",
      tips: [
        "Check your spam or junk folder",
        "Make sure you entered the correct email address",
        "Wait a few minutes for the email to arrive",
      ],
      alreadyVerified: "Already verified?",
      signInCta: "Sign in",
      success:
        "Verification email sent! Please check your inbox and spam folder.",
      invalidEmail: "Please enter a valid email address",
      failedToSend: "Failed to send verification email. Please try again.",
    },
  },
  notFound: {
    title: "Not found",
    message: "Oops! We can't find that page.",
    content: "Not found",
    detail:
      "It looks like the page you're looking for doesn't exist or may have been moved. Let's get you back on track.",
    pageNotFoundDetail: "The requested page could not be found.",
  },
  errors: {
    unexpected: "An unexpected error occurred.",
    notFound404: "404 Not Found",
    error: "Error",
    generic: "An error occurred",
    operationFailed: "Operation failed",
    serverConfiguration: "Server configuration error. Please try again.",
    boundary: {
      title: "Oops! Something went wrong",
      notFoundTitle: "Page not found.",
      unexpectedDetail: "An unexpected error occurred. Please try again.",
      stackTrace: "Stack trace",
    },
  },
  validation: {
    password: {
      required: "Password is required.",
      minLength: "Password must be at least 8 characters long.",
      maxLength: "Password must be less than 32 characters long.",
    },
    name: {
      required: "Name is required.",
      minLength: "Name must be at least 3 characters long.",
    },
    adminName: {
      minLength: "Name must be at least 2 characters.",
      maxLength: "Name must be under 120 characters.",
    },
    email: {
      required: "Email is required.",
      tooLong: "Email must be under 190 characters.",
      invalid: "Invalid email address.",
    },
    token: {
      required: "Token is required.",
    },
    agreement: {
      required: "You must agree to the terms and conditions.",
    },
    auth: {
      invalidProvider: "Invalid sign-in provider specified.",
      passwordConfirmationMismatch:
        "New password and confirm password do not match.",
    },
    todos: {
      titleRequired: "Todo title is required.",
      titleMinLength: "Todo title must be at least 10 characters long.",
      titleMaxLength: "Todo title must be less than 255 characters long.",
      patientIdRequired: "Valid patient ID is required.",
      dueDateFuture: "Due date must be in the future.",
    },
    patientInsights: {
      numberInvalid: "Enter a valid number.",
      valueRequired: "Value is required.",
      observationDateRequired: "Observation date is required.",
      dateInvalid: "Enter a valid date.",
      biomarkerNameRequired: "Enter a biomarker name.",
      biomarkerNameTooLong: "Biomarker name is too long.",
      unitTooLong: "Unit must be 24 characters or less.",
      minCannotExceedMax: "Minimum cannot exceed maximum.",
      categoryRequired: "Choose a category.",
      categoryTooLong: "Category is too long.",
      symptomTooLong: "Keep the symptom name short.",
      severityInvalid: "Select a severity level.",
      noteTooLong: "Keep the note under 2000 characters.",
      noteOrSymptomRequired: "Please include a note or symptom to record.",
    },
    adminPatients: {
      patientNameRequired: "Patient name is required.",
      patientRequired: "Patient is required.",
      patientIdRequired: "Patient ID is required.",
      supportConnectionRequired: "Support connection is required.",
      relationshipIdRequired: "Relationship ID is required.",
      keepUnder190: "Keep this under 190 characters.",
      languageTooLong: "Language must be under 80 characters.",
      dateFormatYyyyMmDd: "Use YYYY-MM-DD format.",
      permissionLevelRequired: "Choose a permission level.",
      relationshipTooLong: "Relationship must be under 120 characters.",
    },
    adminCaregivers: {
      caregiverNameRequired: "Caregiver name is required.",
      caregiverRequired: "Caregiver is required.",
      caregiverIdRequired: "Caregiver ID is required.",
      connectionRequired: "Connection is required.",
      relationshipIdRequired: "Connection ID is required.",
      roleRequired: "Choose a role.",
      permissionLevelRequired: "Choose a permission level.",
      relationshipTooLong: "Relationship must be under 120 characters.",
    },
    adminUsers: {
      userIdRequired: "User ID is required.",
      amountRequired: "Amount is required.",
      amountInvalid: "Enter a whole number.",
      amountCannotBeZero: "Amount cannot be zero.",
      amountTooLarge: "Amount is too large.",
      reasonRequired: "Reason is required.",
      reasonTooLong: "Keep the reason under 190 characters.",
    },
    file: {
      required: "File is required.",
    },
  },
  todos: {
    title: "Tasks",
    addTask: "Add Task",
    viewAllTasks: "View all tasks",
    createTaskTitle: "Create New Task",
    createTaskDescription:
      "Add a new task with details, priority, and due date.",
    assignedPatientRequired: "You need an assigned patient to create tasks.",
    summary: {
      caughtUp: "You're all caught up.",
      pendingTemplate: "Open tasks: {pending}",
      pendingOverdueTemplate: "Open: {pending} · Overdue: {overdue}",
    },
    emptyState: {
      title: "No tasks yet",
      description: "Add a task to start tracking your care plan.",
    },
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
      patient: "Patient",
      selectPatient: "Select patient",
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
      overdueByTemplate: "Overdue by {distance}",
      dueToday: "Due today",
      dueTemplate: "Due {distance}",
    },
    errors: {
      patientRequired: "Patient is required.",
      todoNotFound: "Todo not found.",
      accessDenied: "Access denied.",
    },
    apiErrors: {
      todoIdRequired: "Todo ID is required.",
    },
  },
  userNav: {
    homePage: "Home Page",
    accountSettings: "Account Settings",
    adminPanel: "Admin Panel",
    logout: "Log out",
    avatarAlt: "User avatar",
  },
  admin: {
    nav: {
      dashboard: "Home",
      auditLog: "Audit Log",
      users: "Users",
      patients: "Patients",
      caregivers: "Caregivers",
      systemSettings: "System Settings",
      roles: "Roles",
      permissions: "Permissions",
      settings: "Settings",
      cache: "Cache Management",
    },
    userMenu: {
      accountSettings: "Account Settings",
      logout: "Log out",
      avatarAlt: "User avatar",
    },
    patients: {
      pageTitle: "Patients",
      activeRecordsTemplate: {
        singular: "1 active record.",
        pluralTemplate: "{count} active records.",
      },
      toasts: {
        deleted: "Patient removed.",
        deleteFailed: "Unable to delete patient.",
      },
      apiErrors: {
        "email-already-exists": "A user with that email already exists.",
        "email-already-in-use": "Another user already uses that email.",
        "patient-load-failed":
          "Unable to load patient details. Please try again.",
        "patient-not-found": "Patient not found.",
        "support-email-required": "Support team email is required.",
        "support-email-not-caregiver":
          "That email belongs to a non-support team account.",
        "support-member-create-failed":
          "Unable to create the support team member.",
        "support-connection-already-exists":
          "This support team member already has a connection.",
        "support-connection-load-failed":
          "Unable to load the support connection.",
        "support-connection-not-found": "Support connection not found.",
      },
      detail: {
        joinedTemplate: "Joined {relative}",
        lastUpdatedTemplate: "Last updated {relative}",
        supportTeamDescription: "Manage support team access and invitations.",
        supportTeamEmpty: "No support members yet.",
      },
      create: {
        title: "New patient",
        description: "Create a new patient record",
        addPatient: "Add patient",
        fullName: "Full name",
        email: "Email",
        preferredName: "Preferred name",
        preferredLanguage: "Preferred language",
        primaryDiagnosis: "Primary diagnosis",
        diagnosisStage: "Diagnosis stage",
        careFacility: "Care facility",
        oncologyLead: "Oncology lead",
        dateOfBirth: "Date of birth",
        cancel: "Cancel",
        create: "Create patient",
        creating: "Creating patient...",
        placeholders: {
          name: "Jordan Matthews",
          email: "patient@example.com",
          optional: "Optional",
        },
        toasts: {
          added: "Patient added.",
          saveFailed: "Unable to save patient.",
        },
      },
      edit: {
        trigger: "Edit profile",
        title: "Edit patient",
        description:
          "Update patient details. Changes will be visible to their support team immediately.",
        save: "Save changes",
        saving: "Saving...",
        toasts: {
          updated: "Patient updated.",
          updateFailed: "Unable to update patient.",
        },
      },
      table: {
        emptyMessage: "No patients yet.",
        notAvailable: "—",
        search: {
          placeholder: "Search by name or email",
          ariaLabel: "Search patients",
          clearFilterAriaLabel: "Clear filter",
        },
        columns: {
          patient: "Patient",
          diagnosis: "Diagnosis",
          supportTeam: "Support team",
          createdAt: "Created",
          preferredTemplate: "Preferred: {name}",
        },
        supportTeam: {
          activeTemplate: "Active: {count}",
          pendingTemplate: "Pending: {count}",
        },
        actions: {
          open: "Open",
          remove: "Remove",
        },
        deleteDialog: {
          title: "Delete patient record?",
          description:
            "This removes the patient, their documents, and support connections. This action cannot be undone.",
          cancel: "Cancel",
          confirm: "Delete",
        },
      },
      support: {
        table: {
          headers: {
            supportMember: "Support member",
            relationship: "Relationship",
            permissions: "Permissions",
            status: "Status",
            invited: "Invited",
            actions: "Actions",
          },
          fallbackSupportMember: "Support member",
        },
        removeDialog: {
          title: "Remove support member?",
          description: "They will immediately lose access to this patient.",
        },
        toasts: {
          removed: "Support member removed.",
          removeFailed: "Unable to remove member.",
        },
        add: {
          trigger: "Add support member",
          title: "Invite support team member",
          description:
            "Connect support team members, family members, or clinicians to this patient.",
          fields: {
            relationship: "Relationship (optional)",
            permissions: "Permissions",
            status: "Status",
          },
          placeholders: {
            email: "support@example.com",
            relationship: "e.g. Sister, Oncologist",
            accessLevel: "Select level",
            status: "Select status",
          },
          accessLevels: {
            view: "View only",
            edit: "Can manage",
          },
          statuses: {
            pending: "Pending",
            accepted: "Accepted",
            revoked: "Revoked",
          },
          actions: {
            invite: "Invite support",
            inviting: "Inviting...",
          },
          toasts: {
            added: "Support member added.",
            addFailed: "Unable to add support member.",
          },
        },
        edit: {
          title: "Edit access",
          descriptionTemplate: "Adjust permissions or status for {name}.",
          supportMemberFallback: "the support member",
          fields: {
            relationship: "Relationship (optional)",
            permissions: "Permissions",
            status: "Status",
          },
          placeholders: {
            relationship: "e.g. Sister",
            accessLevel: "Select level",
            status: "Select status",
          },
          accessLevels: {
            view: "View only",
            edit: "Can manage",
          },
          statuses: {
            pending: "Pending",
            accepted: "Accepted",
            revoked: "Revoked",
          },
          actions: {
            save: "Save",
            saving: "Saving...",
          },
          toasts: {
            updated: "Support member updated.",
            updateFailed: "Unable to update support member.",
          },
        },
      },
    },
    caregivers: {
      pageTitle: "Caregivers",
      activeRecordsTemplate: {
        singular: "1 caregiver.",
        pluralTemplate: "{count} caregivers.",
      },
      toasts: {
        deleted: "Caregiver removed.",
        deleteFailed: "Unable to delete caregiver.",
      },
      apiErrors: {
        "email-already-exists": "A user with that email already exists.",
        "email-already-in-use": "Another user already uses that email.",
        "invalid-role": "Choose a valid caregiver role.",
        "caregiver-load-failed":
          "Unable to load caregiver details. Please try again.",
        "caregiver-not-found": "Caregiver not found.",
        "patient-email-required": "Patient email is required.",
        "patient-not-found": "Patient not found.",
        "patient-email-not-patient":
          "That email belongs to a non-patient account.",
        "connection-already-exists":
          "This caregiver is already connected to that patient.",
        "connection-load-failed": "Unable to load the patient connection.",
        "connection-not-found": "Patient connection not found.",
      },
      detail: {
        joinedTemplate: "Joined {relative}",
        lastUpdatedTemplate: "Last updated {relative}",
        roleLabel: "Role",
        statusLabel: "Status",
        statusActive: "Active",
        statusBanned: "Banned",
        patientsDescription: "Manage which patients this caregiver can access.",
        patientsEmpty: "No connected patients yet.",
      },
      create: {
        title: "New caregiver",
        description: "Create a new support team account",
        addCaregiver: "Add caregiver",
        fullName: "Full name",
        email: "Email",
        role: "Role",
        create: "Create caregiver",
        creating: "Creating caregiver...",
        placeholders: {
          name: "Alex Chen",
          email: "caregiver@example.com",
          role: "Select role",
        },
        toasts: {
          added: "Caregiver added.",
          saveFailed: "Unable to save caregiver.",
        },
      },
      edit: {
        trigger: "Edit profile",
        title: "Edit caregiver",
        description:
          "Update caregiver details. Changes apply to all connected patients.",
        save: "Save changes",
        saving: "Saving...",
        toasts: {
          updated: "Caregiver updated.",
          updateFailed: "Unable to update caregiver.",
        },
      },
      table: {
        emptyMessage: "No caregivers yet.",
        notAvailable: "—",
        search: {
          placeholder: "Search by name or email",
          ariaLabel: "Search caregivers",
          clearFilterAriaLabel: "Clear filter",
        },
        columns: {
          caregiver: "Caregiver",
          patients: "Patients",
          createdAt: "Created",
        },
        patients: {
          activeTemplate: "Active: {count}",
          pendingTemplate: "Pending: {count}",
        },
        actions: {
          open: "Open",
          remove: "Remove",
        },
        deleteDialog: {
          title: "Delete caregiver account?",
          description:
            "This removes the caregiver and their patient connections. This action cannot be undone.",
          cancel: "Cancel",
          confirm: "Delete",
        },
      },
      patients: {
        table: {
          headers: {
            patient: "Patient",
            relationship: "Relationship",
            permissions: "Permissions",
            status: "Status",
            invited: "Invited",
            actions: "Actions",
          },
        },
        removeDialog: {
          title: "Remove patient connection?",
          description: "They will immediately lose access to this patient.",
        },
        toasts: {
          removed: "Patient connection removed.",
          removeFailed: "Unable to remove connection.",
        },
        add: {
          trigger: "Add patient",
          title: "Connect patient",
          description: "Give this caregiver access to a patient's workspace.",
          fields: {
            relationship: "Relationship (optional)",
            permissions: "Permissions",
            status: "Status",
          },
          placeholders: {
            email: "patient@example.com",
            relationship: "e.g. Primary caregiver",
            accessLevel: "Select level",
            status: "Select status",
          },
          accessLevels: {
            view: "View only",
            edit: "Can manage",
          },
          statuses: {
            pending: "Pending",
            accepted: "Accepted",
            revoked: "Revoked",
          },
          actions: {
            connect: "Connect patient",
            connecting: "Connecting...",
          },
          toasts: {
            added: "Patient connected.",
            addFailed: "Unable to connect patient.",
          },
        },
        edit: {
          title: "Edit access",
          descriptionTemplate: "Adjust permissions or status for {name}.",
          fields: {
            relationship: "Relationship (optional)",
            permissions: "Permissions",
            status: "Status",
          },
          placeholders: {
            relationship: "e.g. Primary caregiver",
            accessLevel: "Select level",
            status: "Select status",
          },
          accessLevels: {
            view: "View only",
            edit: "Can manage",
          },
          statuses: {
            pending: "Pending",
            accepted: "Accepted",
            revoked: "Revoked",
          },
          actions: {
            save: "Save",
            saving: "Saving...",
          },
          toasts: {
            updated: "Connection updated.",
            updateFailed: "Unable to update connection.",
          },
        },
      },
    },
    users: {
      table: {
        emptyMessage: "No users found.",
        selection: {
          selectAllAria: "Select all",
          selectRowAria: "Select row",
        },
        search: {
          placeholder: "Search by name",
          ariaLabel: "Search by name",
          clearFilterAriaLabel: "Clear filter",
        },
        actions: {
          adjustCredits: "Adjust credits",
        },
        columns: {
          user: "User",
          id: "ID",
          role: "Role",
          status: "Status",
          emailVerified: "Email Verified",
          createdAt: "Created At",
          credits: "Credits",
          rowActions: "Actions",
        },
        roles: {
          admin: "Admin",
          user: "User",
        },
        status: {
          active: "Active",
          banned: "Banned",
        },
        emailVerified: {
          verified: "Verified",
          notVerified: "Not Verified",
        },
        deleteDialog: {
          title: "Are you absolutely sure?",
          descriptionTemplate:
            "This action cannot be undone. This will permanently delete {count} selected user{suffix}.",
          suffixPlural: "s",
        },
      },
      credits: {
        dialog: {
          titleTemplate: "Adjust credits for {name}",
          description:
            "Add or deduct purchased credits. This does not change free trial credits.",
          currentBalance: "Current balance",
          amountLabel: "Adjustment amount",
          amountHelper:
            "Use a positive number to add credits, or a negative number to deduct.",
          reasonLabel: "Reason",
          reasonPlaceholder: "e.g., goodwill credit for downtime",
          submit: "Apply adjustment",
          submitting: "Applying…",
        },
        toasts: {
          updated: "Credits updated.",
          updateFailed: "Unable to update credits.",
        },
        apiErrors: {
          forbidden: "Forbidden",
          userNotFound: "User not found.",
          insufficientBalance: "Not enough credits to deduct.",
          unknown: "Something went wrong.",
        },
      },
    },
    dashboard: {
      metaTitle: "Home",
      breadcrumb: "Home",
      greetingTemplate: "👋 Hi, {name}",
      description:
        "Monitor marketplace operations, campaigns, exports, and payouts.",
      metrics: {
        totalCampaigns: {
          title: "Total campaigns",
          helper: "Tracked marketplace programs",
        },
        activeConsents: {
          title: "Active consents",
          helper: "Patient approvals across campaigns",
        },
        pendingExports: {
          title: "Pending exports",
          helper: "Jobs queued or processing",
        },
        pendingPayouts: {
          title: "Pending payouts",
          helper: "Ledger entries awaiting batches",
        },
      },
      campaignManagement: {
        title: "Campaign management",
        description:
          "Review status, consent health, and trigger payouts per campaign.",
        headers: {
          campaign: "Campaign",
          reward: "Reward",
          consents: "Consents",
          pending: "Pending",
          lastExport: "Last export",
          status: "Status",
          actions: "Actions",
        },
        rewardTypeFallback: "gift card",
        consentsActive: "active",
        consentsRevoked: "revoked",
        pendingExportsLabel: "Exports",
        pendingRewardsLabel: "Rewards",
        lastExportEmpty: "No exports",
        statusSelectLabel: "Select campaign status",
        queuePayouts: {
          idle: "Queue payouts",
          pending: "Queuing…",
        },
      },
      recentConsents: {
        title: "Recent consents",
        description: "Review patient approvals and trigger manual exports.",
        headers: {
          patient: "Patient",
          campaign: "Campaign",
          status: "Status",
          updated: "Updated",
          export: "Export",
        },
        statusActive: "Active",
        statusRevoked: "Revoked",
        patientUnknown: "Unknown",
        emailUnknown: "No email",
        exportButtons: {
          idle: "Request export",
          pending: "Requesting…",
        },
      },
      audit: {
        title: "Audit activity",
        description: "Latest recorded marketplace events",
        realtime: "Real-time",
        empty: "No audit entries yet.",
        actorSystem: "System",
        viewFullLog: "View full audit log",
      },
      exportJobs: {
        title: "Export jobs",
        description: "Queued and processing campaign exports",
        empty: "No export jobs found.",
        requestedByTemplate: "Requested by {name}",
        created: "Created",
        completed: "Completed",
        notAvailable: "—",
        errors: {
          export_section_required:
            "At least one export section must be selected.",
          consent_required:
            "Patient consent is required before exporting campaign data.",
          unexpected_error: "Unexpected error.",
        },
      },
      paymentBatches: {
        title: "Payment batches",
        description: "Recent payout submissions",
        empty: "No payment batches have been created.",
        batchLabelTemplate: "Batch {id}",
        itemCountTemplate: "{count} items",
        submitted: "Submitted",
        notes: "Notes",
        noNotes: "—",
      },
      toasts: {
        statusUpdated: "Campaign status updated",
        statusUpdateFailed: "Unable to update status",
        payoutQueued: "Payout batch queued",
        payoutQueueFailed: "Unable to queue payout",
        exportRequested: "Export request submitted",
        exportRequestFailed: "Unable to request export",
      },
      apiErrors: {
        forbidden: "Forbidden",
        missingIntent: "Missing intent.",
        campaignReferenceMissing: "Campaign reference missing.",
        invalidCampaignStatus: "Invalid campaign status.",
        campaignNotFound: "Campaign not found.",
        statusRequired: "Status is required.",
        patientReferenceMissing: "Patient reference missing.",
        patientConsentRequired:
          "Patient does not have an active consent for this campaign.",
        noPendingRewards: "No pending rewards available for this campaign.",
        unsupportedIntent: "Unsupported admin marketplace intent.",
        internalServerError: "Internal server error.",
      },
    },
    auditLog: {
      metaTitle: "Audit Log",
      breadcrumb: "Audit Log",
      title: "Audit Log",
      description:
        "Comprehensive audit trail for compliance and security monitoring",
      stats: {
        totalEntries: "Total Entries",
        last24Hours: "Last 24 Hours",
        uniqueActors: "Unique Actors",
        uniquePatients: "Unique Patients",
      },
      export: {
        title: "Export",
        fields: {
          format: "Format",
          actor: "Actor",
          action: "Action",
          resourceType: "Resource Type",
          startDate: "Start Date",
          endDate: "End Date",
        },
        formats: {
          csv: "CSV",
          json: "JSON",
        },
        download: "Download Export",
      },
      common: {
        allActors: "All actors",
        allActions: "All actions",
        allResourceTypes: "All types",
      },
      filters: {
        title: "Filters",
        actor: "Actor",
        action: "Action",
        resourceType: "Resource Type",
        patientId: "Patient ID",
        patientIdPlaceholder: "Enter patient ID",
        clear: "Clear filters",
      },
      entries: {
        titleTemplate: "Audit Entries ({total} total)",
        empty: "No audit entries match your filters.",
        actorSystem: "System",
        patientTemplate: "Patient: {name} ({email})",
        resourceTemplate: "Resource: {resourceId}",
        headers: {
          action: "Action",
          actor: "Actor",
          patient: "Patient",
          resource: "Resource",
          date: "Date",
        },
      },
      relativeFallback: "recently",
    },
  },
  supportWorkspace: {
    queue: {
      metaTitle: "Support Workspace",
      subtitle: {
        caughtUp: "You're all caught up.",
        trackingTemplate: "Tracking {count} patients who need attention.",
      },
      welcomeTemplate: "Welcome back, {name}",
      welcomeFallbackName: "Support Team",
      stats: {
        patientsInView: {
          label: "Patients in view",
          help: "Matches your filters",
        },
        highPriority: {
          label: "High priority",
          help: "High or critical alerts",
        },
        unreadMessages: {
          label: "Unread messages",
          help: "Threads waiting on you",
        },
        pendingInvites: {
          label: "Pending invites",
          help: "Access changes to follow up",
        },
      },
      controls: {
        title: "Queue controls",
        description:
          "Adjust filters, search for patients, and refresh your view.",
        searchPlaceholder: "Search patients",
        searchAriaLabel: "Search patients",
        searchButton: "Search",
        sortAriaLabel: "Sort queue",
        sortPlaceholder: "Sort queue",
        sortOptions: {
          attention: "Default ordering",
          severity: "Highest severity",
          unread: "Most unread items",
          name: "Name A–Z",
        },
        refresh: "Refresh queue",
        refreshing: "Refreshing...",
        configureAlerts: "Configure alerts",
      },
      filters: {
        labels: {
          all: "All",
          unread: "Unread",
          high: "High Priority",
          "pending-invite": "Pending Invites",
        },
        descriptions: {
          all: "Every patient that currently has an open attention signal.",
          unread: "Patients with unread support messages.",
          high: "Only show high/critical severity alerts.",
          "pending-invite":
            "Unaccepted invitations or access changes to follow up on.",
        },
      },
      empty: {
        title: "No patients need attention",
        description:
          "When new messages, tasks, or documents arrive, they will appear here automatically.",
      },
      pagination: {
        template: "Page {page} of {totalPages} · {total} {unit}",
        unitSingular: "patient",
        unitPlural: "patients",
        previous: "Previous",
        next: "Next",
      },
      patientCard: {
        needsAttention: "Needs attention",
        counts: {
          messages: "Messages",
          tasks: "Tasks",
          documents: "Documents",
        },
        openWorkspace: "Open workspace",
        openWorkspaceAria: "Open workspace for {name}",
      },
      attentionSummary: {
        unread_message: {
          label: "Unread message",
          singular: "1 unread message",
          pluralTemplate: "{count} unread messages",
        },
        overdue_todo: {
          label: "Overdue task",
          singular: "1 overdue task",
          pluralTemplate: "{count} overdue tasks",
        },
        due_soon_todo: {
          label: "Task due soon",
          singular: "1 task due soon",
          pluralTemplate: "{count} tasks due soon",
        },
        new_document: {
          label: "New document",
          singular: "1 new document",
          pluralTemplate: "{count} new documents",
        },
        manual_review: {
          label: "Manual review",
        },
        pending_invite: {
          label: "Pending invite",
        },
        guideline_alert: {
          label: "Guideline interpretation alert",
        },
        compliance_audit: {
          label: "Compliance audit",
        },
      },
      attentionReasons: {
        unread_message: "Unread message",
        overdue_todo: "Overdue task",
        due_soon_todo: "Task due soon",
        new_document: "New document",
        manual_review: "Manual review",
        pending_invite: "Pending invite",
        guideline_alert: "Guideline interpretation alert",
        compliance_audit: "Compliance audit",
      },
      attentionReasonDescriptions: {
        unread_message:
          "A patient or support team member sent a new message that has not been acknowledged.",
        overdue_todo:
          "A support task assigned to this patient is past its due date.",
        due_soon_todo: "A task is approaching its due date within 48 hours.",
        new_document:
          "A recently uploaded document requires review or extraction approval.",
        manual_review:
          "An administrator or automated process flagged this patient for manual review.",
        pending_invite:
          "An invitation has not been accepted and is approaching expiration.",
        guideline_alert: "Guideline or second opinion findings need attention.",
        compliance_audit:
          "Compliance or security flagged unusual activity that must be investigated.",
      },
    },
    layout: {
      metaTitle: "Patient Workspace",
      backToPatients: "Back to patients",
      overviewDescription:
        "Workspace overview and collaboration hub for this patient.",
      fallbackPatientName: "Patient",
      idLabelTemplate: "ID · {id}",
      preferredNameLabel: "Preferred name",
      preferredNameFallback: "Not set",
      signedInAsLabel: "Signed in as",
      signedInAsFallback: "Support Team",
      primaryDiagnosisLabel: "Primary diagnosis",
      primaryDiagnosisFallback: "Not captured",
      contextPrompt: "Need more context?",
      manageSupportTeam: "Manage Support Team",
      shortcuts: {
        title: "Workspace shortcuts",
        description: "Jump directly to frequent tabs and tools.",
      },
      tabs: {
        summary: "Summary",
        documents: "Documents",
        messages: "Messages",
        tasks: "Tasks",
        access: "Access",
        marketplace: "Marketplace",
        guidelines: "Guideline Interpretations",
        trials: "Clinical Trials",
        biomarkers: "Biomarkers",
        timeline: "Timeline",
        assistant: "AI Assistant",
        "self-reports": "Self Reports",
        "deep-search": "Deep Search",
        "second-opinion": "Second Opinion",
        "molecular-tumor-board": "Molecular Pathology Interpretations",
      },
    },
    molecularTumorBoard: {
      cardTitle: "Molecular Pathology Interpretations",
      cardDescription:
        "Review the patient's molecular pathology interpretation history and reports.",
      viewOnlyTitle: "View Only Access",
      viewOnlyDescription:
        "You have read-only access to this patient's molecular pathology interpretations. You cannot generate or refresh reports.",
      sourcesTitle: "Required reports",
      sourcesDescription:
        "These reports must be available (and extracted) before an interpretation can be generated.",
      historyTitle: "History",
      historyDescription: "Previous molecular pathology interpretations.",
      empty: "No molecular pathology interpretations yet.",
      reportTitle: "Report",
      reportDescription:
        "Select a run to view its status and generated interpretation.",
    },
    assistant: {
      bannerTitle: "Patient AI Assistant Conversations (Read-Only)",
      bannerDescription:
        "You are viewing the patient's AI assistant conversation history. Support team members cannot send messages on behalf of the patient.",
      cardTitle: "AI Assistant",
      cardDescription:
        "View the patient's conversations with the AI assistant.",
      empty: "The patient has not started any AI assistant conversations yet.",
      sidebarTitle: "Conversations",
      threadFallbackTitle: "Untitled conversation",
      startedTemplate: "Started {distance}",
      selectThread: "Select a conversation to view messages",
      noMessages: "No messages in this conversation.",
      readOnlyNote:
        "This is a read-only view of the patient's conversation. Support team cannot send messages in this thread.",
    },
    messages: {
      noThreadTitle: "Message thread",
      noThreadDescription:
        "No message thread exists with this patient yet. The thread will be created when you send your first message.",
      conversationTitleTemplate: "Conversation with {name}",
      unreadBadgeTemplate: "{count} unread",
      emptyState: "No messages yet. Start the conversation below.",
      senderLabels: {
        patient: "Patient",
        you: "You",
      },
      statusLabels: {
        sending: "Sending",
        read: "Read",
        sent: "Sent",
        delivered: "Delivered",
      },
      statusAriaTemplate: "Message {status}",
      errors: {
        "patient-id-required": "Patient ID is required.",
        "invalid-request": "Invalid request",
        "content-required": "Message cannot be empty",
        "send-failed": "Failed to send message",
        "invalid-action": "Invalid action",
        "manage-required": "Insufficient permissions. Manage access required.",
      },
      selectThreadPrompt: "Select a conversation to view messages",
      quickRepliesLabel: "Quick replies:",
      quickRepliesPlaceholder: "Select template",
      textareaPlaceholder: "Type your message...",
      send: "Send",
      sending: "Sending...",
      cannedResponses: {
        followUp: {
          label: "Follow-up needed",
          content:
            "Hi, I noticed this requires follow-up. Could you please provide more details?",
        },
        documentsReviewed: {
          label: "Documents reviewed",
          content:
            "I've reviewed your documents and everything looks good. Let me know if you have any questions.",
        },
        appointmentReminder: {
          label: "Appointment reminder",
          content:
            "This is a reminder about your upcoming appointment. Please confirm if you can make it.",
        },
        thankYou: {
          label: "Thank you",
          content:
            "Thank you for sharing this information. I'll review it and get back to you soon.",
        },
      },
      formatRelativeFallbacks: {
        unknown: "unknown",
        recently: "recently",
      },
      threadStartedTemplate: "Started {distance}",
      noConversationSelected: "Select a conversation to view messages",
    },
    guidelines: {
      viewOnlyTitle: "View Only Access",
      viewOnlyDescription:
        "You have read-only access to this patient's guideline interpretations. You cannot trigger new analyses or select guideline interpretations.",
      cardTitle: "NCCN Guideline Interpretation Analysis",
      cardDescription:
        "View the patient's guideline interpretation analysis based on NCCN clinical practice guidelines.",
      noReport: "No comprehensive report data available.",
      toasts: {
        analysisStarted: "Guideline interpretation analysis started.",
      },
      emptyState: {
        noGuidelineSelected: "No guideline interpretation selected yet.",
        selectGuidelineButton: "Select a guideline interpretation",
        noAnalysisYet:
          "No analysis available yet for this guideline interpretation.",
        runAnalysisButton: "Run analysis",
      },
      selectorDialog: {
        title: "Select a guideline interpretation",
        description: "Choose a guideline interpretation to run analysis.",
      },
    },
    timeline: {
      cardTitle: "Patient Health Timeline",
      cardDescription:
        "View the patient's health events and milestones over time.",
      viewOnly: {
        title: "View Only Access",
        description:
          "You have read-only access to this patient's timeline. You cannot add or modify timeline events.",
      },
      filters: {
        eventTypeLabel: "Event Type",
        viewLabel: "View",
      },
      empty: "No timeline events found for this patient.",
      mockEvents: {
        initialConsultation: {
          title: "Initial Consultation",
          description: "First meeting to discuss symptoms and medical history",
        },
        bloodWorkResults: {
          title: "Blood Work Results",
          description: "Complete blood count and metabolic panel completed",
        },
        mriScan: {
          title: "MRI Scan",
          description: "MRI performed to assess joint damage",
        },
        treatmentPlanStarted: {
          title: "Treatment Plan Started",
          description: "Physical therapy and medication regimen initiated",
        },
        progressReview: {
          title: "Progress Review",
          description: "Monthly check-up to monitor treatment progress",
        },
        biomarkerUpdate: {
          title: "Biomarker Update",
          description: "Inflammation markers showing improvement",
        },
        medicalDocumentUpload: {
          title: "Medical Document Upload",
          description: "Specialist referral report uploaded",
        },
        medicationInteractionAlert: {
          title: "Alert: Medication Interaction",
          description:
            "Potential interaction detected between current medications",
        },
        followUpAppointment: {
          title: "Follow-up Appointment",
          description: "Quarterly review with primary care physician",
        },
        newPrescription: {
          title: "New Prescription",
          description: "Updated medication prescription",
        },
      },
    },
    biomarkers: {
      cardTitle: "Patient Biomarkers",
      cardDescription:
        "Track and monitor the patient's lab results and biomarkers over time.",
      viewOnlyTitle: "View Only Access",
      viewOnlyDescription:
        "You have read-only access to this patient's biomarkers. You cannot add new readings.",
      empty: "No biomarker readings found for this patient.",
      recentReadings: "Recent Readings",
      trends: "Trends",
      trendsPanel: {
        empty: "No biomarker trends available yet.",
        descriptionFallback: "No description available.",
      },
      metrics: {
        trackedSingular: "Tracked Biomarker",
        trackedPlural: "Tracked Biomarkers",
        flaggedSingular: "Flagged Value",
        flaggedPlural: "Flagged Values",
      },
      table: {
        empty: "No readings available.",
        headers: {
          biomarker: "Biomarker",
          value: "Value",
          referenceRange: "Reference Range",
          date: "Date",
          status: "Status",
        },
        status: {
          outOfRange: "Out of range",
          normal: "Normal",
        },
        referenceRangeNa: "N/A",
      },
    },
    selfReports: {
      addReport: {
        trigger: "Add Report",
        title: "Add Self-Report Entry",
        description: "Record a new self-report entry for this patient.",
        fieldLabels: {
          category: "Category",
          categoryPlaceholder: "Select category",
          symptom: "Symptom",
          symptomPlaceholder: "e.g., Mild headache",
          notes: "Notes (optional)",
          notesPlaceholder: "Additional details",
          severity: "Severity",
          severityPlaceholder: "Select severity",
          recordedAt: "Recorded Date",
        },
        actions: {
          cancel: "Cancel",
          submit: "Add Report",
          submitting: "Adding...",
        },
      },
      toasts: {
        success: "Self-report entry added successfully",
        error: "Failed to add self-report",
      },
    },
    deepSearch: {
      viewOnly: {
        title: "View Only Access",
        description:
          "You have read-only access to this patient's deep searches. You cannot run new searches.",
      },
      cardTitle: "Deep Literature Search",
      cardDescription:
        "Search medical literature for patient-specific insights.",
      actions: {
        newSearch: "New Search",
      },
      history: {
        title: "Search History",
      },
      newSearch: {
        heading: "Start New Search",
      },
      messages: {
        manageRequired: "You need manage permission to run new searches.",
        empty: "No searches found. Start a new search to begin.",
        selectFromHistory: "Select a search from history to view results.",
      },
      toasts: {
        started: "Deep search started successfully",
        failed: "Failed to start search",
        permission: "You need manage permission to run searches",
      },
      errors: {
        "query-required": "Query is required.",
        "start-failed": "Failed to start search.",
      },
      failed: {
        title: "Search Failed",
        description: "The search encountered an error. Please try again.",
      },
    },
    marketplace: {
      overview: {
        title: "Data contribution oversight",
        descriptionTemplate:
          "Review campaign invitations, consent status, and export history for {name}.",
        stats: {
          eligibleCampaigns: "Eligible campaigns",
          eligibleHint: "Based on cohort filters",
          activeConsents: "Active consents",
          activeHint: "Pending or revoked consents excluded",
          exportsRecorded: "Exports recorded",
          exportsHint: "Includes queued and completed exports",
        },
      },
      matches: {
        title: "Cohort matches",
        description:
          "Polaris automation refreshes matches nightly. Use this list to guide support team conversations before initiating exports.",
        empty: "No cohort matches yet.",
        headers: {
          campaign: "Campaign",
          reason: "Reason",
          matched: "Matched",
        },
        reasonFallback: "Meets cohort filters",
      },
      campaigns: {
        title: "Campaign invitations",
        description:
          "Toggle consent from the patient home. Support can trigger refreshed exports below when consent is active.",
        empty: "No campaigns have been issued to this patient yet.",
        headers: {
          campaign: "Campaign",
          organization: "Organization",
          consent: "Consent",
          reward: "Reward",
          updated: "Updated",
          actions: "Actions",
        },
        invitePending: "Invitation in progress",
        independent: "Independent",
      },
      consentStatus: {
        pending: "Pending",
        active: "Active",
        revoked: "Revoked",
      },
      exports: {
        title: "Export log",
        description:
          "Track anonymized exports and payment states for each campaign.",
        empty: "No exports have been generated yet.",
        headers: {
          campaign: "Campaign",
          exported: "Exported",
          sections: "Sections",
          records: "Records",
          payment: "Payment",
          reference: "Reference",
          download: "Download",
        },
        paymentStatus: {
          pending: "Pending",
          processing: "Processing",
          paid: "Paid",
          failed: "Failed",
        },
        copyReference: "Copy payout reference",
        copied: "Copied",
        download: "Download",
        expiresLabel: "Expires {datetime}",
        linkExpired: "Link expired",
      },
      actions: {
        export: "Generate export",
        exporting: "Exporting…",
      },
      toasts: {
        exportCreated: "Export created",
        exportQueued: "Export job queued. Monitor below for completion.",
        exportQueuedWithCount:
          "Queued {count} records for delivery. Monitor below for completion.",
        exportFailed: "Failed to export data",
        referenceCopied: "Reference copied",
        referenceCopyFailed: "Unable to copy reference",
        clipboardUnavailable: "Clipboard access unavailable",
      },
      common: {
        na: "N/A",
        notAvailable: "Not available",
      },
    },
    documentsPreview: {
      errors: {
        "missing-context": "Missing document context.",
        permission: "Only editors can perform this action.",
        "note-required": "Note cannot be empty.",
        "note-failed": "Unable to add note.",
        "invalid-action": "Invalid quick action.",
        "status-failed": "Unable to update document status.",
        "job-required": "Job ID is required.",
        "extraction-failed": "Unable to approve extraction.",
        "unsupported-action": "Unsupported action.",
      },
      success: {
        "note-added": "Note added.",
        "status-ready": "Document marked as ready.",
        "status-flagged": "Document flagged for follow-up.",
        "extraction-approved": "AI extraction approved.",
      },
    },
    documents: {
      title: "Document library",
      empty: "No documents available. Encourage the patient to upload records.",
      goToWorkspace: "Go to full document workspace",
      untitled: "Untitled document",
      header: {
        uploadedTemplate: "Uploaded {relative} · {type}",
      },
      metadata: {
        title: "Metadata",
        type: "Type",
        source: "Source",
        priority: "Priority",
        uploaded: "Uploaded",
        uncategorized: "Uncategorized",
      },
      loading: "Loading document insights…",
      summary: {
        title: "AI summary",
        pending: "Summary pending.",
        approve: "Approve AI extraction",
        approving: "Approving...",
        helper:
          "Review and approve the AI-generated summary and highlights before they're finalized.",
        approved: "Approved",
        reviewedTemplate: "Reviewed {relative} by {team}",
        reviewedByTeam: "support team",
      },
      processing: {
        title: "Processing status",
        jobStatus: "Job status",
        stage: "Stage",
        queuedAt: "Queued",
        completedAt: "Completed",
        queued: "queued",
        inProgress: "Processing",
        lastError: "Last error: {error}",
      },
      notes: {
        title: "Internal notes",
        placeholder: "Add internal note…",
        save: "Save note",
        empty: "No notes yet.",
        authorTemplate: "Author: {author}",
        supportAuthor: "Support team",
      },
      footer: {
        openDetails: "Open full details",
        markReady: "Mark ready",
        flagFollowUp: "Flag follow-up",
        readOnly:
          "You can inspect this document, but only editors can approve AI extractions or update metadata.",
      },
      common: {
        notAvailable: "—",
      },
    },
    secondOpinion: {
      viewOnly: {
        title: "View Only Access",
        description:
          "You have read-only access to this patient's second opinions. You cannot generate new reports.",
      },
      cardTitle: "AI Second Opinion",
      cardDescription:
        "View AI-powered second opinion reports based on patient's guideline interpretation analyses.",
      toasts: {
        started: "Second opinion report generation started",
        failed: "Failed to generate report",
      },
      errors: {
        server_config: "Server configuration error. Please try again.",
        unexpected_error: "An unexpected error occurred.",
        unknown_intent: "Unknown request.",
        missing_guideline: "Guideline interpretation analysis is required.",
        missing_analysis_context: "Analysis context is missing.",
      },
      messages: {
        noAnalyses:
          "No guideline interpretation analyses found. Please run a guideline interpretation analysis first before requesting a second opinion.",
        manageRequired:
          "You need manage permission to generate new second opinion reports.",
      },
      form: {
        analysisLabel: "Select Guideline Interpretation Analysis",
        notAvailable: "N/A",
        questionLabel: "Optional Question",
        questionPlaceholder:
          "Ask a specific question for the second opinion...",
      },
      actions: {
        generate: "Generate Second Opinion",
      },
      report: {
        title: "Second Opinion Report",
        subtitleTemplate: "Based on {guideline} analysis",
        badge: "Generated",
      },
    },
    access: {
      permission: {
        title: "Your permission level",
        labels: {
          admin: "Administrator",
          edit: "Can Manage",
          view: "View Only",
          none: "No direct access",
        },
        status: {
          fullAccess: "Full access",
          waiting: "Waiting for invitation acceptance",
        },
        request: {
          title: "Need to manage documents or tasks?",
          description: "Request elevated access so the patient can approve it.",
          buttons: {
            default: "Request manage access",
            requesting: "Requesting...",
            sent: "Request sent",
          },
          success:
            "Request submitted. The patient will be notified to review it.",
          errorFallback: "Unable to submit request.",
          errors: {
            "patient-id-required": "Patient ID is required.",
            "only-caregiver":
              "Only support team members can request manage access.",
            "relationship-not-found": "Support relationship not found.",
            "caregiver-not-active":
              "Only active support team members can request manage access.",
            "already-has-manage-access": "You already have manage access.",
            "request-failed": "Unable to submit request.",
            "unsupported-action": "Unsupported action.",
          },
        },
      },
      caregivers: {
        title: "Support team access",
        empty:
          "No support team members are currently connected to this patient.",
        pendingName: "Pending support member",
        pendingEmail: "Awaiting invite acceptance",
        acceptedAtTemplate: "Accepted {relative}",
        invitedAtTemplate: "Invited {relative}",
      },
      audit: {
        title: "Recent activity",
        timeframeLabel: "Timeframe",
        timeframePlaceholder: "Timeframe",
        filterLabel: "Filter",
        filterPlaceholder: "All activity",
        timeframes: {
          all: "All time",
          "24h": "Last 24 hours",
          "7d": "Last 7 days",
          "30d": "Last 30 days",
        },
        filters: {
          all: "All activity",
        },
        empty: {
          none: "No workspace activity has been logged yet.",
          filtered: "No activity matches your filter.",
        },
        actorFallback: "System",
        resourceIdLabel: "Resource ID: {id}",
        actions: {
          showMore: "Show more",
          showLess: "Show less",
        },
        roles: {
          admin: "Admin",
          patient: "Patient",
          supportTeam: "Support Team",
          unknown: "Unknown",
        },
        resourceTypes: {
          data_campaign: "Data Campaign",
        },
      },
      relationshipStatus: {
        accepted: "Active",
        pending: "Pending",
        revoked: "Revoked",
        unknown: "Unknown",
      },
      relativeFallback: "recently",
    },
    summary: {
      overview: {
        label: "Patient overview",
        diagnosisLabel: "Primary diagnosis: {diagnosis}",
        buttons: {
          documents: "Documents",
          tasks: "Tasks",
          messages: "Messages",
        },
      },
      clinicalSummary: {
        title: "Clinical Summary",
        generating: "Generating…",
        failed: "Unable to generate clinical summary.",
        empty: "Clinical summary not available yet.",
        noSnapshot: "No patient snapshot context available.",
      },
      insights: {
        guideline: {
          title: "Guideline interpretation insights",
          empty:
            "No guideline interpretation analysis has been generated yet for this patient.",
          cta: "View guideline interpretations",
        },
        secondOpinion: {
          title: "Second opinion",
          empty: "No second opinion report has been produced for this patient.",
          cta: "Review report",
        },
      },
      documents: {
        title: "Recent documents",
        empty: "No documents uploaded yet.",
        metaTemplate: "{status} • {relative}",
        viewAll: "View all documents",
      },
      tasks: {
        title: "Open tasks",
        empty: "No open support tasks.",
        dueTemplate: "Due {relative}",
        noDueDate: "No due date",
        viewAll: "Review all tasks",
        openMessages: "Open messages",
      },
      messages: {
        title: "Messages",
        unreadTemplate:
          "{count} unread message{suffix} awaiting your response.",
        unreadSuffixPlural: "s",
        caughtUp: "All caught up—no unread messages.",
        recentEmpty:
          "No conversations yet. Start a thread from the Messages tab.",
      },
      insightCard: {
        updatedTemplate: "Updated {relative}",
        noActivity: "No activity",
      },
      relativeFallbacks: {
        unknown: "unknown",
        recently: "recently",
      },
    },
    trials: {
      viewOnlyTitle: "View Only Access",
      viewOnlyDescription:
        "You have read-only access to this patient's clinical trials. You cannot run new matching.",
      cardTitle: "Clinical Trial Matching",
      toasts: {
        started: "Trial matching started",
        failed: "Failed to start matching",
      },
      status: {
        running: "Matching in Progress",
        lastRun: "Last Matching Run",
        completedTemplate: "Completed {distance}",
        failed: "Last attempt failed",
        processing: "Processing trials...",
      },
      matches: {
        none: "No trials found yet.",
        singular: "1 trial saved from the last run.",
        plural: "{count} trials saved from the last run.",
      },
      assessment: {
        label: "Assessment Depth",
        optionTemplate: "Top {count} trial{s}",
        description: "We'll deeply review the first {limit} trials.",
      },
    },
    patientExperience: {
      landingContent: {
        hero: {
          title: "A calmer companion for every cancer journey.",
          subtitle:
            "Polaris gathers your records, highlights what needs attention, and keeps your support team aligned so decisions feel grounded—not rushed.",
          primaryCta: {
            label: "Sign in",
            to: "/auth/sign-in",
          },
          secondaryCta: {
            label: "Explore the journey",
            to: "#journey",
          },
          reassurance:
            "Patient-owned data • HIPAA-aligned • Built with oncologist guidance",
        },
        promises: [
          {
            title: "Understand every document",
            body: "Plain-language insights and clinical context turn discharge notes, pathology reports, and lab slips into next steps you can act on.",
          },
          {
            title: "Stay ahead together",
            body: "See upcoming appointments, tasks, and biomarker changes at a glance—then share a briefing with the people supporting you.",
          },
          {
            title: "Ask with confidence",
            body: "Polaris assistant explains results, drafts talking points, and remembers what your team discussed so you never start from scratch.",
          },
        ],
        journey: {
          heading: "How Polaris walks beside you",
          lead: "From the first upload to every follow-up, we reduce the noise so you can breathe.",
          steps: [
            {
              stage: "01",
              title: "Gather & organise",
              description:
                "Upload PDFs, scans, or snapshots from email. Polaris keeps the originals safe and builds a structured record automatically.",
              helper:
                "Bring everything you already have—no manual data entry required.",
            },
            {
              stage: "02",
              title: "See what matters",
              description:
                "Key lab values, treatment milestones, and AI summaries sit side-by-side so you always know the latest.",
              helper:
                "Timeline, biomarker trends, and documents stay synchronised for you and your care team.",
            },
            {
              stage: "03",
              title: "Prepare for visits",
              description:
                "Generate visit briefings with questions to ask, changes to mention, and NCCN-aligned guidance to review.",
              helper:
                "Download or share the briefing securely with anyone attending the appointment.",
            },
            {
              stage: "04",
              title: "Share & decide together",
              description:
                "Invite support team members into a controlled workspace, or contribute anonymised data to research on your terms.",
              helper:
                "You choose who sees what—consent is granular, revocable, and logged.",
            },
          ],
        },
        careNetwork: {
          heading: "Support for your team, too",
          lead: "Cancer doesn’t happen to one person. Polaris keeps everyone aligned without creating more work for you.",
          points: [
            {
              title: "Shared briefings",
              body: "Send a tailored summary to family or friends so they arrive informed and ready to help.",
            },
            {
              title: "Private notes",
              body: "Capture how you’re feeling, add questions, or record doctor advice—support team members see only what you share.",
            },
            {
              title: "Emergency clarity",
              body: "Print or export a one-page treatment overview for urgent visits or new specialists.",
            },
          ],
          note: "Switch between patient and support team modes anytime. Polaris adapts language, suggestions, and alerts to match the role you’re in.",
        },
        metrics: [
          { label: "Minutes saved before appointments", value: "36" },
          {
            label: "Documents translated into plain language",
            value: "1,200+",
          },
          {
            label: "Support team members invited to Polaris workspaces",
            value: "900+",
          },
        ],
        trust: {
          heading: "Built to earn your trust",
          lead: "We combine modern AI with clinical safeguards so you always know where insights come from.",
          badges: [
            {
              label: "Data stays yours",
              body: "Patient-owned storage with explicit consent controls, encrypted at rest and in transit.",
            },
            {
              label: "Explainable AI",
              body: "Every recommendation cites the source document, NCCN guidance, or trial criteria that informed it.",
            },
            {
              label: "Expert-aligned",
              body: "Developed with oncology experts and aligned to NCCN standards so conversations stay evidence-based.",
            },
          ],
        },
        dataTransparency: {
          heading: "Your data, under your control",
          description:
            "We designed Polaris so you can see exactly how your information is used and change your mind at any time.",
          points: [
            {
              title: "One consent cockpit",
              body: "Review every research request, revoke access instantly, and see payment status in real time.",
            },
            {
              title: "Audit-ready history",
              body: "Every document download, AI run, and support team share is logged so you can reference it or export it later.",
            },
            {
              title: "Transparent AI costs",
              body: "We surface token usage and processing details so you understand where automation helps and what it costs.",
            },
          ],
        },
        testimonial: {
          quote:
            "Polaris turned a folder full of files into a clear story of my care. My sister and I finally feel prepared walking into every visit.",
          attribution:
            "Maya & Lina, navigating Stage II breast cancer together",
        },
        outro: {
          heading: "Ready to feel calmer about what’s next?",
          body: "Create your secure workspace, invite the people who support you, and let Polaris handle the organisation.",
          primaryCta: { label: "Create an account", to: "/auth/sign-up" },
          secondaryCta: { label: "Sign in", to: "/auth/sign-in" },
          note: "No payment required. Bring the records you already have—we’ll meet you there.",
        },
      },
      dashboardContent: {
        todaysBriefTitle: "Today’s Polaris overview",
        todaysBriefLead:
          "Here’s the latest on your paperwork, appointments, and health signals. Take what you need and come back anytime.",
        assistantTagline:
          "Polaris assistant can summarise documents, explain lab changes, and draft talking points for your next visit.",
        metricLabels: {
          pendingDocuments: "Items awaiting review",
          upcomingEvents: "Appointments scheduled",
          assistantStatus: "Guideline analysis status",
          totalDocuments: "Documents organised",
          careTeam: "People in your care circle",
          biomarkers: "Health signals tracked",
          assistantResponses: "AI answers this week",
        },
        aiSummaryCallToActions: [
          "Review recent documents",
          "Check your health signals",
          "Log how you’re feeling",
        ],
        encouragement:
          "Progress isn’t a straight line. Polaris keeps things organised so you can focus on resting when you need to.",
      },
      reminderContent: {
        title: "Stay gently on track",
        description:
          "Set the cadence and channels that feel supportive—email summaries, SMS nudges, or in-app check-ins.",
        cadenceLabels: {
          daily: "Daily check-in",
          weekly: "Weekly recap",
          monthly: "Monthly overview",
        },
        channelDescriptions: {
          email:
            "Email reminders gather new documents, upcoming appointments, and lab highlights.",
          sms: "SMS nudges arrive softly when you’re away from your computer.",
          push: "Push notifications appear when you’re signed in on the web app.",
        },
        previewHeading: "Sample reminder",
        previewBody:
          "Good morning! One new lab result is ready to review. Tomorrow at 2:30 PM: Oncology follow-up at North Clinic. Tap to open your documents in Polaris.",
      },
    },
  },
  dashboard: {
    title: "Home",
    uploadDocument: "Upload document",
    reviewTimeline: "Review timeline",
    inviteSupportTeam: "Invite support team member",
    getSecondOpinion: "Second Opinion",
    greeting: "Hi, {preferredName}!",
    greetingFallback: "Hi there!",
    header: {
      assistant: {
        ready: "AI assistant ready",
        inactive: "AI assistant inactive",
        lastSessionTemplate: "Last session {timestamp}",
        promptsTemplate: "Prompts {count}",
        promptsThisWeekLabel: "Prompts this week",
        repliesTemplate: "Replies {count}",
      },
      careCircle: {
        label: "Care circle",
        membersSingular: "{count} support team member",
        membersPlural: "{count} support team members",
      },
      quickActions: "Quick actions",
    },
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
        guidelines: "Guideline Interpretations",
        deepSearch: "Deep Search",
        molecularTumorBoard: "Molecular Pathology Interpretations",
        trials: "Clinical Trials",
        assistant: "AI Assistant",
        marketplace: "R&D Contribution",
      },
    },
    bottomNav: {
      ariaLabel: "Mobile bottom navigation",
      items: {
        home: "Home",
        assistant: "AI Assistant",
        documents: "Documents",
        todos: "To Do",
        timeline: "Timeline",
        health: "Health",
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
    access: {
      audit: {
        title: "Recent activity",
        timeframeLabel: "Timeframe",
        timeframePlaceholder: "Timeframe",
        filterLabel: "Filter",
        filterPlaceholder: "All activity",
        timeframes: {
          all: "All time",
          "24h": "Last 24 hours",
          "7d": "Last 7 days",
          "30d": "Last 30 days",
        },
        filters: {
          all: "All activity",
        },
        empty: {
          none: "No workspace activity has been logged yet.",
          filtered: "No activity matches your filter.",
        },
        actorFallback: "System",
        actions: {
          showMore: "Show more",
          showLess: "Show less",
        },
        roles: {
          admin: "Admin",
          patient: "Patient",
          supportTeam: "Support Team",
          unknown: "Unknown",
        },
        resourceTypes: {},
      },
      relativeFallback: "recently",
    },
    overview: {
      title: "Your Home",
      breadcrumb: "Overview",
      welcomeBack: "Welcome back",
      healthSummary: "Here's your current health summary.",
      pendingReviews: "Upcoming tasks",
      document: "document",
      documents: "documents",
      upcomingEvents: "Upcoming events",
      none: "None",
      assistantStatus: "Guideline interpretation analysis status",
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
      unableToLoadDashboard: "Unable to load home",
      unableToLoadDashboardDescription:
        "Please refresh the page or try again in a few moments.",
      workflowIllustrations: {
        title: "Your Polaris Journey",
        description:
          "Transform raw medical records into a structured timeline, biomarker home, and clear clinical guidance in three steps.",
        cta: "Get started",
        steps: {
          uploadRecords: {
            title: "Upload your records",
            description:
              "Drop imaging, notes, and lab reports. Polaris structures every page and automatically extracts biomarkers, medications, and visit context.",
            badge: "Documents",
          },
          seeTimeline: {
            title: "See your timeline",
            description:
              "Each document feeds the Polaris timeline, surfaces milestones, and spotlights biomarkers so you can track trends without spreadsheets.",
            badge: "Timeline",
          },
          reviewGuidelines: {
            title: "Review guidelines",
            description:
              "Comprehensive NCCN/ESMO-style guidance distills what applies to you, highlights missing workups, and prepares you for informed discussions.",
            badge: "Guidelines",
          },
        },
        advanced: {
          title: "Advanced Tools",
          badge: "Pro Features",
          description: "Copilots for deeper research & care planning.",
          tools: {
            secondOpinion: {
              title: "Second-opinion brief",
              description:
                "Package your Polaris record into a clinician-ready summary that surfaces key biomarkers, questions, and suggested follow-ups.",
              tag: "Care review",
              highlights: ["Visit briefs", "Specialist questions"],
            },
            deepSearch: {
              title: "Deep Search workspace",
              description:
                "Ask complex questions across your documents, latest research, and reference datasets—Polaris cites every answer it delivers.",
              tag: "Research",
              highlights: ["Cross-document answers", "Saved insights"],
            },
            trialMatching: {
              title: "Trial matching",
              description:
                "Instantly scan precision-medicine trials that match your biomarkers, diagnosis, geography, and line of therapy.",
              tag: "New options",
              highlights: ["Eligibility filters", "One-click follow-up"],
            },
          },
        },
      },
    },
    caregiver: {
      title: "Support Team Home",
      metaTitle: "Support Team Home",
      nameFallback: "Support Team Member",
      breadcrumb: "Overview",
      goToQueue: "Go to Queue",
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
    billing: {
      breadcrumb: "Billing",
      pageTitle: "Billing & Credits",
      pageDescription: "Manage your credits and view transaction history",
      stripeProduct: {
        name: "Analysis Credits",
        descriptionTemplate:
          "Credits for AI-powered analysis services. " +
          "{creditsPerAnalysis} credits = 1 analysis.",
      },
      apiErrors: {
        paymentNotConfigured: "Payment processing is not configured",
        invalidJsonBody: "Invalid JSON body",
        invalidCreditsTemplate:
          "Credits must be an integer greater than or equal to {minCredits}",
        checkoutFailed: "Failed to create checkout",
      },
      balance: {
        title: "Credit Balance",
        subtitle: "Use credits to run AI-powered analyses",
        availableLabel: "credits available",
        readyToUseTemplate: {
          singular: "1 credit ready to use",
          pluralTemplate: "{count} credits ready to use",
        },
        reservedSuffixTemplate: ", plus {count} reserved for jobs in progress",
        freeTrialRunsTemplate: {
          singular: "1 free credit remaining",
          pluralTemplate: "{count} free credits remaining",
        },
        freeTrialCreditsTemplate: {
          singular: "1 free credit available",
          pluralTemplate: "{count} free credits available",
        },
        lifetimePurchased: "Lifetime purchased",
        lifetimeUsed: "Lifetime used",
        purchaseCta: "Purchase Credits",
        compactLabel: {
          singular: "1 credit",
          pluralTemplate: "{count} credits",
        },
        freeTrialBadge: {
          singular: "1 free credit",
          pluralTemplate: "{count} free credits",
        },
      },
      paymentRequired: {
        titles: {
          expired: "Free Trial Expired",
          insufficient: "Credits Required",
        },
        descriptions: {
          expired:
            "You've used all your free trial credits. Purchase credits to continue using {serviceName}.",
          insufficient:
            "You don't have enough credits to run {serviceName}. Each analysis costs {credits} credits.",
        },
        serviceNameFallback: "this service",
        balanceLabel: {
          singular: "1 credit available",
          pluralTemplate: "{count} credits available",
        },
        freeTrialRunsLabel: {
          singular: "1 free run left",
          pluralTemplate: "{count} free runs left",
        },
        freeTrialCreditsLabel: {
          singular: "1 free trial credit",
          pluralTemplate: "{count} free trial credits",
        },
        freeTrialLabel: "{runsLabel} ({creditsLabel})",
        actions: {
          purchase: "Purchase Credits",
          viewBilling: "View Billing",
        },
        banner: {
          title: "Credits required to run analysis",
          purchase: "Purchase",
        },
      },
      purchaseDialog: {
        title: "Purchase Credits",
        descriptionTemplate:
          "{creditsPerAnalysis} credits = 1 analysis. $" +
          "{pricePerCredit} per credit ($" +
          "{pricePerAnalysis} per analysis).",
        quickSelectLabel: "Quick Select",
        popularBadge: "Popular",
        analysisCount: {
          singular: "1 analysis",
          pluralTemplate: "{count} analyses",
        },
        customAmountLabel: "Or enter custom amount",
        customAmountPlaceholder: "Minimum {minCredits} credits",
        customAmountError:
          "Minimum purchase is {minCredits} credits (1 analysis)",
        summaryLabel: "{count} credits",
        summaryAnalysisTemplate: "= {analysisLabel}",
        submit: {
          defaultTemplate: "Purchase {credits} Credits for $" + "{price}",
          processing: "Processing...",
        },
        stripeNote: "Secure payment powered by Stripe",
      },
      pricing: {
        title: "Pricing",
        description: "Simple, transparent pricing for AI services",
        perCredit: "Per Credit",
        perCreditHelperTemplate:
          "{creditsPerAnalysis} credits = 1 analysis ($" +
          "{pricePerAnalysis} per analysis)",
        bullets: {
          cached: "Viewing cached results is always free",
          refund: "Full refund if analysis fails",
          neverExpire: "Credits never expire",
        },
        purchaseCta: "Purchase Credits",
      },
      transactions: {
        title: "Transaction History",
        description: "Your recent credit transactions",
        empty: "No transactions yet",
        headers: {
          date: "Date",
          type: "Type",
          service: "Service",
          description: "Description",
          amount: "Amount",
        },
        badgeLabels: {
          purchase: "Purchase",
          usage: "Used",
          freeTrial: "Free Trial",
          refund: "Refund",
          reservation: "Reserved",
          release: "Released",
        },
        serviceLabels: {
          document_ingestion: "Document upload & processing",
          guideline_analysis: "Guideline Interpretation Analysis",
          guideline_recommendation: "Guideline Interpretation Recommendation",
          second_opinion: "Second Opinion",
          deep_search: "Deep Search",
          trial_matcher: "Clinical Trial Matching",
          molecular_tumor_board: "Molecular Pathology Interpretations",
          fallback: "{service}",
        },
      },
    },
    documents: {
      title: "Document Hub",
      breadcrumb: "Documents",
      pageTitle: "Your Document Hub",
      pageDescription:
        "This is your central space for all health records. Track their status and see AI-powered insights as they're generated.",
      untitledDocument: "Untitled document",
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
        messages: {
          invalidTypeTemplate: "{file} is not an accepted file type.",
          tooLargeTemplate: "{file} exceeds the {size}MB limit.",
          successTemplate: "{file} uploaded successfully.",
          unexpectedResponse: "Unexpected server response.",
          unsupportedFileSignature: "Unsupported file signature.",
          signatureNotRecognised:
            "File signature not recognised. Upload a PDF, JPEG, or PNG file.",
          mimeMismatchWarningTemplate:
            "Detected {detectedMime} content although the file was declared as {declaredMime}.",
          uploadFailed: "Upload failed. Please try again.",
          paymentRequiredToast: "Add credits to upload and process documents.",
          onlyPatientsCanUploadDocuments: "Only patients can upload documents.",
          documentFileRequired: "Document file is required.",
          processingStarted: "Document uploaded. Processing has started.",
          unreachable: "Could not reach the server.",
          duplicate: {
            alreadyUploadedToast: "This file was already uploaded.",
            alreadyUploadedInline: "Already uploaded.",
            viewDocument: "View document",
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
        updatedTemplate: "Updated {relative}",
        source: "Source",
        assistantQuickTake: "AI assistant quick take",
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
          "Edit the markdown summary below. Changes will replace the AI output shown in the Full Text tab.",
        reviewPlaceholder:
          "Add the cleaned-up markdown you want patients and assistants to read.",
        tabs: {
          quickTake: "Quick Take",
          fullText: "Full Text",
          original: "Original",
          review: "Review",
        },
        validation: {
          addMarkdownBeforeSave: "Add markdown content before saving.",
          addMarkdownBeforeReview:
            "Add markdown content before marking as reviewed.",
        },
        actionMessages: {
          missingDocumentReference: "Missing document reference.",
          retryQueued: "Retry queued.",
          invalidPriority: "Invalid priority.",
          priorityUpdatedTemplate: "Priority updated to {priority}.",
          priorityAlreadySetTemplate:
            "Document is already set to {priority} priority.",
          noteRequired: "Note is required.",
          annotationAdded: "Note added.",
          invalidAnnotationPayload: "Invalid annotation payload.",
          unsupportedAction: "Unsupported action.",
          requestFailed: "Request failed. Please try again.",
          onlyPatientsCanManageDocuments: "Only patients can manage documents.",
          documentDetailsUpdated: "Document details updated.",
          documentRemoved: "Document removed.",
          onlyPatientsCanEditDocuments: "Only patients can edit documents.",
          markdownContentRequired: "Markdown content is required.",
          documentMarkdownUpdated: "Document markdown updated.",
          onlyPatientsCanReprocessDocuments:
            "Only patients can reprocess documents.",
          documentReprocessingRequested: "Document reprocessing requested.",
          documentNotFound: "Document not found.",
          documentDataUnavailable: "Document data unavailable.",
          documentQueueNotConfigured:
            "Document queue is not configured. Please contact support.",
          documentTypeCannotBeReprocessedAutomatically:
            "This document type cannot be reprocessed automatically.",
          noMetadataChangesDetected: "No metadata changes detected.",
          documentNotProcessedYet:
            "Document has not been processed yet. Please retry later.",
          structuredDataUpdateFailed:
            "We saved your markdown, but couldn't update structured data. Please try again.",
          unsupportedExportFormat: "Unsupported export format.",
        },
        status: {
          saving: "Saving…",
          notReviewed: "Not reviewed",
          reviewedByCareTeam: " · Reviewed by support team",
          reviewedTemplate: "Reviewed {relative}{reviewer}",
        },
        processing: {
          completed: "Completed",
          failed: "Failed",
          canceled: "Canceled",
          manualReview: "Manual Review",
          queued: "Queued",
          steps: {
            contentIngestion: "Content Ingestion...",
            geminiExtraction: "AI Extraction...",
            structuredExtraction: "Structured Extraction...",
            entityPersistence: "Entity Persistence...",
            processing: "Processing...",
          },
        },
        markAsReviewed: "Mark as reviewed",
        saveChanges: "Save changes",
        reviewOptionalLabel: "Optional step",
        notReviewedYet: "Not reviewed yet.",
        reviewStatusNotReviewed: "Not reviewed",
        reviewedByCareTeam: "Reviewed by support team",
        reprocessWithGemini: "Reprocess with AI",
        reprocessing: "Reprocessing…",
        extractionDetails: "Extraction details",
        extractionModelLabel: "Model",
        extractionLatencyLabel: "Latency",
        extractionFileSizeLabel: "File size",
        extractionStrategyLabel: "Strategy",
        extractionReviewedLabel: "Reviewed",
        manualReviewLabel: "Manual review",
        geminiPdfLabel: "AI PDF",
        geminiImageLabel: "AI Image",
        downloadOriginal: "Download original",
        addNotePlaceholder: "Add a note or observation…",
        contextOptional: "Context (optional)",
        useSelectedText: "Use selected text",
        pasteExcerptPlaceholder:
          "Paste relevant excerpt or let Polaris capture a highlight.",
        maxCharacters: "Max 500 characters. Selection is saved with your note.",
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
        retryIngestion: "Retry ingestion",
        jobStatus: {
          completed: "Completed",
          failed: "Failed",
          canceled: "Canceled",
          needsManualReview: "Manual Review",
          queued: "Queued",
          processing: "Processing...",
          contentIngestion: "Content Ingestion...",
          geminiExtraction: "AI Extraction...",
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
          "This document has not been processed by the AI assistant yet.",
        tokensProcessedLabel: "Tokens processed: {count}",
        processingHistory: "Processing history",
        queueAttempts: "Queue attempts, retries, and error information.",
        noJobs: "No jobs have been recorded for this document yet.",
        queued: "Queued",
        statusLabel: "Status",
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
      list: {
        error: {
          title: "There was an issue loading your documents.",
          retryLabel: "Try Again",
        },
        filters: {
          all: "All",
          pending: "Pending",
          processing: "Processing",
          manual_review: "Manual review",
          ready: "Ready",
          failed: "Failed",
          archived: "Archived",
        },
        table: {
          document: "Document",
          status: "Status",
          priority: "Priority",
          uploaded: "Uploaded",
          queueStatus: "Queue Status",
          summary: "Summary",
          viewSummaryAriaTemplate: "View summary for {title}",
          aiStatus: "AI Status",
          queueStatusNoJobs: "No pending jobs",
          queueStatusWaitingTemplate: "Waiting for analysis {time}",
          queueStatusNotAvailable: "n/a",
          summaryAwaiting: "Awaiting AI insight",
          aiInsight: "AI Insight",
          documentUntitled: "Untitled document",
          documentUnknownType: "Unknown type",
          mobileViewDetails: "View Details",
          mobileDownload: "Download",
          mobileShowingTemplate: "Showing {count} documents",
        },
        empty: {
          message:
            "No documents match your current filter. Try selecting another status.",
        },
        rowActions: {
          ariaLabel: "Open document actions",
          viewDetails: "View details",
          downloadOriginal: "Download original",
          delete: "Delete",
          confirmTitle: "Delete document?",
          confirmDescription:
            "This permanently removes the document and all associated data, including timeline events, biomarkers, AI insights, annotations, and cached summaries. This action cannot be undone.",
          confirmCancel: "Cancel",
          confirmDelete: "Delete",
          confirmDeleting: "Deleting…",
          toastDeleted: "Document deleted.",
        },
        actions: {
          loadMore: "Load more documents",
          loadingMore: "Loading…",
        },
      },
    },
    assistant: {
      metaTitle: "Assistant Workspace",
      threadFallbackTitle: "Untitled conversation",
      sessionFromTemplate: "Session from {started}",
      actions: {
        missingSessionId: "Missing session id",
        unsupportedAction: "Unsupported action",
      },
      apiErrors: {
        invalidRequestBody: "Invalid request body",
        missingMessages: "Missing messages",
        missingSessionId: "Missing session ID",
        sessionNotFoundOrArchived: "Session not found or archived",
        emptyPrompt: "Empty prompt",
        failedToProcessRequest: "Failed to process chat request",
      },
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
      typingIndicator: {
        anonymous: "Typing...",
        namedTemplate: "{name} is typing...",
      },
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
      threadEmptyState: {
        title: "Start the conversation",
        description: "Send the first message to begin.",
      },
      statusLabels: {
        sending: "Sending",
        sent: "Sent",
        delivered: "Delivered",
        read: "Read",
      },
      statusAriaTemplate: "Message {status}",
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
      apiErrors: {
        failedToGetThread: "Failed to get thread.",
        failedToGetMessages: "Failed to get messages.",
        failedToGetThreads: "Failed to get threads.",
        threadIdAndContentRequired: "Thread ID and content are required.",
        contentRequired: "Message cannot be empty.",
        contentTooLong: "Message is too long (max 10,000 characters).",
        threadIdRequired: "Thread ID is required.",
        messageIdRequired: "Message ID is required.",
        invalidAction: "Invalid action.",
        failedToSendMessage: "Failed to send message.",
        failedToMarkRead: "Failed to mark messages as read.",
        failedToArchiveThread: "Failed to archive thread.",
        failedToDeleteMessage: "Failed to delete message.",
      },
    },
    caregivers: {
      metaTitle: "My Support Team",
      breadcrumb: "Support Team",
      patientNameFallback: "Patient",
      actions: {
        inviteErrorRole: "Only patients can invite support team members.",
        emailRequired: "Email is required.",
        maxInvitesError:
          "You have reached the maximum number of pending invitations (10). Please wait for existing invitations to be accepted or cancel them before sending more.",
        inviteErrorGeneric: "Unable to send invitation.",
        invalidRequest: "Invalid request.",
        updateError: "Unable to update support team permissions.",
        revokeError: "Unable to revoke access.",
        respondErrorRole: "Only patients can resolve manage access requests.",
        respondErrorGeneric: "Unable to update this access request.",
        resendErrorRole: "Only patients can resend invitations.",
        resendErrorGeneric: "Unable to resend invitation.",
        unsupportedAction: "Unsupported action.",
        successInvite: "Invitation sent",
        successAccessRevoked: "Access revoked",
        successPermissionsUpdated: "Support team permissions updated",
        successRequestUpdated: "Access request updated.",
        successResend: "Invitation resent successfully",
        newRequestToast: "Manage access request received",
        newRequestDesc: "Review and respond below.",
      },
      apiErrors: {
        acceptRoleRequired: "Only support team members can accept invitations.",
        relationshipIdRequired: "Relationship ID is required.",
        acceptFailed: "Failed to accept invitation.",
        revokeFailed: "Failed to revoke access.",
      },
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
        validation: {
          alreadyInvited: "This person already has a pending invitation.",
          alreadyMember: "This person is already part of your support team.",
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
      activity: {
        title: "Support team activity",
        emptyMessage: "Your support team hasn't accessed your workspace yet.",
      },
      manageRequests: {
        title: "Manage access requests",
        description:
          "Support team members can request manage-level permissions from the Support workspace. Approve or deny those requests below.",
        caregiverNameFallback: "Support Team Member",
        emailPending: "Email pending",
        requestedTemplate: "Requested {time}",
        pendingReview: "Pending review",
        actions: {
          grant: "Grant manage access",
          deny: "Deny request",
        },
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
        invitationExpiry: {
          expiredTemplate: "Invitation expired {time}",
          expiresTemplate: "Invitation expires {time}",
        },
        actions: {
          resendInvitation: "Resend Invitation",
          cancelInvitation: "Cancel Invitation",
        },
        dialogs: {
          cancelInvitation: {
            title: "Cancel invitation?",
            descriptionTemplate:
              "Are you sure you want to cancel the invitation for {name}? They will no longer be able to accept this invitation.",
            cancel: "Keep Invitation",
            confirm: "Yes, Cancel Invitation",
          },
          revokeAccess: {
            title: "Revoke access?",
            descriptionTemplate:
              "Are you sure you want to revoke access for {name}? They will immediately lose access to your health information.",
            cancel: "Keep Access",
            confirm: "Yes, Revoke Access",
          },
        },
        permissionsSheet: {
          title: "Permissions",
          viewDetailsAria: "View permission details",
          descriptionTemplate: "Access level: {level}",
          whatTheyCanDo: "What they can do",
          levels: {
            manage: "Manage",
            view: "View only",
          },
          items: {
            viewDocuments: {
              label: "View documents",
              description: "Can view uploaded documents",
            },
            uploadDocuments: {
              label: "Upload documents",
              description: "Can upload new documents",
            },
            readMessages: {
              label: "Read messages",
              description: "Can view message threads",
            },
            sendMessages: {
              label: "Send messages",
              description: "Can send messages to you and your team",
            },
            viewTasks: {
              label: "View tasks",
              description: "Can see your to-do list and tasks",
            },
            manageTasks: {
              label: "Manage tasks",
              description: "Can create, edit, and complete tasks",
            },
          },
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
          viewWorkspace: "View Workspace",
          message: "Message",
          acceptInvitation: "Accept Invitation",
        },
        pending: "pending",
      },
      toasts: {
        invitationAccepted: "Invitation accepted",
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
      mockEvents: {
        initialConsultation: {
          title: "Initial Consultation",
          description: "First meeting to discuss symptoms and medical history",
        },
        bloodWorkResults: {
          title: "Blood Work Results",
          description: "Complete blood count and metabolic panel completed",
        },
        mriScan: {
          title: "MRI Scan",
          description: "MRI performed to assess joint damage",
        },
        treatmentPlanStarted: {
          title: "Treatment Plan Started",
          description: "Physical therapy and medication regimen initiated",
        },
        progressReview: {
          title: "Progress Review",
          description: "Monthly check-up to monitor treatment progress",
        },
        biomarkerUpdate: {
          title: "Biomarker Update",
          description: "Inflammation markers showing improvement",
        },
        medicalDocumentUpload: {
          title: "Medical Document Upload",
          description: "Specialist referral report uploaded",
        },
        medicationInteractionAlert: {
          title: "Alert: Medication Interaction",
          description:
            "Potential interaction detected between current medications",
        },
        followUpAppointment: {
          title: "Follow-up Appointment",
          description: "Quarterly review with primary care physician",
        },
        newPrescription: {
          title: "New Prescription",
          description: "Updated medication prescription",
        },
      },
    },
    selfReports: {
      page: {
        cardTitle: "Patient Self-Reports",
        cardDescription:
          "View patient-reported symptoms, mood, and experiences.",
        viewOnlyTitle: "View Only Access",
        viewOnlyDescription:
          "You have read-only access to this patient's self-reports. You cannot add new entries.",
        filterLabel: "Category:",
        filterPlaceholder: "Filter by category",
        filterAll: "All Categories",
        countTemplate: "{count} report{s} found",
        fallbackTitle: "Self Report",
        severityLabel: "{value} severity",
      },
      breadcrumb: "Self reports",
      pageTitle: "Self-reported notes",
      pageDescription:
        "Daily symptoms, wellbeing updates, and patient-entered notes.",
      assistantSummary: {
        empty:
          "No self reports captured yet. Share a quick note so the assistant can surface patterns for your care team.",
        severityLabelTemplate: " ({severity})",
        symptomLabelTemplate: " about {symptom}",
        dateLabelTemplate: " recorded {date}",
        summaryOneTemplate:
          "Latest {category}{severityLabel}{symptomLabel}{dateLabel}. 1 note logged overall.",
        summaryManyTemplate:
          "Latest {category}{severityLabel}{symptomLabel}{dateLabel}. {count} notes logged overall.",
      },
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
      breadcrumb: "Clinical Trials",
      pageTitle: "Clinical Trial Discovery",
      pageDescriptionTemplate:
        "{name}, these matches blend Polaris recommendations with deep research. Walk through eligibility, apply filters, and create a summary you can share confidently.",
      matching: {
        title: "Clinical Trial Matching Engine",
        statusLabels: {
          pending: "Pending",
          queued: "Queued",
          processing: "Processing",
          completed: "Completed",
          failed: "Failed",
          idle: "Matching not started",
        },
        descriptions: {
          recently: "recently",
          completed: "Last completed {time}.",
          failed: "Last attempt {time} failed.",
          failedWithError: "Last attempt {time} failed: {error}",
          processing:
            "Matching is in progress—this may take a couple of minutes.",
          queued: "Waiting for the queue to run the latest matching request.",
          idle: "Run clinical trial matching to generate recommendations.",
        },
        matches: {
          singular: "{count} clinical trial saved from the last run.",
          plural: "{count} clinical trials saved from the last run.",
          none: "No clinical trials saved yet.",
        },
        updatedLabel: "Updated {time}",
        assessment: {
          label: "Assessment depth",
          descriptionTemplate:
            "We'll deeply review the first {limit} clinical trials (up to {max}). {hint}",
          selectAria: "Assessment depth selector",
          placeholder: "Select depth",
          optionTemplate: "Top {count} clinical trials",
          hints: {
            fastest: "Fastest run (~15s).",
            balanced: "Balanced depth (~30-45s).",
            deeper: "Deeper review (~1 min).",
            thorough: "Thorough review (~2+ min).",
          },
        },
        buttons: {
          running: "Matching in progress...",
          rerun: "Re-run matching",
          start: "Start matching",
        },
        advancedSearch: {
          toggleSimple: "Simple",
          toggleAdvanced: "Advanced",
          title: "Advanced Search",
          fields: {
            conditionLabel: "Condition",
            conditionPlaceholder: "e.g. Metastatic melanoma",
            locationLabel: "Location",
            locationPlaceholder: "City/State/Country",
            biomarkersLabel: "Biomarkers",
            biomarkersPlaceholder: "e.g. PD-L1 positive, TMB-high, MSI-H",
            mutationsLabel: "Mutations",
            mutationsPlaceholder: "e.g. KRAS G12C, BRAF V600E",
            keywordsLabel: "Keywords",
            keywordsPlaceholder: "Additional terms, synonyms, staging info...",
            commaSeparatedHint: "Comma-separated values",
          },
          therapyFocus: {
            label: "Therapy Focus",
            placeholder: "Auto",
            autoRecommended: "Auto (Recommended)",
            targeted: "Targeted Therapy",
            immunotherapy: "Immunotherapy",
            cell: "Cell Therapy",
          },
          strictLocation: {
            ariaLabel: "Strict location",
            label: "Strict location matching",
          },
        },
        progressLabel: "Matching progress",
        paymentRequiredToast:
          "Add credits to run clinical trial matching or assessments.",
      },
      actions: {
        shareSummaryError:
          "Select at least one clinical trial to build a share summary.",
        shareSummaryMismatch:
          "Your selected clinical trials are no longer available. Refresh and try again.",
        shareSummaryBuildError:
          "We couldn't build your summary. Please try again.",
        insufficientData:
          "We need at least one document or self-report to run trial matching.",
        cloudflareError: "Cloudflare environment unavailable.",
        startMatchingError:
          "Unable to start clinical trial matching. Please try again.",
        trialIdRequired: "Clinical trial ID is required",
        nctIdRequired: "NCT ID is required",
        trialNotFound: "Clinical trial not found",
        assessError: "Unable to assess clinical trial. Please try again.",
        unsupportedAction: "Unsupported action.",
      },
      shareSummary: {
        titleTemplate: "Clinical trial shortlist for {name}",
        trialLineTemplate: "• {title} (NCT {nctId}) — {details}",
        scoreTemplate: "Score {score}/100",
        statusTemplate: "Status: {status}.",
        locationTemplate: "Location: {location}.",
        sponsorTemplate: "Sponsor: {sponsor}.",
        matchedTemplate: "Matched: {criteria}.",
        missingTemplate: "Missing: {items}.",
        footer:
          "Prepared via Polaris trial wizard. Reach out if you need expanded eligibility details or next steps.",
      },
      toasts: {
        assessmentStarted:
          "Assessment started. The results will appear shortly.",
        matchingStarted:
          "Clinical trial matching started. We'll refresh results as soon as they're ready.",
      },
      payment: {
        creditsRequiredTitle: "Credits Required",
        creditsRequiredDesc:
          "You don't have enough credits to run clinical trial matching. Each analysis costs {credits} credits.",
        availableCredits: "{count} credit{s} available",
        freeRunsLeft:
          "{runs} free credit{s_runs} left ({credits} free credit{s})",
        purchaseButton: "Purchase Credits",
      },
      empty: {
        title: "Finding Your Clinical Trial Matches",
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
            "Use filters like location and clinical trial phase to narrow your list.",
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
          "Polaris analyzed {total} clinical trials and highlighted these strong matches based on your unique health profile.",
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
          "Our scoring considers your biomarkers, condition stage, prior therapies, and location. Clinical trials with a high score are often a strong fit and may require only a few more details to confirm eligibility.",
        badge: {
          recommendation: "Polaris recommendation",
          research: "Deep research",
        },
        statusUnknown: "Status unknown",
      },
      filterBar: {
        country: "Country",
        decision: "Decision",
        phase: "Phase",
        copySelected: "Copy selected ({count})",
        preparing: "Preparing...",
        showingTemplate: "{count} clinical trials",
        all: "All",
      },
      grouping: {
        targeted: "Targeted therapy",
        immunotherapy: "Immunotherapy",
        cell: "Cell therapy",
        other: "Other clinical trials",
        trialCount: "{count} clinical trial{s}",
      },
      card: {
        selectAria: "Select {title}",
        nctPrefix: "NCT",
        score: "Score {score}",
        recruiting: "Recruiting",
        analysis: "Analysis",
        assessNow: "Assess Now",
        assessing: "Assessing...",
        matchedCriteria: "Matched Criteria",
        missingInfo: "Missing Information",
        moreTemplate: "+{count} more",
      },
      filters: {
        headerTitle: "Filter & Shortlist",
        subtextTemplate:
          "Showing {shown} of {total} matches. Select clinical trials you want to include in your shareable summary.",
        recruitingFocus:
          "Focusing on {count} clinical trials currently recruiting.",
        recruitingDisabled:
          "Showing all statuses, including closed clinical trials.",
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
          recruiting: "Recruiting now",
          statusHint:
            "Recruiting filter shows clinical trials actively enrolling new participants first.",
        },
        card: {
          sourceRecommendation: "Recommendation",
          sourceResearch: "Deep research",
          statusUnknown: "Status unknown",
          phasePrefix: "Phase {phase}",
          remote: "Remote",
          scoreLabel: "Score {score}",
          lastAssessed: "Last assessed {time}",
          origin: "Source: {origin}",
          includeInSummary: "Include in summary",
          selected: "Selected",
          addToSummary: "Add to summary",
        },
        empty:
          "No clinical trials match the current filters. Try broadening the criteria.",
      },
      share: {
        headerTitle: "Shareable Summary",
        headerDescription:
          "Select which clinical trials to highlight and generate a clipboard-ready briefing for support team members or clinicians.",
        actions: {
          back: "Back",
          preparing: "Preparing…",
          copySummary: "Copy summary ({count})",
        },
        info: {
          title: "Why Share This Summary?",
          description:
            "This summary bundles clinical trial highlights, eligibility scores, and key details so your care team can act quickly. You can also give this summary to the Polaris AI Assistant to get help with next steps.",
          openAssistant: "Open AI assistant workspace",
        },
        selectedTrials: "Selected clinical trials",
        adjustFilters:
          "Adjust filters to see clinical trials you can include in the summary.",
        summaryPreview: "Summary preview",
        readyBadge: "Ready to share",
        placeholder:
          'Select clinical trials and choose "Copy summary" to generate a shareable briefing.',
        toasts: {
          copied: "Summary copied to clipboard.",
          readyTitle: "Summary ready",
          readyDescription: "Copy manually from the preview below.",
          selectAtLeastOne: "Select at least one clinical trial to include.",
        },
      },
      detailModal: {
        title: "Clinical Trial Details",
        viewOnCtGov: "View on ClinicalTrials.gov",
        close: "Close",
        sections: {
          overview: "Overview",
          eligibility: "Eligibility Assessment",
          criteria: "Matched Criteria",
          missingInfo: "Missing Information",
          whyFit: "Why this may fit you",
          doubleCheck: "What to double-check",
          participation: "Participation basics",
          nextSteps: "Next steps",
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
          scoreValueTemplate: "{score}/100",
          matchedOn: "Matched on",
          source: "Source",
          origin: "Matched via",
          none: "None",
          notSpecified: "Not specified",
          matchedCriteria: "Matched criteria",
          therapyFocus: "Therapy focus",
          therapyFocusUnknown: "Therapy focus not identified",
          needsClarification: "Needs clarification",
          matchStrength: "Match strength",
          matchedUnknown: "Match timing unavailable",
        },
        summary: {
          title: "Summary",
          description:
            "Key facts to share with your support team or clinicians.",
        },
        buttons: {
          rerun: "Re-run assessment",
          assessing: "Assessing...",
        },
        notes: {
          safety:
            "These details are informational. Confirm eligibility and logistics with your care team and the clinical trial coordinator.",
          focus:
            "We focus on targeted therapy, immunotherapy, and cell therapy clinical trials first. Re-run matching if new records or biomarkers are available.",
        },
        fallbacks: {
          rationale: "Eligibility summary will appear here once assessed.",
          noMissing:
            "No gaps flagged. Your care team can confirm final eligibility.",
        },
        therapyFocus: {
          targeted: "Targeted therapy focus",
          immunotherapy: "Immunotherapy focus",
          cell: "Cell therapy focus",
        },
      },
    },
    deepSearch: {
      breadcrumb: "Deep Search",
      pageTitle: "Deep Search Research",
      pageDescription:
        "Run an iterative AI + Google Search workflow to surface fresh treatment options, clinical evidence, and citations tuned to your profile.",
      reportModal: {
        userQuestionLabel: "User question",
      },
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
          "We'll run a 3-round AI deep search using Google Search grounding: start wide, dive into promising leads, then validate with case studies and trials.",
        suggestionsLabel: "Need inspiration?",
        suggestions: [
          "What are the latest treatment options for my cancer type and stage?",
          "Compare side effects and effectiveness of my current treatment alternatives.",
          "What do my biomarker results mean for my treatment options?",
          "Explore immunotherapy options available for my condition.",
        ],
        placeholderTitle: "Kick off your first Deep Search",
        placeholderDescription:
          "Tell us what to research and we will run a 3-round AI + Google Search workflow for you.",
        badges: {
          geminiWithSearch: "AI + Google Search",
          rounds: "Rounds: 3",
          references: "References: inline citations + curated sources",
        },
        toastSuccess: "Deep Search queued. We'll notify you when it completes.",
        toastError: "Unable to start deep search. Please try again.",
        paymentRequiredToast: "Add credits to start a deep search.",
      },
      previousSearches: {
        title: "Previous searches",
        description:
          "Select a report to see full results, round breakdown, and references.",
        empty: "No searches yet. Start your first Deep Search above.",
        filterPlaceholder: "Filter by diagnosis, biomarker, or treatment",
        clearFilter: "Clear",
        noMatches: "No searches match your filter.",
        placeholderTitle: "Select a report to view results",
        placeholderDescription:
          "Use the panel on the left to reopen a report or create a fresh query.",
        viewLatest: "View latest report",
      },
      errors: {
        queryTooShort: "Tell us what to research (at least 8 characters).",
        insufficientData:
          "We need at least one document or self-report to run a deep search.",
        unknownAction: "Unknown action",
        roundSummaryFallback: "Unable to generate summary for this round.",
      },
      apiErrors: {
        reportIdRequired: "Report ID is required",
        patientIdRequired: "Patient ID is required",
        reportNotFound: "Report not found",
      },
      credits: {
        title: "Credits Required",
        description:
          "You don't have enough credits to run a deep search. Each analysis costs {credits} credits.",
        available: "{count} credit{s} available",
        freeTrial:
          "{runs} free credit{s_runs} left ({credits} free credit{s_credits})",
        purchase: "Purchase Credits",
      },
      reportViewer: {
        disclaimer:
          "Deep Search currently runs three automated research rounds. Results are not a substitute for medical advice.",
        helpers: {
          queued: "Your deep search is queued and will start shortly...",
          processing:
            "Researching and analyzing sources. This may take a few minutes...",
          failed: "Something went wrong during the search. Please try again.",
        },
        emptyTitle: "Deep Search report",
        emptyDescription: "Select a previous search to review results.",
        emptyHelper:
          "Start a new deep search to generate a tailored research report with inline citations.",
        headerTitle: "AI Deep Search",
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
          description: "",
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
        empty: "Citations will appear here once at least one round completes.",
        viewSource: "View source",
        publishedPrefix: "Published ",
        accessedPrefix: "Accessed ",
      },
    },
    molecularTumorBoard: {
      breadcrumb: "Molecular Pathology Interpretations",
      pageTitle: "Molecular Pathology Interpretations",
      title: "Molecular Pathology Interpretations",
      description:
        "Generate a structured precision-oncology report interpreting your pathology + genomic reports, grounded in current evidence and clinical trials.",
      actions: {
        generate: "Generate report",
        refresh: "Refresh status",
        openDocuments: "Open documents",
        recheckSources: "Recheck for reports",
        creditCost: "Uses {credits} credits per report.",
        copy: "Copy report",
        retry: "Retry generation",
        print: "Print report",
      },
      requirements: {
        pathology: "Pathology report",
        genomics: "Genetic / mutation report",
        found: "Found",
        missing: "Missing",
        updatedLabel: "Updated",
        missingPathology:
          "Upload a pathology report (or label a document type with “pathology”).",
        missingGenomics:
          "Upload a genomic/mutation report (or label a document type with “genomic”, “mutation”, or “NGS”).",
        hint: "Tip: If the reports are uploaded but not detected, open the document details (Documents → Actions → View details) and update the title or document type to include “pathology” and “genomic”.",
      },
      sections: {
        executive: "Executive Clinical Summary",
        variants: "Variant Analysis & Biological Significance",
        pathway: "Pathway Analysis",
        therapeutic: "Therapeutic Implications",
        immunotherapy: "Immunotherapy Assessment",
        cellTherapy: "Cell Therapy Assessment",
        hereditary: "Hereditary Cancer Risk",
        references: "References",
      },
      history: {
        title: "History",
        description: "Reopen previous molecular pathology interpretations.",
        empty: "No molecular pathology interpretations yet.",
        runLabel: "Run",
        reportReadyLabel: "Report ready",
        runNumberTemplate: "Run #{id}",
      },
      viewer: {
        title: "Report",
        description: "Refresh to pull the latest Deep Research status.",
        empty: "Select a run to view status and results.",
        emptyDescription:
          "Select a run from the history or start a new analysis to see the results here.",
        runCreated: "Created",
        deepResearchAgent: "AI Deep Research",
        processingHint:
          "Deep Research is running. Refresh in a bit to retrieve the report.",
        queuedHint: "Queued. Refresh shortly to check progress.",
        failedHint:
          "The research task failed. You can re-run after verifying your reports.",
        emptyReportHint:
          "No report available yet. Refresh to check for completion.",
      },
      status: {
        queued: "Queued",
        processing: "Researching",
        completed: "Completed",
        failed: "Failed",
      },
      errors: {
        unknown_intent: "Unknown action.",
        missing_sources:
          "Please upload both a pathology report and a genomic/mutation report.",
        task_id_required: "Task ID is required.",
        payment_required: "Add credits to generate a report.",
        unknown_error: "Unknown error occurred.",
      },
      toasts: {
        started: "Molecular Pathology Interpretation started.",
        refreshed: "Status refreshed.",
        alreadyLatest: "Latest report already matches the current inputs.",
        failed: "Something went wrong. Please try again.",
        paymentRequired:
          "Add credits to generate a report. This analysis uses {credits} credits.",
        copied: "Report copied to clipboard.",
      },
    },
    guidelines: {
      components: {
        diagnosis: {
          summary: {
            title: "Diagnosis Summary",
          },
          tnm: {
            title: "TNM Staging Deep Dive",
            tumor: "T - Tumor",
            visualImplication: "Visual Implication:",
            nodes: "N - Lymph Nodes",
            prognosticImplication: "Prognostic Implication:",
            metastasis: "M - Metastasis",
            clinicalStage: "Clinical Stage Group",
            notAvailable: "TNM staging information not available",
            notAvailableDesc:
              "Staging details were not found in your medical records. Please discuss with your oncologist to obtain complete staging information.",
          },
          molecular: {
            title: "Molecular & Biological Profile (The 'Fingerprint')",
            understanding: "Understanding Biomarkers:",
            prognosticLabel: "Prognostic Markers:",
            prognosticDesc: "Indicate how aggressive the disease is",
            predictiveLabel: "Predictive Markers:",
            predictiveDesc: "Indicate which drugs will work best",
            bothLabel: "Both:",
            bothDesc: "Markers that have both prognostic and predictive value",
          },
          gaps: {
            title: "Critical Data Gaps (Action Required)",
            nextSteps: "Next Steps:",
            requestTests:
              "Request these tests immediately from your oncologist. These tests are required by NCCN guidelines for optimal treatment planning.",
          },
        },
        doctorQuestions: {
          title: "Doctor Discussion Guide",
          howToUse: {
            title: "How to Use This Guide:",
            description:
              "These questions are tailored to your specific medical situation and designed to help you have a productive conversation with your oncologist. Feel free to copy them to your notes or print this page to bring to your appointment.",
          },
          copyAll: "Copy All Questions",
          critical: {
            title: "Critical Questions",
            description:
              "These questions address urgent or crucial aspects of your care that should be discussed as soon as possible.",
          },
          important: {
            title: "Important Questions",
            description:
              "These questions will help clarify important treatment decisions and optimize your care plan.",
          },
          helpful: {
            title: "Helpful Questions",
            description:
              "These questions can provide additional insights and help you better understand your condition and treatment.",
          },
          noQuestions:
            "No specific questions identified. Please discuss your treatment plan and any concerns with your oncologist.",
          whyMatters: "Why this matters:",
          copied: "Copied!",
          copy: "Copy",
          toasts: {
            questionCopied: "Question copied to clipboard",
            allCopied: "All questions copied to clipboard",
          },
        },
        executiveSummary: {
          assessment: {
            compliant: "Compliant",
            partiallyCompliant: "Partially Compliant",
            needsOptimization: "Needs Optimization",
            criticalGaps: "Critical Gaps",
          },
          overallAssessment: {
            title: "Overall Assessment",
            statusLabel: "NCCN Compliance Status:",
            scoreLabel: "Compliance Score:",
            scoreVisualization: "Score Visualization:",
          },
          summary: {
            title: "Executive Summary",
          },
          insights: {
            title: "What This Report Contains",
            diagnosis: {
              title: "Precision Diagnosis",
              description:
                "TNM staging, molecular profile, and identified data gaps",
            },
            treatment: {
              title: "Treatment Strategy",
              description:
                "Evidence-based treatment options, timeline, and clinical trials",
            },
            toxicity: {
              title: "Toxicity Management",
              description:
                "Side effect profiles and pre-treatment preparation steps",
            },
            holistic: {
              title: "Holistic Care",
              description:
                "Nutrition strategies, supplement interactions, and family considerations",
            },
            questions: {
              title: "Doctor Questions",
              description:
                "Prioritized questions tailored to your specific situation",
            },
            trials: {
              title: "Clinical Trials",
              keyword: "trial matching keyword",
              keywordSingular: "trial matching keyword",
              keywordPlural: "trial matching keywords",
              identified: "identified",
            },
          },
          disclaimer: {
            title: "📋 This Report is Designed for Empowerment",
            description:
              "This comprehensive analysis is meant to help you understand your diagnosis and treatment options in depth. It is not a substitute for professional medical advice. Always discuss the contents of this report with your oncology team before making any treatment decisions.",
          },
        },
        holistic: {
          patterns: {
            likelyFamilial: "Likely Familial (Hereditary)",
            possiblyFamilial: "Possibly Familial",
            likelySporadic: "Likely Sporadic (Non-hereditary)",
          },
          nutritional: {
            title: "Nutritional Precision",
            dietaryApproach: "Dietary Strategy:",
            specificRecommendations: "Specific Recommendations:",
            supplementInteractions: "Supplement Interactions:",
            important: "Important:",
            supplementWarning:
              "Some supplements can interfere with your treatment. Review this list with your oncologist before taking any supplements, herbs, or vitamins.",
            notAvailable: "Nutritional strategy information not available",
            table: {
              supplement: "Supplement",
              interaction: "Interaction",
              recommendation: "Recommendation",
            },
          },
          psychosocial: {
            title: "Psychosocial & Family Considerations",
            heritableRisk: "Heritable Risk Analysis:",
            geneticCounseling: "Genetic Counseling Recommended:",
            geneticCounselingDesc:
              "Based on the analysis, you may benefit from genetic counseling and testing. This can help identify hereditary cancer syndromes (like Lynch syndrome or BRCA mutations) that could affect treatment decisions and screening recommendations for family members.",
            caregiver: "For Your Support Team:",
          },
        },
        toxicity: {
          matrix: {
            title: "Personalized Side Effect Matrix",
            understanding: "Understanding Side Effects:",
            acuteLabel: "Acute/Immediate:",
            acuteDesc:
              "Side effects that occur during or shortly after treatment (e.g., nausea, infusion reactions)",
            cumulativeLabel: "Cumulative:",
            cumulativeDesc:
              "Side effects that worsen or accumulate over time with repeated doses (e.g., neuropathy, fatigue, anemia)",
            longTermLabel: "Long-term/Latent:",
            longTermDesc:
              "Side effects that may appear months or years after treatment (e.g., cardiac toxicity, secondary malignancy)",
            importantNote: "Important Note:",
            importantNoteDesc:
              "These side effects are mapped to the specific drugs in your proposed treatment plan. Not all patients experience all side effects. Your medical team will monitor you closely and provide supportive care to manage any side effects that occur.",
          },
          prehab: {
            title: "Pre-Habilitation Plan",
            preparing: "Preparing for Treatment:",
            preparingDesc:
              "These actions should be taken before treatment starts to minimize risks and optimize your body's readiness for therapy. Discuss each item with your care team.",
            notAvailable:
              "No specific prehabilitation recommendations identified at this time.",
          },
        },
        treatmentStrategy: {
          decisionTree: {
            title: "Treatment Decision Tree",
            understanding: "Understanding Treatment Paths:",
            understandingDesc:
              "The NCCN guidelines offer multiple treatment approaches. Each path below represents a valid treatment strategy with different considerations. Discuss with your oncologist which path is best for your specific situation.",
            notAvailable:
              "Treatment decision tree not available. Please discuss treatment options with your oncologist.",
          },
          timeline: {
            title: "Treatment Timeline",
            phases: "Treatment Phases:",
            phasesDesc:
              "This timeline shows the expected sequence of care and estimated duration for each phase. Actual timelines may vary based on your response to treatment and side effects.",
            notAvailable: "Treatment timeline not available",
          },
          trials: {
            title: "Clinical Trial Matching",
            howToFind: "How to Find Relevant Trials:",
            howToFindDescPrefix: "Use these keywords to search ",
            howToFindDescSuffix:
              "or ask your oncologist about trials that match your specific mutations.",
            keywords: "Search Keywords:",
          },
        },
        utils: {
          priority: {
            critical: "Critical",
            important: "Important",
            helpful: "Helpful",
            unknown: "Unknown Priority",
          },
          urgency: {
            immediate: "Immediate",
            high: "High",
            moderate: "Moderate",
            unknown: "Unknown Urgency",
          },
          markerType: {
            prognostic: "Prognostic",
            predictive: "Predictive",
            both: "Both",
            unknown: "Unknown Marker",
          },
          biomarkerTable: {
            empty: "No molecular markers identified",
            biomarker: "Biomarker",
            result: "Result",
            significance: "Clinical Significance",
          },
          timeline: {
            notAvailable: "Treatment timeline not available",
          },
          treatmentPath: {
            protocol: "Protocol:",
            mechanism: "Mechanism:",
            evidence: "Evidence Level:",
            contraindications: "Contraindication Warnings",
          },
          sideEffectMatrix: {
            empty: "No side effect information available",
            drug: "Drug",
            acute: "Acute (Immediate)",
            cumulative: "Cumulative (Over Time)",
            longTerm: "Long-term/Latent",
          },
          prehab: {
            empty: "No prehabilitation recommendations available",
            timing: "Timing:",
          },
        },
      },
      common: {
        unknown: "unknown",
      },
      breadcrumb: "Guideline Interpretations",
      pageTitle: "Guideline Interpretation Analysis",
      pageDescription:
        "Polaris translates established clinical guideline interpretations (from sources like NCCN) into actionable scorecards. This helps you see how your care plan aligns and where you might need to follow up with your doctor.",
      empty: {
        title: "Guideline interpretation analysis in progress",
        description:
          "We automatically compare your documented therapies against NCCN pathways as soon as new documents finish processing. Uploading additional records sharpens the scorecards.",
        cta: "Open documents",
      },
      secondOpinion: {
        title: "AI Second Opinion",
        form: {
          placeholder: "Any specific questions or concerns?",
          generate: "Generate report",
          generating: "Generating report…",
        },
        toasts: {
          draftedTitle: "Report drafted",
          draftedDescription: "A clinical perspective has been added.",
          errorTitle: "Error",
          errorDescription: "Please try again.",
        },
        display: {
          draftedAtTemplate: "Drafted {time}",
          recently: "just now",
          clinicianOverview: "Clinician overview",
          keyFindings: "Key findings",
          concerns: "Concerns",
          recommendedActions: "Recommended actions",
          questionsForOncologist: "Questions for your oncologist",
          promptedWithPrefix: "Your prompt:",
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
          askAssistant: "Ask the AI assistant",
          askAssistantToastTitle: "AI assistant ready",
          askAssistantToastDesc:
            "Tell the AI assistant which guideline interpretation to deep dive and it will draft talking points.",
          reviewDocuments: "Review source documents",
          restart: "Restart guideline interpretation analysis",
          restartPending: "Restarting...",
          restartToastTitle: "Restart requested",
          restartToastDescription:
            "We're rebuilding the NCCN scorecards. Refresh this page in a bit to see updated results.",
          restartToastErrorTitle: "Restart failed",
          restartToastErrorDescription:
            "We couldn't restart the guideline interpretation analysis. Try again in a minute or contact support.",
          analyzeToastTitle: "Guideline interpretation analysis started",
          analyzeToastDescription:
            "Rebuilding NCCN alignment now. Refresh shortly for results.",
          analyzeToastErrorTitle: "Unable to start analysis",
          analyzeToastErrorDescription: "Please try again or contact support.",
        },
      },
      card: {
        alignmentLabel: "Guideline Interpretation Alignment",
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
      selection: {
        step1Title: "Step 1: Select a Guideline Interpretation",
        step1Description:
          "Choose an NCCN clinical guideline interpretation to analyze your care plan against.",
        getSuggestions: "Get AI Suggestions",
        getSuggestionsLoading: "Getting AI Suggestions...",
        dividerLabel: "or",
        browseAllLabelTemplate:
          "Browse All Guideline Interpretations ({count})",
        previousAnalysesTitle: "Previous Analyses",
        previousAnalysesAnalyzedTemplate: "Analyzed {time}",
        selectedGuidelineTitle: "Selected Guideline Interpretation",
        changeButtonLabel: "Change",
        step2Title: "Step 2: Run Analysis",
        step2DescriptionTemplate:
          "Analyze your care plan against the NCCN {guideline} guideline interpretation.",
        runAnalysis: "▶ Run Analysis",
        runAnalysisLoading: "Starting Analysis...",
        dialog: {
          title: "AI-Suggested Guideline Interpretations",
          description: "Based on your medical documents and health profile",
          analyzing: "Analyzing your health data...",
          errorHint:
            "Upload a medical document or wait for processing to finish, then try again.",
          confidenceLabel: "Confidence:",
          select: "Select",
          cancel: "Cancel",
          browseAll: "Browse All Guideline Interpretations",
          emptyLoading: "Generating AI suggestions...",
          emptyNoSuggestions:
            "No suggestions available. Please upload medical documents first.",
          paymentRequiredToast: "Add credits to continue using AI suggestions.",
          paymentRequiredMessage: "You need credits to get AI suggestions.",

          snapshotMissingError:
            "We couldn't find any processed documents yet. Please upload a medical record and wait for it to finish processing.",
          genericError: "Failed to get AI suggestions. Please try again.",
        },
        toasts: {
          guidelineSelectedTemplate: "Selected: {guideline}",
        },

        creditsRequired: {
          title: "Credits Required",
          descriptionTemplate:
            "You don't have enough credits to run this analysis. Each analysis costs {credits} credits.",
          button: "Purchase Credits",
        },
        allGuidelines: {
          title: "All NCCN Guideline Interpretations",
          description:
            "Select the guideline interpretation that best matches your condition",
        },
      },
      analysis: {
        inProgressTitle: "Analysis in Progress",
        inProgressDescriptionFallback:
          "Processing your guideline interpretation analysis...",
        reportTitle: "360-Degree Strategy Report",
        reportDescriptionTemplate: "{guideline} • {time}",
        rerunButton: "🔄 Re-run Analysis",
        tabs: {
          overview: "Overview",
          diagnosis: "Diagnosis",
          treatment: "Treatment",
          toxicity: "Safety",
          holistic: "Lifestyle",
          questions: "Questions",
        },
        legacyBannerTitle: "Legacy Analysis Format Detected",
        legacyBannerDescription:
          'This analysis was created with an older format. Click "Re-run Analysis" above to generate a comprehensive 360-degree strategy report with detailed sections on diagnosis, treatment, safety, and more.',
        legacyBannerUpgradeButton: "Upgrade to Comprehensive Report",
      },
      progress: {
        title: "Guideline Analysis",
        stageLabel: "Stage progress",
        stageCounterTemplate: "{current}/{total}",
        progressAriaLabel: "Analysis progress",
        estimatedTime: "This typically takes 30-60 seconds.",
        takingLonger: "This is taking longer than usual. Please wait...",
        canLeave: "Still processing. You can safely leave this page.",
        retryAttemptTemplate: "Retry attempt {current} of {max}",
        stages: {
          queued: {
            title: "Queued",
            description: "Your analysis will start shortly...",
          },
          preparing: {
            title: "Preparing",
            description: "Loading patient context and medical records...",
          },
          analyzing: {
            title: "Analyzing",
            description: "Comparing care plan against NCCN guidelines...",
          },
          completed: {
            title: "Complete",
            description: "Your 360-degree strategy report is ready.",
          },
          failed: {
            title: "Failed",
            description: "Unable to complete analysis. Please try again.",
          },
        },
        errors: {
          generic:
            "Analysis failed. Please try again or contact support if this continues.",
        },
      },
    },
    secondOpinionPage: {
      breadcrumb: "Second Opinion",
      metaTitle: "Independent Second Opinion",
      title: "Independent Second Opinion",
      description:
        "Request a candid, NCCN-informed second opinion that reviews diagnostic certainty, uncovers treatment gaps, and outlines precise next steps tailored to your case.",
      emptyTitle: "No guideline interpretation analyses yet",
      emptyDescription:
        "Run a guideline interpretation analysis first to unlock second opinions.",
      section: {
        latestAnalysisTemplate: "Latest analysis {time}",
        generatedTemplate: "Generated {time}",
        unknownTime: "unknown",
        carePlanLabel: "Your care plan",
        currentPlanDescription:
          "We automatically use your latest care context—no guideline selection needed.",
        latestRecordsTitle:
          "Using your latest records—no prior analysis needed.",
        latestRecordsSubtitle:
          "Tied to your most recent records automatically.",
        viewDefaultQuestions: "View default questions",
        cardTitle: "Independent Second Opinion",
        noReportData: "Report data unavailable.",
        inProgressTitle: "Second Opinion in Progress",
        inProgressDescriptionFallback: "Processing your second opinion...",
        summaryHeading: "Guideline Summary",
        defaultQuestionsHeading: "Default Clinical Questions",
        defaultQuestionsIntro:
          "Our comprehensive second opinion automatically addresses:",
        defaultQuestionsItems: {
          diagnostic: {
            title: "Diagnostic certainty:",
            description:
              "Are there gaps in the diagnostic workup or additional tests that should be considered?",
          },
          treatment: {
            title: "Treatment alignment:",
            description:
              "Does the current treatment plan align with the latest NCCN guidelines and clinical evidence?",
          },
          alternatives: {
            title: "Alternative options:",
            description:
              "Are there other guideline-recommended therapies or clinical trials that should be explored?",
          },
          biomarkers: {
            title: "Biomarker-driven opportunities:",
            description:
              "Based on available biomarkers, are there targeted therapies or precision medicine approaches to consider?",
          },
          gaps: {
            title: "Critical gaps:",
            description:
              "What are the most important next steps or information gaps that need to be addressed?",
          },
        },
      },
      tabs: {
        overview: "Overview",
        diagnosis: "Diagnosis",
        treatment: "Treatment",
        critical: "Critical",
        actions: "Actions",
        candid: "Candid",
      },
      report: {
        fallback: {
          executiveSummary:
            "This second opinion could not load complete details. Please re-run the analysis if you need refreshed insights.",
          diagnosticCertaintyExplanation:
            "Diagnostic certainty details were unavailable in this report.",
          diagnosticQuality: "No diagnostic quality notes were provided.",
          treatmentAssessment:
            "Treatment assessment details were missing from this report.",
          alignmentWithStandards: "Alignment with standards was not provided.",
          candidAssessment: "Candid assessment not available.",
        },
        badges: {
          severity: {
            critical: "Critical",
            high: "High",
            moderate: "Moderate",
          },
          priority: {
            critical: "Critical",
            important: "Important",
            helpful: "Helpful",
          },
          urgency: {
            immediate: "Immediate",
            high: "High",
            moderate: "Moderate",
            routine: "Routine",
          },
          confidence: {
            high: "High Confidence",
            moderate: "Moderate Confidence",
            low: "Low Confidence",
          },
        },
        likelihood: {
          unknown: "Unknown",
        },
        executiveSummary: {
          headerTitle: "Independent Second Opinion",
          labels: {
            overallConfidence: "Overall Confidence:",
            diagnosticCertainty: "Diagnostic Certainty:",
          },
          sections: {
            executiveSummaryTitle: "Executive Summary",
            keyTakeawaysTitle: "Key Takeaways",
            reportContainsTitle: "What This Report Contains",
            diagnosticReviewTitle: "Diagnostic Review",
            treatmentOptionsTitle: "Treatment Options",
            criticalIssuesTitle: "Critical Issues",
            actionableGuidanceTitle: "Actionable Guidance",
          },
          stats: {
            diagnosticTemplate:
              "{differentials} differential diagnoses, {tests} recommended tests",
            treatmentTemplate:
              "{alternatives} alternative treatments, {trials} clinical trial matches",
            criticalTemplate:
              "{redFlags} red flags identified, {gaps} gaps in care noted",
            actionableTemplate:
              "{questions} questions for oncologist, {actions} patient actions",
          },
          disclaimer: {
            title: "📋 This is an Independent Second Opinion",
            description:
              "This analysis provides a fresh, independent clinical perspective on your case. It is designed to help you ask better questions and make more informed decisions with your oncology team. Always discuss the contents of this report with your doctors before making treatment changes.",
          },
        },
        diagnosticReview: {
          assessment: {
            high: "High Certainty",
            moderate: "Moderate Certainty",
            needsVerification: "Needs Verification",
            unavailable: "Assessment unavailable",
          },
          titles: {
            certaintyAssessment: "Diagnostic Certainty Assessment",
            differentialDiagnoses: "Differential Diagnoses",
            recommendedTests: "Recommended Additional Tests",
            summary: "Diagnostic Assessment Summary",
          },
          labels: {
            assessment: "Assessment:",
            confidence: "Confidence Level:",
            explanation: "Explanation:",
            diagnosticDataQuality: "Diagnostic Data Quality:",
          },
          differentialDiagnoses: {
            calloutTitle: "Understanding Differential Diagnoses:",
            calloutDescription:
              "These are alternative conditions that could potentially explain your symptoms or findings. The likelihood indicates how probable each alternative is based on available data. Discuss these with your oncologist if you have concerns.",
            empty: "No alternative diagnoses identified",
            columns: {
              condition: "Condition",
              clinicalReasoning: "Clinical reasoning",
            },
          },
          recommendedTests: {
            calloutTitle: "Why Additional Tests Matter:",
            calloutDescription:
              "These tests could provide additional diagnostic certainty, guide treatment selection, or rule out alternative diagnoses. Tests are prioritized by urgency. Discuss with your oncologist which tests are appropriate for your situation.",
            empty: "No additional tests recommended at this time",
            columns: {
              test: "Test",
              whyItHelps: "Why it helps",
            },
          },
          summary: {
            goodTitle: "✓ Strong Diagnostic Foundation",
            goodDescription:
              "The diagnosis appears well-established with high certainty based on available data. No significant alternative diagnoses or additional testing gaps were identified.",
          },
        },
        treatmentOptions: {
          titles: {
            currentApproachAssessment: "Current Treatment Approach Assessment",
            alternativeOptions: "Alternative Treatment Options",
            clinicalTrials: "Clinical Trial Opportunities",
            emergingTherapies: "Emerging Therapies",
            summary: "Treatment Assessment Summary",
          },
          labels: {
            assessment: "Assessment:",
            alignmentWithStandards: "Alignment with Standards:",
            evidence: "Evidence:",
            rationale: "Rationale:",
            tradeoffs: "Tradeoffs:",
            relevantBiomarkers: "Relevant Biomarkers:",
            searchKeywords: "Search Keywords for ClinicalTrials.gov:",
          },
          alternativeOptions: {
            calloutTitle: "Understanding Treatment Alternatives:",
            calloutDescription:
              "These are evidence-based treatment options worth considering based on your specific case. Each includes the evidence level (strength of supporting data) and NCCN category where applicable. Discuss these alternatives with your oncologist to understand which might be appropriate for you.",
          },
          clinicalTrials: {
            calloutTitle: "How to Find Relevant Trials:",
            calloutBeforeLink: "Use the provided keywords to search",
            calloutAfterLink:
              "or discuss with your oncologist about trials that match your biomarker profile. Clinical trials can provide access to cutting-edge treatments not yet widely available.",
          },
          emergingTherapies: {
            calloutTitle: "About Emerging Therapies:",
            calloutDescription:
              "These are novel treatments currently in development that show promise for your condition. While not yet standard of care, they may become available through clinical trials or compassionate use programs. Discuss with your oncologist whether these might be relevant to your situation.",
          },
          summary: {
            goodTitle: "✓ Current Approach Appears Optimal",
            goodDescription:
              "Based on current evidence and your specific case, no significant alternative treatment options or clinical trial opportunities were identified that would clearly improve upon the current approach. This suggests the treatment plan is well-aligned with best practices.",
          },
        },
        actionPlan: {
          toasts: {
            copiedTitle: "Copied to clipboard",
            questionCopiedDescription: "Question copied",
            allCopiedDescription: "All questions copied",
          },
          clipboard: {
            headerTitle:
              "Questions for My Oncologist (from Second Opinion Report)",
            contextLabel: "Context:",
            priorityLabels: {
              critical: "CRITICAL",
              important: "IMPORTANT",
              helpful: "HELPFUL",
            },
          },
          questions: {
            title: "Questions for Your Oncologist",
            calloutTitle: "How to Use These Questions:",
            calloutDescription:
              "These questions are tailored to your specific situation and prioritized by clinical importance. Critical questions could affect treatment decisions immediately, while important questions clarify strategy and helpful questions improve understanding. Copy individual questions or the full list to bring to your next appointment.",
            copyAll: "Copy All Questions",
            whyThisMatters: "Why this matters:",
            copyQuestion: "Copy Question",
          },
          patientActions: {
            title: "Recommended Patient Actions",
            calloutTitle: "Taking Action:",
            calloutDescription:
              "These are concrete steps you can take to optimize your care. Actions are prioritized by urgency (Immediate = within days, High = within 1-2 weeks, Moderate = next appointment, Routine = long-term). Check off actions as you complete them.",
          },
          prep: {
            title: "Preparing for Your Next Appointment",
            tipsTitle: "Tips for a Productive Discussion:",
            items: {
              shareTitle: "Share this report:",
              shareDescription:
                "Bring a copy of this second opinion (or share digitally) with your oncologist before or during the appointment.",
              startTitle: "Start with critical questions:",
              startDescription:
                "Address high-priority questions first in case time runs short.",
              notesTitle: "Take notes:",
              notesDescription:
                "Write down (or record with permission) your doctor's responses to review later.",
              clarifyTitle: "Ask for clarification:",
              clarifyDescription:
                "If answers are unclear, ask your doctor to explain in simpler terms or provide additional resources.",
              timeTitle: "Request time to decide:",
              timeDescription:
                "If major treatment changes are discussed, it's okay to ask for time to think or get additional input.",
            },
          },
          whyLabel: "Why: ",
        },
        criticalIssues: {
          noIssues: {
            title: "Care Assessment",
            goodTitle: "✓ No Critical Issues Identified",
            goodDescription:
              "No significant red flags or critical gaps were identified in the current care approach. This suggests that care is being managed appropriately based on available information.",
          },
          redFlags: {
            title: "Red Flags",
            calloutTitle: "Understanding Red Flags:",
            calloutDescription:
              "These are concerning patterns or issues that warrant immediate attention. Red flags are prioritized by severity (Critical → High → Moderate). Discuss these findings with your oncologist as soon as possible.",
          },
          gaps: {
            title: "Gaps in Care",
            calloutTitle: "About Care Gaps:",
            calloutDescription:
              "These are elements of standard care that appear to be missing or incomplete based on available information. Gaps are prioritized by urgency (Immediate → High → Moderate → Routine). Addressing these gaps could improve outcomes or quality of care.",
            potentialImpactLabel: "Potential Impact:",
          },
          guidance: {
            title: "How to Address These Issues",
            recommendedNextSteps: "Recommended Next Steps:",
            steps: {
              reviewTitle: "Review with Your Oncologist:",
              reviewDescription:
                "Share this second opinion report with your care team. Ask them to address each red flag and gap identified.",
              prioritizeTitle: "Prioritize by Severity/Urgency:",
              prioritizeDescription:
                "Focus first on critical/immediate issues, then work through high-priority items.",
              documentTitle: "Document Responses:",
              documentDescription:
                "Keep notes on how your oncologist addresses each concern. If explanations are unclear, ask for clarification.",
              considerTitle: "Consider a Second Medical Opinion:",
              considerDescription:
                "If you have concerns about how issues are being addressed, you may want to consult another oncologist in person.",
            },
          },
        },
        candidAssessment: {
          title: "Candid Assessment",
          calloutTitle: "What This Section Provides:",
          calloutDescription:
            "This is a direct, honest assessment of your situation as if you were a family member of the oncologist providing this second opinion. It synthesizes all findings into practical, straightforward guidance about strengths in your current approach and areas of concern.",
          quickReference: {
            title: "Quick Reference: Where to Focus",
            items: {
              onlyOne: {
                title: "If you only have time to review one section:",
                prefix: "Start with the",
                suffix:
                  "tab to identify any red flags or gaps that need immediate attention.",
              },
              doctorVisit: {
                title: "If you're preparing for a doctor visit:",
                prefix: "Focus on the",
                suffix:
                  "tab, which contains prioritized questions and a copy-to-clipboard feature for easy preparation.",
              },
              treatmentOptions: {
                title: "If you want to explore treatment options:",
                prefix: "Review the",
                suffix:
                  "tab for evidence-based alternatives, clinical trials, and emerging therapies relevant to your case.",
              },
              diagnosisConcerns: {
                title: "If you have concerns about the diagnosis:",
                prefix: "Check the",
                suffix:
                  "tab for assessment of diagnostic certainty, differential diagnoses, and recommended additional tests.",
              },
            },
          },
          reminders: {
            title: "Important Reminders",
            disclaimerTitle:
              "This is a second opinion, not a replacement for your care team",
            disclaimerDescription:
              "This analysis is based on available documentation and standard clinical guidelines. Your oncologist has additional context about your case (performance status, comorbidities, personal preferences, logistical factors) that influences treatment decisions. Use this report as a tool for discussion, not as definitive medical advice.",
            nextSteps: "Next Steps:",
            items: {
              share: "Share this report with your oncologist and care team",
              discuss:
                "Discuss any discrepancies between this assessment and your current plan",
              ask: "Ask your doctor to address specific concerns or gaps identified",
              consider:
                "If you remain uncertain, consider an in-person second opinion with another oncologist",
              remember:
                "Remember: It's your right to understand your treatment and ask questions",
            },
          },
        },
      },
      credits: {
        reserveError:
          "Add credits to continue. We couldn't reserve credits for this request.",
        creditsRequiredTitle: "Credits Required",
        notEnoughCredits:
          "Not enough credits. Each analysis costs {credits} credits.",
        couldNotReserve:
          "We couldn't reserve credits for this request. Add credits and try again.",
        availableBalance: "{balance} credit{s} available",
        freeTrialRemaining:
          "{remaining} free credit{s_runs} left ({total} free credit{s_credits})",
        purchaseButton: "Purchase Credits",
      },
      form: {
        summaryToggleLabel: "Add a specific focus question (optional)",
        questionLabel: "Your specific question",
        counterTemplate: "{count} / 500 characters",
        placeholder:
          "e.g. Should we consider switching to combination therapy given the recent scan results?",
        helper:
          "This will be addressed in addition to the default clinical questions above.",
        refreshingHelper:
          "Refreshing your second opinion—typically 2–5 minutes.",
        submitLabel: "Request Second Opinion",
        submitQueuedLabel: "Queued",
        queuedHelper:
          "We'll send a notification once the report is ready (typically 2-5 minutes).",
      },
      list: {
        noOpinionYet: "No second opinion generated yet for this guideline.",
      },
      toasts: {
        queuedTitle: "Second opinion requested",
        queuedDescriptionTemplate: "{guideline} will refresh in a few minutes.",
        errorTitle: "Unable to queue second opinion",
        paymentRequired: "Add credits to request a second opinion.",
      },
      statuses: {
        queued: "Queued",
        processing: "Processing",
        completed: "Completed",
        failed: "Failed",
        unknown: "Unknown",
      },
      errors: {
        unknownIntent: "Invalid request.",
        missingGuideline: "Missing guideline selection.",
        serverConfiguration: "Server configuration error. Please try again.",
        unexpected: "Something went wrong. Please try again.",
      },
      jobs: {
        title: "Recent Second Opinion Jobs",
        description: "Processing history for the last 10 requests",
        columns: {
          guideline: "Guideline",
          status: "Status",
          attempts: "Attempts",
          queued: "Queued",
          completed: "Completed",
          error: "Error",
        },
      },
      progress: {
        title: "Second Opinion Analysis",
        stageLabel: "Stage progress",
        stageCounterTemplate: "{current}/{total}",
        progressAriaLabel: "Second opinion analysis progress",
        estimatedTime: "This typically takes 1-2 minutes.",
        takingLonger: "This is taking longer than usual. Please wait...",
        canLeave: "Still processing. You can safely leave this page.",
        retryAttemptTemplate: "Retry attempt {current} of {max}",
        unknownGuideline: "Guideline interpretation analysis",
        stages: {
          queued: {
            title: "Queued",
            description: "Your second opinion analysis will start shortly...",
          },
          loadingAnalysis: {
            title: "Loading Analysis",
            description:
              "Loading guideline interpretation analysis and patient context...",
          },
          generatingOpinion: {
            title: "Generating Opinion",
            description:
              "Analyzing care plan and generating independent clinical assessment...",
          },
          completed: {
            title: "Complete",
            description: "Your second opinion report is ready.",
          },
          failed: {
            title: "Failed",
            description: "Unable to complete analysis. Please try again.",
          },
        },
        errors: {
          generic:
            "Analysis failed. Please try again or contact support if this continues.",
        },
      },
    },
    marketplace: {
      breadcrumb: "Data marketplace",
      pageTitle: "Data contribution marketplace",
      pageDescriptionTemplate:
        "{name}, Polaris lets you opt into research on your terms. Review campaigns, control consent, and track payouts in one place.",
      nameFallback: "Patient",
      summaryCards: {
        earnings: {
          title: "Lifetime earnings",
          helper: "Total rewards from reconciled payouts across all campaigns.",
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
        descriptionFallback: "No description available.",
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
          empty: "No payment batches recorded yet.",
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
      toasts: {
        consent: {
          grantedTitle: "Consent granted",
          grantedDescription:
            "Polaris will include your anonymized data in the next export.",
          revokedTitle: "Consent revoked",
          revokedDescription: "Future exports will stop immediately.",
          updateFailedTitle: "Unable to update consent",
        },
        exports: {
          queuedTitle: "Export queued",
          queuedDescriptionTemplate: "Queued {count} records for export.",
          queuedDescriptionFallback:
            "Export job queued. Monitor below for completion.",
          failedTitle: "Failed to export data",
          queueNotConfigured: "Export queue is not configured.",
          sectionRequired: "Select at least one export section.",
          startFailed:
            "We couldn't start that export. Please try again shortly.",
        },
      },
      apiErrors: {
        campaignNotFound: "Campaign not found.",
        campaignNotAcceptingResponses:
          "This campaign is not currently accepting responses.",
        consentChangeNotConfirmed: "Unable to confirm consent change.",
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
              "Pending payouts move to submitted once the payments worker enqueues the batch. We notify you in the assistant home.",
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
      metaTitle: "Biomarker Tracking",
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
      assistantSummary: {
        emptyNoNumeric:
          "No numeric biomarker trends to display. Add a lab value with a number to see trends.",
        emptyNoReadings:
          "No biomarker readings captured yet. Add your first lab value so the assistant can surface trends and alerts.",
        dateLabelTemplate: " on {date}",
        flaggedOneTemplate:
          "Polaris flagged 1 biomarker. {biomarker} measured {value}{unit}{dateLabel}.",
        flaggedManyTemplate:
          "Polaris flagged {count} biomarkers. {biomarker} measured {value}{unit}{dateLabel}.",
        inRangeOneTemplate:
          "This biomarker is trending within range. Latest {biomarker} recorded {value}{unit}{dateLabel}.",
        inRangeManyTemplate:
          "All {count} numeric biomarkers are trending within range. Latest {biomarker} recorded {value}{unit}{dateLabel}.",
      },
      statusLegend:
        "Status compares the latest value to the reference range. Red means outside range.",
      status: {
        noRange: "No Range Set",
        noRangeHelper: "Reference range not provided",
        above: "Above range",
        aboveHelper: "Target ≤ {max}",
        below: "Below range",
        belowHelper: "Target ≥ {min}",
        within: "Within range",
        withinHelper: "On target",
        qualitative: "Qualitative",
        qualitativeHelper: "Non-numeric result",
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
      categories: {
        trendable: {
          title: "Tumor markers & labs",
          description:
            "Numeric values we can trend over time against a reference range.",
        },
        molecular: {
          title: "Molecular & genomic findings",
          description:
            "Qualitative findings such as mutations, fusions, or IHC markers.",
        },
        other: {
          title: "Other biomarkers",
          description: "Readings that don’t fit the categories above.",
        },
      },
      historyDialog: {
        titleTemplate: "{biomarker} History",
        descriptionTemplate: "Viewing {count} readings over time",
        empty: "No data available",
        close: "Close",
      },
    },

    settings: {
      menu: {
        account: "Account",
        credits: "Credits",
        appearance: "Appearance",
        language: "Language",
        connections: "Connections",
        notifications: "Notifications",
        email: "Email",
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
          deleteDialog: {
            title: "Final confirmation",
            descriptionTemplate:
              "This action cannot be undone. To confirm, please enter the email address {email}.",
            placeholderTemplate: "Type {email} to confirm",
          },
          errors: {
            invalidFormData: "Invalid form data.",
            adminAccountCannotDelete: "Admin account cannot be deleted.",
            accountDeleted: "Account deleted.",
            noAvatarToDelete: "No avatar to delete.",
            avatarDeleted: "Avatar deleted.",
            avatarUpdated: "Avatar updated.",
            invalidIntent: "Invalid intent.",
            unexpectedError: "An unexpected error occurred.",
          },
        },
        credits: {
          title: "Credits",
          description: "View your balance, add credits, and see recent usage.",
          addCredits: {
            title: "Add credits",
            description: "Checkout is processed securely with {provider}.",
            helper:
              "Credits never expire and can be used for AI-powered analyses.",
            cta: "Add credits with Stripe",
          },
          history: {
            title: "Recent transactions",
            description: "Your last 10 credit updates.",
            empty: "No transactions recorded yet.",
            headers: {
              date: "Date",
              type: "Type",
              description: "Description",
              amount: "Amount",
            },
          },
        },
        appearance: {
          title: "Appearance",
          description:
            "Customize the appearance of the app. Automatically switch between day and night themes.",
        },
        language: {
          title: "Language",
          description:
            "Set your preferred language for AI-generated content and summaries.",
          hint: "This setting determines the language for AI-generated content and summaries.",
          save: "Save preference",
          saving: "Saving...",
          toasts: {
            invalidSelection: "Invalid language selection.",
            updated: "Language preference updated.",
          },
        },
        connections: {
          title: "Connections",
          description:
            "You can connect your account to third-party services below.",
          status: {
            connectedOnTemplate: "Connected on {date}",
            notConnected: "Not connected",
          },
          actions: {
            connect: "Connect",
            disconnect: "Disconnect",
            connecting: "Connecting...",
            disconnecting: "Disconnecting...",
          },
          toasts: {
            connectFailed: "Failed to connect.",
            disconnectFailed: "Failed to disconnect.",
          },
        },
        notifications: {
          title: "Notifications",
          description:
            "Choose how Polaris should remind you about care updates.",
          toasts: {
            unsupportedAction: "Unsupported action",
            channelsRequired: "Select at least one delivery channel.",
            updateFailed: "Unable to update reminder preferences.",
            updated: "Reminder preferences updated.",
          },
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
            table: {
              headers: {
                scheduled: "Scheduled",
                channel: "Channel",
                status: "Status",
                sent: "Sent",
              },
              statuses: {
                sent: "Sent",
                failed: "Failed",
                pending: "Pending",
              },
              notAvailable: "—",
            },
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
                description: "Email notification activity over the last 7 days",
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
          unsavedChanges: "You have unsaved changes",
          toasts: {
            saveSuccess: "Notification preferences updated successfully.",
            saveError: "Failed to update preferences.",
          },
          enableLabel: "Enable Email Notifications",
          enableDescription: "Receive email notifications from Polaris",
          enableDescriptionTemplate: "Receive email notifications at {email}",
          frequencyLabel: "Notification Frequency",
          frequencyHelp: "Choose how often you want to receive notifications",
          digestTimeLabel: "Digest Time",
          digestTimeHelp: "What time would you like to receive your digest?",
          categoriesLabel: "Notification Categories",
          categoriesDescription:
            "Choose which types of notifications you want to receive.",
          testEmail: {
            button: "Test Email",
            sendingLabel: "Sending...",
            firstNameFallback: "Test User",
            successToast: "Test email sent successfully.",
            errorToast: "Failed to send test email.",
          },
          frequencyOptions: {
            instant: "Immediate",
            daily: "Daily",
            weekly: "Weekly",
            never: "Never",
          },
          categories: {
            appointments: {
              name: "Appointments",
              description: "Receive notifications about upcoming appointments",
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
              description: "Important system updates and account notifications",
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
          dialog: {
            trigger: "Change Password",
            title: "Change Password",
            description:
              "Make changes to your password here. You can change your password and set a new password.",
            fields: {
              currentPassword: "Current Password",
              newPassword: "New Password",
              confirmNewPassword: "Confirm New Password",
            },
            actions: {
              save: "Save changes",
              saving: "Saving...",
            },
            toasts: {
              success: "Password changed successfully! Other sessions revoked.",
              error: "An unexpected error occurred.",
            },
          },
        },
        sessions: {
          title: "Sessions",
          description:
            "If necessary, you can sign out of all other browser sessions. Some of your recent sessions are listed below, but this list may not be complete. If you think your account has been compromised, you should also update your password.",
          errorLoading: "Error loading sessions.",
          refresh: "Refresh",
          empty: "No sessions found.",
          toastSuccess: "Other sessions signed out successfully.",
          toastError: "An unexpected error occurred.",
          revoke: {
            trigger: "Sign out of other sessions",
            title: "Are you sure?",
            description:
              "Are you sure you want to sign out of other sessions? This will sign you out of all sessions except the current one.",
            cancel: "Cancel",
            confirm: "Sign out",
            confirming: "Signing out...",
          },
          labels: {
            currentDevice: "Current device",
            ipAddress: "IP Address: {address}",
            unknownIp: "unknown",
            lastActive: "Last active: {timestamp}",
          },
        },
      },
    },
    support: {
      taskBoard: {
        addTask: "Add task",
        addTaskDisabled: "Only managers can add new tasks.",
        adding: "Adding...",
        add: "Add task",
        addPlaceholder: "Add to {column}",
        viewDetails: "View details",
        moveUp: "Move up",
        moveDown: "Move down",
        toPreviousColumn: "To previous column",
        toNextColumn: "To next column",
        dragHandleDescription: "Drag handle",
        caregiver: "Support Team Member",
        unassigned: "Unassigned",
        noDueDate: "No due date",
        due: "Due {date}",
        empty: {
          manage: "No tasks yet. Add one to keep work visible.",
          view: "No tasks in this lane.",
        },
        reorderAriaLabel: "Reorder task {title}",
        normal: "Normal",
        priority: {
          low: "Low",
          normal: "Normal",
          high: "High",
          urgent: "Urgent",
        },
        keyboardInstructions: {
          grab: "Focus the drag handle and press Enter or Space to grab this task, then use the arrow keys to move it. Press Escape to cancel.",
          grabbed:
            "Task grabbed. Use arrow keys to move within the column or across columns. Press Enter to drop or Escape to cancel.",
        },
        form: {
          title: "Task details",
          currentlyIn: "Currently in {column}",
          titleLabel: "Title",
          priorityLabel: "Priority",
          dueDateLabel: "Due date",
          descriptionLabel: "Description",
          selectPriorityPlaceholder: "Select priority",
          saveChanges: "Save changes",
          saving: "Saving…",
          saveDueDate: "Save due date",
          savingDueDate: "Saving…",
          clearDueDate: "Clear date",
          descriptionPlaceholder:
            "Add more context or next steps for this task.",
        },
        lanes: {
          tasks: "Tasks",
          todo: "To Do",
          inProgress: "In Progress",
          review: "Review",
          done: "Done",
          notSet: "Not set",
        },
        laneDescriptions: {
          todo: "New or unassigned support work.",
          inProgress: "Care team members are actively working on these tasks.",
          done: "Recently completed efforts and follow-ups.",
        },
        summary: {
          lane: "Lane",
          assignee: "Assignee",
          dueDate: "Due date",
          priority: "Priority",
          notSet: "Not set",
        },
        activity: {
          title: "Activity History",
          loading: "Loading activity...",
          empty: "No activity recorded yet.",
        },
        assignSelf: "Assign to me",
        clearAssignee: "Clear assignee",
        readOnly: {
          titleLabel: "Title",
          descriptionLabel: "Description",
          noDetails: "No additional details yet.",
          notice:
            "You can view this task but only support team members with manage access can edit it.",
        },
        errors: {
          "patient-id-required": "Patient ID is required.",
          "permission-denied": "You do not have permission to manage tasks.",
          "title-required": "Task title is required.",
          "invalid-column": "Invalid column.",
          "invalid-due-date": "Invalid due date.",
          "invalid-assignment": "Invalid assignment change.",
          "task-id-required": "Task ID is required.",
          "invalid-description": "Invalid description.",
          "invalid-priority": "Invalid priority.",
          "no-changes": "No changes submitted.",
          "unsupported-action": "Unsupported action.",
        },
        relativeFallback: "soon",
      },
    },
  },
};
