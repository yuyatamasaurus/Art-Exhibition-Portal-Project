-- =====================
-- 008: 不要カラム削除・手動マイグレーションの正式化
-- =====================
--
-- このファイルは以下を正式なマイグレーションとして統合する:
-- 1. 過去に手動実行した reviews カラム追加・UNIQUE 制約
-- 2. 不要カラム（has_spoiler / visits.rating / exhibitions.status）の削除
--
-- ⚠ 各 ALTER は IF NOT EXISTS / IF EXISTS で冪等化済み。
--   すでに手動実行済みの環境でも安全に再実行できる。
-- =====================

-- ─────────────────────────────────────────────
-- 1. reviews テーブル: 追加カラムの正式化
--    （手動で実行済みの場合は IF NOT EXISTS でスキップ）
-- ─────────────────────────────────────────────
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS tags TEXT[];
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS visit_time TEXT;
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS entry_wait TEXT;
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS comfort TEXT;
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS is_holiday BOOLEAN;

-- ─────────────────────────────────────────────
-- 2. reviews テーブル: UNIQUE 制約の正式化
-- ─────────────────────────────────────────────
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'reviews_user_exhibition_unique'
      AND conrelid = 'reviews'::regclass
  ) THEN
    ALTER TABLE reviews ADD CONSTRAINT reviews_user_exhibition_unique UNIQUE (user_id, exhibition_id);
  END IF;
END;
$$;

-- ─────────────────────────────────────────────
-- 3. 不要カラムの削除
-- ─────────────────────────────────────────────

-- reviews.has_spoiler: UI では使用しないため削除
ALTER TABLE reviews DROP COLUMN IF EXISTS has_spoiler;

-- visits.rating: UI では使用しないため削除
ALTER TABLE visits DROP COLUMN IF EXISTS rating;

-- exhibitions.status: アプリ側は start_date/end_date から動的計算するため削除
--   ※ Supabase ダッシュボード上ですでに削除済みの場合は IF EXISTS でスキップされる
ALTER TABLE exhibitions DROP COLUMN IF EXISTS status;

-- exhibitions.status 用インデックスも削除
DROP INDEX IF EXISTS idx_exhibitions_status;

-- ─────────────────────────────────────────────
-- 4. refresh_exhibition_status 関数の削除
--    （status カラム削除に伴い不要）
-- ─────────────────────────────────────────────
DROP FUNCTION IF EXISTS refresh_exhibition_status();
