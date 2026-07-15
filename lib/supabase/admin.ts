import { createClient } from "@supabase/supabase-js"
import type { Database } from "@/types/supabase"

// サービスロールキーを使い RLS をバイパスする管理者クライアント。
// 公開プロフィールページ等、認証不要な読み取り専用処理にのみ使用する。
// 絶対にクライアントサイドコードやブラウザに露出させないこと。
export function createAdminClient() {
  return createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } }
  )
}
