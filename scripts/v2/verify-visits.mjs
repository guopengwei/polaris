import { createHash } from "node:crypto";

// Recompute the patient's original command from the separate immutable
// copies. Keep revoked grants in the calculation, never in live access.
export async function verifyVisitShares(all) {
  const posts =
    await all(`SELECT e.id,e.kind,e.digest,e.actor=c.patient authorized,s.visit,s.task_count,
   p.body text,v.entry->>'kind' source,
   (SELECT json_group_array(grant_id) FROM circle_audience a WHERE a.post=e.id) audience
 FROM care_events e JOIN care_cases c ON c.id=e.case_id
 LEFT JOIN visit_shares s ON s.post=e.id AND s.case_id=e.case_id
 LEFT JOIN circle_updates p ON p.id=s.post AND p.parent IS NULL
 LEFT JOIN plan_entries v ON v.id=s.visit AND v.case_id=s.case_id
 WHERE (e.kind='shareVisit' OR s.post IS NOT NULL) AND NOT EXISTS(
  SELECT 1 FROM case_erasure x WHERE x.case_id=e.case_id AND x.state='verified')`);
  const tasks = await all(`SELECT v.post,v.position,t.body text,
 (SELECT json_group_array(grant_id) FROM task_audience a WHERE a.task=t.id) audience
 FROM visit_tasks v JOIN care_tasks t ON t.id=v.task AND t.case_id=v.case_id
 JOIN care_events parent ON parent.id=v.post
 JOIN care_events e ON e.id=v.task AND e.kind='task' AND e.actor=parent.actor AND e.digest=parent.digest
 ORDER BY v.post,v.position`);
  const copy = (row) => ({
    text: row.text,
    recipients: JSON.parse(row.audience).sort(),
  });
  const byPost = Map.groupBy(tasks, (task) => task.post);
  let count = 0;
  for (const post of posts) {
    const children = byPost.get(post.id) ?? [];
    const input = {
      kind: "shareVisit",
      visit: post.visit,
      reviewed: true,
      ...copy(post),
      tasks: children.map(copy),
    };
    const digest = createHash("sha256")
      .update(JSON.stringify(input))
      .digest("hex");
    if (
      post.kind !== "shareVisit" ||
      !post.authorized ||
      post.source !== "visit" ||
      post.task_count !== children.length ||
      children.some((task, i) => task.position !== i) ||
      digest !== post.digest
    )
      throw new Error("Visit sharing verification failed");
    count += children.length;
  }
  if (count !== tasks.length) throw new Error("Unexpected visit tasks");
  return { summaries: posts.length, tasks: count };
}
