ALTER TABLE feedback_reports ADD COLUMN screenshot TEXT CHECK (screenshot IS NULL OR length(screenshot) <= 262144);
