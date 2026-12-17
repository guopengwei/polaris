export const esAttention = {
  notStarted: "Sin iniciar",
  analysesInProgress: "En curso: {tools}",
  dateReviewTitle: "Confirmar fechas clínicas",
  dateReviewExplanation:
    "Polaris no pudo vincular algunos resultados de laboratorio o eventos con una fecha respaldada por este registro.",
  dateReviewHelp:
    "Confirma una fecha solo si corresponde a los resultados y eventos sin fecha de este registro. Polaris volverá a procesarlo y conservará las fechas respaldadas. Si tienes dudas, guárdalo para más tarde.",
  dateScope:
    "Confirmo que esta fecha corresponde a todos los resultados y eventos sin fecha de este registro.",
  recordReviewExplanation:
    "Compare la información extraída con el original y corrija o complete los datos clínicos antes de guardar.",
  emptyReviewExplanation:
    "La extracción no produjo datos clínicos utilizables. Revise el original e introduzca la información que falta.",
  extractionReviewExplanation:
    "No se pudo completar la extracción. Revise el original y complete la información manualmente.",
  saveReview: "Guardar registro revisado",

  operations:
    "Un ajuste del servicio requiere atención operativa. Sus registros no necesitan correcciones por este problema.",
  title: "Necesita atención",
  input: "Se necesita tu información",
  service: "Problemas del servicio",
  resolved: "Resuelto",
  condition: "Confirmar diagnóstico",
  document: "Revisar registro",
  automaticGuideline:
    "Polaris selecciona la guía automáticamente cuando hay una coincidencia clara. Solo necesitas elegir cuando la coincidencia es incierta.",
  guideline: "Seleccionar guía",
  dependency: "Revisar requisito",
  failure: "El análisis falló",
  historical: "Informe histórico",
  review: "Revisar",
  retry: "Reintentar gratis",
  previousDraft: "Borrador anterior",
  manualEntry: "Introducir manualmente",
  saveLater: "Guardar para después",
  skip: "Omitir este análisis",
  reason: "Motivo",
  record: "De un registro",
  knowledge: "Conocimiento personal",
  diagnoses: "Diagnósticos",
  treatments: "Tratamientos",
  medications: "Medicamentos",
  source: "Fuente",
  evidence: "Texto extraído",
  free: "No se requieren créditos",
  changed:
    "Los registros cambiaron. Se conservaron sus datos. Revise la evidencia actual antes de guardar.",
  confirmCurrent: "Revisé la evidencia actual",
  savedOnly: "Guardado",
  saved: "Guardado: los análisis se reanudan",
  pending: "Guardado. Preparando tus análisis.",
  interrupted:
    "Se interrumpió la conexión. Tus datos se conservan. Intenta confirmar de nuevo para comprobar si se guardaron.",
  error: "No se pudo guardar. Revisa los campos o recarga la evidencia.",
  affected: "Análisis afectados",
  empty: "Nada necesita tu atención.",
  help: "Explicar esto",
  uncertain:
    "Las sugerencias de IA pueden ser inciertas. Confirma la evidencia antes de guardar.",
  retain: "Conservar solo como histórico",
  regenerate: "Regenerar con registros actuales",
  required: "Completa los campos obligatorios.",
  confirmSkip: "Confirmar exclusión",
  upload: "Subir evidencia",
  viewOnly: "Tienes acceso de solo lectura.",
  outcome:
    "Al guardar se aplica tu decisión y se reanudan los análisis afectados ya autorizados.",
  fill: "Ayúdame a completar esto",
  excluded: "Excluido",
  date: "Fecha",
  excludeDocument: "Excluir este registro",
  name: "Nombre",
  value: "Valor",
  unit: "Unidad",
};

export const esUserNav = {
  homePage: "Inicio",
  accountSettings: "Configuración de cuenta",
  adminPanel: "Panel de administración",
  logout: "Cerrar sesión",
  avatarAlt: "Avatar de usuario",
};

export const esAccountErrors = {
  invalidFormData: "Datos del formulario no válidos.",
  deletionRequiresReview:
    "La eliminación de la cuenta requiere una revisión de soporte por los registros conservados o los pacientes gestionados. Tu cuenta y tus archivos se han conservado.",
  adminAccountCannotDelete: "La cuenta de administrador no se puede eliminar.",
  accountDeleted: "Cuenta eliminada.",
  noAvatarToDelete: "No hay avatar para eliminar.",
  avatarDeleted: "Avatar eliminado.",
  avatarUpdated: "Avatar actualizado.",
  invalidIntent: "Intención no válida.",
  unexpectedError: "Ocurrió un error inesperado.",
};
