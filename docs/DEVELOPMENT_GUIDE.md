# 開発ガイド — アートめぐり

## コマンドチートシート

```bash
# 開発サーバー起動
npm run dev

# 本番ビルド
npm run build

# 本番サーバー起動（ビルド後）
npm run start

# TypeScript 型チェック
npx tsc --noEmit

# ESLint
npm run lint
```

---

## 環境変数

`.env.local` をプロジェクトルートに作成する（`.env.local` は `.gitignore` 対象）。

```env
# Supabase プロジェクトの「Settings > API」から取得
NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...（公開キー）

# Supabase プロジェクトの「Settings > API > service_role」から取得（秘密。公開厳禁）
SUPABASE_SERVICE_ROLE_KEY=eyJ...（サービスロールキー）

# Google Cloud Console から取得
# 有効にすべき API: Maps JavaScript API / Places API / Geocoding API
GOOGLE_MAPS_API_KEY=AIza...

# アプリのベース URL（OGP・シェアリンク生成用）
NEXT_PUBLIC_APP_URL=http://localhost:3000

# AI編集部コメント生成（console.anthropic.com から取得）
ANTHROPIC_API_KEY=sk-ant-...

# AI編集部コメント用 Web 検索（app.tavily.com から取得）
TAVILY_API_KEY=tvly-...
```

| 変数名 | 公開 | 用途 |
|--------|------|------|
| `NEXT_PUBLIC_SUPABASE_URL` | クライアント公開 | Supabase エンドポイント |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | クライアント公開 | 読み取り用 Anon キー |
| `SUPABASE_SERVICE_ROLE_KEY` | サーバー限定 | スクリプト実行・RLS バイパス（`lib/supabase/admin.ts`） |
| `GOOGLE_MAPS_API_KEY` | サーバー限定 | Maps 表示・Places API |
| `NEXT_PUBLIC_APP_URL` | クライアント公開 | OGP・SNSシェアリンクのベース URL |
| `ANTHROPIC_API_KEY` | サーバー限定 | AI編集部コメント生成（Claude API） |
| `TAVILY_API_KEY` | サーバー限定 | AI生成用 Web 検索 |

> `GOOGLE_MAPS_API_KEY` は `app/api/places/route.ts`（サーバー側プロキシ）と、`app/museums/[id]/page.tsx`・`app/museums/map/page.tsx`（サーバーコンポーネントで読み取り、`MuseumMapView` に props として渡す）で使用。地図描画はクライアント側で行われるため、キーは実質クライアントに送信される。本番環境では必ず HTTP リファラー制限を設定すること。

---

## Supabase プロジェクトのセットアップ

新しい Supabase プロジェクトにマイグレーションを適用する手順：

### 1. Supabase CLI を使う場合（推奨）

```bash
# Supabase CLI インストール
npm install -g supabase

# ログイン
supabase login

# マイグレーション適用（リモートプロジェクトに対して）
supabase db push --db-url "postgresql://postgres:[password]@[host]:5432/postgres"
```

### 2. Supabase ダッシュボードから手動実行する場合

`supabase/migrations/` 内の SQL ファイルを番号順に Supabase の「SQL Editor」で貼り付けて実行する。

```
001_initial_schema.sql
002_rls_policies.sql
003_fix_user_id_fk.sql
004_storage_setup.sql
005_admin_write_policies.sql
006_add_museum_opening_hours.sql
007_wishlist_count.sql
008_cleanup.sql
009_profile_trigger.sql
010_fk_to_profiles.sql
011_admin_role.sql
012_add_profile_prefecture.sql
20260714_museum_follows.sql
20260715_add_ai_editorial.sql
```

### 3. シードデータ

```bash
# タグのシードデータを適用
# supabase/seed/seed_tags.sql を SQL Editor で実行
```

---

## コーディング規約・パターン

### Server Component vs Client Component の使い分け

| 判断基準 | Server Component | Client Component |
|---------|-----------------|-----------------|
| `useState` / `useEffect` が必要 | ❌ | ✅ |
| ユーザーインタラクション（クリック等） | ❌ | ✅ |
| DB へのアクセス | ✅（直接 Supabase） | ❌（Server Action 経由） |
| 認証情報の確認 | ✅（`supabase.auth.getUser()`） | ✅（ただし Server Action 経由推奨） |
| Google Maps など動的 JS | ❌ | ✅ |

ファイル先頭の `"use client"` ディレクティブがあれば Client Component。なければ Server Component。

### DB 操作は Server Action 経由で行う

```typescript
// NG: Client Component から直接 INSERT
const supabase = createClient() // lib/supabase/client.ts
await supabase.from("reviews").insert({ ... }) // RLS が意図通り動かない場合あり

// OK: Server Action を呼ぶ
import { submitReviewAction } from "@/app/exhibitions/[id]/actions"
await submitReviewAction(exhibitionId, input)
```

理由: クライアント側 Supabase クライアントと Cookie ベースのセッション認証の相性問題（RLS が Anon ユーザーとして評価される場合がある）。

### Server Action の書き方

```typescript
// app/exhibitions/[id]/actions.ts
"use server"

import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"

export async function myAction(arg: string): Promise<{ data?: ...; error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: "ログインが必要です" }

  const { error } = await supabase.from("...").insert({ ... })
  if (error) return { error: error.message }

  revalidatePath("/exhibitions/...")  // キャッシュ無効化

  return { data: ... }
}
```

### ステータスの計算

`exhibitions.status` カラムは DB から削除済みで参照しない。常に日付から計算する。計算ロジックは `lib/exhibitions.ts` の `computeStatus()` に集約されているので、各ページ・コンポーネントはこれを使う（ロジックを再実装しない）。

```typescript
import { computeStatus } from "@/lib/exhibitions"

const today = new Date().toISOString().split("T")[0]
const status: ExhibitionStatus = computeStatus(exhibition.start_date, exhibition.end_date, today)
```

### 型の使い分け

```typescript
import type { Exhibition, Review, Visit } from "@/types/database"
// → ページ・コンポーネント内で使用（joined フィールドあり）

// Supabase クライアントの型推論は types/supabase.ts の Database 型から自動取得
// DB スキーマ変更時は types/supabase.ts も更新が必要
```

### Supabase クライアントの使い分け

| クライアント | ファイル | 用途 |
|------------|---------|------|
| `createClient()` | `lib/supabase/server.ts` | Server Component・Server Action（Cookie 認証、RLS あり） |
| `createClient()` | `lib/supabase/client.ts` | Client Component（ブラウザ用、Anon キー） |
| `createAdminClient()` | `lib/supabase/admin.ts` | サービスロールキーで RLS をバイパス。**サーバーサイドのみ使用可**。他ユーザーのデータ読み取り（`/users/[username]`）や AI 生成 API で使用 |

`createAdminClient()` はブラウザに公開しないこと（`SUPABASE_SERVICE_ROLE_KEY` を使うため）。

---

### プロフィールの取得方法

`010_fk_to_profiles.sql` で `reviews.user_id → profiles(id)` FK は設定済みだが、**PostgREST の埋め込み JOIN（`profile:profiles(...)`）はこのプロジェクトでは解決されない**（`fetchReviews` のコメント参照）。そのため口コミ・プロフィール・自分のいいねを **3クエリに分けて手動マージ**する。トップページ（`app/page.tsx`）・展覧会詳細ページ・`fetchReviews()` のいずれも同方式。

```typescript
// app/exhibitions/[id]/actions.ts — fetchReviews()（JOIN は使わない）
const { data: rows } = await supabase
  .from("reviews").select("*")
  .eq("exhibition_id", exhibitionId)
  .order("created_at", { ascending: false })

const userIds = [...new Set(rows.map(r => r.user_id))]
const { data: profiles } = await supabase
  .from("profiles").select("id, username, display_name").in("id", userIds)
// profileMap でマージ → ログイン時は review_likes を引いて liked_by_me を付与
```

> 新たに reviews とプロフィールを結合する画面を作る場合も、埋め込み JOIN に頼らず上記の手動マージ方式に合わせること。

---

## 管理スクリプト (`scripts/`)

スクリプトは `tsx` で実行する（各スクリプト先頭のコメントにも `npx tsx ...` と記載）。`tsx` / `ts-node` は `package.json` に依存として宣言されていないため、`npx tsx` はオンデマンド取得で実行される。各スクリプトは `process.env` ではなく自前の `loadEnv()` で `.env.local` を直接読み込み、`SUPABASE_SERVICE_ROLE_KEY` が必要（RLS をバイパスするため）。

```bash
# 実行例
npx tsx scripts/seed-museums.ts
```

| ファイル | 用途 | 必要 API |
|---------|------|---------|
| `seed-museums.ts` | Google Places API で美術館を検索し、Supabase に一括インポート | Google Places API |
| `enrich-museum-details.ts` | 座標・電話番号・営業時間・外観写真が未取得の美術館データを補完 | Google Places API |
| `migrate-museum-images.ts` | 期限切れの Google Places 写真URL（`lh3.googleusercontent.com`）を Supabase Storage に転送保存し永続URLに差し替え | Google Places API |
| `fix-missing-coordinates.ts` | 座標（緯度・経度）が NULL の美術館の座標を Geocoding API で補完 | Google Geocoding API |
| `fix-museum-address.ts` | 住所のパース・正規化（都道府県と番地の分離等） | — |
| `fix-museum-prefecture.ts` | `prefecture` カラムの表記を統一（「東京都」→「東京都」など正規化） | — |
| `export-museum-descriptions.ts` | 美術館の説明文を CSV にエクスポート | — |
| `import-museum-descriptions.ts` | CSV から美術館の説明文を一括インポート | — |

> `scripts/sync-counts.sql` は `wishlist_count` / `likes_count` を実データから再集計する補正用 SQL（SQL Editor で実行）。

---

## Supabase ダッシュボードで確認すべき設定

### Table Editor

- 各テーブルのデータ確認・手動編集
- `exhibitions` の `wishlist_count` が正しく同期されているか確認

### Authentication > Users

- 登録済みユーザー一覧
- `profiles` テーブルにレコードが存在するか確認（登録フローで自動作成）

### Storage > exhibition-images / avatars

- `exhibition-images`: 展覧会ポスター・美術館外観画像のアップロード状況とバケットポリシー（`004_storage_setup.sql` で作成）
- `avatars`: プロフィールのアバター画像（`ProfileSection` からアップロード）。マイグレーション外で作成されているため、新規プロジェクトでは手動作成が必要

### SQL Editor

- マイグレーションの手動実行
- カウントずれの補正（`scripts/sync-counts.sql`）

> **補足:** かつて存在した `refresh_exhibition_status()` 関数は `008_cleanup.sql` で `status` カラムごと削除済み。ステータスはアプリ側の日付計算で扱うため、この関数の実行は不要（存在しない）。

### Settings > API

- `NEXT_PUBLIC_SUPABASE_URL` と `NEXT_PUBLIC_SUPABASE_ANON_KEY` の確認
- `SUPABASE_SERVICE_ROLE_KEY` の確認（スクリプト実行時に必要）

---

## よくあるトラブルと対処法

### 口コミ投稿が「失敗しました」になる

1. ブラウザの DevTools > Network タブで `actions.ts` のレスポンスを確認
2. エラーメッセージが `"Could not find a relationship between 'reviews' and 'profiles'"` の場合 → `reviews.user_id` と `profiles.id` の FK が設定されているか確認
3. エラーが `"no unique constraint matching..."` の場合 → `UNIQUE(user_id, exhibition_id)` 制約が `reviews` テーブルに存在するか確認

### 展覧会ステータスが正しく表示されない

アプリ側は日付から動的計算しているため、通常は DB の `status` カラムに無関係。
もし意図しない動作なら、`app/exhibitions/page.tsx` のステータス計算ロジックを確認。

### マップが表示されない

1. `GOOGLE_MAPS_API_KEY` が正しく設定されているか確認
2. Google Cloud Console で「Maps JavaScript API」が有効か確認
3. API キーに HTTP リファラー制限がある場合は `localhost` を許可リストに追加

### 管理ページ（/admin）にアクセスできない

ログイン済みでも `/admin` にアクセスすると `/` にリダイレクトされる場合、`profiles.role` が `'admin'` でない。
Supabase ダッシュボードの **Table Editor > profiles** で対象ユーザーの `role` カラムを `admin` に手動変更する。

### 展覧会・美術館の登録で「RLS エラー」が出る

`011_admin_role.sql` で書き込みポリシーが admin 専用に変更された。`profiles.role = 'admin'` でないユーザーからの INSERT/UPDATE は拒否される。

### プロフィールが取得できない（「名無しユーザー」になる）

`profiles` テーブルにユーザーのレコードが存在しない可能性がある。
Supabase の Table Editor で `profiles` テーブルを確認。
新規登録フォームでプロフィールレコードが作成されているか確認する（`/register` の実装を参照）。
