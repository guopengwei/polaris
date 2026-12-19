import { z } from "zod";
import {
  fetchRegistryPage,
  registryPageUrl,
  registryStudiesUrl,
} from "../clinical-trials-gov-client";
import { CareError } from "./care.server";
import { commandDigest } from "./command-digest";
import {
  access,
  credentials,
  type Evidence,
  evidence,
  input,
  opaque,
  type Patient,
  patient,
  pin,
  pinned,
  preview,
  recheck,
  requestIdentity,
  selected,
  selection,
} from "./current-sources.server";
import {
  generate,
  locate,
  type Provider,
  question,
  sentence,
  verifyText,
} from "./insight-provider.server";
import {
  conditions,
  locations,
  markers,
  registryTerms,
  type Terms,
} from "./trial-terms";

const nct = z.string().regex(/^NCT\d{8}$/);
const query = z.strictObject({
  key: opaque,
  consent: z.literal(true),
  snapshot: opaque.nullable(),
  condition: z.enum(conditionsKeys()),
  markers: z
    .array(z.enum(markers))
    .max(4)
    .refine((a) => new Set(a).size === a.length),
  location: z.enum(locations),
  recruiting: z.boolean(),
});
function conditionsKeys() {
  return Object.keys(conditions) as (keyof typeof conditions)[];
}
const label = z.string().trim().min(1).max(600);
const protocol = z.object({
  identificationModule: z.object({ nctId: nct, briefTitle: label }),
  statusModule: z.object({ overallStatus: label.regex(/^[A-Z_]+$/) }),
  designModule: z
    .object({ phases: z.array(label).max(8).optional() })
    .optional(),
  sponsorCollaboratorsModule: z
    .object({ leadSponsor: z.object({ name: label }).optional() })
    .optional(),
  conditionsModule: z
    .object({ conditions: z.array(label).max(100).optional() })
    .optional(),
  armsInterventionsModule: z
    .object({
      interventions: z
        .array(z.object({ name: label }))
        .max(200)
        .optional(),
    })
    .optional(),
  contactsLocationsModule: z
    .object({
      locations: z
        .array(z.object({ city: label.optional(), country: label }))
        .max(2000)
        .optional(),
    })
    .optional(),
  eligibilityModule: z
    .object({
      eligibilityCriteria: z.string().max(60000).optional(),
      minimumAge: label.optional(),
      maximumAge: label.optional(),
      sex: z.enum(["MALE", "FEMALE", "ALL"]).optional(),
    })
    .optional(),
});
async function normalize(p: z.infer<typeof protocol>) {
  const criteria = p.eligibilityModule?.eligibilityCriteria ?? "";
  return {
    nct: p.identificationModule.nctId,
    title: p.identificationModule.briefTitle,
    status: p.statusModule.overallStatus,
    phases: p.designModule?.phases ?? [],
    sponsor: p.sponsorCollaboratorsModule?.leadSponsor?.name,
    conditions: p.conditionsModule?.conditions ?? [],
    interventions:
      p.armsInterventionsModule?.interventions?.map((v) => v.name) ?? [],
    locations: [
      ...new Set(
        p.contactsLocationsModule?.locations?.map((v) =>
          [v.city, v.country].filter(Boolean).join(", "),
        ),
      ),
    ],
    criteria,
    version: await commandDigest(criteria),
    min: p.eligibilityModule?.minimumAge,
    max: p.eligibilityModule?.maximumAge,
    sex: p.eligibilityModule?.sex,
  };
}
type Study = Awaited<ReturnType<typeof normalize>>;
const point = z.strictObject({
  criterion: z.string().min(4).max(900),
  direction: z.enum(["inclusion", "exclusion", "unknown"]),
  source: z.number().int().min(-1).max(7),
  quote: z.string().max(600),
  offset: z.number().int().min(0).max(2000),
  status: z.enum(["aligned", "potential_conflict", "unclear"]),
  summary: sentence,
  question,
});
type Assessment = {
  version: string;
  criteriaVersion: string;
  decisions: string[];
  language: string;
  time: number;
  points: z.infer<typeof point>[];
  key: string;
  digest: string;
};
type Search = {
  id: string;
  query: string;
  snapshot: string | null;
  studies: string;
  assessments: string;
  created: number;
  more: number;
  returned: number;
};
const size = (value: string) => new TextEncoder().encode(value).byteLength;
export async function searchClinicalTrials(
  ctx: Patient,
  raw: unknown,
  send: typeof fetch,
) {
  const data = input(query, raw);
  if ((await patient(ctx)) !== data.snapshot) throw new CareError(409);
  const req = await requestIdentity(ctx, "clinical_trial_searches", data);
  if (req.replay) return { id: req.replay };
  const { condition, location, markers, recruiting } = data;
  const terms = { condition, location, markers, recruiting };
  const url = registryPageUrl(registryStudiesUrl, {
    format: "json",
    pageSize: "12",
    ...registryTerms(terms),
    fields: [
      "identificationModule",
      "statusModule",
      "designModule",
      "sponsorCollaboratorsModule",
      "conditionsModule",
      "armsInterventionsModule",
      "contactsLocationsModule",
      "eligibilityModule",
    ]
      .map((v) => `protocolSection.${v}`)
      .join(","),
  });
  const page = await fetchRegistryPage(url, {
    fetcher: (url, init) =>
      send(url, {
        ...init,
        redirect: "error",
        credentials: "omit",
        referrerPolicy: "no-referrer",
      }),
    userAgent: "Polaris/2",
    attempts: 1,
  }).catch((err) => {
    if (err instanceof Error && err.message === "upstream-http-429")
      throw new CareError(429);
    throw new CareError(
      err instanceof SyntaxError ||
        /invalid-registry|too-large/.test(String(err))
        ? 502
        : 503,
    );
  });
  const parsed = z
    .array(z.object({ protocolSection: protocol }))
    .max(12)
    .safeParse(page.studies);
  if (!parsed.success) throw new CareError(502);
  const studies = await Promise.all(
    parsed.data.map((s) => normalize(s.protocolSection)),
  );
  const json = JSON.stringify(studies);
  if (
    size(json) > 524288 ||
    new Set(studies.map((s) => s.nct)).size !== studies.length
  )
    throw new CareError(502);
  if ((await patient(ctx)) !== data.snapshot) throw new CareError(409);
  await ctx.db
    .prepare(`INSERT INTO clinical_trial_searches(id,case_id,request_key,digest,snapshot,query,studies,returned,more)
 SELECT ?,?,?,?,?,?,?,?,? WHERE EXISTS(${access} AND s.snapshot IS ?) ON CONFLICT(case_id,request_key) DO NOTHING`)
    .bind(
      crypto.randomUUID(),
      ctx.caseId,
      data.key,
      req.digest,
      data.snapshot,
      JSON.stringify(terms),
      json,
      studies.length,
      Number(!!page.nextPageToken),
      ...credentials(ctx),
      data.snapshot,
    )
    .run();
  return req.committed();
}
function direction(criteria: string, quote: string) {
  const index = criteria.indexOf(quote);
  if (
    index < 0 ||
    index !== criteria.lastIndexOf(quote) ||
    !quote.trim() ||
    !/^[\s*-]*$/.test(criteria.slice(0, index).split("\n").at(-1) ?? "") ||
    criteria
      .slice(index + quote.length)
      .split("\n")[0]
      ?.trim()
  )
    throw new CareError(502);
  const headings = [
    ...criteria
      .slice(0, index)
      .matchAll(/^\s*(?:key )?(inclusion|exclusion) criteria\s*:?\s*$/gim),
  ];
  return headings.at(-1)?.[1]?.toLowerCase() ?? "unknown";
}
function validate(a: Assessment, e: Evidence, study: Study) {
  if (study.version !== a.criteriaVersion) throw new CareError(409);
  const records = selected(e, a.decisions);
  return a.points.map((p) => {
    const side = direction(study.criteria, p.criterion);
    const citation =
      p.source === -1 ? null : locate(records[p.source], p.quote, p.offset);
    const text = `${p.summary} ${p.question}`;
    if (
      p.direction !== side ||
      (!citation && (p.quote || p.offset)) ||
      /\b(?:eligible|ineligible|qualif\w*|enroll\w*|guaranteed|meets all|ranked|site is open)\b|符合入组|不符合|有资格|مؤهل|غير مؤهل/iu.test(
        text,
      )
    )
      throw new CareError(502);
    // Only permit directional labels on an explicit, literal match in
    // context. Everything requiring interpretation stays unclear.
    if (p.status !== "unclear") {
      const record = records[p.source];
      const chars = Array.from(record?.quote ?? "");
      if (
        !citation ||
        p.quote !== p.criterion ||
        side === "unknown" ||
        p.status !==
          (side === "inclusion" ? "aligned" : "potential_conflict") ||
        (p.offset && chars[p.offset - 1] !== "\n") ||
        !/^(?:\r?\n|$)/.test(
          chars.slice(p.offset + Array.from(p.quote).length).join(""),
        ) ||
        /\b(?:pending|planned|possible|unknown|not|no|or|except)\b/iu.test(
          p.quote,
        )
      )
        throw new CareError(502);
    }
    verifyText(
      text,
      `${p.criterion} ${p.quote}`,
      z.enum(["en", "zh", "ar"]).parse(a.language),
    );
    return { ...p, citation };
  });
}
async function saved(ctx: Patient, id: string) {
  return ctx.db
    .prepare(
      `SELECT * FROM clinical_trial_searches WHERE case_id=? AND id=? AND EXISTS(${access})`,
    )
    .bind(ctx.caseId, id, ...credentials(ctx))
    .first<Search>();
}
export async function readTrialSearches(ctx: Patient, id?: string) {
  const e = await evidence(ctx);
  const history = (
    await ctx.db
      .prepare(
        `SELECT id,created,returned,more,snapshot FROM clinical_trial_searches WHERE case_id=? AND EXISTS(${access}) ORDER BY created DESC,id DESC LIMIT 10`,
      )
      .bind(ctx.caseId, ...credentials(ctx))
      .all<Pick<Search, "id" | "created" | "returned" | "more" | "snapshot">>()
  ).results.map(({ snapshot, ...r }) => ({
    ...r,
    stale: snapshot !== e.snapshot,
  }));
  const row = id ? await saved(ctx, id) : null;
  const current = row && row.snapshot === e.snapshot ? row : null;
  const assessments: Record<string, Assessment> = JSON.parse(
    current?.assessments ?? "{}",
  );
  const savedStudies: Study[] = JSON.parse(current?.studies ?? "[]");
  for (const study of savedStudies)
    if ((await commandDigest(study.criteria)) !== study.version)
      throw new CareError(409);
  const studies = savedStudies.map((study) => {
    const a = assessments[study.nct];
    if (a)
      try {
        return {
          ...study,
          assessment: {
            version: a.version,
            language: a.language,
            time: a.time,
            points: validate(a, e, study),
            decisions: a.decisions,
          },
        };
      } catch {
        return { ...study, assessment: null };
      }
    return { ...study, assessment: null };
  });
  const condition = await ctx.db
    .prepare("SELECT label FROM latest_condition WHERE case_id=? AND active=1")
    .bind(ctx.caseId)
    .first<string>("label");
  await recheck(ctx, e);
  return {
    history,
    snapshot: e.snapshot,
    sources: e.sources.map(preview),
    condition,
    stale: !!row && !current,
    current: current
      ? {
          id: current.id,
          terms: JSON.parse(current.query) as Terms,
          created: current.created,
          more: current.more,
          studies,
        }
      : null,
  };
}
const compare = z.strictObject({
  ...selection,
  key: opaque,
  prior: opaque.nullable(),
  nct,
  consent: z.literal(true),
});
export async function compareTrialEligibility(
  ctx: Patient,
  id: string,
  raw: unknown,
  provider: Provider,
) {
  const data = input(compare, raw);
  const e = await evidence(ctx, data.snapshot);
  const records = selected(e, data.decisions).map((r) => r.quote);
  const row = await saved(ctx, id);
  if (!row) throw new CareError(404);
  if (row.snapshot !== e.snapshot) throw new CareError(409);
  const studies: Study[] = JSON.parse(row.studies);
  const study = studies.find((s) => s.nct === data.nct);
  if (!study?.criteria.trim()) throw new CareError(404);
  if ((await commandDigest(study.criteria)) !== study.version)
    throw new CareError(409);
  const prior: Assessment | undefined = JSON.parse(row.assessments)[data.nct];
  const digest = await commandDigest([id, data]);
  if (prior?.key === data.key) {
    if (prior.digest !== digest) throw new CareError(409);
    return { id };
  }
  if ((prior?.version ?? null) !== data.prior) throw new CareError(409);
  const result = await generate(
    ctx,
    provider,
    data.language,
    { criteria: study.criteria, records },
    "Prepare discussion points only. Quote one complete criterion line per point, omit bullet markers. Identify inclusion or exclusion from explicit headings, otherwise unknown. Pair with an exact excerpt quote. Without evidence use source -1, empty quote, offset 0. Use unclear unless the full criterion and record line match literally and unambiguously (inclusion aligned, exclusion potential_conflict). Missing evidence never excludes. Include a short summary and one open question per point. No ranking or determination.",
    z.strictObject({ points: z.array(point).min(1).max(6) }),
  );
  const a = {
    ...result,
    version: crypto.randomUUID(),
    time: Date.now(),
    decisions: data.decisions,
    language: data.language,
    criteriaVersion: study.version,
    key: data.key,
    digest,
  };
  validate(a, e, study);
  if (
    size(JSON.stringify({ ...JSON.parse(row.assessments), [data.nct]: a })) >
    262144
  )
    throw new CareError(502);
  await recheck(ctx, e);
  const path = `$.${data.nct}`;
  const ok = await ctx.db
    .prepare(`UPDATE clinical_trial_searches SET assessments=json_set(assessments,?,json(?))
 WHERE case_id=? AND id=? AND snapshot=? AND studies=? AND json_extract(assessments,?) IS ?
 AND length(cast(json_set(assessments,?,json(?)) AS blob))<=262144 AND EXISTS(${pinned}) RETURNING id`)
    .bind(
      path,
      JSON.stringify(a),
      ctx.caseId,
      id,
      e.snapshot,
      row.studies,
      `${path}.version`,
      data.prior,
      path,
      JSON.stringify(a),
      ...pin(ctx, e),
    )
    .first();
  if (!ok) throw new CareError(409);
  return { id };
}
