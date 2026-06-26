-- 管理者用の書き込みRLSポリシー追加
-- exhibitions / museums / exhibition_tags / tags への INSERT・UPDATE・DELETE を
-- 認証済みユーザー（＝管理者）に許可する

-- exhibitions
CREATE POLICY "exhibitions_insert_auth" ON exhibitions
  FOR INSERT TO authenticated
  WITH CHECK (true);

CREATE POLICY "exhibitions_update_auth" ON exhibitions
  FOR UPDATE TO authenticated
  USING (true);

CREATE POLICY "exhibitions_delete_auth" ON exhibitions
  FOR DELETE TO authenticated
  USING (true);

-- museums
CREATE POLICY "museums_insert_auth" ON museums
  FOR INSERT TO authenticated
  WITH CHECK (true);

CREATE POLICY "museums_update_auth" ON museums
  FOR UPDATE TO authenticated
  USING (true);

CREATE POLICY "museums_delete_auth" ON museums
  FOR DELETE TO authenticated
  USING (true);

-- exhibition_tags
CREATE POLICY "exhibition_tags_insert_auth" ON exhibition_tags
  FOR INSERT TO authenticated
  WITH CHECK (true);

CREATE POLICY "exhibition_tags_delete_auth" ON exhibition_tags
  FOR DELETE TO authenticated
  USING (true);

-- tags
CREATE POLICY "tags_insert_auth" ON tags
  FOR INSERT TO authenticated
  WITH CHECK (true);

CREATE POLICY "tags_update_auth" ON tags
  FOR UPDATE TO authenticated
  USING (true);

CREATE POLICY "tags_delete_auth" ON tags
  FOR DELETE TO authenticated
  USING (true);
