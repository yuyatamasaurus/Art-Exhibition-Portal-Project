# データベース設計 — アートめぐり

## 概要

Supabase (PostgreSQL) を使用。全テーブルで Row Level Security (RLS) を有効化。

---

## ER 図

```
auth.users (Supabase 管理)
    │
    ├─── profiles (1:1)
    │        │
    │        ├─── museum_follows ── museums
    │        │
    ├─── visits ──────────── exhibitions ──── museums
    │                              │
    ├─── wishlists ────────────────┤
    │                              │
    ├─── reviews ──────────────────┤
    │        │                     └─── exhibition_tags ─── tags
    │        │
    └─── review_likes ─── reviews
```

---

## テーブル定義

### `museums` — 美術館マスタ

| カラム | 型 | 制約 | 説明 |
|--------|-----|------|------|
| `id` | UUID | PK, DEFAULT gen_random_uuid() | |
| `name` | TEXT | NOT NULL | 美術館名 |
| `name_kana` | TEXT | | 読み仮名 |
| `prefecture` | TEXT | NOT NULL | 都道府県 |
| `city` | TEXT | | 市区町村 |
| `address` | TEXT | | 番地以降の住所 |
| `latitude` | DECIMAL(10,8) | | 緯度 |
| `longitude` | DECIMAL(11,8) | | 経度 |
| `url` | TEXT | | 公式 URL |
| `phone` | TEXT | | 電話番号 |
| `description` | TEXT | | 説明文 |
| `image_url` | TEXT | | 外観写真 URL |
| `opening_hours` | TEXT | | 営業時間テキスト |
| `created_at` | TIMESTAMPTZ | DEFAULT NOW() | |
| `updated_at` | TIMESTAMPTZ | DEFAULT NOW() | トリガーで自動更新 |

---

### `exhibitions` — 展覧会

| カラム | 型 | 制約 | 説明 |
|--------|-----|------|------|
| `id` | UUID | PK | |
| `museum_id` | UUID | FK → museums(id) ON DELETE CASCADE, NOT NULL | |
| `title` | TEXT | NOT NULL | 展覧会タイトル |
| `title_sub` | TEXT | | サブタイトル |
| `description` | TEXT | | 説明文 |
| `start_date` | DATE | NOT NULL | 開始日 |
| `end_date` | DATE | NOT NULL | 終了日 |
| `admission_info` | TEXT | | 入場料テキスト |
| `admission_fee_adult` | INTEGER | | 一般料金（円） |
| `official_url` | TEXT | | 公式 URL |
| `poster_image_url` | TEXT | | ポスター画像 URL |
| `ai_editorial` | JSONB | | AI生成編集部コメント（`AiEditorial` 型の構造） |
| `ai_editorial_updated_at` | TIMESTAMPTZ | | AI コメント最終生成日時 |
| `wishlist_count` | INTEGER | DEFAULT 0 | 行きたい数（トリガーで自動同期） |
| `created_at` | TIMESTAMPTZ | | |
| `updated_at` | TIMESTAMPTZ | | トリガーで自動更新 |

> **注意:** 初期スキーマには `status` カラム（'upcoming'/'ongoing'/'ended'）があったが、DB から削除済み。アプリ側では `start_date`/`end_date` と現在日付を比較して動的計算する。

**`ai_editorial` カラムの JSON 構造（`AiEditorial` 型）:**

```typescript
{
  overview: string           // 展覧会概要（200字程度）
  highlights: string[]       // 見どころリスト（最大3件）
  artist_intro: string | null  // アーティスト紹介（グループ展は null）
  generated_at: string       // 生成日時（ISO 8601）
  search_queries: string[]   // Tavily 検索に使用したクエリ
}
```

---

### `profiles` — ユーザープロフィール

| カラム | 型 | 制約 | 説明 |
|--------|-----|------|------|
| `id` | UUID | PK, FK → auth.users(id) ON DELETE CASCADE | Supabase 認証 UID と一致 |
| `username` | TEXT | UNIQUE, NOT NULL | ユーザー名（ログイン ID 的役割） |
| `display_name` | TEXT | | 表示名（ニックネーム） |
| `avatar_url` | TEXT | | アバター画像 URL |
| `bio` | TEXT | | 自己紹介文 |
| `prefecture` | TEXT | | 居住都道府県 |
| `role` | TEXT | NOT NULL, DEFAULT 'user', CHECK IN ('user','admin') | ユーザーロール |
| `created_at` | TIMESTAMPTZ | | |
| `updated_at` | TIMESTAMPTZ | | |

> **編集:** `display_name` / `username` / `prefecture` / `bio` はマイページの「プロフィールを編集」モーダルから変更できる（`updateProfileAction` Server Action 経由）。`username` は英数字・アンダースコアのみ 3〜30 文字・重複不可のバリデーションあり。`avatar_url` は画像アップロード（`avatars` バケット）で更新。
> **role カラム:** デフォルトは `'user'`。管理機能を利用するには `'admin'` への手動変更が必要。DB の `is_admin()` 関数が RLS で参照する。

---

### `visits` — 訪問記録

| カラム | 型 | 制約 | 説明 |
|--------|-----|------|------|
| `id` | UUID | PK | |
| `user_id` | UUID | FK → profiles(id) ON DELETE CASCADE, NOT NULL | |
| `exhibition_id` | UUID | FK → exhibitions(id) ON DELETE CASCADE, NOT NULL | |
| `visited_date` | DATE | | 訪問日 |
| `created_at` | TIMESTAMPTZ | | |
| `updated_at` | TIMESTAMPTZ | | |
| | | UNIQUE (user_id, exhibition_id) | 1ユーザー1展覧会1件 |

---

### `reviews` — 口コミ

| カラム | 型 | 制約 | 説明 |
|--------|-----|------|------|
| `id` | UUID | PK | |
| `user_id` | UUID | FK → profiles(id) ON DELETE CASCADE, NOT NULL | |
| `exhibition_id` | UUID | FK → exhibitions(id) ON DELETE CASCADE, NOT NULL | |
| `body` | TEXT | NOT NULL | 感想テキスト（空文字許容）。`body_public=false` のとき他ユーザーには非公開 |
| `favorite` | TEXT | | 私のお気に入りメモ（非公開。`body_public=true` のとき公開） |
| `body_public` | BOOLEAN | NOT NULL, DEFAULT false | 感想（`body`・`favorite`）の公開フラグ |
| `tags` | TEXT[] | | 選択したタグ配列 |
| `visit_time` | TEXT | | 滞在時間（ラジオ選択値: 1時間未満 / 1〜2時間 / 2時間以上） |
| `entry_wait` | TEXT | | 混雑感（ラジオ選択値: すいてた / 普通 / 混んでた） |
| `comfort` | TEXT | | **廃止済み** — カラムは残存するが新規レビューでは常に NULL。旧データにのみ値あり |
| `is_holiday` | BOOLEAN | | 訪問日が土日祝なら true。NULL = 旧データ（判定前） |
| `likes_count` | INTEGER | DEFAULT 0 | いいね数（トリガーで自動同期） |
| `created_at` | TIMESTAMPTZ | | |
| `updated_at` | TIMESTAMPTZ | | |
| | | UNIQUE (user_id, exhibition_id) | 1ユーザー1展覧会1件 |

> **FK について:** `reviews.user_id` は `profiles(id)` を参照している（`010_fk_to_profiles.sql`）。ただし PostgREST の埋め込み JOIN（`profile:profiles(*)`）はこのプロジェクトでは解決されないため、`fetchReviews()`（`app/exhibitions/[id]/actions.ts`）は口コミ・プロフィール・自分のいいねを **3クエリに分けて手動マージ**する（コード内コメントにも明記）。トップページ（`app/page.tsx`）も同方式。

> **⚠️ マイグレーション未反映（スキーマドリフト）:** `body_public` と `favorite` はアプリコード（`submitReviewAction` など）が読み書きしておりライブ DB には存在するが、`supabase/migrations/` 内のどのファイルでも作成されていない。新規プロジェクトへマイグレーションを流し込むだけでは再現できないため、別途 `ALTER TABLE reviews ADD COLUMN body_public BOOLEAN NOT NULL DEFAULT false; ADD COLUMN favorite TEXT;` 相当を追加するマイグレーションの整備が必要。`types/supabase.ts` にも未反映。

---

### `wishlists` — 行きたいリスト

| カラム | 型 | 制約 | 説明 |
|--------|-----|------|------|
| `id` | UUID | PK | |
| `user_id` | UUID | FK → profiles(id) ON DELETE CASCADE, NOT NULL | |
| `exhibition_id` | UUID | FK → exhibitions(id) ON DELETE CASCADE, NOT NULL | |
| `created_at` | TIMESTAMPTZ | | |
| | | UNIQUE (user_id, exhibition_id) | |

---

### `review_likes` — 口コミへのいいね

| カラム | 型 | 制約 | 説明 |
|--------|-----|------|------|
| `id` | UUID | PK | |
| `user_id` | UUID | FK → profiles(id) ON DELETE CASCADE, NOT NULL | |
| `review_id` | UUID | FK → reviews(id) ON DELETE CASCADE, NOT NULL | |
| `created_at` | TIMESTAMPTZ | | |
| | | UNIQUE (user_id, review_id) | 1ユーザー1口コミ1いいね |

> **UI 実装済み:** `ReviewLikeButton` コンポーネント（`components/reviews/ReviewLikeButton.tsx`）から `toggleLikeAction`（`app/reviews/actions.ts`）を呼び出す。DB トリガーが `reviews.likes_count` を自動同期。展覧会詳細・トップページ新着口コミ・マイページ訪問記録の全3箇所に表示。

---

### `museum_follows` — 美術館フォロー

| カラム | 型 | 制約 | 説明 |
|--------|-----|------|------|
| `id` | UUID | PK, DEFAULT gen_random_uuid() | |
| `user_id` | UUID | FK → auth.users(id) ON DELETE CASCADE, NOT NULL | |
| `museum_id` | UUID | FK → museums(id) ON DELETE CASCADE, NOT NULL | |
| `created_at` | TIMESTAMPTZ | NOT NULL, DEFAULT now() | |
| | | UNIQUE (user_id, museum_id) | 1ユーザー1美術館1フォロー |

> **RLS:** 本人のみ SELECT / INSERT / DELETE 可能。`MuseumFollowButton` コンポーネントから操作。マイページにフォロー中美術館セクションとして表示。

---

### `tags` / `exhibition_tags` — タグ（多対多）

**tags**

| カラム | 型 | 制約 |
|--------|-----|------|
| `id` | UUID | PK |
| `name` | TEXT | UNIQUE, NOT NULL |
| `slug` | TEXT | UNIQUE, NOT NULL |
| `created_at` | TIMESTAMPTZ | |

**exhibition_tags** (中間テーブル)

| カラム | 型 | 制約 |
|--------|-----|------|
| `exhibition_id` | UUID | FK → exhibitions(id) ON DELETE CASCADE |
| `tag_id` | UUID | FK → tags(id) ON DELETE CASCADE |
| | | PRIMARY KEY (exhibition_id, tag_id) |

---

## Row Level Security (RLS) ポリシー

| テーブル | SELECT | INSERT | UPDATE | DELETE |
|---------|--------|--------|--------|--------|
| museums | 全員 | adminのみ | adminのみ | adminのみ |
| exhibitions | 全員 | adminのみ | adminのみ | adminのみ |
| profiles | 全員 | 本人のみ | 本人のみ | — |
| visits | 本人のみ | 本人のみ | 本人のみ | 本人のみ |
| reviews | 全員 | 本人のみ | 本人のみ | 本人のみ |
| wishlists | 本人のみ | 本人のみ | — | 本人のみ |
| review_likes | 全員 | 本人のみ | — | 本人のみ |
| museum_follows | 本人のみ | 本人のみ | — | 本人のみ |
| tags | 全員 | adminのみ | adminのみ | adminのみ |
| exhibition_tags | 全員 | adminのみ | — | adminのみ |

> **adminチェック:** DB 関数 `is_admin()`（SECURITY DEFINER）が `profiles.role = 'admin'` かどうかを確認。`011_admin_role.sql` で定義。

> **注意:** `visits` / `reviews` / `wishlists` への INSERT・UPDATE は、クライアント側の Supabase クライアント経由では RLS が意図通り動かない場合がある（Anon キーでの Cookie 認証の挙動）。これらの操作はすべて **Server Action 経由**で行うこと。

---

## 自動同期トリガー一覧

| トリガー名 | テーブル | タイミング | 処理 |
|-----------|---------|----------|------|
| `trg_museums_updated_at` | museums | BEFORE UPDATE | `updated_at` を現在時刻に更新 |
| `trg_exhibitions_updated_at` | exhibitions | BEFORE UPDATE | 同上 |
| `trg_profiles_updated_at` | profiles | BEFORE UPDATE | 同上 |
| `trg_visits_updated_at` | visits | BEFORE UPDATE | 同上 |
| `trg_reviews_updated_at` | reviews | BEFORE UPDATE | 同上 |
| `trg_sync_review_likes_count` | review_likes | AFTER INSERT/DELETE | `reviews.likes_count` を ±1 更新 |
| `trg_sync_exhibition_wishlist_count` | wishlists | AFTER INSERT/DELETE | `exhibitions.wishlist_count` を ±1 更新（DELETE 時は `GREATEST(count-1, 0)`） |
| `on_auth_user_created` | auth.users | AFTER INSERT | `handle_new_user()`（SECURITY DEFINER）で `raw_user_meta_data` から `profiles`（id/username/display_name/prefecture）を自動作成 |

---

## マイグレーションファイル一覧

| ファイル | 内容 |
|---------|------|
| `001_initial_schema.sql` | 全テーブル・インデックス・`updated_at` トリガーの作成 |
| `002_rls_policies.sql` | RLS ポリシー・`sync_review_likes_count` トリガー・`refresh_exhibition_status` 関数 |
| `003_fix_user_id_fk.sql` | visits/wishlists/reviews/review_likes の `user_id` FK を `profiles(id)` → `auth.users(id)` に変更（後に 010 で再変更） |
| `004_storage_setup.sql` | Storage バケット `exhibition-images` の作成とポリシー設定 |
| `005_admin_write_policies.sql` | museums/exhibitions/exhibition_tags/tags への書き込みポリシーを追加（後に 011 で admin 専用に変更） |
| `006_add_museum_opening_hours.sql` | `museums.opening_hours` カラム追加 |
| `007_wishlist_count.sql` | `exhibitions.wishlist_count` カラム追加・バックフィル・同期トリガー作成 |
| `008_cleanup.sql` | 手動マイグレーションの正式化・不要カラム削除（reviews.has_spoiler / visits.rating / exhibitions.status）・`refresh_exhibition_status()` 関数と `idx_exhibitions_status` の削除・reviews へ tags/visit_time/entry_wait/comfort/is_holiday を追加 |
| `009_profile_trigger.sql` | `auth.users` INSERT 時に `profiles` を自動作成する DB トリガー（`on_auth_user_created`） |
| `010_fk_to_profiles.sql` | reviews/visits/wishlists/review_likes の `user_id` FK を `auth.users(id)` → `profiles(id)` に変更 |
| `011_admin_role.sql` | `profiles.role` カラム追加・`is_admin()` 関数作成・museums/exhibitions/tags 書き込みポリシーを admin 専用に変更 |
| `012_add_profile_prefecture.sql` | `profiles.prefecture` カラム追加・`handle_new_user` トリガー関数更新 |
| `20260714_museum_follows.sql` | `museum_follows` テーブル作成・RLS ポリシー設定 |
| `20260715_add_ai_editorial.sql` | `exhibitions.ai_editorial`（JSONB）・`exhibitions.ai_editorial_updated_at` カラム追加 |

---

## Supabase Storage

### `exhibition-images`（`004_storage_setup.sql` で作成）

| 設定 | 値 |
|------|-----|
| 公開/非公開 | 公開 |
| ファイルサイズ上限 | 5MB（5242880 バイト） |
| 許可 MIME タイプ | image/jpeg, image/png, image/webp |
| アップロード権限 | 認証済みユーザー |
| 削除権限 | 認証済みユーザー |
| 閲覧権限 | 全員 |

用途: 展覧会ポスター（管理画面）と美術館外観画像（`museums/{id}.jpg`。`createMuseumAction` および `scripts/migrate-museum-images.ts` が Google Places 写真をここへ転送保存）。

### `avatars`

プロフィールのアバター画像用（`ProfileSection` からアップロード・200px にリサイズ）。**マイグレーションでは作成されていない**ため、新規プロジェクトでは Supabase ダッシュボードで手動作成が必要。
