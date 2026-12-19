import { createRequestHandler, RouterContextProvider } from "react-router";
import { downloadPdf } from "~/lib/v2/analysis.server";
import { inspectSource } from "~/lib/v2/attestation.server";
import {
  answerInvitation,
  CareError,
  mutate,
  resolveCaseAccess,
} from "~/lib/v2/care.server";
import { checkInReceipt } from "~/lib/v2/checkin.server";
import {
  checkout,
  receiveTestEvent,
  testEnvelope,
} from "~/lib/v2/checkout.server";
import { command } from "~/lib/v2/commands";
import {
  careContext,
  privateContext,
  viewContext,
} from "~/lib/v2/context.server";
import { fixtureDiscipline } from "~/lib/v2/credentials.server";
import { chooseDelivery, hasMailbox } from "~/lib/v2/delivery.server";
import { visitQuestions } from "~/lib/v2/gemini.server";
import {
  guidelineDiscussion,
  guidelineReview,
} from "~/lib/v2/guideline-review.server";
import {
  loginFixture,
  loginPrivate,
  logoutAccount,
  requireActor,
} from "~/lib/v2/identity.server";
import { changeFor, relayRefreshes, roomDelivery } from "~/lib/v2/live.server";
import { restoreName } from "~/lib/v2/record-names.server";
import { readPhoto } from "~/lib/v2/record-ocr.server";
import { resolveRecord } from "~/lib/v2/record-resolution.server";
import {
  acceptUpload,
  downloadOriginal,
  RecordFormatError,
} from "~/lib/v2/records.server";
import { matchesView, viewTag } from "~/lib/v2/session.server";
import { sessionChanged } from "~/lib/v2/session-view";
import { applyCredential, reviewCredential } from "~/lib/v2/team.server";
import { issueLink, submitLink } from "~/lib/v2/upload-link.server";
import { checkDemoRequest, matchesDemoOrigin } from "./demo-access";
import { privateLaunch, validInstallation, type WebEnv } from "./env";
import { insightsApi } from "./insights-api";

export { CareCaseRoom } from "./room";

const handle = createRequestHandler(
  () => import("virtual:react-router/server-build"),
  import.meta.env.MODE,
);
export default {
  async fetch(request: Request, env, ctx) {
    const url = new URL(request.url);
    const live = privateLaunch(env);
    if (!matchesDemoOrigin(url, env))
      return new Response(null, { status: 404 });
    if (
      live &&
      (!env.V2_LIVE_SESSION_SECRET || env.V2_LIVE_SESSION_SECRET.length < 32)
    )
      return new Response(null, { status: 503 });
    const denied = live ? undefined : checkDemoRequest(request, env);
    if (denied) return denied;
    if (env.ENVIRONMENT !== "development") {
      request = new Request(request);
      request.headers.delete("Authorization");
    }
    if (!(await validInstallation(env)))
      return new Response(null, { status: 404 });
    if (
      request.method !== "GET" &&
      request.headers.get("Origin") !== url.origin
    )
      return new Response(null, { status: 403 });
    const id = url.pathname.match(/^\/probe\/([a-f0-9]{32})$/)?.[1];
    if (id && env.ENVIRONMENT === "development") {
      if (request.method === "POST") {
        await env.DB.prepare(
          "INSERT INTO runtime_probes(id) VALUES(?) ON CONFLICT DO NOTHING",
        )
          .bind(id)
          .run();
        await env.RENDER_WORKFLOW.create({ id, params: { id } }).catch(
          async () => {
            await (await env.RENDER_WORKFLOW.get(id)).status();
          },
        );
      }
      return Response.json(
        await env.DB.prepare("SELECT * FROM runtime_probes WHERE id=?")
          .bind(id)
          .first(),
        { headers: { "Cache-Control": "no-store" } },
      );
    }
    if (
      live &&
      [
        "/auth/fixture",
        "/settings/fixture-credit",
        "/settings/apply",
        "/admin/credential",
      ].includes(url.pathname)
    )
      return new Response(null, { status: 404 });
    if (live && url.pathname === "/auth/sign-in" && request.method === "POST")
      return loginPrivate(env, request, ctx);
    if (!live && url.pathname === "/auth/fixture" && request.method === "POST")
      return loginFixture(env, request, ctx);
    // The path is a public reference. Only a separate proof sent in the
    // POST body can spend an attempt. Never disclose link status on GET.
    const upload = url.pathname.match(
      /^\/upload\/([0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12})(\.data)?$/,
    );
    if (upload?.[1] && !upload[2] && request.method === "POST") {
      if (
        !request.headers.has("Content-Length") ||
        Number(request.headers.get("Content-Length")) > 5300000
      )
        return new Response(null, { status: 413 });
      try {
        const form = await request.formData();
        const params = await submitLink(
          env.DB,
          env.R2,
          String(form.get("token")),
          form.get("file") as File,
          upload[1],
        );
        ctx.waitUntil(
          env.DOCUMENT_WORKFLOW.createBatch([{ id: params.id, params }]),
        );
        return new Response(null, { status: 204 });
      } catch (error) {
        return new Response(null, {
          status: error instanceof CareError ? error.status : 503,
        });
      }
    }
    const context = new RouterContextProvider();
    context.set(privateContext, live);
    if (
      url.pathname !== "/" &&
      !(upload && request.method === "GET") &&
      url.pathname !== "/_root.data" &&
      url.pathname !== "/__manifest"
    ) {
      const actor = await requireActor(env, request);
      if (
        !actor &&
        live &&
        request.method === "GET" &&
        request.headers.get("Sec-Fetch-Mode") === "navigate"
      )
        return new Response(null, {
          status: 303,
          headers: {
            Location: "/?session=changed",
            "Cache-Control": "no-store",
          },
        });
      if (!actor) return new Response(null, { status: 401 });
      const tag = await viewTag(actor.session);
      if (request.method !== "GET" && !(await matchesView(request, tag))) {
        if (request.headers.get("Sec-Fetch-Mode") === "navigate")
          return Response.redirect(url.origin + sessionChanged, 303);
        return new Response(null, {
          status: 412,
          headers: { "Cache-Control": "no-store" },
        });
      }
      context.set(viewContext, tag);
      const action = await insightsApi(
        request,
        env,
        actor,
        (caseId, change) => {
          ctx.waitUntil(
            env.CARE_CASE_ROOM.getByName(caseId).fetch("https://room/hint", {
              method: "POST",
              body: JSON.stringify(change),
            }),
          );
        },
      );
      if (action) return action;
      if (
        url.pathname === "/api/invitations/reply" &&
        request.method === "POST"
      ) {
        const back = (path: string) =>
          new Response(null, {
            status: 303,
            headers: {
              Location: url.origin + path,
              "Cache-Control": "private, no-store",
            },
          });
        try {
          const form = await request.formData();
          const invitation = form.get("invitation");
          const kind = form.get("decision");
          if (
            typeof invitation !== "string" ||
            !/^[a-zA-Z0-9_-]{1,80}$/.test(invitation) ||
            (kind !== "accept" && kind !== "declineInvite")
          )
            return back("/inbox?reply=unavailable");
          const { id, caseId } = await answerInvitation(
            env.DB,
            actor,
            invitation,
            kind,
          );
          ctx.waitUntil(
            env.CARE_CASE_ROOM.getByName(caseId).fetch("https://room/hint", {
              method: "POST",
              body: JSON.stringify(
                changeFor({ kind, invitation }, id, actor.id),
              ),
            }),
          );
          if (kind === "declineInvite") return back("/inbox");
          const access = await resolveCaseAccess(env.DB, actor, caseId);
          return back(
            access?.grant === id ? `/cases/${caseId}` : "/inbox?reply=pending",
          );
        } catch (error) {
          return back(
            error instanceof CareError && error.status < 500
              ? "/inbox?reply=unavailable"
              : "/inbox?reply=unknown",
          );
        }
      }
      if (url.pathname === "/auth/exit" && request.method === "POST")
        return logoutAccount(env, request, ctx, actor);
      if (url.pathname === "/settings/delivery" && request.method === "POST") {
        const enabled = (await request.formData()).get("enabled");
        if (enabled !== "yes" && enabled !== "no")
          return new Response(null, { status: 400 });
        if (live && enabled === "yes" && !(await hasMailbox(env.DB, actor.id)))
          return new Response(null, { status: 409 });
        await chooseDelivery(env.DB, actor, enabled === "yes");
        return Response.redirect(url.origin + "/settings", 303);
      }
      if (
        url.pathname === "/settings/fixture-credit" &&
        request.method === "POST"
      ) {
        const id = await request.text();
        if (!/^[a-f0-9-]{36}$/.test(id))
          return new Response(null, { status: 400 });
        try {
          const order = await checkout(env.DB, actor, id);
          const { raw, signature } = await testEnvelope(
            env.V2_FIXTURE_WEBHOOK_SECRET,
            order,
            "paid",
          );
          const status = await receiveTestEvent(
            env.DB,
            env.V2_FIXTURE_WEBHOOK_SECRET,
            raw,
            signature,
          );
          return new Response(null, {
            status: status === "credited" ? 204 : 409,
          });
        } catch (error) {
          return new Response(null, {
            status: error instanceof CareError ? error.status : 503,
          });
        }
      }
      if (
        (url.pathname === "/settings/apply" ||
          url.pathname === "/admin/credential") &&
        request.method === "POST"
      ) {
        const apply = url.pathname === "/settings/apply";
        const form = await request.formData();
        const subject = apply ? actor.id : form.get("subject");
        if (typeof subject !== "string")
          return new Response(null, { status: 400 });
        const scope = fixtureDiscipline(subject);
        if (!scope) return new Response(null, { status: 403 });
        const key = form.get("key");
        const previous = form.get("previous");
        const application = apply ? "" : form.get("application");
        const review = form.get("review");
        if (
          typeof key !== "string" ||
          !/^[0-9a-f-]{36}$/.test(key) ||
          typeof previous !== "string" ||
          typeof application !== "string" ||
          ![previous, application].every((id) =>
            /^[a-zA-Z0-9_-]{0,80}$/.test(id),
          ) ||
          (!apply && review !== "approve" && review !== "revoke")
        )
          return new Response(null, { status: 400 });
        try {
          const expected = { key, previous: previous || null };
          if (apply) await applyCredential(env.DB, actor, scope, expected);
          else {
            await reviewCredential(
              env.DB,
              actor,
              subject,
              review === "approve",
              scope,
              { ...expected, application: application || null },
            );
            ctx.waitUntil(
              relayRefreshes(env.DB, roomDelivery(env.CARE_CASE_ROOM), null, {
                subject,
                scope,
              }),
            );
          }
        } catch (error) {
          if (error instanceof CareError && error.status === 409)
            return Response.redirect(
              url.origin + "/inbox?credential=stale",
              303,
            );
          return new Response(null, {
            status: error instanceof CareError ? error.status : 503,
          });
        }
        return Response.redirect(url.origin + "/inbox", 303);
      }
      context.set(careContext, {
        actor,
        db: env.DB,
        dataRequest: url.pathname.endsWith(".data"),
        startRecovery: (id) => {
          ctx.waitUntil(
            env.ANALYSIS_WORKFLOW.createBatch([{ id, params: { id } }]),
          );
          ctx.waitUntil(
            env.DB.prepare("SELECT case_id FROM ai_runs WHERE id=?")
              .bind(id)
              .first<string>("case_id")
              .then(async (caseId) => {
                if (caseId)
                  await roomDelivery(env.CARE_CASE_ROOM)(caseId, {
                    kind: "recovery",
                    event: id,
                  });
              }),
          );
        },
      });
      const companion = url.pathname.match(
        /^\/api\/cases\/([a-zA-Z0-9_-]{1,80})\/(visit-questions|guideline-review|guideline-discussion)$/,
      );
      if (
        companion?.[1] &&
        (live || companion[2] === "guideline-review") &&
        request.method === "POST"
      ) {
        const headers = { "Cache-Control": "private, no-store" };
        const length = Number(request.headers.get("Content-Length"));
        if (
          !(length > 0 && length <= 16384) ||
          request.headers.get("Content-Type")?.split(";")[0] !==
            "application/json"
        )
          return new Response(null, { status: 400, headers });
        try {
          const handleReview =
            companion[2] === "guideline-review"
              ? guidelineReview
              : companion[2] === "guideline-discussion"
                ? guidelineDiscussion
                : visitQuestions;
          const data = await handleReview(
            env.DB,
            actor,
            companion[1],
            await request.json().catch(() => null),
            env,
          );
          return Response.json(data, { headers });
        } catch (error) {
          return new Response(null, {
            headers,
            status: error instanceof CareError ? error.status : 503,
          });
        }
      }
      const links = url.pathname.match(
        /^\/api\/cases\/([a-zA-Z0-9_-]+)\/links$/,
      );
      if (links?.[1] && request.method === "POST") {
        try {
          return Response.json(await issueLink(env.DB, actor, links[1]), {
            headers: { "Cache-Control": "private, no-store" },
          });
        } catch (error) {
          return new Response(null, {
            status: error instanceof CareError ? error.status : 503,
          });
        }
      }
      const inspect = url.pathname.match(
        /^\/api\/cases\/([a-zA-Z0-9_-]+)\/inspect\/([a-f0-9-]+)$/,
      );
      if (inspect?.[1] && inspect[2] && request.method === "POST") {
        try {
          return await inspectSource(
            env.DB,
            env.R2,
            actor,
            inspect[1],
            inspect[2],
          );
        } catch (error) {
          return new Response(null, {
            status: error instanceof CareError ? error.status : 503,
          });
        }
      }
      const pdf = url.pathname.match(
        /^\/api\/cases\/([a-zA-Z0-9_-]+)\/pdf\/([a-f0-9-]+)$/,
      );
      if (pdf?.[1] && pdf[2] && request.method === "GET") {
        try {
          return await downloadPdf(env.DB, env.R2, actor, pdf[1], pdf[2]);
        } catch (error) {
          return new Response(null, {
            status: error instanceof CareError ? error.status : 503,
          });
        }
      }
      const library = url.pathname.match(
        /^\/api\/cases\/([a-zA-Z0-9_-]+)\/documents\/(?:restore-name|([0-9a-f-]+)\/(ocr|resolve))$/,
      );
      if (library?.[1] && request.method === "POST") {
        const headers = { "Cache-Control": "private, no-store" };
        if (library[2] && !live)
          return new Response(null, { status: 404, headers });
        if (
          !request.headers
            .get("Content-Type")
            ?.startsWith("application/json") ||
          Number(
            request.headers.get("Content-Length") ?? Number.POSITIVE_INFINITY,
          ) > 4096
        )
          return new Response(null, { status: 400, headers });
        try {
          const raw = await request.json().catch(() => null);
          if (!library[2]) {
            const result = await restoreName(env.DB, actor, library[1], raw);
            return Response.json(result, { headers });
          }
          const id = library[2];
          if (library[3] === "ocr") {
            await readPhoto(env.DB, env.R2, actor, library[1], id, raw, env);
          }
          await resolveRecord(env.DB, id, { actor, caseId: library[1] });
          return Response.json({ id }, { headers });
        } catch (error) {
          return new Response(null, {
            status: error instanceof CareError ? error.status : 503,
            headers,
          });
        }
      }
      const docs = url.pathname.match(
        /^\/api\/cases\/([a-zA-Z0-9_-]+)\/documents(?:\/([0-9a-f-]+))?$/,
      );
      if (docs?.[1]) {
        try {
          if (
            docs[2] &&
            (request.method === "GET" || request.method === "POST")
          )
            return await downloadOriginal(
              env.DB,
              env.R2,
              actor,
              docs[1],
              docs[2],
              request.method === "POST" ? "preview" : "download",
            );
          if (!docs[2] && request.method === "POST") {
            if (Number(request.headers.get("Content-Length")) > 5300000)
              return new Response(null, { status: 413 });
            const form = await request.formData();
            const result = await acceptUpload(
              env.DB,
              env.R2,
              actor,
              docs[1],
              String(form.get("key") ?? ""),
              form.get("file") as File,
            );
            await env.DOCUMENT_WORKFLOW.createBatch([
              { id: result.id, params: result },
            ]);
            return Response.json(result);
          }
          return new Response(null, { status: 405 });
        } catch (error) {
          if (error instanceof RecordFormatError)
            return Response.json({ error: error.code }, { status: 400 });
          return new Response(null, {
            status: error instanceof CareError ? error.status : 503,
          });
        }
      }
      const probe = url.pathname.match(
        /^\/api\/cases\/([a-zA-Z0-9_-]+)\/access$/,
      );
      if (probe?.[1] && request.method === "GET") {
        const access = await resolveCaseAccess(env.DB, actor, probe[1]);
        return new Response(null, {
          status: access ? 204 : 404,
          headers: { "Cache-Control": "private, no-store" },
        });
      }
      const match = url.pathname.match(
        /^\/api\/cases\/([a-zA-Z0-9_-]+)\/(actions|ws|check-in-receipt)$/,
      );
      const caseId = match?.[1];
      if (caseId && match?.[2] === "ws") {
        if (
          request.method !== "GET" ||
          request.headers.get("Origin") !== url.origin
        )
          return new Response(null, { status: 403 });
        const access = await resolveCaseAccess(env.DB, actor, caseId);
        if (!access) return new Response(null, { status: 404 });
        const headers = new Headers({
          Upgrade: request.headers.get("Upgrade") ?? "",
          "X-Care-Connection": JSON.stringify({
            caseId,
            actor: { id: actor.id, session: actor.session },
            term: access.term,
            credential: access.credential,
            grant: access.grant,
            scope: access.scope,
          }),
        });
        return env.CARE_CASE_ROOM.getByName(caseId).fetch(
          "https://room/connect",
          { headers },
        );
      }
      if (caseId && request.method === "POST") {
        try {
          if (
            !request.headers.get("content-type")?.includes("application/json")
          )
            return new Response(null, { status: 400 });
          const { key, input } = (await request.json()) as {
            key: string;
            input: Parameters<typeof mutate>[4];
          };
          if (typeof key !== "string")
            return new Response(null, { status: 400 });
          if (match?.[2] === "check-in-receipt") {
            const receipt = await checkInReceipt(env.DB, actor, caseId, key);
            return Response.json(receipt, {
              headers: { "Cache-Control": "private, no-store" },
            });
          }
          if (typeof input !== "object" || !input)
            return new Response(null, { status: 400 });
          const parsed = command.safeParse(input);
          if (
            !parsed.success ||
            parsed.data.kind === "accept" ||
            parsed.data.kind === "declineInvite" ||
            parsed.data.kind === "inspect" ||
            parsed.data.kind === "issueLink" ||
            parsed.data.kind === "upload"
          )
            return new Response(null, { status: 400 });
          if (
            live &&
            (parsed.data.kind === "nominate" ||
              (parsed.data.kind === "invite" &&
                !["coordinate", "view", "manage"].includes(parsed.data.scope)))
          )
            return new Response(null, { status: 403 });
          const result = await mutate(env.DB, actor, caseId, key, parsed.data);
          if (parsed.data.kind === "translateGuide") {
            const id = "translation-" + result.id;
            ctx.waitUntil(
              env.RENDER_WORKFLOW.createBatch([{ id, params: { id } }]),
            );
          }
          if (parsed.data.kind === "guide" || parsed.data.kind === "recover")
            ctx.waitUntil(
              env.ANALYSIS_WORKFLOW.createBatch([
                { id: result.id, params: result },
              ]),
            );
          if (
            ["review", "withdraw", "dispute", "condition"].includes(
              parsed.data.kind,
            )
          ) {
            ctx.waitUntil(
              env.DB.prepare(
                "SELECT id FROM ai_runs WHERE id=? AND state='reserved'",
              )
                .bind("refresh-" + result.id)
                .first<{ id: string }>()
                .then(async (row) => {
                  if (row)
                    await env.ANALYSIS_WORKFLOW.createBatch([
                      { id: row.id, params: row },
                    ]);
                }),
            );
          }
          if (parsed.data.kind === "remind")
            ctx.waitUntil(
              env.NOTIFICATIONS.send({ outboxId: "visit-" + result.id }),
            );
          if (parsed.data.kind === "checkin" && parsed.data.team)
            ctx.waitUntil(env.NOTIFICATIONS.send({ outboxId: result.id }));
          ctx.waitUntil(
            env.CARE_CASE_ROOM.getByName(caseId).fetch("https://room/hint", {
              method: "POST",
              body: JSON.stringify(changeFor(parsed.data, result.id, actor.id)),
            }),
          );
          return Response.json(result);
        } catch (error) {
          return new Response(null, {
            status: error instanceof CareError ? error.status : 503,
          });
        }
      }
    }
    const response = await handle(request, context);
    response.headers.set("Cache-Control", "private, no-store");
    if (upload) response.headers.set("Referrer-Policy", "no-referrer");
    return response;
  },
} satisfies ExportedHandler<WebEnv>;
