import { fenceDatabaseWrites } from "~/lib/database/fenced-writes";
import type { getWorkerDb } from "../database";
import { executionFence } from "./execution-fence";
import type { LlmJobWriteGuard } from "./types";

export function fenceExecutionDatabase(
  db: ReturnType<typeof getWorkerDb>,
  guard: LlmJobWriteGuard,
): ReturnType<typeof getWorkerDb> {
  return fenceDatabaseWrites(db, executionFence(guard)!);
}
