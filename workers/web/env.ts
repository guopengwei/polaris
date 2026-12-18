export type CareEnv = {
  CARE_SPACE_MODE: string;
  ENVIRONMENT: string;
  DB: D1Database;
  R2: R2Bucket;
};
export type WebEnv = CareEnv & {
  NOTIFICATIONS: Queue<{ outboxId: string }>;
  CARE_SPACE_ORIGIN?: string;
  V2_LIVE_SESSION_SECRET?: string;
  GEMINI_API_KEY?: string;
  GEMINI_MODEL?: string;
  V2_DEMO_PASSWORD?: string;
  V2_SESSION_SECRET: string;
  V2_FIXTURE_WEBHOOK_SECRET: string;
  ANALYSIS_WORKFLOW: Workflow<{ id: string }>;
  DOCUMENT_WORKFLOW: Workflow<{ id: string }>;
  RENDER_WORKFLOW: Workflow<{ id: string }>;
  CARE_CASE_ROOM: DurableObjectNamespace;
};
export function privateLaunch(
  env: Pick<CareEnv, "ENVIRONMENT" | "CARE_SPACE_MODE">,
) {
  return env.ENVIRONMENT === "production" && env.CARE_SPACE_MODE === "private";
}

export async function validInstallation(env: CareEnv) {
  if (privateLaunch(env)) {
    return (
      (await env.DB.prepare(
        "SELECT version FROM care_space_identity WHERE NOT EXISTS (SELECT 1 FROM user WHERE id IN ('mei','ari','operator','registrar','reviewer','inspector','lin','kai','nora','uma','sam'))",
      ).first("version")) === "polaris-v2"
    );
  }
  return (
    env.CARE_SPACE_MODE === "fixture" &&
    ["development", "staging"].includes(env.ENVIRONMENT) &&
    (await env.DB.prepare("SELECT version FROM care_space_identity").first(
      "version",
    )) === "polaris-v2"
  );
}
