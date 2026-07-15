-- カウント再同期スクリプト
-- トリガーが正常に機能しなかった場合や、手動でデータを操作した後に使用する
-- Supabase Dashboard の SQL Editor、または定期バッチ処理で実行する

-- reviews.likes_count を review_likes テーブルの実数に合わせる
UPDATE reviews r
SET likes_count = (
  SELECT COUNT(*)
  FROM review_likes l
  WHERE l.review_id = r.id
);

-- exhibitions.wishlist_count を wishlists テーブルの実数に合わせる
UPDATE exhibitions e
SET wishlist_count = (
  SELECT COUNT(*)
  FROM wishlists w
  WHERE w.exhibition_id = e.id
);
