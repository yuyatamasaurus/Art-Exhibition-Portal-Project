# アートめぐり — 開発者向けドキュメント

美術展覧会の発見・訪問記録・口コミ共有 Web アプリ。

---

## アプリ概要

**ターゲットユーザー:** 美術展巡りが好きな人

**主な機能:**
- 全国の美術展覧会をキーワード・都道府県で検索
- 地図で美術館の位置と開催中の展覧会を確認
- 「行った」を記録し、入場状況・混雑度などを評価
- 口コミ（タグ・感想）を投稿・共有・いいね
- 「行きたい」リストへの登録
- マイページで訪問履歴の確認・プロフィール編集
- 美術館をフォローして新着展覧会をまとめて確認
- AI（Tavily + Claude）による編集部コメント自動生成（管理者機能）
- ユーザー公開プロフィールページ（`/users/[username]`）

---

## 技術スタック

| 技術 | バージョン |
|------|----------|
| Next.js (App Router) | 16.2.9 |
| React | 19.2.4 |
| TypeScript | 5.x |
| Tailwind CSS | 4.x |
| Supabase (PostgreSQL + Auth + Storage) | — |
| Google Maps JS API + Places API | — |

---

## ローカル環境の起動手順

### 前提

- Node.js 20.9 以上（Next.js 16 の要件）
- Supabase プロジェクト（無料プランで可）
- Google Cloud プロジェクト（Maps JS API / Places API / Geocoding API を有効化）

### 1. リポジトリをクローン

```bash
git clone <repository-url>
cd art-exhibition-portal
npm install
```

### 2. 環境変数を設定

`.env.local` をプロジェクトルートに作成：

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...
GOOGLE_MAPS_API_KEY=AIza...
NEXT_PUBLIC_APP_URL=http://localhost:3000
ANTHROPIC_API_KEY=sk-ant-...
TAVILY_API_KEY=tvly-...
```

取得先:
- Supabase: プロジェクトの **Settings > API**
- Google: **Cloud Console > 認証情報**
- Anthropic: **console.anthropic.com > API Keys**
- Tavily: **app.tavily.com > API Keys**

### 3. Supabase DB のセットアップ

Supabase ダッシュボードの **SQL Editor** で `supabase/migrations/` 内の SQL を番号順に実行：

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

続いて `supabase/seed/seed_tags.sql` でタグのシードデータ（20件）を投入。

> **注意:** `supabase/seed/seed_sample_data.sql`（サンプル美術館・展覧会）は削除済みの `exhibitions.status` カラムに INSERT するため、`008_cleanup.sql` 適用後のスキーマではそのまま実行するとエラーになる。使う場合は `status` を含む列指定・値を削除してから実行すること。

### 4. 開発サーバー起動

```bash
npm run dev
```

`http://localhost:3000` でアクセス可能。

---

## 環境変数一覧

| 変数名 | 公開範囲 | 説明 |
|--------|---------|------|
| `NEXT_PUBLIC_SUPABASE_URL` | クライアント公開 | Supabase プロジェクトの URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | クライアント公開 | 読み取り用 API キー |
| `SUPABASE_SERVICE_ROLE_KEY` | サーバー限定（秘密） | スクリプト実行・RLS バイパス用 |
| `GOOGLE_MAPS_API_KEY` | サーバー経由 | 地図表示・施設情報取得 |
| `NEXT_PUBLIC_APP_URL` | クライアント公開 | OGP・シェアリンク生成に使用するベース URL |
| `ANTHROPIC_API_KEY` | サーバー限定（秘密） | AI編集部コメント生成（Claude API） |
| `TAVILY_API_KEY` | サーバー限定（秘密） | AI編集部コメント生成用 Web 検索 |

---

## 関連ドキュメント

| ドキュメント | 内容 |
|------------|------|
| [FEATURE_SPEC.md](./FEATURE_SPEC.md) | 機能要件一覧・ビジネスルール |
| [DATABASE.md](./DATABASE.md) | テーブル定義・ER図・RLS・トリガー |
| [ARCHITECTURE.md](./ARCHITECTURE.md) | システム構成・設計方針・コンポーネント階層 |
| [DEVELOPMENT_GUIDE.md](./DEVELOPMENT_GUIDE.md) | コーディング規約・スクリプト・トラブルシューティング |

---

## よく使うコマンド

```bash
npm run dev          # 開発サーバー起動
npx tsc --noEmit     # 型チェック
npm run build        # 本番ビルド
npm run lint         # ESLint
```
