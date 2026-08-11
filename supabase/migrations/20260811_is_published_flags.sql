-- ウェブページ掲載フラグを追加
-- FALSE の場合はウェブページのいかなる場所にも表示しない（初期値はすべて TRUE）

ALTER TABLE museums
  ADD COLUMN is_published BOOLEAN NOT NULL DEFAULT TRUE;

ALTER TABLE exhibitions
  ADD COLUMN is_published BOOLEAN NOT NULL DEFAULT TRUE;
