import { createContext } from "react-router";
import type { Actor } from "./care.server";
export const careContext = createContext<{
  db: D1Database;
  startRecovery: (id: string) => void;
  dataRequest: boolean;
  actor: Actor & { name: string };
}>();

export const viewContext = createContext<string | null>(null);

export const privateContext = createContext(false);
