-- Add progress tracking columns for long-running LLM tasks

-- Deep Search Reports: Add current round tracking
ALTER TABLE deep_search_reports ADD COLUMN current_round INTEGER DEFAULT 0 NOT NULL;

-- Document Processing Jobs: Add current stage tracking
ALTER TABLE document_processing_jobs ADD COLUMN current_stage TEXT DEFAULT 'queued' CHECK(current_stage IN ('queued', 'content_ingestion', 'gemini_extraction', 'structured_extraction', 'entity_persistence', 'completed'));

-- Guideline Analysis Runs: Add current stage tracking
ALTER TABLE guideline_analysis_runs ADD COLUMN current_stage TEXT DEFAULT 'initializing' CHECK(current_stage IN ('initializing', 'loading_context', 'analyzing_compliance', 'completed'));

-- Second Opinion Reports: Add current stage tracking
ALTER TABLE second_opinion_reports ADD COLUMN current_stage TEXT DEFAULT 'initializing' CHECK(current_stage IN ('initializing', 'loading_analysis', 'generating_opinion', 'completed'));

-- Deep Research Requests: Add round tracking (for future use)
ALTER TABLE deep_research_requests ADD COLUMN current_round INTEGER DEFAULT 0 NOT NULL;
ALTER TABLE deep_research_requests ADD COLUMN total_rounds INTEGER DEFAULT 3 NOT NULL;
