// @vitest-environment node
import { expect, it, vi } from "vitest";
import type { WebEnv } from "../workers/web/env";
import { insightsApi } from "../workers/web/insights-api";
import { confirmedManager, fixture } from "./mocks/care-space";

it("requires patient scope for every POST and only hints after a valid commit", async () => {
  const f = await fixture();
  await confirmedManager(f);
  const notify = vi.fn();
  const env = {
    DB: f.db,
    CARE_SPACE_MODE: "fixture",
    ENVIRONMENT: "development",
  } as WebEnv;
  const row = {
    key: "new",
    date: "2026-01-04",
    type: "milestone",
    title: "private",
  };
  const post = async (
    path: string,
    actor = f.mei,
    body = JSON.stringify(row),
    length = String(body.length),
    type = "application/json",
  ) =>
    insightsApi(
      new Request(`https://example.test/api/cases/mei/${path}`, {
        method: "POST",
        body,
        headers: { "Content-Type": type, "Content-Length": length },
      }),
      env,
      actor,
      notify,
    );
  for (const path of [
    "labs",
    "labs/x/remove",
    "timeline",
    "timeline/x/remove",
    "records/doc/extract",
    "trials/search",
    "trials/x/compare",
    "assistant/threads",
    "assistant/threads/x/delete",
    "assistant/threads/x/messages",
  ]) {
    expect((await post(path, f.lin))?.status).toBe(404);
    expect((await post(path, f.kai))?.status).toBe(404);
  }
  for (const body of [
    "{",
    " ".repeat(16385),
    "[]",
    JSON.stringify({ ...row, extra: 1 }),
  ])
    expect((await post("timeline", f.mei, body))?.status).toBe(400);
  for (const length of ["0", "-1", "1", "abc"])
    expect((await post("timeline", f.mei, undefined, length))?.status).toBe(
      400,
    );
  expect(
    (await post("timeline", f.mei, undefined, undefined, "text/plain"))?.status,
  ).toBe(400);
  expect(notify).not.toHaveBeenCalled();
  const response = await post("timeline");
  expect(response?.headers.get("Cache-Control")).toBe("private, no-store");
  expect(response?.status).toBe(200);
  expect(notify).toHaveBeenCalledWith("mei", { kind: "private", actor: "mei" });
});

import { RouterContextProvider } from "react-router";
import { mutate } from "~/lib/v2/care.server";
import { careContext } from "~/lib/v2/context.server";
import { createManualLab } from "~/lib/v2/labs.server";
import { loader } from "~/v2/case";
import { insightCase } from "./mocks/insight-case";

it("projects only the requested patient view and redirects expired revalidation", async () => {
  const f = await insightCase();
  const { db, mei, lin, sqlite, ctx } = f;
  await createManualLab(ctx, {
    key: "test",
    date: "2024-01-01",
    name: "private-lab",
    kind: "qualitative",
    token: "unknown",
  });
  const load = (tab: string, actor = mei, dataRequest = false) => {
    const context = new RouterContextProvider();
    context.set(careContext, {
      db,
      actor: { ...actor, name: actor.id },
      dataRequest,
      startRecovery: () => {},
    });
    const url = new URL(
      "https://example.test/cases/mei/" + tab + "?tool=assistant",
    );
    return loader({
      url,
      request: new Request(url),
      params: { caseId: "mei", tab },
      context,
      pattern: "/cases/:caseId/:tab?",
    });
  };
  const labs = JSON.stringify(await load("labs"));
  expect(labs).toContain("private-lab");
  expect(labs).not.toMatch(/PSA 80|extraction_key|manifest/);
  expect(JSON.stringify(await load("timeline"))).not.toContain("private-lab");
  expect((await load("insights")).tool?.tool).toEqual("assistant");
  for (const scope of ["view", "coordinate", "manage"] as const) {
    let grant: string;
    if (scope === "manage") grant = await confirmedManager(f);
    else {
      const { id } = await mutate(db, mei, "mei", scope, {
        kind: "invite",
        scope,
        recipient: "lin@example.test",
      });
      grant = (
        await mutate(db, lin, "mei", scope, { kind: "accept", invitation: id })
      ).id;
    }
    for (const path of ["labs", "timeline"])
      await expect(load(path, lin)).rejects.toMatchObject({ status: 404 });
    for (const path of ["records", "insights"]) {
      const view = await load(path, lin);
      expect(view).toMatchObject({
        tool: null,
        findings: null,
        labs: null,
        timeline: null,
      });
      expect(JSON.stringify(view)).not.toMatch(/private-lab|PSA 80|HER2/);
    }
    await mutate(db, mei, "mei", "revoke-" + scope, { kind: "revoke", grant });
  }
  sqlite.run("SAVEPOINT fresh; UPDATE session SET expiresAt=0");
  await expect(load("labs")).rejects.toMatchObject({ status: 404 });
  await expect(load("timeline", mei, true)).rejects.toMatchObject({
    status: 302,
  });
  sqlite.run("ROLLBACK TO fresh; RELEASE fresh");
  await mutate(db, mei, "mei", "archive", {
    kind: "archive",
    revision: 0,
    confirmed: true,
  });
  await expect(load("labs")).rejects.toMatchObject({ status: 404 });
  await expect(load("timeline")).rejects.toMatchObject({ status: 404 });
  expect((await load("insights")).tool).toBeNull();
});

it("keeps assigned physician records separate, even when the record has private findings", async () => {
  const { reportCase } = await import("./mocks/v2-reports");
  const { db, mei, nora, share } = await reportCase();
  const { quote } = await share("PSA 2 ng/mL");
  await createManualLab(
    { db, caseId: "mei", actor: mei },
    {
      key: "item",
      date: "2025-01-01",
      name: "Private item",
      kind: "numeric",
      token: "2",
      unit: "mg",
    },
  );
  const context = new RouterContextProvider();
  context.set(careContext, {
    db,
    actor: { ...nora, name: "Nora" },
    dataRequest: false,
    startRecovery: () => {},
  });
  const load = (tab: string) => {
    const url = new URL(
      "https://example.test/cases/mei/" + tab + "?tool=trials",
    );
    return loader({
      context,
      request: new Request(url),
      url,
      pattern: "/cases/:caseId/:tab?",
      params: { caseId: "mei", tab },
    });
  };
  for (const tab of ["timeline", "labs"])
    await expect(load(tab)).rejects.toMatchObject({ status: 404 });
  const view = await load("records");
  expect(view).toMatchObject({
    tool: null,
    findings: null,
    labs: null,
    timeline: null,
  });
  expect(JSON.stringify(view.assigned)).toContain(quote);
  expect(JSON.stringify(view)).not.toContain("Private item");
  expect((await load("insights")).tool).toBeNull();
});
