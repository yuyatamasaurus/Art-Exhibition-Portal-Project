-- museum_follows: ユーザーが美術館をフォローする中間テーブル
CREATE TABLE museum_follows (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id    UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  museum_id  UUID NOT NULL REFERENCES museums(id)   ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(user_id, museum_id)
);

ALTER TABLE museum_follows ENABLE ROW LEVEL SECURITY;

-- ログイン済みユーザーが自分のフォローのみ読み書き・削除可能
CREATE POLICY "own follows select" ON museum_follows
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "own follows insert" ON museum_follows
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "own follows delete" ON museum_follows
  FOR DELETE USING (auth.uid() = user_id);
