import { asc, or, sql } from "drizzle-orm";
import { isCaregiverRole, isPatientRole } from "~/lib/constants/roles";
import { db } from "~/lib/database/db.server";
import { user } from "~/lib/database/schema";

export type AdminSearchResult = {
  id: string;
  name: string;
  email: string;
  kind: "user" | "patient" | "caregiver";
  href: string;
};

export async function searchAdminDirectory(
  query: string,
  limit = 20,
): Promise<AdminSearchResult[]> {
  const normalized = [...query.trim()].slice(0, 80).join("");
  if (normalized.length < 2) return [];
  const boundedLimit = Math.max(1, Math.min(limit, 20));
  const rows = await db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    })
    .from(user)
    .where(
      or(
        sql`instr(lower(${user.name}), lower(${normalized})) > 0`,
        sql`instr(lower(${user.email}), lower(${normalized})) > 0`,
      ),
    )
    .orderBy(asc(user.name), asc(user.email), asc(user.id))
    .limit(boundedLimit);

  return rows.map((row) => {
    const kind = isPatientRole(row.role)
      ? "patient"
      : isCaregiverRole(row.role)
        ? "caregiver"
        : "user";
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      kind,
      href:
        kind === "patient"
          ? `/admin/patients/${row.id}`
          : kind === "caregiver"
            ? `/admin/caregivers/${row.id}`
            : "/admin/users",
    };
  });
}
