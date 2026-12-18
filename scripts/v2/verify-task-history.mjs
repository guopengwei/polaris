import { createHash } from "node:crypto";

function digest(input) {
  return createHash("sha256").update(JSON.stringify(input)).digest("hex");
}
function receipt(kind, task, revision) {
  return digest({ kind, task, revision });
}
function invalid() {
  throw new Error("Invalid restored task history");
}

// Original standalone requests hashed click order. Old installations kept
// only a set. Try the observed order first, then allow bounded reordering
// of that exact set for the small historical fixtures. Never drop a reader.
function matchesRequest(task, recipients) {
  const matches = (ids) =>
    task.digest === digest({ kind: "task", text: task.body, recipients: ids });
  if (matches(recipients)) return true;
  if (!task.since_revision) return false;
  if (matches([...recipients].reverse()) || matches([...recipients].sort()))
    return true;
  if (recipients.length > 6)
    throw new Error("Cannot verify legacy task recipient order");
  function tryOrders(index) {
    if (index === recipients.length) return matches(recipients);
    for (let i = index; i < recipients.length; i++) {
      [recipients[index], recipients[i]] = [recipients[i], recipients[index]];
      if (tryOrders(index + 1)) return true;
      [recipients[index], recipients[i]] = [recipients[i], recipients[index]];
    }
    return false;
  }
  return tryOrders(0);
}

function checkOrigin(task, audience) {
  if (
    !task.authorized ||
    task.kind !== "task" ||
    !audience?.length ||
    !Number.isSafeInteger(task.revision) ||
    !Number.isSafeInteger(task.since_revision) ||
    task.since_revision < 0 ||
    task.since_revision > task.revision
  )
    invalid();
  const recipients = JSON.parse(task.recipients);
  if (
    !Array.isArray(recipients) ||
    recipients.length !== audience.length ||
    new Set(recipients).size !== audience.length ||
    audience.some(
      (row) =>
        !recipients.includes(row.id) ||
        row.seq >= task.seq ||
        row.actor !== row.member ||
        row.kind !== "accept",
    )
  )
    invalid();
  // Nested tasks use the entire reviewed visit command. verifyVisitShares
  // replays its summary, ordered children and audiences together.
  if (
    task.post === null
      ? !matchesRequest(task, recipients)
      : task.parentKind !== "shareVisit" || task.parentDigest !== task.digest
  )
    invalid();
}

function checkRelease(row, owner, task, recorded) {
  if (
    !owner ||
    row.grant_id !== owner ||
    row.case_id !== task.case_id ||
    !Number.isSafeInteger(row.recorded) ||
    row.recorded < recorded
  )
    invalid();
  if (row.reason === "revoked") {
    if (row.revoked !== row.recorded) invalid();
  } else if (row.reason === "downgraded") {
    if (row.scope !== "view") invalid();
  } else if (row.reason !== "identity") {
    if (
      row.subject !== row.member ||
      row.discipline !== "navigator" ||
      row.decided > row.recorded
    )
      invalid();
    if (row.reason === "expired") {
      if (row.approved !== 1 || row.expires > row.recorded) invalid();
    } else if (row.reason === "withdrawn") {
      if (row.approved !== 0 || row.decided !== row.recorded) invalid();
    } else if (row.reason === "renewed") {
      if (
        row.approved !== 1 ||
        row.decided !== row.recorded ||
        row.expires <= row.recorded
      )
        invalid();
    } else invalid();
  }
}

// Replay actions by request digest. An automatic release may coincide with
// the next claim only when that exact replacement is in the receipt.
export async function verifyTaskHistory(all) {
  const tasks =
    await all(`SELECT t.id,t.case_id,t.revision,t.assignee,t.body,e.rowid seq,e.recorded,e.actor=c.patient authorized,
 e.kind,e.digest,o.recipients,o.since_revision,v.post,p.kind parentKind,p.digest parentDigest
 FROM care_tasks t JOIN care_events e ON e.id=t.id JOIN care_cases c ON c.id=t.case_id
 LEFT JOIN task_origins o ON o.task=t.id AND o.case_id=t.case_id
 LEFT JOIN visit_tasks v ON v.task=t.id LEFT JOIN care_events p ON p.id=v.post`);
  const actions =
    await all(`SELECT e.id,e.rowid seq,e.case_id,e.kind,e.digest,e.actor,e.recorded,o.grant_id,o.task,o.revision,o.finished
 FROM care_events e LEFT JOIN task_outcomes o ON o.id=e.id
 WHERE (e.kind IN ('task','claim','finishTask','returnTask') OR o.id IS NOT NULL)
 AND NOT EXISTS(SELECT 1 FROM case_erasure x WHERE x.case_id=e.case_id AND x.state='verified')`);
  const readers = Map.groupBy(
    await all(`SELECT t.task,g.id,g.member,e.rowid seq,e.actor,e.kind FROM task_audience t
 JOIN care_grants g ON g.id=t.grant_id AND g.case_id=t.case_id JOIN care_events e ON e.id=g.id`),
    (row) => row.task,
  );
  const releases = Map.groupBy(
    await all(`SELECT a.*,g.member,g.scope,g.revoked,r.subject,r.scope discipline,r.approved,r.expires,r.recorded decided
 FROM task_releases a JOIN care_grants g ON g.id=a.grant_id LEFT JOIN credential_reviews r ON r.id=a.review
 ORDER BY a.task,a.revision DESC`),
    (row) => row.task,
  );
  const created = new Set();
  const events = new Map();
  for (const row of actions) {
    if (row.kind === "task" && row.task === null) created.add(row.id);
    else {
      if (events.has(row.digest)) invalid();
      events.set(row.digest, row);
    }
  }
  const counts = {
    tasks: tasks.length,
    claims: 0,
    finished: 0,
    returned: 0,
    released: 0,
    legacyReleases: 0,
  };
  // Each claim advances at most two revisions including a later release.
  let remaining = events.size * 2;
  for (const task of tasks) {
    const audience = readers.get(task.id);
    if (!created.delete(task.id)) invalid();
    checkOrigin(task, audience);
    const history = releases.get(task.id) ?? [];
    let owner = null;
    let seq = task.seq;
    let recorded = task.recorded;
    for (let revision = 1; revision < task.revision; revision++) {
      if (--remaining < 0) invalid();
      const action =
        events.get(receipt("claim", task.id, revision)) ??
        events.get(receipt("finishTask", task.id, revision)) ??
        events.get(receipt("returnTask", task.id, revision));
      const automatic = owner && (!action || action.kind === "claim");
      let replacement = null;
      if (automatic) {
        if (revision < task.since_revision) counts.legacyReleases++;
        else {
          const release = history.pop();
          if (release?.revision !== revision) invalid();
          checkRelease(release, owner, task, recorded);
          recorded = release.recorded;
          replacement = release.replacement;
          if ((replacement !== null) !== Boolean(action)) invalid();
          counts.released++;
        }
        if (!action) {
          owner = null;
          continue;
        }
      }
      if (
        !action ||
        action.case_id !== task.case_id ||
        action.seq <= seq ||
        action.recorded < recorded ||
        action.digest !== receipt(action.kind, task.id, revision)
      )
        invalid();
      seq = action.seq;
      recorded = action.recorded;
      events.delete(action.digest);
      if (action.kind === "claim") {
        const member = audience.find((row) => row.member === action.actor);
        if (
          !member ||
          member.id === owner ||
          (replacement !== null && member.id !== replacement) ||
          action.task !== null
        )
          invalid();
        owner = member.id;
        counts.claims++;
      } else {
        const finish = action.kind === "finishTask";
        if (
          !owner ||
          owner !== action.grant_id ||
          action.task !== task.id ||
          action.revision !== revision ||
          action.finished !== Number(finish) ||
          !audience.some(
            (row) => row.id === owner && row.member === action.actor,
          ) ||
          (finish && revision + 1 !== task.revision)
        )
          invalid();
        owner = null;
        if (finish) counts.finished++;
        else counts.returned++;
      }
    }
    if (owner !== task.assignee || history.length) invalid();
    releases.delete(task.id);
  }
  if (created.size || events.size || releases.size) invalid();
  return counts;
}
