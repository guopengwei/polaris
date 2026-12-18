import {
  WorkflowEntrypoint,
  type WorkflowEvent,
  type WorkflowStep,
} from "cloudflare:workers";
import { failGuide, publishPdf, runGuide } from "~/lib/v2/analysis.server";
import { resolveRecord } from "~/lib/v2/record-resolution.server";
import { completeIngestion, failIngestion } from "~/lib/v2/records.server";
import { renderPdfWithPdfKit } from "../pdf/utils/pdfkit-renderer";
import { type CareEnv, privateLaunch, validInstallation } from "../web/env";
import { renderGuide } from "./pdf";
import { failTranslation, translateGuide } from "./translation";

type Env = CareEnv & {
  RENDER_WORKFLOW: Workflow<{ id: string }>;
  NOTIFICATIONS: Queue<{ outboxId: string }>;
};
async function wakeRoom(env: Env, id: string) {
  if (!(await validInstallation(env))) return;
  const row =
    await env.DB.prepare(`SELECT id AS outboxId FROM room_intents WHERE case_id IN (
   SELECT case_id FROM care_documents WHERE id=? UNION SELECT case_id FROM ai_runs WHERE id=? UNION SELECT case_id FROM current_guides WHERE id=? UNION SELECT case_id FROM current_translations WHERE id=?)`)
      .bind(id, id, id, id)
      .first<{ outboxId: string }>();
  if (row) await env.NOTIFICATIONS.send(row);
}
export class DocumentIngestionWorkflow extends WorkflowEntrypoint<
  Env,
  { id: string }
> {
  async run(event: WorkflowEvent<{ id: string }>, step: WorkflowStep) {
    try {
      await step.do(
        "verify source",
        { retries: { limit: 3, delay: "2 seconds" } },
        async () => {
          if (!(await validInstallation(this.env)))
            throw new Error("Care Space unavailable");
          await completeIngestion(this.env.DB, this.env.R2, event.payload.id);
          if (privateLaunch(this.env)) {
            await resolveRecord(this.env.DB, event.payload.id);
          }
        },
      );
    } catch {
      await step.do("record document interruption", async () => {
        if (!(await validInstallation(this.env)))
          throw new Error("Care Space unavailable");
        await failIngestion(this.env.DB, event.payload.id);
      });
    }
    await step.do("relay document status", () =>
      wakeRoom(this.env, event.payload.id),
    );
  }
}
export class ClinicalAnalysisWorkflow extends WorkflowEntrypoint<
  Env,
  { id: string }
> {
  async run(event: WorkflowEvent<{ id: string }>, step: WorkflowStep) {
    try {
      await step.do(
        "publish cited excerpts",
        { retries: { limit: 3, delay: "2 seconds" } },
        async () => {
          if (!(await validInstallation(this.env)))
            throw new Error("Care Space unavailable");
          await runGuide(this.env.DB, event.payload.id, this.env.R2);
          const artifact = await this.env.DB.prepare(
            "SELECT id FROM current_guides WHERE run=?",
          )
            .bind(event.payload.id)
            .first<{ id: string }>();
          if (artifact)
            await this.env.RENDER_WORKFLOW.createBatch([
              { id: artifact.id, params: artifact },
            ]);
        },
      );
    } catch {
      await step.do("record service interruption", async () => {
        if (!(await validInstallation(this.env)))
          throw new Error("Care Space unavailable");
        await failGuide(this.env.DB, event.payload.id);
      });
    }
    await step.do("relay analysis status", () =>
      wakeRoom(this.env, event.payload.id),
    );
  }
}
export class ArtifactRenderWorkflow extends WorkflowEntrypoint<
  Env,
  { id: string }
> {
  async run(event: WorkflowEvent<{ id: string }>, step: WorkflowStep) {
    const { id } = event.payload;
    if (id.startsWith("translation-")) {
      const translation = id.slice("translation-".length);
      try {
        await step.do(
          "translate fixture excerpts",
          { retries: { limit: 2, delay: "1 second" } },
          async () => {
            if (!(await validInstallation(this.env)))
              throw new Error("Care Space unavailable");
            await translateGuide(this.env.DB, translation);
          },
        );
      } catch {
        await step.do("record unavailable translation", async () => {
          if (await validInstallation(this.env))
            await failTranslation(this.env.DB, translation);
        });
      }
      await step.do("relay translation status", () =>
        wakeRoom(this.env, translation),
      );
      return;
    }
    if (id.includes("-")) {
      try {
        await step.do(
          "render guide",
          { retries: { limit: 2, delay: "1 second" } },
          async () => {
            if (!(await validInstallation(this.env)))
              throw new Error("Care Space unavailable");
            await renderGuide(this.env, id);
          },
        );
      } catch {
        await step.do("record failed derivative", async () => {
          if (await validInstallation(this.env))
            await publishPdf(this.env.DB, id, null);
        });
      }
      await step.do("relay render status", () => wakeRoom(this.env, id));
      return;
    }
    await step.do(
      "render fixture",
      { retries: { limit: 2, delay: "1 second" } },
      async () => {
        if (!(await validInstallation(this.env)) || !/^[a-f0-9]{32}$/.test(id))
          throw new Error("Care Space unavailable");
        const row = await this.env.DB.prepare(
          "select rendered from runtime_probes where id=?",
        )
          .bind(id)
          .first();
        if (!row || row.rendered) return;
        const start = Date.now();
        const bytes = await renderPdfWithPdfKit({
          title: "Care Space",
          subtitle: "Synthetic fixture",
          metadata: [],
          markdown: "Thursday visit - transport requested.",
        });
        await this.env.R2.put(`probes/${id}.pdf`, bytes);
        await this.env.DB.prepare(
          "UPDATE runtime_probes SET bytes=?,duration=?,rendered=unixepoch() WHERE id=? AND rendered IS NULL",
        )
          .bind(bytes.length, Date.now() - start, id)
          .run();
      },
    );
    await step.do("enqueue receipt", async () => {
      await this.env.NOTIFICATIONS.send({ outboxId: id });
    });
  }
}
export default {
  fetch() {
    return new Response(null, { status: 404 });
  },
} satisfies ExportedHandler<Env>;
