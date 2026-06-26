-- =====================
-- 009: auth.users INSERT 時に profiles を自動作成するトリガー
-- =====================
--
-- 背景:
--   登録フローでは supabase.auth.signUp() に options.data = { username, display_name }
--   を渡し、auth.users.raw_user_meta_data に保存する。
--   メール確認前はセッションがないため、アプリ側（callback route 等）から
--   RLS を通じて profiles を INSERT することができなかった。
--   本トリガーは SECURITY DEFINER で動作するため RLS を迂回して確実に作成できる。
--
-- 動作タイミング:
--   auth.users への INSERT 直後（= signUp() 呼び出し時）
--   ※メール確認前に profiles レコードが作成される（username は予約済み扱い）
--
-- 冪等性:
--   ON CONFLICT (id) DO NOTHING により、重複実行しても安全。
-- =====================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  -- username が設定されている場合のみ profiles を作成
  -- （OAuth 等で username が未設定のケースに対応するため）
  IF (NEW.raw_user_meta_data->>'username') IS NOT NULL
     AND (NEW.raw_user_meta_data->>'username') <> '' THEN
    INSERT INTO public.profiles (id, username, display_name)
    VALUES (
      NEW.id,
      NEW.raw_user_meta_data->>'username',
      NULLIF(NEW.raw_user_meta_data->>'display_name', '')
    )
    ON CONFLICT (id) DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- search_path を固定（セキュリティベストプラクティス）
ALTER FUNCTION public.handle_new_user() SET search_path = public;

-- auth.users への INSERT 後に実行
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
