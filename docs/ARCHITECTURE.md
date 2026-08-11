# システム構成・設計方針 — アートめぐり

## 技術スタック

| レイヤー | 技術 | バージョン |
|---------|------|----------|
| フロントエンド | Next.js (App Router) | 16.2.9 |
| UI ライブラリ | React | 19.2.4 |
| スタイリング | Tailwind CSS | 4.x |
| バックエンド・DB | Supabase (PostgreSQL) | — |
| 認証 | Supabase Auth | — |
| 地図 | Google Maps JS API | — |
| 言語 | TypeScript | 5.x |
| トースト通知 | react-hot-toast | — |
| AI 文章生成 | Anthropic Claude (`claude-sonnet-5`) | — |
| AI 用 Web 検索 | Tavily Search API | — |

### デザイントークン

`app/globals.css` で CSS カスタムプロパティを定義し、Tailwind 4 の `@theme inline` でユーティリティクラスとして使用可能にしている。`tailwind.config.ts` は存在しない。

パレットはネイビー基調。`--navy`・`--gold`・`--ink`・`--paper` などが正規のソース値で、`--terracotta` / `--background` / `--foreground` / `--warm-muted` / `--warm-border` などの旧名トークンは互換のための `var()` エイリアスとして残している（例: `--terracotta` は `--navy` を指す）。下表の「値」は実際に解決される色。

| CSS 変数 | Tailwind クラス | 値 | 説明 |
|---------|---------------|-----|------|
| `--background` | `bg-background` | `#F8F8F8` | ページ背景（`--paper` のエイリアス） |
| `--foreground` | `text-foreground` | `#0E0E0D` | 本文テキスト（`--ink` のエイリアス） |
| `--terracotta` | `text-terracotta` / `bg-terracotta` | `#2A3466` | アクセントカラー・リンク・ボタン（`--navy` のエイリアス。旧名だが実色はネイビー） |
| `--gold` | `text-gold` / `border-gold` | `#A6862F` | 見出し左ボーダー・アイコン |
| `--warm-muted` | `text-warm-muted` | `#888888` | 補足テキスト（`--muted` のエイリアス） |
| `--warm-border` | `border-warm-border` | `#D8D8D8` | 区切り線・カード枠（`--line` のエイリアス） |
| `--forest` | `text-forest` | `#3A6B52` | 開催中バッジ等 |
| `--crimson` | `text-crimson` | `#9B1C2E` | 土日祝表示等 |

---

## ディレクトリ構成

```
art-exhibition-portal/
│
├── app/                          # Next.js App Router
│   ├── page.tsx                  # トップページ (/) — ヒーロー・注目展示カルーセル・新着口コミ
│   ├── layout.tsx                # ルートレイアウト（Header 含む）
│   ├── about/page.tsx            # サイト紹介ページ (/about)
│   ├── (auth)/                   # 認証ページ（ルートグループ）
│   │   ├── login/page.tsx
│   │   └── register/page.tsx
│   ├── auth/callback/route.ts    # OAuth コールバック
│   ├── exhibitions/
│   │   ├── page.tsx              # 展覧会一覧
│   │   └── [id]/
│   │       ├── page.tsx          # 展覧会詳細（Server Component）
│   │       └── actions.ts        # Server Actions（訪問・口コミ・liked_by_me 取得）
│   ├── museums/
│   │   ├── page.tsx              # 美術館一覧
│   │   ├── [id]/page.tsx         # 美術館詳細
│   │   ├── map/page.tsx          # マップビュー
│   │   └── actions.ts            # Server Action（美術館フォローのトグル: toggleMuseumFollowAction）
│   ├── mypage/
│   │   ├── page.tsx              # マイページ
│   │   ├── actions.ts            # Server Actions（プロフィール・メール変更）
│   │   └── follows/
│   │       ├── page.tsx          # フォロー中美術館の専用ページ（/mypage/follows）
│   │       └── actions.ts        # Server Action（フォロー解除: unfollowMuseumAction）
│   ├── reviews/
│   │   └── actions.ts            # Server Actions（いいねトグル: toggleLikeAction）
│   ├── admin/                    # 管理ページ（adminロール必須）
│   │   ├── page.tsx
│   │   ├── exhibitions/page.tsx
│   │   ├── museums/page.tsx
│   │   └── editorial/            # 編集部コメント管理
│   │       ├── page.tsx
│   │       └── GenerateButton.tsx
│   ├── users/
│   │   └── [username]/page.tsx   # ユーザー公開プロフィール
│   └── api/
│       ├── places/route.ts       # Google Places API プロキシ
│       ├── ogp/route.ts          # OGP 取得エンドポイント
│       └── exhibitions/[id]/generate-editorial/route.ts  # AI編集部コメント生成
│
├── components/
│   ├── exhibitions/              # 展覧会関連コンポーネント
│   │   ├── ExhibitionCard.tsx
│   │   ├── ExhibitionGrid.tsx           # 展覧会カードグリッド
│   │   ├── ExhibitionFilters.tsx        # フィルタ（キーワード・日付・都道府県・ステータス・ソートピル）
│   │   ├── ExhibitionStatusBadge.tsx
│   │   ├── ExhibitionActionsClient.tsx  # 「行った」「行きたい」状態管理（Client）
│   │   ├── VisitButton.tsx              # 「行った」ボタン（Client）
│   │   ├── VisitRegistrationForm.tsx    # 「行った」登録フォーム（Client）
│   │   ├── WishlistButton.tsx           # 「行きたい」ボタン・トースト通知（Client）
│   │   ├── ShareButtons.tsx             # SNSシェアボタン（Client）
│   │   └── DatePickerModal.tsx          # 日付選択モーダル（Client）
│   ├── home/
│   │   ├── HomeSearchBar.tsx            # ⚠️ 旧トップページ検索バー（現在は未使用。/exhibitions のフィルタに集約済み）
│   │   ├── AreaFilterBar.tsx            # エリア（地方）絞り込みバー（Client、トップページで使用）
│   │   └── PrefectureModal.tsx          # 都道府県選択モーダル（Client）
│   ├── museums/
│   │   ├── MuseumRegionNav.tsx
│   │   ├── MuseumMapView.tsx            # Google Maps（Client）
│   │   └── MuseumFollowButton.tsx       # 美術館フォローボタン（Client）
│   ├── mypage/
│   │   ├── ProfileSection.tsx           # プロフィール表示・編集パネル・アバター画像アップロード（Client）
│   │   ├── CalendarSection.tsx          # 訪問カレンダー表示（Client）
│   │   ├── WishlistSection.tsx          # 行きたいリスト（Client）
│   │   ├── VisitHistorySection.tsx      # 訪問記録一覧（Client）
│   │   └── UnfollowButton.tsx           # フォロー解除ボタン（/mypage/follows で使用）（Client）
│   ├── reviews/
│   │   ├── ReviewSection.tsx            # 口コミ一覧・編集フォーム（Client）
│   │   ├── ReviewLikeButton.tsx         # いいねボタン（Client）
│   │   └── reviewConstants.ts           # ラジオ・トグルカテゴリの定数定義
│   ├── users/
│   │   ├── UserProfileSection.tsx       # 他ユーザーのプロフィール表示（Client）
│   │   └── UserVisitHistorySection.tsx  # 他ユーザーの訪問記録（公開分）（Client）
│   └── ui/
│       ├── Header.tsx                   # グローバルヘッダー（Server Component）
│       ├── MobileMenu.tsx               # モバイル用ハンバーガーメニュー＋スライドドロワー（Client）
│       ├── Breadcrumb.tsx               # パンくずナビ（展覧会詳細・美術館詳細で使用）
│       ├── ActiveNavLink.tsx            # アクティブ状態付きナビリンク（Client）
│       └── RadioBar.tsx                 # 共通ラジオバーコンポーネント
│
├── lib/
│   ├── supabase/
│   │   ├── server.ts            # サーバー側 Supabase クライアント（Cookie 認証）
│   │   ├── client.ts            # ブラウザ側 Supabase クライアント
│   │   ├── admin.ts             # サービスロールクライアント（RLS バイパス。サーバー専用）
│   │   └── middleware.ts        # 認証ガード（ルートリダイレクト）
│   ├── exhibitions.ts           # 展覧会ステータス動的計算ユーティリティ（computeStatus）
│   ├── holidays.ts              # 日本の祝日判定ユーティリティ
│   ├── regions.ts               # 地方区分定義ユーティリティ
│   └── types/
│       └── action-result.ts     # Server Action 戻り値の共通型
│
├── types/
│   ├── database.ts              # ドメイン型（joined フィールド含む）
│   └── supabase.ts              # Supabase クライアント型（生の DB スキーマ）
│
├── scripts/                     # データ移行・補完スクリプト（ts-node で実行）
│
├── supabase/
│   ├── migrations/              # SQL マイグレーションファイル
│   └── seed/                    # シードデータ（タグ・サンプルデータ）
│
└── middleware.ts                # Next.js ミドルウェア（セッション同期）
```

---

## ページ一覧

| URL | ファイル | 種別 | 機能概要 | 認証要件 |
|-----|---------|------|---------|---------|
| `/` | `app/page.tsx` | Server | ヒーロー・注目展示カルーセル・新着口コミ | 不要 |
| `/about` | `app/about/page.tsx` | Server | サイト紹介ページ | 不要 |
| `/exhibitions` | `app/exhibitions/page.tsx` | Server | 展覧会一覧・フィルタ・キーワード検索 | 不要 |
| `/exhibitions/[id]` | `app/exhibitions/[id]/page.tsx` | Server | 展覧会詳細 | 一部機能のみ |
| `/museums` | `app/museums/page.tsx` | Server | 美術館一覧 | 不要 |
| `/museums/[id]` | `app/museums/[id]/page.tsx` | Server | 美術館詳細 | 不要 |
| `/museums/map` | `app/museums/map/page.tsx` | Server | 美術館マップ | 不要 |
| `/mypage` | `app/mypage/page.tsx` | Server | マイページ（プロフィール・カレンダー・行きたい・フォロー中美術館への導線・訪問記録） | ログイン必須 |
| `/mypage/follows` | `app/mypage/follows/page.tsx` | Server | フォロー中美術館の一覧と各館の開催中・開催予定展覧会 | ログイン必須 |
| `/users/[username]` | `app/users/[username]/page.tsx` | Server | ユーザー公開プロフィール（訪問記録の公開分のみ表示） | 不要 |
| `/admin` | `app/admin/page.tsx` | Server | 管理メニュー | adminロール必須 |
| `/admin/exhibitions` | `app/admin/exhibitions/page.tsx` | Server | 展覧会登録 | adminロール必須 |
| `/admin/museums` | `app/admin/museums/page.tsx` | Server | 美術館登録 | adminロール必須 |
| `/admin/editorial` | `app/admin/editorial/page.tsx` | Server | AI編集部コメント管理 | adminロール必須 |
| `/login` | `app/(auth)/login/page.tsx` | Client | ログイン | 不要 |
| `/register` | `app/(auth)/register/page.tsx` | Client | 新規登録 | 不要 |

---

## コンポーネント階層（展覧会詳細ページの例）

```
app/exhibitions/[id]/page.tsx  ← Server Component（DB取得・認証確認・liked_by_me 付与・関連展覧会取得）
│
├── Breadcrumb                 ← Server（ホーム > 展覧会を探す > タイトル）
├── ExhibitionStatusBadge      ← Server（静的表示）
├── ExhibitionActionsClient    ← Client（visit・reviews の状態管理ハブ）
│   ├── VisitButton            ← Client（「行った」ボタン・解除モーダル）
│   ├── VisitRegistrationForm  ← Client（新規登録フォーム）
│   ├── WishlistButton         ← Client（「行きたい」トグル + トースト通知）
│   └── ReviewSection          ← Client（口コミ一覧・編集フォーム）
│       └── ReviewCard         ← Client（個別口コミ表示。ReviewSection.tsx 内のインライン定義。専用ファイルなし）
│           └── ReviewLikeButton ← Client（いいねトグル。自分の口コミには非表示）
├── 関連展覧会セクション         ← Server（この美術館の他の展覧会 / 都道府県の展覧会）
└── {children}                 ← Server（展覧会説明テキスト等）
```

**`ExhibitionActionsClient` が状態管理のハブ:**
- `visit` / `reviews` の状態を保持
- `VisitButton` / `VisitRegistrationForm` → `onVisitChange` / `onReviewsChange` コールバック経由で更新
- `ReviewSection` は `reviews` を props で受け取り、`onReviewsChange` で通知

---

## データフロー

### 読み取り（表示）
```
ブラウザ → Next.js Server Component → lib/supabase/server.ts → Supabase DB
```
Server Component が直接 Supabase にアクセスしてデータを取得し、props として Client Component に渡す。

### 書き込み（DB 操作）
```
Client Component → Server Action (app/exhibitions/[id]/actions.ts)
                → lib/supabase/server.ts → Supabase DB
```
INSERT/UPDATE/DELETE は必ず **Server Action** 経由で行う。理由は後述。

### 認証情報の流れ
```
Supabase Auth → Cookie (HttpOnly) → middleware.ts で検証
                                  → lib/supabase/server.ts で自動読み取り
```

---

## 重要な設計判断

### 1. DB 操作はすべて Server Action 経由

**経緯:** クライアント側 (`lib/supabase/client.ts`) から `INSERT` / `UPDATE` を行うと、Supabase の RLS が意図通り動かないケースが発生した（Cookie ベースのセッションが Anon キーと干渉する）。

**判断:** `app/exhibitions/[id]/actions.ts` に `"use server"` の Server Action を置き、Cookie 認証を確実に使用するサーバー側クライアントで DB 操作を行う。

**適用範囲:** `registerVisitAction` / `updateVisitAction` / `deregisterVisitAction` / `submitReviewAction` / `deleteReviewAction`（訪問・口コミ）、`toggleLikeAction`（いいね）、`toggleMuseumFollowAction` / `unfollowMuseumAction`（美術館フォロー）、`updateProfileAction` / `updateEmailAction`（プロフィール）はすべて Server Action。

> **補足（口コミ列の保存差異）:** `favorite`（お気に入りメモ）と `body_public`（公開フラグ）を保存するのは `registerVisitAction` / `updateVisitAction` のみ。口コミ単体編集の `submitReviewAction` は `body` / `tags` / `visit_time` / `entry_wait` のみを upsert し、`favorite`・`body_public` は書き換えない。

**注意:** 例外として `WishlistButton`（「行きたい」）だけは現在もクライアント側 Supabase (`lib/supabase/client.ts`) で `wishlists` の INSERT/DELETE を直接実行している。また `ProfileSection` はアバター画像アップロード（Storage）とサインアウトでクライアント側 Supabase を使う。理想的にはこれらも Server Action / サーバー処理に寄せること。（`VisitButton` の解除は `deregisterVisitAction` 経由でありクライアント直接操作ではない。）

---

### 2. ステータスは日付から動的計算

**経緯:** 初期スキーマの `exhibitions.status` カラム（`upcoming` / `ongoing` / `ended`）は `refresh_exhibition_status()` 関数で更新する設計だったが、常に最新状態とは限らないため、`008_cleanup.sql` で `status` カラムと `refresh_exhibition_status()` 関数の両方を削除した。

**判断:** アプリ側では `start_date` / `end_date` と当日日付を比較してその場で計算する。ロジックは `lib/exhibitions.ts` の `computeStatus()` に集約し、展覧会一覧・詳細・マップの各ページから共通利用する。

```typescript
// lib/exhibitions.ts
export function computeStatus(startDate: string, endDate: string, today: string): ExhibitionStatus {
  if (endDate < today) return "ended"
  if (startDate > today) return "upcoming"
  return "ongoing"
}
```

---

### 3. `visits` と `reviews` を別テーブルに分離

**理由:** 訪問の記録（いつ行ったか）と口コミ（何を感じたか）は独立した概念として扱う。
- 「行った」だけ記録（口コミなし）のユースケースをサポート
- 「行った」登録時に最低限の口コミ（ラジオ値）を `reviews` に保存し、後から詳細追記可能にする

**実装:** `registerVisitAction` で `visits` と `reviews` を同時 INSERT。

---

### 4. プロフィールは手動マージで取得（PostgREST JOIN は不使用）

**経緯:** 初期は `reviews.user_id → profiles(id)` だったが、`003_fix_user_id_fk.sql` で `auth.users(id)` に変更（プロフィール未設定ユーザーでも行動できるように）。`009_profile_trigger.sql` で `auth.users` INSERT 時に `profiles` が自動作成されるようになり、`010_fk_to_profiles.sql` で FK を `profiles(id)` に戻した。

**現在の状態:** FK は張られているが、**PostgREST のスキーマキャッシュ上でリレーションが解決されず埋め込み JOIN（`profile:profiles(...)`）が使えない**（`fetchReviews` のコード内コメントに明記）。そのため口コミ・プロフィール・自分のいいねを **3クエリに分けて手動マージ**する実装を全箇所で採用している。

**実装:**

```typescript
// fetchReviews() — JOIN は使わず 3クエリで手動マージ
const { data: rows } = await supabase.from("reviews").select("*")
  .eq("exhibition_id", exhibitionId).order("created_at", { ascending: false })

const userIds = [...new Set(rows.map(r => r.user_id))]
const { data: profiles } = await supabase.from("profiles")
  .select("id, username, display_name").in("id", userIds)
const profileMap = Object.fromEntries((profiles ?? []).map(p => [p.id, p]))

// ログイン中なら自分のいいねを取得して liked_by_me を付与
const { data: likes } = await supabase.from("review_likes")
  .select("review_id").eq("user_id", user.id).in("review_id", reviewIds)
const likedSet = new Set((likes ?? []).map(l => l.review_id))
```

`app/exhibitions/[id]/actions.ts` の `fetchReviews()` 関数として共通化済み。口コミ投稿・更新・訪問解除の後に呼ばれ、`liked_by_me` を含む最新レビューリストを返す。トップページ（`app/page.tsx`）も同じ手動マージ方式。

---

### 5. 展覧会詳細ページの状態管理

`app/exhibitions/[id]/page.tsx` は Server Component だが、ユーザー操作（「行った」「行きたい」「口コミ」）はクライアント側でリアルタイムに状態を更新する必要がある。

**解決策:** `ExhibitionActionsClient` という Client Component を設け、`visit` / `reviews` の state を一元管理。子コンポーネントはコールバック経由で状態を更新し、Server Action の戻り値（最新の reviews リスト）で直接 state を同期する（`revalidatePath` のみでは再描画タイミングが遅いため）。

---

### 6. 認証保護の仕組み

`middleware.ts` → `lib/supabase/middleware.ts` が全リクエストをインターセプト。

- **保護対象:** `/mypage/**`, `/admin/**`（ミドルウェアは認証の有無のみ確認）
- **未認証時の動作:** `/login?next=<元のパス>` へリダイレクト
- **Cookie 同期:** `updateSession()` が Supabase のセッション Cookie を常に最新に保つ
- **adminロールチェック:** `/admin` 配下の各ページが Server Component 内で `profiles.role === "admin"` を確認。admin 以外は `/` へリダイレクト

---

## 型定義の二層構造

```
types/supabase.ts    ← Supabase クライアントに渡す型（生の DB スキーマ）
                        supabase gen types で自動生成相当の手動定義
                        joinedフィールドなし
                        lib/supabase/{server,client,admin,middleware}.ts が
                        createClient<Database>() でこの型を使用

types/database.ts    ← アプリ内で使うドメイン型
                        joinedフィールド (museum?, profile?, tags?) を含む
                        ページ・コンポーネントで import
                        AiEditorial 型・ExhibitionStatus 型もここで定義
```

DB スキーマ変更時は両方の更新が必要。`types/supabase.ts` は低レベルのクエリ型、`types/database.ts` はアプリ層のドメイン型として使い分ける。

> **⚠️ スキーマドリフト（要修正）:** 現状 `types/supabase.ts` はライブ DB より古く、`profiles.prefecture`・`reviews.body_public`・`reviews.favorite`・`museum_follows` テーブルが未反映。そのため一部コードは `.from("museum_follows" as never)` のようなキャストで回避している。将来的に `types/supabase.ts` を実スキーマに合わせて更新すること。

---

## 外部サービス依存

| サービス | 用途 | 使用箇所 |
|---------|------|---------|
| Supabase Auth | ユーザー認証・セッション管理 | `lib/supabase/` 全体 |
| Supabase DB (PostgreSQL) | データ永続化 | Server Component・Server Action |
| Supabase Storage | ポスター画像・美術館外観画像保存（`exhibition-images`）／アバター画像（`avatars`） | 管理画面（展覧会・美術館登録）・マイページ（プロフィール） |
| Google Maps JS API | マップ表示 | `components/museums/MuseumMapView.tsx` |
| Google Places API | 美術館情報検索・詳細取得 | `app/api/places/route.ts`・`scripts/` |
| Google Geocoding API | 住所→座標変換 | `scripts/fix-missing-coordinates.ts` |
| Anthropic Claude API | AI編集部コメント生成 | `app/api/exhibitions/[id]/generate-editorial/route.ts` |
| Tavily Search API | AI生成用 Web 検索 | `app/api/exhibitions/[id]/generate-editorial/route.ts` |
