-- profilesにprefectureカラムを追加
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS prefecture TEXT;

-- トリガー関数を更新してprefectureも保存
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  IF (NEW.raw_user_meta_data->>'username') IS NOT NULL
     AND (NEW.raw_user_meta_data->>'username') <> '' THEN
    INSERT INTO public.profiles (id, username, display_name, prefecture)
    VALUES (
      NEW.id,
      NEW.raw_user_meta_data->>'username',
      NULLIF(NEW.raw_user_meta_data->>'display_name', ''),
      NULLIF(NEW.raw_user_meta_data->>'prefecture', '')
    )
    ON CONFLICT (id) DO NOTHING;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

ALTER FUNCTION public.handle_new_user() SET search_path = public;
