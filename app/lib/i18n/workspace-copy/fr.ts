export const frAttention = {
  notStarted: "Non démarré",
  analysesInProgress: "En cours : {tools}",
  dateReviewTitle: "Confirmer les dates cliniques",
  dateReviewExplanation:
    "Polaris n’a pas pu associer certains résultats de laboratoire ou événements à une date étayée par ce dossier.",
  dateReviewHelp:
    "Confirmez une date uniquement si elle s’applique aux résultats et événements non datés de ce dossier. Polaris retraitera le dossier en conservant les dates étayées. En cas de doute, enregistrez pour plus tard.",
  dateScope:
    "Je confirme que cette date s’applique à tous les résultats et événements non datés de ce dossier.",
  recordReviewExplanation:
    "Comparez les informations extraites à l’original et corrigez ou complétez les données cliniques avant d’enregistrer.",
  emptyReviewExplanation:
    "L’extraction n’a pas produit de données cliniques utilisables. Consultez l’original et saisissez les informations manquantes.",
  extractionReviewExplanation:
    "L’extraction n’a pas pu aboutir. Consultez l’original et complétez les informations manuellement.",
  saveReview: "Enregistrer le dossier vérifié",

  operations:
    "Un paramètre du service nécessite une intervention technique. Vos documents ne nécessitent pas de correction pour ce problème.",
  title: "À examiner",
  input: "Votre réponse est nécessaire",
  service: "Problèmes du service",
  resolved: "Résolu",
  condition: "Confirmer le diagnostic",
  document: "Examiner le dossier",
  automaticGuideline:
    "Polaris sélectionne automatiquement les recommandations si la correspondance est claire. Vous ne devez choisir que si elle est incertaine.",
  guideline: "Choisir une recommandation",
  dependency: "Examiner le prérequis",
  failure: "Échec de l’analyse",
  historical: "Rapport historique",
  review: "Examiner",
  retry: "Réessayer gratuitement",
  previousDraft: "Brouillon précédent",
  manualEntry: "Saisir manuellement",
  saveLater: "Enregistrer pour plus tard",
  skip: "Ignorer cette analyse",
  reason: "Motif",
  record: "D’après un dossier",
  knowledge: "Connaissance personnelle",
  diagnoses: "Diagnostics",
  treatments: "Traitements",
  medications: "Médicaments",
  source: "Document source",
  evidence: "Texte extrait",
  free: "Aucun crédit nécessaire",
  changed:
    "Les documents sources ont changé. Vos saisies sont conservées. Vérifiez les éléments actuels avant de sauvegarder.",
  confirmCurrent: "J’ai vérifié les éléments actuels",
  savedOnly: "Enregistré",
  saved: "Enregistré : les analyses reprennent",
  pending: "Enregistré. Préparation des analyses.",
  interrupted:
    "La connexion a été interrompue. Vos saisies sont conservées. Confirmez à nouveau pour vérifier si elles ont été enregistrées.",
  error:
    "Enregistrement impossible. Vérifiez les champs ou rechargez les éléments actuels.",
  affected: "Analyses concernées",
  empty: "Aucune action nécessaire.",
  help: "Expliquer",
  uncertain:
    "Les suggestions de l’IA peuvent être incertaines. Confirmez les éléments avant d’enregistrer.",
  retain: "Conserver uniquement comme historique",
  regenerate: "Régénérer avec les dossiers actuels",
  required: "Remplissez les champs obligatoires.",
  confirmSkip: "Confirmer l’exclusion",
  upload: "Ajouter des éléments",
  viewOnly: "Votre accès est en lecture seule.",
  outcome:
    "L’enregistrement applique votre décision et reprend les analyses concernées déjà autorisées.",
  fill: "Aidez-moi à remplir",
  excluded: "Exclu",
  date: "Date du document",
  excludeDocument: "Exclure ce dossier",
  name: "Nom",
  value: "Valeur",
  unit: "Unité",
};

export const frUserNav = {
  homePage: "Accueil",
  accountSettings: "Paramètres",
  adminPanel: "Administration",
  logout: "Se déconnecter",
  avatarAlt: "Votre avatar",
};

export const frAccountErrors = {
  invalidFormData: "Données de formulaire invalides.",
  deletionRequiresReview:
    "La suppression du compte nécessite un examen par le support en raison de dossiers conservés ou de patients gérés. Votre compte et vos fichiers sont conservés.",
  adminAccountCannotDelete:
    "Le compte administrateur ne peut pas être supprimé.",
  accountDeleted: "Compte supprimé.",
  noAvatarToDelete: "Aucun avatar à supprimer.",
  avatarDeleted: "Avatar supprimé.",
  avatarUpdated: "Avatar mis à jour.",
  invalidIntent: "Intention invalide.",
  unexpectedError: "Une erreur inattendue s'est produite.",
};
