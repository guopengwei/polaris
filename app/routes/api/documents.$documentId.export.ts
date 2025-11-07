import { formatISO } from "date-fns";
import { data, type LoaderFunctionArgs } from "react-router";

import { getPatientDocumentDetail } from "~/lib/services/patient-dashboard.server";
import { requireAuth, requireUser } from "~/middlewares/auth-guard";

export async function loader({ params, request }: LoaderFunctionArgs) {
  const { user } = requireUser();
  const documentId = params.documentId;

  if (!documentId) {
    throw new Response("Missing document id", { status: 400 });
  }

  const url = new URL(request.url);
  const format = url.searchParams.get("format") ?? "csv";
  if (format !== "csv") {
    throw new Response("Unsupported export format.", { status: 400 });
  }

  const detail = await getPatientDocumentDetail(user.id, documentId);
  if (!detail) {
    throw new Response("Document not found.", { status: 404 });
  }

  const header = ["timestamp", "action", "notes"];
  const rows = detail.auditTrail.map((entry) => [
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

export const middleware = [requireAuth];

function escapeCsvCell(value: string) {
  if (value.includes('"') || value.includes(",") || value.includes("\n")) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}
