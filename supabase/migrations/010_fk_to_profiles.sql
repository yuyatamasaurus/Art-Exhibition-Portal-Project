-- =====================
-- 010: user_id FK を auth.users(id) → profiles(id) に変更
-- =====================
--
-- 背景:
--   003_fix_user_id_fk.sql で全テーブルの user_id FK を auth.users(id) に変更したが、
--   これにより reviews ↔ profiles 間に直接 FK がなく PostgREST JOIN が使えなかった。
--   009_profile_trigger.sql でユーザー登録時に profiles が確実に作成されるようになったため、
--   FK を profiles(id) に戻す。
--
-- 前提:
--   - auth.users の全レコードに対応する profiles レコードが存在すること
--   - 009_profile_trigger.sql 実行済みであること
--
-- 効果:
--   - reviews / visits / wishlists から profiles へ PostgREST JOIN が可能になる
--   - CASCADE 動作: profiles 削除 → 関連レコードも削除（profiles.id → auth.users(id) の
--     CASCADE により、auth.users 削除時も連鎖する）
-- =====================

-- reviews
ALTER TABLE reviews DROP CONSTRAINT IF EXISTS reviews_user_id_fkey;
ALTER TABLE reviews
  ADD CONSTRAINT reviews_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE;

-- visits
ALTER TABLE visits DROP CONSTRAINT IF EXISTS visits_user_id_fkey;
ALTER TABLE visits
  ADD CONSTRAINT visits_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE;

-- wishlists
ALTER TABLE wishlists DROP CONSTRAINT IF EXISTS wishlists_user_id_fkey;
ALTER TABLE wishlists
  ADD CONSTRAINT wishlists_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE;

-- review_likes
ALTER TABLE review_likes DROP CONSTRAINT IF EXISTS review_likes_user_id_fkey;
ALTER TABLE review_likes
  ADD CONSTRAINT review_likes_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES profiles(id) ON DELETE CASCADE;
