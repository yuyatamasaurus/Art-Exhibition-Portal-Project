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

| CSS 変数 | Tailwind クラス | 値 | 説明 |
|---------|---------------|-----|------|
| `--background` | `bg-background` | `#F8F8F8` | ページ背景 |
| `--foreground` | `text-foreground` | `#0E0E0D` | 本文テキスト |
| `--terracotta` | `text-terracotta` / `bg-terracotta` | `#3C4188` | アクセントカラー（リンク・ボタン） |
| `--gold` | `text-gold` / `border-gold` | `#C8960A` | 見出し左ボーダー・アイコン |
| `--warm-muted` | `text-warm-muted` | `#888888` | 補足テキスト |
| `--warm-border` | `border-warm-border` | `#D8D8D8` | 区切り線・カード枠 |
| `--forest` | `text-forest` | `#3A6B52` | 開催中バッジ等 |
| `--crimson` | `text-crimson` | `#9B1C2E` | 土日祝表示等 |

---

## ディレクトリ構成

```
art-exhibition-portal/
│
├── app/                          # Next.js App Router
│   ├── page.tsx                  # トップページ (/) — 検索バー・注目展示・新着口コミ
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
│   │   └── map/page.tsx          # マップビュー
│   ├── mypage/
│   │   ├── page.tsx              # マイページ
│   │   └── actions.ts            # Server Actions（プロフィール・メール変更）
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
│   │   ├── HomeSearchBar.tsx            # トップページ検索バー — キーワード・日付・都道府県の3軸（Client）
│   │   ├── AreaFilterBar.tsx            # エリア（地方）絞り込みバー（Client）
│   │   └── PrefectureModal.tsx          # 都道府県選択モーダル（Client）
│   ├── museums/
│   │   ├── MuseumRegionNav.tsx
│   │   ├── MuseumMapView.tsx            # Google Maps（Client）
│   │   └── MuseumFollowButton.tsx       # 美術館フォローボタン（Client）
│   ├── mypage/
│   │   ├── ProfileSection.tsx           # プロフィール表示・編集パネル（Client）
│   │   ├── CalendarSection.tsx          # 訪問カレンダー表示（Client）
│   │   ├── WishlistSection.tsx          # 行きたいリスト（Client）
│   │   └── VisitHistorySection.tsx      # 訪問記録一覧（Client）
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
| `/` | `app/page.tsx` | Server | 検索バー・注目展示・新着口コミ | 不要 |
| `/about` | `app/about/page.tsx` | Server | サイト紹介ページ | 不要 |
| `/exhibitions` | `app/exhibitions/page.tsx` | Server | 展覧会一覧・フィルタ・キーワード検索 | 不要 |
| `/exhibitions/[id]` | `app/exhibitions/[id]/page.tsx` | Server | 展覧会詳細 | 一部機能のみ |
| `/museums` | `app/museums/page.tsx` | Server | 美術館一覧 | 不要 |
| `/museums/[id]` | `app/museums/[id]/page.tsx` | Server | 美術館詳細 | 不要 |
| `/museums/map` | `app/museums/map/page.tsx` | Server | 美術館マップ | 不要 |
| `/mypage` | `app/mypage/page.tsx` | Server | マイページ（プロフィール・訪問記録・カレンダー・行きたい・フォロー中美術館） | ログイン必須 |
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
│       └── ReviewCard         ← Client（個別口コミ表示）
│           └── ReviewLikeButton ← Client（いいねトグル）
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

**適用範囲:** `registerVisitAction` / `deregisterVisitAction` / `submitReviewAction`

**注意:** クライアント側 Supabase (`lib/supabase/client.ts`) は現在 `VisitButton` の DELETE 操作でも一部使用しているが、理想的にはすべて Server Action に移行すること。

---

### 2. ステータスは日付から動的計算

**経緯:** DB の `exhibitions.status` カラムは `upcoming` / `ongoing` / `ended` を持つが、これは `refresh_exhibition_status()` 関数で更新する必要があり、常に最新状態とは限らない。

**判断:** アプリ側では `start_date` / `end_date` と `new Date()` を比較してその場で計算する。DB の `status` カラムは読み取らない。

```typescript
const computedStatus: ExhibitionStatus =
  exhibition.end_date < today ? "ended" :
  exhibition.start_date > today ? "upcoming" : "ongoing"
```

---

### 3. `visits` と `reviews` を別テーブルに分離

**理由:** 訪問の記録（いつ行ったか）と口コミ（何を感じたか）は独立した概念として扱う。
- 「行った」だけ記録（口コミなし）のユースケースをサポート
- 「行った」登録時に最低限の口コミ（ラジオ値）を `reviews` に保存し、後から詳細追記可能にする

**実装:** `registerVisitAction` で `visits` と `reviews` を同時 INSERT。

---

### 4. PostgREST JOIN でプロフィールを取得

**経緯:** 初期は `reviews.user_id → profiles(id)` だったが、`003_fix_user_id_fk.sql` で `auth.users(id)` に変更した（プロフィール未設定ユーザーでも行動できるようにするため）。この結果 PostgREST JOIN が使えず、reviews と profiles を別クエリで取得して手動マージする実装になっていた。

**現在の状態:** `009_profile_trigger.sql` で `auth.users` INSERT 時に `profiles` が自動作成されるようになり、「profilesなしの認証ユーザー」が発生しない構造になった。これを受けて `010_fk_to_profiles.sql` で FK を `profiles(id)` に戻し、PostgREST JOIN を有効化した。

**実装:**

```typescript
// fetchReviews() — reviews + profile を PostgREST JOIN で1クエリ取得 + liked_by_me をマージ
const { data } = await supabase
  .from("reviews")
  .select("*, profile:profiles(id, username, display_name)")
  .eq("exhibition_id", exhibitionId)
  .order("created_at", { ascending: false })

// ログイン中の場合、そのユーザーのいいね情報を別クエリで取得してマージ
const reviewIds = rows.map(r => r.id)
const { data: likes } = await supabase
  .from("review_likes").select("review_id")
  .eq("user_id", user.id).in("review_id", reviewIds)
const likedSet = new Set(likes.map(l => l.review_id))
return rows.map(r => ({ ...r, liked_by_me: likedSet.has(r.id) }))
```

`app/exhibitions/[id]/actions.ts` の `fetchReviews()` 関数として共通化済み。口コミ投稿・更新・訪問解除の後に呼ばれ、`liked_by_me` を含む最新レビューリストを返す。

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

types/database.ts    ← アプリ内で使うドメイン型
                        joinedフィールド (museum?, profile?, tags?) を含む
                        ページ・コンポーネントで import
                        AiEditorial 型・ExhibitionStatus 型もここで定義
```

DB スキーマ変更時は両方の更新が必要。`types/supabase.ts` は低レベルのクエリ型、`types/database.ts` はアプリ層のドメイン型として使い分ける。

---

## 外部サービス依存

| サービス | 用途 | 使用箇所 |
|---------|------|---------|
| Supabase Auth | ユーザー認証・セッション管理 | `lib/supabase/` 全体 |
| Supabase DB (PostgreSQL) | データ永続化 | Server Component・Server Action |
| Supabase Storage | ポスター画像保存 | 管理画面（展覧会登録） |
| Google Maps JS API | マップ表示 | `components/museums/MuseumMapView.tsx` |
| Google Places API | 美術館情報検索・詳細取得 | `app/api/places/route.ts`・`scripts/` |
| Google Geocoding API | 住所→座標変換 | `scripts/fix-missing-coordinates.ts` |
| Anthropic Claude API | AI編集部コメント生成 | `app/api/exhibitions/[id]/generate-editorial/route.ts` |
| Tavily Search API | AI生成用 Web 検索 | `app/api/exhibitions/[id]/generate-editorial/route.ts` |
