-- profiles テーブルに role カラムを追加
-- 既存ユーザーはデフォルト 'user'、管理者は手動で 'admin' に更新する
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'user'
    CHECK (role IN ('user', 'admin'));

-- ============================================================
-- 005_admin_write_policies.sql で作成した全員許可ポリシーを削除
-- ============================================================
DROP POLICY IF EXISTS "exhibitions_insert_auth"   ON exhibitions;
DROP POLICY IF EXISTS "exhibitions_update_auth"   ON exhibitions;
DROP POLICY IF EXISTS "exhibitions_delete_auth"   ON exhibitions;
DROP POLICY IF EXISTS "museums_insert_auth"       ON museums;
DROP POLICY IF EXISTS "museums_update_auth"       ON museums;
DROP POLICY IF EXISTS "museums_delete_auth"       ON museums;
DROP POLICY IF EXISTS "exhibition_tags_insert_auth" ON exhibition_tags;
DROP POLICY IF EXISTS "exhibition_tags_delete_auth" ON exhibition_tags;
DROP POLICY IF EXISTS "tags_insert_auth"          ON tags;
DROP POLICY IF EXISTS "tags_update_auth"          ON tags;
DROP POLICY IF EXISTS "tags_delete_auth"          ON tags;

-- ============================================================
-- 管理者専用の書き込みポリシーを再作成
-- ============================================================

-- ヘルパー: 現在のユーザーが admin かどうか
-- (SECURITY DEFINER 関数を使って RLS 内から profiles を参照)
CREATE OR REPLACE FUNCTION is_admin()
  RETURNS boolean
  LANGUAGE sql
  STABLE
  SECURITY DEFINER
  SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

-- exhibitions
CREATE POLICY "exhibitions_insert_admin" ON exhibitions
  FOR INSERT TO authenticated
  WITH CHECK (is_admin());

CREATE POLICY "exhibitions_update_admin" ON exhibitions
  FOR UPDATE TO authenticated
  USING (is_admin());

CREATE POLICY "exhibitions_delete_admin" ON exhibitions
  FOR DELETE TO authenticated
  USING (is_admin());

-- museums
CREATE POLICY "museums_insert_admin" ON museums
  FOR INSERT TO authenticated
  WITH CHECK (is_admin());

CREATE POLICY "museums_update_admin" ON museums
  FOR UPDATE TO authenticated
  USING (is_admin());

CREATE POLICY "museums_delete_admin" ON museums
  FOR DELETE TO authenticated
  USING (is_admin());

-- exhibition_tags
CREATE POLICY "exhibition_tags_insert_admin" ON exhibition_tags
  FOR INSERT TO authenticated
  WITH CHECK (is_admin());

CREATE POLICY "exhibition_tags_delete_admin" ON exhibition_tags
  FOR DELETE TO authenticated
  USING (is_admin());

-- tags
CREATE POLICY "tags_insert_admin" ON tags
  FOR INSERT TO authenticated
  WITH CHECK (is_admin());

CREATE POLICY "tags_update_admin" ON tags
  FOR UPDATE TO authenticated
  USING (is_admin());

CREATE POLICY "tags_delete_admin" ON tags
  FOR DELETE TO authenticated
  USING (is_admin());
