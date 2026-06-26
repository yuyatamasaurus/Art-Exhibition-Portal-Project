-- =====================
-- Row Level Security（RLS）ポリシー
-- =====================

-- RLS有効化
ALTER TABLE museums ENABLE ROW LEVEL SECURITY;
ALTER TABLE exhibitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE visits ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE wishlists ENABLE ROW LEVEL SECURITY;
ALTER TABLE review_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE exhibition_tags ENABLE ROW LEVEL SECURITY;

-- museums: 全員が読める、管理者のみ書ける
CREATE POLICY "museums_select_all" ON museums FOR SELECT USING (true);

-- exhibitions: 全員が読める、管理者のみ書ける
CREATE POLICY "exhibitions_select_all" ON exhibitions FOR SELECT USING (true);

-- profiles: 全員が読める、本人のみ更新可
CREATE POLICY "profiles_select_all" ON profiles FOR SELECT USING (true);
CREATE POLICY "profiles_insert_own" ON profiles FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "profiles_update_own" ON profiles FOR UPDATE USING (auth.uid() = id);

-- visits: 本人のみ読み書き
CREATE POLICY "visits_select_own" ON visits FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "visits_insert_own" ON visits FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "visits_update_own" ON visits FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "visits_delete_own" ON visits FOR DELETE USING (auth.uid() = user_id);

-- reviews: 全員が読める、本人のみ書ける
CREATE POLICY "reviews_select_all" ON reviews FOR SELECT USING (true);
CREATE POLICY "reviews_insert_own" ON reviews FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "reviews_update_own" ON reviews FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "reviews_delete_own" ON reviews FOR DELETE USING (auth.uid() = user_id);

-- wishlists: 本人のみ
CREATE POLICY "wishlists_select_own" ON wishlists FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "wishlists_insert_own" ON wishlists FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "wishlists_delete_own" ON wishlists FOR DELETE USING (auth.uid() = user_id);

-- review_likes: 全員が読める、本人のみ書ける
CREATE POLICY "review_likes_select_all" ON review_likes FOR SELECT USING (true);
CREATE POLICY "review_likes_insert_own" ON review_likes FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "review_likes_delete_own" ON review_likes FOR DELETE USING (auth.uid() = user_id);

-- tags / exhibition_tags: 全員が読める
CREATE POLICY "tags_select_all" ON tags FOR SELECT USING (true);
CREATE POLICY "exhibition_tags_select_all" ON exhibition_tags FOR SELECT USING (true);

-- =====================
-- 口コミいいね数の自動同期（likes_count）
-- =====================
CREATE OR REPLACE FUNCTION sync_review_likes_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE reviews SET likes_count = likes_count + 1 WHERE id = NEW.review_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE reviews SET likes_count = likes_count - 1 WHERE id = OLD.review_id;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER trg_sync_review_likes_count
AFTER INSERT OR DELETE ON review_likes
FOR EACH ROW EXECUTE FUNCTION sync_review_likes_count();

-- =====================
-- 展覧会ステータスの自動更新（毎日実行想定）
-- =====================
CREATE OR REPLACE FUNCTION refresh_exhibition_status()
RETURNS void AS $$
BEGIN
  UPDATE exhibitions
  SET status = CASE
    WHEN start_date > CURRENT_DATE THEN 'upcoming'
    WHEN end_date < CURRENT_DATE THEN 'ended'
    ELSE 'ongoing'
  END;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
