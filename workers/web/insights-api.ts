import { z } from "zod";
import {
  createAssistantThread,
  deleteAssistantThread,
  sendAssistantMessage,
} from "~/lib/v2/assistant.server";
import { type Actor, CareError } from "~/lib/v2/care.server";
import { input, opaque, patient } from "~/lib/v2/current-sources.server";
import { createManualLab, deleteManualLab } from "~/lib/v2/labs.server";
import { extractRecord } from "~/lib/v2/record-extract.server";
import {
  createManualTimelineEvent,
  deleteManualTimelineEvent,
} from "~/lib/v2/timeline.server";
import {
  compareTrialEligibility,
  searchClinicalTrials,
} from "~/lib/v2/trials-search.server";
import { privateLaunch, type WebEnv } from "./env";

async function json(request: Request) {
  const length = request.headers.get("Content-Length") ?? "";
  if (
    !/^application\/json(?:\s*;\s*charset=utf-8)?$/i.test(
      request.headers.get("Content-Type") ?? "",
    ) ||
    !/^\d+$/.test(length) ||
    Number(length) < 1 ||
    Number(length) > 16384 ||
    !request.body
  )
    throw new CareError(400);
  const reader = request.body.getReader();
  const bytes = new Uint8Array(Number(length));
  let offset = 0;
  try {
    for (;;) {
      const chunk = await reader.read();
      if (chunk.done) break;
      if (offset + chunk.value.length > bytes.length) {
        void reader.cancel();
        throw new CareError(400);
      }
      bytes.set(chunk.value, offset);
      offset += chunk.value.length;
    }
    if (offset !== bytes.length) throw new CareError(400);
    return JSON.parse(
      new TextDecoder("utf-8", { fatal: true }).decode(bytes),
    ) as unknown;
  } catch {
    throw new CareError(400);
  }
}
const removal = z.strictObject({ key: opaque });
export async function insightsApi(
  request: Request,
  env: WebEnv,
  actor: Actor,
  notify: (caseId: string, change: { kind: "private"; actor: string }) => void,
  send: typeof fetch = fetch,
) {
  const url = new URL(request.url);
  const match =
    /^\/api\/cases\/([^/]+)\/(labs|timeline|records|assistant|trials)(\/.*)?$/.exec(
      url.pathname,
    );
  if (!match) return;
  const headers = { "Cache-Control": "private, no-store" };
  try {
    if (request.method !== "POST" || url.search) throw new CareError(404);
    const caseId = input(opaque, match[1]);
    const ctx = { db: env.DB, caseId, actor };
    await patient(ctx);
    const raw = await json(request);
    const provider = privateLaunch(env) ? { env, send } : undefined;
    const route = match[2] + (match[3] ?? "");
    const id = route.split("/").at(-2);
    async function commit() {
      if (route === "labs") return createManualLab(ctx, raw);
      if (route === "timeline") return createManualTimelineEvent(ctx, raw);
      if (route === "assistant/threads") return createAssistantThread(ctx, raw);
      if (/^assistant\/threads\/[^/]+\/messages$/.test(route))
        return sendAssistantMessage(ctx, input(opaque, id), raw, provider);
      if (
        /^(labs|timeline)\/[^/]+\/remove$|^assistant\/threads\/[^/]+\/delete$/.test(
          route,
        )
      ) {
        input(removal, raw);
        return (
          match?.[2] === "labs"
            ? deleteManualLab
            : match?.[2] === "timeline"
              ? deleteManualTimelineEvent
              : deleteAssistantThread
        )(ctx, input(opaque, id));
      }
      if (!provider) throw new CareError(404);
      if (route === "trials/search")
        return searchClinicalTrials(ctx, raw, send);
      if (/^trials\/[^/]+\/compare$/.test(route))
        return compareTrialEligibility(ctx, input(opaque, id), raw, provider);
      if (/^records\/[^/]+\/extract$/.test(route))
        return extractRecord(ctx, input(opaque, id), raw, provider);
      throw new CareError(404);
    }
    const result = await commit();
    notify(caseId, { kind: "private", actor: actor.id });
    return Response.json(result, { headers });
  } catch (error) {
    return new Response(null, {
      headers,
      status: error instanceof CareError ? error.status : 503,
    });
  }
}
