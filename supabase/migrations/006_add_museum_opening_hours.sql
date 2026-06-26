-- museums テーブルに営業時間カラムを追加
ALTER TABLE museums ADD COLUMN IF NOT EXISTS opening_hours TEXT;
