-- visits / wishlists / reviews の user_id FK を
-- profiles(id) → auth.users(id) に変更する
--
-- 理由: profilesレコードがなくても認証済みユーザーが行動できるようにする。
-- プロフィール未設定でも「行った」「行きたい」「口コミ」は許可し、
-- 表示時にプロフィールがなければデフォルト表示にフォールバックする。

-- visits
ALTER TABLE visits DROP CONSTRAINT IF EXISTS visits_user_id_fkey;
ALTER TABLE visits
  ADD CONSTRAINT visits_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- wishlists
ALTER TABLE wishlists DROP CONSTRAINT IF EXISTS wishlists_user_id_fkey;
ALTER TABLE wishlists
  ADD CONSTRAINT wishlists_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- reviews
ALTER TABLE reviews DROP CONSTRAINT IF EXISTS reviews_user_id_fkey;
ALTER TABLE reviews
  ADD CONSTRAINT reviews_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;

-- review_likes
ALTER TABLE review_likes DROP CONSTRAINT IF EXISTS review_likes_user_id_fkey;
ALTER TABLE review_likes
  ADD CONSTRAINT review_likes_user_id_fkey
  FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;
