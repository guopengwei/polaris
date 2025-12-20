export interface MolecularTumorBoardQueueMessage {
  taskId: string;
  patientId: string;
  language?: string;
  action: "start" | "poll";
}
