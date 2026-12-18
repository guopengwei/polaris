import { z } from "zod";
import { contactNumber, phases } from "./visit";

const id = z.string().min(1).max(80);
const body = z.string().trim().min(1).max(2000);
const selectedIds = z
  .array(id)
  .min(1)
  .max(12)
  .refine((values) => new Set(values).size === values.length)
  .transform((values) => values.sort());
const detail = z.string().trim().min(1).max(240).optional();
export const patientBrief = z
  .strictObject({
    reviewed: z.literal(true),
    goal: detail,
    change: detail,
    therapy: detail,
    uncertainty: detail,
    handoff: detail,
    question: detail,
    history: selectedIds.optional(),
  })
  .refine(({ reviewed: _, ...fields }) => Object.values(fields).some(Boolean));
const zone = z
  .string()
  .max(80)
  .refine((value) => {
    try {
      new Intl.DateTimeFormat("en", { timeZone: value });
      return true;
    } catch {
      return false;
    }
  });
const occurrence = {
  text: body,
  at: z.iso.datetime({ offset: true }),
  zone,
  replaces: id.optional(),
};
const preference = {
  text: body,
  replaces: id.optional(),
  retired: z.literal(true).optional(),
};
function hasSource(input: { replaces?: string; retired?: true }) {
  return !input.retired || !!input.replaces;
}
const revision = {
  revision: z.number().int().nonnegative(),
  confirmed: z.literal(true),
};
export const planEntry = z.discriminatedUnion("kind", [
  z.strictObject({
    kind: z.literal("dose"),
    ...occurrence,
    quantity: z.string().regex(/^\d{1,8}(?:\.\d{1,6})?$/),
    unit: z.string().trim().min(1).max(30),
    asNeeded: z.boolean(),
    reviewed: z.boolean().optional(),
    reviewedAgainst: z
      .array(id)
      .transform((ids) => ids.sort())
      .optional(),
  }),
  z.strictObject({
    kind: z.literal("keepsake"),
    text: body,
    designated: z.literal(true),
  }),
  z
    .strictObject({
      kind: z.literal("contact"),
      ...preference,
      phone: z.string().regex(/^\+?[0-9][0-9 ()-]{2,30}$/),
    })
    .refine(hasSource),
  z.strictObject({
    kind: z.literal("context"),
    text: body,
    phase: z.enum(phases),
    date: z.iso.date(),
    intent: body,
    palliative: z.boolean(),
    regimen: body.optional(),
    cycle: z.number().int().positive().optional(),
  }),
  z.strictObject({ kind: z.literal("visit"), ...occurrence }),
  z.strictObject({ kind: z.literal("comfort"), enabled: z.boolean() }),
  z.strictObject({
    kind: z.literal("pulse"),
    text: body,
    topic: z.enum(["fatigue", "sleep", "distress"]).optional(),
  }),
  z
    .strictObject({
      kind: z.enum(["goal", "directive"]),
      ...preference,
    })
    .refine(hasSource),
  z
    .strictObject({
      kind: z.literal("question"),
      text: body,
      replaces: id.optional(),
      asked: z.boolean().optional(),
    })
    .refine((q) => (q.replaces === undefined) === (q.asked === undefined)),
]);
export type PlanEntry = z.infer<typeof planEntry>;
const conditionLabel = z
  .string()
  .trim()
  .min(1)
  .max(160)
  .regex(/^[^\p{Cc}]+$/u);
export const command = z
  .discriminatedUnion("kind", [
    ...planEntry.options,
    z.strictObject({
      kind: z.literal("shareQuestion"),
      question: id,
      reviewed: z.literal(true),
      confirmed: z.literal(true),
      text: body.refine((text) => !text.includes("\0")),
      recipients: selectedIds,
    }),
    z.strictObject({
      kind: z.literal("shareVisit"),
      visit: id,
      reviewed: z.literal(true),
      text: body,
      recipients: selectedIds,
      tasks: z
        .array(z.strictObject({ text: body, recipients: selectedIds }))
        .max(12),
    }),
    z.strictObject({
      kind: z.literal("condition"),
      ...revision,
      selection: z.discriminatedUnion("provenance", [
        z.strictObject({
          provenance: z.literal("personal"),
          label: conditionLabel,
        }),
        z.strictObject({
          provenance: z.literal("record"),
          source: id,
          label: conditionLabel,
        }),
        z.strictObject({ provenance: z.literal("unknown") }),
      ]),
    }),
    z.strictObject({
      kind: z.literal("remind"),
      visit: id,
      confirmed: z.literal(true),
    }),
    z.strictObject({
      kind: z.literal("cancelReminder"),
      reminder: id,
      confirmed: z.literal(true),
    }),
    z.strictObject({
      kind: z.literal("translateGuide"),
      artifact: id,
      language: z.enum(["en", "zh", "ar"]),
    }),
    z.strictObject({
      kind: z.literal("confirmTranslation"),
      translation: id,
      confirmed: z.literal(true),
    }),
    z.strictObject({
      kind: z.literal("shareMemory"),
      entry: id,
      grant: id,
      confirmed: z.literal(true),
    }),
    z.strictObject({
      kind: z.literal("stopMemory"),
      share: id,
      grant: id,
      confirmed: z.literal(true),
    }),
    z.strictObject({
      kind: z.literal("nominate"),
      grant: id,
      previous: id.nullable(),
      confirmed: z.literal(true),
    }),
    z.strictObject({
      kind: z.literal("verifyProxy"),
      term: id,
      reference: id,
      confirmed: z.literal(true),
    }),
    z.strictObject({
      kind: z.literal("endProxy"),
      term: id,
      confirmed: z.literal(true),
    }),
    z.strictObject({
      kind: z.literal("proxyVisit"),
      term: id,
      at: occurrence.at,
      zone,
      confirmed: z.literal(true),
    }),
    z.strictObject({
      kind: z.literal("stopCircle"),
      post: id,
      grant: id,
      confirmed: z.literal(true),
    }),
    z.strictObject({
      kind: z.literal("update"),
      parent: id.optional(),
      text: body,
      recipients: z.array(id).min(1).max(12),
    }),
    z.strictObject({ kind: z.literal("downgrade"), grant: id }),
    z.strictObject({
      kind: z.literal("assignReview"),
      grant: id,
      document: id,
      revision: z.number().int().positive(),
    }),
    z.strictObject({ kind: z.literal("assignRecovery"), grant: id, run: id }),
    z.strictObject({ kind: z.literal("recover"), run: id }),
    z.strictObject({
      kind: z.literal("requestOperator"),
      run: id,
      operator: id,
    }),
    z.strictObject({ kind: z.literal("cancelOperator"), ticket: id }),
    z.strictObject({
      kind: z.literal("shareGuide"),
      artifact: id,
      grant: id,
      credential: id,
      assignments: z
        .array(id)
        .min(1)
        .refine((values) => new Set(values).size === values.length),
      previous: id.nullable(),
      reviewed: z.literal(true),
    }),
    z.strictObject({
      kind: z.literal("stopGuide"),
      share: id,
      confirmed: z.literal(true),
    }),
    z.strictObject({
      kind: z.literal("shareSource"),
      decision: id,
      grant: id,
      credential: id,
      previous: id.nullable(),
      brief: patientBrief.optional(),
    }),
    z.strictObject({
      kind: z.literal("stopSource"),
      assignment: id,
      confirmed: z.literal(true),
    }),
    z.strictObject({
      kind: z.literal("inspect"),
      assignment: id,
      digest: z.string().length(64),
    }),
    z.strictObject({
      kind: z.literal("attest"),
      assignment: id,
      reviewed: z.literal(true),
      reply: body,
    }),
    z.strictObject({
      kind: z.literal("shareDraft"),
      reviewed: z.literal(true),
      confirmed: z.literal(true),
      text: body.refine((text) => !text.includes("\0")),
      recipients: selectedIds,
    }),
    z.strictObject({
      kind: z.literal("saveTurn"),
      after: id.nullable(),
      language: z.enum(["en", "zh", "ar"]),
      reviewed: z.literal(true),
      text: body,
    }),
    z.strictObject({
      kind: z.literal("clearThread"),
      after: id,
      confirmed: z.literal(true),
    }),
    z.strictObject({
      kind: z.literal("dictation"),
      consent: z.literal(true),
      policy: z.literal("device-only-v1"),
      purpose: z.literal("checkin").optional(),
    }),
    z.strictObject({
      kind: z.literal("issueLink"),
      digest: z.string().length(64),
    }),
    z.strictObject({ kind: z.literal("cancelLink"), link: id }),
    z.strictObject({
      kind: z.literal("supportAvailability"),
      grant: id,
      enabled: z.boolean(),
      prior: id.nullable(),
    }),
    z.strictObject({
      kind: z.literal("helperSupport"),
      grant: id,
      offers: selectedIds,
      text: body,
      reviewed: z.literal(true),
    }),
    z.strictObject({ kind: z.literal("support"), recipient: id, text: body }),
    z.strictObject({
      kind: z.literal("guide"),
      snapshot: id,
      price: z.literal(1),
      version: z.literal("simulation-v1"),
      language: z.enum(["en", "zh", "ar"]),
    }),
    z.strictObject({
      kind: z.literal("upload"),
      authority: id.nullable(),
      objectKey: z.string().max(260),
      filename: z.string().max(510).nullable().optional(),
      byteSize: z.number().int().positive().max(5242880).optional(),
      digest: z.string().length(64),
      mime: z.string().max(80),
    }),
    z.strictObject({
      kind: z.literal("review"),
      document: id,
      revision: z.number().int().positive(),
      date: z.string().max(100),
      dateStart: z.number().int().min(0).max(16000).optional(),
      quote: body,
      quoteStart: z.number().int().min(0).max(16000).optional(),
    }),
    z.strictObject({
      kind: z.enum(["withdraw", "dispute"]),
      document: id,
      revision: z.number().int().positive(),
    }),
    z.strictObject({ kind: z.literal("archive"), ...revision }),
    z.strictObject({ kind: z.literal("restore"), ...revision }),
    z.strictObject({
      kind: z.literal("checkin"),
      text: body,
      critical: z.boolean(),
      team: id.optional(),
      teamCredential: id.optional(),
      backup: id.optional(),
      backupCredential: id.optional(),
      voice: z
        .strictObject({ consent: z.uuid(), reviewed: z.literal(true) })
        .optional(),
    }),
    z.strictObject({
      kind: z.literal("requestBackup"),
      item: id,
      revision: z.number().int().positive(),
      grant: id,
      credential: id,
      reviewed: z.literal(true),
    }),
    z.strictObject({
      kind: z.literal("cancelBackup"),
      item: id,
      request: id,
      revision: z.number().int().positive(),
    }),
    z.strictObject({
      kind: z.literal("acceptBackup"),
      item: id,
      request: id,
      revision: z.number().int().positive(),
      reviewed: z.literal(true),
    }),
    z.strictObject({
      kind: z.literal("handoff"),
      item: id,
      revision: z.number().int().positive(),
      backup: id,
      situation: body,
      background: body,
      assessment: body,
      recommendation: body,
      reviewed: z.literal(true),
    }),
    z.strictObject({
      kind: z.literal("takeover"),
      item: id,
      revision: z.number().int().positive(),
    }),
    z.strictObject({
      kind: z.literal("acknowledge"),
      item: id,
      revision: z.number().int().positive(),
    }),
    z.strictObject({
      kind: z.literal("respond"),
      item: id,
      revision: z.number().int().positive(),
      text: body,
    }),
    z.strictObject({
      kind: z.literal("task"),
      text: body,
      recipients: z.array(id).min(1).max(12),
    }),
    z.strictObject({
      kind: z.enum(["claim", "finishTask", "returnTask"]),
      task: id,
      revision: z.number().int().positive(),
    }),
    z.strictObject({
      kind: z.literal("invite"),
      recipient: z.email().max(254).toLowerCase(),
      scope: z.enum([
        "coordinate",
        "view",
        "manage",
        "nurse",
        "physician",
        "navigator",
      ]),
    }),
    z.strictObject({ kind: z.literal("accept"), invitation: id }),
    z.strictObject({ kind: z.literal("declineInvite"), invitation: id }),
    z.strictObject({ kind: z.literal("withdrawInvite"), invitation: id }),
    z.strictObject({ kind: z.literal("revoke"), grant: id }),
    z.strictObject({ kind: z.literal("confirm"), grant: id }),
  ])
  .refine(
    (input) =>
      input.kind !== "contact" || input.retired || !!contactNumber(input.phone),
  );
export type Command = z.infer<typeof command>;
