export const deAttention = {
  notStarted: "Nicht gestartet",
  analysesInProgress: "In Bearbeitung: {tools}",
  dateReviewTitle: "Klinische Daten bestätigen",
  dateReviewExplanation:
    "Polaris konnte einige Laborergebnisse oder Ereignisse keinem durch dieses Dokument belegten Datum zuordnen.",
  dateReviewHelp:
    "Bestätigen Sie ein Datum nur, wenn es für die undatierten Ergebnisse und Ereignisse dieses Dokuments gilt. Polaris verarbeitet es erneut und behält belegte Daten bei. Bei Unsicherheit speichern Sie es für später.",
  dateScope:
    "Ich bestätige, dass dieses Datum für alle undatierten Ergebnisse und Ereignisse dieses Dokuments gilt.",
  recordReviewExplanation:
    "Vergleichen Sie die extrahierten Informationen mit dem Original und berichtigen oder ergänzen Sie die klinischen Angaben vor dem Speichern.",
  emptyReviewExplanation:
    "Die Extraktion ergab keine nutzbaren klinischen Angaben. Prüfen Sie das Original und tragen Sie fehlende Informationen ein.",
  extractionReviewExplanation:
    "Die Extraktion konnte nicht abgeschlossen werden. Prüfen Sie das Original und ergänzen Sie die Informationen manuell.",
  saveReview: "Geprüftes Dokument speichern",

  operations:
    "Eine Diensteinstellung erfordert technische Unterstützung. Ihre Unterlagen müssen dafür nicht korrigiert werden.",
  title: "Handlungsbedarf",
  input: "Ihre Angaben werden benötigt",
  service: "Dienstprobleme",
  resolved: "Gelöst",
  condition: "Diagnose bestätigen",
  document: "Unterlage prüfen",
  automaticGuideline:
    "Polaris wählt die Leitlinie bei einer eindeutigen Übereinstimmung automatisch aus. Nur bei Unsicherheit müssen Sie selbst wählen.",
  guideline: "Leitlinie auswählen",
  dependency: "Voraussetzung prüfen",
  failure: "Analyse fehlgeschlagen",
  historical: "Historischer Bericht",
  review: "Prüfen",
  retry: "Kostenlos erneut versuchen",
  previousDraft: "Vorheriger Entwurf",
  manualEntry: "Manuell eingeben",
  saveLater: "Für später speichern",
  skip: "Diese Analyse überspringen",
  reason: "Begründung",
  record: "Aus einer Unterlage",
  knowledge: "Persönliches Wissen",
  diagnoses: "Diagnosen",
  treatments: "Behandlungen",
  medications: "Medikamente",
  source: "Quelle",
  evidence: "Extrahierter Text",
  free: "Keine Credits erforderlich",
  changed:
    "Die Quelldokumente wurden geändert. Ihre Eingaben bleiben erhalten. Prüfen Sie die aktuellen Belege vor dem Speichern.",
  confirmCurrent: "Aktuelle Belege geprüft",
  savedOnly: "Gespeichert",
  saved: "Gespeichert – Analysen werden fortgesetzt",
  pending: "Gespeichert. Analysen werden vorbereitet.",
  interrupted:
    "Die Verbindung wurde unterbrochen. Ihre Eingaben bleiben erhalten. Bestätigen Sie erneut, um zu prüfen, ob gespeichert wurde.",
  error:
    "Speichern fehlgeschlagen. Prüfen Sie die Felder oder laden Sie aktuelle Belege.",
  affected: "Betroffene Analysen",
  empty: "Kein Handlungsbedarf.",
  help: "Erklären",
  uncertain:
    "KI-Vorschläge können unsicher sein. Bestätigen Sie die Belege vor dem Speichern.",
  retain: "Nur als historischen Bericht behalten",
  regenerate: "Mit aktuellen Unterlagen neu erstellen",
  required: "Füllen Sie die Pflichtfelder aus.",
  confirmSkip: "Ausschluss bestätigen",
  upload: "Belege hochladen",
  viewOnly: "Sie haben nur Lesezugriff.",
  outcome:
    "Speichern übernimmt Ihre Entscheidung und setzt betroffene, bereits autorisierte Analysen fort.",
  fill: "Beim Ausfüllen helfen",
  excluded: "Ausgeschlossen",
  date: "Datum",
  excludeDocument: "Diese Unterlage ausschließen",
  name: "Bezeichnung",
  value: "Wert",
  unit: "Einheit",
};

export const deUserNav = {
  homePage: "Startseite",
  accountSettings: "Einstellungen",
  adminPanel: "Admin-Bereich",
  logout: "Abmelden",
  avatarAlt: "Profilbild",
};

export const deAccountErrors = {
  invalidFormData: "Ungültige Formulardaten.",
  deletionRequiresReview:
    "Wegen aufbewahrter Unterlagen oder verwalteter Patienten muss der Support die Kontolöschung prüfen. Ihr Konto und Ihre Dateien bleiben erhalten.",
  adminAccountCannotDelete: "Admin-Konto kann nicht gelöscht werden.",
  accountDeleted: "Konto gelöscht.",
  noAvatarToDelete: "Kein Avatar zum Löschen vorhanden.",
  avatarDeleted: "Avatar gelöscht.",
  avatarUpdated: "Avatar aktualisiert.",
  invalidIntent: "Ungültige Aktion.",
  unexpectedError: "Ein unerwarteter Fehler ist aufgetreten.",
};
