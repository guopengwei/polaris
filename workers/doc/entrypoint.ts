import {
  WorkflowEntrypoint,
  type WorkflowEvent,
  type WorkflowStep,
} from "cloudflare:workers";
import type { DocumentWorkerEnv } from "./index";
import { executeDocumentWorkflow } from "./workflow";

export { default } from "./index";

type Params = { jobId: string; generation: number };
export class DocumentIngestionWorkflow extends WorkflowEntrypoint<
  DocumentWorkerEnv,
  Params
> {
  async run(event: WorkflowEvent<Params>, step: WorkflowStep) {
    return executeDocumentWorkflow(this.env, event, step);
  }
}
