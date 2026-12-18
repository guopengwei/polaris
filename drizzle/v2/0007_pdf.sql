CREATE TABLE `artifact_pdfs` (
	`artifact` text PRIMARY KEY NOT NULL,
	`state` text NOT NULL,
	`object_key` text,
	`digest` text,
	FOREIGN KEY (`artifact`) REFERENCES `ai_artifacts`(`id`) ON UPDATE no action ON DELETE no action
);

--> statement-breakpoint
CREATE VIEW current_guides AS
 SELECT a.id,a.run,a.citations,r.case_id,r.payer,r.language FROM ai_artifacts a
 JOIN ai_runs r ON r.id=a.run JOIN care_cases c ON c.id=r.case_id AND c.patient=r.payer
 WHERE r.state='published' AND r.snapshot=(SELECT id FROM patient_snapshots WHERE case_id=r.case_id ORDER BY revision DESC LIMIT 1)
 AND NOT EXISTS(SELECT 1 FROM case_lifecycle WHERE case_id=r.case_id AND archived=1);
--> statement-breakpoint
CREATE TRIGGER prepare_pdf AFTER INSERT ON ai_artifacts
BEGIN
 INSERT INTO artifact_pdfs(artifact,state) VALUES(NEW.id,'pending');
END;
