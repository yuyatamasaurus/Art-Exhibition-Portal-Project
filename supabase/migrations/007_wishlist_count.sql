-- exhibitions テーブルに行きたい数カラムを追加してトリガーで同期する

ALTER TABLE exhibitions ADD COLUMN IF NOT EXISTS wishlist_count INTEGER DEFAULT 0 NOT NULL;

-- 既存データのバックフィル
UPDATE exhibitions e
SET wishlist_count = (SELECT COUNT(*) FROM wishlists w WHERE w.exhibition_id = e.id);

-- トリガー関数
CREATE OR REPLACE FUNCTION sync_exhibition_wishlist_count()
RETURNS TRIGGER AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE exhibitions SET wishlist_count = wishlist_count + 1 WHERE id = NEW.exhibition_id;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE exhibitions SET wishlist_count = GREATEST(wishlist_count - 1, 0) WHERE id = OLD.exhibition_id;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER trg_sync_exhibition_wishlist_count
AFTER INSERT OR DELETE ON wishlists
FOR EACH ROW EXECUTE FUNCTION sync_exhibition_wishlist_count();
