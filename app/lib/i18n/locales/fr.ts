// biome-ignore-all lint/style/noNonNullAssertion: locale augmentation mutates guaranteed base branches
import type { TranslationDictionaryOverride } from "../types";
import {
  adminDashboardUiFallback,
  clinicalTrialResultsExperienceFallback,
  patientOverviewMobileSummaryFallback,
} from "./dashboard-ui-fallback";

export const fr: TranslationDictionaryOverride = {
  languageName: "Français",
  common: {
    home: "Accueil",
    labels: {
      patient: "Patient",
      you: "Vous",
      features: "Fonctionnalités",
      security: "Sécurité",
    },
    reports: {
      tagline:
        "Confidentiel • Généré par l’IA • Ne constitue pas un avis médical",
      anonymousPatient: "Anonyme",
      url: "https://polaris.dpath.ai",
      fields: {
        patient: "Patient",
        generated: "Généré",
        reference: "Référence",
        guideline: "Guide",
        language: "Langue",
        model: "Modèle",
        citations: "Citations",
        trials: "Essais cliniques",
        status: "Statut",
        agent: "Agent",
        assessment: "Évaluation",
        complianceScore: "Score de conformité",
        overallConfidence: "Confiance globale",
      },
      markdown: {
        disclaimer:
          "**AVERTISSEMENT :** Ce rapport a été généré par Polaris AI. Il est fourni à titre informatif uniquement et ne constitue pas un avis médical, un diagnostic ou un traitement. Consultez toujours un professionnel de santé qualifié.",
      },
      medicalDisclaimer: {
        label: "AVERTISSEMENT MÉDICAL :",
        text: "Ce rapport est généré par un système d’intelligence artificielle (Polaris) et est destiné uniquement à des fins d’information et d’éducation. Il ne constitue pas un avis médical, un diagnostic ou un traitement. Le contenu fourni ici ne doit pas être utilisé comme substitut à un avis, un diagnostic ou un traitement médical professionnel. Demandez toujours l’avis de votre médecin ou d’un autre professionnel de santé qualifié pour toute question concernant un état médical. Ne négligez jamais un avis médical professionnel et ne retardez pas la consultation d’un professionnel de santé en raison de quelque chose que vous avez lu dans ce rapport.",
      },
    },
    sources: {
      clinicalTrialsGov: "ClinicalTrials.gov",
      nccn: "NCCN",
    },
    roles: {
      patient: "Patient ou membre de la famille",
      caregiver_support: "Équipe d’aidants",
      caregiver_family_doctor: "Médecin de famille",
      caregiver_oncologist: "Oncologue",
      admin: "Administrateur",
    },
    recommendations: {
      avoid: "Éviter",
      use_with_caution: "Utiliser avec précaution",
      acceptable: "Acceptable",
    },
    actions: {
      contactSupport: "Contacter le support",
      signIn: "Se connecter",
      signUp: "Créer un compte",
      getStarted: "Commencer gratuitement",
      startFreeToday: "Essayez gratuitement dès aujourd’hui",
      seeHowItWorks: "Découvrir le fonctionnement",
      signOut: "Se déconnecter",
      save: "Enregistrer",
      cancel: "Annuler",
      delete: "Supprimer",
      deleteConfirmation: "Êtes-vous sûr de vouloir supprimer cet élément ?",
      edit: "Modifier",
      view: "Voir",
      download: "Télécharger",
      upload: "Téléverser",
      search: "Rechercher",
      filter: "Filtrer",
      sort: "Trier",
      addFilter: "Ajouter un filtre",
      export: "Exporter",
      remove: "Retirer",
      more: "Plus",
      close: "Fermer",
      confirm: "Confirmer",
      submit: "Envoyer",
      continue: "Continuer",
      back: "Retour",
      backToHome: "Retour à l'accueil",
      clear: "Effacer",
      goHome: "Retour à l'accueil",
      reloadPage: "Recharger la page",
      scrollToTop: "Défiler vers le haut",
      scrollToBottom: "Défiler vers le bas",
    },
    reportPdfActions: {
      downloadPdf: "Télécharger le PDF",
      emailReport: "Envoyer le rapport par e-mail",
      printFallback: "Imprimer",
      generatingPdf: "Génération du PDF...",
      pdfUnavailable: "PDF non disponible",
      menuAriaLabel: "Actions du rapport",
      emailDialog: {
        title: "Envoyer le PDF du rapport par e-mail",
        description:
          "Envoyez une copie sécurisée de ce PDF de rapport à une adresse e-mail.",
        emailLabel: "E-mail du destinataire",
        emailPlaceholder: "docteur@exemple.com",
        cancel: "Annuler",
        send: "Envoyer l'e-mail",
        sending: "Envoi en cours...",
        success: "E-mail du rapport mis en file d'attente avec succès.",
        errors: {
          invalidEmail: "Veuillez saisir une adresse e-mail valide.",
          rateLimited:
            "Trop de demandes d'e-mail pour ce rapport. Veuillez réessayer plus tard.",
          reportNotFound: "Rapport introuvable.",
          pdfGenerating:
            "Le PDF est toujours en cours de génération. Veuillez patienter et réessayer sous peu.",
          pdfUnavailable: "Le PDF n'est pas disponible pour ce rapport.",
          queueUnavailable:
            "La livraison des e-mails est temporairement indisponible. Veuillez réessayer plus tard.",
          generic: "Impossible d'envoyer l'e-mail du rapport pour le moment.",
        },
      },
    },
    a11y: {
      breadcrumb: "Fil d'Ariane",
      analysisProgress: "Progression de l'analyse",
      secondOpinionAnalysisProgress: "Progression de l'analyse de second avis",
    },
    languageSwitcher: {
      label: "Langue",
      placeholder: "Choisir une langue",
    },
    passwordField: {
      show: "Afficher le mot de passe",
      hide: "Masquer le mot de passe",
    },
    colorSchemeToggle: {
      toggleLabel: "Basculer le thème de couleur",
      lightTheme: "Clair",
      darkTheme: "Sombre",
      systemTheme: "Système",
    },
    appLogo: {
      tagline: "Autonomiser les patients",
    },
    avatarCropper: {
      changeImage: "Changer l'image",
      uploadImage: "Télécharger l'image",
      userAvatar: "Avatar de l'utilisateur",
      defaultAvatar: "Avatar par défaut",
      removeImage: "Supprimer l'image",
      uploadImageFile: "Télécharger un fichier image",
      avatarCropperTitle: "Recadrage d'avatar",
      avatarCropperDescription: "Dialogue de recadrage d'avatar",
      zoomSlider: "Curseur de zoom",
      cancel: "Annuler",
      setAvatar: "Définir l'avatar",
    },
    avatarSelector: {
      currentAvatarAlt: "Avatar actuel",
      fileSizeError: "La taille du fichier doit être inférieure à {maxSize}.",
      fileTypeError:
        "Seuls les formats .jpg, .jpeg, .png et .webp sont pris en charge.",
      changeAvatar: "Changer l'avatar",
      deleteAvatar: "Supprimer l'avatar",
      addAvatar: "Ajouter un avatar",
    },
    fileUpload: {
      errors: {
        invalidTypeTemplate:
          'Le fichier "{file}" n\'est pas un type de fichier accepté.',
        maxFilesTemplate:
          "Vous ne pouvez téléverser qu’un maximum de {maxFiles} fichiers.",
        someFilesTooLargeTemplate:
          "Certains fichiers dépassent la taille maximale de {maxSize}.",
        fileTooLargeTemplateSingle:
          "Le fichier dépasse la taille maximale de {maxSize}.",
      },
    },
    aiTipBadge: {
      label: "Astuce Polaris",
    },
    status: {
      loading: "Chargement…",
      saving: "Enregistrement…",
      deleting: "Suppression…",
      signingOut: "Déconnexion…",
      processing: "Traitement…",
      reprocessing: "Nouveau traitement…",
      updating: "Mise à jour…",
      creating: "Création…",
      success: "Succès",
      error: "Erreur",
      warning: "Avertissement",
      info: "Info",
      pending: "En attente",
      ready: "Prêt",
      failed: "Échoué",
      archived: "Archivé",
      open: "Ouvert",
      snoozed: "Mis en sommeil",
      cleared: "Effacé",
      loadingIndicator: "Chargement…",
    },
    priorities: {
      low: "Basse",
      normal: "Normale",
      standard: "Standard",
      medium: "Moyenne",
      high: "Haute",
      urgent: "Urgente",
      critical: "Critique",
    },
    messages: {
      pleaseTryAgain: "Veuillez réessayer",
      noResultsFound: "Aucun résultat trouvé",
      invalidRequest: "Requête invalide",
      unknown: "Inconnu",
      unauthorized: "Non autorisé",
      forbidden: "Accès interdit",
      profileIncomplete: "Profil incomplet",
      tooManyRequests: "Trop de requêtes",
      internalServerError: "Erreur interne du serveur",
      methodNotAllowed: "Méthode non autorisée",
      invalidJsonPayload: "Charge utile JSON invalide",
      invalidJsonBody: "Corps JSON invalide",
      templateRequired: "Le modèle est requis",
      patientIdRequired: "L’identifiant du patient est requis.",
      validationFailed: "Échec de la validation",
      invalidIntent: "Intention invalide",
      invalidAction: "Action invalide.",
      invalidColorScheme: "Thème de couleur invalide",
      invalidTextSize: "Préférence de taille de texte invalide",
      failedToLoadImage: "Impossible de charger l'image",
    },
    pageFeedback: {
      ariaLabel: "Retour sur la page",
      title: "Est-ce utile ?",
      description:
        "Votre retour nous aide à améliorer Polaris. Merci d’éviter de partager des détails médicaux personnels.",
      thanks: "Merci — cela nous aide à nous améliorer.",
      reasonPrompt: "Quel était le problème ?",
      actions: {
        yes: "Oui",
        no: "Non",
        skip: "Ignorer",
      },
      reasons: {
        notSureNext: "Je ne sais pas quoi faire ensuite",
        tooConfusing: "Confus",
        tooTechnical: "Trop technique",
        missingInfo: "Informations manquantes",
        bug: "Quelque chose n’a pas fonctionné",
        other: "Autre",
      },
    },
    auditLog: {
      descriptions: {
        viewedWorkspace: "A consulté l’espace de travail du patient",
        viewedSummary: "A consulté le résumé du patient",
        viewedDocumentsTab: "A consulté l’onglet Documents",
        viewedMessagesTab: "A consulté l’onglet Messages",
        viewedTasksTab: "A consulté l’onglet Tâches",
        viewedAccessTab: "A consulté l’onglet Accès",
        viewedDocument: "A consulté le document",
        viewedDocumentWithTitle: "A consulté le document : {title}",
        uploadedDocument: "A téléversé un document",
        uploadedDocumentWithTitle: "A téléversé un document : {title}",
        approvedExtraction: "A approuvé l’extraction par IA",
        approvedExtractionWithTitle:
          "A approuvé l’extraction par IA pour : {title}",
        sentMessage: "A envoyé un message",
        markedMessagesRead: "A marqué les messages comme lus",
        markedMessagesReadWithCount: "A marqué {count} messages comme lus",
        createdTask: "A créé une tâche",
        createdTaskWithTitle: "A créé une tâche : {title}",
        updatedTask: "A mis à jour la tâche",
        updatedTaskWithTitle: "A mis à jour la tâche : {title}",
        updatedTaskFieldWithTitle:
          "A mis à jour {field} pour la tâche : {title}",
        movedTask: "A déplacé une tâche",
        movedTaskWithDetails: "A déplacé la tâche « {title} » de {from} à {to}",
        changedAccessWithLevels: "A changé l’accès de {prev} à {newLevel}",
        updatedPermissions: "A mis à jour les autorisations",
        requestedManageAccess: "A demandé un accès de gestion",
        approvedManageAccessRequest: "A approuvé la demande d’accès de gestion",
        deniedManageAccessRequest: "A refusé la demande d’accès de gestion",
        adjustedCredits: "Crédits ajustés",
        adjustedCreditsWithAmount: "Crédits ajustés de {amount}",
      },
      csvHeaders: {
        id: "ID",
        timestamp: "Horodatage",
        actorName: "Nom de l'acteur",
        actorEmail: "E-mail de l'acteur",
        actorRole: "Rôle de l'acteur",
        patientName: "Nom du patient",
        patientEmail: "E-mail du patient",
        action: "Action",
        resourceType: "Type de ressource",
        resourceId: "ID de ressource",
        description: "Description",
      },
    },
    patientContextSnapshot: {
      headings: {
        snapshot: "# Instantané du contexte patient",
        patientDemographics: "## Données démographiques du patient",
        clinicalEntities: "## Entités cliniques (issues des documents)",
        documentSummaries: "## Résumés de documents",
        selfReports: "## Auto-déclarations",
        biomarkers: "## Biomarqueurs",
        timeline: "## Chronologie",
        careTasks: "## Tâches de soins",
        patientQuestions: "## Questions du patient",
      },
      tables: {
        selfReports: {
          headers: {
            date: "Date",
            category: "Catégorie",
            symptom: "Symptôme",
            severity: "Sévérité",
            notes: "Notes",
          },
        },
        biomarkers: {
          headers: {
            biomarker: "Biomarqueur",
            value: "Valeur",
            range: "Plage",
            flagged: "Signalé",
            observed: "Observé",
          },
        },
        timeline: {
          headers: {
            date: "Date",
            type: "Type",
            title: "Titre",
            description: "Description",
          },
        },
        careTasks: {
          headers: {
            status: "Statut",
            category: "Catégorie",
            priority: "Priorité",
            title: "Titre",
            due: "Échéance",
          },
        },
      },
      defaults: {
        notReported: "Non signalé",
        unknown: "inconnu",
        unknownDate: "une date inconnue",
        symptomCategory: "symptôme",
        unknownBiomarker: "Biomarqueur inconnu",
        yes: "oui",
        no: "non",
        eventType: "événement",
        untitledEvent: "Événement sans titre",
        done: "terminé",
        open: "ouvert",
        other: "autre",
        normalPriority: "normal",
        untitledTask: "Tâche sans titre",
        dash: "—",
        recent: "récent",
        sourceChat: "chat de l’assistant",
        sourceDeepSearch: "recherche approfondie",
        lowConfidenceUploadDateTemplate:
          "Date inconnue (enregistrée sous la date de téléversement {date} pour examen)",
      },
      profile: {
        primaryDiagnosis: "Diagnostic principal",
        stage: "Stade",
        dateOfBirth: "Date de naissance",
        careFacility: "Établissement de soins",
        oncologyLead: "Oncologue référent",
      },
      entities: {
        diagnoses: "Diagnostics",
        treatments: "Traitements",
        medications: "Médicaments",
      },
      labels: {
        clinicalImplications: "Implications cliniques",
      },
      documentSummaryUnavailableTemplate:
        "Résumé non disponible pour le document {id}",
      updatedTemplate: " _(mis à jour {date})_",
    },
    tables: {
      defaults: {
        notReported: "Non signalé",
        untitledSource: "Source sans titre",
      },
      biomarkers: {
        headers: {
          observed: "Observé",
        },
      },
    },
    shortcuts: {
      heading: "Raccourcis clavier",
      descriptions: {
        goToDashboard: "Aller à l’accueil",
        goToDocuments: "Aller aux documents",
        goToMessages: "Aller aux messages",
        goToSettings: "Aller aux paramètres",
        search: "Rechercher",
        newDocument: "Nouveau document",
        toggleTheme: "Basculer le thème",
        showHelp: "Afficher l'aide",
        formSubmit: "Envoyer le formulaire",
        formCancel: "Annuler",
        formReset: "Réinitialiser le formulaire",
        table: {
          next: "Ligne suivante",
          previous: "Ligne précédente",
          first: "Première ligne",
          last: "Dernière ligne",
          select: "Sélectionner la ligne",
          open: "Ouvrir la ligne",
        },
      },
    },
    pagination: {
      previous: "Précédent",
      next: "Suivant",
      goToPrevious: "Aller à la page précédente",
      goToNext: "Aller à la page suivante",
      morePages: "Plus de pages",
      ariaLabel: "Pagination",
      pageOfTemplate: "Page {page} sur {total}",
    },
    form: {
      name: "Nom",
      email: "E-mail",
      password: "Mot de passe",
      confirmPassword: "Confirmer le mot de passe",
      description: "Description",
    },
    commandPalette: {
      title: "Palette de commandes",
      description: "Recherchez une commande à exécuter…",
    },
    reportViewMode: {
      legend: "Mode d’affichage du rapport",
      modes: {
        simple: {
          label: "En mots simples",
          description: "Résumé et prochaines étapes",
        },
        clinical: {
          label: "Détails cliniques",
          description: "Rapport complet et détails techniques",
        },
      },
    },
    analysisReportWorkspace: {
      simpleView: "Vue simplifiée",
      clinicalView: "Détails cliniques",
      overview: "Vue d’ensemble",
      bottomLine: "Conclusion essentielle",
      keyFindings: "Résultats clés",
      priority: "Priorité",
      certainty: "Certitude",
      urgentDiscussion: "Sujets à discuter rapidement",
      dataCompleteness: "Complétude des données",
      limitations: "Limites",
      evidence: "Preuves et sources",
      gaps: "Données manquantes",
      discussionItems: "Questions et actions",
      provenance: "Provenance",
      generated: "Généré",
      engine: "Moteur",
      promptVersion: "Version des instructions",
      schemaVersion: "Version du schéma",
      inputSnapshot: "Instantané des entrées",
      current: "Rapport actuel",
      outdated: "Rapport obsolète",
      unsupported: "Version de rapport non prise en charge",
      newerData: "Des données patient plus récentes sont disponibles",
      upgradeTitle: "Ce rapport utilise un ancien format d’analyse",
      upgradeDescription:
        "L’ancien contenu n’est ni affiché, ni copié, ni envoyé, ni exporté ici. Lancez la mise à niveau gratuite, unique et auditable pour créer un rapport actuel à partir du dernier instantané autorisé.",
      upgradeAction: "Lancer la mise à niveau gratuite",
      upgradeError:
        "La mise à niveau n’est pas encore prête. Réessayez bientôt ou contactez l’assistance.",
      unsupportedTitle: "Ce rapport a été créé avec un format plus récent",
      unsupportedDescription:
        "La visionneuse actuelle ne peut pas afficher cette version en toute sécurité.",
      sectionSelector: "Section du rapport",
      openSource: "Ouvrir les détails de la source",
      insufficientEvidence: "Preuves vérifiées insuffisantes",
    },
    aiDataQuality: {
      title: "À propos de ces résultats",
      description: "Un rapide aperçu de ce qui a été utilisé pour ce rapport.",
      fields: {
        updated: "Mis à jour",
        records: "Vos documents utilisés",
        sources: "Sources de recherche",
        missing: "Informations manquantes",
        confidence: "Confiance",
      },
      values: {
        unknown: "Inconnu",
        recordsTemplate: "{count} documents",
        sourcesTemplate: "{count} sources",
        missingNone: "Aucun signalement",
        missingTemplate: "{count} éléments",
      },
      warnings: {
        newerDataTitle: "Nouvelles informations disponibles",
        newerDataDescription:
          "Vous avez des documents plus récents depuis la création de ce rapport. Pensez à le relancer.",
      },
      actions: {
        addRecords: "Ajouter des documents",
      },
      caveat:
        "Pas un avis médical. L’IA peut se tromper. Utilisez ceci comme point de départ et confirmez avec votre équipe soignante.",
    },
    assistant: {
      breadcrumb: "Assistant",
      heroTitle: "Espace Assistant IA",
      heroDescription:
        "Reprenez vos échanges, utilisez les suggestions rapides et obtenez des réponses IA en temps réel, adaptées à votre situation.",
      sidebar: {
        title: "Conversations",
        description:
          "Retrouvez un échange précédent ou entamez une nouvelle discussion.",
        newChatAria: "Démarrer un nouveau chat",
        empty:
          "Aucune conversation pour le moment. Lancez un nouveau chat pour débuter votre accompagnement par l’IA.",
      },
      header: {
        newConversation: "Nouvelle conversation",
        updatedAgo: "Mis à jour il y a {distance}",
        readyFirstMessage: "Prêt pour votre premier message",
        messagesCount: "{count} messages",
      },
      conversation: {
        emptyState: {
          title: "Aucun message pour le moment",
          description: "Démarrez une conversation pour voir les messages ici",
        },
      },
      input: {
        placeholder:
          "Demandez un résumé, des conseils pour la suite ou un suivi…",
        placeholderGeneric: "Que souhaitez-vous savoir ?",
      },
      toasts: {
        sendFailed: "L’envoi du message a échoué. Veuillez réessayer.",
        selectConversation:
          "Merci de sélectionner une conversation avant d’envoyer un message.",
        waitStreaming:
          "Veuillez attendre la fin de la réponse en cours avant de continuer.",
      },
      stats: {
        online: "En ligne & disponible",
        idle: "Inactif",
        prompts: "Questions",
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
        title: "Lancez votre conversation",
        description:
          "Interrogez vos documents, préparez vos rendez-vous ou demandez des synthèses à partager avec vos proches. Votre assistant IA est là pour vous épauler à chaque étape.",
        features: {
          documentAnalysis: "Analyse documentaire",
          visitPreparation: "Préparation de consultation",
          healthSummaries: "Synthèses de santé",
          biomarkerInsights: "Suivi des biomarqueurs",
        },
      },
      summaryCard: {
        title: "Résumé de l’assistant",
        online: "En ligne",
        idle: "Inactif",
        updated: "Mis à jour {relative}",
        updatedFallback: "Mis à jour à l’instant",
      },
      ui: {
        quickPrompts: "Suggestions rapides",
        thinking: "Réflexion…",
        thoughtShort: "Réflexion de quelques secondes",
        thoughtDuration: "Réflexion pendant {seconds} secondes",
        usedSourcesTemplate: "Sources utilisées : {count}",
        send: "Envoyer le message",
        previousBranch: "Branche précédente",
        nextBranch: "Branche suivante",
        branchPageTemplate: "{current} sur {total}",
      },
      attachments: {
        addPhotosOrFiles: "Ajouter des photos ou des fichiers",
        uploadFiles: "Téléverser des fichiers",
        imageLabel: "Image",
        fileLabel: "Pièce jointe",
        altFallback: "pièce jointe",
        removeAttachmentAria: "Supprimer la pièce jointe",
        errors: {
          accept: "Aucun fichier ne correspond aux types acceptés.",
          maxFileSize: "Tous les fichiers dépassent la taille maximale.",
          maxFiles: "Trop de fichiers. Certains n'ont pas été ajoutés.",
        },
      },
    },
    sidebar: {
      title: "Barre latérale",
      mobileDescription: "Affiche la barre latérale mobile.",
      toggleLabel: "Afficher/masquer la barre latérale",
    },
    workspace: {
      viewModeLegend: "Mode d'affichage de l'espace de travail",
    },
    brand: {
      polarisIconAlt: "Icône Polaris",
      polarisWordmarkAlt: "Logo Polaris",
      google: "Google",
      github: "GitHub",
    },
    search: {
      quickPlaceholder: "Recherche rapide…",
      recent: "Récents",
    },
  },
  publicUpload: {
    metaTitle: "Téléverser des dossiers médicaux",
    title: "Téléverser des dossiers médicaux",
    subtitle:
      "{caregiverName} vous a invité à téléverser des dossiers dans votre espace de soins Polaris. Ce lien sécurisé expire sous 24 heures et autorise un seul envoi.",
    acceptedNotice: "L’accord de téléversement ne vaut que pour cet envoi.",
    paymentRequired:
      "L’aidant doit ajouter des crédits avant que ces dossiers puissent être traités. Contactez-le, puis réessayez plus tard.",
    unavailable: {
      title: "Ce lien de téléversement n’est pas disponible",
      message:
        "Le lien a peut-être expiré, déjà été utilisé, été révoqué ou saisi incorrectement. Demandez un nouveau lien de téléversement à l’aidant.",
    },
    agreement: {
      title: "Accord de téléversement",
      description:
        "Veuillez le lire et l’accepter avant de téléverser des documents avec ce lien.",
      checkboxLabel:
        "Je confirme être autorisé à envoyer ces documents et j’accepte que Polaris les stocke et les analyse uniquement dans la mesure nécessaire à l’espace de soins de ce patient. Cet accord ne vaut que pour cet envoi et n’autorise aucune utilisation à des fins de recherche ou d’amélioration des modèles.",
      requiredMessage:
        "Acceptez l’accord de téléversement avant d’ajouter des fichiers.",
    },
  },
  landing: {
    meta: {
      titleTemplate: "{app} | Assistant de santé IA pour patients et aidants",
      description:
        "Renforcez votre parcours de soins avec {app}. Orientation des soins, mise en relation avec des essais cliniques, seconds avis pilotés par les aidants, recherche approfondie et appui de comité moléculaire des tumeurs.",
      keywords:
        "IA santé, orientation des soins, essais cliniques, second avis, recherche approfondie, comité moléculaire des tumeurs, gestion de dossier médical, soutien aux aidants, Polaris Health",
    },
    hero: {
      badge: "Tout ce qu'il faut savoir, à portée de main",
      title: "Analyse clinique personnalisée par IA",
      highlight: "Vos décisions, éclairées par notre expertise.",
      description:
        "Polaris aide les patients et leurs familles à organiser les dossiers, comprendre l’orientation des soins, trouver des essais cliniques et travailler avec des aidants capables de lancer des revues avancées comme le second avis, la recherche approfondie et le comité moléculaire des tumeurs.",
      primaryCta: "Commencer mon parcours",
      secondaryCta: "En savoir plus",
      trustBadges: [
        "Départ gratuit",
        "Crédits offerts à l'inscription",
        "Contrôles de confidentialité et de sécurité avec des choix transparents d’utilisation des données",
        "Contribution R&D (indemnisation possible)",
      ],
    },
    patients: {
      badge: "Pour les patients et leurs familles",
      heading:
        "Commencez par les outils que les patients peuvent utiliser directement.",
      description:
        "Les patients disposent d’un parcours plus clair grâce à l’orientation des soins, à la mise en relation avec des essais cliniques et aux programmes optionnels de contribution à la recherche. Les outils avancés de revue clinique restent accessibles par l’intermédiaire des aidants invités.",
      cta: "Commencer mon parcours patient",
      features: {
        aiCompanion: {
          title: "Orientation des soins",
          description:
            "Comparez vos dossiers à des parcours de recommandations fondées sur les preuves, voyez quelles informations ont été utilisées et transformez le résultat en questions pour votre équipe soignante.",
        },
        supportTeam: {
          title: "Essais cliniques",
          description:
            "Repérez les études en recrutement susceptibles de correspondre à votre diagnostic, à vos biomarqueurs, à votre localisation et à vos traitements passés, puis examinez les critères d’éligibilité avant d’en parler aux cliniciens.",
        },
        documentHub: {
          title: "Contribution à la recherche",
          description:
            "Choisissez de partager des données désidentifiées avec des programmes de recherche approuvés, gardez le contrôle du consentement et suivez la compensation lorsqu’une campagne est disponible.",
        },
      },
    },
    caregivers: {
      badge: "Outils cliniques réservés aux aidants",
      heading:
        "L’analyse pour aidants relie le plan d’oncologie au soutien quotidien.",
      description:
        "Les aidants familiaux, de soutien ou professionnels peuvent examiner le contexte des recommandations tumorales NCCN avec les recommandations de soins de soutien pour aidants, puis préparer avec le patient des questions et actions de soins plus sûres.",
      cta: "Rejoindre une équipe d'aidants",
      features: {
        guidelineAnalysis: {
          title: "Analyse des recommandations pour aidants",
          description:
            "Consultez diagnostic, stade, biomarqueurs, parcours de traitement et calendrier avec des listes de surveillance basées sur le guide d’aide, des étapes de préparation et des questions pour aidants.",
        },
        monitor: {
          title: "Second avis",
          description:
            "Examinez le dossier du patient, le contexte des recommandations et le plan de traitement actuel afin d’identifier des options alternatives, des détails négligés et des points à discuter avec l’équipe traitante.",
        },
        coordinate: {
          title: "Recherche approfondie",
          description:
            "Lancez une recherche ciblée sur une question clinique et recevez une synthèse sourcée que les aidants peuvent utiliser pour préparer des rendez-vous ou des échanges avec des spécialistes.",
        },
        assistant: {
          title: "Comité moléculaire des tumeurs",
          description:
            "Combinez les résultats pathologiques et génomiques dans une revue structurée des biomarqueurs, traitements, essais et preuves pouvant compter pour le dossier.",
        },
        clinicalTrialMatching: {
          title: "Mise en correspondance avec des essais cliniques",
          description:
            "Comparez le diagnostic, les biomarqueurs, la localisation et les antécédents thérapeutiques du patient aux études en recrutement, puis examinez la pertinence et les critères d’éligibilité avec l’équipe clinique.",
        },
      },
    },
    howItWorks: {
      heading: "C’est simple de commencer",
      description:
        "Pas de configuration complexe ni de formation. Quelques étapes suffisent pour commencer à coordonner les soins.",
      steps: {
        create: {
          step: "1",
          title: "Créez votre compte",
          description:
            "L’inscription est rapide et facile, que vous soyez patient ou aidant : cela prend moins de deux minutes.",
        },
        connect: {
          step: "2",
          title: "Connectez votre cercle de soins",
          description:
            "Les patients peuvent inviter leur famille, leurs amis ou des membres de l'équipe d'aidants à rejoindre leur cercle. Les membres de l'équipe d'aidants acceptent simplement l'invitation pour se connecter.",
        },
        manage: {
          step: "3",
          title: "Gérez votre santé, ensemble",
          description:
            "Déposez vos documents, suivez vos symptômes, échangez en sécurité et recevez des conseils utiles grâce à l’IA.",
        },
      },
    },
    cta: {
      heading: "Commencez dès aujourd’hui à organiser votre parcours de soins.",
      description:
        "Utilisez Polaris pour organiser vos dossiers, préparer vos questions et explorer des informations sur les essais cliniques à vérifier avec votre équipe soignante et les centres d’essai.",
      primaryCta: "Commencer mon parcours gratuitement",
      secondaryCta: "Se connecter",
      footnote:
        "Démarrage gratuit • Sans carte de crédit • Vous gardez le contrôle",
    },
    footer: {
      description:
        "Nous vous aidons, vous et vos proches, à organiser les informations de santé, préparer des questions et coordonner le suivi avec votre équipe soignante.",
      product: {
        title: "Produit",
        links: {
          patients: "Pour patients et familles",
          support: "Pour les équipes de soutien",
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
        title: "Aide",
        links: {
          help: "Centre d'aide",
          contact: "Nous contacter",
        },
      },
      legal:
        "© {year} {app}. Polaris est un produit de DPATH PTE. LTD., une société singapourienne. Tous droits réservés. Ce service est informatif et ne remplace pas un avis médical professionnel, un diagnostic ou un traitement. Consultez toujours votre médecin ou un professionnel de santé qualifié pour toute question médicale.",
    },
  },
  emails: {
    footerCopyright: "© 2025 Polaris. Tous droits réservés.",
    verification: {
      subject: "Vérifiez votre compte Polaris",
      heroTitle: "Bienvenue sur Polaris",
      heroSubtitle: "Votre parcours de santé commence ici",
      heading: "Vérifiez votre adresse e-mail",
      greeting: "Bonjour {name},",
      intro:
        "Merci de vous être inscrit sur Polaris ! Pour finaliser votre inscription et commencer à gérer vos informations de santé, veuillez vérifier votre adresse e-mail en cliquant sur le bouton ci-dessous.",
      action: "Vérifier l'adresse e-mail",
      copyInstruction: "Ou copiez et collez ce lien dans votre navigateur :",
      expiryLabel: "Important :",
      expiryDetail:
        "Ce lien de vérification expirera dans 24 heures pour votre sécurité.",
      ignore:
        "Si vous n'avez pas créé de compte sur Polaris, veuillez ignorer cet e-mail.",
    },
    passwordReset: {
      subject: "Réinitialisez votre mot de passe Polaris",
      heroTitle: "Réinitialisation du mot de passe",
      heroSubtitle: "Sécurisez votre compte",
      heading: "Réinitialisez votre mot de passe",
      greeting: "Bonjour {name},",
      intro:
        "Nous avons reçu une demande de réinitialisation du mot de passe de votre compte Polaris. Si vous avez effectué cette demande, veuillez cliquer sur le bouton ci-dessous pour créer un nouveau mot de passe.",
      action: "Réinitialiser le mot de passe",
      copyInstruction: "Ou copiez et collez ce lien dans votre navigateur :",
      expiryLabel: "Avis de sécurité :",
      expiryDetail:
        "Ce lien de réinitialisation de mot de passe expirera dans 1 heure pour votre protection.",
      ignore:
        "Si vous n'avez pas demandé de réinitialisation de mot de passe, veuillez ignorer cet e-mail. Votre compte reste sécurisé.",
      supportNote:
        "Si vous avez besoin d'une aide supplémentaire, veuillez contacter notre équipe d'assistance.",
    },
    taskReminder: {
      common: {
        greeting: "Bonjour {name},",
        labels: {
          task: "Tâche",
          due: "Échéance",
          priority: "Priorité",
          category: "Catégorie",
          notes: "Notes",
          createdBy: "Créé par",
        },
        cta: "Voir les tâches",
        signature: "Cordialement,\nL'équipe Polaris",
      },
      created: {
        subject: "Nouvelle tâche : {title}",
        heading: "Nouvelle tâche ajoutée",
        intro: "Une nouvelle tâche a été ajoutée :",
        introWithCreator: "Une nouvelle tâche a été ajoutée par {creator} :",
        closing: "Vous pouvez consulter et gérer cette tâche à tout moment.",
      },
      dueSoon: {
        subject: "Rappel : {title} arrive à échéance dans 24 heures",
        heading: "Tâche bientôt à échéance",
        intro:
          "Ceci est un rappel que la tâche suivante arrive à échéance dans 24 heures :",
        closing: "N'oubliez pas de terminer cette tâche avant la date limite !",
      },
      dueUrgent: {
        subject: "Urgent : {title} arrive à échéance dans 1 heure",
        heading: "Rappel de tâche urgente",
        intro: "Cette tâche arrive à échéance dans 1 heure :",
        closing: "Veuillez terminer cette tâche dès que possible !",
      },
    },
    templates: {
      message_received: {
        subject: "Nouveau message sécurisé dans Polaris",
        html: '<div><p>Un nouveau message sécurisé vous attend dans Polaris.</p><p><strong>Envoyé :</strong> {{sentTime}}</p><p>Pour protéger la confidentialité, le contenu du message est disponible uniquement après connexion.</p><p><a href="{{messageUrl}}">Voir le message sécurisé</a></p><p>Cordialement,<br/>L\'équipe Polaris</p></div>',
        text: "Un nouveau message sécurisé vous attend dans Polaris (envoyé {{sentTime}}).\nPour protéger la confidentialité, le contenu du message est disponible uniquement après connexion.\nVoir le message sécurisé : {{messageUrl}}\n\nCordialement,\nL'équipe Polaris",
      },
      caregiver_invitation_sent: {
        subject:
          "{{patientName}} vous a invité à rejoindre son équipe d'aidants",
        html: "<div><p>Bonjour {{caregiverName}},</p><p>{{patientName}} vous a invité à rejoindre son équipe d'aidants sur Polaris.</p><p>Rôle : {{relationship}}</p><p>L'invitation expire le : {{expirationDate}}</p><p><a href=\"{{acceptInvitationUrl}}\">Accepter l'invitation</a></p><p>Cordialement,<br/>L'équipe Polaris</p></div>",
        text: "Bonjour {{caregiverName}},\n{{patientName}} vous a invité à rejoindre son équipe d'aidants.\nRôle : {{relationship}}\nL'invitation expire le : {{expirationDate}}\nAccepter : {{acceptInvitationUrl}}\n\nCordialement,\nL'équipe Polaris",
      },
      caregiver_invitation_accepted: {
        subject: "{{caregiverName}} a accepté votre invitation",
        html: "<div><p>Bonjour {{patientName}},</p><p>{{caregiverName}} a accepté votre invitation.</p><p>E-mail : {{caregiverEmail}}</p><p>Relation : {{relationship}}</p><p><a href=\"{{caregiversUrl}}\">Gérer l'équipe d'aidants</a></p><p>Cordialement,<br/>L'équipe Polaris</p></div>",
        text: "Bonjour {{patientName}},\n{{caregiverName}} a accepté votre invitation.\nE-mail : {{caregiverEmail}}\nRelation : {{relationship}}\nGérer : {{caregiversUrl}}\n\nCordialement,\nL'équipe Polaris",
      },
      caregiver_invitation_cancelled: {
        subject: "{{patientName}} a annulé votre invitation",
        html: "<div><p>Bonjour {{caregiverName}},</p><p>{{patientName}} a annulé son invitation à rejoindre son équipe d'aidants.</p><p>Si cela vous semble inattendu, veuillez le contacter directement.</p><p>Cordialement,<br/>L'équipe Polaris</p></div>",
        text: "Bonjour {{caregiverName}},\n{{patientName}} a annulé son invitation à rejoindre son équipe d'aidants.\nSi cela vous semble inattendu, veuillez le contacter directement.\n\nCordialement,\nL'équipe Polaris",
      },
      caregiver_invitation_resent: {
        subject:
          "Rappel : {{patientName}} vous a invité à rejoindre son équipe d'aidants",
        html: "<div><p>Bonjour {{caregiverName}},</p><p>Ceci est un rappel que {{patientName}} vous a invité à rejoindre son équipe d'aidants.</p><p>Rôle : {{relationship}}</p><p>L'invitation expire le : {{newExpirationDate}}</p><p><a href=\"{{acceptInvitationUrl}}\">Accepter l'invitation</a></p><p>Cordialement,<br/>L'équipe Polaris</p></div>",
        text: "Bonjour {{caregiverName}},\nRappel : {{patientName}} vous a invité à rejoindre son équipe d'aidants.\nRôle : {{relationship}}\nL'invitation expire le : {{newExpirationDate}}\nAccepter : {{acceptInvitationUrl}}\n\nCordialement,\nL'équipe Polaris",
      },
      caregiver_permission_updated: {
        subject: "Vos autorisations pour {{patientName}} ont été mises à jour",
        html: "<div><p>Bonjour {{caregiverName}},</p><p>{{patientName}} a mis à jour vos autorisations.</p><p>Précédent : {{previousPermission}}</p><p>Nouveau : {{newPermission}}</p><p><a href=\"{{supportWorkspaceUrl}}\">Ouvrir l'espace de travail de soutien</a></p><p>Cordialement,<br/>L'équipe Polaris</p></div>",
        text: "Bonjour {{caregiverName}},\n{{patientName}} a mis à jour vos autorisations.\nPrécédent : {{previousPermission}}\nNouveau : {{newPermission}}\nOuvrir l'espace de travail : {{supportWorkspaceUrl}}\n\nCordialement,\nL'équipe Polaris",
      },
      caregiver_access_revoked: {
        subject: "Votre accès à {{patientName}} a été révoqué",
        html: "<div><p>Bonjour {{caregiverName}},</p><p>{{patientName}} a révoqué votre accès à ses informations de santé.</p><p>Si cela est inattendu, veuillez le contacter directement.</p><p>Cordialement,<br/>L'équipe Polaris</p></div>",
        text: "Bonjour {{caregiverName}},\n{{patientName}} a révoqué votre accès à ses informations de santé.\nSi cela est inattendu, veuillez le contacter directement.\n\nCordialement,\nL'équipe Polaris",
      },
      caregiver_manage_access_approved: {
        subject:
          "{{patientName}} a approuvé votre demande d'accès à la gestion",
        html: "<div><p>Bonjour {{caregiverName}},</p><p>{{patientName}} a approuvé votre demande d'accès à la gestion. Vous pouvez maintenant gérer les documents, les messages et les tâches.</p><p><a href=\"{{supportWorkspaceUrl}}\">Ouvrir l'espace de travail de soutien</a></p><p>Cordialement,<br/>L'équipe Polaris</p></div>",
        text: "Bonjour {{caregiverName}},\n{{patientName}} a approuvé votre demande d'accès à la gestion. Vous pouvez maintenant gérer les documents, les messages et les tâches.\nOuvrir l'espace de travail : {{supportWorkspaceUrl}}\n\nCordialement,\nL'équipe Polaris",
      },
      caregiver_manage_access_denied: {
        subject: "{{patientName}} a refusé votre demande d'accès à la gestion",
        html: "<div><p>Bonjour {{caregiverName}},</p><p>{{patientName}} a refusé votre demande d'accès à la gestion. Vous conservez un accès en lecture seule.</p><p><a href=\"{{supportWorkspaceUrl}}\">Ouvrir l'espace de travail de soutien</a></p><p>Cordialement,<br/>L'équipe Polaris</p></div>",
        text: "Bonjour {{caregiverName}},\n{{patientName}} a refusé votre demande d'accès à la gestion. Vous conservez un accès en lecture seule.\nOuvrir l'espace de travail : {{supportWorkspaceUrl}}\n\nCordialement,\nL'équipe Polaris",
      },
      manage_access_request_patient: {
        subject: "{{caregiverName}} a demandé un accès à la gestion",
        html: '<div><p>Bonjour {{patientName}},</p><p>{{caregiverName}} ({{caregiverEmail}}) a demandé un accès de niveau gestion pour aider à trier les documents et les tâches.</p><p><a href="{{dashboardUrl}}">Examiner la demande</a></p><p>Si vous avez déjà répondu, vous pouvez ignorer cet e-mail.</p><p>Cordialement,<br/>L\'équipe Polaris</p></div>',
        text: "Bonjour {{patientName}},\n{{caregiverName}} ({{caregiverEmail}}) a demandé un accès de niveau gestion pour aider à trier les documents et les tâches.\nExaminer la demande : {{dashboardUrl}}\nSi vous avez déjà répondu, vous pouvez ignorer cet e-mail.\n\nCordialement,\nL'équipe Polaris",
      },
      manage_access_request_decision: {
        subject: "Votre demande d'accès à la gestion a été {{decision}}",
        html: "<div><p>Bonjour {{caregiverName}},</p><p>Votre demande d'accès à la gestion pour {{patientName}} a été {{decision}}.</p><p><a href=\"{{dashboardUrl}}\">Ouvrir l'espace de travail</a></p><p>Cordialement,<br/>L'équipe Polaris</p></div>",
        text: "Bonjour {{caregiverName}},\nVotre demande d'accès à la gestion pour {{patientName}} a été {{decision}}.\nOuvrir l'espace de travail : {{dashboardUrl}}\n\nCordialement,\nL'équipe Polaris",
      },
    },
  },
  auth: {
    common: {
      emailLabel: "Adresse e-mail",
      passwordLabel: "Mot de passe",
      nameLabel: "Nom complet",
      newPasswordLabel: "Nouveau mot de passe",
      confirmPasswordLabel: "Confirmer le nouveau mot de passe",
      emailPlaceholder: "votre.email@exemple.com",
      passwordPlaceholder: "Votre mot de passe",
      namePlaceholder: "Votre nom complet",
      forgotPasswordLink: "Mot de passe oublié ?",
      backToSignIn: "Retour à la connexion",
      orContinue: "Ou continuer avec",
      socialLoginWith: "Continuer avec {provider}",
      sessionExpired:
        "Par mesure de sécurité, votre session a expiré. Veuillez vous reconnecter.",
    },
    signIn: {
      title: "Ravi de vous revoir",
      description: "Connectez-vous pour poursuivre votre parcours.",
      button: "Se connecter",
      buttonLoading: "Connexion…",
      noAccount: "Pas encore de compte ?",
      noAccountCta: "Créer un compte",
    },
    signUp: {
      title: "Créer votre compte",
      description:
        "Rejoignez-nous pour accéder à un accompagnement santé personnalisé et bienveillant. L'inscription est gratuite.",
      roleLegend: "Quel est votre profil ?",
      roleHelper:
        "Cela nous permet d’adapter votre expérience. L’équipe d'aidants inclut la famille, les amis et toute personne aidant aux soins.",
      roles: {
        patient: {
          label: "Patient ou proche",
          description:
            "Je gère un parcours de santé pour moi-même ou pour un être cher.",
        },
        caregiver_support: {
          label: "Membre d’une équipe d'aidants",
          description:
            "J’apporte mon aide, des soins ou du soutien à un patient.",
        },
      },
      button: "S’inscrire",
      buttonLoading: "Création du compte…",
      terms: {
        template:
          "En continuant, vous acceptez nos {terms} et notre {privacy}.",
        agreement:
          "Je confirme avoir lu et accepté les {terms} et la {privacy}, et avoir pris connaissance de l’{medicalDisclaimer}.",
        termsLabel: "Conditions d’utilisation",
        privacyLabel: "Politique de confidentialité",
        medicalDisclaimerLabel: "Avis médical",
      },
      hasAccount: "Vous avez déjà un compte ?",
      hasAccountCta: "Connectez-vous",
    },
    forgotPassword: {
      title: "Mot de passe oublié ?",
      description:
        "Pas de souci. Indiquez votre e-mail ci-dessous pour recevoir un lien de réinitialisation.",
      placeholder: "Votre adresse e-mail",
      button: "Envoyer le lien",
      buttonLoading: "Envoi…",
      successToast: "Lien de réinitialisation envoyé à votre e-mail !",
    },
    resetPassword: {
      title: "Nouveau mot de passe",
      description:
        "Choisissez un mot de passe sécurisé pour votre compte (8 caractères minimum).",
      emailLabel: "Adresse e-mail",
      button: "Réinitialiser le mot de passe",
      buttonLoading: "Réinitialisation…",
      successToast:
        "Mot de passe réinitialisé avec succès ! Veuillez vous reconnecter.",
    },
    betterError: {
      metaTitle: "Erreur d’authentification",
      title: "Erreur d’authentification",
      descriptionFallback:
        "Un problème est survenu lors du traitement de votre demande. Veuillez réessayer ou contacter le propriétaire de l’application si le problème persiste.",
      actions: {
        signIn: "Aller à la connexion",
        goHome: "Retour à l’accueil",
      },
      errorCodeTemplate: "Code d’erreur : {code}",
    },
    completeProfile: {
      title: "Bienvenue ! Configurons votre profil.",
      titleTemplate: "Bienvenue, {name} ! Finalisons votre profil.",
      description:
        "Ces quelques détails nous permettront de personnaliser votre espace et de vous proposer les ressources les plus adaptées.",
      roleLegend: "Quel est votre rôle principal ?",
      roleHelper:
        "Cela nous aide à comprendre votre usage de Polaris. Vous pourrez changer ce paramètre plus tard.",
      button: "Terminer le profil",
      buttonLoading: "Enregistrement…",
      errors: {
        agreementRequired:
          "Vous devez accepter les conditions d’utilisation et la politique de confidentialité.",
        saveFailed:
          "Nous n’avons pas encore pu enregistrer votre rôle. Veuillez réessayer.",
      },
    },
    errors: {
      invalidFormData: "Données du formulaire invalides.",
      verifyEmailBeforeSignIn:
        "Veuillez vérifier votre adresse e-mail avant de vous connecter.",
      resendEmail: "Renvoyer l’e-mail",
      signInFailed: "Échec de la connexion.",
      invalidLoginMethod: "Méthode de connexion invalide.",
      unexpectedError: "Une erreur inattendue est survenue.",
      signUpSuccessful:
        "Inscription réussie ! Veuillez vérifier votre e-mail pour le lien de vérification.",
      didntReceiveIt: "Vous ne l’avez pas reçu ?",
    },
    pageTitles: {
      signIn: "Se connecter",
      signUp: "S’inscrire",
    },
    resendVerification: {
      title: "Renvoyer l’e-mail de vérification",
      description:
        "Saisissez votre adresse e-mail pour recevoir un nouveau lien de vérification",
      emailLabel: "Adresse e-mail",
      emailPlaceholder: "email@exemple.com",
      submit: "Envoyer l’e-mail de vérification",
      submitting: "Envoi…",
      tipsTitle: "Vous n'avez pas reçu l’e-mail ?",
      tips: [
        "Vérifiez votre dossier spam ou courrier indésirable",
        "Assurez-vous d’avoir saisi la bonne adresse e-mail",
        "Patientez quelques minutes le temps que l’e-mail arrive",
      ],
      alreadyVerified: "Déjà vérifié ?",
      signInCta: "Se connecter",
      success:
        "E-mail de vérification envoyé ! Vérifiez votre boîte de réception et vos spams.",
      invalidEmail: "Veuillez saisir une adresse e-mail valide",
      failedToSend:
        "Impossible d'envoyer l'e-mail de vérification. Veuillez réessayer.",
    },
  },
  notFound: {
    title: "Introuvable",
    message: "Page introuvable",
    content: "Introuvable",
    detail:
      "La page que vous recherchez n'existe pas ou a été déplacée. Revenons en terrain connu.",
    pageNotFoundDetail: "La page demandée n'a pas pu être trouvée.",
  },
  errors: {
    unexpected: "Une erreur inattendue est survenue.",
    notFound404: "404 Introuvable",
    error: "Erreur",
    generic: "Une erreur est survenue",
    operationFailed: "Échec de l’opération",
    serverConfiguration:
      "Erreur de configuration du serveur. Veuillez réessayer.",
    boundary: {
      title: "Oups ! Une erreur est survenue",
      notFoundTitle: "Page introuvable.",
      unexpectedDetail:
        "Une erreur inattendue s'est produite. Veuillez réessayer.",
      stackTrace: "Trace de la pile",
    },
  },
  validation: {
    password: {
      required: "Le mot de passe est requis.",
      minLength: "Le mot de passe doit contenir au moins 8 caractères.",
      maxLength: "Le mot de passe doit contenir moins de 32 caractères.",
    },
    name: {
      required: "Le nom est requis.",
      minLength: "Le nom doit contenir au moins 3 caractères.",
    },
    adminName: {
      minLength: "Le nom doit contenir au moins 2 caractères.",
      maxLength: "Le nom doit contenir moins de 120 caractères.",
    },
    email: {
      required: "L’adresse email est requise.",
      tooLong: "L’adresse email doit contenir moins de 190 caractères.",
      invalid: "Adresse email invalide.",
    },
    token: {
      required: "Le jeton est requis.",
    },
    agreement: {
      required: "Vous devez accepter les conditions générales.",
    },
    auth: {
      invalidProvider: "Fournisseur de connexion invalide.",
      passwordConfirmationMismatch:
        "Le nouveau mot de passe et la confirmation ne correspondent pas.",
    },
    todos: {
      titleRequired: "Le titre de la tâche est requis.",
      titleMinLength:
        "Le titre de la tâche doit contenir au moins 10 caractères.",
      titleMaxLength:
        "Le titre de la tâche doit contenir moins de 255 caractères.",
      patientIdRequired: "Un identifiant patient valide est requis.",
      dueDateFuture: "La date d’échéance doit être dans le futur.",
    },
    patientInsights: {
      numberInvalid: "Saisissez un nombre valide.",
      valueRequired: "La valeur est requise.",
      valueTooLong: "La valeur est trop longue (500 caractères max.).",
      observationDateRequired: "La date d’observation est requise.",
      dateInvalid: "Saisissez une date valide.",
      biomarkerNameRequired: "Saisissez un nom de biomarqueur.",
      biomarkerNameTooLong: "Le nom du biomarqueur est trop long.",
      unitTooLong: "L’unité doit contenir au maximum 24 caractères.",
      minCannotExceedMax: "Le minimum ne peut pas dépasser le maximum.",
      categoryRequired: "Choisissez une catégorie.",
      categoryTooLong: "La catégorie est trop longue.",
      symptomTooLong: "Gardez le nom du symptôme court.",
      severityInvalid: "Sélectionnez un niveau de sévérité.",
      noteTooLong: "Gardez la note sous 2000 caractères.",
      noteOrSymptomRequired: "Ajoutez une note ou un symptôme à enregistrer.",
      idRequired: "L’identifiant est requis.",
      eventTypeInvalid: "Sélectionnez un type d’événement valide.",
      titleRequired: "Le titre est requis.",
      titleTooLong: "Le titre est trop long (200 caractères max.).",
      descriptionTooLong:
        "La description est trop longue (1000 caractères max.).",
    },
    adminPatients: {
      patientNameRequired: "Le nom du patient est requis.",
      patientRequired: "Le patient est requis.",
      patientIdRequired: "L’ID du patient est requis.",
      supportConnectionRequired: "La connexion de support est requise.",
      relationshipIdRequired: "L’ID de relation est requis.",
      keepUnder190: "Gardez ce champ sous 190 caractères.",
      languageTooLong: "La langue doit contenir moins de 80 caractères.",
      dateFormatYyyyMmDd: "Utilisez le format AAAA-MM-JJ.",
      permissionLevelRequired: "Choisissez un niveau d’autorisation.",
      relationshipTooLong: "La relation doit contenir moins de 120 caractères.",
    },
    file: {
      required: "Le fichier est requis.",
    },
    adminCaregivers: {
      caregiverNameRequired: "Le nom de l'aidant est requis.",
      caregiverRequired: "L'aidant est requis.",
      caregiverIdRequired: "L'identifiant de l'aidant est requis.",
      connectionRequired: "La connexion est requise.",
      relationshipIdRequired: "L'identifiant de la connexion est requis.",
      roleRequired: "Choisissez un rôle.",
      permissionLevelRequired: "Choisissez un niveau de permission.",
      relationshipTooLong:
        "La relation doit comporter moins de 120 caractères.",
    },
    adminUsers: {
      userIdRequired: "L'identifiant de l'utilisateur est requis.",
      amountRequired: "Le montant est requis.",
      amountInvalid: "Saisissez un nombre entier.",
      amountCannotBeZero: "Le montant ne peut pas être nul.",
      amountTooLarge: "Le montant est trop élevé.",
      reasonRequired: "Le motif est requis.",
      reasonTooLong: "Le motif doit comporter moins de 190 caractères.",
    },
  },
  todos: {
    title: "Tâches",
    addTask: "Ajouter une tâche",
    viewAllTasks: "Voir toutes les tâches",
    createTaskTitle: "Nouvelle tâche",
    createTaskDescription: "Définissez une tâche, sa priorité et son échéance.",
    assignedPatientRequired:
      "Vous devez avoir un patient assigné pour créer des tâches.",
    summary: {
      caughtUp: "Vous êtes à jour.",
      pendingTemplate: "Tâches ouvertes : {pending}",
      pendingOverdueTemplate: "Ouvertes : {pending} · En retard : {overdue}",
    },
    emptyState: {
      title: "Aucune tâche pour le moment",
      description:
        "Ajoutez une tâche pour commencer à suivre votre plan de soins.",
    },
    noTasksFound: "Aucune tâche",
    noTasksFoundDetail:
      "Modifiez vos filtres ou créez une tâche pour commencer.",
    filters: {
      allTasks: "Toutes",
      overdue: "En retard",
      dueToday: "Pour aujourd'hui",
      thisWeek: "Cette semaine",
      completed: "Terminées",
      allPriorities: "Toutes priorités",
      urgent: "Urgent",
      high: "Élevée",
      normal: "Normale",
      low: "Basse",
      allCategories: "Toutes catégories",
      medication: "Traitement",
      appointment: "Rendez-vous",
      exercise: "Activité physique",
      diet: "Alimentation",
      labWork: "Analyses",
      other: "Autre",
    },
    form: {
      taskTitle: "Intitulé",
      taskTitlePlaceholder: "Que faut-il faire ?",
      priority: "Priorité",
      selectPriority: "Choisir la priorité",
      category: "Catégorie",
      selectCategory: "Choisir la catégorie",
      dueDate: "Échéance (optionnel)",
      notes: "Notes (optionnel)",
      notesPlaceholder: "Détails, instructions ou remarques…",
      addTask: "Ajouter",
      addingTask: "Ajout…",
      patient: "Patient",
      selectPatient: "Sélectionner un patient",
    },
    item: {
      overdueBy: "Retard :",
      due: "Pour le",
      overdueByTemplate: "En retard de {distance}",
      dueToday: "À faire aujourd’hui",
      dueTemplate: "Échéance {distance}",
    },
    errors: {
      patientRequired: "Le patient est requis.",
      todoNotFound: "Tâche introuvable.",
      accessDenied: "Accès refusé.",
    },
    apiErrors: {
      todoIdRequired: "L’identifiant de la tâche est requis.",
    },
  },
  userNav: {
    homePage: "Accueil",
    accountSettings: "Paramètres",
    adminPanel: "Administration",
    logout: "Se déconnecter",
    avatarAlt: "Votre avatar",
  },
  admin: {
    nav: {
      dashboard: "Accueil",
      users: "Utilisateurs",
      patients: "Patients",
      systemSettings: "Système",
      roles: "Rôles",
      permissions: "Permissions",
      settings: "Paramètres",
      cache: "Cache",
      auditLog: "Journal d'audit",
      caregivers: "Aidants",
    },
    userMenu: {
      accountSettings: "Paramètres",
      logout: "Déconnexion",
      avatarAlt: "Avatar",
    },
    cache: {
      description:
        "Gérez et surveillez les performances et le stockage du cache LLM",
      actions: {
        refresh: "Actualiser",
        clearExpired: "Purger expirées",
        clearAll: "Tout purger",
      },
      dialogs: {
        clearExpired: {
          title: "Purger les entrées expirées ?",
          description:
            "Supprime les entrées de cache dont la date d’expiration est passée.",
        },
        clearAll: {
          title: "Purger toutes les entrées du cache ?",
          description:
            "Supprime toutes les entrées du cache LLM. Cela peut augmenter la latence et le coût jusqu’à ce que le cache se réchauffe à nouveau.",
        },
        clearNamespace: {
          title: "Purger l’espace de noms ?",
          descriptionTemplate:
            "Cela supprime toutes les entrées du cache dans {namespace}.",
        },
      },
      metrics: {
        namespaces: "Espaces de noms",
        totalEntries: "Entrées totales",
        expiredEntries: "Entrées expirées",
        totalSize: "Taille totale",
      },
      table: {
        title: "Espaces de noms du cache",
        headers: {
          namespace: "Espace de noms",
          entries: "Entrées",
          expired: "Expirées",
          size: "Taille",
          lastUpdated: "Dernière mise à jour",
          nextExpiry: "Prochaine expiration",
          actions: "Actions",
        },
        empty: "Aucune entrée de cache trouvée.",
      },
    },
    caregivers: {
      professional: "Professionnel",
      professionalBadge: "Pro",
      notProfessional: "Non professionnel",
      detail: {
        deleteAccount: "Supprimer le compte de l’aidant",
        joinedTemplate: "Inscrit {relative}",
        lastUpdatedTemplate: "Dernière mise à jour {relative}",
        roleLabel: "Rôle",
        professionalLabel: "Adhésion",
        professionalGrantedByTemplate: "Accordée par {name} le {date}",
        statusLabel: "Statut",
        statusActive: "Actif",
        statusBanned: "Banni",
        patientsDescription:
          "Gérez les patients auxquels cet aidant peut accéder.",
        patientsEmpty: "Aucun patient connecté pour le moment.",
      },
      pageTitle: "Aidants",
      activeRecordsTemplate: {
        singular: "1 aidant.",
        pluralTemplate: "{count} aidants.",
      },
      toasts: {
        deleted: "Aidant supprimé.",
        deleteFailed: "Impossible de supprimer l'aidant.",
      },
      apiErrors: {
        "email-already-exists":
          "Un utilisateur avec cette adresse e-mail existe déjà.",
        "email-already-in-use":
          "Un autre utilisateur utilise déjà cette adresse e-mail.",
        "invalid-role": "Choisissez un rôle d'aidant valide.",
        "caregiver-delete-failed":
          "Échec de la suppression de l'aidant. Veuillez réessayer ou contacter le support.",
        "caregiver-load-failed":
          "Impossible de charger les détails de l'aidant. Veuillez réessayer.",
        "caregiver-not-found": "Aidant introuvable.",
        "patient-email-required": "L'adresse e-mail du patient est requise.",
        "patient-not-found": "Patient introuvable.",
        "patient-email-not-patient":
          "Cette adresse e-mail appartient à un compte non-patient.",
        "connection-already-exists":
          "Cet aidant est déjà connecté à ce patient.",
        "connection-load-failed": "Impossible de charger la connexion patient.",
        "connection-not-found": "Connexion patient introuvable.",
      },
      create: {
        title: "Nouvel aidant",
        description: "Créer un nouveau compte aidant",
        addCaregiver: "Ajouter un aidant",
        fullName: "Nom complet",
        email: "E-mail",
        role: "Rôle",
        create: "Créer l'aidant",
        creating: "Création de l'aidant…",
        placeholders: {
          name: "Alex Chen",
          email: "aidant@example.com",
          role: "Sélectionner un rôle",
        },
        toasts: {
          added: "Aidant ajouté.",
          saveFailed: "Impossible d'enregistrer l'aidant.",
        },
      },
      edit: {
        trigger: "Modifier le profil",
        title: "Modifier l'aidant",
        description:
          "Mettre à jour les informations de l'aidant. Les modifications s'appliquent à tous les patients connectés.",
        professionalMembership: "Adhésion professionnelle",
        professionalMembershipDescription:
          "Accorde l’accès à des outils exclusifs pour les professionnels (export HIS/EMR et rapports d’éducation patient).",
        save: "Enregistrer les modifications",
        saving: "Enregistrement…",
        toasts: {
          updated: "Aidant mis à jour.",
          updateFailed: "Impossible de mettre à jour l'aidant.",
        },
      },
      table: {
        emptyMessage: "Aucun aidant pour le moment.",
        notAvailable: "—",
        search: {
          placeholder: "Rechercher par nom ou e-mail",
          ariaLabel: "Rechercher des aidants",
          clearFilterAriaLabel: "Effacer le filtre",
        },
        columns: {
          caregiver: "Aidant",
          professional: "Professionnel",
          patients: "Patients",
          createdAt: "Créé le",
        },
        filters: {
          professional: "Professionnel",
          professionalBadge: "Pro",
          notProfessional: "Non professionnel",
        },
        patients: {
          activeTemplate: "Actifs : {count}",
          pendingTemplate: "En attente : {count}",
        },
        actions: {
          open: "Ouvrir",
          remove: "Supprimer",
        },
        membershipDialog: {
          title: "Révoquer l'adhésion professionnelle ?",
          description:
            "Cet aidant perdra l'accès aux outils réservés aux professionnels. Les données patients existantes restent inchangées.",
          confirm: "Révoquer l'adhésion",
        },
        deleteDialog: {
          title: "Supprimer le compte aidant ?",
          description:
            "Cette action supprime l'aidant et ses connexions patients. Cette action est irréversible.",
          cancel: "Annuler",
          confirm: "Supprimer",
        },
      },
      patients: {
        table: {
          headers: {
            patient: "Patient",
            relationship: "Relation",
            permissions: "Permissions",
            status: "Statut",
            invited: "Invité le",
            actions: "Actions",
          },
        },
        removeDialog: {
          title: "Supprimer la connexion patient ?",
          description: "L'accès à ce patient sera immédiatement révoqué.",
        },
        toasts: {
          removed: "Connexion patient supprimée.",
          removeFailed: "Impossible de supprimer la connexion.",
        },
        add: {
          trigger: "Ajouter un patient",
          title: "Connecter un patient",
          description:
            "Donner à cet aidant l'accès à l'espace de travail d'un patient.",
          fields: {
            relationship: "Relation (facultatif)",
            permissions: "Permissions",
            status: "Statut",
          },
          placeholders: {
            email: "patient@example.com",
            relationship: "ex. Aidant principal",
            accessLevel: "Sélectionner le niveau",
            status: "Sélectionner le statut",
          },
          accessLevels: {
            view: "Consultation seule",
            edit: "Peut gérer",
          },
          statuses: {
            pending: "En attente",
            accepted: "Accepté",
            revoked: "Révoqué",
          },
          actions: {
            connect: "Connecter le patient",
            connecting: "Connexion en cours…",
          },
          toasts: {
            added: "Patient connecté.",
            addFailed: "Impossible de connecter le patient.",
          },
        },
        edit: {
          title: "Modifier l'accès",
          descriptionTemplate:
            "Ajuster les permissions ou le statut de {name}.",
          fields: {
            relationship: "Relation (facultatif)",
            permissions: "Permissions",
            status: "Statut",
          },
          placeholders: {
            relationship: "ex. Aidant principal",
            accessLevel: "Sélectionner le niveau",
            status: "Sélectionner le statut",
          },
          accessLevels: {
            view: "Consultation seule",
            edit: "Peut gérer",
          },
          statuses: {
            pending: "En attente",
            accepted: "Accepté",
            revoked: "Révoqué",
          },
          actions: {
            save: "Enregistrer",
            saving: "Enregistrement…",
          },
          toasts: {
            updated: "Connexion mise à jour.",
            updateFailed: "Impossible de mettre à jour la connexion.",
          },
        },
      },
    },
    users: {
      table: {
        reservedTemplate: "{count} réservés",
        emptyMessage: "Aucun utilisateur trouvé.",
        selection: {
          selectAllAria: "Tout sélectionner",
          selectRowAria: "Sélectionner la ligne",
        },
        search: {
          placeholder: "Rechercher par nom",
          ariaLabel: "Rechercher par nom",
          clearFilterAriaLabel: "Effacer le filtre",
        },
        actions: {
          adjustCredits: "Ajuster les crédits",
        },
        columns: {
          user: "Utilisateur",
          id: "ID",
          role: "Rôle",
          proxyOwner: "Propriétaire du mandataire",
          proxyStatus: "Statut du mandataire",
          status: "Statut",
          emailVerified: "E-mail vérifié",
          createdAt: "Créé le",
          credits: "Crédits",
          rowActions: "Actions",
        },
        roles: {
          admin: "Administrateur",
          user: "Utilisateur",
        },
        status: {
          active: "Actif",
          banned: "Banni",
        },
        proxy: {
          badge: "Mandataire",
          ownerLabel: "Propriétaire",
          noOwner: "Aucun propriétaire",
          status: {
            proxy: "Mandataire",
            regular: "Régulier",
          },
        },
        emailVerified: {
          verified: "Vérifié",
          notVerified: "Non vérifié",
        },
        deleteDialog: {
          title: "Êtes-vous absolument sûr ?",
          descriptionTemplate:
            "Cette action est irréversible. Cela supprimera définitivement {count} utilisateur{suffix} sélectionné.",
          suffixPlural: "s",
        },
      },
      credits: {
        dialog: {
          reservedTemplate: "{count} réservés",
          titleTemplate: "Ajuster les crédits de {name}",
          description:
            "Ajouter ou déduire des crédits achetés. Cela ne modifie pas les crédits d'essai gratuit.",
          currentBalance: "Solde actuel",
          amountLabel: "Montant de l'ajustement",
          amountHelper:
            "Utilisez un nombre positif pour ajouter des crédits, ou un nombre négatif pour en déduire.",
          reasonLabel: "Motif",
          reasonPlaceholder:
            "ex. crédit de bonne volonté pour interruption de service",
          submit: "Appliquer l'ajustement",
          submitting: "Application en cours…",
        },
        toasts: {
          updated: "Crédits mis à jour.",
          updateFailed: "Impossible de mettre à jour les crédits.",
        },
        apiErrors: {
          forbidden: "Interdit",
          userNotFound: "Utilisateur introuvable.",
          insufficientBalance: "Solde insuffisant pour la déduction.",
          unknown: "Une erreur s'est produite.",
        },
      },
    },
    patients: {
      create: {
        title: "Nouveau patient",
        description: "Créer un nouveau dossier patient",
        addPatient: "Ajouter un patient",
        fullName: "Nom complet",
        email: "E-mail",
        preferredName: "Nom d'usage",
        preferredLanguage: "Langue préférée",
        primaryDiagnosis: "Diagnostic principal",
        diagnosisStage: "Stade du diagnostic",
        careFacility: "Établissement de soins",
        oncologyLead: "Oncologue référent",
        dateOfBirth: "Date de naissance",
        cancel: "Annuler",
        create: "Créer le patient",
        creating: "Création du patient…",
        placeholders: {
          name: "Jordan Matthews",
          email: "patient@example.com",
          optional: "Facultatif",
        },
        toasts: {
          added: "Patient ajouté.",
          saveFailed: "Impossible d'enregistrer le patient.",
        },
      },
      edit: {
        title: "Modifier le patient",
        description: "Mettre à jour les informations du patient",
        save: "Enregistrer les modifications",
        saving: "Enregistrement…",
        trigger: "Modifier le profil",
        toasts: {
          updated: "Patient mis à jour.",
          updateFailed: "Impossible de mettre à jour le patient.",
        },
      },
      pageTitle: "Patients",
      activeRecordsTemplate: {
        singular: "1 dossier actif.",
        pluralTemplate: "{count} dossiers actifs.",
      },
      toasts: {
        deleted: "Patient retiré.",
        deleteFailed: "Impossible de supprimer le patient.",
      },
      apiErrors: {
        "email-already-exists": "Un utilisateur avec cet e-mail existe déjà.",
        "email-already-in-use": "Un autre utilisateur utilise déjà cet e-mail.",
        "patient-delete-failed":
          "Échec de la suppression du patient. Veuillez réessayer ou contacter le support.",
        "patient-load-failed":
          "Impossible de charger les informations du patient. Veuillez réessayer.",
        "patient-not-found": "Patient introuvable.",
        "support-email-required": "L'e-mail du membre de soutien est requis.",
        "support-email-not-caregiver":
          "Cet e-mail appartient à un compte qui n'est pas un aidant.",
        "support-member-create-failed":
          "Impossible de créer le membre de soutien.",
        "support-connection-already-exists":
          "Ce membre de soutien a déjà une connexion.",
        "support-connection-load-failed":
          "Impossible de charger la connexion de soutien.",
        "support-connection-not-found": "Connexion de soutien introuvable.",
      },
      detail: {
        joinedTemplate: "Inscrit {relative}",
        lastUpdatedTemplate: "Dernière mise à jour {relative}",
        supportTeamDescription: "Gérer l’accès des aidants et les invitations.",
        supportTeamEmpty: "Aucun membre de soutien pour le moment.",
        deleteRecord: "Supprimer le dossier patient",
      },
      support: {
        table: {
          headers: {
            supportMember: "Membre de soutien",
            relationship: "Lien",
            permissions: "Permissions",
            status: "Statut",
            invited: "Invité",
            actions: "Actions",
          },
          fallbackSupportMember: "Membre de soutien",
        },
        removeDialog: {
          title: "Retirer le membre de soutien ?",
          description: "Il perdra immédiatement l’accès à ce patient.",
        },
        toasts: {
          removed: "Membre de soutien retiré.",
          removeFailed: "Impossible de retirer le membre.",
        },
        add: {
          trigger: "Ajouter un membre de soutien",
          title: "Inviter des aidants",
          description:
            "Connectez des aidants, des membres de la famille ou des cliniciens à ce patient.",
          fields: {
            relationship: "Relation (facultatif)",
            permissions: "Permissions",
            status: "Statut",
          },
          placeholders: {
            email: "support@example.com",
            relationship: "ex. Sœur, Oncologue",
            accessLevel: "Sélectionner le niveau",
            status: "Sélectionner le statut",
          },
          accessLevels: {
            view: "Consultation seule",
            edit: "Peut gérer",
          },
          statuses: {
            pending: "En attente",
            accepted: "Accepté",
            revoked: "Révoqué",
          },
          actions: {
            invite: "Inviter un soutien",
            inviting: "Invitation en cours…",
          },
          toasts: {
            added: "Membre de soutien ajouté.",
            addFailed: "Impossible d'ajouter le membre de soutien.",
          },
        },
        edit: {
          title: "Modifier l'accès",
          descriptionTemplate:
            "Ajuster les permissions ou le statut de {name}.",
          supportMemberFallback: "le membre de soutien",
          fields: {
            relationship: "Relation (facultatif)",
            permissions: "Permissions",
            status: "Statut",
          },
          placeholders: {
            relationship: "ex. Sœur",
            accessLevel: "Sélectionner le niveau",
            status: "Sélectionner le statut",
          },
          accessLevels: {
            view: "Consultation seule",
            edit: "Peut gérer",
          },
          statuses: {
            pending: "En attente",
            accepted: "Accepté",
            revoked: "Révoqué",
          },
          actions: {
            save: "Enregistrer",
            saving: "Enregistrement…",
          },
          toasts: {
            updated: "Membre de soutien mis à jour.",
            updateFailed: "Impossible de mettre à jour le membre de soutien.",
          },
        },
      },
      table: {
        emptyMessage: "Aucun patient pour le moment.",
        notAvailable: "—",
        search: {
          placeholder: "Rechercher par nom ou e-mail",
          ariaLabel: "Rechercher des patients",
          clearFilterAriaLabel: "Effacer le filtre",
        },
        columns: {
          patient: "Patient",
          diagnosis: "Diagnostic",
          supportTeam: "Aidants",
          createdAt: "Créé le",
          preferredTemplate: "Préféré : {name}",
        },
        supportTeam: {
          activeTemplate: "Actifs : {count}",
          pendingTemplate: "En attente : {count}",
        },
        actions: {
          open: "Ouvrir",
          remove: "Supprimer",
        },
        deleteDialog: {
          title: "Supprimer le dossier patient ?",
          description:
            "Cette action supprime le patient, ses documents et ses connexions d'accompagnement. Cette action est irréversible.",
          cancel: "Annuler",
          confirm: "Supprimer",
        },
      },
    },
    dashboard: {
      metaTitle: "Accueil",
      breadcrumb: "Accueil",
      greetingTemplate: "👋 Bonjour, {name}",
      description:
        "Supervisez les opérations de contribution R&D, les campagnes, les exports et les paiements.",
      ...adminDashboardUiFallback,
      metrics: {
        totalCampaigns: {
          title: "Campagnes",
          helper: "Programmes actifs",
        },
        activeConsents: {
          title: "Consentements actifs",
          helper: "Approbations par campagne",
        },
        pendingExports: {
          title: "Exports en attente",
          helper: "Tâches en file ou en cours",
        },
        pendingPayouts: {
          title: "Paiements en attente",
          helper: "Transactions à traiter",
        },
      },
      campaignManagement: {
        title: "Pilotage des campagnes",
        description:
          "Suivez l'état, les consentements et déclenchez les paiements.",
        headers: {
          campaign: "Campagne",
          reward: "Récompense",
          consents: "Consentements",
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
        lastExportEmpty: "Aucun",
        statusSelectLabel: "Statut de la campagne",
        statuses: {
          draft: "Brouillon",
          active: "Actif",
          paused: "En pause",
          archived: "Archivée",
          completed: "Terminée",
        },
        queuePayouts: {
          idle: "Mettre en file",
          pending: "Traitement…",
        },
      },
      recentConsents: {
        title: "Derniers consentements",
        description: "Revue des approbations et exports manuels.",
        headers: {
          patient: "Patient",
          campaign: "Campagne",
          status: "Statut",
          updated: "MAJ",
          export: "Export",
        },
        statusActive: "Actif",
        statusRevoked: "Révoqué",
        patientUnknown: "Inconnu",
        emailUnknown: "Sans e-mail",
        exportButtons: {
          idle: "Exporter",
          pending: "En cours…",
        },
      },
      audit: {
        title: "Journal d'audit",
        description: "Activité récente de contribution R&D",
        realtime: "Temps réel",
        empty: "Aucune entrée.",
        actorSystem: "Système",
        viewFullLog: "Voir tout le journal",
      },
      exportJobs: {
        title: "Tâches d'export",
        description: "Exports en attente ou en cours",
        empty: "Aucune tâche.",
        requestedByTemplate: "Par {name}",
        created: "Créé",
        completed: "Terminé",
        notAvailable: "—",
        statuses: {
          pending: "En attente",
          processing: "Traitement",
          completed: "Terminé",
          failed: "Échoué",
        },
        errors: {
          export_section_required:
            "Au moins une section d'exportation doit être sélectionnée.",
          consent_required:
            "Le consentement du patient est requis avant d'exporter les données de la campagne.",
          unexpected_error: "Erreur inattendue.",
        },
      },
      paymentBatches: {
        title: "Lots de paiement",
        description: "Soumissions récentes",
        empty: "Aucun lot.",
        batchLabelTemplate: "Lot {id}",
        itemCountTemplate: "{count} éléments",
        submitted: "Soumis",
        notes: "Notes",
        noNotes: "—",
        statuses: {
          pending: "En attente",
          processing: "Traitement",
          completed: "Terminé",
          failed: "Échoué",
        },
      },
      toasts: {
        statusUpdated: "Statut mis à jour",
        statusUpdateFailed: "Échec de la mise à jour",
        payoutQueued: "Paiement mis en file",
        payoutQueueFailed: "Échec de la mise en file",
        exportRequested: "Export demandé",
        exportRequestFailed: "Échec de la demande",
      },
      apiErrors: {
        forbidden: "Accès interdit",
        missingIntent: "Intention manquante.",
        campaignReferenceMissing: "Référence de campagne manquante.",
        invalidCampaignStatus: "Statut de campagne invalide.",
        campaignNotFound: "Campagne introuvable.",
        statusRequired: "Le statut est requis.",
        patientReferenceMissing: "Référence patient manquante.",
        patientConsentRequired:
          "Le patient n'a pas de consentement actif pour cette campagne.",
        noPendingRewards:
          "Aucune récompense en attente n'est disponible pour cette campagne.",
        unsupportedIntent:
          "Intention d’administration pour la contribution R&D non prise en charge.",
        internalServerError: "Erreur interne du serveur.",
      },
    },
    auditLog: {
      metaTitle: "Journal d'audit",
      breadcrumb: "Journal d'audit",
      title: "Journal d'audit",
      description:
        "Journal d’audit complet pour le suivi de la conformité et de la sécurité",
      stats: {
        totalEntries: "Total des entrées",
        uniqueActors: "Acteurs uniques",
        uniquePatients: "Patients uniques",
        last24Hours: "Dernières 24 heures",
      },
      export: {
        title: "Export",
        fields: {
          format: "Format",
          actor: "Acteur",
          action: "Action",
          resourceType: "Type de ressource",
          startDate: "Date de début",
          endDate: "Date de fin",
        },
        formats: {
          csv: "CSV",
          json: "JSON",
        },
        download: "Télécharger l’export",
      },
      common: {
        allActors: "Tous les acteurs",
        allActions: "Toutes les actions",
        allResourceTypes: "Tous les types",
      },
      filters: {
        title: "Filtres",
        actor: "Acteur",
        action: "Action",
        resourceType: "Type de ressource",
        patientId: "ID patient",
        patientIdPlaceholder: "Saisir l’ID patient",
        clear: "Effacer les filtres",
      },
      entries: {
        titleTemplate: "Entrées d’audit ({total} au total)",
        empty: "Aucune entrée d’audit ne correspond à vos filtres.",
        actorSystem: "Système",
        patientTemplate: "Patient : {name} ({email})",
        resourceTemplate: "Ressource : {resourceId}",
        headers: {
          action: "Action",
          actor: "Auteur",
          patient: "Patient",
          resource: "Ressource",
          date: "Date",
        },
      },
      relativeFallback: "récemment",
    },
  },
  supportWorkspace: {
    queue: {
      metaTitle: "Espace de soutien",
      subtitle: {
        caughtUp: "Vous êtes à jour.",
        trackingTemplate:
          "Suivi de {count} patients nécessitant une attention.",
      },
      welcomeTemplate: "Bon retour, {name}",
      welcomeFallbackName: "Équipe d'aidants",
      stats: {
        patientsInView: {
          label: "Patients affichés",
          help: "Selon vos filtres",
        },
        highPriority: {
          label: "Priorité élevée",
          help: "Alertes élevées ou critiques",
        },
        unreadMessages: {
          label: "Messages non lus",
          help: "Fils en attente de réponse",
        },
        pendingInvites: {
          label: "Invitations en attente",
          help: "Accès à relancer",
        },
      },
      controls: {
        title: "Contrôles de la file",
        description:
          "Ajustez les filtres, recherchez un patient et actualisez la vue.",
        searchPlaceholder: "Rechercher des patients",
        searchAriaLabel: "Rechercher des patients",
        searchButton: "Rechercher",
        sortAriaLabel: "Trier la file",
        sortPlaceholder: "Trier la file",
        sortOptions: {
          attention: "Ordre par défaut",
          severity: "Sévérité la plus élevée",
          unread: "Le plus d’éléments non lus",
          name: "Nom A–Z",
        },
        refresh: "Actualiser la file",
        refreshing: "Actualisation…",
        configureAlerts: "Configurer les alertes",
      },
      filters: {
        labels: {
          all: "Tous",
          unread: "Non lus",
          high: "Priorité élevée",
          "pending-invite": "Invitations en attente",
        },
        descriptions: {
          all: "Tous les patients ayant un signal d’attention ouvert.",
          unread: "Patients avec des messages de support non lus.",
          high: "Afficher uniquement les alertes élevées/critiques.",
          "pending-invite":
            "Invitations non acceptées ou changements d’accès à relancer.",
        },
      },
      empty: {
        title: "Aucun patient ne nécessite d’attention",
        description:
          "Lorsque de nouveaux messages, tâches ou documents arrivent, ils apparaîtront ici automatiquement.",
      },
      pagination: {
        template: "Page {page} sur {totalPages} · {total} {unit}",
        unitSingular: "patient",
        unitPlural: "patients",
        previous: "Précédent",
        next: "Suivant",
      },
      patientCard: {
        needsAttention: "Nécessite une attention",
        counts: {
          messages: "Messages",
          tasks: "Tâches",
          documents: "Documents",
        },
        openWorkspace: "Ouvrir l’espace",
        openWorkspaceAria: "Ouvrir l’espace pour {name}",
      },
      attentionSummary: {
        unread_message: {
          label: "Message non lu",
          singular: "1 message non lu",
          pluralTemplate: "{count} messages non lus",
        },
        overdue_todo: {
          label: "Tâche en retard",
          singular: "1 tâche en retard",
          pluralTemplate: "{count} tâches en retard",
        },
        due_soon_todo: {
          label: "Tâche bientôt due",
          singular: "1 tâche bientôt due",
          pluralTemplate: "{count} tâches bientôt dues",
        },
        new_document: {
          label: "Nouveau document",
          singular: "1 nouveau document",
          pluralTemplate: "{count} nouveaux documents",
        },
        manual_review: {
          label: "Revue manuelle",
        },
        pending_invite: {
          label: "Invitation en attente",
        },
        guideline_alert: {
          label: "Alerte interprétation des recommandations",
        },
        compliance_audit: {
          label: "Audit de conformité",
        },
      },
      attentionReasons: {
        unread_message: "Message non lu",
        overdue_todo: "Tâche en retard",
        due_soon_todo: "Tâche bientôt due",
        new_document: "Nouveau document",
        manual_review: "Revue manuelle",
        pending_invite: "Invitation en attente",
        guideline_alert: "Alerte interprétation des recommandations",
        compliance_audit: "Audit de conformité",
      },
      attentionReasonDescriptions: {
        unread_message:
          "Un patient ou un aidant a envoyé un nouveau message qui n’a pas été pris en compte.",
        overdue_todo:
          "Une tâche de soutien assignée à ce patient a dépassé sa date d’échéance.",
        due_soon_todo:
          "Une tâche approche de sa date d’échéance dans les 48 heures.",
        new_document:
          "Un document récemment téléversé nécessite une revue ou une approbation d’extraction.",
        manual_review:
          "Un administrateur ou un processus automatisé a signalé ce patient pour une revue manuelle.",
        pending_invite:
          "Une invitation n’a pas été acceptée et approche de son expiration.",
        guideline_alert:
          "Des résultats de recommandations ou de second avis nécessitent une attention.",
        compliance_audit:
          "La conformité ou la sécurité a signalé une activité inhabituelle à investiguer.",
      },
      severities: {
        critical: "Critique",
        high: "Priorité élevée",
        medium: "Priorité moyenne",
        low: "Priorité basse",
      },
      sla: {
        overdue: "SLA dépassé",
        due: "SLA dû {time}",
        remaining: "{time} restant",
      },
    },
    layout: {
      metaTitle: "Espace patient",
      backToPatients: "Retour aux patients",
      overviewDescription: "Aperçu et centre de collaboration pour ce patient.",
      fallbackPatientName: "Patient",
      idLabelTemplate: "ID · {id}",
      preferredNameLabel: "Prénom d’usage",
      preferredNameFallback: "Non renseigné",
      signedInAsLabel: "Connecté en tant que",
      signedInAsFallback: "Équipe d'aidants",
      primaryDiagnosisLabel: "Diagnostic principal",
      primaryDiagnosisFallback: "Non renseigné",
      contextPrompt: "Besoin de plus de contexte ?",
      manageSupportTeam: "Gérer l'équipe d'aidants",
      shortcuts: {
        title: "Raccourcis de l’espace",
        description: "Accéder rapidement aux onglets et outils fréquents.",
      },
      tabs: {
        summary: "Synthèse",
        documents: "Documents",
        messages: "Messages",
        tasks: "Tâches",
        access: "Accès",
        "research-contribution": "Contribution R&D",
        guidelines: "Interprétations des recommandations",
        trials: "Essais cliniques",
        biomarkers: "Biomarqueurs",
        timeline: "Chronologie",
        assistant: "Assistant IA",
        "self-reports": "Auto-déclarations",
        "deep-search": "Recherche avancée",
        "second-opinion": "Second avis",
        "molecular-tumor-board": "Interprétations de pathologie moléculaire",
      },
      categories: {
        overview: "Vue d'ensemble",
        care: "Coordination des soins",
        clinical: "Analyse clinique",
        aiTools: "Intelligence IA",
        settings: "Paramètres",
        navigation: "Menu de l'espace de travail",
        patientWorkspace: "Espace de travail du patient",
      },
    },
    molecularTumorBoard: {
      cardTitle: "Interprétations de pathologie moléculaire",
      cardDescription:
        "Consulter les interprétations de pathologie moléculaire du patient.",
      viewOnlyTitle: "Accès en lecture seule",
      viewOnlyDescription:
        "Vous disposez d'un accès en lecture seule aux interprétations de pathologie moléculaire de ce patient. Vous ne pouvez pas générer ni actualiser de rapports.",
      sourcesTitle: "Rapports requis",
      sourcesDescription:
        "Ces rapports doivent être disponibles (et extraits) avant qu'une interprétation puisse être générée.",
      historyTitle: "Historique",
      historyDescription:
        "Interprétations de pathologie moléculaire précédentes.",
      empty: "Aucune interprétation de pathologie moléculaire pour le moment.",
      reportTitle: "Rapport",
      reportDescription:
        "Afficher le statut et l'interprétation générée de la dernière analyse de pathologie moléculaire.",
    },
    assistant: {
      bannerTitle: "Historique Assistant IA (Consultation)",
      bannerDescription:
        "Vous visualisez les échanges entre le patient et son assistant. En tant que membre de l'équipe d'aidants, vous ne pouvez pas intervenir ici.",
      cardTitle: "Assistant IA",
      cardDescription:
        "Retrouvez ici les conversations du patient avec l'assistant.",
      empty: "Le patient n'a pas encore échangé avec l'assistant.",
      sidebarTitle: "Conversations",
      threadFallbackTitle: "Conversation sans titre",
      startedTemplate: "Débuté {distance}",
      selectThread: "Sélectionnez une conversation pour l'afficher",
      noMessages: "Aucun message ici.",
      readOnlyNote:
        "Consultation seule. L'équipe d'aidants ne peut pas envoyer de messages dans ce fil.",
    },
    messages: {
      noThreadTitle: "Messagerie",
      noThreadDescription:
        "Aucun échange pour l'instant. Le fil sera créé dès l'envoi de votre premier message.",
      conversationTitleTemplate: "Échange avec {name}",
      unreadBadgeTemplate: "{count} non lus",
      emptyState: "Aucun message. Lancez la discussion ci-dessous.",
      senderLabels: {
        patient: "Patient",
        you: "Vous",
      },
      statusLabels: {
        read: "Lu",
        sent: "Envoyé",
        sending: "Envoi en cours",
        delivered: "Remis",
      },
      errors: {
        "patient-id-required": "L’identifiant patient est requis.",
        "invalid-request": "Requête invalide",
        "content-required": "Le message ne peut pas être vide",
        "send-failed": "Échec de l’envoi du message",
        "invalid-action": "Action invalide",
        "manage-required":
          "Autorisations insuffisantes. Accès de gestion requis.",
      },
      selectThreadPrompt: "Choisissez une conversation",
      quickRepliesLabel: "Réponses rapides :",
      quickRepliesPlaceholder: "Choisir un modèle",
      textareaPlaceholder: "Votre message…",
      send: "Envoyer",
      sending: "Envoi…",
      cannedResponses: {
        followUp: {
          label: "Suivi nécessaire",
          content:
            "Bonjour, il me semble qu'un point de suivi est nécessaire. Pourriez-vous m'en dire plus ?",
        },
        documentsReviewed: {
          label: "Documents vus",
          content:
            "J'ai bien pris connaissance de vos documents. Tout semble en ordre, n'hésitez pas si vous avez des questions.",
        },
        appointmentReminder: {
          label: "Rappel rdv",
          content:
            "Petit rappel pour votre prochain rendez-vous. Merci de me confirmer que c'est toujours bon pour vous.",
        },
        thankYou: {
          label: "Merci",
          content:
            "Merci pour ces informations. Je regarde ça et je reviens vers vous très vite.",
        },
      },
      formatRelativeFallbacks: {
        unknown: "inconnu",
        recently: "récemment",
      },
      threadStartedTemplate: "Débuté {distance}",
      noConversationSelected:
        "Sélectionnez une conversation pour voir les messages",
      statusAriaTemplate: "Message {status}",
    },
    guidelines: {
      generatedTemplate: "Généré {time}",
      unknownTime: "inconnu",
      viewOnlyTitle: "Accès en consultation",
      viewOnlyDescription:
        "Vous avez un accès en lecture seule aux recommandations de ce patient. Vous ne pouvez pas lancer de nouvelles analyses ni sélectionner des recommandations.",
      cardTitle: "Analyse des recommandations NCCN",
      cardDescription:
        "Consultez l’analyse des recommandations basée sur les guides cliniques NCCN.",
      languageToggle: {
        legend: "Langue d’affichage",
        modes: {
          patient: "Langue du patient",
          my: "Ma langue",
        },
        translating: "Traduction…",
        errors: {
          translationFailed:
            "Impossible de traduire le rapport. Veuillez réessayer.",
        },
      },
      noReport: "Aucune donnée de rapport complet disponible.",
      caregiverReport: {
        summaryTitle: "Synthèse de soutien pour l’aidant",
        readinessTemplate: "Préparation {score}%",
        tumorGuidelineTitle: "Analyse des recommandations tumorales NCCN",
        tumorGuidelineDescription:
          "Consultez le diagnostic, le stade, les biomarqueurs, les options de traitement et le calendrier afin que le soutien de l’aidant reste aligné sur le plan oncologique.",
        clarifyTitle:
          "Clarifier avant que l’aide au quotidien ne devienne plus difficile",
        clarifyWithCareTeam: "Clarifier avec l’équipe de soins",
        watchlistTitle: "Surveillance et escalade",
        watchNow: "Surveiller maintenant",
        trackOverTime: "Suivre dans le temps",
        longerTermConcern: "Préoccupation à plus long terme",
        watchlistEmpty:
          "Aucune liste de surveillance spécifique n’a été générée. Revoyez le plan de soins avec l’équipe d’oncologie avant de supposer qu’aucune surveillance n’est nécessaire.",
        careCadenceTitle: "Rythme de soins et calendrier de traitement",
        cadenceEmpty:
          "Aucun rythme n’a été généré. Demandez à l’équipe de soins ce qu’il faut surveiller avant les visites, après le traitement et lorsque les symptômes changent.",
        coordinationTitle: "Plan de préparation et de coordination",
        coordinationEmpty:
          "Aucune étape de préparation n’a été générée. Demandez à l’équipe d’oncologie ce qui doit être organisé avant la prochaine visite ou le prochain traitement.",
        tasks: "Tâches",
        cautions: "Précautions",
        whyItMatters: "Pourquoi c’est important",
        preparationSteps: "Étapes de préparation",
        questionsTitle: "Questions pour l’équipe de soins",
        supportTitle: "Soutien à l’aidant",
        nutritionTitle: "Nutrition et confort",
        supportActions: "Actions de soutien",
        stressTitle: "Stress et soutien de relais",
      },
      toasts: {
        analysisStarted: "Analyse des recommandations lancée.",
      },
      emptyState: {
        noGuidelineSelected: "Aucune recommandation sélectionnée.",
        selectGuidelineButton: "Sélectionner une recommandation",
        noAnalysisYet: "Aucune analyse disponible pour cette recommandation.",
        runAnalysisButton: "Lancer l'analyse",
      },
      selectorDialog: {
        title: "Sélectionner une recommandation",
        description: "Choisissez une recommandation à analyser.",
      },
    },
    timeline: {
      cardTitle: "Chronologie de santé du patient",
      cardDescription:
        "Consultez les événements et jalons de santé au fil du temps.",
      viewOnly: {
        title: "Accès en consultation",
        description:
          "Vous avez un accès en lecture seule à la chronologie. Vous ne pouvez pas ajouter ou modifier des événements.",
      },
      filters: {
        eventTypeLabel: "Type d’événement",
        viewLabel: "Vue",
      },
      empty: "Aucun événement de chronologie trouvé pour ce patient.",
      mockEvents: {
        initialConsultation: {
          title: "Consultation initiale",
          description:
            "Premier rendez-vous pour discuter des symptômes et des antécédents médicaux",
        },
        bloodWorkResults: {
          title: "Résultats d’analyses sanguines",
          description: "Hémogramme complet et bilan métabolique effectués",
        },
        mriScan: {
          title: "IRM",
          description: "IRM réalisée pour évaluer les lésions articulaires",
        },
        treatmentPlanStarted: {
          title: "Début du plan de traitement",
          description: "Physiothérapie et traitement médicamenteux commencés",
        },
        progressReview: {
          title: "Revue de progression",
          description: "Contrôle mensuel pour suivre l’évolution du traitement",
        },
        biomarkerUpdate: {
          title: "Mise à jour des biomarqueurs",
          description: "Les marqueurs d’inflammation montrent une amélioration",
        },
        medicalDocumentUpload: {
          title: "Téléversement de document médical",
          description: "Rapport de référence du spécialiste téléversé",
        },
        medicationInteractionAlert: {
          title: "Alerte : interaction médicamenteuse",
          description:
            "Interaction potentielle détectée entre les médicaments actuels",
        },
        followUpAppointment: {
          title: "Rendez-vous de suivi",
          description: "Revue trimestrielle avec le médecin traitant",
        },
        newPrescription: {
          title: "Nouvelle ordonnance",
          description: "Ordonnance de médicament mise à jour",
        },
      },
    },
    biomarkers: {
      cardTitle: "Biomarqueurs du patient",
      cardDescription:
        "Suivez les résultats de laboratoire et biomarqueurs au fil du temps.",
      viewOnlyTitle: "Accès en consultation",
      viewOnlyDescription:
        "Vous avez un accès en lecture seule aux biomarqueurs. Vous ne pouvez pas ajouter de nouvelles valeurs.",
      empty: "Aucune valeur de biomarqueur trouvée pour ce patient.",
      recentReadings: "Lectures récentes",
      trends: "Tendances",
      trendsPanel: {
        empty: "Aucune tendance de biomarqueur disponible pour le moment.",
        descriptionFallback: "Aucune description disponible.",
      },
      metrics: {
        trackedSingular: "Biomarqueur suivi",
        trackedPlural: "Biomarqueurs suivis",
        flaggedSingular: "Valeur signalée",
        flaggedPlural: "Valeurs signalées",
      },
      table: {
        empty: "Aucune lecture disponible.",
        headers: {
          biomarker: "Biomarqueur",
          value: "Valeur",
          referenceRange: "Plage de référence",
          date: "Date",
          status: "Statut",
        },
        status: {
          outOfRange: "Hors plage",
          normal: "Normal",
        },
        referenceRangeNa: "N/A",
      },
    },
    selfReports: {
      addReport: {
        trigger: "Ajouter un rapport",
        title: "Ajouter une entrée d’auto-déclaration",
        description: "Enregistrer une nouvelle entrée pour ce patient.",
        fieldLabels: {
          category: "Catégorie",
          categoryPlaceholder: "Sélectionner une catégorie",
          symptom: "Symptôme",
          symptomPlaceholder: "ex. : Légère migraine",
          notes: "Notes (facultatif)",
          notesPlaceholder: "Détails supplémentaires",
          severity: "Sévérité",
          severityPlaceholder: "Sélectionner une sévérité",
          recordedAt: "Date d’enregistrement",
        },
        actions: {
          cancel: "Annuler",
          submit: "Ajouter",
          submitting: "Ajout…",
        },
      },
      toasts: {
        success: "Entrée ajoutée avec succès",
        error: "Échec de l’ajout de l’auto-déclaration",
      },
    },
    deepSearch: {
      viewOnly: {
        title: "Accès en consultation",
        description:
          "Vous avez un accès en lecture seule aux recherches approfondies. Vous ne pouvez pas lancer de nouvelles recherches.",
      },
      cardTitle: "Recherche bibliographique approfondie",
      cardDescription:
        "Recherchez dans la littérature médicale des informations adaptées au patient.",
      actions: {
        newSearch: "Nouvelle recherche",
      },
      history: {
        title: "Historique des recherches",
      },
      newSearch: {
        heading: "Démarrer une nouvelle recherche",
      },
      messages: {
        manageRequired:
          "Vous devez avoir les droits de gestion pour lancer une recherche.",
        empty: "Aucune recherche trouvée. Lancez-en une pour commencer.",
        selectFromHistory:
          "Sélectionnez une recherche de l’historique pour voir les résultats.",
      },
      toasts: {
        started: "Recherche approfondie lancée",
        failed: "Échec du lancement de la recherche",
        permission:
          "Vous devez avoir les droits de gestion pour lancer des recherches",
      },
      errors: {
        "query-required": "La requête est requise.",
        "start-failed": "Échec du lancement de la recherche.",
      },
      failed: {
        title: "Échec de la recherche",
        description: "La recherche a rencontré une erreur. Veuillez réessayer.",
      },
    },
    marketplace: {
      overview: {
        title: "Supervision des contributions de données",
        descriptionTemplate:
          "Examinez les invitations de campagne, le consentement et l’historique d’export pour {name}.",
        stats: {
          eligibleCampaigns: "Campagnes éligibles",
          eligibleHint: "Selon les filtres de cohorte",
          activeConsents: "Consentements actifs",
          activeHint: "Consentements en attente ou révoqués exclus",
          exportsRecorded: "Exports enregistrés",
          exportsHint: "Inclut les exports en attente et terminés",
        },
      },
      matches: {
        title: "Correspondances de cohortes",
        description:
          "L'automatisation de Polaris actualise les correspondances chaque nuit. Utilisez cette liste pour guider les conversations de l'équipe d'aidants avant de lancer les exportations.",
        empty: "Aucune correspondance de cohorte pour le moment.",
        headers: {
          campaign: "Campagne",
          reason: "Raison",
          matched: "Correspondance",
        },
        reasonFallback: "Correspond aux filtres de cohorte",
      },
      campaigns: {
        title: "Invitations de campagne",
        description:
          "Le patient gère le consentement depuis son accueil. L’équipe d'aidants peut relancer des exports ci-dessous quand le consentement est actif.",
        empty: "Aucune campagne n’a été émise pour ce patient.",
        headers: {
          campaign: "Campagne",
          organization: "Organisation",
          consent: "Consentement",
          reward: "Récompense",
          updated: "Mis à jour",
          actions: "Actions",
        },
        invitePending: "Invitation en cours",
        independent: "Indépendant",
      },
      consentStatus: {
        pending: "En attente",
        active: "Actif",
        revoked: "Révoqué",
      },
      exports: {
        title: "Journal des exports",
        description:
          "Suivez les exports anonymisés et l’état des paiements pour chaque campagne.",
        empty: "Aucun export généré pour le moment.",
        headers: {
          campaign: "Campagne",
          exported: "Exporté",
          sections: "Sections",
          records: "Enregistrements",
          payment: "Paiement",
          reference: "Référence",
          download: "Télécharger",
        },
        paymentStatus: {
          pending: "En attente",
          processing: "En cours",
          paid: "Payé",
          failed: "Échoué",
        },
        copyReference: "Copier la référence de paiement",
        copied: "Copié",
        download: "Télécharger",
        expiresLabel: "Expire {datetime}",
        linkExpired: "Lien expiré",
      },
      actions: {
        export: "Générer l’export",
        exporting: "Génération…",
      },
      toasts: {
        exportCreated: "Export créé",
        exportQueued:
          "Tâche d’export mise en file. Surveillez ci-dessous l’avancement.",
        exportQueuedWithCount:
          "{count} enregistrements mis en file. Surveillez ci-dessous l’avancement.",
        exportFailed: "Échec de l’export des données",
        referenceCopied: "Référence copiée",
        referenceCopyFailed: "Impossible de copier la référence",
        clipboardUnavailable: "Accès au presse-papiers indisponible",
      },
      common: {
        na: "N/A",
        notAvailable: "Indisponible",
      },
    },
    documentsPreview: {
      errors: {
        "missing-context": "Contexte du document manquant.",
        permission: "Seuls les éditeurs peuvent effectuer cette action.",
        "note-required": "La note ne peut pas être vide.",
        "note-failed": "Impossible d’ajouter une note.",
        "invalid-action": "Action rapide invalide.",
        "status-failed": "Impossible de mettre à jour le statut du document.",
        "job-required": "L’identifiant de tâche est requis.",
        "extraction-failed": "Impossible d’approuver l’extraction.",
        "unsupported-action": "Action non prise en charge.",
      },
      success: {
        "note-added": "Note ajoutée.",
        "status-ready": "Document marqué comme prêt.",
        "status-flagged": "Document signalé pour suivi.",
        "extraction-approved": "Extraction IA approuvée.",
      },
    },
    documents: {
      title: "Bibliothèque de documents",
      empty:
        "Aucun document disponible. Encouragez le patient à téléverser des dossiers.",
      goToWorkspace: "Aller à l’espace documents complet",
      untitled: "Document sans titre",
      header: {
        uploadedTemplate: "Téléversé {relative} · {type}",
      },
      metadata: {
        title: "Métadonnées",
        type: "Type",
        source: "Source",
        priority: "Priorité",
        uploaded: "Téléversé",
        uncategorized: "Non catégorisé",
      },
      loading: "Chargement des analyses…",
      summary: {
        title: "Résumé IA",
        pending: "Résumé en attente.",
        approve: "Approuver l’extraction IA",
        approving: "Approbation…",
        helper:
          "Vérifiez et approuvez le résumé et les points clés générés par l’IA avant finalisation.",
        approved: "Approuvé",
        reviewedTemplate: "Relu {relative} par {team}",
        reviewedByTeam: "équipe d'aidants",
      },
      processing: {
        title: "Statut du traitement",
        jobStatus: "Statut de la tâche",
        stage: "Étape",
        queuedAt: "Mis en file",
        completedAt: "Terminé",
        queued: "en file",
        inProgress: "En cours",
        lastError: "Dernière erreur : {error}",
      },
      notes: {
        title: "Notes internes",
        placeholder: "Ajouter une note interne…",
        save: "Enregistrer la note",
        empty: "Aucune note pour le moment.",
        authorTemplate: "Auteur : {author}",
        supportAuthor: "Équipe d'aidants",
      },
      footer: {
        openDetails: "Ouvrir les détails complets",
        markReady: "Marquer prêt",
        flagFollowUp: "Signaler un suivi",
        readOnly:
          "Vous pouvez consulter ce document, mais seuls les éditeurs peuvent approuver les extractions IA ou modifier les métadonnées.",
      },
      common: {
        notAvailable: "—",
      },
      mobileSummary: {
        text: "Votre bibliothèque sécurisée de dossiers médicaux. L'IA extrait les données clés et résume automatiquement chaque téléversement.",
        nextStep: "Consulter le dernier résumé",
      },
    },
    secondOpinion: {
      viewOnly: {
        title: "Accès en consultation",
        description:
          "Vous avez un accès en lecture seule aux seconds avis. Vous ne pouvez pas générer de nouveaux rapports.",
      },
      cardTitle: "Second avis IA",
      cardDescription:
        "Consultez les rapports de second avis IA basés sur les analyses de recommandations.",
      languageToggle: {
        legend: "Langue d’affichage",
        modes: {
          patient: "Langue du patient",
          my: "Ma langue",
        },
        translating: "Traduction…",
        errors: {
          translationFailed:
            "Impossible de traduire le rapport. Veuillez réessayer.",
        },
      },
      toasts: {
        started: "Génération du second avis lancée",
        alreadyLatest:
          "Le dernier rapport correspond déjà aux données actuelles.",
        failed: "Échec de la génération du rapport",
      },
      errors: {
        server_config: "Erreur de configuration serveur. Veuillez réessayer.",
        unexpected_error: "Une erreur inattendue est survenue.",
        unknown_intent: "Requête inconnue.",
        missing_guideline: "Une analyse de recommandations est requise.",
        missing_analysis_context: "Le contexte d’analyse est manquant.",
      },
      messages: {
        noAnalyses:
          "Aucune analyse de recommandations trouvée. Lancez d’abord une analyse avant de demander un second avis.",
        manageRequired:
          "Vous devez avoir les droits de gestion pour générer un second avis.",
      },
      form: {
        analysisLabel: "Sélectionner une analyse",
        notAvailable: "N/A",
        questionLabel: "Question (facultatif)",
        questionPlaceholder:
          "Poser une question spécifique pour le second avis…",
      },
      actions: {
        generate: "Générer un second avis",
      },
      report: {
        title: "Rapport de second avis",
        subtitleTemplate: "Basé sur l’analyse {guideline}",
        badge: "Généré",
      },
    },
    access: {
      permission: {
        title: "Votre niveau d’autorisation",
        labels: {
          admin: "Administrateur",
          edit: "Gestion",
          view: "Consultation",
          none: "Aucun accès direct",
        },
        status: {
          fullAccess: "Accès complet",
          waiting: "En attente d’acceptation de l’invitation",
        },
        request: {
          title: "Besoin de gérer des documents ou des tâches ?",
          description:
            "Demandez un accès de gestion pour que le patient puisse l’approuver.",
          buttons: {
            default: "Demander l’accès gestion",
            requesting: "Demande…",
            sent: "Demande envoyée",
          },
          success: "Demande envoyée. Le patient sera notifié pour l’examiner.",
          errorFallback: "Impossible d’envoyer la demande.",
          errors: {
            "patient-id-required": "L'ID du patient est requis.",
            "only-caregiver":
              "Seuls les membres de l'équipe d'aidants peuvent demander un accès à la gestion.",
            "relationship-not-found": "Relation avec l’aidant introuvable.",
            "caregiver-not-active":
              "Seuls les aidants actifs peuvent demander un accès gestion.",
            "already-has-manage-access": "Vous avez déjà un accès gestion.",
            "request-failed": "Impossible de soumettre la demande.",
            "unsupported-action": "Action non supportée.",
          },
        },
      },
      caregivers: {
        title: "Accès de l'équipe d'aidants",
        empty:
          "Aucun membre de l'équipe d'aidants n'est actuellement connecté à ce patient.",
        pendingName: "Membre de soutien en attente",
        pendingEmail: "En attente d'acceptation",
        acceptedAtTemplate: "Accepté {relative}",
        invitedAtTemplate: "Invité {relative}",
      },
      audit: {
        title: "Activité récente",
        timeframeLabel: "Période",
        timeframePlaceholder: "Période",
        filterLabel: "Filtre",
        filterPlaceholder: "Toute l’activité",
        timeframes: {
          all: "Depuis le début",
          "24h": "Dernières 24 h",
          "7d": "7 derniers jours",
          "30d": "30 derniers jours",
        },
        filters: {
          all: "Toute l’activité",
        },
        empty: {
          none: "Aucune activité n’a encore été enregistrée.",
          filtered: "Aucune activité ne correspond à votre filtre.",
        },
        actorFallback: "Système",
        resourceIdLabel: "ID ressource : {id}",
        actions: {
          showMore: "Afficher plus",
          showLess: "Afficher moins",
        },
        resourceTypes: {
          patient_workspace: "Espace patient",
          document: "Document",
          message: "Message",
          message_thread: "Fil de messages",
          task: "Tâche",
          caregiver_access: "Accès aidant",
          audit_log: "Journal d’audit",
          data_campaign: "Campagne de données",
          credits: "Crédits",
        },
        roles: {
          admin: "Administrateur",
          patient: "Patient",
          supportTeam: "Aidants",
          unknown: "Inconnu",
        },
      },
      relationshipStatus: {
        accepted: "Actif",
        pending: "En attente",
        revoked: "Révoqué",
        unknown: "Inconnu",
      },
      relativeFallback: "récemment",
    },
    summary: {
      overview: {
        label: "Aperçu patient",
        diagnosisLabel: "Diagnostic principal : {diagnosis}",
        buttons: {
          documents: "Documents",
          tasks: "Tâches",
          messages: "Messages",
        },
      },
      clinicalSummary: {
        title: "Résumé clinique",
        regenerate: "Régénérer",
        regeneratingToast: "Régénération du résumé clinique…",
        generating: "Génération…",
        failed: "Impossible de générer le résumé clinique.",
        queueFailed:
          "Impossible de mettre en file d’attente la tâche de résumé clinique.",
        regenerateFailed: "Impossible de régénérer le résumé clinique.",
        empty: "Le résumé clinique n’est pas encore disponible.",
        noSnapshot: "Aucun contexte d’instantané du patient disponible.",
      },
      insights: {
        guideline: {
          title: "Recommandations clés",
          empty:
            "Aucune analyse de recommandations n’a encore été générée pour ce patient.",
          cta: "Voir les recommandations",
        },
        secondOpinion: {
          title: "Second avis",
          empty:
            "Aucun rapport de second avis n’a été produit pour ce patient.",
          cta: "Consulter le rapport",
        },
      },
      documents: {
        title: "Documents récents",
        empty: "Aucun document téléversé.",
        metaTemplate: "{status} • {relative}",
        viewAll: "Voir tous les documents",
      },
      tasks: {
        title: "Tâches ouvertes",
        empty: "Aucune tâche de support ouverte.",
        dueTemplate: "Échéance {relative}",
        noDueDate: "Aucune échéance",
        viewAll: "Voir toutes les tâches",
        openMessages: "Ouvrir les messages",
      },
      messages: {
        title: "Messages",
        unreadTemplate:
          "{count} message{suffix} non lu{suffix} en attente de réponse.",
        unreadSuffixPlural: "s",
        caughtUp: "À jour — aucun message non lu.",
        recentEmpty:
          "Aucune conversation. Démarrez un fil depuis l’onglet Messages.",
        viewAll: "Voir tous les messages",
      },
      insightCard: {
        updatedTemplate: "Mis à jour {relative}",
        noActivity: "Aucune activité",
      },
      relativeFallbacks: {
        unknown: "inconnu",
        recently: "récemment",
      },
    },
    trials: {
      viewOnlyTitle: "Accès en consultation",
      viewOnlyDescription:
        "Vous avez un accès en lecture seule aux essais cliniques de ce patient. Vous ne pouvez pas lancer un nouveau matching.",
      cardTitle: "Matching d’essais cliniques",
      toasts: {
        started: "Matching d’essais cliniques lancé",
        failed: "Échec du lancement du matching",
      },
      status: {
        running: "Matching en cours",
        lastRun: "Dernière exécution",
        completedTemplate: "Terminé {distance}",
        failed: "Dernière tentative échouée",
        processing: "Traitement des essais…",
      },
      matches: {
        none: "Aucun essai trouvé pour le moment.",
        singular: "1 essai enregistré lors de la dernière exécution.",
        plural: "{count} essais enregistrés lors de la dernière exécution.",
      },
      assessment: {
        label: "Profondeur d’évaluation",
        optionTemplate: "Top {count} essai{s}",
        description: "Nous analyserons en détail les {limit} premiers essais.",
      },
    },
    patientExperience: {
      landingContent: {
        hero: {
          title:
            "Un compagnon plus serein pour chaque parcours contre le cancer.",
          subtitle:
            "Polaris rassemble vos dossiers, met en évidence ce qui nécessite votre attention et garde votre équipe d'aidants alignée pour que les décisions soient posées, pas précipitées.",
          primaryCta: {
            label: "Se connecter",
            to: "/auth/sign-in",
          },
          secondaryCta: {
            label: "Explorer le parcours",
            to: "#journey",
          },
          reassurance:
            "Accès contrôlé par le patient • Parcours liés aux sources • Relecture clinique recommandée",
        },
        promises: [
          {
            title: "Comprendre chaque document",
            body: "Des explications en langage clair et du contexte clinique transforment comptes rendus, rapports de pathologie et résultats de laboratoire en prochaines étapes concrètes.",
          },
          {
            title: "Garder une longueur d’avance, ensemble",
            body: "Repérez rendez-vous, tâches et évolutions des biomarqueurs en un coup d’œil, puis partagez une fiche de synthèse avec les personnes qui vous soutiennent.",
          },
          {
            title: "Poser vos questions en confiance",
            body: "L’assistant Polaris explique les résultats, rédige des points de discussion et se souvient de vos échanges pour ne jamais repartir de zéro.",
          },
        ],
        journey: {
          heading: "Comment Polaris vous accompagne",
          lead: "Du premier téléversement à chaque suivi, nous réduisons le bruit pour vous laisser respirer.",
          steps: [
            {
              stage: "01",
              title: "Rassembler et organiser",
              description:
                "Téléversez des PDF, des scans ou des photos. Polaris conserve les originaux en sécurité et construit automatiquement un dossier structuré.",
              helper:
                "Apportez ce que vous avez déjà — aucune saisie manuelle n’est nécessaire.",
            },
            {
              stage: "02",
              title: "Voir l’essentiel",
              description:
                "Valeurs clés, étapes de traitement et résumés IA sont côte à côte pour que vous connaissiez toujours les dernières informations.",
              helper:
                "Frise, tendances de biomarqueurs et documents restent synchronisés pour vous et votre équipe de soins.",
            },
            {
              stage: "03",
              title: "Préparer les consultations",
              description:
                "Générez des fiches de synthèse avec des questions à poser, des changements à signaler et des recommandations alignées NCCN à relire.",
              helper:
                "Téléchargez ou partagez la fiche de synthèse en toute sécurité avec les participants au rendez-vous.",
            },
            {
              stage: "04",
              title: "Partager et décider ensemble",
              description:
                "Invitez votre équipe d'aidants dans un espace de travail contrôlé ou contribuez des données anonymisées à la recherche, selon vos conditions.",
              helper:
                "Vous choisissez qui voit quoi — le consentement est granulaire, révocable et journalisé.",
            },
          ],
        },
        careNetwork: {
          heading: "Un soutien aussi pour votre équipe",
          lead: "Le cancer ne concerne pas qu’une personne. Polaris garde tout le monde aligné sans vous ajouter de travail.",
          points: [
            {
              title: "Briefings partagés",
              body: "Envoyez un résumé adapté à votre famille ou vos proches pour qu’ils arrivent informés et prêts à aider.",
            },
            {
              title: "Notes privées",
              body: "Notez votre ressenti, ajoutez des questions ou consignez les conseils médicaux — l’équipe d'aidants ne voit que ce que vous partagez.",
            },
            {
              title: "Clarté en cas d’urgence",
              body: "Imprimez ou exportez une synthèse d’une page pour les urgences ou de nouveaux spécialistes.",
            },
          ],
          note: "Basculez à tout moment entre les modes patient et équipe d'aidants. Polaris adapte le langage, les suggestions et les alertes au rôle choisi.",
        },
        metrics: [
          { label: "Minutes gagnées avant les rendez-vous", value: "36" },
          { label: "Documents traduits en langage clair", value: "1,200+" },
          {
            label:
              "Membres de l’équipe d'aidants invités dans des espaces Polaris",
            value: "900+",
          },
        ],
        trust: {
          heading: "Conçu pour gagner votre confiance",
          lead: "Nous combinons l’IA moderne et des garde-fous cliniques pour que vous sachiez toujours d’où viennent les informations.",
          badges: [
            {
              label: "Vos données restent les vôtres",
              body: "Stockage détenu par le patient avec des contrôles de consentement explicites, chiffré au repos et en transit.",
            },
            {
              label: "IA explicable",
              body: "Chaque recommandation cite le document source, les recommandations NCCN ou les critères d’essai ayant servi de base.",
            },
            {
              label: "Aligné avec des experts",
              body: "Développé avec des experts en oncologie et aligné sur les standards NCCN pour garder les échanges fondés sur les preuves.",
            },
          ],
        },
        dataTransparency: {
          heading: "Vos données, sous votre contrôle",
          description:
            "Nous avons conçu Polaris pour que vous puissiez voir exactement comment vos informations sont utilisées et changer d’avis à tout moment.",
          points: [
            {
              title: "Un cockpit de consentement",
              body: "Examinez chaque demande de recherche, révoquez l’accès instantanément et suivez les paiements en temps réel.",
            },
            {
              title: "Historique prêt pour audit",
              body: "Chaque téléchargement, exécution IA et partage avec l’équipe d'aidants est journalisé pour être consulté ou exporté plus tard.",
            },
            {
              title: "Coûts IA transparents",
              body: "Nous affichons l’usage des tokens et les détails de traitement pour comprendre ce que l’automatisation apporte et son coût.",
            },
          ],
        },
        testimonial: {
          quote:
            "Polaris a transformé un dossier rempli de fichiers en un récit clair de ma prise en charge. Ma sœur et moi nous sentons enfin prêtes à chaque rendez-vous.",
          attribution: "Maya & Lina, parcours d’un cancer du sein de stade II",
        },
        outro: {
          heading: "Prêt à aborder la suite avec plus de sérénité ?",
          body: "Créez votre espace de travail sécurisé, invitez vos proches, et laissez Polaris s’occuper de l’organisation.",
          primaryCta: {
            label: "Créer un compte",
            to: "/auth/sign-up",
          },
          secondaryCta: {
            label: "Se connecter",
            to: "/auth/sign-in",
          },
          note: "Aucun paiement requis. Apportez les documents que vous avez — nous vous rejoignons là où vous en êtes.",
        },
      },
      dashboardContent: {
        todaysBriefTitle: "Aperçu Polaris du jour",
        todaysBriefLead:
          "Voici les dernières informations sur vos documents, rendez-vous et signaux de santé. Prenez ce dont vous avez besoin et revenez quand vous voulez.",
        assistantTagline:
          "L’assistant Polaris peut résumer des documents, expliquer des variations de résultats et rédiger des points de discussion pour votre prochain rendez-vous.",
        metricLabels: {
          pendingDocuments: "Éléments en attente de revue",
          upcomingEvents: "Rendez-vous planifiés",
          assistantStatus: "Statut de l’analyse des recommandations",
          totalDocuments: "Documents organisés",
          careTeam: "Personnes de votre cercle de soin",
          biomarkers: "Signaux de santé suivis",
          assistantResponses: "Réponses IA cette semaine",
        },
        aiSummaryCallToActions: [
          "Revoir les documents récents",
          "Consulter vos signaux de santé",
          "Noter comment vous vous sentez",
        ],
        encouragement:
          "Le progrès n’est pas linéaire. Polaris garde tout organisé pour que vous puissiez vous reposer quand vous en avez besoin.",
      },
      reminderContent: {
        title: "Rester doucement sur la bonne voie",
        description:
          "Choisissez la cadence et les canaux qui vous conviennent : résumés email, rappels SMS ou check-ins dans l’app.",
        cadenceLabels: {
          daily: "Check-in quotidien",
          weekly: "Récap hebdomadaire",
          monthly: "Aperçu mensuel",
        },
        channelDescriptions: {
          email:
            "Les rappels email regroupent nouveaux documents, rendez-vous à venir et faits marquants des analyses.",
          sms: "Les rappels SMS arrivent en douceur lorsque vous êtes loin de votre ordinateur.",
          push: "Les notifications push apparaissent quand vous êtes connecté sur le web.",
        },
        previewHeading: "Exemple de rappel",
        previewBody:
          "Bonjour ! Un nouveau résultat de laboratoire est prêt à être consulté. Demain à 14:30 : suivi d’oncologie à North Clinic. Touchez pour ouvrir vos documents dans Polaris.",
      },
    },
  },
  dashboard: {
    molecularTumorBoard: {
      breadcrumb: "Aide au rapport génomique",
      pageTitle: "Aide au rapport génomique",
      mobileSummary: {
        text: "Obtenez un résumé plus clair de vos rapports de pathologie et de génomique pour vous aider à préparer votre prochaine visite.",
        nextStep: "Générer le rapport",
      },
      title: "Aide au rapport génomique",
      description:
        "Obtenez un résumé plus clair de vos comptes rendus de pathologie et de génomique. Utilisez-le lorsque vous examinez des résultats ou préparez des questions pour votre équipe de soins.",
      printHeader: {
        title: "Rapport du comité de tumeurs moléculaires de Polaris",
        subtitle:
          "Interprétation en oncologie de précision de la pathologie et de la génomique",
      },
      actions: {
        generate: "Générer le rapport",
        refresh: "Actualiser le statut",
        openDocuments: "Ouvrir les documents",
        recheckSources: "Revérifier les rapports",
        creditCost: "Utilise {credits} crédits par rapport.",
        copy: "Copier le rapport",
        retry: "Réessayer la génération",
        print: "Imprimer le rapport",
      },
      requirements: {
        pathology: "Compte rendu de pathologie",
        genomics: "Compte rendu génétique / mutations",
        found: "Trouvé",
        missing: "Manquant",
        updatedLabel: "Mis à jour",
        missingPathology:
          "Téléversez un compte rendu de pathologie (ou marquez un type de document comme « pathology »).",
        missingGenomics:
          "Téléversez un compte rendu génétique/de mutation (ou marquez un type de document comme « genomic », « mutation » ou « NGS »).",
        hint: "Astuce : si les rapports sont téléversés mais non détectés, ouvrez les détails du document (Documents → Actions → Voir les détails), puis mettez à jour le titre ou le type de document pour inclure « pathology » et « genomic ».",
      },
      sections: {
        executive: "Résumé Clinique Exécutif",
        variants: "Analyse des Variantes et Signification Biologique",
        pathway: "Analyse des Voies",
        therapeutic: "Implications Thérapeutiques",
        immunotherapy: "Évaluation de l'Immunothérapie",
        cellTherapy: "Évaluation de la Thérapie Cellulaire",
        hereditary: "Risque de Cancer Héréditaire",
        references: "Références",
        patientBottomLine: "Conclusion en langage simple",
        caseFacts: "Ce que nous avons lu dans vos rapports (faits uniquement)",
        keyTakeaways: "Points clés (ce qui compte le plus maintenant)",
        variantInterpretation:
          "Interprétation variant par variant (par altération)",
        trials: "Essais cliniques",
        nextSteps: "Prochaines étapes suggérées + questions pour votre équipe",
        uncertainty: "Données manquantes / incertitude",
      },
      sectionsShort: {
        executive: "Résumé",
        variants: "Variantes",
        pathway: "Voies",
        therapeutic: "Thérapie",
        immunotherapy: "Immunothérapie",
        cellTherapy: "Thérapie cellulaire",
        hereditary: "Héréditaire",
        references: "Réfs",
        patientBottomLine: "Conclusion",
        caseFacts: "Faits",
        keyTakeaways: "Clés",
        variantInterpretation: "Détails variants",
        trials: "Essais",
        nextSteps: "Étapes",
        uncertainty: "Incertitude",
      },
      patientOverview: {
        backToOverview: "Retour à l’aperçu",
        disclaimerTitle: "Important",
        disclaimerDescription:
          "Ce rapport est informatif et peut être incomplet. Veuillez vérifier les détails dans vos rapports originaux et en discuter avec votre équipe soignante.",
        summaryTitle: "En mots simples",
        summaryDescription:
          "Un bref résumé basé sur vos rapports de pathologie et de génomique.",
        summaryEmpty:
          "Nous n’avons pas trouvé de section de résumé court dans ce rapport. Ouvrez le rapport complet pour revoir les détails.",
        factsTitle: "Ce que nous avons lu dans vos rapports",
        factsDescription:
          "Constats extraits directement du texte de vos rapports pathologie/génomique.",
        factsEmpty:
          "Aucune section explicite « faits uniquement » n’a été trouvée. Ouvrez le rapport complet pour revoir les détails.",
        keyTakeawaysTitle: "Ce qui compte le plus maintenant",
        keyTakeawaysDescription:
          "Constats à fort impact à discuter lors de votre prochaine consultation.",
        keyTakeawaysEmpty:
          "Aucune section de points clés n’a été trouvée. Ouvrez le rapport complet pour revoir les détails.",
        variantsTitle: "Principaux changements génétiques mentionnés",
        variantsDescription:
          "Si quelque chose semble incorrect, fiez-vous au rapport génomique original (l’OCR peut comporter des erreurs).",
        variantsEmpty:
          "Ouvrez le rapport complet pour voir le détail complet gènes/variants.",
        openVariantDetails: "Ouvrir les détails gènes/variants",
        nextStepsTitle: "Que faire ensuite",
        nextStepsDescription:
          "Quelques idées pour vous aider à utiliser ce rapport de manière sûre.",
        nextSteps: [
          "Apportez ce rapport à votre prochain rendez-vous (ou partagez-le avec votre cercle de soins).",
          "Demandez quels changements génétiques comptent le plus en ce moment et si certains sont incertains.",
          "Demandez au sujet des thérapies ciblées, de l’immunothérapie et des essais cliniques qui pourraient s’appliquer à votre situation.",
          "Demandez si un conseil génétique est recommandé pour vous ou votre famille.",
        ],
        uncertaintyTitle: "Ce qui est incertain ou manquant",
        uncertaintyDescription:
          "Lacunes ou ambiguïtés pouvant changer l’interprétation.",
        uncertaintyEmpty:
          "Aucune section d’incertitude n’a été trouvée. Ouvrez le rapport complet pour revoir les détails.",
        openReferences: "Voir les références",
        openClinicalDetails: "Voir le rapport complet",
        questionsTitle: "Questions à poser",
        questionsDescription:
          "Utilisez-les pour guider une discussion avec votre équipe.",
        questions: [
          "Quels résultats sont les plus importants pour mes décisions de traitement ?",
          "Y a-t-il des résultats incertains ou manquants d’après mes rapports ?",
          "Certains résultats suggèrent-ils une thérapie ciblée ou un essai dont je devrais parler ?",
          "L’immunothérapie est-elle susceptible de m’aider dans mon cas, et pourquoi ?",
          "Devrais-je envisager un conseil génétique pour le risque de cancer héréditaire ?",
        ],
      },
      history: {
        title: "Historique",
        description: "Rouvrez les rapports de tumor board précédents.",
        empty: "Aucun rapport de tumor board pour le moment.",
        runLabel: "Exécution",
        reportReadyLabel: "Rapport prêt",
        runNumberTemplate: "Exécution #{id}",
      },
      viewer: {
        title: "Rapport",
        description:
          "Actualisez pour récupérer le dernier statut de l’analyse moléculaire.",
        documentsLabel: "documents",
        empty:
          "Sélectionnez une exécution pour voir le statut et les résultats.",
        emptyDescription:
          "Sélectionnez une exécution dans l’historique ou lancez une nouvelle analyse pour voir les résultats ici.",
        runCreated: "Créé",
        deepResearchAgent: "Comité de tumeurs moléculaires (IA)",
        processingHint:
          "L’analyse moléculaire est en cours. Actualisez dans un instant pour récupérer le rapport.",
        queuedHint:
          "En file d’attente. Actualisez bientôt pour suivre la progression.",
        failedHint:
          "La tâche d’analyse a échoué. Vous pouvez relancer après avoir vérifié vos rapports.",
        emptyReportHint:
          "Aucun rapport disponible pour le moment. Actualisez pour vérifier s’il est terminé.",
        references: {
          openSource: "Ouvrir la source",
          empty:
            "Impossible d’analyser automatiquement les références numérotées. Le Markdown brut des références est affiché ci-dessous.",
        },
      },
      status: {
        queued: "En file d’attente",
        processing: "Recherche en cours",
        completed: "Terminé",
        failed: "Échec",
      },
      errors: {
        unknown_intent: "Action inconnue.",
        missing_sources:
          "Veuillez téléverser un compte rendu de pathologie et un compte rendu génétique/de mutation.",
        task_id_required: "L’identifiant de tâche est requis.",
        payment_required: "Ajoutez des crédits pour générer un rapport.",
        unknown_error: "Une erreur inconnue est survenue.",
      },
      toasts: {
        started: "Interprétation de pathologie moléculaire lancée.",
        refreshed: "Statut actualisé.",
        alreadyLatest:
          "Le dernier rapport correspond déjà aux données actuelles.",
        failed: "Une erreur est survenue. Veuillez réessayer.",
        paymentRequired:
          "Ajoutez des crédits pour générer un rapport. Cette analyse utilise {credits} crédits.",
        copied: "Rapport copié dans le presse-papiers.",
      },
    },
    title: "Accueil",
    uploadDocument: "Téléverser un document",
    reviewTimeline: "Voir la chronologie",
    inviteSupportTeam: "Inviter quelqu’un",
    getSecondOpinion: "Second avis",
    billing: {
      breadcrumb: "Facturation",
      pageTitle: "Facturation et crédits",
      pageDescription:
        "Gérez vos crédits et consultez l’historique des transactions",
      stripeProduct: {
        name: "Crédits d’analyse",
        descriptionTemplate:
          "Crédits pour des services d’analyse alimentés par l’IA. {creditsPerAnalysis} crédits = 1 analyse.",
      },
      apiErrors: {
        paymentNotConfigured: "Le paiement n’est pas configuré",
        invalidJsonBody: "Corps JSON invalide",
        invalidCreditsTemplate:
          "Les crédits doivent être un entier supérieur ou égal à {minCredits}",
        checkoutFailed: "Impossible de créer le paiement",
      },
      balance: {
        title: "Solde de crédits",
        subtitle: "Utilisez des crédits pour lancer des analyses IA",
        availableLabel: "crédits disponibles",
        readyToUseTemplate: {
          singular: "1 crédit prêt à l’emploi",
          pluralTemplate: "{count} crédits prêts à l’emploi",
        },
        reservedSuffixTemplate:
          ", dont {count} réservés pour les tâches en cours",
        freeTrialRunsTemplate: {
          singular: "1 essai gratuit restant",
          pluralTemplate: "{count} essais gratuits restants",
        },
        freeTrialCreditsTemplate: {
          singular: "1 crédit d’essai gratuit disponible",
          pluralTemplate: "{count} crédits d’essai gratuits disponibles",
        },
        lifetimePurchased: "Total acheté",
        lifetimeUsed: "Total utilisé",
        purchaseCta: "Acheter des crédits",
        compactLabel: {
          singular: "1 crédit",
          pluralTemplate: "{count} crédits",
        },
        freeTrialBadge: {
          singular: "1 crédit gratuit",
          pluralTemplate: "{count} crédits gratuits",
        },
        creditDeductedToastTitle: "Crédits utilisés",
        creditDeductedToastMessage: {
          singular: "1 crédit a été déduit",
          pluralTemplate: "{count} crédits ont été déduits",
        },
      },
      paymentRequired: {
        titles: {
          expired: "Essai gratuit terminé",
          insufficient: "Crédits requis",
        },
        descriptions: {
          expired:
            "Vous avez utilisé tous vos crédits d’essai gratuit. Achetez des crédits pour continuer à utiliser {serviceName}.",
          insufficient:
            "Vous n’avez pas assez de crédits pour lancer {serviceName}. Chaque analyse coûte {credits} crédits.",
        },
        serviceNameFallback: "ce service",
        balanceLabel: {
          singular: "1 crédit disponible",
          pluralTemplate: "{count} crédits disponibles",
        },
        freeTrialRunsLabel: {
          singular: "1 essai gratuit restant",
          pluralTemplate: "{count} essais gratuits restants",
        },
        freeTrialCreditsLabel: {
          singular: "1 crédit d’essai gratuit",
          pluralTemplate: "{count} crédits d’essai gratuits",
        },
        freeTrialLabel: "{runsLabel} ({creditsLabel})",
        actions: {
          purchase: "Acheter des crédits",
          viewBilling: "Voir la facturation",
        },
        banner: {
          title: "Crédits requis pour lancer l’analyse",
          purchase: "Acheter",
        },
      },
      purchaseDialog: {
        title: "Acheter des crédits",
        descriptionTemplate:
          "{creditsPerAnalysis} crédits = 1 analyse. $" +
          "{pricePerCredit} par crédit ($" +
          "{pricePerAnalysis} par analyse).",
        quickSelectLabel: "Sélection rapide",
        popularBadge: "Populaire",
        analysisCount: {
          singular: "1 analyse",
          pluralTemplate: "{count} analyses",
        },
        customAmountLabel: "Ou saisir un montant personnalisé",
        customAmountPlaceholder: "Minimum {minCredits} crédits",
        customAmountError:
          "Le minimum d’achat est de {minCredits} crédits (1 analyse)",
        summaryLabel: "{count} crédits",
        summaryAnalysisTemplate: "= {analysisLabel}",
        submit: {
          defaultTemplate: "Acheter {credits} crédits pour $" + "{price}",
          processing: "Traitement…",
        },
        stripeNote: "Paiement sécurisé via Stripe",
      },
      pricing: {
        title: "Tarifs",
        description: "Tarification simple et transparente pour les services IA",
        perCredit: "Par crédit",
        perCreditHelperTemplate:
          "{creditsPerAnalysis} crédits = 1 analyse ($" +
          "{pricePerAnalysis} par analyse)",
        bullets: {
          cached: "Consulter les résultats en cache est toujours gratuit",
          refund: "Remboursement complet si l’analyse échoue",
          neverExpire: "Les crédits n’expirent jamais",
        },
        purchaseCta: "Acheter des crédits",
      },
      transactions: {
        title: "Historique des transactions",
        description: "Vos transactions de crédits récentes",
        empty: "Aucune transaction pour le moment",
        headers: {
          date: "Date",
          type: "Type",
          service: "Service",
          description: "Description",
          amount: "Montant",
        },
        badgeLabels: {
          purchase: "Achat",
          usage: "Utilisé",
          freeTrial: "Essai gratuit",
          refund: "Remboursement",
          reservation: "Réservé",
          release: "Libéré",
        },
        serviceLabels: {
          guideline_analysis: "Analyse d'interprétation des recommandations",
          guideline_recommendation: "Recommandation d'interprétation",
          second_opinion: "Second avis",
          deep_search: "Recherche avancée",
          trial_matcher: "Correspondance d'essais cliniques",
          molecular_tumor_board: "Interprétations de pathologie moléculaire",
          fallback: "{service}",
          document_ingestion: "Téléversement et traitement de documents",
        },
      },
    },
    greeting: "Bonjour {preferredName} !",
    greetingFallback: "Bonjour !",
    header: {
      assistant: {
        ready: "Assistant IA prêt",
        inactive: "Assistant IA inactif",
        lastSessionTemplate: "Dernière session {timestamp}",
        promptsTemplate: "Questions {count}",
        promptsThisWeekLabel: "Questions cette semaine",
        repliesTemplate: "Réponses {count}",
      },
      careCircle: {
        label: "Cercle de soins",
        membersSingular: "{count} personne dans le cercle de soins",
        membersPlural: "{count} personnes dans le cercle de soins",
      },
      quickActions: "Actions rapides",
    },
    sidebar: {
      patientHub: "Espace Patient",
      carePlanVersionTemplate: "Parcours v{version}",
      items: {
        overview: "Accueil",
        supportTeam: "Cercle de soins",
        documents: "Mes dossiers",
        selfReports: "Notes de symptômes",
        todos: "Tâches",
        messages: "Messages",
        timeline: "Chronologie",
        biomarkers: "Résultats de laboratoire",
        guidelines: "Conseils de soins",
        deepSearch: "Recherche",
        molecularTumorBoard: "Aide au rapport génomique",
        trials: "Essais cliniques",
        assistant: "Assistant",
        marketplace: "Contribution à la recherche",
        explore: "Explorer",
      },
    },
    bottomNav: {
      ariaLabel: "Navigation inférieure",
      items: {
        home: "Accueil",
        assistant: "Assistant",
        documents: "Dossiers",
        todos: "Tâches",
        timeline: "Chronologie",
        explore: "Explorer",
        messages: "Messages",
        patients: "Patients",
        more: "Plus",
      },
    },
    explore: {
      breadcrumb: "Explorer",
      pageTitle: "Explorer les outils",
      pageDescription:
        "Des outils supplémentaires quand vous souhaitez plus de détails.",
      hisExport: "Entrée clinique pour HIS/EMR",
      hisExportDescription:
        "Générez des données cliniques structurées et des notes narratives pour les systèmes HIS/EMR.",
      hisExportRequiresGuideline:
        "Lancez d’abord l’analyse des directives pour activer cette fonctionnalité.",
      hisExportGuidelineDate: "Basé sur l’analyse des directives du {date}",
      patientEducation: "Rapport d’éducation du patient",
      patientEducationDescription:
        "Générez un rapport en langage clair que le patient pourra emporter.",
      proFeatureCost: "{credits} crédits",
      hisExportFields: {
        diagnosis: "Diagnostic",
        staging: "Stadification",
        treatmentPlan: "Plan de traitement",
        medications: "Médicaments",
        biomarkers: "Biomarqueurs",
        narrative: "Narratif",
      },
      copyToClipboard: "Copier dans le presse-papiers",
      copiedToClipboard: "Copié !",
      downloadPdf: "Télécharger le PDF",
      openTool: "Ouvrir",
      runAll: {
        title: "Lancer toutes les analyses",
        description:
          "Lancez ensemble les analyses de directives, de second avis, d'essais et moléculaires.",
        button: "Tout lancer",
        running: "Démarrage...",
        earlierSnapshot:
          "Ces résultats utilisent un instantané antérieur du patient. Lancez une nouvelle analyse pour inclure les dossiers plus récents.",
        toasts: {
          started: "Toutes les analyses ont commencé.",
          partialFailureTemplate:
            "Lancé avec des problèmes. Échec du lancement : {tools}.",
          allFailedTemplate:
            "Impossible de lancer les analyses. Échec du lancement : {tools}.",
          noRecommendations:
            "Aucune recommandation n'est encore prête. Veuillez réessayer.",
          paymentRequired:
            "Pas assez de crédits pour lancer toutes les analyses.",
          failed: "Impossible de lancer toutes les analyses pour le moment.",
        },
      },
      tools: {
        guidelines: {
          description:
            "Comparez vos dossiers à des conseils de soins et obtenez des questions à poser.",
        },
        secondOpinion: {
          description:
            "Une revue structurée qui met en avant ce qui mérite discussion avec votre médecin.",
        },
        deepSearch: {
          description:
            "Rechercher et résumer la recherche médicale avec des citations.",
        },
        trials: {
          description:
            "Explorer des essais cliniques pouvant correspondre à votre situation.",
        },
        molecularTumorBoard: {
          description:
            "Mieux comprendre les rapports de génomique et de pathologie, en langage plus clair.",
        },
        selfReports: {
          description:
            "Suivre vos symptômes, effets secondaires et votre ressenti dans le temps.",
        },
        messages: {
          description: "Envoyer des messages en toute sécurité à votre cercle.",
        },
        marketplace: {
          description:
            "Contribuer optionnellement des données à des programmes de recherche (avec consentement).",
        },
      },
    },
    sidebarCaregiver: {
      sidebarTitle: "Équipe de soutien",
      recentPatients: "Patients récents",
      supportHub: "Espace de soutien",
      proxyPatients: "Patients mandataires",
      proxyPatientsCountTemplate: "Patients mandataires ({count})",
      patientsCountTemplate: "Personnes que je soutiens ({count})",
      items: {
        overview: "Accueil",
        myPatients: "Personnes que je soutiens",
        todos: "Tâches",
        messages: "Messages",
      },
      roleCard: {
        title: "Rôle de soutien",
        description:
          "Vous pouvez voir les dossiers partagés et envoyer des messages en toute sécurité, selon l’accès accordé.",
      },
    },
    overview: {
      title: "Mon accueil",
      breadcrumb: "Synthèse",
      welcomeBack: "Ravi de vous revoir",
      healthSummary: "Votre point santé du moment.",
      mobileSummary: {
        ...patientOverviewMobileSummaryFallback,
        withTasks: "Vous avez {count} tâches en attente à examiner.",
        withDocuments: "Vos dossiers récents sont en cours de traitement.",
        allClear:
          "Tout semble en ordre. Consultez votre chronologie pour les mises à jour.",
        nextStep: "Voir les détails",
      },
      nextSteps: {
        firstTimeTitle: "Commencez ici",
        firstTimeDescription:
          "Téléversez votre premier dossier et nous organiserons les informations clés pour vous.",
        title: "Prochaines étapes",
        description:
          "Une courte checklist pour vous aider à vous sentir plus organisé.",
        allSetTitle: "Tout est prêt",
        allSetDescription: "Choisissez ce que vous voulez faire ensuite.",
        progressTemplate: "{completed} sur {total} terminé",
        addTask: "Ajouter une tâche",
        steps: {
          upload: "Téléverser un dossier",
          invite: "Inviter quelqu’un dans votre cercle de soins",
          tasksOrNotes: "Ajouter une tâche ou une note de symptômes",
        },
      },
      pendingReviews: "À traiter",
      document: "document",
      documents: "documents",
      upcomingEvents: "Prochains événements",
      none: "Aucun",
      assistantStatus: "Analyse des recommandations",
      ready: "Prêt",
      wakingUp: "Initialisation",
      totalDocuments: "Documents",
      timelineEventsTracked: "Événements suivis",
      biomarkersTracked: "Biomarqueurs",
      selfReportsThisWeek: "Notes cette semaine",
      latestDocuments: "Derniers ajouts",
      latestDocumentsDescription:
        "Vos documents récents et leur statut d'analyse.",
      buildYourHealthRecord: "Constituez votre dossier",
      buildYourHealthRecordDescription:
        "Commencez par ajouter un premier document médical. Polaris l'organisera pour vous et générera automatiquement résumés et chronologie.",
      uploadDocumentAction: "Ajouter un document",
      autoExtractTip:
        "Polaris détecte et extrait automatiquement diagnostics, traitements et biomarqueurs en quelques secondes.",
      untitledDocument: "Document sans titre",
      uploaded: "Ajouté",
      recentTimelineEvents: "Derniers événements",
      recentTimelineEventsDescription:
        "Les étapes clés de votre parcours de santé.",
      timelineStartsHere: "Votre histoire commence ici",
      timelineStartsHereDescription:
        "Vos documents alimentent automatiquement la chronologie. Vous pouvez aussi ajouter manuellement vos rendez-vous ou traitements.",
      openTimeline: "Voir la chronologie",
      visitBrief: "Besoin d'un récapitulatif ?",
      visitBriefDescription:
        "Générez une fiche de synthèse imprimable pour votre prochain rendez-vous.",
      createTimelineEntry: "Ajouter un événement",
      biomarkerHighlights: "Points clés biomarqueurs",
      biomarkerHighlightsDescription: "Derniers résultats et analyses IA.",
      trackedBiomarker: "suivi",
      trackedBiomarkers: "suivis",
      flaggedValue: "valeur hors norme",
      flaggedValues: "valeurs hors norme",
      trackFirstBiomarker: "Suivez votre premier biomarqueur",
      trackFirstBiomarkerDescription:
        "Enregistrez un résultat récent pour visualiser les tendances et recevoir des alertes personnalisées.",
      logBiomarker: "Saisir un biomarqueur",
      baselineLabsTip:
        "Ajoutez vos résultats des 3 derniers mois : Polaris détectera instantanément les variations importantes.",
      observed: "Vu",
      range: "Cible",
      selfReportedNotes: "Mon suivi personnel",
      selfReportedNotesDescription: "Vos symptômes et notes récentes.",
      entryLogged: "note",
      entriesLogged: "notes",
      categoryTracked: "catégorie",
      categoriesTracked: "catégories",
      highSeverityNote: "sévérité élevée",
      highSeverityNotes: "sévérité élevée",
      captureHowYouFeel: "Comment vous sentez-vous ?",
      captureHowYouFeelDescription:
        "Quelques notes quotidiennes aident votre équipe à mieux comprendre votre état. Symptômes, moral, effets secondaires…",
      addSelfReport: "Ajouter une note",
      sharingPatternTip:
        "Partagez un modèle avec votre équipe : taguez votre note pour l'inclure dans leur fiche de synthèse.",
      symptom: "Symptôme :",
      unableToLoadDashboard: "Impossible de charger l’accueil",
      unableToLoadDashboardDescription:
        "Veuillez rafraîchir la page ou réessayer dans un instant.",
      workflowIllustrations: {
        title: "Votre parcours Polaris",
        description:
          "Transformez vos documents en une chronologie claire, suivez vos biomarqueurs et accédez aux recommandations cliniques en 3 étapes.",
        cta: "C'est parti",
        steps: {
          uploadRecords: {
            title: "Ajoutez vos documents",
            description:
              "Comptes rendus, imagerie, ordonnances… Polaris structure tout et extrait biomarqueurs, traitements et contexte.",
            badge: "Documents",
          },
          seeTimeline: {
            title: "Visualisez la chronologie",
            description:
              "Fini les tableurs : Polaris crée une frise chronologique interactive de votre parcours, mettant en avant les jalons importants.",
            badge: "Chronologie",
          },
          reviewGuidelines: {
            title: "Accédez aux recommandations",
            description:
              "Un guide personnalisé, basé sur les standards (NCCN/ESMO), pour comprendre votre prise en charge et préparer vos échanges médicaux.",
            badge: "Recommandations",
          },
        },
        advanced: {
          title: "Outils avancés",
          badge: "Pro",
          description:
            "Pour aller plus loin dans la recherche et la planification.",
          tools: {
            secondOpinion: {
              title: "Résumé de second avis",
              description:
                "Compilez votre dossier en un résumé clinique structuré : biomarqueurs clés, historique et questions ciblées.",
              tag: "Analyse",
              highlights: ["Synthèse parcours", "Questions spécialistes"],
            },
            deepSearch: {
              title: "Recherche avancée",
              description:
                "Posez des questions pointues sur vos documents et la littérature médicale. Polaris vous répond avec sources à l'appui.",
              tag: "Recherche",
              highlights: ["Multi-sources", "Analyses sauvegardées"],
            },
            trialMatching: {
              title: "Essais Cliniques",
              description:
                "Identifiez les essais de médecine de précision correspondant à votre profil (biomarqueurs, stade, traitements).",
              tag: "Opportunités",
              highlights: ["Critères d'éligibilité", "Suivi simplifié"],
            },
          },
        },
      },
    },
    caregiver: {
      title: "Accueil de l'équipe d'aidants",
      metaTitle: "Accueil de l'équipe d'aidants",
      breadcrumb: "Accueil",
      goToQueue: "Aller à la file",
      myPatients: "Mes patients",
      nameFallback: "Membre de l'équipe d'aidants",
      welcomeBack: "Bon retour, {name} !",
      supportingPatient: "Vous accompagnez {count} patient.",
      supportingPatients: "Vous accompagnez {count} patients.",
      description:
        "Gérez vos invitations, suivez les actualités et échangez en toute sécurité.",
      professionalMembership: {
        title: "Adhésion",
        enabledBadge: "Professionnel",
        disabledBadge: "Standard",
        enabledDescription:
          "L'adhésion professionnelle est active. Vous pouvez accéder au générateur d'entrée clinique HIS/EMR et aux outils d'éducation patient depuis ce tableau de bord.",
        disabledDescription:
          "L'adhésion professionnelle n'est pas encore active sur ce compte.",
      },
      uploadLinks: {
        title: "Patient upload link",
        description:
          "Share a one-time link so this patient can upload records without signing in. The link expires within 24 hours.",
        createButton: "Create upload link",
        creating: "Creating…",
        activeBadge: "Active",
        revokedBadge: "Unavailable",
        copyButton: "Copy link",
        revokeButton: "Revoke link",
        revoking: "Revoking…",
        empty: "No upload link has been created for this patient.",
        activeDescription:
          "Anyone with this URL can make one upload submission for this managed patient before the link expires.",
        revokedDescription:
          "This link has expired, was used, or was revoked. Create a new link when uploads are needed again.",
        agreementAcceptedTemplate: "Agreement accepted {date}",
        lastUsedTemplate: "Last used {date}",
        neverUsed: "Not used yet",
        toasts: {
          created: "Upload link is ready.",
          revoked: "Upload link revoked.",
          copied: "Upload link copied.",
          copyFailed: "We couldn't copy the link. Select and copy it manually.",
          failed: "Upload link action failed.",
        },
      },
      professionalTools: {
        title: "Outils professionnels",
        badge: "Professionnel",
        description:
          "Lancez des rapports destinés aux cliniciens pour les patients proxy directement depuis votre tableau de bord.",
        hisExportTitle: "Générateur d'entrée clinique HIS/EMR",
        hisExportDescription:
          "Générez des entrées cliniques structurées et des notes narratives adaptées aux systèmes médicaux.",
        patientEducationTitle: "Rapport d'éducation du patient",
        patientEducationDescription:
          "Créez des supports pédagogiques en langage clair à remettre aux patients et à leurs proches.",
        launchTitle: "Lancer pour un patient proxy",
        launchLabel: "Ouvrir l'espace Explore de {name}",
        patientNameFallback: "patient proxy",
        noProxyPatients:
          "Créez un patient proxy pour débloquer ces outils dans un espace de travail dédié au patient.",
      },
      activePatients: "Patients suivis",
      secureAccess: "Accès sécurisé",
      pendingInvitations: "Invitations en attente",
      waitingResponse: "En attente de réponse",
      unreadThreads: "Conversations non lues",
      newMessages: "Nouveaux messages",
      activePatientsCount: "Patients suivis ({count})",
      secureAccessDescription:
        "Vous accédez de manière sécurisée aux données des patients suivants.",
      readyToSupport: "Prêt à aider",
      readyToSupportDescription:
        "Les patients ayant accepté votre invitation apparaîtront ici.",
      pendingInvitationsCount: "Invitations reçues ({count})",
      acceptInvitations:
        "Acceptez ces invitations pour rejoindre leur équipe d'aidants.",
      allCaughtUp: "Tout est à jour",
      noPendingInvitations: "Aucune invitation en attente.",
      relationship: "Lien :",
      unreadMessages: "Messages non lus",
      upToDate: "À jour",
      joined: "Rejoint le",
      invited: "Invité le",
      viewMessages: "Voir les messages",
      manageAccess: "Gérer l'accès",
      invitationPending: "Invitation envoyée",
      reviewInvitation: "Voir l'invitation",
      justNow: "à l'instant",
      priorityInbox: {
        title: "Boîte de réception prioritaire",
        description: "Éléments urgents nécessitant votre attention immédiate.",
        viewAll: "Voir la file complète",
      },
      upcomingTasks: {
        title: "Tâches à venir",
        description: "Tâches planifiées et échéances pour vos patients.",
        empty: "Aucune tâche à venir.",
        dueToday: "Échéance aujourd'hui",
        overdueLabel: "Tâches en retard",
      },
      quickActions: {
        openQueue: "Ouvrir la file",
        newMessage: "Nouveau message",
        viewPatients: "Voir les patients",
      },

      creditsCard: {
        title: "Crédits",
        unavailable: "Crédits indisponibles",
        cta: "Acheter des crédits",
        analysesRemaining: {
          singular: "analyse restante",
          pluralTemplate: "analyses restantes",
        },
        balance: "Solde",
        freeTrial: "Essai gratuit",
        used: "Utilisés",
        freeTrialProgress: "{remaining} sur {total} crédits gratuits restants",
      },
      proxy: {
        sectionTitle: "Patients mandataires",
        createButton: "Créer un patient mandataire",
        createTitle: "Créer un patient mandataire",
        createDescription: "Créez un compte patient que vous gérez en son nom.",
        creating: "Création…",
        nameLabel: "Nom complet",
        dateOfBirthLabel: "Date de naissance",
        primaryDiagnosisLabel: "Diagnostic principal",
        diagnosisStageLabel: "Stade du diagnostic",
        namePlaceholder: "Nom complet",
        diagnosisPlaceholder: "ex: Cancer du sein",
        stagePlaceholder: "ex: Stade II",
        emptyState:
          "Aucun patient mandataire pour le moment. Créez-en un pour gérer ses dossiers en son nom.",
        managingBanner: "Gestion au nom de {patientName}",
        backToOverview: "Retour à la vue d'ensemble",
        deleteConfirm:
          "Êtes-vous sûr de vouloir supprimer ce patient mandataire ? Ses données ne seront plus accessibles.",
        deleteButton: "Supprimer le patient mandataire",
        settings: "Ouvrir le tableau de bord",
        settingsTitle: "Paramètres du patient",
        maxReached:
          "Vous avez atteint le maximum de {max} patients mandataires.",
      },
      recentActivity: "Activité récente",
    },
    documents: {
      title: "Documents",
      breadcrumb: "Documents",
      pageTitle: "Centre de documents",
      pageDescription:
        "L'espace central pour tous les dossiers médicaux. Suivez leur traitement et découvrez les analyses IA au fil de l'eau.",
      mobileSummary: {
        text: "Importez et organisez vos dossiers de santé avec des résumés IA rapides.",
        nextStep: "Importer un document",
      },
      untitledDocument: "Document sans titre",
      upload: {
        dragDrop: "Glissez vos fichiers ici, ou ",
        browse: "parcourez vos dossiers",
        acceptsTemplate: "PDF, JPEG, PNG · max {size} Mo par fichier",
        modes: {
          single: "Document unique",
          multipage: "Rapport multipage",
        },
        recoveredReport: {
          title: "Rapport multipage",
          description: "Ajoutez les photos des pages dans l’ordre.",
          addPages: "Ajouter des pages",
          upload: "Téléverser le rapport récupéré",
          pageLabelTemplate: "Page {page}",
          removePage: "Retirer la page",
          moveEarlier: "Déplacer plus tôt",
          moveLater: "Déplacer plus tard",
          minPagesMessage: "Ajoutez au moins 2 pages.",
          maxPagesMessage: "Jusqu’à 15 pages par rapport récupéré.",
          successTemplate:
            "{file} a été téléversé comme un seul rapport récupéré.",
        },
        features: {
          triage: {
            title: "Triage intelligent",
            description: "Analyse et extraction IA lancées dès l'envoi.",
          },
          storage: {
            title: "Coffre-fort sécurisé",
            description:
              "Les fichiers sont stockés dans le compartiment Cloudflare configuré. Le traitement IA facultatif peut utiliser des fournisseurs indiqués uniquement s’il est activé explicitement.",
          },
        },
        messages: {
          invalidTypeTemplate: "Format non supporté : {file}.",
          tooLargeTemplate: "Fichier trop volumineux ({file} > {size} Mo).",
          successTemplate: "{file} ajouté avec succès.",
          unexpectedResponse: "Erreur serveur inattendue.",
          unsupportedFileSignature: "Signature de fichier non prise en charge.",
          signatureNotRecognised:
            "Signature de fichier non reconnue. Téléversez un fichier PDF, JPEG ou PNG.",
          mimeMismatchWarningTemplate:
            "Contenu {detectedMime} détecté alors que le fichier était déclaré comme {declaredMime}.",
          uploadFailed: "Échec de l'envoi. Veuillez réessayer.",
          uploadQueuedForRetry:
            "Document téléversé, mais le traitement n'a pas encore pu démarrer. Nous réessaierons automatiquement.",
          onlyPatientsCanUploadDocuments:
            "Seuls les patients peuvent téléverser des documents.",
          documentFileRequired: "Le fichier du document est requis.",
          processingStarted: "Document téléversé. Le traitement a commencé.",
          unreachable: "Serveur injoignable.",
          duplicate: {
            alreadyUploadedToast: "Ce fichier a déjà été téléversé.",
            alreadyUploadedInline: "Déjà téléversé.",
            viewDocument: "Voir le document",
          },
          paymentRequiredToast:
            "Ajoutez des crédits pour téléverser et traiter des documents.",
        },
      },
      detail: {
        metaTitle: "Document",
        metaTitleDocument: "Documents",
        breadcrumb: "Documents",
        breadcrumbDocument: "Détail",
        backToDocuments: "Retour aux documents",
        document: "Document",
        documentDetail: "Détail du document",
        uploaded: "Ajouté le",
        updatedTemplate: "Mis à jour {relative}",
        source: "Source",
        notSummarized:
          "Pas de résumé disponible. Relancez l'analyse pour générer une synthèse.",
        tokensProcessed: "{count} tokens analysés",
        highlightedFindings: "Points d'attention",
        fullText: "Texte complet",
        clinicalNotes: "Notes cliniques",
        original: "Original",
        inlineViewer: "Aperçu",
        structuredTextNotAvailable:
          "Texte structuré indisponible. Relancez l'analyse une fois l'OCR terminé.",
        reviewTab: "Révision",
        reviewInstructions:
          "Corrigez le résumé Markdown ci-dessous. Vos modifications remplaceront la version IA.",
        reviewPlaceholder:
          "Saisissez ici le texte corrigé pour le patient et l'assistant.",
        tabs: {
          summary: "Résumé",
          fullText: "Texte complet",
          original: "Original",
          review: "Révision",
        },
        validation: {
          addMarkdownBeforeSave:
            "Ajoutez du contenu Markdown avant d’enregistrer.",
          addMarkdownBeforeReview:
            "Ajoutez du contenu Markdown avant de valider la révision.",
        },
        status: {
          saving: "Enregistrement…",
          notReviewed: "Non révisé",
          reviewedByCareTeam: " · Révisé par l'équipe",
          reviewedTemplate: "Révisé {relative}{reviewer}",
        },
        actionMessages: {
          missingDocumentReference: "Référence du document manquante.",
          retryQueued: "Nouvel essai mis en file d’attente.",
          invalidPriority: "Priorité invalide.",
          priorityUpdatedTemplate: "Priorité mise à jour : {priority}.",
          priorityAlreadySetTemplate:
            "Le document est déjà défini sur la priorité {priority}.",
          noteRequired: "Une note est requise.",
          annotationAdded: "Note ajoutée.",
          invalidAnnotationPayload: "Charge utile d'annotation invalide.",
          unsupportedAction: "Action non prise en charge.",
          requestFailed: "Échec de la requête. Veuillez réessayer.",
          onlyPatientsCanManageDocuments:
            "Seuls les patients peuvent gérer les documents.",
          documentDetailsUpdated: "Détails du document mis à jour.",
          documentRemoved: "Document supprimé.",
          onlyPatientsCanEditDocuments:
            "Seuls les patients peuvent modifier les documents.",
          markdownContentRequired: "Le contenu Markdown est requis.",
          documentMarkdownUpdated: "Markdown du document mis à jour.",
          onlyPatientsCanReprocessDocuments:
            "Seuls les patients peuvent relancer le traitement des documents.",
          documentReprocessingRequested: "Relance du traitement demandée.",
          documentNotFound: "Document introuvable.",
          documentDataUnavailable: "Données du document indisponibles.",
          documentQueueNotConfigured:
            "La file de documents n'est pas configurée. Veuillez contacter le support.",
          documentTypeCannotBeReprocessedAutomatically:
            "Ce type de document ne peut pas être retraité automatiquement.",
          noMetadataChangesDetected:
            "Aucune modification des métadonnées détectée.",
          documentNotProcessedYet:
            "Le document n'a pas encore été traité. Veuillez réessayer plus tard.",
          structuredDataUpdateFailed:
            "Nous avons enregistré votre Markdown, mais nous n'avons pas pu mettre à jour les données structurées. Veuillez réessayer.",
          unsupportedExportFormat: "Format d’export non pris en charge.",
        },
        processing: {
          completed: "Terminé",
          failed: "Échec",
          canceled: "Annulé",
          manualReview: "Révision manuelle",
          queued: "En file",
          steps: {
            contentIngestion: "Ingestion du contenu…",
            geminiExtraction: "Extraction IA…",
            structuredExtraction: "Extraction structurée…",
            entityPersistence: "Enregistrement des entités…",
            processing: "Traitement…",
          },
        },
        markAsReviewed: "Valider la révision",
        reviewOptionalLabel: "Optionnel",
        notReviewedYet: "Non révisé.",
        reviewStatusNotReviewed: "Non révisé",
        reviewedByCareTeam: "Révisé par l'équipe",
        reprocessWithGemini: "Relancer l'analyse IA",
        reprocessing: "Analyse en cours…",
        extractionDetails: "Détails techniques",
        extractionModelLabel: "Modèle",
        extractionLatencyLabel: "Latence",
        extractionFileSizeLabel: "Taille",
        extractionStrategyLabel: "Stratégie",
        extractionReviewedLabel: "Révision",
        manualReviewLabel: "Manuelle",
        geminiPdfLabel: "PDF IA",
        geminiImageLabel: "Image IA",
        downloadOriginal: "Télécharger",
        addNotePlaceholder: "Ajouter une note…",
        contextOptional: "Contexte (optionnel)",
        useSelectedText: "Citer la sélection",
        pasteExcerptPlaceholder:
          "Collez un extrait ou laissez Polaris capturer votre sélection.",
        maxCharacters: "Max 500 car. (sélection incluse).",
        saving: "Enregistrement…",
        saveNote: "Enregistrer",
        notesAndHighlights: "Notes & Surlignages",
        noAnnotations:
          "Aucune annotation. Notez ici vos questions ou points clés.",
        added: "Ajouté",
        documentMetadata: "Métadonnées",
        operationalDetails: "Suivi opérationnel.",
        priority: "priorité",
        version: "v{version}",
        uploadedLabel: "Ajouté le",
        checksum: "Somme de contrôle",
        lastUpdate: "MAJ",
        archived: "Archivé",
        downloadOriginalButton: "Télécharger l'original",
        openInNewTab: "Ouvrir (nouvel onglet)",
        documentDetails: "Infos document",
        titleLabel: "Titre",
        titlePlaceholder: "ex: IRM Cérébrale",
        documentTypeLabel: "Type",
        documentTypePlaceholder: "Labo, Imagerie, Compte rendu…",
        saveChanges: "Enregistrer",
        retryIngestion: "Relancer l'ingestion",
        jobStatus: {
          completed: "Terminé",
          failed: "Échec",
          canceled: "Annulé",
          needsManualReview: "À réviser",
          queued: "En file d'attente",
          processing: "Traitement…",
          contentIngestion: "Lecture…",
          geminiExtraction: "Analyse IA…",
          structuredExtraction: "Structuration…",
          entityPersistence: "Sauvegarde…",
        },
        requeuing: "Remise en file…",
        retryIngestionDescription:
          "Relance le traitement complet. Utile en cas de blocage ou d'erreur.",
        returnToStandardPriority: "Priorité standard",
        escalateToHighPriority: "Priorité haute",
        standardPriorityDescription: "Traitement par lots classique.",
        highPriorityDescription: "Traitement accéléré (file prioritaire).",
        updating: "Mise à jour…",
        dangerZone: "Zone de danger",
        dangerZoneDescription:
          "Suppression définitive du document et des données associées.",
        deleteDocument: "Supprimer",
        deleteDocumentTitle: "Supprimer ce document ?",
        deleteDocumentDescription:
          "Irréversible. Le fichier, les annotations et les analyses IA seront effacés.",
        cancel: "Annuler",
        delete: "Supprimer",
        deleting: "Suppression…",
        aiInsight: "Analyse IA",
        summariesGenerated: "Résumés issus de l'analyse approfondie.",
        notProcessed: "Document non traité par l'assistant.",
        tokensProcessedLabel: "Tokens : {count}",
        processingHistory: "Historique traitement",
        queueAttempts: "Journal des tentatives et erreurs.",
        noJobs: "Aucun job enregistré.",
        queued: "En file",
        statusLabel: "Statut",
        attempts: "Essais",
        completed: "Terminé",
        error: "Erreur",
        extractedEntities: "Données extraites",
        structuredValues: "Valeurs structurées identifiées.",
        noEntities: "Aucune donnée structurée.",
        type: "Type",
        value: "Valeur",
        confidence: "Confiance",
        revisionHistory: "Historique révisions",
        loggedActions: "Journal des modifications.",
        exportAudit: "Export Audit (CSV)",
        noRevisions: "Aucune révision.",
      },
      list: {
        error: {
          title: "Impossible de charger vos documents.",
          retryLabel: "Réessayer",
        },
        filters: {
          all: "Tous",
          pending: "En attente",
          processing: "En cours",
          manual_review: "À réviser",
          ready: "Prêts",
          failed: "Échoués",
          archived: "Archivés",
        },
        table: {
          document: "Document",
          status: "Statut",
          priority: "Priorité",
          uploaded: "Date d'ajout",
          documentDate: "Date",
          documentDateMissing: "Définir la date",
          documentDateTooltip: "Cliquez pour modifier la date du document",
          documentDateUpdated: "Date du document mise à jour.",
          queueStatus: "File d'attente",
          summary: "Résumé",
          viewSummaryAriaTemplate: "Afficher le résumé de {title}",
          aiStatus: "Analyse IA",
          queueStatusNoJobs: "Aucune tâche",
          queueStatusWaitingTemplate: "En attente depuis {time}",
          queueStatusNotAvailable: "N/A",
          summaryAwaiting: "Génération du résumé…",
          aiInsight: "Analyse IA",
          documentUntitled: "Sans titre",
          documentUnknownType: "Type inconnu",
          mobileViewDetails: "Détails",
          mobileDownload: "Télécharger",
          mobileShowingTemplate: "{count} document(s)",
        },
        empty: {
          message: "Aucun document trouvé avec ces filtres.",
        },
        recoveredReport: {
          pageCountTemplate: "{count} pages récupérées",
        },
        rowActions: {
          ariaLabel: "Actions",
          viewDetails: "Voir les détails",
          downloadOriginal: "Télécharger l'original",
          delete: "Supprimer",
          confirmTitle: "Confirmer la suppression",
          confirmDescription:
            "Attention : cette action est définitive. Le document et toutes les données associées (chronologie, biomarqueurs, analyses IA) seront effacés.",
          confirmCancel: "Annuler",
          confirmDelete: "Supprimer définitivement",
          confirmDeleting: "Suppression…",
          toastDeleted: "Document supprimé.",
        },
        actions: {
          loadMore: "Charger plus de documents",
          loadingMore: "Chargement…",
        },
      },
    },
    assistant: {
      metaTitle: "Espace Assistant",
      threadFallbackTitle: "Conversation sans titre",
      sessionFromTemplate: "Session du {started}",
      actions: {
        missingSessionId: "ID de session manquant",
        unsupportedAction: "Action non supportée",
      },
      apiErrors: {
        invalidRequestBody: "Corps de requête invalide",
        missingMessages: "Messages manquants",
        missingSessionId: "ID de session manquant",
        sessionNotFoundOrArchived: "Session introuvable ou archivée",
        emptyPrompt: "Invite vide",
        failedToProcessRequest: "Impossible de traiter la requête de chat",
      },
      breadcrumb: "Assistant",
      heroTitle: "Espace Assistant IA",
      heroDescription:
        "Reprenez vos échanges, utilisez les suggestions rapides et obtenez des réponses IA en temps réel, adaptées à votre situation.",
      sidebar: {
        title: "Conversations",
        description:
          "Retrouvez un échange précédent ou entamez une nouvelle discussion.",
        newChatAria: "Démarrer un nouveau chat",
        empty:
          "Aucune conversation. Lancez un nouveau chat pour échanger avec votre assistant IA.",
      },
      header: {
        newConversation: "Nouvelle conversation",
        updatedAgo: "Mis à jour il y a {distance}",
        readyFirstMessage: "Prêt pour votre premier message",
        messagesCount: "{count} messages",
      },
      input: {
        placeholder: "Demandez un résumé, des conseils ou un suivi…",
      },
      toasts: {
        sendFailed: "Échec de l'envoi. Veuillez réessayer.",
        selectConversation: "Sélectionnez une conversation avant d'écrire.",
        waitStreaming: "Veuillez attendre la fin de la réponse en cours.",
      },
      stats: {
        online: "En ligne",
        idle: "Inactif",
        prompts: "Questions",
        responses: "Réponses",
        thisWeek: "cette semaine",
        flagged: "Signalés",
        biomarkers: "biomarqueurs",
        latestDoc: "Dernier doc :",
        untitled: "Sans titre",
        nextEvent: "Prochain événement :",
        onDate: "le",
      },
      empty: {
        title: "Lancez votre conversation",
        description:
          "Interrogez vos documents, préparez vos rendez-vous ou demandez des synthèses à partager. Votre assistant IA est là pour vous aider.",
        features: {
          documentAnalysis: "Analyse documentaire",
          visitPreparation: "Préparation consultation",
          healthSummaries: "Synthèses santé",
          biomarkerInsights: "Suivi biomarqueurs",
        },
      },
    },
    messages: {
      breadcrumb: "Messages",
      pageTitle: "Messagerie sécurisée",
      pageDescriptionPatient:
        "Échangez en toute sécurité avec votre équipe d'aidants.",
      pageDescriptionCaregiver:
        "Communiquez en toute sécurité avec vos patients.",
      threadsTitle: "Conversations",
      tabs: {
        all: "Tous",
        archived: "Archivés",
      },
      search: {
        placeholder: "Rechercher des conversations…",
        noMatches: "Aucun résultat trouvé",
        noConversations: "Pas encore de conversations",
      },
      dateSeparator: {
        today: "Aujourd'hui",
        yesterday: "Hier",
      },
      newMessagesDivider: "Nouveaux messages",
      actions: {
        copy: "Copier le texte",
        delete: "Supprimer le message",
        deleteConfirm: "Êtes-vous sûr de vouloir supprimer ce message ?",
        messageActions: "Actions du message",
      },
      dropdown: {
        viewProfile: "Voir le profil",
        archiveThread: "Archiver la conversation",
        blockUser: "Bloquer l'utilisateur",
      },
      archive: {
        button: "Archiver",
        unarchive: "Désarchiver",
        showArchived: "Afficher les archivés",
      },
      composer: {
        charCount: "{current}/{max}",
        charWarning: "Limite de caractères bientôt atteinte",
        attachFile: "Joindre un fichier",
        attachFileComingSoon: "Joindre un fichier (Bientôt disponible)",
      },
      emptyThreads: {
        title: "Aucune conversation",
        descriptionPatient:
          "Invitez un membre de votre équipe d'aidants pour commencer à échanger.",
        descriptionCaregiver:
          "Attendez qu'un patient vous invite dans son équipe.",
      },
      selectThread: {
        title: "Sélectionnez une conversation",
        description: "Choisissez un fil de discussion pour voir les messages.",
      },
      threadItem: {
        noMessages: "Aucun message",
      },
      threadEmptyState: {
        title: "Démarrer la conversation",
        description: "Envoyez le premier message pour commencer.",
      },
      input: {
        label: "Votre message",
        placeholder: "Écrivez votre message… (Cmd/Ctrl + Entrée pour envoyer)",
        shortcutHint: "Cmd/Ctrl + Entrée pour envoyer",
        sendAria: "Envoyer",
      },
      toasts: {
        sent: "Envoyé",
        sentLive: "Message envoyé",
        sendFailed: "Échec de l'envoi",
        deleted: "Message supprimé",
        archived: "Conversation archivée",
        unarchived: "Conversation désarchivée",
        copied: "Message copié",
      },
      apiErrors: {
        failedToGetThread: "Impossible de récupérer le fil.",
        failedToGetMessages: "Impossible de récupérer les messages.",
        failedToGetThreads: "Impossible de récupérer les conversations.",
        threadIdAndContentRequired: "L’ID du fil et le contenu sont requis.",
        contentRequired: "Le message ne peut pas être vide.",
        contentTooLong: "Le message est trop long (max. 10 000 caractères).",
        threadIdRequired: "L’ID du fil est requis.",
        messageIdRequired: "L’ID du message est requis.",
        invalidAction: "Action invalide.",
        failedToSendMessage: "Impossible d’envoyer le message.",
        failedToMarkRead: "Impossible de marquer les messages comme lus.",
        failedToArchiveThread: "Impossible d’archiver la conversation.",
        failedToDeleteMessage: "Impossible de supprimer le message.",
      },
      statusLabels: {
        sending: "Envoi en cours",
        sent: "Envoyé",
        delivered: "Remis",
        read: "Lu",
      },
      statusAriaTemplate: "Message {status}",
    },
    caregivers: {
      metaTitle: "Mon équipe d'aidants",
      breadcrumb: "Équipe d'aidants",
      patientNameFallback: "Patient",
      actions: {
        inviteErrorRole:
          "Seuls les patients peuvent inviter des membres de l'équipe d'aidants.",
        emailRequired: "L'e-mail est requis.",
        maxInvitesError:
          "Vous avez atteint le nombre maximum d'invitations en attente (10). Veuillez attendre que les invitations existantes soient acceptées ou annulez-les avant d'en envoyer d'autres.",
        inviteErrorGeneric: "Impossible d'envoyer l'invitation.",
        invalidRequest: "Demande invalide.",
        updateError:
          "Impossible de mettre à jour les permissions de l'équipe d'aidants.",
        revokeError: "Impossible de retirer l'accès.",
        respondErrorRole:
          "Seuls les patients peuvent résoudre les demandes de gestion d'accès.",
        respondErrorGeneric:
          "Impossible de mettre à jour cette demande d'accès.",
        resendErrorRole: "Seuls les patients peuvent renvoyer des invitations.",
        resendErrorGeneric: "Impossible de renvoyer l'invitation.",
        unsupportedAction: "Action non supportée.",
        successInvite: "Invitation envoyée",
        successAccessRevoked: "Accès retiré",
        successPermissionsUpdated:
          "Permissions de l'équipe d'aidants mises à jour",
        successRequestUpdated: "Demande d'accès mise à jour.",
        successResend: "Invitation renvoyée avec succès",
        newRequestToast: "Demande de gestion d'accès reçue",
        newRequestDesc: "Vérifiez et répondez ci-dessous.",
      },
      apiErrors: {
        acceptRoleRequired:
          "Seuls les membres de l’équipe d'aidants peuvent accepter les invitations.",
        relationshipIdRequired: "L’ID de la relation est requis.",
        acceptFailed: "Impossible d’accepter l’invitation.",
        revokeFailed: "Impossible de retirer l’accès.",
      },
      pageTitle: "Mon équipe d'aidants",
      pageDescriptionTemplate:
        "{name}, invitez vos proches à accéder à vos données de santé en toute sécurité. Vous gardez le contrôle et pouvez retirer l'accès à tout moment.",
      invite: {
        title: "Inviter un proche",
        description:
          "Envoyez une invitation par e-mail. La personne devra créer un compte ou se connecter pour accepter.",
        form: {
          emailLabel: "E-mail",
          emailPlaceholder: "support@exemple.com",
          relationshipLabel: "Lien (optionnel)",
          relationshipPlaceholder: "Maman, Conjoint, Ami…",
          sendButton: "Envoyer l'invitation",
        },
        validation: {
          alreadyInvited: "Cette personne a déjà une invitation en attente.",
          alreadyMember:
            "Cette personne fait déjà partie de votre équipe d'aidants.",
        },
      },
      empty: {
        title: "Équipe vide",
        description:
          "Invitez une personne de confiance pour vous aider et partager vos données en toute sécurité.",
      },
      active: {
        title: "Membres actifs ({count})",
        description:
          "Ces personnes ont accepté l'invitation et accèdent à vos données.",
      },
      pending: {
        title: "Invitations en attente ({count})",
        description: "En attente d'acceptation.",
      },
      revoked: {
        title: "Accès retirés ({count})",
        description: "Ces personnes n'ont plus accès à vos données.",
      },
      activity: {
        title: "Activité de l’équipe d'aidants",
        emptyMessage:
          "Votre équipe d'aidants n’a pas encore accédé à votre espace de travail.",
      },
      manageRequests: {
        title: "Demandes d'accès à la gestion",
        description:
          "Les membres de l'équipe d'aidants peuvent demander des autorisations de niveau gestion à partir de l'espace de soutien. Approuvez ou refusez ces demandes ci-dessous.",
        caregiverNameFallback: "Membre de l'équipe d'aidants",
        emailPending: "E-mail en attente",
        requestedTemplate: "Demandé {time}",
        pendingReview: "En attente",
        actions: {
          grant: "Accorder l'accès gestion",
          deny: "Refuser la demande",
        },
      },
      card: {
        access: {
          canEditTitle: "Édition autorisée",
          canEditDescription: "Peut ajouter ou modifier vos données.",
          viewOnlyTitle: "Lecture seule",
          viewOnlyDescription: "Peut consulter mais ne peut pas modifier.",
          editToggleLabel: "Droits d'édition",
          editToggleAriaEnable: "Activer l'édition pour {name}",
          editToggleAriaDisable: "Désactiver l'édition pour {name}",
        },
        meta: {
          invited: "Invité le {time}",
          accepted: "Accepté le {time}",
          revoked: "Retiré le {time}",
        },
        invitationExpiry: {
          expiredTemplate: "Invitation expirée {time}",
          expiresTemplate: "Invitation expire {time}",
        },
        actions: {
          resendInvitation: "Renvoyer l’invitation",
          cancelInvitation: "Annuler l’invitation",
        },
        dialogs: {
          cancelInvitation: {
            title: "Annuler l’invitation ?",
            descriptionTemplate:
              "Êtes-vous sûr(e) de vouloir annuler l’invitation pour {name} ? Cette personne ne pourra plus l’accepter.",
            cancel: "Conserver l’invitation",
            confirm: "Oui, annuler l’invitation",
          },
          revokeAccess: {
            title: "Retirer l’accès ?",
            descriptionTemplate:
              "Êtes-vous sûr(e) de vouloir retirer l’accès pour {name} ? Cette personne perdra immédiatement l’accès à vos informations de santé.",
            cancel: "Conserver l’accès",
            confirm: "Oui, retirer l’accès",
          },
        },
        permissionsSheet: {
          title: "Permissions",
          viewDetailsAria: "Voir les détails des permissions",
          descriptionTemplate: "Niveau d’accès : {level}",
          whatTheyCanDo: "Ce qu’ils peuvent faire",
          levels: {
            manage: "Gérer",
            view: "Lecture seule",
          },
          items: {
            viewDocuments: {
              label: "Voir les documents",
              description: "Peut consulter les documents téléchargés",
            },
            uploadDocuments: {
              label: "Téléverser des documents",
              description: "Peut téléverser de nouveaux documents",
            },
            readMessages: {
              label: "Lire les messages",
              description: "Peut consulter les conversations",
            },
            sendMessages: {
              label: "Envoyer des messages",
              description:
                "Peut vous envoyer des messages à vous et à votre équipe",
            },
            viewTasks: {
              label: "Voir les tâches",
              description:
                "Peut consulter votre liste de tâches et vos actions",
            },
            manageTasks: {
              label: "Gérer les tâches",
              description: "Peut créer, modifier et terminer des tâches",
            },
          },
        },
        revokeButton: "Retirer l'accès",
        sendingInvitation: "Envoi…",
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
        permissionsUpdated: "Permissions mises à jour",
      },
    },
    patients: {
      breadcrumb: "Mes patients",
      pageTitle: "Mes patients",
      pageDescriptionTemplate:
        "{name}, accédez aux données de santé des patients qui vous ont invité et échangez via la messagerie sécurisée.",
      empty: {
        title: "Aucun patient",
        description:
          "Attendez qu'un patient vous invite. Une fois accepté, il apparaîtra ici.",
      },
      active: {
        title: "Patients actifs ({count})",
        description:
          "Vous avez accès aux données et à la messagerie de ces patients.",
      },
      pending: {
        title: "Invitations reçues ({count})",
        description: "Vous avez été invité mais n'avez pas encore accepté.",
      },
      card: {
        relationshipPrefix: "Lien : {relationship}",
        status: {
          pending: "En attente",
          accepted: "Accepté",
          revoked: "Retiré",
        },
        meta: {
          invited: "Invité le {time}",
          accepted: "Accepté le {time}",
        },
        actions: {
          viewWorkspace: "Voir l’espace de travail",
          message: "Message",
          acceptInvitation: "Accepter",
        },
        pending: "en attente",
      },
      toasts: {
        invitationAccepted: "Invitation acceptée",
      },
    },
    timeline: {
      breadcrumb: "Chronologie",
      pageTitle: "Ma chronologie santé",
      pageDescription:
        "Chaque document traité devient un événement. Filtrez, exportez ou ajoutez manuellement vos propres événements.",
      dateRange: {
        all: "Tout",
        last3m: "3 derniers mois",
        last6m: "6 derniers mois",
        last1y: "1 an",
      },
      dateAgo: {
        today: "Aujourd'hui",
        daysAgoTemplate: "il y a {count} jours",
      },
      moreEventsTemplate: "+{count} autres",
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
        medium: "Moyenne",
        high: "Élevée",
      },
      filters: {
        label: "Filtrer la chronologie",
        placeholder: "Type d'événement",
        allEvents: "Tous",
      },
      views: {
        enhanced: "Vue détaillée",
        classic: "Vue liste",
      },
      showingCount: "{filtered} événements affichés sur {total}.",
      actions: {
        print: "Imprimer",
        exportCsv: "Exporter en CSV",
      },
      dateUnknown: "Date inconnue",
      uploadedDateDetailTemplate: "Téléversé le {date}",
      empty:
        "Aucun événement trouvé. Polaris ajoutera automatiquement les prochains documents traités.",
      group: {
        unscheduled: "Non planifié",
      },
      event: {
        sourceLinked: "Source : document lié",
      },
      csv: {
        headers: {
          date: "Date",
          type: "Type",
          title: "Titre",
          description: "Description",
          documentId: "ID Document",
          status: "Statut",
        },
      },
      mockEvents: {
        initialConsultation: {
          title: "Consultation initiale",
          description:
            "Premier rendez-vous pour discuter des symptômes et des antécédents médicaux",
        },
        bloodWorkResults: {
          title: "Résultats d’analyses sanguines",
          description: "Hémogramme complet et bilan métabolique effectués",
        },
        mriScan: {
          title: "IRM",
          description: "IRM réalisée pour évaluer les lésions articulaires",
        },
        treatmentPlanStarted: {
          title: "Début du plan de traitement",
          description: "Physiothérapie et traitement médicamenteux commencés",
        },
        progressReview: {
          title: "Revue de progression",
          description: "Contrôle mensuel pour suivre l’évolution du traitement",
        },
        biomarkerUpdate: {
          title: "Mise à jour des biomarqueurs",
          description: "Les marqueurs d’inflammation montrent une amélioration",
        },
        medicalDocumentUpload: {
          title: "Téléversement de document médical",
          description: "Rapport de référence du spécialiste téléversé",
        },
        medicationInteractionAlert: {
          title: "Alerte : interaction médicamenteuse",
          description:
            "Interaction potentielle détectée entre les médicaments actuels",
        },
        followUpAppointment: {
          title: "Rendez-vous de suivi",
          description: "Revue trimestrielle avec le médecin traitant",
        },
        newPrescription: {
          title: "Nouvelle ordonnance",
          description: "Ordonnance de médicament mise à jour",
        },
      },
      mobileSummary: {
        text: "Une chronologie structurée de votre parcours de santé, alimentée automatiquement à partir de vos dossiers.",
        nextStep: "Voir les événements récents",
      },
    },
    selfReports: {
      breadcrumb: "Mon suivi",
      pageTitle: "Notes personnelles",
      pageDescription:
        "Suivez vos symptômes, votre moral et ajoutez vos observations quotidiennes.",
      assistantSummary: {
        empty:
          "Aucun auto-suivi enregistré. Ajoutez une note rapide pour que l’assistant repère des tendances pour votre équipe d'aidants.",
        severityLabelTemplate: " ({severity})",
        symptomLabelTemplate: " au sujet de {symptom}",
        dateLabelTemplate: " enregistré le {date}",
        summaryOneTemplate:
          "Dernier {category}{severityLabel}{symptomLabel}{dateLabel}. 1 note enregistrée au total.",
        summaryManyTemplate:
          "Dernier {category}{severityLabel}{symptomLabel}{dateLabel}. {count} notes enregistrées au total.",
      },
      filter: {
        label: "Filtrer les notes",
        placeholder: "Catégorie",
        all: "Toutes",
      },
      empty:
        "Aucune note trouvée. Ajoutez une observation pour aider l'assistant à suivre votre évolution.",
      list: {
        symptom: "Symptôme : {value}",
        severity: "Intensité : {value}",
      },
      dialog: {
        trigger: "Ajouter une note",
        title: "Nouvelle observation",
        description:
          "Enregistrez une note rapide pour que l'assistant et votre équipe de soins puissent suivre votre état entre deux rendez-vous.",
        form: {
          categoryLabel: "Catégorie",
          categoryPlaceholder: "ex: symptôme, moral…",
          categorySuggestionsLabel: "Suggestions",
          categorySuggestions: {
            symptom: "Symptôme",
            mood: "Moral",
            medication: "Traitement",
            treatment: "Soins",
            sleep: "Sommeil",
            energy: "Énergie",
          },
          recordedLabel: "Date",
          symptomLabel: "Symptôme (optionnel)",
          symptomPlaceholder: "Que ressentez-vous ?",
          severityLabel: "Intensité",
          severityPlaceholder: "Niveau d'intensité",
          severityOptions: {
            none: "Aucune",
            mild: "Légère",
            moderate: "Modérée",
            severe: "Sévère",
            critical: "Critique",
          },
          notesLabel: "Détails",
          notesPlaceholder:
            "Décrivez ce que vous ressentez ou ce qui est important…",
          saveButton: "Enregistrer",
          saving: "Enregistrement…",
          cancel: "Annuler",
        },
        dictation: {
          start: "Utiliser le micro",
          startAria: "Utiliser le micro pour dicter un auto-signalement",
          disclosureTitle: "Avant l’accès au microphone",
          disclosureDescription:
            "Si vous continuez, le son du microphone est transmis à Google pour être transcrit en direct jusqu’à ce que vous arrêtiez ou quittiez cette page. Polaris ne stocke pas l’enregistrement audio. Rien n’est ajouté à votre dossier médical tant que vous n’avez pas relu et enregistré l’auto-signalement.",
          disclosureContinue: "Continuer avec le micro",
          disclosureCancel: "Pas maintenant",
          stop: "Arrêter",
          cancel: "Annuler la dictée",
          listening:
            "Écoute en cours... parlez naturellement, puis arrêtez pour relire.",
          useTranscript: "Utiliser la transcription",
          drafting: "Création du brouillon...",
          generated: "Généré à partir de la voix. Relisez avant d'enregistrer.",
          safetyReminder:
            "Cette note mentionne des symptômes urgents. Contactez les services d'urgence ou votre équipe de soins si cela peut être une urgence.",
          draftError:
            "Nous n'avons pas pu structurer automatiquement la dictée. La transcription a été placée dans les notes pour relecture.",
          errors: {
            "microphone-unavailable":
              "L'accès au micro a été bloqué ou est indisponible. Vous pouvez toujours saisir la note.",
            "token-unavailable":
              "La dictée vocale est indisponible pour le moment. Vous pouvez toujours saisir la note.",
            "connection-failed":
              "La dictée vocale a été déconnectée. Vous pouvez réessayer ou saisir la note.",
            "not-supported":
              "Ce navigateur ne prend pas en charge la dictée au micro. Vous pouvez toujours saisir la note.",
          },
        },
      },
      toasts: {
        saved: "Note enregistrée.",
        saveError: "Erreur lors de l'enregistrement. Veuillez réessayer.",
        invalid: "Vérifiez les informations saisies.",
      },
      page: {
        cardTitle: "Auto-évaluations du patient",
        cardDescription:
          "Consultez les symptômes, l'humeur et les expériences rapportés par le patient.",
        viewOnlyTitle: "Accès en lecture seule",
        viewOnlyDescription:
          "Vous avez un accès en lecture seule aux auto-évaluations de ce patient. Vous ne pouvez pas ajouter de nouvelles entrées.",
        filterLabel: "Catégorie :",
        filterPlaceholder: "Filtrer par catégorie",
        filterAll: "Toutes les catégories",
        countTemplate: "{count} rapport{s} trouvé",
        fallbackTitle: "Auto-évaluation",
        severityLabel: "Sévérité {value}",
      },
    },
    trials: {
      resultsExperience: clinicalTrialResultsExperienceFallback,
      breadcrumb: "Essais Cliniques",
      pageTitle: "Recherche d'essais cliniques",
      pageDescriptionTemplate:
        "Ces suggestions allient l'analyse de votre dossier par Polaris à une recherche approfondie. Consultez les critères, filtrez les résultats et créez un résumé pour en discuter avec vos médecins.",
      matching: {
        title: "Moteur de recherche",
        statusLabels: {
          pending: "En attente",
          queued: "En file d'attente",
          processing: "Analyse en cours",
          completed: "Terminé",
          failed: "Échec",
          idle: "En attente de lancement",
        },
        descriptions: {
          recently: "récemment",
          completed: "Dernière analyse terminée {time}.",
          failed: "Échec de la dernière tentative {time}.",
          failedWithError: "Échec de la dernière tentative {time} : {error}",
          processing: "Recherche en cours… cela peut prendre quelques minutes.",
          queued: "Votre demande est en file d'attente.",
          idle: "Lancez la recherche pour obtenir des suggestions d'essais.",
        },
        progressPhases: {
          waiting: "Préparation de votre demande de recherche…",
          searching: "Recherche d’essais pertinents sur ClinicalTrials.gov…",
          analyzing: "Analyse de {count} essais selon votre profil…",
          saving: "Finalisation des résultats…",
          done: "Recherche terminée.",
          error: "La recherche a rencontré une erreur.",
        },
        matches: {
          singular: "{count} essai identifié.",
          plural: "{count} essais identifiés.",
          none: "Aucun essai identifié pour le moment.",
        },
        updatedLabel: "Mis à jour {time}",
        assessment: {
          label: "Profondeur d'analyse",
          descriptionTemplate:
            "Nous analyserons en détail les {limit} essais les plus pertinents (max {max}). {hint}",
          selectAria: "Choix de la profondeur",
          placeholder: "Choisir",
          optionTemplate: "Top {count} essais",
          hints: {
            fastest: "Rapide (~15s).",
            balanced: "Équilibré (~30-45s).",
            deeper: "Approfondi (~1min).",
            thorough: "Complet (~2min+).",
          },
        },
        buttons: {
          running: "Recherche en cours…",
          rerun: "Relancer la recherche",
          start: "Lancer la recherche",
        },
        advancedSearch: {
          toggleSimple: "Simple",
          toggleAdvanced: "Avancé",
          title: "Recherche avancée",
          fields: {
            conditionLabel: "Affection",
            conditionPlaceholder: "p. ex. mélanome métastatique",
            locationLabel: "Lieu",
            locationPlaceholder: "Ville/Région/Pays",
            biomarkersLabel: "Biomarqueurs",
            biomarkersPlaceholder: "p. ex. PD-L1 positif, TMB élevé, MSI-H",
            mutationsLabel: "Mutations",
            mutationsPlaceholder: "p. ex. KRAS G12C, BRAF V600E",
            keywordsLabel: "Mots-clés",
            keywordsPlaceholder:
              "Termes supplémentaires, synonymes, informations de stade…",
            commaSeparatedHint: "Valeurs séparées par des virgules",
          },
          therapyFocus: {
            label: "Type de thérapie",
            placeholder: "Auto",
            autoRecommended: "Auto (recommandé)",
            targeted: "Thérapie ciblée",
            immunotherapy: "Immunothérapie",
            cell: "Thérapie cellulaire",
          },
          strictLocation: {
            ariaLabel: "Lieu strict",
            label: "Correspondance stricte du lieu",
          },
        },
        paymentRequiredToast: "Crédits insuffisants pour lancer la recherche.",
        progressLabel: "Progression de la correspondance",
      },
      empty: {
        title: "Recherche d'essais cliniques",
        description:
          "Au fur et à mesure que Polaris analyse votre dossier, les essais correspondant à votre profil apparaîtront ici.",
        ctaLabel: "Retour aux documents",
      },
      wizard: {
        eligibility: {
          title: "Éligibilité",
          description:
            "Découvrez les meilleures correspondances et vérifiez votre compatibilité.",
        },
        filters: {
          title: "Filtres",
          description: "Affinez par localisation, phase d'essai, etc.",
        },
        share: {
          title: "Partage",
          description: "Créez un résumé pour votre médecin ou vos proches.",
        },
      },
      hero: {
        title: "Assistant Essais Cliniques",
        descriptionTemplate:
          "{name}, ces résultats classent les études selon leur pertinence estimée. Examinez les raisons du classement et les critères inconnus avec votre équipe soignante.",
      },
      eligibility: {
        headerTitle: "Études classées par pertinence",
        headerDescriptionTemplate:
          "Polaris a analysé {total} essais et les a classés à partir des informations disponibles dans votre profil médical.",
        continueToFilters: "Voir les filtres",
        labels: {
          location: "Lieu",
          score: "Score heuristique de pertinence",
          matchedCriteria: "Éléments du profil pris en compte",
          noCriteria: "Aucun critère",
          nextSteps: "Critères inconnus ou manquants",
          nothingOutstanding:
            "Aucun critère inconnu enregistré ; l’éligibilité reste à confirmer",
          matchedOn: "Identifié le {time}",
        },
        infoTitle: "Polaris ne détermine pas l’éligibilité",
        infoDescription:
          "Le score de pertinence est une heuristique qui classe les études à partir des données disponibles, et non une probabilité d’éligibilité. Seul le centre de l’essai, avec votre clinicien, peut confirmer l’éligibilité après examen de tous les critères d’inclusion et d’exclusion.",
        badge: {
          recommendation: "Recommandé",
          research: "Recherche",
        },
        statusUnknown: "Inconnu",
      },
      csvHeaders: {
        nctId: "Identifiant NCT",
        title: "Titre",
        phase: "Phase",
        location: "Lieu",
        decision: "Décision",
        rationale: "Justification",
        score: "Score",
      },
      filterBar: {
        country: "Pays",
        decision: "Décision",
        phase: "Phase",
        exportSelected: "Exporter ({count})",
        exportCsv: "Exporter CSV",
        exportPdf: "Exporter PDF",
        copySelected: "Copier la sélection ({count})",
        showingTemplate: "{count} essais",
        all: "Tous",
        preparing: "Préparation…",
      },
      grouping: {
        targeted: "Thérapie ciblée",
        immunotherapy: "Immunothérapie",
        cell: "Thérapie cellulaire",
        other: "Autres",
        trialCount: "{count} essai{s}",
      },
      card: {
        selectAria: "Sélectionner {title}",
        nctPrefix: "NCT",
        score: "Score {score}",
        recruiting: "Recrutement",
        analysis: "Analyse",
        assessNow: "Évaluer",
        assessing: "Analyse…",
        matchedCriteria: "Critères validés",
        missingInfo: "Info manquante",
        moreTemplate: "+{count} autres",
      },
      actions: {
        shareSummaryError:
          "Veuillez sélectionner au moins un essai pour créer le résumé.",
        shareSummaryMismatch:
          "Les essais sélectionnés ne sont plus disponibles. Veuillez actualiser et réessayer.",
        shareSummaryBuildError:
          "Impossible de générer le résumé. Veuillez réessayer.",
        insufficientData:
          "Nous avons besoin d'au moins un document ou d'un auto‑rapport pour lancer la mise en correspondance des essais cliniques.",
        cloudflareError: "Environnement Cloudflare indisponible.",
        startMatchingError:
          "Impossible de lancer la recherche. Veuillez réessayer.",
        trialIdRequired: "ID de l'essai requis",
        nctIdRequired: "ID NCT requis",
        trialNotFound: "Essai non trouvé",
        assessError: "Impossible d'évaluer l'essai. Veuillez réessayer.",
        unsupportedAction: "Action non supportée.",
      },
      shareSummary: {
        titleTemplate: "Liste d’essais cliniques pour {name}",
        trialLineTemplate: "• {title} (NCT {nctId}) — {details}",
        scoreTemplate: "Score heuristique de pertinence {score}/100",
        statusTemplate: "Statut : {status}.",
        locationTemplate: "Lieu : {location}.",
        sponsorTemplate: "Promoteur : {sponsor}.",
        matchedTemplate: "Éléments du profil pris en compte : {criteria}.",
        missingTemplate: "Critères inconnus ou manquants : {items}.",
        footer:
          "Polaris classe les études avec une heuristique ; le score n’est pas une probabilité d’éligibilité. Le centre de l’essai et votre clinicien doivent la confirmer selon tous les critères.",
      },
      toasts: {
        assessmentStarted:
          "Évaluation lancée. Les résultats apparaîtront bientôt.",
        matchingStarted:
          "Recherche lancée. Les résultats seront mis à jour dès qu'ils seront prêts.",
      },
      payment: {
        creditsRequiredTitle: "Crédits requis",
        creditsRequiredDesc:
          "Vous n'avez pas assez de crédits pour lancer la recherche. Chaque analyse coûte {credits} crédits.",
        availableCredits: "{count} crédit{s} disponible{s}",
        freeRunsLeft:
          "{runs} essai{s_runs} gratuit{s} restant{s} ({credits} crédit{s} d'essai)",
        purchaseButton: "Acheter des crédits",
      },
      filters: {
        headerTitle: "Filtrer les résultats",
        subtextTemplate:
          "{shown} correspondances sur {total}. Sélectionnez les essais à inclure dans votre résumé.",
        recruitingFocus: "{count} essais en cours de recrutement.",
        recruitingDisabled: "Tous statuts confondus (y compris fermés).",
        actions: {
          selectAllFiltered: "Tout sélectionner",
          clearSelection: "Tout désélectionner",
          continueToShare: "Générer le résumé",
        },
        groups: {
          location: "Lieu",
          decision: "Libellé généré par le modèle",
          status: "Statut",
          all: "Tous",
          recruiting: "Recrutement actif",
          statusHint:
            "Le filtre 'Recrutement actif' priorise les essais ouverts.",
        },
        card: {
          sourceRecommendation: "Recommandé",
          sourceResearch: "Recherche",
          statusUnknown: "Statut inconnu",
          phasePrefix: "Phase {phase}",
          remote: "À distance",
          scoreLabel: "Score {score}",
          lastAssessed: "Évalué {time}",
          origin: "Source : {origin}",
          includeInSummary: "Inclure au résumé",
          selected: "Sélectionné",
          addToSummary: "Ajouter",
        },
        empty: "Aucun résultat avec ces filtres.",
      },
      share: {
        headerTitle: "Résumé à partager",
        headerDescription:
          "Voici la liste des essais sélectionnés, prête à être partagée avec votre équipe de soins.",
        actions: {
          back: "Retour",
          preparing: "Préparation…",
          copySummary: "Copier le résumé ({count})",
        },
        info: {
          title: "Pourquoi ce résumé ?",
          description:
            "Il condense les informations essentielles pour permettre à votre médecin d'évaluer rapidement ces options. Vous pouvez aussi l'utiliser avec l'assistant Polaris pour préparer vos questions.",
          openAssistant: "Ouvrir l'Assistant",
        },
        selectedTrials: "Essais retenus",
        adjustFilters: "Modifiez les filtres pour ajouter d'autres essais.",
        summaryPreview: "Aperçu",
        readyBadge: "Prêt",
        placeholder: "Sélectionnez des essais pour générer le résumé.",
        toasts: {
          copied: "Résumé copié !",
          readyTitle: "Résumé disponible",
          readyDescription: "Vous pouvez le copier ci-dessous.",
          selectAtLeastOne: "Veuillez sélectionner au moins un essai.",
        },
      },
      detailModal: {
        title: "Détails de l'essai",
        viewOnCtGov: "Voir sur ClinicalTrials.gov",
        close: "Fermer",
        sections: {
          overview: "Vue d'ensemble",
          eligibility: "Analyse d'éligibilité",
          criteria: "Critères correspondants",
          missingInfo: "Information manquante",
          whyFit: "Pourquoi cet essai ?",
          doubleCheck: "Points de vigilance",
          participation: "Participer",
          nextSteps: "Prochaines étapes",
        },
        labels: {
          nctId: "NCT ID",
          title: "Titre",
          status: "Statut",
          phase: "Phase",
          location: "Lieu",
          sponsor: "Promoteur",
          decision: "Libellé généré par le modèle",
          rationale: "Analyse",
          matchLevel: "Niveau de correspondance",
          score: "Score",
          scoreValueTemplate: "{score}/100",
          matchedOn: "Identifié le",
          source: "Source",
          origin: "Via",
          none: "Aucun",
          notSpecified: "Non précisé",
          matchedCriteria: "Critères",
          therapyFocus: "Type de thérapie",
          therapyFocusUnknown: "Type inconnu",
          needsClarification: "À clarifier",
          matchStrength: "Force de la correspondance",
          matchedUnknown: "Date inconnue",
          criteriaMet: "Rempli",
          criteriaNotMet: "Non rempli",
          criteriaUnclear: "Incertain",
          registryUpdated: "Registre mis à jour le {date}",
          scoreBreakdown: "Détail du score",
        },
        summary: {
          title: "Résumé",
          description: "L'essentiel pour vos proches et médecins.",
        },
        buttons: {
          rerun: "Relancer l'analyse",
          assessing: "Analyse…",
        },
        notes: {
          safety:
            "Ces informations sont indicatives. Seule votre équipe médicale et le responsable de l'essai peuvent confirmer votre éligibilité.",
          focus:
            "Nous privilégions les thérapies ciblées, immunothérapies et thérapies cellulaires. Mettez à jour votre dossier pour affiner les résultats.",
        },
        fallbacks: {
          rationale:
            "L'analyse d'éligibilité s'affichera ici une fois terminée.",
          noMissing:
            "Aucun point bloquant identifié. À valider avec votre médecin.",
        },
        therapyFocus: {
          targeted: "Thérapie ciblée",
          immunotherapy: "Immunothérapie",
          cell: "Thérapie cellulaire",
        },
      },
      mobileSummary: {
        text: "Correspondance avancée de votre diagnostic et de vos antécédents avec les essais cliniques en cours de recrutement.",
        nextStep: "Lancer la correspondance",
      },
      printHeader: {
        title: "Export des essais cliniques Polaris",
        subtitle: "Liste restreinte d'essais sélectionnés",
      },
    },
    deepSearch: {
      breadcrumb: "Recherche avancée",
      pageTitle: "Recherche avancée",
      pageDescription:
        "Combinez une recherche IA et la Recherche Google pour identifier de nouvelles pistes thérapeutiques et accéder aux dernières preuves cliniques pertinentes pour votre dossier.",
      reportModal: {
        userQuestionLabel: "Question de l’utilisateur",
        reportTitle: "Rapport Polaris de recherche avancée",
        reportSubtitle:
          "Recherche approfondie dans la littérature avec citations",
        clinicalQuestionTitle: "Question clinique",
      },
      newSearch: {
        label: "Sujet de la recherche",
        title: "Nouvelle recherche",
        description:
          "Quelle question médicale ou décision souhaitez-vous explorer ?",
        placeholder:
          "Ex: Thérapies ciblées pour cancer du sein métastatique ER+/HER2- après progression sous CDK4/6…",
        button: "Lancer l'analyse",
        buttonLoading: "Analyse en cours…",
        helper:
          "Notre système effectue une recherche en 3 étapes : exploration large, approfondissement des pistes, et validation par études de cas.",
        suggestionsLabel: "Besoin d'inspiration ?",
        suggestions: [
          "Quelles sont les dernières options de traitement pour mon type et stade de cancer ?",
          "Comparer les effets secondaires et l'efficacité de mes alternatives de traitement actuelles.",
          "Que signifient mes résultats de biomarqueurs pour mes options de traitement ?",
          "Explorer les options d'immunothérapie disponibles pour ma condition.",
        ],
        placeholderTitle: "Lancez votre première recherche avancée",
        placeholderDescription:
          "Dites-nous quoi chercher et nous lancerons une analyse en 3 étapes avec IA + Recherche Google.",
        badges: {
          geminiWithSearch: "IA + Recherche Google",
          rounds: "3 étapes d'analyse",
          references: "Sources citées & vérifiées",
        },
        toastSuccess:
          "Recherche lancée. Vous serez notifié dès la fin de l'analyse.",
        toastError: "Impossible de lancer la recherche. Veuillez réessayer.",
        paymentRequiredToast: "Crédits insuffisants pour lancer une recherche.",
      },
      previousSearches: {
        title: "Historique",
        description: "Retrouvez ici vos rapports précédents et leurs sources.",
        empty: "Aucune recherche. Lancez votre première analyse ci-dessus.",
        filterPlaceholder: "Filtrer par diagnostic, biomarqueur ou traitement",
        clearFilter: "Effacer",
        noMatches: "Aucune recherche ne correspond à votre filtre.",
        placeholderTitle: "Sélectionnez un rapport pour voir les résultats",
        placeholderDescription:
          "Utilisez le panneau de gauche pour rouvrir un rapport ou créer une nouvelle requête.",
        viewLatest: "Voir le dernier rapport",
      },
      errors: {
        queryTooShort: "Dites-nous quoi chercher (au moins 8 caractères).",
        insufficientData:
          "Nous avons besoin d’au moins un document ou d’une auto-déclaration pour lancer une recherche approfondie.",
        unknownAction: "Action inconnue",
        roundSummaryFallback:
          "Impossible de générer un résumé pour cette étape.",
      },
      apiErrors: {
        reportIdRequired: "L’ID du rapport est requis",
        patientIdRequired: "L’ID du patient est requis",
        reportNotFound: "Rapport introuvable",
      },
      credits: {
        title: "Crédits requis",
        description:
          "Vous n'avez pas assez de crédits pour lancer une recherche approfondie. Chaque analyse coûte {credits} crédits.",
        available: "{count} crédit{s} disponible(s)",
        freeTrial:
          "{runs} essai{s_runs} gratuit(s) restant(s) ({credits} crédit{s_credits} d'essai gratuit)",
        purchase: "Acheter des crédits",
      },
      reportViewer: {
        disclaimer:
          "Cette recherche automatisée est fournie à titre informatif et ne remplace pas un avis médical professionnel.",
        tabs: {
          answer: "Réponse",
          sources: "Sources",
          details: "Détails",
        },
        actions: {
          copy: "Copier",
          print: "Imprimer",
        },
        toasts: {
          copied: "Rapport copié dans le presse-papiers.",
          copyFailed: "Impossible de copier le rapport.",
        },
        helpers: {
          queued:
            "Votre recherche avancée est en file d’attente et va démarrer sous peu…",
          processing:
            "Recherche et analyse des sources. Cela peut prendre quelques minutes…",
          failed:
            "Une erreur s’est produite pendant la recherche. Veuillez réessayer.",
          groundingUnavailable:
            "Les sources n’ont pas pu être vérifiées après plusieurs tentatives. Aucun crédit n’a été utilisé. Lancez une nouvelle recherche pour réessayer.",
          evidenceValidationFailed:
            "Les preuves n’ont pas pu être validées de manière sûre après plusieurs tentatives. Aucun crédit n’a été utilisé. Lancez une nouvelle recherche pour réessayer.",
        },
        emptyTitle: "Rapport de recherche",
        emptyDescription: "Sélectionnez une recherche pour voir les résultats.",
        emptyHelper:
          "Lancez une nouvelle recherche pour obtenir un rapport personnalisé avec sources.",
        headerTitle: "Rapport de recherche IA",
        answer: {
          keySourcesTitle: "Sources clés",
          keySourcesDescription: "Quelques sources qui étayent ce résumé.",
          viewAllSources: "Voir toutes les sources",
        },
        status: {
          completed: "Terminé",
          failed: "Échec",
          researching: "Recherche en cours",
          queued: "En file d'attente",
          round1: "Étape 1 : Exploration (large)",
          round2: "Étape 2 : Approfondissement",
          round3: "Étape 3 : Validation",
          generating: "Finalisation du rapport…",
        },
        progressLabel: "Progression",
        patientContext: {
          title: "Contexte patient",
          description: "Résumé clinique utilisé pour orienter la recherche.",
          contextTitle: "Situation clinique",
          contextEmpty: "Aucun contexte disponible.",
          biomarkerTitle: "Biomarqueurs",
          biomarkerEmpty: "Aucun biomarqueur renseigné.",
        },
        rounds: {
          title: "Détail de l'analyse",
          description:
            "Chaque étape affine les résultats pour garantir la pertinence des preuves trouvées.",
          awaitingFirst: "Attente des premiers résultats…",
          queuedTemplate: "{count} étape(s) en attente.",
          badgeTemplate: "Étape {n}",
          inProgress: "En cours",
          toggleDetails: "Voir/Masquer les détails",
          queryPrefix: "Requête :",
          keyFindings: "Points clés",
          recommendationsTitle: "Pistes suggérées",
        },
        details: {
          technicalTitle: "Détails techniques",
          technicalDescription:
            "Sortie brute de chaque étape de recherche (peut être longue).",
          showTechnicalDetails: "Afficher les détails techniques",
          hideTechnicalDetails: "Masquer les détails techniques",
        },
        mainReport: {
          title: "Rapport final",
          description: "",
          pending: "Le rapport s'affichera ici une fois l'analyse terminée.",
        },
        references: {
          title: "Sources",
          description: "Liste des publications et articles cités.",
        },
      },
      reportCard: {
        status: {
          queued: "En file",
          processing: "Analyse",
          completed: "Terminé",
          failed: "Échec",
        },
        inProgress: "En cours",
        citationsLabel: "citations",
        readyLabel: "Rapport disponible",
        roundProgressTemplate: "Étape {done} / {total}",
      },
      citations: {
        empty: "Les sources s'afficheront ici.",
        viewSource: "Voir la source",
        publishedPrefix: "Publié ",
        accessedPrefix: "Consulté ",
      },
      mobileSummary: {
        text: "Recherchez dans la littérature médicale et obtenez des résumés sourcés basés sur vos dossiers de santé.",
        nextStep: "Lancer une nouvelle recherche",
      },
    },
    guidelines: {
      versionTemplate: "Version {version}",
      versionWithDateTemplate: "Version {version} ({date})",
      markdown: {
        executiveSummary: "Résumé",
        diagnosis: "Diagnostic",
        oneLineSummary: "Résumé en une ligne",
        tnmStaging: "Stadification TNM",
        molecularProfile: "Profil moléculaire",
        criticalDataGaps: "Lacunes critiques de données",
        treatmentStrategy: "Stratégie de traitement",
        treatmentPaths: "Parcours de traitement",
        suggestedTimeline: "Calendrier suggéré",
        clinicalTrialKeywords: "Mots-clés des essais cliniques",
        toxicitySafety: "Gestion de la toxicité et de la sécurité",
        sideEffectMatrix: "Matrice des effets secondaires",
        prehabilitationPlan: "Plan de préhabilitation",
        holisticCare: "Soins holistiques",
        nutritionStrategy: "Stratégie nutritionnelle",
        supplementInteractions: "Interactions avec les suppléments",
        psychosocial: "Soutien psychosocial",
        labels: {
          tumor: "Tumeur",
          nodes: "Ganglions",
          metastasis: "Métastases",
          clinicalStage: "Stade clinique",
          stageExplanation: "Explication du stade",
          visualImplication: "Implication visuelle",
          prognosticImplication: "Implication pronostique",
          urgency: "Urgence",
          mechanism: "Mécanisme",
          protocol: "Protocole",
          contraindications: "Avertissements de contre-indication",
          estimatedDuration: "Durée estimée",
          description: "Description",
          phase: "Phase",
          keywords: "Mots-clés",
          acute: "Aigu",
          cumulative: "Cumulatif",
          longTerm: "À long terme",
          timing: "Timing",
          rationale: "Justification",
          dietaryApproach: "Approche diététique",
          recommendations: "Recommandations",
          biomarker: "Biomarqueur",
          result: "Résultat",
          type: "Type",
          significance: "Signification",
          interaction: "Interaction",
          missingTest: "Examen manquant",
          heritableRiskAnalysis: "Analyse des risques héréditaires",
          familialPattern: "Profil familial",
          caregiverGuidance: "Conseils pour les aidants",
          context: "Contexte",
          doctorDiscussionGuide: "Guide de discussion avec le médecin",
        },
      },
      components: {
        diagnosis: {
          summary: {
            title: "Résumé du diagnostic",
          },
          tnm: {
            title: "Analyse approfondie de la stadification TNM",
            tumor: "T - Tumeur",
            visualImplication: "Implication visuelle :",
            nodes: "N - Ganglions lymphatiques",
            prognosticImplication: "Implication pronostique :",
            metastasis: "M - Métastases",
            clinicalStage: "Groupe de stade clinique",
            notAvailable: "Informations de stadification TNM indisponibles",
            notAvailableDesc:
              "Les détails de stadification n'ont pas été trouvés dans vos dossiers médicaux. Veuillez en discuter avec votre oncologue afin d'obtenir des informations complètes de stadification.",
          },
          molecular: {
            title: "Profil moléculaire et biologique (l’« empreinte »)",
            understanding: "Comprendre les biomarqueurs :",
            prognosticLabel: "Marqueurs pronostiques :",
            prognosticDesc: "Indiquent l’agressivité de la maladie",
            predictiveLabel: "Marqueurs prédictifs :",
            predictiveDesc:
              "Indiquent quels médicaments fonctionneront le mieux",
            bothLabel: "Les deux :",
            bothDesc:
              "Marqueurs ayant une valeur à la fois pronostique et prédictive",
          },
          gaps: {
            title: "Lacunes critiques de données (action requise)",
            nextSteps: "Étapes suivantes :",
            requestTests:
              "Demandez immédiatement ces examens à votre oncologue. Ces examens sont requis par les recommandations NCCN pour une planification optimale du traitement.",
          },
        },
        doctorQuestions: {
          title: "Guide de discussion avec le médecin",
          howToUse: {
            title: "Comment utiliser ce guide :",
            description:
              "Ces questions sont adaptées à votre situation médicale et conçues pour vous aider à avoir une conversation productive avec votre oncologue. N’hésitez pas à les copier dans vos notes ou à imprimer cette page pour l’apporter à votre rendez-vous.",
          },
          copyAll: "Copier toutes les questions",
          critical: {
            title: "Questions critiques",
            description:
              "Ces questions portent sur des aspects urgents ou cruciaux de vos soins et devraient être abordées dès que possible.",
          },
          important: {
            title: "Questions importantes",
            description:
              "Ces questions vous aideront à clarifier des décisions de traitement importantes et à optimiser votre plan de soins.",
          },
          helpful: {
            title: "Questions utiles",
            description:
              "Ces questions peuvent apporter des informations supplémentaires et vous aider à mieux comprendre votre état et votre traitement.",
          },
          noQuestions:
            "Aucune question spécifique n’a été identifiée. Veuillez discuter de votre plan de traitement et de toute préoccupation avec votre oncologue.",
          whyMatters: "Pourquoi c’est important :",
          copied: "Copié !",
          copy: "Copier",
          toasts: {
            questionCopied: "Question copiée dans le presse-papiers",
            allCopied: "Toutes les questions copiées dans le presse-papiers",
          },
        },
        executiveSummary: {
          assessment: {
            compliant: "Conforme",
            partiallyCompliant: "Partiellement conforme",
            needsOptimization: "À optimiser",
            criticalGaps: "Lacunes critiques",
          },
          overallAssessment: {
            title: "Évaluation globale",
            statusLabel: "Statut de conformité NCCN :",
            scoreLabel: "Score de conformité :",
            scoreVisualization: "Visualisation du score :",
          },
          summary: {
            title: "Résumé exécutif",
          },
          insights: {
            title: "Ce que contient ce rapport",
            diagnosis: {
              title: "Diagnostic de précision",
              description:
                "Stadification TNM, profil moléculaire et lacunes de données identifiées",
            },
            treatment: {
              title: "Stratégie de traitement",
              description:
                "Options fondées sur les preuves, chronologie et essais cliniques",
            },
            toxicity: {
              title: "Gestion de la toxicité",
              description:
                "Profils d’effets secondaires et étapes de préparation avant traitement",
            },
            holistic: {
              title: "Prise en charge globale",
              description:
                "Stratégies nutritionnelles, interactions de suppléments et considérations familiales",
            },
            questions: {
              title: "Questions pour le médecin",
              description:
                "Questions priorisées adaptées à votre situation spécifique",
            },
            trials: {
              title: "Essais cliniques",
              keyword: "mot-clé de correspondance d’essai",
              keywordSingular: "mot-clé de correspondance d’essai",
              keywordPlural: "mots-clés de correspondance d’essais",
              identified: "identifié",
            },
          },
          disclaimer: {
            title: "📋 Ce rapport est conçu pour vous autonomiser",
            description:
              "Cette analyse approfondie vise à vous aider à comprendre votre diagnostic et vos options de traitement en détail. Elle ne remplace pas un avis médical professionnel. Discutez toujours du contenu de ce rapport avec votre équipe d’oncologie avant de prendre toute décision de traitement.",
          },
        },
        holistic: {
          patterns: {
            likelyFamilial: "Probablement familial (héréditaire)",
            possiblyFamilial: "Possiblement familial",
            likelySporadic: "Probablement sporadique (non héréditaire)",
          },
          nutritional: {
            title: "Précision nutritionnelle",
            dietaryApproach: "Stratégie alimentaire :",
            specificRecommendations: "Recommandations spécifiques :",
            supplementInteractions: "Interactions avec les suppléments :",
            important: "Important :",
            supplementWarning:
              "Certains suppléments peuvent interférer avec votre traitement. Passez en revue cette liste avec votre oncologue avant de prendre des suppléments, des plantes ou des vitamines.",
            notAvailable:
              "Informations sur la stratégie nutritionnelle indisponibles",
            table: {
              supplement: "Supplément",
              interaction: "Interaction",
              recommendation: "Recommandation",
            },
          },
          psychosocial: {
            title: "Considérations psychosociales et familiales",
            heritableRisk: "Analyse du risque héréditaire :",
            geneticCounseling: "Conseil génétique recommandé :",
            geneticCounselingDesc:
              "D'après l'analyse, vous pourriez bénéficier d'un conseil et de tests génétiques. Cela peut aider à identifier les syndromes de cancer héréditaires (comme le syndrome de Lynch ou les mutations BRCA) qui pourraient influencer les décisions de traitement et les recommandations de dépistage pour les membres de la famille.",
            caregiver: "Pour votre équipe d'aidants :",
          },
        },
        toxicity: {
          matrix: {
            title: "Matrice personnalisée des effets secondaires",
            understanding: "Comprendre les effets secondaires :",
            acuteLabel: "Aigus/immédiats :",
            acuteDesc:
              "Effets secondaires qui surviennent pendant ou peu après le traitement (p. ex., nausées, réactions à la perfusion)",
            cumulativeLabel: "Cumulatifs :",
            cumulativeDesc:
              "Effets secondaires qui s’aggravent ou s’accumulent au fil du temps avec des doses répétées (p. ex., neuropathie, fatigue, anémie)",
            longTermLabel: "À long terme/latents :",
            longTermDesc:
              "Effets secondaires pouvant apparaître des mois ou des années après le traitement (p. ex., toxicité cardiaque, cancers secondaires)",
            importantNote: "Note importante :",
            importantNoteDesc:
              "Ces effets secondaires sont associés aux médicaments spécifiques de votre plan de traitement proposé. Tous les patients ne ressentent pas tous les effets secondaires. Votre équipe médicale vous surveillera de près et fournira des soins de soutien pour gérer les effets secondaires qui surviennent.",
          },
          prehab: {
            title: "Plan de préhabilitation",
            preparing: "Préparation au traitement :",
            preparingDesc:
              "Ces actions doivent être effectuées avant le début du traitement pour minimiser les risques et optimiser la préparation de votre corps à la thérapie. Discutez de chaque élément avec votre équipe soignante.",
            notAvailable:
              "Aucune recommandation spécifique de préhabilitation identifiée pour le moment.",
          },
        },
        treatmentStrategy: {
          decisionTree: {
            title: "Arbre décisionnel du traitement",
            understanding: "Comprendre les parcours de traitement :",
            understandingDesc:
              "Les recommandations NCCN proposent plusieurs approches de traitement. Chaque parcours ci-dessous représente une stratégie valide avec des considérations différentes. Discutez avec votre oncologue du parcours le mieux adapté à votre situation.",
            notAvailable:
              "Arbre décisionnel du traitement indisponible. Veuillez discuter des options de traitement avec votre oncologue.",
          },
          timeline: {
            title: "Chronologie du traitement",
            phases: "Phases du traitement :",
            phasesDesc:
              "Cette chronologie montre la séquence de soins attendue et la durée estimée de chaque phase. Les délais réels peuvent varier selon votre réponse au traitement et les effets secondaires.",
            notAvailable: "Chronologie du traitement indisponible",
          },
          trials: {
            title: "Correspondance d’essais cliniques",
            howToFind: "Comment trouver des essais pertinents :",
            howToFindDescPrefix: "Utilisez ces mots-clés pour rechercher ",
            howToFindDescSuffix:
              "ou demandez à votre oncologue des essais qui correspondent à vos mutations spécifiques.",
            keywords: "Mots-clés de recherche :",
          },
        },
        utils: {
          priority: {
            critical: "Critique",
            important: "Important",
            helpful: "Utile",
            unknown: "Priorité inconnue",
          },
          urgency: {
            immediate: "Immédiate",
            high: "Élevée",
            moderate: "Modérée",
            unknown: "Urgence inconnue",
          },
          markerType: {
            prognostic: "Pronostique",
            predictive: "Prédictif",
            both: "Les deux",
            unknown: "Marqueur inconnu",
          },
          biomarkerTable: {
            empty: "Aucun marqueur moléculaire identifié",
            biomarker: "Biomarqueur",
            result: "Résultat",
            significance: "Signification clinique",
          },
          timeline: {
            notAvailable: "Chronologie du traitement indisponible",
          },
          treatmentPath: {
            protocol: "Protocole :",
            mechanism: "Mécanisme :",
            evidence: "Niveau de preuve :",
            contraindications: "Avertissements de contre-indication",
          },
          sideEffectMatrix: {
            empty: "Aucune information sur les effets secondaires disponible",
            drug: "Médicament",
            acute: "Aigu (immédiat)",
            cumulative: "Cumulatif (dans le temps)",
            longTerm: "À long terme/latent",
          },
          prehab: {
            empty: "Aucune recommandation de préhabilitation disponible",
            timing: "Moment :",
          },
        },
      },
      common: {
        unknown: "inconnu",
      },
      breadcrumb: "Recommandations",
      pageTitle: "Analyse des recommandations",
      pageDescription:
        "Polaris compare votre parcours de soins aux standards cliniques internationaux (NCCN). Identifiez les écarts éventuels et préparez vos questions pour votre prochaine consultation.",
      empty: {
        title: "Analyse en attente",
        description:
          "Nous comparons automatiquement vos traitements aux protocoles standards dès l'ajout de nouveaux documents.",
        cta: "Voir mes documents",
      },
      secondOpinion: {
        title: "Second Avis IA",
        form: {
          placeholder: "Optionnel : avez-vous une question précise ?",
          generate: "Générer l'avis",
          generating: "Analyse en cours…",
        },
        toasts: {
          draftedTitle: "Avis disponible",
          draftedDescription: "Une synthèse clinique a été générée.",
          errorTitle: "Erreur",
          errorDescription: "Veuillez réessayer dans un instant.",
        },
        display: {
          draftedAtTemplate: "Généré {time}",
          recently: "à l'instant",
          clinicianOverview: "Synthèse clinique",
          keyFindings: "Observations principales",
          concerns: "Points de vigilance",
          recommendedActions: "Actions recommandées",
          questionsForOncologist: "Questions pour l'oncologue",
          promptedWithPrefix: "Basé sur la question :",
        },
      },
      header: {
        badgePending: "Analyse en cours",
        updated: "Mis à jour {time}",
        ringAverageLabel: "Alignement global",
        ringAverageCaption: "Score : {avg}/100",
        aligned: "Aligné",
        partial: "Partiel",
        needsAttention: "À vérifier",
      },
      howItWorks: {
        title: "Comprendre cette analyse",
        description:
          "Nous croisons vos traitements, biomarqueurs et suivis avec les protocoles officiels. Les indicateurs vous aident à repérer ce qui est conforme, en cours, ou ce qui mérite une discussion avec votre médecin.",
        badges: {
          nccn: "Basé sur NCCN",
          sourced: "Sources vérifiées",
          readyToShare: "À partager",
        },
        actions: {
          askAssistant: "Questionner l'Assistant",
          askAssistantToastTitle: "Assistant prêt",
          askAssistantToastDesc:
            "L'assistant va préparer des points de discussion basés sur cette recommandation.",
          reviewDocuments: "Voir les sources",
          restart: "Relancer l'analyse",
          restartPending: "Relance…",
          restartToastTitle: "Relance demandée",
          restartToastDescription:
            "Mise à jour de l'analyse en cours. Rafraîchissez la page dans quelques instants.",
          restartToastErrorTitle: "Erreur",
          restartToastErrorDescription:
            "Impossible de relancer l'analyse. Veuillez réessayer.",
          analyzeToastTitle: "Analyse lancée",
          analyzeToastDescription: "Calcul de l'alignement NCCN en cours.",
          analyzeToastErrorTitle: "Erreur",
          analyzeToastErrorDescription: "Réessayez ou contactez le support.",
        },
      },
      card: {
        alignmentLabel: "Respect des recommandations",
        updated: "MAJ {time}",
        noSummary: "Pas de résumé.",
        sections: {
          summary: "Résumé",
          recommendations: "Préconisations",
          gaps: "Écarts identifiés",
          education: "Information",
        },
        statusPending: "en attente",
        status: {
          analysisFailed: "Échec analyse",
          initializing: "Initialisation…",
          loadingContext: "Chargement contexte…",
          analyzingCompliance: "Vérification conformité…",
          pending: "En attente…",
        },
        alignmentScore: "Score : {score} / 100",
      },
      selection: {
        step1Title: "Étape 1 : Choisir le protocole",
        step1Description:
          "Sélectionnez la recommandation clinique (NCCN) de référence.",
        getSuggestions: "Suggestions IA",
        getSuggestionsLoading: "Recherche…",
        dividerLabel: "ou",
        browseAllLabelTemplate: "Voir tout ({count})",
        previousAnalysesTitle: "Historique",
        previousAnalysesAnalyzedTemplate: "Analysé {time}",
        selectedGuidelineTitle: "Protocole sélectionné",
        changeButtonLabel: "Changer",
        step2Title: "Étape 2 : Lancer l'analyse",
        step2DescriptionTemplate:
          "Comparer votre dossier avec le protocole {guideline}.",
        runAnalysis: "▶ Lancer l'analyse",
        runAnalysisLoading: "Démarrage…",
        dialog: {
          title: "Suggestions IA",
          description: "Basées sur votre dossier médical",
          analyzing: "Analyse de vos données…",
          errorHint:
            "Ajoutez un document médical pour obtenir des suggestions.",
          confidenceLabel: "Pertinence :",
          select: "Choisir",
          cancel: "Annuler",
          browseAll: "Tout parcourir",
          emptyLoading: "Recherche…",
          emptyNoSuggestions:
            "Aucune suggestion. Veuillez ajouter des documents.",
          paymentRequiredToast: "Crédits insuffisants.",
          paymentRequiredMessage:
            "Crédits nécessaires pour les suggestions IA.",
          snapshotMissingError:
            "Aucun document traité trouvé. Veuillez téléverser un dossier médical et attendre la fin du traitement.",
          genericError:
            "Impossible d'obtenir les suggestions IA. Veuillez réessayer.",
        },
        toasts: {
          guidelineSelectedTemplate: "Sélection : {guideline}",
        },
        languageMismatch: {
          title:
            "La langue des analyses précédentes ne correspond plus à votre compte",
          description:
            "La langue du compte est la seule source de vérité. Certaines anciennes analyses/tâches de recommandations ont été créées dans une autre langue, elles sont donc masquées ici.",
          regenerateButton: "Régénérer dans la langue du compte",
          selectHint:
            "Sélectionnez une recommandation, puis lancez une nouvelle analyse pour actualiser les résultats dans la langue actuelle de votre compte.",
        },
        creditsRequired: {
          title: "Crédits requis",
          descriptionTemplate:
            "Vous n'avez pas assez de crédits pour lancer cette analyse. Chaque analyse coûte {credits} crédits.",
          button: "Acheter des crédits",
        },
        allGuidelines: {
          title: "Toutes les recommandations NCCN",
          description:
            "Sélectionnez la recommandation correspondant le mieux à votre pathologie",
        },
      },
      analysis: {
        inProgressTitle: "Analyse en cours",
        inProgressDescriptionFallback: "Traitement de l'analyse de conformité…",
        reportTitle: "Rapport Stratégique 360°",
        reportDescriptionTemplate: "{guideline} • {time}",
        patientOverview: {
          disclaimerTitle: "Pas un avis médical",
          disclaimerDescription:
            "Ceci est uniquement informatif. Cela peut être incomplet si des dossiers manquent et ne remplace pas une prise en charge médicale.",
          summaryTitle: "Ce que cela dit",
          summaryDescription:
            "Un bref aperçu basé sur les dossiers que vous avez téléversés.",
          nextStepsTitle: "Que faire ensuite",
          nextStepsDescription:
            "Quelques points de discussion pour vous préparer à votre prochain rendez-vous.",
          nextStepsBringToVisit:
            "Apportez ceci à votre prochain rendez-vous et passez-le en revue avec votre médecin.",
          nextStepsUseQuestions:
            "Utilisez les questions ci-dessous pour guider la conversation.",
          missingInfoTitle:
            "Informations manquantes potentiellement importantes",
          missingInfoNone:
            "Aucun examen manquant n’a été signalé dans ce rapport.",
          openClinicalDetails: "Ouvrir les détails cliniques",
          showClinicalDetails: "Afficher les détails cliniques",
          hideClinicalDetails: "Masquer les détails cliniques",
          clinicalDetailsTitle: "Détails cliniques (optionnel)",
          clinicalDetailsDescription:
            "Des sections détaillées que vous pouvez revoir avec votre équipe soignante.",
          questionsTitle: "Questions à poser à votre médecin",
          questionsDescription: "Principales questions tirées de ce rapport.",
          questionsEmpty:
            "Aucune question spécifique n’a été générée. Ajoutez plus de dossiers et réessayez, ou demandez à votre médecin sur quoi vous concentrer ensuite.",
          viewAllQuestions: "Voir toutes les questions",
        },
        actions: {
          copyFullReport: "Copier le rapport complet",
          printReport: "Imprimer le rapport",
        },
        toasts: {
          copied: "Rapport copié dans le presse-papiers.",
          copyFailed: "Impossible de copier le rapport.",
        },
        rerunButton: "🔄 Relancer",
        tabs: {
          overview: "Synthèse",
          diagnosis: "Diagnostic",
          treatment: "Traitement",
          toxicity: "Sécurité",
          holistic: "Qualité de vie",
          questions: "Questions",
        },
        legacyBannerTitle: "Ancien format détecté",
        legacyBannerDescription:
          "Cette analyse utilise un ancien format. Relancez-la pour bénéficier du rapport complet 360° (Diagnostic, Traitement, Sécurité…).",
        legacyBannerUpgradeButton: "Mettre à jour le rapport",
      },
      progress: {
        title: "Analyse en cours",
        stageLabel: "Étape",
        stageCounterTemplate: "{current}/{total}",
        estimatedTime: "~30-60 secondes.",
        takingLonger: "Un peu plus long que prévu…",
        canLeave: "Vous pouvez quitter la page, le traitement continue.",
        retryAttemptTemplate: "Tentative {current}/{max}",
        stages: {
          queued: {
            title: "En file d'attente",
            description: "Démarrage imminent…",
          },
          preparing: {
            title: "Préparation",
            description: "Lecture du dossier patient…",
          },
          analyzing: {
            title: "Analyse",
            description: "Comparaison avec les recommandations NCCN…",
          },
          completed: {
            title: "Terminé",
            description: "Rapport prêt.",
          },
          failed: {
            title: "Échec",
            description: "Erreur lors de l'analyse.",
          },
        },
        errors: {
          generic: "L'analyse a échoué. Veuillez réessayer.",
        },
        progressAriaLabel: "Progression de l'analyse",
      },
      printHeader: {
        title: "Rapport d'analyse des recommandations Polaris",
        subtitle:
          "Analyse de conformité aux recommandations thérapeutiques alignées sur le NCCN",
      },
      mobileSummary: {
        text: "Analyse par IA de vos dossiers par rapport aux recommandations de soins standard pour identifier les pistes d'optimisation.",
        nextStep: "Lancer l'analyse",
      },
    },
    secondOpinionPage: {
      breadcrumb: "Deuxième avis",
      metaTitle: "Second Avis Indépendant",
      title: "Second Avis Indépendant",
      description:
        "Obtenez un éclairage objectif basé sur les standards NCCN : évaluation du diagnostic, analyse du traitement, identification des écarts et recommandations pour la suite.",
      languageMismatch: {
        title:
          "La langue des analyses précédentes ne correspond plus à votre compte",
        description:
          "La langue du compte est la seule source de vérité. Certaines anciennes analyses de recommandations/deuxièmes avis ont été créées dans une autre langue, elles sont donc masquées ici.",
        regenerateButton: "Aller aux Recommandations pour régénérer",
      },
      reportActions: {
        copyFullReport: "Copier le rapport complet",
        printReport: "Imprimer le rapport",
      },
      emptyTitle: "Aucune analyse disponible",
      emptyDescription:
        "Veuillez d'abord lancer une analyse des recommandations pour activer cette fonctionnalité.",
      section: {
        latestAnalysisTemplate: "Dernière analyse {time}",
        generatedTemplate: "Généré {time}",
        unknownTime: "inconnu",
        carePlanLabel: "Votre plan de soins",
        currentPlanDescription:
          "Nous utilisons automatiquement votre contexte de soins le plus récent — aucune sélection de guide nécessaire.",
        latestRecordsTitle:
          "Utilisation de vos derniers dossiers — aucune analyse préalable requise.",
        latestRecordsSubtitle:
          "Lié automatiquement à vos dossiers les plus récents.",
        viewDefaultQuestions: "Voir les questions par défaut",
        cardTitle: "Second Avis Indépendant",
        noReportData: "Données du rapport indisponibles.",
        inProgressTitle: "Génération en cours",
        inProgressDescriptionFallback:
          "Votre second avis est en cours de rédaction…",
        summaryHeading: "Contexte",
        defaultQuestionsHeading: "Points analysés par défaut",
        defaultQuestionsIntro: "Notre analyse couvre systématiquement :",
        defaultQuestionsItems: {
          diagnostic: {
            title: "Fiabilité du diagnostic :",
            description:
              "Le bilan est-il complet ? Des examens complémentaires sont-ils nécessaires ?",
          },
          treatment: {
            title: "Pertinence du traitement :",
            description:
              "Est-il conforme aux derniers standards NCCN et aux données actuelles ?",
          },
          alternatives: {
            title: "Alternatives thérapeutiques :",
            description:
              "Existe-t-il d'autres options validées ou des essais cliniques pertinents ?",
          },
          biomarkers: {
            title: "Médecine de précision :",
            description:
              "Vos biomarqueurs ouvrent-ils l'accès à des thérapies ciblées ?",
          },
          gaps: {
            title: "Points critiques :",
            description:
              "Quelles sont les priorités et les informations manquantes ?",
          },
        },
      },
      patientOverview: {
        disclaimerTitle: "Pas un avis médical",
        disclaimerDescription:
          "Ceci est uniquement informatif. Cela peut être incomplet si des dossiers manquent et ne remplace pas une prise en charge médicale.",
        summaryTitle: "Ce que cela dit",
        summaryDescription: "Un bref aperçu basé sur vos dossiers.",
        keyTakeawaysTitle: "Points clés",
        nextStepsTitle: "Que faire ensuite",
        nextStepsDescription:
          "Quelques prochaines étapes suggérées que vous pouvez revoir avec votre médecin.",
        actionsEmpty:
          "Aucune prochaine étape spécifique n’était listée dans ce rapport.",
        viewActionPlan: "Voir le plan d’action complet",
        questionsTitle: "Questions à poser à votre médecin",
        questionsDescription: "Principales questions tirées de ce rapport.",
        questionsEmpty:
          "Aucune question spécifique n’a été générée. Ajoutez plus de dossiers et réessayez, ou demandez à votre médecin sur quoi vous concentrer ensuite.",
        viewAllQuestions: "Voir toutes les questions",
        showClinicalDetails: "Afficher les détails cliniques",
        hideClinicalDetails: "Masquer les détails cliniques",
        clinicalDetailsTitle: "Détails cliniques (optionnel)",
        clinicalDetailsDescription:
          "Des sections détaillées que vous pouvez revoir avec votre équipe soignante.",
      },
      tabs: {
        overview: "Résumé",
        diagnosis: "Diagnostic",
        treatment: "Traitement",
        critical: "Critique",
        actions: "Actions",
        candid: "Franco",
      },
      report: {
        fallback: {
          executiveSummary:
            "Cette seconde opinion n’a pas pu charger tous les détails. Veuillez relancer l’analyse si vous avez besoin d’informations à jour.",
          diagnosticCertaintyExplanation:
            "Les détails concernant la certitude diagnostique n’étaient pas disponibles dans ce rapport.",
          diagnosticQuality:
            "Aucune note sur la qualité diagnostique n’a été fournie.",
          treatmentAssessment:
            "Les détails de l’évaluation du traitement étaient manquants dans ce rapport.",
          alignmentWithStandards:
            "L’alignement sur les standards n’a pas été fourni.",
          candidAssessment: "Évaluation franche non disponible.",
        },
        badges: {
          severity: {
            critical: "Critique",
            high: "Élevé",
            moderate: "Modéré",
          },
          priority: {
            critical: "Critique",
            important: "Important",
            helpful: "Utile",
          },
          urgency: {
            immediate: "Immédiat",
            high: "Élevé",
            moderate: "Modéré",
            routine: "Routine",
          },
          confidence: {
            high: "Confiance Élevée",
            moderate: "Confiance Modérée",
            low: "Confiance Faible",
          },
        },
        likelihood: {
          unknown: "Inconnu",
        },
        executiveSummary: {
          headerTitle: "Deuxième Avis Indépendant",
          labels: {
            overallConfidence: "Confiance Globale :",
            diagnosticCertainty: "Certitude Diagnostique :",
          },
          sections: {
            executiveSummaryTitle: "Résumé Exécutif",
            keyTakeawaysTitle: "Points Clés",
            reportContainsTitle: "Contenu du Rapport",
            diagnosticReviewTitle: "Examen Diagnostique",
            treatmentOptionsTitle: "Options de Traitement",
            criticalIssuesTitle: "Problèmes Critiques",
            actionableGuidanceTitle: "Conseils Pratiques",
          },
          stats: {
            diagnosticTemplate:
              "{differentials} diagnostics différentiels, {tests} tests recommandés",
            treatmentTemplate:
              "{alternatives} traitements alternatifs, {trials} essais cliniques correspondants",
            criticalTemplate:
              "{redFlags} alertes identifiées, {gaps} lacunes dans les soins notées",
            actionableTemplate:
              "{questions} questions pour l'oncologue, {actions} actions du patient",
          },
          disclaimer: {
            title: "📋 Ceci est un Deuxième Avis Indépendant",
            description:
              "Cette analyse offre une perspective clinique fraîche et indépendante sur votre cas. Elle est conçue pour vous aider à poser de meilleures questions et à prendre des décisions plus éclairées avec votre équipe d'oncologie. Discutez toujours du contenu de ce rapport avec vos médecins avant d'apporter des changements à votre traitement.",
          },
        },
        diagnosticReview: {
          assessment: {
            high: "Certitude Élevée",
            moderate: "Certitude Modérée",
            needsVerification: "Nécessite une Vérification",
            unavailable: "Évaluation non disponible",
          },
          titles: {
            certaintyAssessment: "Évaluation de la Certitude Diagnostique",
            differentialDiagnoses: "Diagnostics Différentiels",
            recommendedTests: "Tests Supplémentaires Recommandés",
            summary: "Résumé de l'Évaluation Diagnostique",
          },
          labels: {
            assessment: "Évaluation :",
            confidence: "Niveau de Confiance :",
            explanation: "Explication :",
            diagnosticDataQuality: "Qualité des Données Diagnostiques :",
          },
          differentialDiagnoses: {
            calloutTitle: "Comprendre les Diagnostics Différentiels :",
            calloutDescription:
              "Il s'agit de conditions alternatives qui pourraient potentiellement expliquer vos symptômes ou vos découvertes. La probabilité indique à quel point chaque alternative est probable sur la base des données disponibles. Discutez-en avec votre oncologue si vous avez des inquiétudes.",
            empty: "Aucun diagnostic alternatif identifié",
            columns: {
              condition: "Condition",
              clinicalReasoning: "Raisonnement clinique",
            },
          },
          recommendedTests: {
            calloutTitle:
              "Pourquoi les tests supplémentaires sont importants :",
            calloutDescription:
              "Ces tests pourraient apporter une certitude diagnostique supplémentaire, guider le choix du traitement ou exclure des diagnostics alternatifs. Les tests sont prioritaires par urgence. Discutez avec votre oncologue pour savoir quels tests sont appropriés pour votre situation.",
            empty: "Aucun test supplémentaire recommandé pour le moment",
            columns: {
              test: "Test",
              whyItHelps: "Pourquoi cela aide",
            },
          },
          summary: {
            goodTitle: "✓ Base Diagnostique Solide",
            goodDescription:
              "Le diagnostic semble bien établi avec une certitude élevée sur la base des données disponibles. Aucun diagnostic alternatif significatif ou lacune dans les tests supplémentaires n'a été identifié.",
          },
        },
        treatmentOptions: {
          titles: {
            currentApproachAssessment:
              "Évaluation de l'Approche Thérapeutique Actuelle",
            alternativeOptions: "Options de Traitement Alternatives",
            clinicalTrials: "Opportunités d'Essais Cliniques",
            emergingTherapies: "Thérapies Émergentes",
            summary: "Résumé de l'Évaluation du Traitement",
          },
          labels: {
            assessment: "Évaluation :",
            alignmentWithStandards: "Alignement avec les Standards :",
            evidence: "Preuve :",
            rationale: "Justification :",
            tradeoffs: "Compromis :",
            relevantBiomarkers: "Biomarqueurs Pertinents :",
            searchKeywords: "Mots-clés de recherche pour ClinicalTrials.gov :",
          },
          alternativeOptions: {
            calloutTitle: "Comprendre les Alternatives de Traitement :",
            calloutDescription:
              "Il s'agit d'options de traitement fondées sur des preuves qui méritent d'être considérées en fonction de votre cas spécifique. Chacune comprend le niveau de preuve (force des données de soutien) et la catégorie NCCN le cas échéant. Discutez de ces alternatives avec votre oncologue pour comprendre lesquelles pourraient vous convenir.",
          },
          clinicalTrials: {
            calloutTitle: "Comment trouver des essais pertinents :",
            calloutBeforeLink:
              "Utilisez les mots-clés fournis pour effectuer une recherche sur",
            calloutAfterLink:
              "ou discutez avec votre oncologue des essais qui correspondent à votre profil de biomarqueurs. Les essais cliniques peuvent donner accès à des traitements de pointe qui ne sont pas encore largement disponibles.",
          },
          emergingTherapies: {
            calloutTitle: "À propos des thérapies émergentes :",
            calloutDescription:
              "Il s'agit de nouveaux traitements actuellement en développement qui sont prometteurs pour votre condition. Bien qu'ils ne constituent pas encore la norme de soins, ils peuvent devenir disponibles par le biais d'essais cliniques ou de programmes d'usage compassionnel. Discutez avec votre oncologue de la pertinence de ces traitements pour votre situation.",
          },
          summary: {
            goodTitle: "✓ L'Approche Actuelle Semble Optimale",
            goodDescription:
              "Sur la base des preuves actuelles et de votre cas spécifique, aucune option de traitement alternative significative ni aucune opportunité d'essai clinique n'a été identifiée qui améliorerait clairement l'approche actuelle. Cela suggère que le plan de traitement est bien aligné sur les meilleures pratiques.",
          },
        },
        actionPlan: {
          toasts: {
            copiedTitle: "Copié dans le presse-papiers",
            questionCopiedDescription: "Question copiée",
            allCopiedDescription: "Toutes les questions copiées",
          },
          clipboard: {
            headerTitle:
              "Questions pour mon Oncologue (du Rapport de Deuxième Avis)",
            contextLabel: "Contexte :",
            priorityLabels: {
              critical: "CRITIQUE",
              important: "IMPORTANT",
              helpful: "UTILE",
            },
          },
          questions: {
            title: "Questions pour votre Oncologue",
            calloutTitle: "Comment utiliser ces questions :",
            calloutDescription:
              "Ces questions sont adaptées à votre situation spécifique et prioritaires selon leur importance clinique. Les questions critiques pourraient affecter les décisions de traitement immédiatement, tandis que les questions importantes clarifient la stratégie et les questions utiles améliorent la compréhension. Copiez des questions individuelles ou la liste complète pour les apporter lors de votre prochain rendez-vous.",
            copyAll: "Copier Toutes les Questions",
            whyThisMatters: "Pourquoi c'est important :",
            copyQuestion: "Copier la Question",
          },
          patientActions: {
            title: "Actions Patient Recommandées",
            calloutTitle: "Passer à l'Action :",
            calloutDescription:
              "Il s'agit d'étapes concrètes que vous pouvez suivre pour optimiser vos soins. Les actions sont prioritaires par urgence (Immédiat = d'ici quelques jours, Élevé = d'ici 1 à 2 semaines, Modéré = prochain rendez-vous, Routine = long terme). Cochez les actions au fur et à mesure que vous les terminez.",
          },
          prep: {
            title: "Préparation de votre Prochain Rendez-vous",
            tipsTitle: "Conseils pour une Discussion Productive :",
            items: {
              shareTitle: "Partagez ce rapport :",
              shareDescription:
                "Apportez une copie de ce deuxième avis (ou partagez-le numériquement) avec votre oncologue avant ou pendant le rendez-vous.",
              startTitle: "Commencez par les questions critiques :",
              startDescription:
                "Abordez les questions de haute priorité en premier au cas où le temps viendrait à manquer.",
              notesTitle: "Prenez des notes :",
              notesDescription:
                "Notez (ou enregistrez avec permission) les réponses de votre médecin pour les relire plus tard.",
              clarifyTitle: "Demandez des clarifications :",
              clarifyDescription:
                " Si les réponses ne sont pas claires, demandez à votre médecin d'expliquer en termes plus simples ou de vous fournir des ressources supplémentaires.",
              timeTitle: "Demandez du temps pour décider :",
              timeDescription:
                "Si des changements de traitement majeurs sont discutés, il est tout à fait acceptable de demander du temps pour réfléchir ou obtenir d'autres avis.",
            },
          },
          whyLabel: "Pourquoi : ",
        },
        criticalIssues: {
          noIssues: {
            title: "Évaluation des Soins",
            goodTitle: "✓ Aucun Problème Critique Identifié",
            goodDescription:
              "Aucune alerte significative ni lacune critique n'a été identifiée dans l'approche de soins actuelle. Cela suggère que les soins sont gérés de manière appropriée sur la base des informations disponibles.",
          },
          redFlags: {
            title: "Alertes (Red Flags)",
            calloutTitle: "Comprendre les Alertes :",
            calloutDescription:
              "Il s'agit de modèles ou de problèmes préoccupants qui nécessitent une attention immédiate. Les alertes sont prioritaires par gravité (Critique → Élevé → Modéré). Discutez de ces conclusions avec votre oncologue dès que possible.",
          },
          gaps: {
            title: "Lacunes dans les Soins",
            calloutTitle: "À propos des Lacunes dans les Soins :",
            calloutDescription:
              "Il s'agit d'éléments de soins standards qui semblent manquer ou être incomplets sur la base des informations disponibles. Les lacunes sont prioritaires par urgence (Immédiat → Élevé → Modéré → Routine). Combler ces lacunes pourrait améliorer les résultats ou la qualité des soins.",
            potentialImpactLabel: "Impact Potentiel :",
          },
          guidance: {
            title: "Comment Aborder ces Problèmes",
            recommendedNextSteps: "Prochaines Étapes Recommandées :",
            steps: {
              reviewTitle: "Revoir avec votre Oncologue :",
              reviewDescription:
                "Partagez ce rapport de deuxième avis avec votre équipe de soins. Demandez-leur d'aborder chaque alerte et lacune identifiée.",
              prioritizeTitle: "Prioriser par Gravité/Urgence :",
              prioritizeDescription:
                "Concentrez-vous d'abord sur les problèmes critiques/immédiats, puis travaillez sur les points de haute priorité.",
              documentTitle: "Documenter les Réponses :",
              documentDescription:
                "Prenez des notes sur la façon dont votre oncologue aborde chaque préoccupation. Si les explications ne sont pas claires, demandez des précisions.",
              considerTitle: "Envisager un Deuxième Avis Médical :",
              considerDescription:
                "Si vous avez des inquiétudes sur la manière dont les problèmes sont abordés, vous pouvez consulter un autre oncologue en personne.",
            },
          },
        },
        candidAssessment: {
          title: "Évaluation Franche",
          calloutTitle: "Ce que cette Section Fournit :",
          calloutDescription:
            "Il s'agit d'une évaluation directe et honnête de votre situation, comme si vous étiez un membre de la famille de l'oncologue fournissant ce deuxième avis. Elle synthétise toutes les conclusions en des conseils pratiques et simples sur les points forts de votre approche actuelle et les domaines de préoccupation.",
          quickReference: {
            title: "Référence Rapide : Où se Concentrer",
            items: {
              onlyOne: {
                title:
                  "Si vous n'avez le temps de consulter qu'une seule section :",
                prefix: "Commencez par l'onglet",
                suffix:
                  "pour identifier toute alerte ou lacune nécessitant une attention immédiate.",
              },
              doctorVisit: {
                title: "Si vous préparez une visite chez le médecin :",
                prefix: "Concentrez-vous sur l'onglet",
                suffix:
                  ", qui contient les questions prioritaires et une fonction de copie dans le presse-papiers pour une préparation facile.",
              },
              treatmentOptions: {
                title: "Si vous voulez explorer les options de traitement :",
                prefix: "Consultez l'onglet",
                suffix:
                  "pour les alternatives basées sur les preuves, les essais cliniques et les thérapies émergentes pertinentes pour votre cas.",
              },
              diagnosisConcerns: {
                title:
                  "Si vous avez des inquiétudes concernant le diagnostic :",
                prefix: "Vérifiez l'onglet",
                suffix:
                  "pour l'évaluation de la certitude diagnostique, les diagnostics différentiels et les tests supplémentaires recommandés.",
              },
            },
          },
          reminders: {
            title: "Rappels Importants",
            disclaimerTitle:
              "Ceci est un deuxième avis, pas un remplacement de votre équipe de soins",
            disclaimerDescription:
              "Cette analyse est basée sur la documentation disponible et les guides cliniques standards. Votre oncologue dispose d'un contexte supplémentaire sur votre cas (état de performance, comorbidités, préférences personnelles, facteurs logistiques) qui influence les décisions de traitement. Utilisez ce rapport comme un outil de discussion, pas comme un avis médical définitif.",
            nextSteps: "Prochaines Étapes :",
            items: {
              share:
                "Partagez ce rapport avec votre oncologue et votre équipe de soins",
              discuss:
                "Discutez de toute divergence entre cette évaluation et votre plan actuel",
              ask: "Demandez à votre médecin d'aborder les préoccupations ou les lacunes spécifiques identifiées",
              consider:
                "Si vous restez incertain, envisagez un deuxième avis en personne avec un autre oncologue",
              remember:
                "N'oubliez pas : c'est votre droit de comprendre votre traitement et de poser des questions",
            },
          },
        },
      },
      credits: {
        reserveError:
          "Ajoutez des crédits pour continuer. Nous n'avons pas pu réserver de crédits pour cette demande.",
        creditsRequiredTitle: "Crédits requis",
        notEnoughCredits:
          "Pas assez de crédits. Chaque analyse coûte {credits} crédits.",
        couldNotReserve:
          "Nous n'avons pas pu réserver de crédits pour cette demande. Ajoutez des crédits et réessayez.",
        availableBalance: "{balance} crédit{s} disponible(s)",
        freeTrialRemaining:
          "{remaining} essai{s_runs} gratuit(s) restant(s) ({total} crédit{s_credits} d'essai gratuit)",
        purchaseButton: "Acheter des crédits",
      },
      form: {
        summaryToggleLabel: "Ajouter une question spécifique (optionnel)",
        questionLabel: "Votre question",
        counterTemplate: "{count} / 500 car.",
        placeholder:
          "Ex: Au vu de mon dernier scanner, une combinaison de traitements est-elle envisageable ?",
        helper:
          "Cette question sera traitée en priorité, en plus de l'analyse standard.",
        refreshingHelper:
          "Actualisation de votre second avis — généralement 2 à 5 minutes.",
        submitLabel: "Demander le Second Avis",
        submitQueuedLabel: "En file d'attente",
        queuedHelper:
          "Vous serez notifié dès que le rapport sera prêt (2 à 5 minutes).",
      },
      list: {
        noOpinionYet: "Aucun second avis généré pour ce protocole.",
      },
      toasts: {
        queuedTitle: "Demande reçue",
        queuedDescriptionTemplate: "Mise à jour pour {guideline} en cours.",
        errorTitle: "Erreur",
        alreadyLatest:
          "Le dernier rapport correspond déjà aux données actuelles.",
        paymentRequired: "Crédits insuffisants pour cette demande.",
        copied: "Rapport copié dans le presse-papiers.",
        copyFailed: "Impossible de copier le rapport.",
      },
      statuses: {
        queued: "En file d'attente",
        processing: "En cours",
        completed: "Terminé",
        failed: "Échec",
        unknown: "Inconnu",
      },
      errors: {
        unknownIntent: "Demande invalide.",
        missingGuideline: "Sélection de protocole manquante.",
        serverConfiguration:
          "Erreur de configuration du serveur. Veuillez réessayer.",
        unexpected: "Une erreur est survenue. Veuillez réessayer.",
      },
      jobs: {
        title: "Historique",
        description: "Vos 10 dernières demandes",
        columns: {
          guideline: "Protocole",
          status: "Statut",
          attempts: "Essais",
          queued: "En file",
          completed: "Terminé",
          error: "Erreur",
        },
      },
      progress: {
        title: "Analyse en cours",
        stageLabel: "Progression",
        stageCounterTemplate: "{current}/{total}",
        estimatedTime: "Temps estimé : 1-2 minutes.",
        takingLonger: "Un peu plus long que prévu…",
        canLeave: "Vous pouvez quitter la page, le travail continue en fond.",
        retryAttemptTemplate: "Tentative {current}/{max}",
        unknownGuideline: "Analyse",
        stages: {
          queued: {
            title: "En file d'attente",
            description: "Démarrage imminent…",
          },
          loadingAnalysis: {
            title: "Chargement",
            description: "Récupération du contexte et des analyses…",
          },
          generatingOpinion: {
            title: "Rédaction",
            description:
              "Synthèse des données et formulation de l'avis clinique…",
          },
          completed: {
            title: "Terminé",
            description: "Votre rapport est prêt.",
          },
          failed: {
            title: "Échec",
            description: "L'analyse n'a pas pu aboutir. Veuillez réessayer.",
          },
        },
        errors: {
          generic:
            "Erreur lors de l'analyse. Veuillez réessayer ou contacter le support.",
        },
        progressAriaLabel: "Progression de l'analyse de second avis",
      },
      printHeader: {
        title: "Rapport de second avis Polaris",
        subtitle:
          "Revue indépendante par IA du diagnostic et du plan de traitement",
      },
    },
    marketplace: {
      breadcrumb: "Contribution Recherche",
      pageTitle: "Contribution à la recherche",
      pageDescriptionTemplate:
        "{name}, contribuez à la R&D approuvée selon vos conditions. Vos données ne servent qu’à la recherche qui améliore les traitements—jamais au marketing. Optez par campagne, révoquez à tout moment et suivez la compensation.",
      nameFallback: "Patient",
      empty: {
        title: "Aucun programme disponible",
        description:
          "Les opportunités de recherche correspondant à votre profil apparaîtront ici dès que nous aurons analysé suffisamment de données.",
        cta: "Vérifier mes documents",
      },
      header: {
        matches: "{count} correspondances actives",
      },
      safety: {
        title: "Sécurité & Transparence",
        bullets: {
          consent: "Contrôle total de vos consentements.",
          payout: "Suivi transparent des paiements.",
          exports: "Historique complet des partages de données.",
        },
      },
      protection: {
        title: "Protection de vos données",
        description:
          "Chaque programme détaille l'organisation, la récompense, les données requises et la durée. Vous pouvez révoquer votre accord instantanément. Les paiements sont mis à jour dès validation.",
        badges: {
          consentLogged: "Consentement tracé",
          payoutTracked: "Paiement suivi",
          exportAudited: "Partage audité",
        },
        assistant: {
          button: "Analyser le consentement avec l'IA",
          toastTitle: "Besoin d'aide ?",
          toastDescription:
            "L'assistant peut préparer des questions pour le coordinateur de l'étude.",
        },
        rules: {
          title: "Règles du programme",
          items: {
            rndOnly: "R&D approuvée uniquement — jamais de marketing.",
            internalTraining:
              "Pas d'entraînement d'IA tierce. L'entraînement interne des modèles Polaris est autorisé.",
            compensation:
              "La rémunération est financée par le sponsor par export, avec suivi des références.",
            revocation:
              "Révocation possible à tout moment ; la révocation annule immédiatement les exports en file d'attente.",
          },
        },
      },
      cohortMatches: {
        title: "Cohortes correspondantes",
        description:
          "Chaque nuit, nous vérifions si votre profil correspond à de nouvelles études. Validez les correspondances ci-dessous pour participer.",
        empty:
          "Aucune nouvelle correspondance. Revenez plus tard ou ajoutez des documents.",
        table: {
          campaign: "Programme",
          reason: "Motif",
          matchedAt: "Identifié le",
        },
        unknownCampaign: "Programme inconnu",
        reasonFallback: "Critères remplis",
      },
      campaigns: {
        title: "Programmes disponibles",
        description:
          "Parcourez les études et gérez vos participations à tout moment.",
        organizationFallback: "Étude indépendante",
        badge: {
          consented: "Inscrit",
          review: "À voir",
        },
        rewardLabel: "Récompense : {amount}",
        descriptionFallback: "Aucune description disponible.",
      },
      consent: {
        title: "Gestion des consentements",
        description: "Accordez, vérifiez ou retirez vos accès. Effet immédiat.",
        receipt: {
          title: "Reçu de consentement",
          description:
            "Pour l’audit, Polaris stocke un hash cryptographique du reçu pour chaque mise à jour du consentement (conservé indéfiniment).",
          hashLabel: "Hash du reçu",
          jsonTitle: "JSON du reçu",
          integrity: {
            verified: "Vérifié",
            unverified: "Non vérifié",
          },
          readOnlyDescriptionTemplate: "Reçu en lecture seule pour {name}",
          copy: "Copier le hash",
          copied: "Copié",
          copyError: "Nous n’avons pas pu copier ce hash. Réessayez.",
          unavailable: "Pas encore disponible",
        },
        status: {
          pending: "En revue",
          active: "Actif",
          revoked: "Révoqué",
        },
        rewardLedger: {
          title: "Historique des paiements",
          empty: "Aucun paiement enregistré pour le moment.",
          table: {
            amount: "Montant",
            type: "Type",
            status: "Statut",
            notes: "Notes",
          },
        },
        exports: {
          title: "Historique des partages",
          empty: "Aucun partage de données effectué pour l'instant.",
          table: {
            exported: "Date",
            dataTypes: "Données",
            records: "Enregistrements",
            paymentStatus: "Paiement",
            reference: "Référence",
            download: "Télécharger",
          },
          caption: "Historique des exports pour la campagne sélectionnée",
          actions: {
            generate: "Générer l'export",
            generating: "Génération en cours…",
            download: "Télécharger",
            downloadAria: "Télécharger l'export {format}",
            expired: "Lien expiré",
            unavailable: "Pas encore disponible",
            expiresLabel: "Le lien expire le {date}",
          },
        },
        batches: {
          title: "Lots de paiement",
          empty: "Aucun lot de paiement enregistré pour le moment.",
          caption: "Derniers lots soumis pour paiement",
          table: {
            batch: "Lot",
            processor: "Processeur",
            items: "Éléments",
            submitted: "Soumis le",
            status: "Statut",
          },
          description:
            "Les paiements transitent par la file de paiements Polaris. Vous pouvez consulter les derniers lots ci-dessous.",
        },
        toggleLabel:
          "Autoriser Polaris à partager des données dé-identifiées pour cette campagne.",
        toggleHelper:
          "Vous pouvez révoquer votre consentement instantanément. La révocation arrête les exports futurs et annule les tâches d'export en file d'attente.",
        emptyState:
          "Sélectionnez une campagne pour gérer le consentement et consulter les versements.",
        revocationDialog: {
          title: "Révoquer le consentement",
          description:
            "Indiquez-nous pourquoi vous révoquez votre consentement. Nous enregistrons cette information avec l'historique des versements et des exports à des fins de conformité.",
          reasonLabel: "Motif de la révocation",
          reasonPlaceholder: "Décrivez brièvement votre motif…",
          recentReferences: "Références de versement récentes",
          noReferences:
            "Aucune référence de versement pour le moment. Vous pouvez tout de même révoquer instantanément — les modifications prennent effet immédiatement.",
          cancel: "Annuler",
          submit: "Révoquer le consentement",
          submitting: "Révocation en cours…",
        },
        payoutReferences: {
          title: "Références de versement récentes",
          description:
            "Les reçus d'export avec références apparaissent ici après la réconciliation des lots.",
          copied: "Référence copiée dans le presse-papiers.",
          copiedBadge: "Copié",
          copyLabel: "Copier la référence de versement {reference}",
          copyError:
            "Impossible de copier cette référence. Veuillez réessayer.",
        },
      },
      toasts: {
        consent: {
          grantedTitle: "Consentement accordé",
          grantedDescription:
            "Polaris inclura vos données anonymisées lors du prochain export.",
          revokedTitle: "Consentement révoqué",
          revokedDescription: "Les futurs exports s'arrêteront immédiatement.",
          updateFailedTitle: "Impossible de mettre à jour le consentement",
        },
        exports: {
          queuedTitle: "Export mis en file d’attente",
          queuedDescriptionTemplate:
            "Mise en file d’attente de {count} enregistrements pour l’export.",
          queuedDescriptionFallback:
            "Export mis en file d’attente. Suivez l’avancement ci-dessous.",
          failedTitle: "Échec de l’export des données",
          queueNotConfigured: "La file d’exportation n’est pas configurée.",
          sectionRequired: "Sélectionnez au moins une section d’exportation.",
          startFailed:
            "Nous n’avons pas pu démarrer cet export. Veuillez réessayer bientôt.",
        },
      },
      apiErrors: {
        campaignNotFound: "Campagne introuvable.",
        campaignNotAcceptingResponses:
          "Cette campagne n’accepte pas de réponses pour le moment.",
        consentChangeNotConfirmed:
          "Impossible de confirmer le changement de consentement.",
      },
      tips: {
        title: "Bon à savoir",
        description: "Gardez le contrôle.",
        entries: {
          reviewConsent: {
            title: "Lisez les consentements",
            description:
              "Chaque étude a ses propres conditions. Polaris archive chaque version que vous acceptez.",
          },
          trackPayouts: {
            title: "Suivez vos gains",
            description:
              "Lorsque le flux de paiement met un lot en file, les gains passent de « en attente » à « soumis ». Nous vous notifions sur l’accueil de l’assistant.",
          },
          controlExports: {
            title: "Contrôlez vos données",
            description:
              "Vous pouvez télécharger l'historique de vos partages ou tout arrêter à tout moment. Nous informons nos partenaires automatiquement.",
          },
        },
      },
      summaryCards: {
        earnings: {
          title: "Revenus cumulés",
          helper:
            "Rémunération totale issue des versements réconciliés et financés par les partenaires, toutes campagnes confondues.",
        },
        consents: {
          title: "Consentements actifs",
          valueTemplate: "{active} / {total}",
          helper:
            "Suivez le nombre de campagnes pouvant recevoir vos données dé-identifiées.",
          activeLabel: "Actifs",
        },
        privacy: {
          title: "Garanties de confidentialité",
          helper:
            "Vous gardez le contrôle grâce au consentement par campagne, aux options de révocation et à l’historique des exports. La diffusion reste bloquée tant que la validation de confidentialité n’est pas approuvée.",
          bullets: {
            encrypt:
              "Les exports sont chiffrés avec des liens de téléchargement à durée limitée.",
            audit:
              "L'historique des consentements, versements et exports est enregistré par campagne.",
            revoke:
              "La révocation du consentement arrête immédiatement tout partage futur.",
          },
        },
      },
    },
    biomarkers: {
      metaTitle: "Suivi des biomarqueurs",
      breadcrumb: "Biomarqueurs",
      pageTitle: "Suivi des biomarqueurs",
      pageDescription:
        "Visualisez l'évolution de vos résultats, comparez-les aux valeurs de référence et recevez des alertes en cas de variation importante.",
      header: {
        showingTemplate:
          "{biomarkers} biomarqueurs · {readings} mesures · {flagged} hors norme",
        toggleAll: "Tous",
        toggleFlaggedOnly: "Hors norme",
      },
      empty:
        "Aucun résultat pour le moment. Ajoutez une première mesure pour démarrer votre suivi.",
      table: {
        biomarker: "Biomarqueur",
        trend: "Tendance",
        latestValue: "Dernière valeur",
        referenceRange: "Cible",
        date: "Date",
        status: "Statut",
      },
      card: {
        readingsCount: "{count} mesures",
        trendAria: "Graphique de tendance pour {biomarker}",
        viewDescriptionAria: "Voir la description de {biomarker}",
        latestValue: "Dernière valeur",
        referenceRange: "Cible",
        date: "Date",
        status: "Statut",
      },
      dateUnknown: "Date inconnue",
      uploadedDateDetailTemplate: "Téléversé le {date}",
      assistantSummary: {
        emptyNoNumeric:
          "Aucune tendance numérique de biomarqueurs à afficher. Ajoutez une valeur de laboratoire chiffrée pour voir les tendances.",
        emptyNoReadings:
          "Aucune mesure de biomarqueur enregistrée pour le moment. Ajoutez votre première valeur pour que l’assistant détecte tendances et alertes.",
        dateLabelTemplate: " le {date}",
        flaggedOneTemplate:
          "Polaris a signalé 1 biomarqueur. {biomarker} mesuré à {value}{unit}{dateLabel}.",
        flaggedManyTemplate:
          "Polaris a signalé {count} biomarqueurs. {biomarker} mesuré à {value}{unit}{dateLabel}.",
        inRangeOneTemplate:
          "Ce biomarqueur est dans la plage. Dernier {biomarker} : {value}{unit}{dateLabel}.",
        inRangeManyTemplate:
          "Les {count} biomarqueurs numériques sont dans la plage. Dernier {biomarker} : {value}{unit}{dateLabel}.",
      },
      statusLegend:
        "Le statut compare la dernière valeur à la plage de référence. Le rouge signifie hors plage.",
      status: {
        noRange: "Pas de cible",
        noRangeHelper: "Plage de référence inconnue",
        above: "Au-dessus",
        aboveHelper: "Cible ≤ {max}",
        below: "En-dessous",
        belowHelper: "Cible ≥ {min}",
        within: "Dans la cible",
        withinHelper: "Correct",
        qualitative: "Qualitatif",
        qualitativeHelper: "Résultat non chiffré",
      },
      dialog: {
        trigger: "Ajouter une mesure",
        title: "Nouvelle mesure",
        description:
          "Enregistrez un résultat pour mettre à jour vos tendances et vérifier l'écart par rapport à la cible.",
        form: {
          biomarkerLabel: "Biomarqueur",
          biomarkerPlaceholder: "ex: CA-125",
          valueLabel: "Valeur",
          unitLabel: "Unité",
          unitPlaceholder: "mg/dL",
          refMinLabel: "Min",
          refMaxLabel: "Max",
          optionalPlaceholder: "Optionnel",
          observedLabel: "Date du prélèvement",
          saveButton: "Enregistrer",
          saving: "Enregistrement…",
          cancel: "Annuler",
        },
      },
      toasts: {
        saved: "Mesure enregistrée.",
        saveError: "Erreur lors de l'enregistrement. Veuillez réessayer.",
        invalid: "Vérifiez votre saisie.",
      },
      categories: {
        trendable: {
          title: "Marqueurs tumoraux & Analyses",
          description: "Valeurs numériques suivies dans le temps.",
        },
        molecular: {
          title: "Génomique & Moléculaire",
          description: "Mutations, fusions et marqueurs qualitatifs.",
        },
        other: {
          title: "Autres",
          description: "Mesures diverses.",
        },
      },
      historyDialog: {
        titleTemplate: "Historique : {biomarker}",
        descriptionTemplate: "{count} mesures enregistrées",
        empty: "Aucune donnée.",
        close: "Fermer",
      },
      mobileSummary: {
        text: "Suivez vos résultats de laboratoire au fil du temps avec des analyses de tendances et des comparaisons aux valeurs de référence.",
        nextStep: "Ajouter une nouvelle mesure",
      },
    },
    settings: {
      menu: {
        title: "Paramètres",
        account: "Compte",
        credits: "Crédits",
        appearance: "Apparence",
        language: "Langue",
        connections: "Connexions",
        notifications: "Notifications",
        sessions: "Sessions",
        password: "Mot de passe",
        email: "E-mail",
      },
      pages: {
        account: {
          title: "Mon Compte",
          avatar: "Avatar",
          clickToChange:
            "Cliquez sur l'avatar pour changer votre photo de profil.",
          nameEmail: "Nom et e-mail",
          nameEmailTemplate: "{name}, {email}",
          currentSignIn: "Connexion actuelle",
          signedInAs: "Connecté en tant que {email}",
          deleteAccount: "Supprimer mon compte",
          deleteDescription:
            "Action irréversible. Toutes vos données seront effacées.",
          deleteDialog: {
            title: "Confirmation finale",
            descriptionTemplate:
              "Cette action est irréversible. Pour confirmer, saisissez l’adresse e-mail {email}.",
            placeholderTemplate: "Saisissez {email} pour confirmer",
          },
          errors: {
            invalidFormData: "Données de formulaire invalides.",
            adminAccountCannotDelete:
              "Le compte administrateur ne peut pas être supprimé.",
            accountDeleted: "Compte supprimé.",
            noAvatarToDelete: "Aucun avatar à supprimer.",
            avatarDeleted: "Avatar supprimé.",
            avatarUpdated: "Avatar mis à jour.",
            invalidIntent: "Intention invalide.",
            unexpectedError: "Une erreur inattendue s'est produite.",
          },
        },
        credits: {
          title: "Crédits",
          description:
            "Consultez votre solde, ajoutez des crédits et suivez l’usage récent.",
          addCredits: {
            title: "Ajouter des crédits",
            description: "Paiement sécurisé via {provider}.",
            helper: "Les crédits n’expirent pas et servent aux analyses IA.",
            cta: "Ajouter des crédits avec Stripe",
          },
          history: {
            title: "Transactions récentes",
            description: "Vos 10 dernières mises à jour de crédit.",
            empty: "Aucune transaction enregistrée pour le moment.",
            headers: {
              date: "Date",
              type: "Type",
              description: "Description",
              amount: "Montant",
            },
          },
        },
        appearance: {
          title: "Apparence",
          description: "Personnalisez l'affichage (thème clair/sombre).",
          largeText: {
            title: "Grand texte",
            description:
              "Augmente la taille du texte et les espacements dans l'app.",
          },
        },
        language: {
          title: "Langue",
          description: "Langue utilisée pour l'interface et les contenus IA.",
          hint: "Impacte la langue des résumés générés.",
          save: "Enregistrer",
          saving: "Enregistrement…",
          toasts: {
            invalidSelection: "Sélection de langue invalide.",
            updated: "Préférence de langue mise à jour.",
          },
        },
        connections: {
          title: "Comptes liés",
          description: "Gérez vos connexions aux services tiers.",
          status: {
            connectedOnTemplate: "Connecté le {date}",
            notConnected: "Non connecté",
          },
          actions: {
            connect: "Connecter",
            disconnect: "Déconnecter",
            connecting: "Connexion…",
            disconnecting: "Déconnexion…",
          },
          toasts: {
            connectFailed: "Échec de la connexion.",
            disconnectFailed: "Échec de la déconnexion.",
          },
        },
        notifications: {
          title: "Notifications",
          description: "Gérez vos préférences de rappels et d'alertes.",
          toasts: {
            unsupportedAction: "Action non prise en charge",
            channelsRequired: "Sélectionnez au moins un canal de diffusion.",
            updateFailed:
              "Impossible de mettre à jour les préférences de rappel.",
            updated: "Préférences de rappel mises à jour.",
          },
          form: {
            cardTitle: "Configuration",
            cardDescription:
              "Définissez quand et comment vous souhaitez être notifié.",
            enableLabel: "Activer les notifications",
            enableDescription:
              "Recevez le digest quotidien, les synthèses et alertes importantes.",
            cadenceLabel: "Fréquence",
            sendTimeLabel: "Heure (UTC)",
            timezoneLabel: "Fuseau horaire",
            timezoneFootnote: "Utilisé pour l'envoi des notifications.",
            channelsLabel: "Canaux",
            cadenceOptions: {
              daily: "Quotidien",
              weekly: "Hebdomadaire",
              monthly: "Mensuel",
            },
            channelNames: {
              email: "E-mail",
              sms: "SMS",
              push: "Push mobile",
            },
            save: "Enregistrer",
            saving: "Enregistrement…",
          },
          upcoming: {
            title: "Prochains envois",
            description: "Planning des futures notifications.",
            nextReminder: "Prochain rappel",
            disabled: "Notifications désactivées.",
            recentTitle: "Historique récent",
            recentEmpty: "Aucun envoi récent.",
            table: {
              headers: {
                scheduled: "Planifié",
                channel: "Canal",
                status: "Statut",
                sent: "Envoyé",
              },
              statuses: {
                sent: "Envoyé",
                failed: "Échec",
                pending: "En attente",
              },
              notAvailable: "—",
            },
          },
          components: {
            stats: {
              errorTitle: "Erreur",
              errorDescription: "Chargement des stats impossible.",
              cards: {
                totalTitle: "Envoyées",
                totalSubtitle: "Total e-mails",
                deliveredTitle: "Reçues",
                deliveredSubtitle: "Succès {rate}%",
                failedTitle: "Échecs",
                failedSubtitle: "Taux d'échec {rate}%",
                pendingTitle: "En attente",
                pendingSubtitle: "Dans la file",
              },
              activity: {
                title: "Activité (7j)",
                description: "Volume d'envois sur la semaine écoulée.",
                legendDaily: "Volume jour",
                legendSent: "Envoyés",
                legendFailed: "Échecs",
                emptyTitle: "Aucune donnée",
                emptySubtitle: "L'activité s'affichera ici.",
              },
              quick: {
                title: "Performance",
                description: "Indicateurs clés de délivrabilité.",
                successRate: "Taux de succès",
                avgDaily: "Moyenne / jour",
                perDaySuffix: "/j",
                systemHealth: "État système",
                healthGood: "Opérationnel",
                healthNeedsAttention: "Perturbé",
              },
            },
            history: {
              errorTitle: "Erreur",
              errorDescription: "Impossible de charger l'historique.",
              headerTitle: "Historique e-mails",
              headerDescription:
                "Liste des derniers e-mails envoyés et leur statut.",
              totalTemplate: "{count} e-mails",
              searchPlaceholder: "Rechercher…",
              statusPlaceholder: "Statut",
              filterAll: "Tous",
              filterSent: "Envoyé",
              filterFailed: "Échec",
              filterPending: "En attente",
              filterCancelled: "Annulé",
              emptyTitle: "Aucun résultat",
              emptyAdjustFilters: "Modifiez vos filtres.",
              emptyWillAppear: "Les e-mails envoyés apparaîtront ici.",
              loadMore: "Voir plus",
              item: {
                toPrefix: "À : ",
                sentTemplate: "Le {date}",
                createdTemplate: "Créé le {date}",
                showMore: "Détails",
                showLess: "Masquer",
                idLabel: "ID :",
                errorLabel: "Erreur :",
                templateLabel: "Modèle :",
              },
            },
          },
        },
        email: {
          title: "Préférences e-mail",
          description:
            "Choisissez les types d'e-mails que vous souhaitez recevoir.",
          cardTitle: "Abonnements",
          cardDescription: "Sélectionnez vos thématiques d'intérêt.",
          save: "Mettre à jour",
          saving: "Mise à jour…",
          unsavedChanges: "Vous avez des modifications non enregistrées",
          toasts: {
            saveSuccess:
              "Les préférences de notification ont été mises à jour.",
            saveError: "Impossible de mettre à jour les préférences.",
          },
          enableLabel: "Recevoir des e-mails",
          enableDescription:
            "Active ou désactive tous les e-mails non essentiels.",
          enableDescriptionTemplate:
            "Recevoir des notifications par e-mail à {email}",
          frequencyLabel: "Fréquence globale",
          frequencyHelp: "Rythme souhaité pour les communications.",
          digestTimeLabel: "Heure du digest",
          digestTimeHelp: "Heure d'envoi de votre récapitulatif.",
          categoriesLabel: "Thématiques",
          categoriesDescription: "Cochez les catégories qui vous intéressent.",
          testEmail: {
            button: "E-mail de test",
            sendingLabel: "Envoi…",
            firstNameFallback: "Utilisateur de test",
            successToast: "E-mail de test envoyé.",
            errorToast: "Échec de l’envoi de l’e-mail de test.",
          },
          frequencyOptions: {
            instant: "Immédiat",
            daily: "Quotidien",
            weekly: "Hebdomadaire",
            never: "Jamais",
          },
          categories: {
            appointments: {
              name: "Rendez-vous",
              description: "Rappels de vos consultations.",
            },
            documents: {
              name: "Documents",
              description: "Nouveaux documents ajoutés ou analysés.",
            },
            messages: {
              name: "Messagerie",
              description: "Nouveaux messages reçus.",
            },
            biomarkers: {
              name: "Biomarqueurs",
              description: "Alertes et suivi des résultats.",
            },
            tasks: {
              name: "Tâches",
              description: "Rappels de tâches à effectuer.",
            },
            system: {
              name: "Système",
              description: "Sécurité et administration du compte.",
            },
            marketing: {
              name: "Infos & Conseils",
              description: "Actualités et conseils santé.",
            },
          },
        },
        password: {
          title: "Mot de passe",
          changeTitle: "Modifier",
          changeDescription: "Changez votre mot de passe actuel.",
          resetTitle: "Réinitialiser",
          resetDescription:
            "Envoyez-vous un lien de réinitialisation si vous l'avez oublié ou pour définir un mot de passe (comptes sociaux).",
          resetCta: "Envoyer le lien ↗",
          dialog: {
            trigger: "Changer le mot de passe",
            title: "Changer le mot de passe",
            description:
              "Modifiez votre mot de passe ici. Vous pouvez changer votre mot de passe et en définir un nouveau.",
            fields: {
              currentPassword: "Mot de passe actuel",
              newPassword: "Nouveau mot de passe",
              confirmNewPassword: "Confirmer le nouveau mot de passe",
            },
            actions: {
              save: "Enregistrer les modifications",
              saving: "Enregistrement…",
            },
            toasts: {
              success:
                "Mot de passe modifié avec succès ! Les autres sessions ont été révoquées.",
              error: "Une erreur inattendue s'est produite.",
            },
          },
        },
        sessions: {
          title: "Sessions actives",
          description:
            "Si nécessaire, vous pouvez vous déconnecter de toutes les autres sessions. Certaines de vos sessions récentes sont listées ci-dessous, mais cette liste peut être incomplète. Si vous pensez que votre compte a été compromis, mettez également à jour votre mot de passe.",
          errorLoading: "Erreur lors du chargement des sessions.",
          refresh: "Actualiser",
          empty: "Aucune session trouvée.",
          toastSuccess: "Déconnexion des autres sessions réussie.",
          toastError: "Une erreur inattendue est survenue.",
          revoke: {
            trigger: "Se déconnecter des autres sessions",
            title: "Êtes-vous sûr ?",
            description:
              "Voulez-vous vous déconnecter des autres sessions ? Vous resterez connecté uniquement sur cette session.",
            cancel: "Annuler",
            confirm: "Se déconnecter",
            confirming: "Déconnexion…",
          },
          labels: {
            currentDevice: "Appareil actuel",
            ipAddress: "Adresse IP : {address}",
            unknownIp: "IP inconnue",
            unknownSystem: "Système inconnu",
            unknownBrowser: "Navigateur inconnu",
            lastActive: "Dernière activité : {timestamp}",
          },
        },
      },
    },
    support: {
      taskBoard: {
        addTask: "Ajouter une tâche",
        addTaskDisabled:
          "Seuls les gestionnaires peuvent ajouter de nouvelles tâches.",
        adding: "Ajout…",
        add: "Ajouter la tâche",
        addPlaceholder: "Ajouter à {column}",
        viewDetails: "Voir les détails",
        moveUp: "Monter",
        moveDown: "Descendre",
        toPreviousColumn: "Vers la colonne précédente",
        toNextColumn: "Vers la colonne suivante",
        dragHandleDescription: "Poignée de déplacement",
        caregiver: "Membre de l'équipe d'aidants",
        unassigned: "Non assigné",
        noDueDate: "Aucune échéance",
        due: "Échéance {date}",
        empty: {
          manage:
            "Aucune tâche. Ajoutez-en une pour rendre le travail visible.",
          view: "Aucune tâche dans cette colonne.",
        },
        reorderAriaLabel: "Réordonner la tâche {title}",
        normal: "Normal",
        priority: {
          low: "Faible",
          normal: "Normal",
          high: "Élevée",
          urgent: "Urgente",
        },
        keyboardInstructions: {
          grab: "Placez le focus sur la poignée et appuyez sur Entrée ou Espace pour saisir la tâche, puis utilisez les flèches pour la déplacer. Appuyez sur Échap pour annuler.",
          grabbed:
            "Tâche saisie. Utilisez les flèches pour déplacer dans la colonne ou entre colonnes. Appuyez sur Entrée pour déposer ou Échap pour annuler.",
        },
        form: {
          title: "Détails de la tâche",
          currentlyIn: "Actuellement dans {column}",
          titleLabel: "Titre",
          priorityLabel: "Priorité",
          dueDateLabel: "Échéance",
          descriptionLabel: "Description",
          selectPriorityPlaceholder: "Sélectionner une priorité",
          saveChanges: "Enregistrer",
          saving: "Enregistrement…",
          saveDueDate: "Enregistrer l’échéance",
          savingDueDate: "Enregistrement…",
          clearDueDate: "Effacer la date",
          descriptionPlaceholder:
            "Ajouter du contexte ou les prochaines étapes pour cette tâche.",
        },
        lanes: {
          tasks: "Tâches",
          todo: "À faire",
          inProgress: "En cours",
          review: "Revue",
          done: "Terminé",
          notSet: "Non défini",
        },
        laneDescriptions: {
          todo: "Nouveau travail de soutien ou non assigné.",
          inProgress:
            "Les membres de l’équipe de soins travaillent activement sur ces tâches.",
          done: "Travaux et suivis récemment terminés.",
        },
        summary: {
          lane: "Colonne",
          assignee: "Assigné à",
          dueDate: "Échéance",
          priority: "Priorité",
          notSet: "Non défini",
        },
        activity: {
          title: "Historique d’activité",
          loading: "Chargement de l’activité…",
          empty: "Aucune activité enregistrée.",
        },
        assignSelf: "M’assigner",
        clearAssignee: "Retirer l’assignation",
        readOnly: {
          titleLabel: "Titre",
          descriptionLabel: "Description",
          noDetails: "Aucun détail supplémentaire pour le moment.",
          notice:
            "Vous pouvez consulter cette tâche, mais seuls les membres de l'équipe d'aidants disposant d'un accès de gestion peuvent la modifier.",
        },
        errors: {
          "patient-id-required": "L’identifiant patient est requis.",
          "permission-denied":
            "Vous n’avez pas l’autorisation de gérer les tâches.",
          "title-required": "Le titre de la tâche est requis.",
          "invalid-column": "Colonne invalide.",
          "invalid-due-date": "Date d’échéance invalide.",
          "invalid-assignment": "Changement d’assignation invalide.",
          "task-id-required": "L’identifiant de tâche est requis.",
          "invalid-description": "Description invalide.",
          "invalid-priority": "Priorité invalide.",
          "no-changes": "Aucun changement soumis.",
          "unsupported-action": "Action non prise en charge.",
        },
        relativeFallback: "bientôt",
      },
    },
    access: {
      audit: {
        title: "Activité récente",
        timeframeLabel: "Période",
        timeframePlaceholder: "Période",
        filterLabel: "Filtre",
        filterPlaceholder: "Toute l'activité",
        timeframes: {
          all: "Depuis toujours",
          "24h": "Dernières 24 heures",
          "7d": "7 derniers jours",
          "30d": "30 derniers jours",
        },
        filters: {
          all: "Toute l'activité",
        },
        empty: {
          none: "Aucune activité n'a encore été enregistrée dans l'espace de travail.",
          filtered: "Aucune activité ne correspond à votre filtre.",
        },
        actorFallback: "Système",
        actions: {
          showMore: "Afficher plus",
          showLess: "Afficher moins",
        },
        resourceTypes: {
          patient_workspace: "Espace patient",
          document: "Document",
          message: "Message",
          message_thread: "Fil de messages",
          task: "Tâche",
          caregiver_access: "Accès aidant",
          audit_log: "Journal d’audit",
          data_campaign: "Campagne de données",
          credits: "Crédits",
        },
        roles: {
          admin: "Administrateur",
          patient: "Patient",
          supportTeam: "Aidants",
          unknown: "Inconnu",
        },
      },
      relativeFallback: "récemment",
    },
  },
  staticPages: {
    about: {
      meta: {
        title: "À propos | {app}",
        description:
          "Découvrez Polaris et notre mission d'accompagner les patients et les aidants grâce à des outils de gestion de santé alimentés par l'IA.",
      },
      hero: {
        title: "À propos de Polaris",
        description:
          "Accompagner les patients et les aidants pour naviguer leur parcours de soins en toute confiance.",
      },
      mission: {
        title: "Notre mission",
        content:
          "Polaris a été fondée avec une mission simple mais ambitieuse : aider les patients et leurs proches à prendre le contrôle de leur parcours de soins. Nous croyons que chacun mérite d'avoir accès à des outils qui rendent la gestion des informations de santé plus facile, mieux organisée et moins accablante.",
      },
      story: {
        title: "Notre histoire",
        content:
          "Née de l'expérience personnelle de la navigation dans des systèmes de santé complexes, Polaris a été créée pour combler le fossé entre les patients, les aidants et les professionnels de santé. Nous comprenons les défis liés à la gestion des dossiers médicaux, à la coordination des soins et à la prise de décisions éclairées dans les moments difficiles.",
      },
      values: {
        title: "Nos valeurs",
        items: [
          {
            title: "Centré sur le patient",
            description:
              "Tout ce que nous construisons commence par le patient. Vos besoins, votre vie privée et votre bien-être sont au cœur de chaque décision que nous prenons.",
          },
          {
            title: "La confidentialité d'abord",
            description:
              "Vos données de santé sont sacrées. Nous employons des mesures de sécurité de pointe et ne vendons ni ne partageons jamais vos informations personnelles.",
          },
          {
            title: "Innovation accessible",
            description:
              "Nous exploitons la technologie d'IA de pointe pour rendre les informations de santé complexes compréhensibles et exploitables par tous.",
          },
          {
            title: "Soutien compatissant",
            description:
              "Nous savons que les soins de santé peuvent être accablants. Notre plateforme est conçue pour réduire le stress et apporter de la clarté quand vous en avez le plus besoin.",
          },
        ],
      },
      team: {
        title: "Notre équipe",
        content:
          "Polaris est développée par une équipe dévouée de professionnels de santé, d'ingénieurs et de designers qui partagent la passion d'améliorer les résultats pour les patients grâce à la technologie.",
      },
      cta: {
        title: "Rejoignez-nous dans cette aventure",
        description:
          "Commencez à gérer vos informations de santé en toute confiance dès aujourd'hui.",
        button: "Commencer gratuitement",
      },
    },
    contact: {
      meta: {
        title: "Nous contacter | {app}",
        description:
          "Contactez l'équipe Polaris. Nous sommes là pour répondre à vos questions, vos commentaires et vos demandes d'assistance.",
      },
      hero: {
        title: "Nous contacter",
        description:
          "Vous avez des questions ou des commentaires ? Nous serions ravis de vous entendre.",
      },
      email: {
        title: "Assistance par e-mail",
        description: "Pour les demandes générales et l'assistance",
        address: "support@polaris.dpath.ai",
      },
      security: {
        title: "Signalement de sécurité",
        description: "Signaler des vulnérabilités de sécurité",
        address: "security@polaris.dpath.ai",
      },
      response: {
        title: "Délai de réponse",
        description:
          "Nous répondons généralement aux demandes sous 24 à 48 heures ouvrées. Pour les questions urgentes, veuillez l'indiquer dans l'objet de votre message.",
      },
      company: {
        title: "Informations sur l'entreprise",
        name: "DPATH PTE. LTD.",
        location: "Singapour",
      },
    },
    help: {
      meta: {
        title: "Centre d'aide | {app}",
        description:
          "Trouvez des réponses aux questions fréquentes sur l'utilisation de Polaris pour la gestion des dossiers médicaux et la coordination des soins.",
      },
      hero: {
        title: "Centre d'aide",
        description:
          "Trouvez des réponses aux questions fréquentes et apprenez à tirer le meilleur parti de Polaris.",
      },
      categories: {
        all: "Tout",
        gettingStarted: "Premiers pas",
        documents: "Documents et dossiers",
        caregivers: "Aidants",
        aiFeatures: "Fonctionnalités IA",
        privacy: "Confidentialité et sécurité",
        account: "Gestion du compte",
      },
      faqs: [
        {
          category: "gettingStarted",
          question: "Qu'est-ce que Polaris ?",
          answer:
            "Polaris est une plateforme de gestion de la santé qui aide les patients et les aidants à organiser les dossiers médicaux, à coordonner les soins et à tirer des enseignements des documents de santé grâce à la technologie de l'IA.",
        },
        {
          category: "gettingStarted",
          question: "Comment créer un compte ?",
          answer:
            "Cliquez sur 'Commencer gratuitement' sur notre page d'accueil, puis inscrivez-vous en utilisant votre adresse e-mail ou votre compte Google. Vous devrez vérifier votre e-mail et compléter votre profil pour commencer.",
        },
        {
          category: "gettingStarted",
          question: "L'utilisation de Polaris est-elle gratuite ?",
          answer:
            "Polaris propose une version gratuite avec les fonctionnalités essentielles. Des fonctionnalités premium et des crédits d'analyse IA supplémentaires sont disponibles via nos plans payants.",
        },
        {
          category: "documents",
          question: "Quels types de documents puis-je télécharger ?",
          answer:
            "Vous pouvez télécharger divers documents médicaux, notamment des résultats de laboratoire, des rapports d'imagerie, des rapports de pathologie, des notes cliniques, etc. Nous prenons en charge les formats PDF, les images (JPG, PNG) et les formats de documents courants.",
        },
        {
          category: "documents",
          question: "Comment Polaris traite-t-il mes documents ?",
          answer:
            "Notre IA analyse vos documents téléchargés pour extraire des informations clés telles que les biomarqueurs, les diagnostics et les détails du traitement. Ces informations sont organisées dans votre chronologie de santé pour une consultation facile.",
        },
        {
          category: "caregivers",
          question: "Comment puis-je inviter des aidants sur mon compte ?",
          answer:
            "Allez sur votre tableau de bord, accédez à la section Aidants et cliquez sur 'Inviter un aidant'. Saisissez leur adresse e-mail et sélectionnez leur niveau de permission. Ils recevront une invitation à rejoindre votre équipe de soins.",
        },
        {
          category: "caregivers",
          question: "Quelles autorisations puis-je donner aux aidants ?",
          answer:
            "Vous pouvez accorder un accès en lecture seule (pour voir vos dossiers) ou un accès de gestion (pour télécharger des documents et gérer les tâches). Vous contrôlez exactement ce que chaque aidant peut voir et faire.",
        },
        {
          category: "aiFeatures",
          question: "Quelles fonctionnalités d'IA Polaris propose-t-il ?",
          answer:
            "Polaris utilise l'IA pour extraire des informations des documents, faire correspondre les directives cliniques, trouver des essais cliniques pertinents, fournir des deuxièmes avis et répondre aux questions sur vos dossiers de santé via notre assistant IA.",
        },
        {
          category: "aiFeatures",
          question: "Quelle est la précision de l'analyse par l'IA ?",
          answer:
            "Bien que notre IA soit très performante, elle est conçue pour assister, et non remplacer, les professionnels de la santé. Vérifiez toujours les informations générées par l'IA auprès de votre professionnel de santé et de vos dossiers médicaux originaux.",
        },
        {
          category: "privacy",
          question: "Comment mes données de santé sont-elles protégées ?",
          answer:
            "Nous utilisons des mesures de sécurité de pointe, notamment le cryptage au repos et en transit, des contrôles d'accès basés sur les rôles et des journaux d'audit complets. Vos données ne sont jamais vendues ou partagées à des fins de marketing.",
        },
        {
          category: "privacy",
          question: "Qui peut voir mes informations de santé ?",
          answer:
            "Seuls vous et les aidants que vous invitez explicitement pouvez accéder à vos informations de santé. Vous avez un contrôle total sur les autorisations et pouvez révoquer l'accès à tout moment.",
        },
        {
          category: "account",
          question: "Comment supprimer mon compte ?",
          answer:
            "Vous pouvez supprimer votre compte à partir de la page Paramètres. Cela supprimera définitivement vos données de nos systèmes, sous réserve de toute obligation légale de conservation.",
        },
        {
          category: "account",
          question: "Puis-je exporter mes données ?",
          answer:
            "Oui, vous pouvez exporter vos dossiers médicaux et vos données à partir de la page Paramètres. Nous prenons en charge divers formats d'exportation pour vous garantir un accès permanent à vos informations.",
        },
      ],
      contact: {
        title: "Besoin d'aide supplémentaire ?",
        description:
          "Si vous n'avez pas trouvé la réponse que vous cherchez, notre équipe d'assistance est là pour vous aider.",
        button: "Contacter l'assistance",
      },
    },
    features: {
      meta: {
        title: "Fonctionnalités de la plateforme | {app}",
        description:
          "Découvrez les fonctionnalités avancées de gestion de la santé de Polaris, de l'extraction de dossiers par IA à la correspondance avec les essais cliniques.",
      },
      hero: {
        title: "Des outils puissants pour une meilleure santé",
        description:
          "Polaris combine une IA de pointe avec un design intuitif pour vous aider, vous et vos aidants, à gérer chaque aspect de votre parcours de santé.",
      },
      sections: [
        {
          id: "health-records",
          title: "Dossiers de santé intelligents",
          description:
            "Transformez vos documents médicaux dispersés en un historique de santé structuré et interrogeable.",
          items: [
            {
              title: "Extraction intelligente par IA",
              description:
                "Extrayez automatiquement les diagnostics, les traitements et les dates de rapports à partir de PDF et d'images avec une grande précision.",
            },
            {
              title: "Suivi des biomarqueurs",
              description:
                "Visualisez les résultats de laboratoire au fil du temps avec une standardisation automatique des unités et des alertes de plage de référence.",
            },
            {
              title: "Ligne de temps unifiée",
              description:
                "Consultez l'ensemble de votre historique médical dans une vue chronologique unique reconstruite à partir de vos dossiers.",
            },
          ],
        },
        {
          id: "ai-insights",
          title: "Aide à la décision clinique",
          description:
            "Tirez parti de l'IA avancée pour comprendre votre diagnostic et explorer les options de traitement.",
          items: [
            {
              title: "Correspondance avec les guides NCCN",
              description:
                "Voyez comment votre profil s'aligne sur les protocoles de soins standards du National Comprehensive Cancer Network.",
            },
            {
              title:
                "Réunion de concertation pluridisciplinaire (RCP) moléculaire",
              description:
                "Analyse approfondie des rapports de pathologie et de génomique avec ancrage Recherche Google pour les dernières recherches.",
            },
            {
              title: "Second avis par IA",
              description:
                "Obtenez une revue complète de vos dossiers pour identifier des perspectives négligées ou des options alternatives.",
            },
          ],
        },
        {
          id: "collaboration",
          title: "Collaboration de l'équipe de soins",
          description:
            "Restez connecté avec les personnes qui comptent le plus dans votre parcours de soins.",
          items: [
            {
              title: "Messagerie sécurisée",
              description:
                "Conversations dans le portail avec votre cercle de soins autorisé ; les notifications par e-mail ne contiennent pas le texte des messages.",
            },
            {
              title: "Cercle de soins",
              description:
                "Invitez votre famille et vos amis à consulter vos dossiers, gérer les tâches et coordonner les soins en temps réel.",
            },
            {
              title: "Coordination des tâches",
              description:
                "Rappels de médicaments partagés, suivi des rendez-vous et plans de soins coordonnés.",
            },
          ],
        },
        {
          id: "research",
          title: "Recherche et essais",
          description:
            "Accédez aux dernières avancées médicales et aux opportunités de recherche clinique.",
          items: [
            {
              title: "Correspondance d'essais",
              description:
                "Sélection automatique sur ClinicalTrials.gov pour trouver des essais pertinents pour votre profil.",
            },
            {
              title: "Recherche approfondie",
              description:
                "Flux de travail de recherche agentiques synthétisant la littérature médicale pour répondre à des questions de santé complexes.",
            },
            {
              title: "Programmes de récompenses",
              description:
                "Contribuez avec des données désidentifiées à la recherche et gagnez des récompenses tout en aidant à faire progresser la science médicale.",
            },
          ],
        },
      ],
      security: {
        title: "Une sécurité en laquelle vous pouvez avoir confiance",
        description:
          "Vos données de santé sont sensibles et nous les traitons avec les plus hauts standards de protection.",
        items: [
          {
            title: "Anonymisation des PHI",
            description:
              "Anonymisation automatique des identifiants personnels lors du traitement par IA pour protéger votre vie privée.",
          },
          {
            title: "Chiffrement",
            description:
              "TLS protège le transport réseau ; la protection du stockage dépend de l’infrastructure configurée et doit être validée pour chaque déploiement.",
          },
          {
            title: "Journaux d'audit complets",
            description:
              "Suivi transparent de chaque accès et modification de vos dossiers de santé.",
          },
        ],
      },
      cta: {
        title: "Prêt à prendre le contrôle ?",
        description:
          "Rejoignez des milliers de patients et d'aidants qui utilisent Polaris pour naviguer dans le système de santé avec confiance.",
        button: "Commencer maintenant",
      },
    },
    pricing: {
      meta: {
        title: "Tarifs | {app}",
        description:
          "Découvrez exactement combien de crédits Polaris facture pour les fonctionnalités AI de base et avancées.",
      },
      hero: {
        badge: "Tarification des crédits",
        title: "Coûts en crédits clairs pour chaque fonctionnalité",
        description:
          "Sachez ce qui vous sera facturé avant de lancer des flux de travail AI de base ou avancés.",
      },
      summary: {
        title: "Valeur du crédit",
        pricePerCreditTemplate: "1 crédit = {price}",
        advancedRunTemplate: "{credits} crédits (exécution avancée) = {price}",
        bullets: {
          cached:
            "La consultation des résultats mis en cache est toujours gratuite",
          refund: "Remboursement complet en cas d'échec de l'analyse",
          neverExpire: "Les crédits achetés n'expirent jamais",
        },
      },
      labels: {
        credits: {
          singular: "1 crédit",
          pluralTemplate: "{count} crédits",
        },
        estimatedCostTemplate: "Coût estimé : {price} ({unit})",
      },
      tiers: {
        basic: {
          title: "Fonctionnalités de base",
          description:
            "Flux de travail d'ingestion essentiels qui organisent vos dossiers pour l'analyse.",
          items: {
            documentUpload: {
              title: "Téléchargement et traitement de documents",
              description:
                "Facturé une fois par document téléchargé entrant dans l'extraction AI.",
              unit: "par document",
            },
          },
        },
        advanced: {
          title: "Fonctionnalités avancées",
          description:
            "Services AI à haut contexte pour la planification des soins et les décisions de recherche.",
          items: {
            guidelineAnalysis: {
              title: "Analyse des directives",
              description:
                "Exécute une interprétation des directives à partir de vos derniers dossiers.",
              unit: "par exécution",
            },
            guidelineSuggestions: {
              title: "Suggestions de directives",
              description:
                "Génère des suggestions d'étapes suivantes basées sur l'AI à partir de votre profil.",
              unit: "par exécution",
            },
            secondOpinion: {
              title: "Deuxième avis",
              description:
                "Crée un dossier de deuxième avis pour votre plan de soins actuel.",
              unit: "par rapport",
            },
            trialMatching: {
              title: "Matching ou évaluation d'essais cliniques",
              description:
                "Associe les essais et évalue l'adéquation pour un essai sélectionné.",
              unit: "par exécution",
            },
            deepSearch: {
              title: "Deep Search",
              description:
                "Exécute des recherches médicales en plusieurs étapes à travers les dossiers et les preuves.",
              unit: "par rapport",
            },
            molecularTumorBoard: {
              title: "Molecular Tumor Board",
              description:
                "Génère un rapport d'interprétation de pathologie moléculaire.",
              unit: "par rapport",
            },
          },
        },
      },
      cta: {
        title: "Prêt à commencer ?",
        description:
          "Créez un compte pour utiliser les crédits d'essai d'abord, puis ajoutez-en d'autres à tout moment.",
        primary: "Commencer",
        secondary: "Contacter le support",
      },
    },
  },
};

// Lab result document intelligence copy.
Object.assign(fr.common!.patientContextSnapshot!.headings!, {
  labResults: "## Résultats de laboratoire",
  cancerBiomarkers: "## Biomarqueurs du cancer",
});

fr.common!.patientContextSnapshot!.tables!.labResults = {
  headers: {
    test: "Test",
    value: "Valeur",
    range: "Intervalle",
    category: "Catégorie",
    relevance: "Pertinence",
    flagged: "Signalé",
    observed: "Observé",
  },
};

Object.assign(fr.dashboard!.biomarkers!.header!, {
  showingTemplate:
    "{results} résultats · {readings} mesures · {flagged} hors norme",
});

Object.assign(fr.dashboard!.biomarkers!.table!, {
  test: "Test",
});

Object.assign(fr.dashboard!.biomarkers!.assistantSummary!, {
  emptyNoNumeric:
    "Aucune tendance numérique de résultat de laboratoire à afficher. Ajoutez une valeur de laboratoire chiffrée pour voir les tendances.",
  emptyNoReadings:
    "Aucun résultat de laboratoire n'a encore été saisi. Ajoutez votre première valeur de laboratoire pour que l'assistant affiche les tendances et les alertes.",
  flaggedOneTemplate:
    "Polaris a signalé 1 résultat de laboratoire. {biomarker} a été mesuré à {value}{unit}{dateLabel}.",
  flaggedManyTemplate:
    "Polaris a signalé {count} résultats de laboratoire. {biomarker} a été mesuré à {value}{unit}{dateLabel}.",
  inRangeOneTemplate:
    "Ce résultat de laboratoire évolue dans l'intervalle. Dernier {biomarker} enregistré à {value}{unit}{dateLabel}.",
  inRangeManyTemplate:
    "Les {count} résultats de laboratoire numériques évoluent dans l'intervalle. Dernier {biomarker} enregistré à {value}{unit}{dateLabel}.",
});

Object.assign(fr.dashboard!.biomarkers!.dialog!, {
  title: "Ajouter un résultat de laboratoire",
  description:
    "Consignez un résultat de laboratoire pour maintenir vos tendances à jour et le comparer aux intervalles de référence.",
});

Object.assign(fr.dashboard!.biomarkers!.dialog!.form!, {
  biomarkerLabel: "Test",
  biomarkerPlaceholder: "ex. hémoglobine ou CA 125",
});

Object.assign(fr.dashboard!.biomarkers!.toasts!, {
  saved: "Résultat de laboratoire enregistré.",
  saveError:
    "Nous n'avons pas pu enregistrer ce résultat de laboratoire. Réessayez.",
});

Object.assign(fr.dashboard!.biomarkers!.categories!, {
  needsAttention: {
    title: "À surveiller",
    description:
      "Résultats de laboratoire hors intervalle de référence ou signalés comme anormaux.",
  },
  cancerBiomarkers: {
    title: "Biomarqueurs du cancer",
    description:
      "Marqueurs tumoraux, tests moléculaires et autres résultats liés au cancer.",
  },
  treatmentMonitoring: {
    title: "Suivi du traitement",
    description:
      "Analyses utilisées pour suivre la sécurité et la réponse pendant les soins contre le cancer.",
  },
  otherRelevant: {
    title: "Autres résultats pertinents",
    description:
      "Autres résultats pouvant influencer le plan de soins ou le suivi.",
  },
});

fr.common!.accessibility = {
  skipToMainContent: "Aller au contenu principal",
};
fr.validation!.patientInsights!.unitRequired =
  "L’unité est obligatoire pour les résultats numériques.";
Object.assign(fr.supportWorkspace!.biomarkers!.table!.status!, {
  notAssessed: "Non évalué",
  qualitative: "Qualitatif",
});
fr.dashboard!.explore!.hisExportUnavailable =
  "Indisponible tant que la vérification des sources et les contrôles de relecture par un clinicien agréé ne sont pas en place.";
fr.dashboard!.assistant!.reliability = {
  inputLabel: "Envoyer un message à l’assistant de santé IA",
  retry: "Réessayer",
  stop: "Arrêter",
  incompleteResponse:
    "La réponse a été interrompue et peut être incomplète. Relisez-la attentivement ou réessayez.",
  safetyNotice:
    "Polaris est un assistant IA, pas un clinicien, et ce chat n’est pas surveillé. Il ne convient pas aux urgences. En cas d’urgence possible, contactez immédiatement les services d’urgence locaux.",
};
fr.dashboard!.selfReports!.safetyNotice =
  "Ces notes ne sont pas surveillées en continu par Polaris ni par votre équipe soignante. Ne les utilisez pas en cas d’urgence. Si les symptômes peuvent être urgents, contactez immédiatement les services d’urgence locaux ou l’équipe d’oncologie de garde.";
fr.dashboard!.selfReports!.dialog!.urgent = {
  title: "Obtenir une aide urgente maintenant",
  acknowledge: "J’ai compris",
};
fr.dashboard!.marketplace!.toasts!.exports!.releaseNotApproved =
  "L’export de recherche est suspendu jusqu’à la fin d’une validation indépendante de la désidentification et de l’examen de diffusion.";
Object.assign(fr.dashboard!.biomarkers!.assistantSummary!, {
  notAssessedOneTemplate:
    "La source n’a pas fourni d’intervalle de référence ; Polaris n’a donc pas évalué si {biomarker} se situe dans l’intervalle. Dernière valeur : {value}{unit}{dateLabel}.",
  notAssessedManyTemplate:
    "Aucun intervalle de référence n’a été fourni pour {count} résultats ; Polaris n’a donc pas évalué s’ils se situent dans l’intervalle. Dernier {biomarker} : {value}{unit}{dateLabel}.",
});
Object.assign(fr.dashboard!.biomarkers!.status!, {
  notAssessed: "Non évalué",
  notAssessedHelper: "La source n’a pas fourni d’intervalle de référence",
  flagged: "Signalé par la source",
  flaggedHelper: "La source a marqué ce résultat comme anormal",
});
Object.assign(fr.dashboard!.explore!.runAll!, {
  verificationReminder: {
    title: "Vérifiez les informations extraites",
    description:
      "Les informations extraites par l’IA peuvent être incomplètes ou incorrectes. Comparez-les au document original avant d’utiliser ces analyses.",
  },
});
