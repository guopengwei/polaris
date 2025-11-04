CREATE TABLE IF NOT EXISTS document_annotations (
    id TEXT PRIMARY KEY,
    document_id TEXT NOT NULL,
    patient_id TEXT NOT NULL,
    author_id TEXT,
    excerpt TEXT,
    body TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE,
    FOREIGN KEY (patient_id) REFERENCES user(id) ON DELETE CASCADE,
    FOREIGN KEY (author_id) REFERENCES user(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS document_annotations_document_idx
  ON document_annotations(document_id);

CREATE INDEX IF NOT EXISTS document_annotations_patient_idx
  ON document_annotations(patient_id);
