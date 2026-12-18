-- Apply after the public intake schema.sql. This DB is never publicly readable.
ALTER TABLE feedback_reports ADD COLUMN operator_category TEXT
  CHECK (operator_category IS NULL OR operator_category IN
    ('layout','interaction','navigation','writing','media','progression','performance','accessibility','other'));
ALTER TABLE feedback_reports ADD COLUMN operator_detail TEXT
  CHECK (operator_detail IS NULL OR length(operator_detail) BETWEEN 1 AND 24);
ALTER TABLE feedback_reports ADD COLUMN workflow_version INTEGER NOT NULL DEFAULT 0;
ALTER TABLE feedback_reports ADD COLUMN duplicate_of TEXT REFERENCES feedback_reports(id)
  CHECK (duplicate_of IS NULL OR duplicate_of <> id);
CREATE INDEX IF NOT EXISTS feedback_reports_admin_scope
  ON feedback_reports(status, page, scene, created_at DESC, id);
