SELECT r.id,r.status,
 (SELECT COUNT(*) FROM case_refresh_items i WHERE i.refresh_id=r.id AND i.status='blocked') AS blocked_items,
 (SELECT COUNT(*) FROM case_refresh_items i WHERE i.refresh_id=r.id AND i.status='review_required') AS review_items,
 (SELECT COUNT(*) FROM case_refresh_items i WHERE i.refresh_id=r.id AND i.status IN ('planned','admitted','queued','running','retrying')) AS runnable_items,
 (SELECT COUNT(*) FROM case_refresh_items i JOIN llm_jobs j ON j.id=i.canonical_job_id WHERE i.refresh_id=r.id AND j.status IN ('queued','processing')) AS active_jobs
FROM case_refreshes r WHERE r.id='cb164c29-299d-4e29-ac18-9a6ecb7eee46';
