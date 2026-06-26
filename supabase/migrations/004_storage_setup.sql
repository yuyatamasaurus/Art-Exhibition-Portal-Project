-- exhibition-images ストレージバケット作成とRLS設定
-- Supabase SQL Editor で実行してください

-- バケット作成（公開・最大5MB・画像のみ）
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'exhibition-images',
  'exhibition-images',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

-- 認証済みユーザーはアップロード可
CREATE POLICY "Authenticated users can upload exhibition images"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (bucket_id = 'exhibition-images');

-- 全員が閲覧可
CREATE POLICY "Public can read exhibition images"
ON storage.objects FOR SELECT TO public
USING (bucket_id = 'exhibition-images');

-- 認証済みユーザーは削除可
CREATE POLICY "Authenticated users can delete exhibition images"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'exhibition-images');
