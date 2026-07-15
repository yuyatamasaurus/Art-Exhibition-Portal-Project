-- ai_editorial: AI生成の編集部コメント（JSON）
-- ai_editorial_updated_at: 最終生成日時
ALTER TABLE exhibitions
  ADD COLUMN IF NOT EXISTS ai_editorial JSONB DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS ai_editorial_updated_at TIMESTAMPTZ DEFAULT NULL;

COMMENT ON COLUMN exhibitions.ai_editorial IS
  'AI生成の編集部コメント。{overview, highlights, artist_intro, generated_at, search_queries} の構造を持つJSONB。';
