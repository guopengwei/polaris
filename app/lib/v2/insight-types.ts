export const eventTypes = [
  "milestone",
  "diagnosis",
  "surgery",
  "treatment",
  "imaging",
  "pathology",
  "consultation",
  "lab",
] as const;
export type EventType = (typeof eventTypes)[number];
