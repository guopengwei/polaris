import { formatISO } from "date-fns";
import { data, type LoaderFunctionArgs } from "react-router";

import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { resolveRequestLanguage } from "~/lib/i18n/server";
import { getPatientDocumentAuditTrail } from "~/lib/services/patient-dashboard.server";
import { requireUser } from "~/middlewares/auth-guard";

export async function loader({
  params,
  request,
  context: _context,
}: LoaderFunctionArgs) {
  const { user } = await requireUser(request);
  const { language } = await resolveRequestLanguage(request);
  const uiCopy = getMergedDictionary(language);
  const messages = uiCopy.dashboard.documents.detail.actionMessages;
  const documentId = params.documentId;

  if (!documentId) {
    throw new Response(messages.missingDocumentReference, { status: 400 });
  }

  const url = new URL(request.url);
  const format = url.searchParams.get("format") ?? "csv";
  if (format !== "csv") {
    throw new Response(messages.unsupportedExportFormat, { status: 400 });
  }

  const auditTrail = await getPatientDocumentAuditTrail(user.id, documentId);
  if (!auditTrail) {
    throw new Response(messages.documentNotFound, { status: 404 });
  }

  const header = ["timestamp", "action", "notes"];
  const rows = auditTrail.map((entry) => [
    entry.createdAt ? formatISO(new Date(entry.createdAt)) : "",
    entry.action ?? "",
    entry.notes ?? "",
  ]);

  const csv = [header, ...rows]
    .map((cells) => cells.map(escapeCsvCell).join(","))
    .join("\r\n");

  return data(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="document-${documentId}-audit.csv"`,
    },
  });
}

function escapeCsvCell(value: string) {
  const safeValue = neutralizeSpreadsheetFormula(value);
  if (
    safeValue.includes('"') ||
    safeValue.includes(",") ||
    safeValue.includes("\n")
  ) {
    return `"${safeValue.replace(/"/g, '""')}"`;
  }
  return safeValue;
}

function neutralizeSpreadsheetFormula(value: string) {
  return /^[\s]*[=+\-@]/.test(value) ? `'${value}` : value;
}
