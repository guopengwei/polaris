// Validate the recovered timeline independently of the current document state.
// Project counts only. No patient text, case IDs or dates enter the log.
export async function verifyEvidence(all) {
  const [counts] = await all(`SELECT
    (SELECT count(*) FROM condition_decisions) conditions,
    (SELECT count(*) FROM record_decisions WHERE details->>'dateStart' IS NOT NULL) dates`);
  const missing = await all(`SELECT 1 FROM (
      SELECT case_id,id FROM condition_decisions
      UNION ALL SELECT case_id,id FROM record_decisions
    ) d LEFT JOIN patient_snapshots s ON s.id=d.id AND s.case_id=d.case_id
    WHERE s.id IS NULL LIMIT 1`);
  const spans = await all(`SELECT 1 FROM record_decisions r
    JOIN care_documents d ON d.case_id=r.case_id AND d.id=r.document
    WHERE r.details IS NOT NULL AND (
      substr(d.extracted,1+(r.details->>'start'),(r.details->>'end')-(r.details->>'start')) IS NOT r.quote
      OR ((r.details->>'dateStart') IS NOT NULL AND (
        (r.details->>'dateEnd') IS NULL OR (r.details->>'dateStart')<0
        OR substr(d.extracted,1+(r.details->>'dateStart'),(r.details->>'dateEnd')-(r.details->>'dateStart'))
          IS NOT (r.details->>'originalDate')))) LIMIT 1`);
  const broken = await all(`WITH timeline AS (
    SELECT s.*, (SELECT p.id FROM patient_snapshots p JOIN condition_decisions d ON d.id=p.id AND d.case_id=p.case_id
     WHERE p.case_id=s.case_id AND p.revision<=s.revision ORDER BY p.revision DESC LIMIT 1) selected
    FROM patient_snapshots s
  )
  SELECT 1 FROM timeline s LEFT JOIN condition_decisions q ON q.id=s.selected
  LEFT JOIN care_events e ON e.id=q.id
  LEFT JOIN record_decisions r ON r.id=q.source
  JOIN care_cases c ON c.id=s.case_id
  WHERE s.selected IS NOT (s.manifest->>'conditionDecision')
  OR (q.id IS NOT NULL AND (
     e.actor<>c.patient OR e.kind<>'condition'
     OR (s.id=q.id AND q.prior IS NOT (SELECT selected FROM timeline prev WHERE prev.case_id=s.case_id AND prev.revision=s.revision-1))
     OR CASE WHEN q.provenance='personal' OR EXISTS(SELECT 1 FROM json_each(s.sources) WHERE value=q.source)
     THEN (s.manifest->>'$.condition.id') IS NOT q.id
       OR (s.manifest->>'$.condition.label') IS NOT q.label
       OR (s.manifest->>'$.condition.actor') IS NOT e.actor
       OR (s.manifest->>'$.condition.authority') IS NOT 'patient'
       OR (s.manifest->>'$.condition.recorded') IS NOT e.recorded
       OR (s.manifest->>'$.condition.source') IS NOT q.source
       OR (s.manifest->>'$.condition.sourceRevision') IS NOT r.revision
       OR (s.manifest->>'$.condition.document') IS NOT r.document
       OR (s.manifest->>'$.condition.provenance') IS NOT q.provenance
       OR (s.manifest->>'$.condition.prior') IS NOT q.prior
       OR (q.provenance='record' AND instr(r.quote,q.label)=0)
     ELSE (s.manifest->>'condition') IS NOT 'unknown' END
  )) LIMIT 1`);
  if (missing.length || spans.length || broken.length)
    throw new Error("Restored evidence history mismatch");
  return counts;
}

// Reconstruct responsibility from the grant at decision time. A closed
// grant is still valid historical evidence, never a current permission.
export async function verifyBackupHistory(all) {
  const [counts] =
    await all(`SELECT count(*) requested,count(accepted) accepted,
    count(cancelled) cancelled FROM backup_requests`);
  const unmatched = await all(`SELECT 1 FROM care_events e
    WHERE e.kind IN ('requestBackup','acceptBackup','cancelBackup')
    AND NOT EXISTS(SELECT 1 FROM case_erasure x WHERE x.case_id=e.case_id AND x.state='verified')
    AND NOT EXISTS(SELECT 1 FROM backup_requests b WHERE b.case_id=e.case_id AND
      CASE e.kind WHEN 'requestBackup' THEN b.id WHEN 'acceptBackup' THEN b.accepted ELSE b.cancelled END=e.id)
    LIMIT 1`);
  const broken = await all(`SELECT 1 FROM backup_requests b
    JOIN care_cases c ON c.id=b.case_id
    JOIN care_events ask ON ask.id=b.id
    JOIN care_grants target ON target.id=b.grant_id
    JOIN credential_reviews cr ON cr.id=b.credential
    JOIN care_grants prior ON prior.id=b.previous_owner
    JOIN credential_reviews old ON old.id=b.previous_credential
    JOIN care_escalations current ON current.id=b.item
    LEFT JOIN escalation_history sent ON sent.item=b.item AND sent.revision=b.revision
    LEFT JOIN care_events outcome ON outcome.id=coalesce(b.accepted,b.cancelled)
    LEFT JOIN escalation_history result ON result.item=b.item AND result.revision=b.revision+1
    WHERE ask.kind<>'requestBackup' OR ask.actor<>c.patient OR sent.actor IS NOT c.patient
    OR sent.state NOT IN ('backup','overdue') OR current.revision<b.revision
    OR cr.subject<>target.member OR cr.scope<>'nurse' OR cr.approved<>1
    OR old.subject<>prior.member OR old.scope<>'nurse' OR old.approved<>1
    OR (b.accepted IS NOT NULL AND (outcome.kind IS NOT 'acceptBackup' OR outcome.actor IS NOT target.member
        OR result.actor IS NOT target.member OR result.state IS NOT 'acknowledged'
        OR NOT EXISTS(SELECT 1 FROM backup_requests later WHERE later.item=b.item AND later.accepted IS NOT NULL
          AND later.revision>b.revision) AND (current.owner<>b.grant_id OR current.credential<>b.credential)))
    OR (b.cancelled IS NOT NULL AND (outcome.kind IS NOT 'cancelBackup' OR outcome.actor IS NOT c.patient
        OR result.actor IS NOT c.patient OR result.state IS NOT sent.state))
    LIMIT 1`);
  if (unmatched.length || broken.length)
    throw new Error("Backup history verification failed");
  return counts;
}

// The grant and its close receipt must identify the same decision. Identity
// loss can be followed by successful verification, so current profile state
// cannot be used to reconstruct historical eligibility.
export async function verifyStaffClosures(all) {
  const rows =
    await all(`SELECT x.reason,x.recorded,x.review,g.revoked,g.member,g.scope,i.accepted,
  r.subject,r.scope AS reviewed,r.approved,r.expires,r.recorded AS decided,
  prior.approved AS wasApproved,prior.expires AS wasUntil
  FROM staff_grant_closures x LEFT JOIN care_grants g ON g.id=x.grant_id
  LEFT JOIN care_invitations i ON i.id=g.invitation
  LEFT JOIN credential_reviews r ON r.id=x.review
  LEFT JOIN credential_reviews prior ON prior.rowid=(SELECT max(q.rowid) FROM credential_reviews q
   WHERE q.subject=r.subject AND q.scope=r.scope AND q.rowid<r.rowid)`);
  for (const row of rows) {
    const validGrant =
      ["navigator", "physician", "nurse"].includes(row.scope) &&
      row.revoked === row.recorded &&
      row.accepted != null &&
      row.accepted <= row.recorded;
    const matches =
      row.subject === row.member &&
      row.reviewed === row.scope &&
      row.decided <= row.recorded;
    const ended =
      row.reason === "identity"
        ? row.review === null
        : matches &&
          (row.reason === "expired"
            ? row.approved === 1 &&
              row.expires <= row.recorded &&
              row.accepted < row.expires
            : row.reason === "withdrawn" &&
              row.approved === 0 &&
              row.wasApproved === 1 &&
              row.wasUntil > row.decided &&
              row.accepted <= row.decided);
    if (!validGrant || !ended) throw new Error("Invalid staff grant closure");
  }
  return rows.length;
}

// A delivery is not proof of human acknowledgment. Require the complete
// transition chain from the patient's original action to the current state.
export async function verifyCheckIns(all) {
  const [counts] = await all(`WITH logs AS (
 SELECT e.id,e.kind,e.actor,e.actor=c.patient AND e.actor=n.recorder AS correctActor,
 r.alerted,r.urgent,r.version,n.rule IS NOT NULL AS expectedUrgency,
 a.id AS assignment,a.state,a.revision,a.changed_by,i.id AS intent
 FROM care_events e JOIN care_cases c ON c.id=e.case_id
 LEFT JOIN symptom_checkins n ON n.id=e.id AND n.case_id=e.case_id
 LEFT JOIN safety_receipts r ON r.id=n.id AND r.case_id=n.case_id
 LEFT JOIN care_escalations a ON a.id=n.id AND a.case_id=n.case_id
 LEFT JOIN notification_intents i ON i.id=a.id
 WHERE (e.kind IN ('checkin','team_report') OR n.id IS NOT NULL)
 AND NOT EXISTS(SELECT 1 FROM case_erasure x WHERE x.case_id=e.case_id AND x.state='verified')
 )
 SELECT count(*) FILTER (WHERE kind='checkin') personal,
 count(*) FILTER (WHERE kind='team_report') shared,
 count(*) FILTER (WHERE correctActor IS NOT 1 OR version IS NOT 'acute-risk-v1' OR urgent IS NOT expectedUrgency
 OR kind NOT IN ('checkin','team_report') OR alerted IS NOT (kind='team_report')
 OR (kind='checkin' AND assignment IS NOT NULL)
 OR (kind='team_report' AND (assignment IS NULL OR intent IS NULL
 OR revision<>(SELECT count(*) FROM escalation_history h WHERE h.item=logs.id)
 OR EXISTS(SELECT 1 FROM escalation_history h WHERE h.item=logs.id AND h.revision NOT BETWEEN 1 AND logs.revision)
 OR NOT EXISTS(SELECT 1 FROM escalation_history h WHERE h.item=logs.id AND h.revision=1 AND h.state='open' AND h.actor=logs.actor)
 OR NOT EXISTS(SELECT 1 FROM escalation_history h WHERE h.item=logs.id AND h.revision=logs.revision AND h.state=logs.state AND h.actor IS logs.changed_by)
 ))) invalid FROM logs`);
  if (counts.invalid)
    throw new Error("Invalid restored check-in or handoff history");
  return { personal: counts.personal, shared: counts.shared };
}
