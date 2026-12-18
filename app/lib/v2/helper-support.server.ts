// Use the same current readership as live refresh. Only the sender receives
// the original audience. A recipient never gets another recipient's name.
export async function readHelperSupport(
  db: D1Database,
  caseId: string,
  grant: string,
) {
  const choice = await db
    .prepare(
      "SELECT id,enabled FROM support_choices WHERE case_id=? AND grant_id=? ORDER BY rowid DESC LIMIT 1",
    )
    .bind(caseId, grant)
    .first<{ id: string; enabled: number }>();
  const helpers = (
    await db
      .prepare(
        "SELECT id,name FROM available_helpers WHERE case_id=? AND grant_id<>? ORDER BY name,id",
      )
      .bind(caseId, grant)
      .all<{ id: string; name: string }>()
  ).results;
  const requests = (
    await db
      .prepare(`SELECT r.id,u.name author,r.body text,e.recorded,
 CASE WHEN r.grant_id=v.grant_id THEN (SELECT json_group_array(name) FROM (
 SELECT m.name FROM helper_audience a JOIN support_choices c ON a.choice=c.id
 JOIN care_grants g ON g.id=c.grant_id JOIN user m ON m.id=g.member WHERE a.request=r.id ORDER BY m.name,c.id)) END recipients
 FROM helper_readers v JOIN helper_requests r ON r.id=v.id AND r.case_id=v.case_id
 JOIN care_events e ON e.id=r.id JOIN user u ON u.id=e.actor
 WHERE v.case_id=? AND v.grant_id=? ORDER BY r.rowid DESC`)
      .bind(caseId, grant)
      .all<{
        id: string;
        author: string;
        text: string;
        recorded: number;
        recipients: string | null;
      }>()
  ).results;
  return {
    choice,
    helpers,
    requests: requests.map((row) => ({
      ...row,
      recipients: row.recipients
        ? (JSON.parse(row.recipients) as string[])
        : null,
    })),
  };
}
