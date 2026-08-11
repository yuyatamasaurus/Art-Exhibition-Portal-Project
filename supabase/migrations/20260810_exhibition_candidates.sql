-- ① museums テーブルに展覧会一覧URLカラムを追加
ALTER TABLE museums
  ADD COLUMN IF NOT EXISTS exhibitions_url TEXT DEFAULT NULL;

COMMENT ON COLUMN museums.exhibitions_url IS
  '美術館の展覧会一覧ページのURL（例: https://museum.example.com/exhibitions/）';

-- ② exhibition_candidates（展覧会候補）テーブルを作成
CREATE TABLE IF NOT EXISTS exhibition_candidates (
  id               UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  museum_id        UUID NOT NULL REFERENCES museums(id) ON DELETE CASCADE,

  -- 抽出した展覧会データ
  title            TEXT NOT NULL,
  title_sub        TEXT,
  description      TEXT,
  start_date       DATE,
  end_date         DATE,
  admission_info   TEXT,
  official_url     TEXT,
  poster_image_url TEXT,

  -- 収集の根拠情報（後から検証できるように保存）
  source_url       TEXT NOT NULL,
  raw_snapshot     TEXT,         -- ページから取得した生テキスト（先頭3000文字）
  fetched_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  confidence       TEXT NOT NULL DEFAULT 'low'
                     CHECK (confidence IN ('high', 'low')),
                     -- 'high': JSON-LD Event 由来（信頼度高・ワンクリック承認推奨）
                     -- 'low' : AI（Haiku）抽出（内容確認推奨）

  -- 承認ステータス
  status           TEXT NOT NULL DEFAULT 'pending'
                     CHECK (status IN ('pending', 'approved', 'rejected')),
  reviewed_at      TIMESTAMPTZ,
  reviewed_by      UUID REFERENCES profiles(id),

  -- 既存展覧会との重複チェック結果
  duplicate_of     UUID REFERENCES exhibitions(id),

  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 検索用インデックス
CREATE INDEX IF NOT EXISTS idx_exhibition_candidates_museum_id
  ON exhibition_candidates(museum_id);
CREATE INDEX IF NOT EXISTS idx_exhibition_candidates_status
  ON exhibition_candidates(status);
CREATE INDEX IF NOT EXISTS idx_exhibition_candidates_source_url
  ON exhibition_candidates(source_url);

-- RLS設定（管理者のみアクセス可）
ALTER TABLE exhibition_candidates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "admin_all_exhibition_candidates"
  ON exhibition_candidates FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM profiles
      WHERE profiles.id = auth.uid()
        AND profiles.role = 'admin'
    )
  );
