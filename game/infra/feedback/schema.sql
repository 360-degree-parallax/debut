-- The only writer reachable by the browser is the allowlisted intake Worker.
-- Bind this D1 database privately to the intake and the separately protected admin Worker.
CREATE TABLE IF NOT EXISTS feedback_reports (
  id TEXT PRIMARY KEY NOT NULL,
  created_at INTEGER NOT NULL,
  body TEXT NOT NULL CHECK(length(body) BETWEEN 1 AND 1000),
  category TEXT NOT NULL CHECK(category IN ('layout','interaction','navigation','writing','media','progression','performance','accessibility','other')),
  page TEXT NOT NULL,
  scene TEXT,
  model TEXT CHECK(model IS NULL OR length(model) BETWEEN 1 AND 64),
  model_source TEXT NOT NULL CHECK(model_source IN ('browser','manual','unavailable')),
  screen_width INTEGER NOT NULL,
  screen_height INTEGER NOT NULL,
  viewport_width INTEGER NOT NULL,
  viewport_height INTEGER NOT NULL,
  game_width INTEGER NOT NULL,
  game_height INTEGER NOT NULL,
  orientation TEXT NOT NULL CHECK(orientation IN ('landscape','portrait')),
  dpr REAL NOT NULL CHECK(dpr BETWEEN .25 AND 16),
  build TEXT,
  status TEXT NOT NULL DEFAULT 'unresolved' CHECK(status IN ('unresolved','triaged','in_progress','retest','fixed','duplicate','not_reproducible')),
  resolved_at INTEGER,
  CHECK ((status IN ('unresolved','triaged','in_progress','retest') AND resolved_at IS NULL)
      OR (status IN ('fixed','duplicate','not_reproducible') AND resolved_at IS NOT NULL)),
  CHECK ((model_source='unavailable' AND model IS NULL) OR (model_source<>'unavailable' AND model IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS feedback_created ON feedback_reports(created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS feedback_status_created ON feedback_reports(status, created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS feedback_category_created ON feedback_reports(category, created_at DESC, id DESC);
