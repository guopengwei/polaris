import { classifyRunAllChildState } from "./run-all-outcome";

type RunMetricInput = {
  patientId?: string;
  orchestrationVersion: number;
  status: string;
  lastError: string | null;
  createdAt: Date;
  completedAt: Date | null;
};

type ChildMetricInput = {
  id: string;
  tool: string;
  status: string;
  sanitizedErrorCode: string | null;
  lastError: string | null;
  payload: string | null;
  requiresPayment: boolean;
  paymentRecordId: string | null;
  createdAt: Date;
  completedAt: Date | null;
  updatedAt: Date;
};

type PaymentMetricInput = {
  id: string;
  paymentStatus: string;
};

export type RunAllOutcomeMetric = {
  dims: {
    orchestrationVersion: string;
    parentOutcome: string;
    childTool: string;
    outcome: string;
    outcomeCode: string;
    paymentSettlement: string;
  };
  values: { count: number; durationMs: number };
};

function durationMs(start: Date, end: Date | null): number {
  return Math.max(0, (end?.getTime() ?? start.getTime()) - start.getTime());
}

export function buildRunAllOutcomeMetrics(input: {
  run: RunMetricInput;
  children: readonly ChildMetricInput[];
  payments: readonly PaymentMetricInput[];
}): RunAllOutcomeMetric[] {
  const version = `v${input.run.orchestrationVersion}`;
  const parentOutcome = input.run.status;
  const paymentById = new Map(
    input.payments.map((payment) => [payment.id, payment.paymentStatus]),
  );
  const events: RunAllOutcomeMetric[] = [
    {
      dims: {
        orchestrationVersion: version,
        parentOutcome,
        childTool: "parent",
        outcome: parentOutcome,
        outcomeCode: input.run.lastError ?? "none",
        paymentSettlement: "not_applicable",
      },
      values: {
        count: 1,
        durationMs: durationMs(input.run.createdAt, input.run.completedAt),
      },
    },
  ];

  for (const child of input.children) {
    const state = classifyRunAllChildState(child);
    const outcome = state.phase === "terminal" ? state.outcome : "active";
    const code =
      state.phase === "terminal" ? state.code : (state.code ?? state.status);
    const paymentSettlement = child.requiresPayment
      ? child.paymentRecordId
        ? (paymentById.get(child.paymentRecordId) ?? "missing")
        : "missing"
      : "not_applicable";
    events.push({
      dims: {
        orchestrationVersion: version,
        parentOutcome,
        childTool: child.tool,
        outcome,
        outcomeCode: code,
        paymentSettlement,
      },
      values: {
        count: 1,
        durationMs: durationMs(
          child.createdAt,
          child.completedAt ?? child.updatedAt,
        ),
      },
    });
  }

  return events;
}
