import { readAssistantThreads } from "./assistant.server";
import { opaque, type Patient } from "./current-sources.server";
import { readTrialSearches } from "./trials-search.server";

export async function readInsightTool(ctx: Patient, request: Request) {
  const params = new URL(request.url).searchParams;
  const tool = params.get("tool");
  const id = opaque.safeParse(params.get("id")).data;
  const page = Number(params.get("page"));
  if (tool === "trials")
    return { tool, data: await readTrialSearches(ctx, id) } as const;
  if (tool === "assistant")
    return {
      tool,
      data: await readAssistantThreads(
        ctx,
        id,
        Number.isSafeInteger(page) && page > 0 && page < 100000 ? page : 0,
      ),
    } as const;
  return null;
}
