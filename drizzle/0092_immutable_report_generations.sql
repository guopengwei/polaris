-- Input identity is a cache lookup, never the identity of a published generation.
DROP INDEX IF EXISTS guideline_analysis_unique;
CREATE INDEX guideline_analysis_input_lookup ON guideline_analysis_runs(patient_id,guideline_id,context_hash,language,audience,prompt_version,schema_version);
DROP INDEX IF EXISTS second_opinion_unique;
CREATE INDEX second_opinion_input_lookup ON second_opinion_reports(patient_id,guideline_id,context_hash,question_hash,language,prompt_version,schema_version);
