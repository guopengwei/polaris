import { legalDocuments } from "../legal-documents";
import type { TranslationDictionary } from "../types";

export const fr: TranslationDictionary = {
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
    assistant: {
      breadcrumb: "Assistant",
      heroTitle: "Espace de travail de l’assistant IA",
      heroDescription:
        "Poursuivez vos conversations, utilisez des suggestions rapides et recevez des réponses IA en temps réel adaptées à votre situation.",
      sidebar: {
        title: "Conversations",
        description:
          "Revenez sur un échange précédent ou démarrez une nouvelle conversation.",
        newChatAria: "Démarrer un nouveau chat",
        empty:
          "Aucune conversation pour le moment. Lancez un nouveau chat pour commencer votre parcours avec l’IA.",
      },
      header: {
        newConversation: "Nouvelle conversation",
        updatedAgo: "Mis à jour il y a {distance}",
        readyFirstMessage: "Prêt à recevoir votre premier message",
        messagesCount: "{count} messages",
      },
      input: {
        placeholder:
          "Demandez des résumés, des prochaines étapes ou un suivi à l’assistant…",
      },
      toasts: {
        sendFailed: "Échec de l’envoi du message. Veuillez réessayer.",
        selectConversation:
          "Sélectionnez une conversation avant d’envoyer un message.",
        waitStreaming:
          "Merci d’attendre la fin de la réponse en cours avant de continuer.",
      },
      stats: {
        online: "En ligne & disponible",
        idle: "Inactif",
        prompts: "Prompts",
        responses: "Réponses",
        thisWeek: "cette semaine",
        flagged: "Signalés",
        biomarkers: "biomarqueurs",
        latestDoc: "Dernier document :",
        untitled: "Sans titre",
        nextEvent: "Prochain événement :",
        onDate: "le",
      },
      empty: {
        title: "Commencez votre conversation",
        description:
          "Posez des questions sur vos documents, préparez vos prochains rendez-vous ou demandez des résumés prêts à partager avec votre entourage. Votre assistant IA est là pour vous accompagner à chaque étape.",
        features: {
          documentAnalysis: "Analyse de documents",
          visitPreparation: "Préparation de visite",
          healthSummaries: "Résumés de santé",
          biomarkerInsights: "Analyses de biomarqueurs",
        },
      },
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
  legal: {
    documents: legalDocuments.fr,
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
    avatarAlt: "Avatar utilisateur",
  },
  admin: {
    nav: {
      dashboard: "Tableau de bord",
      users: "Utilisateurs",
      patients: "Patients",
      systemSettings: "Paramètres système",
      roles: "Rôles",
      permissions: "Permissions",
      settings: "Paramètres",
      cache: "Gestion du cache",
    },
    userMenu: {
      accountSettings: "Paramètres du compte",
      logout: "Se déconnecter",
      avatarAlt: "Avatar utilisateur",
    },
    dashboard: {
      metaTitle: "Tableau de bord",
      breadcrumb: "Tableau de bord",
      greetingTemplate: "👋 Bonjour, {name}",
      description:
        "Surveillez les opérations du marketplace, les campagnes, les exports et les paiements.",
      metrics: {
        totalCampaigns: {
          title: "Total des campagnes",
          helper: "Programmes du marketplace suivis",
        },
        activeConsents: {
          title: "Consents actifs",
          helper: "Approbations patient par campagne",
        },
        pendingExports: {
          title: "Exports en attente",
          helper: "Tâches en file ou en cours",
        },
        pendingPayouts: {
          title: "Paiements en attente",
          helper: "Écritures en attente de traitement",
        },
      },
      campaignManagement: {
        title: "Gestion des campagnes",
        description:
          "Vérifiez l'état, la santé des consentements et déclenchez les paiements par campagne.",
        headers: {
          campaign: "Campagne",
          reward: "Récompense",
          consents: "Consents",
          pending: "En attente",
          lastExport: "Dernier export",
          status: "Statut",
          actions: "Actions",
        },
        rewardTypeFallback: "carte cadeau",
        consentsActive: "actifs",
        consentsRevoked: "révoqués",
        pendingExportsLabel: "Exports",
        pendingRewardsLabel: "Récompenses",
        lastExportEmpty: "Aucun export",
        statusSelectLabel: "Sélectionner le statut de campagne",
        queuePayouts: {
          idle: "Mettre en file les paiements",
          pending: "Mise en file…",
        },
      },
      recentConsents: {
        title: "Consents récents",
        description:
          "Passez en revue les approbations patient et lancez des exports manuels.",
        headers: {
          patient: "Patient",
          campaign: "Campagne",
          status: "Statut",
          updated: "Mis à jour",
          export: "Exporter",
        },
        statusActive: "Actif",
        statusRevoked: "Révoqué",
        patientUnknown: "Inconnu",
        emailUnknown: "Pas d'email",
        exportButtons: {
          idle: "Demander export",
          pending: "Demande…",
        },
      },
      audit: {
        title: "Activité d'audit",
        description: "Derniers événements du marketplace",
        realtime: "Temps réel",
        empty: "Aucune entrée d'audit pour le moment.",
        actorSystem: "Système",
        viewFullLog: "Voir le journal complet",
      },
      exportJobs: {
        title: "Tâches d'export",
        description: "Exports de campagne en file ou en cours",
        empty: "Aucune tâche d'export trouvée.",
        requestedByTemplate: "Demandé par {name}",
        created: "Créé",
        completed: "Terminé",
        notAvailable: "—",
      },
      paymentBatches: {
        title: "Lots de paiement",
        description: "Soumissions de paiement récentes",
        empty: "Aucun lot de paiement créé.",
        batchLabelTemplate: "Lot {id}",
        itemCountTemplate: "{count} éléments",
        submitted: "Soumis",
        notes: "Notes",
        noNotes: "—",
      },
      toasts: {
        statusUpdated: "Statut de campagne mis à jour",
        statusUpdateFailed: "Impossible de mettre à jour le statut",
        payoutQueued: "Lot de paiement mis en file",
        payoutQueueFailed: "Impossible de mettre en file le paiement",
        exportRequested: "Demande d'export envoyée",
        exportRequestFailed: "Impossible de demander l'export",
      },
    },
  },
  supportWorkspace: {
    assistant: {
      bannerTitle: "Conversations de l'assistant IA (lecture seule)",
      bannerDescription:
        "Vous consultez l'historique de conversation de l'assistant du patient. L'équipe de soutien ne peut pas envoyer de messages en son nom.",
      cardTitle: "Assistant IA",
      cardDescription:
        "Consultez les conversations du patient avec l'assistant.",
      empty:
        "Le patient n'a pas encore commencé de conversations avec l'assistant.",
      sidebarTitle: "Conversations",
      threadFallbackTitle: "Conversation sans titre",
      startedTemplate: "Commencé {distance}",
      selectThread: "Sélectionnez une conversation pour voir les messages",
      noMessages: "Aucun message dans cette conversation.",
      readOnlyNote:
        "Vue en lecture seule. L'équipe de soutien ne peut pas envoyer de messages dans ce fil.",
    },
    messages: {
      noThreadTitle: "Fil de messages",
      noThreadDescription:
        "Aucun fil n'existe avec ce patient. Il sera créé lorsque vous enverrez votre premier message.",
      conversationTitleTemplate: "Conversation avec {name}",
      unreadBadgeTemplate: "{count} non lus",
      emptyState: "Aucun message. Commencez la conversation ci-dessous.",
      senderLabels: {
        patient: "Patient",
        you: "Vous",
      },
      statusLabels: {
        read: "Lu",
        sent: "Envoyé",
      },
      selectThreadPrompt: "Choisissez une conversation pour voir les messages",
      quickRepliesLabel: "Réponses rapides :",
      quickRepliesPlaceholder: "Sélectionner un modèle",
      textareaPlaceholder: "Tapez votre message...",
      send: "Envoyer",
      sending: "Envoi...",
      cannedResponses: {
        followUp: {
          label: "Suivi requis",
          content:
            "Bonjour, j'ai remarqué qu'un suivi est nécessaire. Pouvez-vous donner plus de détails ?",
        },
        documentsReviewed: {
          label: "Documents examinés",
          content:
            "J'ai examiné vos documents et tout semble correct. Dites-moi si vous avez des questions.",
        },
        appointmentReminder: {
          label: "Rappel de rendez-vous",
          content:
            "Petit rappel pour votre prochain rendez-vous. Merci de confirmer votre disponibilité.",
        },
        thankYou: {
          label: "Merci",
          content:
            "Merci d'avoir partagé ces informations. Je les examinerai et reviendrai vers vous bientôt.",
        },
      },
      formatRelativeFallbacks: {
        unknown: "inconnu",
        recently: "récemment",
      },
      threadStartedTemplate: "Commencé {distance}",
      noConversationSelected:
        "Sélectionnez une conversation pour voir les messages",
    },
  },
  dashboard: {
    title: "Tableau de bord",
    uploadDocument: "Télécharger un document",
    reviewTimeline: "Consulter la chronologie",
    inviteSupportTeam: "Inviter un membre de l'équipe de soutien",
    getSecondOpinion: "Deuxième avis",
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
      pendingReviews: "Tâches à venir",
      document: "document",
      documents: "documents",
      upcomingEvents: "Événements à venir",
      none: "Aucun",
      assistantStatus: "Statut de l'analyse des lignes directrices",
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
      symptom: "Symptôme :",
      unableToLoadDashboard: "Impossible de charger le tableau de bord",
      unableToLoadDashboardDescription:
        "Veuillez actualiser la page ou réessayer dans quelques instants.",
      workflowIllustrations: {
        title: "Votre parcours Polaris",
        description:
          "Transformez vos dossiers médicaux bruts en une chronologie structurée, un tableau de bord des biomarqueurs et des recommandations cliniques claires en trois étapes.",
        cta: "Commencer",
        steps: {
          uploadRecords: {
            title: "Téléchargez vos dossiers",
            description:
              "Déposez imagerie, notes et comptes rendus de laboratoire. Polaris structure chaque page et extrait automatiquement biomarqueurs, médicaments et contexte de visite.",
            badge: "Documents",
          },
          seeTimeline: {
            title: "Visualisez votre chronologie",
            description:
              "Chaque document alimente la chronologie Polaris, met en avant les jalons et les biomarqueurs pour suivre les tendances sans tableur.",
            badge: "Chronologie",
          },
          reviewGuidelines: {
            title: "Consultez les recommandations",
            description:
              "Un guide complet façon NCCN/ESMO synthétise ce qui s’applique à vous, souligne les examens manquants et vous prépare à des échanges éclairés.",
            badge: "Recommandations",
          },
        },
        advanced: {
          title: "Outils avancés",
          badge: "Fonctionnalités Pro",
          description:
            "Coprogrammes pour des recherches approfondies et la planification des soins.",
          tools: {
            secondOpinion: {
              title: "Brief de seconde opinion",
              description:
                "Assemblez votre dossier Polaris dans un résumé prêt pour le clinicien qui met en avant biomarqueurs clés, questions et suivis suggérés.",
              tag: "Revue de soins",
              highlights: [
                "Synthèses de visite",
                "Questions pour spécialistes",
              ],
            },
            deepSearch: {
              title: "Espace de travail Deep Search",
              description:
                "Posez des questions complexes sur vos documents, les recherches récentes et les jeux de référence—Polaris cite chaque réponse fournie.",
              tag: "Recherche",
              highlights: ["Réponses multi-documents", "Insights enregistrés"],
            },
            trialMatching: {
              title: "Appariement d’essais",
              description:
                "Analysez instantanément les essais de médecine de précision qui correspondent à vos biomarqueurs, diagnostic, région et ligne de traitement.",
              tag: "Nouvelles options",
              highlights: ["Filtres d’éligibilité", "Suivi en un clic"],
            },
          },
        },
      },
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
        messages: {
          invalidTypeTemplate: "{file} n'est pas un type de fichier accepté.",
          tooLargeTemplate: "{file} dépasse la limite de {size} Mo.",
          successTemplate: "{file} a été téléversé avec succès.",
          unexpectedResponse: "Réponse du serveur inattendue.",
          uploadFailed: "Échec du téléversement. Veuillez réessayer.",
          unreachable: "Impossible de joindre le serveur.",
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
        notProcessed: "Ce document n'a pas encore été traité par l'assistant.",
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
      list: {
        error: {
          title: "Un problème est survenu lors du chargement de vos documents.",
          retryLabel: "Réessayer",
        },
        filters: {
          all: "Tous",
          pending: "En attente",
          processing: "En cours",
          manual_review: "Revue manuelle",
          ready: "Prêts",
          failed: "Échoués",
          archived: "Archivés",
        },
        table: {
          document: "Document",
          status: "Statut",
          priority: "Priorité",
          uploaded: "Date de dépôt",
          queueStatus: "Statut de la file",
          summary: "Résumé",
          aiStatus: "Statut IA",
          queueStatusNoJobs: "Aucune tâche en attente",
          queueStatusWaitingTemplate: "En attente d'analyse depuis {time}",
          queueStatusNotAvailable: "n/d",
          summaryAwaiting: "En attente du résumé IA",
          aiInsight: "Insight IA",
          documentUntitled: "Document sans titre",
          documentUnknownType: "Type inconnu",
          mobileViewDetails: "Voir les détails",
          mobileDownload: "Télécharger",
          mobileShowingTemplate: "Affichage de {count} document(s)",
        },
        empty: {
          message:
            "Aucun document ne correspond au filtre actuel. Essayez une autre sélection de statut.",
        },
        rowActions: {
          ariaLabel: "Ouvrir les actions du document",
          viewDetails: "Voir les détails",
          downloadOriginal: "Télécharger l'original",
          delete: "Supprimer",
          confirmTitle: "Supprimer le document ?",
          confirmDescription:
            "Cette action supprimera le document et toutes les données associées, y compris les événements de la chronologie, les biomarqueurs, les insights IA, les annotations et les résumés mis en cache. Cette action est irréversible.",
          confirmCancel: "Annuler",
          confirmDelete: "Supprimer",
          confirmDeleting: "Suppression…",
          toastDeleted: "Document supprimé.",
        },
      },
    },
    assistant: {
      breadcrumb: "Assistant",
      heroTitle: "Espace de travail de l’assistant IA",
      heroDescription:
        "Poursuivez vos conversations, utilisez des suggestions rapides et recevez des réponses IA en temps réel adaptées à votre situation.",
      sidebar: {
        title: "Conversations",
        description:
          "Revenez sur un échange précédent ou démarrez une nouvelle conversation.",
        newChatAria: "Démarrer un nouveau chat",
        empty:
          "Aucune conversation pour le moment. Lancez un nouveau chat pour commencer votre parcours avec l’IA.",
      },
      header: {
        newConversation: "Nouvelle conversation",
        updatedAgo: "Mis à jour il y a {distance}",
        readyFirstMessage: "Prêt à recevoir votre premier message",
        messagesCount: "{count} messages",
      },
      input: {
        placeholder:
          "Demandez des résumés, des prochaines étapes ou un suivi à l’assistant…",
      },
      toasts: {
        sendFailed: "Échec de l’envoi du message. Veuillez réessayer.",
        selectConversation:
          "Sélectionnez une conversation avant d’envoyer un message.",
        waitStreaming:
          "Merci d’attendre la fin de la réponse en cours avant de continuer.",
      },
      stats: {
        online: "En ligne & disponible",
        idle: "Inactif",
        prompts: "Prompts",
        responses: "Réponses",
        thisWeek: "cette semaine",
        flagged: "Signalés",
        biomarkers: "biomarqueurs",
        latestDoc: "Dernier document :",
        untitled: "Sans titre",
        nextEvent: "Prochain événement :",
        onDate: "le",
      },
      empty: {
        title: "Commencez votre conversation",
        description:
          "Posez des questions sur vos documents, préparez vos prochains rendez-vous ou demandez des résumés prêts à partager avec votre entourage. Votre assistant IA est là pour vous accompagner à chaque étape.",
        features: {
          documentAnalysis: "Analyse de documents",
          visitPreparation: "Préparation de visite",
          healthSummaries: "Résumés de santé",
          biomarkerInsights: "Analyses de biomarqueurs",
        },
      },
    },
    messages: {
      breadcrumb: "Messages",
      pageTitle: "Messagerie sécurisée",
      pageDescriptionPatient:
        "Communiquez en toute sécurité avec votre équipe de soutien.",
      pageDescriptionCaregiver:
        "Communiquez en toute sécurité avec vos patients.",
      threadsTitle: "Conversations",
      emptyThreads: {
        title: "Aucune conversation pour le moment",
        descriptionPatient:
          "Commencez par inviter un membre de votre équipe de soutien dans votre cercle de soins.",
        descriptionCaregiver:
          "Attendez qu’un patient vous invite dans son équipe de soutien.",
      },
      selectThread: {
        title: "Sélectionnez une conversation",
        description:
          "Choisissez une conversation dans la liste pour afficher les messages.",
      },
      threadItem: {
        noMessages: "Aucun message pour le moment",
      },
      input: {
        label: "Saisissez votre message",
        placeholder: "Écrivez votre message… (Cmd/Ctrl + Entrée pour envoyer)",
        shortcutHint: "Appuyez sur Cmd/Ctrl + Entrée pour envoyer",
        sendAria: "Envoyer le message",
      },
      toasts: {
        sent: "Message envoyé",
        sentLive: "Message envoyé avec succès",
        sendFailed: "Échec de l’envoi du message",
      },
    },
    caregivers: {
      breadcrumb: "Équipe de soutien",
      pageTitle: "Mon équipe de soutien",
      pageDescriptionTemplate:
        "{name}, invitez des membres de votre famille ou des amis à accéder à vos données de santé en toute sécurité. Vous gardez le contrôle sur ce qu’ils voient et pouvez retirer l’accès à tout moment.",
      invite: {
        title: "Inviter un membre de l’équipe de soutien",
        description:
          "Envoyez une invitation par e-mail. La personne devra créer un compte ou se connecter pour l’accepter.",
        form: {
          emailLabel: "Email",
          emailPlaceholder: "support@example.com",
          relationshipLabel: "Lien (facultatif)",
          relationshipPlaceholder: "Maman, conjoint, ami…",
          sendButton: "Envoyer l’invitation",
        },
      },
      empty: {
        title: "Aucun membre dans l’équipe de soutien",
        description:
          "Invitez une personne de confiance à vous aider en partageant vos données de santé en toute sécurité.",
      },
      active: {
        title: "Équipe de soutien active ({count})",
        description:
          "Ces membres ont accepté et peuvent accéder à vos données.",
      },
      pending: {
        title: "Invitations en attente ({count})",
        description: "En attente que ces personnes acceptent leur invitation.",
      },
      revoked: {
        title: "Accès retiré ({count})",
        description: "Ces personnes n’ont plus accès à vos données.",
      },
      card: {
        access: {
          canEditTitle: "Peut modifier les données",
          canEditDescription:
            "Cette personne peut ajouter ou modifier vos données.",
          viewOnlyTitle: "Accès en lecture seule",
          viewOnlyDescription:
            "Cette personne peut consulter les mises à jour mais ne peut pas les modifier.",
          editToggleLabel: "Droits de modification",
          editToggleAriaEnable:
            "Activer les droits de modification pour {name}",
          editToggleAriaDisable:
            "Désactiver les droits de modification pour {name}",
        },
        meta: {
          invited: "Invité le {time}",
          accepted: "Accepté le {time}",
          revoked: "Accès retiré le {time}",
        },
        revokeButton: "Retirer l’accès",
        sendingInvitation: "Envoi de l’invitation…",
        pending: "en attente",
        status: {
          pending: "En attente",
          accepted: "Accepté",
          revoked: "Retiré",
        },
      },
      toasts: {
        inviteSent: "Invitation envoyée",
        accessRevoked: "Accès retiré",
        permissionsUpdated: "Autorisations de l’équipe de soutien mises à jour",
      },
    },
    patients: {
      breadcrumb: "Mes patients",
      pageTitle: "Mes patients",
      pageDescriptionTemplate:
        "{name}, vous avez un accès sécurisé aux données de santé des patients qui vous ont invité. Vous pouvez consulter leurs dossiers et échanger par messagerie sécurisée.",
      empty: {
        title: "Aucun patient pour le moment",
        description:
          "Attendez qu’un patient vous invite dans son équipe de soutien. Une fois l’invitation acceptée, il apparaîtra ici.",
      },
      active: {
        title: "Patients actifs ({count})",
        description:
          "Vous avez accès aux données de santé et à la messagerie de ces patients.",
      },
      pending: {
        title: "Invitations en attente ({count})",
        description:
          "Ces patients vous ont invité, mais vous n’avez pas encore accepté.",
      },
      card: {
        relationshipPrefix: "Lien : {relationship}",
        status: {
          pending: "En attente",
          accepted: "Accepté",
          revoked: "Retiré",
        },
        meta: { invited: "Invité le {time}", accepted: "Accepté le {time}" },
        actions: {
          message: "Envoyer un message",
          acceptInvitation: "Accepter l’invitation",
        },
        pending: "en attente",
      },
    },
    timeline: {
      breadcrumb: "Chronologie",
      pageTitle: "Votre chronologie de santé",
      pageDescription:
        "Chaque document traité devient automatiquement un jalon daté. Filtrez, exportez ou ajoutez vos propres événements lorsque vous avez besoin de plus de détails.",
      dateRange: {
        all: "Toute la période",
        last3m: "3 derniers mois",
        last6m: "6 derniers mois",
        last1y: "Dernière année",
      },
      dateAgo: {
        today: "Aujourd’hui",
        daysAgoTemplate: "il y a {count} jours",
      },
      moreEventsTemplate: "+{count} événements supplémentaires",
      eventTypes: {
        milestone: "Jalon",
        document: "Document",
        biomarker: "Biomarqueur",
        appointment: "Rendez-vous",
        treatment: "Traitement",
        alert: "Alerte",
        medication: "Médicament",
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
        label: "Filtrer les événements de la chronologie",
        placeholder: "Filtrer par type d’événement",
        allEvents: "Tous les événements",
      },
      views: { enhanced: "Vue enrichie", classic: "Vue classique" },
      showingCount: "Affichage de {filtered} événements sur {total}.",
      actions: {
        print: "Imprimer la chronologie",
        exportCsv: "Exporter en CSV",
      },
      empty:
        "Aucun événement ne correspond à ce filtre. Polaris ajoutera automatiquement de nouvelles entrées dès que de nouveaux documents seront traités.",
      group: { unscheduled: "Non planifié" },
      event: { sourceLinked: "Source : document lié" },
      csv: {
        headers: {
          date: "Date",
          type: "Type",
          title: "Titre",
          description: "Description",
          documentId: "ID du document",
          status: "Statut",
        },
      },
    },
    selfReports: {
      breadcrumb: "Auto-rapports",
      pageTitle: "Notes auto-rapportées",
      pageDescription:
        "Symptômes quotidiens, état de bien-être et notes saisies par le patient.",
      filter: {
        label: "Filtrer les auto-rapports",
        placeholder: "Filtrer par catégorie",
        all: "Toutes les catégories",
      },
      empty:
        "Aucun auto-rapport ne correspond à ce filtre. Ajoutez une nouvelle note pour que l’assistant suive votre évolution.",
      list: {
        symptom: "Symptôme : {value}",
        severity: "Intensité : {value}",
      },
      dialog: {
        trigger: "Ajouter une note",
        title: "Ajouter un auto-rapport",
        description:
          "Enregistrez une mise à jour rapide pour que l’assistant et votre équipe de soins puissent suivre les tendances entre les rendez-vous.",
        form: {
          categoryLabel: "Catégorie",
          categoryPlaceholder: "ex. symptôme, humeur",
          categorySuggestionsLabel: "Catégories suggérées",
          categorySuggestions: {
            symptom: "Symptôme",
            mood: "Humeur",
            medication: "Médicament",
            treatment: "Traitement",
            sleep: "Sommeil",
            energy: "Énergie",
          },
          recordedLabel: "Enregistré le",
          symptomLabel: "Symptôme (facultatif)",
          symptomPlaceholder: "Qu’est-ce qui a changé ?",
          severityLabel: "Intensité",
          severityPlaceholder: "Sélectionner l’intensité",
          notesLabel: "Notes",
          notesPlaceholder:
            "Partagez ce que vous avez remarqué, ce que vous ressentez ou tout élément important.",
          saveButton: "Enregistrer la note",
          saving: "Enregistrement…",
          cancel: "Annuler",
        },
      },
      toasts: {
        saved: "Auto-rapport enregistré.",
        saveError:
          "Nous n’avons pas pu enregistrer cette note. Veuillez réessayer.",
        invalid: "Vérifiez les champs indiqués puis réessayez.",
      },
    },
    trials: {
      breadcrumb: "Essais cliniques",
      pageTitle: "Découverte d’essais cliniques",
      pageDescriptionTemplate:
        "{name}, ces correspondances combinent les recommandations de Polaris avec une recherche approfondie. Parcourez les critères d’éligibilité, appliquez des filtres et créez un résumé à partager en toute confiance.",
      matching: {
        title: "Moteur d’appariement des essais",
        statusLabels: {
          pending: "En attente",
          queued: "En file",
          processing: "En cours",
          completed: "Terminé",
          failed: "Échec",
          idle: "Appariement non démarré",
        },
        descriptions: {
          recently: "récemment",
          completed: "Dernière exécution terminée {time}.",
          failed: "La dernière tentative {time} a échoué.",
          failedWithError: "La dernière tentative {time} a échoué : {error}",
          processing:
            "Appariement en cours — cela peut prendre quelques minutes.",
          queued:
            "En attente dans la file pour lancer la demande d’appariement la plus récente.",
          idle: "Lancez l’appariement d’essais pour générer des recommandations.",
        },
        matches: {
          singular: "{count} essai enregistré lors de la dernière exécution.",
          plural: "{count} essais enregistrés lors de la dernière exécution.",
          none: "Aucun essai enregistré pour le moment.",
        },
        updatedLabel: "Mis à jour {time}",
        assessment: {
          label: "Profondeur d’analyse",
          descriptionTemplate:
            "Nous examinerons en détail les {limit} premiers essais (jusqu’à {max}). {hint}",
          selectAria: "Sélecteur de profondeur d’analyse",
          placeholder: "Choisir la profondeur",
          optionTemplate: "Top {count} essais",
          hints: {
            fastest: "Exécution la plus rapide (~15 s).",
            balanced: "Profondeur équilibrée (~30-45 s).",
            deeper: "Analyse plus poussée (~1 min).",
            thorough: "Analyse approfondie (~2+ min).",
          },
        },
        buttons: {
          running: "Appariement en cours...",
          rerun: "Relancer l’appariement",
          start: "Lancer l’appariement",
        },
        paymentRequiredToast:
          "Ajoutez des crédits pour lancer la correspondance d'essais ou les évaluations.",
      },
      empty: {
        title: "Recherche de vos essais cliniques",
        description:
          "À mesure que Polaris analyse vos dossiers médicaux, des essais cliniques susceptibles de correspondre à votre profil unique apparaîtront ici.",
        ctaLabel: "Revenir aux documents",
      },
      wizard: {
        eligibility: {
          title: "Évaluer l’éligibilité",
          description:
            "Examinez vos meilleures correspondances et voyez comment votre profil s’aligne.",
        },
        filters: {
          title: "Filtrer et affiner",
          description:
            "Utilisez des filtres comme la localisation et la phase de l’essai pour réduire la liste.",
        },
        share: {
          title: "Partager le résumé",
          description:
            "Générez un résumé prêt à être partagé avec votre médecin ou votre équipe de soutien.",
        },
      },
      hero: {
        title: "Assistant de découverte d’essais cliniques",
        descriptionTemplate:
          "{name}, ces correspondances combinent les recommandations de Polaris avec une recherche approfondie. Parcourez les critères d’éligibilité, appliquez des filtres et créez un résumé que vous pourrez partager sereinement.",
      },
      eligibility: {
        headerTitle: "Vos meilleures correspondances",
        headerDescriptionTemplate:
          "Polaris a analysé {total} essais et mis en avant ces correspondances fortes en fonction de votre profil de santé unique.",
        continueToFilters: "Passer aux filtres",
        labels: {
          location: "Localisation",
          score: "Score",
          matchedCriteria: "Critères correspondants",
          noCriteria: "Aucun critère indiqué",
          nextSteps: "Prochaines étapes / Informations manquantes",
          nothingOutstanding: "Rien à signaler",
          matchedOn: "Correspondance le {time}",
        },
        infoTitle: "Comment Polaris note vos correspondances",
        infoDescription:
          "Notre système de score prend en compte vos biomarqueurs, le stade de la maladie, les traitements antérieurs et votre localisation. Les essais avec un score élevé sont souvent de bons candidats et ne nécessitent parfois que quelques informations supplémentaires pour confirmer l’éligibilité.",
        badge: {
          recommendation: "Recommandation Polaris",
          research: "Recherche approfondie",
        },
        statusUnknown: "Statut inconnu",
      },
      filterBar: {
        country: "Pays",
        decision: "Décision",
        phase: "Phase",
        copySelected: "Copier la sélection ({count})",
        showingTemplate: "{count} essais",
      },
      grouping: {
        targeted: "Thérapie ciblée",
        immunotherapy: "Immunothérapie",
        cell: "Thérapie cellulaire",
        other: "Autres essais",
      },
      filters: {
        headerTitle: "Filtrer et affiner",
        subtextTemplate:
          "Affichage de {shown} correspondances sur {total}. Sélectionnez les essais que vous souhaitez inclure dans votre résumé partageable.",
        recruitingFocus:
          "Mise en avant de {count} essais en recrutement actif.",
        recruitingDisabled:
          "Affichage de tous les statuts, y compris les essais clos.",
        actions: {
          selectAllFiltered: "Tout sélectionner dans le filtre",
          clearSelection: "Effacer la sélection",
          continueToShare: "Passer au résumé",
        },
        groups: {
          location: "Localisation",
          decision: "Décision",
          status: "Statut",
          all: "Tous",
          recruiting: "En recrutement",
          statusHint:
            "Le filtre « recrutement » affiche d’abord les essais qui acceptent encore des participants.",
        },
        card: {
          sourceRecommendation: "Recommandation",
          sourceResearch: "Recherche",
          statusUnknown: "Statut inconnu",
          phasePrefix: "Phase {phase}",
          remote: "À distance",
          scoreLabel: "Score {score}",
          lastAssessed: "Dernière évaluation {time}",
          origin: "Source : {origin}",
          includeInSummary: "Inclure dans le résumé",
          selected: "Sélectionné",
          addToSummary: "Ajouter au résumé",
        },
        empty:
          "Aucun essai ne correspond aux filtres actuels. Essayez d’élargir les critères.",
      },
      share: {
        headerTitle: "Résumé partageable",
        headerDescription:
          "Sélectionnez les essais à mettre en avant et générez un résumé prêt à être copié pour votre équipe de soutien ou vos soignants.",
        actions: {
          back: "Retour",
          preparing: "Préparation…",
          copySummary: "Copier le résumé ({count})",
        },
        info: {
          title: "Pourquoi partager ce résumé ?",
          description:
            "Ce résumé rassemble les points clés des essais, les scores d’éligibilité et les informations essentielles pour que votre équipe de soin puisse agir rapidement. Vous pouvez aussi le donner à l’assistant Polaris pour vous aider à préparer les prochaines étapes.",
          openAssistant: "Ouvrir l’espace de travail de l’assistant",
        },
        selectedTrials: "Essais sélectionnés",
        adjustFilters:
          "Ajustez les filtres pour voir les essais à inclure dans le résumé.",
        summaryPreview: "Aperçu du résumé",
        readyBadge: "Prêt à partager",
        placeholder:
          "Sélectionnez des essais puis cliquez sur « Copier le résumé » pour générer une synthèse partageable.",
        toasts: {
          copied: "Résumé copié dans le presse-papiers.",
          readyTitle: "Résumé prêt",
          readyDescription:
            "Copiez-le manuellement depuis l’aperçu ci-dessous.",
          selectAtLeastOne: "Sélectionnez au moins un essai à inclure.",
        },
      },
      detailModal: {
        title: "Détails de l’essai",
        viewOnCtGov: "Voir sur ClinicalTrials.gov",
        close: "Fermer",
        sections: {
          overview: "Aperçu",
          eligibility: "Évaluation de l’éligibilité",
          criteria: "Critères correspondants",
          missingInfo: "Informations manquantes",
          whyFit: "Pourquoi cela peut vous convenir",
          doubleCheck: "Points à vérifier",
          participation: "Principes de participation",
          nextSteps: "Prochaines étapes",
        },
        labels: {
          nctId: "NCT ID",
          title: "Titre",
          status: "Statut",
          phase: "Phase",
          location: "Localisation",
          sponsor: "Promoteur",
          decision: "Décision",
          rationale: "Justification",
          matchLevel: "Niveau de correspondance",
          score: "Score",
          matchedOn: "Correspondance le",
          source: "Source",
          origin: "Mis en correspondance via",
          none: "Aucun",
          notSpecified: "Non précisé",
          matchedCriteria: "Critères correspondants",
          therapyFocus: "Type de thérapie",
          therapyFocusUnknown: "Type de thérapie non identifié",
          needsClarification: "Nécessite des précisions",
          matchStrength: "Solidité de la correspondance",
          matchedUnknown: "Date d'appariement inconnue",
        },
        summary: {
          title: "Résumé",
          description:
            "Informations clés à partager avec vos proches ou cliniciens.",
        },
        buttons: {
          rerun: "Relancer l'évaluation",
          assessing: "Évaluation...",
        },
        notes: {
          safety:
            "Ces détails sont informatifs. Confirmez l'éligibilité et la logistique avec votre équipe soignante et le coordinateur de l'essai.",
          focus:
            "Nous mettons en avant les essais de thérapie ciblée, d'immunothérapie et de thérapie cellulaire. Relancez l'appariement si de nouveaux dossiers ou biomarqueurs sont disponibles.",
        },
        fallbacks: {
          rationale:
            "Le résumé d'éligibilité apparaîtra ici une fois l'évaluation terminée.",
          noMissing:
            "Aucune lacune signalée. Votre équipe soignante peut confirmer l'éligibilité finale.",
        },
        therapyFocus: {
          targeted: "Focus thérapie ciblée",
          immunotherapy: "Focus immunothérapie",
          cell: "Focus thérapie cellulaire",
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
          references: "Références : citations en ligne + sources sélectionnées",
        },
        toastSuccess:
          "Recherche approfondie mise en file d'attente. Nous vous informerons lorsqu'elle sera terminée.",
        toastError:
          "Impossible de lancer la recherche approfondie. Veuillez réessayer.",
        paymentRequiredToast:
          "Ajoutez des crédits pour lancer une recherche approfondie.",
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
      selection: {
        step1Title: "Étape 1 : choisir une ligne directrice",
        step1Description:
          "Choisissez une ligne directrice clinique du NCCN pour analyser votre plan de soins.",
        getSuggestions: "Obtenir des suggestions IA",
        getSuggestionsLoading: "Obtention des suggestions IA...",
        dividerLabel: "ou",
        browseAllLabelTemplate:
          "Parcourir toutes les lignes directrices ({count})",
        previousAnalysesTitle: "Analyses précédentes",
        previousAnalysesAnalyzedTemplate: "Analysé {time}",
        selectedGuidelineTitle: "Ligne directrice sélectionnée",
        changeButtonLabel: "Modifier",
        step2Title: "Étape 2 : lancer l’analyse",
        step2DescriptionTemplate:
          "Analysez votre plan de soins par rapport aux lignes directrices NCCN {guideline}.",
        runAnalysis: "▶ Lancer l’analyse",
        runAnalysisLoading: "Démarrage de l’analyse...",
        dialog: {
          title: "Lignes directrices suggérées par l’IA",
          description:
            "Basé sur vos documents médicaux et votre profil de santé",
          analyzing: "Analyse de vos données de santé...",
          errorHint:
            "Téléchargez un document médical ou attendez la fin du traitement, puis réessayez.",
          confidenceLabel: "Confiance :",
          select: "Sélectionner",
          cancel: "Annuler",
          browseAll: "Parcourir toutes les lignes directrices",
          emptyLoading: "Génération des suggestions IA...",
          emptyNoSuggestions:
            "Aucune suggestion disponible. Veuillez d’abord téléverser des documents médicaux.",
          paymentRequiredToast:
            "Ajoutez des crédits pour continuer à utiliser les suggestions de l'IA.",
          paymentRequiredMessage:
            "Vous avez besoin de crédits pour obtenir des suggestions de l'IA.",
        },
        toasts: {
          guidelineSelectedTemplate: "Sélectionné : {guideline}",
        },
      },
      analysis: {
        inProgressTitle: "Analyse en cours",
        inProgressDescriptionFallback:
          "Votre analyse des lignes directrices est en cours de traitement...",
        reportTitle: "Rapport stratégique à 360°",
        reportDescriptionTemplate: "{guideline} • {time}",
        rerunButton: "🔄 Relancer l’analyse",
        tabs: {
          overview: "Vue d’ensemble",
          diagnosis: "Diagnostic",
          treatment: "Traitement",
          toxicity: "Sécurité",
          holistic: "Mode de vie",
          questions: "Questions",
        },
        legacyBannerTitle: "Ancien format d’analyse détecté",
        legacyBannerDescription:
          "Cette analyse a été créée avec un format plus ancien. Cliquez sur « Relancer l’analyse » ci‑dessus pour générer un rapport stratégique complet à 360°, avec des sections détaillées sur le diagnostic, le traitement, la sécurité et d’autres volets.",
        legacyBannerUpgradeButton: "Mettre à niveau vers un rapport complet",
      },
      progress: {
        title: "Analyse des directives",
        stageLabel: "Progression de l'étape",
        estimatedTime: "Cela prend généralement 30 à 60 secondes.",
        takingLonger:
          "Cela prend plus de temps que d'habitude. Veuillez patienter...",
        canLeave:
          "Traitement en cours. Vous pouvez quitter cette page en toute sécurité.",
        retryAttemptTemplate: "Tentative {current} sur {max}",
        stages: {
          queued: {
            title: "En file d'attente",
            description: "Votre analyse démarrera sous peu...",
          },
          preparing: {
            title: "Préparation",
            description:
              "Chargement du contexte patient et des dossiers médicaux...",
          },
          analyzing: {
            title: "Analyse",
            description:
              "Comparaison du plan de soins avec les directives NCCN...",
          },
          completed: {
            title: "Terminé",
            description: "Votre rapport stratégique à 360° est prêt.",
          },
          failed: {
            title: "Échec",
            description:
              "Impossible de terminer l'analyse. Veuillez réessayer.",
          },
        },
        errors: {
          generic:
            "L'analyse a échoué. Veuillez réessayer ou contacter le support si cela persiste.",
        },
      },
    },
    secondOpinionPage: {
      title: "Deuxième avis indépendant",
      description:
        "Demandez un deuxième avis franc, éclairé par les lignes directrices du NCCN, qui examine la solidité du diagnostic, met en évidence les lacunes du traitement et détaille les prochaines étapes adaptées à votre situation.",
      emptyTitle: "Aucune analyse de lignes directrices pour l’instant",
      emptyDescription:
        "Lancez d’abord une analyse de lignes directrices pour activer les deuxièmes avis.",
      section: {
        latestAnalysisTemplate: "Dernière analyse {time}",
        inProgressTitle: "Deuxième avis en cours",
        inProgressDescriptionFallback:
          "Votre deuxième avis est en cours de traitement...",
        summaryHeading: "Résumé de la ligne directrice",
        defaultQuestionsHeading: "Questions cliniques par défaut",
        defaultQuestionsIntro:
          "Notre deuxième avis complet aborde automatiquement :",
        defaultQuestionsItems: {
          diagnostic: {
            title: "Certitude diagnostique :",
            description:
              "Existe‑t‑il des lacunes dans le bilan diagnostique ou des examens complémentaires à envisager ?",
          },
          treatment: {
            title: "Alignement du traitement :",
            description:
              "Le traitement actuel est‑il aligné sur les dernières lignes directrices du NCCN et les données cliniques ?",
          },
          alternatives: {
            title: "Options alternatives :",
            description:
              "Existe‑t‑il d’autres traitements recommandés par les lignes directrices ou des essais cliniques à explorer ?",
          },
          biomarkers: {
            title: "Opportunités liées aux biomarqueurs :",
            description:
              "Au vu des biomarqueurs disponibles, y a‑t‑il des thérapies ciblées ou des approches de médecine de précision à considérer ?",
          },
          gaps: {
            title: "Lacunes critiques :",
            description:
              "Quelles sont les prochaines étapes les plus importantes ou les principaux manques d’information à combler ?",
          },
        },
      },
      form: {
        summaryToggleLabel:
          "Ajouter une question de focalisation spécifique (facultatif)",
        questionLabel: "Votre question spécifique",
        counterTemplate: "{count} / 500 caractères",
        placeholder:
          "ex. Faut‑il envisager une thérapie combinée au vu des résultats récents de l’imagerie ?",
        helper:
          "Cette question sera prise en compte en plus des questions cliniques par défaut ci‑dessus.",
        submitLabel: "Demander un deuxième avis",
        submitQueuedLabel: "En file d’attente",
        queuedHelper:
          "Nous vous avertirons lorsque le rapport sera prêt (généralement sous 2 à 5 minutes).",
      },
      list: {
        noOpinionYet:
          "Aucun deuxième avis n’a encore été généré pour cette ligne directrice.",
      },
      toasts: {
        queuedTitle: "Deuxième avis demandé",
        queuedDescriptionTemplate:
          "{guideline} sera actualisée dans quelques minutes.",
        errorTitle: "Impossible de mettre le deuxième avis en file d’attente",
        paymentRequired: "Ajoutez des crédits pour demander un deuxième avis.",
      },
      jobs: {
        title: "Derniers traitements de deuxième avis",
        description: "Historique de traitement des 10 dernières demandes",
        columns: {
          guideline: "Ligne directrice",
          status: "Statut",
          attempts: "Tentatives",
          queued: "En file d'attente",
          completed: "Terminé",
          error: "Erreur",
        },
      },
      progress: {
        title: "Analyse de deuxième avis",
        stageLabel: "Progression de l'étape",
        estimatedTime: "Cela prend généralement 1–2 minutes.",
        takingLonger:
          "Cela prend plus de temps que d'habitude. Veuillez patienter...",
        canLeave:
          "Toujours en traitement. Vous pouvez quitter cette page en toute sécurité.",
        retryAttemptTemplate: "Tentative de rétry {current} sur {max}",
        unknownGuideline: "Analyse des recommandations",
        stages: {
          queued: {
            title: "En file d'attente",
            description:
              "Votre analyse de deuxième avis commencera très bientôt...",
          },
          loadingAnalysis: {
            title: "Chargement de l'analyse",
            description:
              "Chargement de l'analyse des directives et du contexte du patient...",
          },
          generatingOpinion: {
            title: "Génération de l'avis",
            description:
              "Analyse du plan de traitement et génération d'une évaluation clinique indépendante...",
          },
          completed: {
            title: "Terminé",
            description: "Votre rapport de deuxième avis est prêt.",
          },
          failed: {
            title: "Échoué",
            description:
              "Impossible de terminer l'analyse. Veuillez réessayer.",
          },
        },
        errors: {
          generic:
            "L'analyse a échoué. Veuillez réessayer ou contacter le support si le problème persiste.",
        },
      },
    },
    marketplace: {
      breadcrumb: "Data marketplace",
      pageTitle: "Data contribution marketplace",
      pageDescriptionTemplate:
        "{name}, Polaris lets you opt into research on your terms. Review campaigns, control consent, and track payouts in one place.",
      empty: {
        title: "Aucune campagne de contribution disponible",
        description:
          "Les campagnes de recherche adaptées à votre profil apparaîtront ici dès que Polaris disposera de suffisamment de données structurées.",
        cta: "Examiner les documents",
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
          "Chaque nuit, nous comparons les filtres de cohorte à vos derniers dossiers. Vérifiez les correspondances ci‑dessous avant de donner votre accord.",
        empty:
          "Aucune cohorte correspondante pour le moment. Ajoutez de nouveaux dossiers ou revenez après la prochaine mise à jour.",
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
          title: "Journal des paiements",
          empty:
            "Aucune rémunération enregistrée pour le moment. Les entrées apparaîtront ici au fur et à mesure du traitement des lots.",
          table: {
            amount: "Montant",
            type: "Type",
            status: "Statut",
            notes: "Remarques",
          },
        },
        exports: {
          title: "Historique des exports",
          empty:
            "Aucune exportation n’a encore été effectuée. Une fois vos données partagées, les exports associés aux paiements seront listés ici.",
          table: {
            exported: "Exporté le",
            dataTypes: "Types de données",
            records: "Enregistrements",
            paymentStatus: "Statut du paiement",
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
      breadcrumb: "Biomarqueurs",
      pageTitle: "Suivi des biomarqueurs",
      pageDescription:
        "Suivez l’évolution de vos résultats de laboratoire, comparez‑les aux valeurs de référence et recevez des alertes IA en cas de changement important.",
      header: {
        showingTemplate:
          "Affichage de {biomarkers} biomarqueur(s) · {readings} mesure(s) au total · {flagged} hors plage",
        toggleAll: "Tout afficher",
        toggleFlaggedOnly: "Hors plage uniquement",
      },
      empty:
        "Aucun résultat ne correspond à ce filtre. Ajoutez un premier résultat de laboratoire pour commencer à suivre l’évolution.",
      table: {
        biomarker: "Biomarqueur",
        trend: "Tendance",
        latestValue: "Dernière valeur",
        referenceRange: "Plage de référence",
        date: "Date",
        status: "Statut",
      },
      card: {
        readingsCount: "{count} mesure(s)",
        trendAria: "Tendance du biomarqueur {biomarker}",
        latestValue: "Dernière valeur",
        referenceRange: "Plage de référence",
        date: "Date",
        status: "Statut",
      },
      status: {
        noRange: "Aucune plage définie",
        noRangeHelper: "Aucune plage de référence renseignée",
        above: "Au‑dessus de la plage",
        aboveHelper: "Objectif ≤ {max}",
        below: "En‑dessous de la plage",
        belowHelper: "Objectif ≥ {min}",
        within: "Dans la plage",
        withinHelper: "Dans l'objectif",
        qualitative: "Qualitatif",
        qualitativeHelper: "Résultat non numérique",
      },
      dialog: {
        trigger: "Ajouter une mesure",
        title: "Ajouter une mesure de biomarqueur",
        description:
          "Enregistrez un nouveau résultat de laboratoire pour garder vos tendances à jour et voir immédiatement comment il se situe par rapport aux valeurs de référence.",
        form: {
          biomarkerLabel: "Biomarqueur",
          biomarkerPlaceholder: "ex. CA‑125",
          valueLabel: "Valeur",
          unitLabel: "Unité",
          unitPlaceholder: "mg/dL",
          refMinLabel: "Plage de référence (min)",
          refMaxLabel: "Plage de référence (max)",
          optionalPlaceholder: "Facultatif",
          observedLabel: "Mesuré le",
          saveButton: "Enregistrer la mesure",
          saving: "Enregistrement…",
          cancel: "Annuler",
        },
      },
      toasts: {
        saved: "Valeur de biomarqueur enregistrée.",
        saveError:
          "Nous n’avons pas pu enregistrer cette valeur de biomarqueur. Veuillez réessayer.",
        invalid: "Vérifiez les champs indiqués puis réessayez.",
      },
      categories: {
        trendable: {
          title: "Marqueurs tumoraux et analyses",
          description:
            "Valeurs numériques que nous pouvons suivre dans le temps par rapport à une plage de référence.",
        },
        molecular: {
          title: "Résultats moléculaires et génomiques",
          description:
            "Résultats qualitatifs tels que mutations, fusions ou marqueurs IHC.",
        },
        other: {
          title: "Autres biomarqueurs",
          description:
            "Mesures qui n’entrent pas dans les catégories ci‑dessus.",
        },
      },
      historyDialog: {
        titleTemplate: "Historique de {biomarker}",
        descriptionTemplate: "Affichage de {count} mesure(s) au fil du temps",
        empty: "Aucune donnée disponible",
        close: "Fermer",
      },
    },

    settings: {
      menu: {
        account: "Compte",
        appearance: "Apparence",
        language: "Langue",
        connections: "Connexions",
        notifications: "Notifications",
        sessions: "Sessions",
        password: "Mot de passe",
      },
      pages: {
        account: {
          title: "Compte",
          avatar: "Avatar",
          clickToChange:
            "Cliquez sur l’avatar pour modifier votre photo de profil.",
          nameEmail: "Nom et adresse e‑mail",
          currentSignIn: "Connexion actuelle",
          signedInAs: "Vous êtes connecté·e en tant que {email}",
          deleteAccount: "Supprimer le compte",
          deleteDescription: "Supprime définitivement votre compte.",
        },
        appearance: {
          title: "Apparence",
          description:
            "Personnalisez l'apparence de l'application. Basculez automatiquement entre les thèmes clair et sombre.",
        },
        language: {
          title: "Langue",
          description:
            "Définissez votre langue préférée pour le contenu généré par l'IA et les résumés.",
          hint: "Ce paramètre détermine la langue du contenu généré par l'IA et des résumés.",
          save: "Enregistrer la préférence",
          saving: "Enregistrement...",
        },
        connections: {
          title: "Connexions",
          description:
            "Connectez votre compte à des services tiers ci‑dessous.",
        },
        notifications: {
          title: "Notifications",
          description:
            "Choisissez comment Polaris doit vous rappeler les mises à jour de votre prise en charge.",
          form: {
            cardTitle: "Préférences de rappel",
            cardDescription:
              "Configurez la fréquence, les canaux d’envoi et les horaires des rappels.",
            enableLabel: "Activer les rappels",
            enableDescription:
              "Les rappels incluent des récapitulatifs quotidiens des documents, des synthèses IA et des correspondances d’essais.",
            cadenceLabel: "Fréquence",
            sendTimeLabel: "Heure du rappel (UTC)",
            timezoneLabel: "Fuseau horaire",
            timezoneFootnote:
              "Le fuseau horaire choisi est enregistré pour les prochains envois.",
            channelsLabel: "Canaux de diffusion",
            cadenceOptions: {
              daily: "Quotidien",
              weekly: "Hebdomadaire",
              monthly: "Mensuel",
            },
            channelNames: {
              email: "E‑mail",
              sms: "SMS",
              push: "Notification push",
            },
            save: "Enregistrer les préférences",
            saving: "Enregistrement…",
          },
          upcoming: {
            title: "Planning à venir",
            description:
              "Suivez le prochain envoi prévu et les derniers rappels.",
            nextReminder: "Prochain rappel",
            disabled: "Les rappels sont actuellement désactivés.",
            recentTitle: "Envois récents",
            recentEmpty: "Aucun rappel n’a encore été envoyé.",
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
                emptySubtitle: "Vos activités de notification apparaîtront ici",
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
          title: "Notifications par e‑mail",
          description:
            "Gérez vos préférences de notifications par e‑mail et votre abonnement.",
          cardTitle: "Paramètres e‑mail",
          cardDescription:
            "Choisissez comment et quand vous recevez les notifications par e‑mail.",
          save: "Enregistrer",
          saving: "Enregistrement…",
          enableLabel: "Activer les notifications e‑mail",
          enableDescription:
            "Recevoir les notifications importantes de Polaris par e‑mail.",
          frequencyLabel: "Fréquence des notifications",
          frequencyHelp:
            "Choisissez à quelle fréquence vous souhaitez être notifié·e.",
          digestTimeLabel: "Heure du récapitulatif",
          digestTimeHelp:
            "Indiquez l’heure à laquelle vous souhaitez recevoir votre récapitulatif.",
          categoriesLabel: "Catégories de notifications",
          categoriesDescription:
            "Choisissez les types de notifications que vous souhaitez recevoir.",
          frequencyOptions: {
            instant: "Immédiat",
            daily: "Quotidien",
            weekly: "Hebdomadaire",
            never: "Jamais",
          },
          categories: {
            appointments: {
              name: "Rendez‑vous",
              description: "Recevoir des rappels pour les rendez‑vous à venir.",
            },
            documents: {
              name: "Documents",
              description:
                "Être averti·e lorsqu’un nouveau document est ajouté.",
            },
            messages: {
              name: "Messages",
              description:
                "Alertes en cas de nouveau message de votre équipe de soins.",
            },
            biomarkers: {
              name: "Biomarqueurs",
              description:
                "Notifications pour les résultats de biomarqueurs et les alertes associées.",
            },
            tasks: {
              name: "Tâches & rappels",
              description:
                "Rappels concernant les tâches et les échéances importantes.",
            },
            system: {
              name: "Notifications système",
              description:
                "Mises à jour importantes du système et notifications liées au compte.",
            },
            marketing: {
              name: "Actualités & conseils",
              description:
                "Nouveautés produit, bonnes pratiques et lettres d’information.",
            },
          },
        },
        password: {
          title: "Mot de passe",
          changeTitle: "Modifier votre mot de passe",
          changeDescription:
            "Si vous avez déjà défini un mot de passe, vous pouvez le mettre à jour ici. Si vous l’avez oublié, vous pouvez le réinitialiser ci‑dessous.",
          resetTitle: "Réinitialiser votre mot de passe",
          resetDescription:
            "Si vous avez oublié votre mot de passe, vous pouvez le réinitialiser ici. Si vous vous êtes inscrit·e via GitHub, Google ou d’autres services, vous pouvez également définir un mot de passe depuis cette page.",
          resetCta: "Réinitialiser le mot de passe ↗",
        },
        sessions: {
          title: "Sessions",
          description:
            "Si nécessaire, vous pouvez vous déconnecter de toutes les autres sessions de navigateur. Certaines de vos sessions récentes sont listées ci‑dessous, mais la liste peut ne pas être complète. Si vous pensez que votre compte a été compromis, modifiez également votre mot de passe.",
        },
      },
    },
  },
};
