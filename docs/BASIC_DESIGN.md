# アートめぐり 基本設計書

**対象読者:** 本システムの開発・保守を担当する開発者（システム開発の基礎知識があること）
**最終更新:** 2026年7月

---

## 目次

1. [システム概要](#1-システム概要)
2. [技術スタック・開発環境](#2-技術スタック開発環境)
3. [システム構成](#3-システム構成)
4. [データベース設計](#4-データベース設計)
5. [画面一覧・画面遷移](#5-画面一覧画面遷移)
6. [機能詳細設計](#6-機能詳細設計)
   - 6.1 認証機能（登録・ログイン）
   - 6.2 展覧会一覧
   - 6.3 展覧会詳細
   - 6.4 美術館一覧
   - 6.5 美術館詳細
   - 6.6 美術館マップ
   - 6.7 マイページ
   - 6.8 管理機能
7. [共通処理](#7-共通処理)

---

## 1. システム概要

### 1.1 目的

美術展覧会の発見・訪問記録・口コミ共有を目的としたWebアプリ。ユーザーが全国の美術展を検索し、訪問後に評価・感想を投稿・共有できるプラットフォーム。

### 1.2 ユーザーと利用できる機能

| ユーザー種別 | 利用できる機能 |
|------------|-------------|
| 未ログイン | 展覧会一覧・詳細の閲覧、美術館一覧・詳細の閲覧、マップ表示、ユーザー公開プロフィール閲覧 |
| ログイン済み（role=user） | 上記に加え、「行った」登録・口コミ投稿・「行きたい」登録・美術館フォロー・マイページ |
| 管理者（role=admin） | 上記に加え、展覧会・美術館の登録・AI編集部コメント生成 |

---

## 2. 技術スタック・開発環境

| 項目 | 技術・ツール | 補足 |
|------|------------|------|
| フロントエンド | Next.js 16（App Router）| React 19、TypeScript 5 |
| スタイリング | Tailwind CSS 4 | ユーティリティCSS |
| バックエンド・DB | Supabase（PostgreSQL）| RLS（行レベルセキュリティ）を使用 |
| 認証 | Supabase Auth | メール・パスワード認証、Cookie ベースのセッション管理 |
| 地図 | Google Maps JavaScript API | Places API・Geocoding API も使用 |
| トースト通知 | react-hot-toast | 「行きたい」登録・削除、訪問登録成功時などに使用 |
| 開発言語 | TypeScript | 型定義は `types/` フォルダで管理 |

### 2.1 主要フォルダ構成

```
art-exhibition-portal/
├── app/                     # ページ（Next.js App Router）
│   ├── (auth)/              # ログイン・新規登録ページ（URLに影響しない括弧グループ）
│   ├── auth/callback/       # メール確認後の処理（ルートハンドラー）
│   ├── exhibitions/         # 展覧会一覧・詳細
│   │   └── [id]/
│   │       ├── page.tsx     # 展覧会詳細ページ
│   │       └── actions.ts   # DB操作を行うServer Actions（訪問・口コミ）
│   ├── museums/             # 美術館一覧・詳細・マップ
│   ├── mypage/              # マイページ
│   ├── admin/               # 管理画面（展覧会・美術館の登録）
│   └── api/                 # APIエンドポイント（Google Places・OGP取得）
├── components/              # 再利用可能なUIコンポーネント
│   ├── exhibitions/         # 展覧会関連（VisitButton、VisitRegistrationForm、ExhibitionFilters など）
│   ├── home/                # トップページ専用（HomeSearchBar、DatePickerModal、PrefectureModal）
│   ├── reviews/             # 口コミ関連（ReviewSection、ReviewLikeButton、reviewConstants.ts）
│   └── ui/                  # 汎用UI（Header、MobileMenu、Breadcrumb、RadioBar）
├── lib/
│   ├── supabase/            # Supabase クライアント（サーバー用・ブラウザ用）
│   └── holidays.ts          # 祝日判定ロジック
├── types/
│   ├── database.ts          # アプリ内で使うドメイン型（Result含む）
│   └── supabase.ts          # Supabase の DB スキーマ型（クエリの型推論に使う）
└── supabase/
    └── migrations/          # DBマイグレーションSQL（変更履歴）
```

---

## 3. システム構成

### 3.1 データの流れ

本システムは **「読み取り」と「書き込み」で処理の経路が異なる** 点が重要です。

#### 読み取り（ページ表示時）

```
ブラウザ
  ↓ HTTPリクエスト
Next.js サーバー（Server Component）
  ↓ 直接クエリ（lib/supabase/server.ts を使用）
Supabase DB（PostgreSQL）
  ↓ データ返却
Server Component → props として Client Component に渡す → ブラウザに HTML を返す
```

ページのデータ取得はサーバー側で完結します。`lib/supabase/server.ts` の `createClient()` が Cookie ベースのセッション情報を読み取り、ログイン済みユーザーの場合は認証済みとして DB に接続します。

#### 書き込み（ボタン操作・フォーム送信時）

```
ブラウザ（Client Component）
  ↓ Server Action を呼び出す（関数呼び出しの形式だが、実体はサーバー処理）
Server Action（app/exhibitions/[id]/actions.ts など）
  ↓ 直接クエリ（lib/supabase/server.ts を使用）
Supabase DB（PostgreSQL）
  ↓ 結果を返す（更新後のデータ含む）
Client Component → State を更新 → UI を再描画
```

**重要：** INSERT / UPDATE / DELETE などのDB書き込みは必ず **Server Action 経由** で行います。クライアント側のコード（ブラウザで動くコード）から直接 Supabase に書き込むと、認証情報（Cookie）が正しく渡らず、RLS（アクセス権のチェック）が機能しない場合があります。

### 3.2 認証の仕組み

```
ユーザー操作
  ↓ ログイン（/login）or 新規登録（/register）
Supabase Auth がセッションを発行 → Cookie に保存（HttpOnly）
  ↓
以降のリクエストすべてで Cookie を参照
  ↓
middleware.ts がすべてのリクエストをインターセプト
  └─ /mypage・/admin へのアクセス → 未ログインなら /login にリダイレクト
  └─ その他 → セッションの更新処理のみ実施してスルー
```

Supabase のセッションは Cookie に保存されます。`lib/supabase/server.ts` の `createClient()` はこの Cookie を自動的に読み取るため、Server Component や Server Action から `supabase.auth.getUser()` を呼ぶだけで現在のログインユーザー情報が取得できます。

### 3.3 コンポーネントの基本方針

Next.js では、コンポーネントを **Server Component**（サーバーで実行）と **Client Component**（ブラウザで実行）に分けます。

| 種別 | 特徴 | 使うシーン |
|------|------|----------|
| Server Component | DB から直接データを取得できる。`useState` や `useEffect` は使えない | ページの骨格、データ取得 |
| Client Component | `useState` / `useEffect` が使える。ユーザー操作に反応できる | ボタン、フォーム、動的な表示切り替え |

ファイルの先頭に `"use client"` と書いてあれば Client Component です。書いていなければ Server Component です。

---

## 4. データベース設計

### 4.1 テーブル一覧

| テーブル名 | 役割 |
|-----------|------|
| `museums` | 美術館のマスタデータ（名称・住所・緯度経度など） |
| `exhibitions` | 展覧会データ（タイトル・期間・ポスター画像など） |
| `profiles` | ユーザーのプロフィール（ユーザー名・表示名など） |
| `visits` | 「行った」登録（誰がどの展覧会にいつ行ったか） |
| `reviews` | 口コミ（評価ラジオ値・タグ・感想テキスト） |
| `wishlists` | 「行きたい」登録 |
| `review_likes` | 口コミへの「いいね」（DB・UI ともに実装済み） |
| `tags` | 展覧会ジャンルタグのマスタ |
| `exhibition_tags` | 展覧会とタグの中間テーブル（多対多） |

### 4.2 主なテーブル間の関係

```
auth.users（Supabase が管理する認証テーブル）
    │ 1:1
    ▼
profiles（ユーザー登録時にトリガーで自動作成）
    │ 1:N
    ├── visits（訪問記録）───────────────────────┐
    │                                            │
    ├── reviews（口コミ）──────────────────────  ├── exhibitions（展覧会）
    │                                            │       │ N:1
    └── wishlists（行きたい）────────────────────┘       ▼
                                                     museums（美術館）
```

**重要な制約:**
- 1人のユーザーが同じ展覧会に「行った」を登録できるのは1件だけ（`visits` テーブルに `UNIQUE(user_id, exhibition_id)` 制約がある）
- 口コミも同様に1件だけ（`reviews` テーブルに `UNIQUE(user_id, exhibition_id)` 制約がある）

### 4.3 アクセス権（RLS）の概要

Supabase では RLS（Row Level Security）によってDBレコードへのアクセスをユーザー単位で制御しています。

| テーブル | 読み取り | 書き込み |
|---------|---------|---------|
| exhibitions・museums・tags・exhibition_tags | 全員 | 管理者（role=admin）のみ（`is_admin()` 関数で判定） |
| profiles | 全員 | 自分のレコードのみ（INSERT/UPDATE。DELETE ポリシーなし） |
| visits・wishlists・museum_follows | 自分のレコードのみ | 自分のレコードのみ |
| reviews・review_likes | 全員（他人の口コミ・いいねも見える） | 自分のレコードのみ |

---

## 5. 画面一覧・画面遷移

### 5.1 画面一覧

| URL | 画面名 | 認証要否 | 主な機能 |
|-----|--------|---------|---------|
| `/` | トップ | 不要 | ヒーロー・エリアフィルター・注目展示カルーセル・新着口コミ |
| `/about` | サイト紹介 | 不要 | アートめぐりの説明・立ち上げ経緯・今後の展望 |
| `/exhibitions` | 展覧会一覧 | 不要 | 展覧会の検索・絞り込み（キーワード・日付・都道府県・ステータス・ソート） |
| `/exhibitions/[id]` | 展覧会詳細 | 一部機能のみ | 詳細情報・AI編集部コメント・口コミ閲覧・いいね・行った/行きたい登録 |
| `/museums` | 美術館一覧 | 不要 | 地方別の美術館一覧 |
| `/museums/[id]` | 美術館詳細 | 不要 | 美術館情報・開催展覧会・フォローボタン |
| `/museums/map` | 美術館マップ | 不要 | 地図上での美術館表示 |
| `/mypage` | マイページ | ログイン必須 | プロフィール編集・訪問記録・カレンダー・行きたいリスト・フォロー中美術館 |
| `/users/[username]` | ユーザープロフィール | 不要 | 他ユーザーの公開プロフィール・訪問記録（公開分） |
| `/admin` | 管理メニュー | adminロール必須 | 管理機能へのナビゲーション |
| `/admin/exhibitions` | 展覧会登録 | adminロール必須 | 展覧会の新規登録フォーム |
| `/admin/museums` | 美術館登録 | adminロール必須 | 美術館の新規登録フォーム |
| `/admin/editorial` | 編集部コメント管理 | adminロール必須 | AI解説文の生成・再生成 |
| `/login` | ログイン | 不要 | メール・パスワードでログイン |
| `/register` | 新規登録 | 不要 | アカウント作成 |

### 5.2 主要な画面遷移

```
トップ(/)
  ├── アートめぐりとは？(/about)
  ├── 展覧会一覧(/exhibitions)  ← 検索バーからも遷移
  │     └── 展覧会詳細(/exhibitions/[id])
  │           ├── 「行った」登録フォーム（同一画面内で展開）
  │           └── 口コミ投稿フォーム（同一画面内で展開）
  ├── 美術館一覧(/museums)
  │     └── 美術館詳細(/museums/[id])
  │           └── 展覧会詳細(/exhibitions/[id])
  ├── マップ(/museums/map)
  │     └── 美術館詳細(/museums/[id])
  ├── マイページ(/mypage)  ← 未ログインなら /login にリダイレクト
  ├── ユーザープロフィール(/users/[username])
  └── 管理(/admin)         ← 未ログインなら /login、非adminなら / にリダイレクト
        ├── 展覧会登録(/admin/exhibitions)
        ├── 美術館登録(/admin/museums)
        └── 編集部コメント管理(/admin/editorial)
```

---

## 6. 機能詳細設計

---

### 6.1 認証機能

#### 6.1.1 新規登録（/register）

**概要:** ユーザーがメールアドレス・パスワード・ユーザー情報を入力してアカウントを作成します。メール確認後に利用開始できます。

**関連ファイル:**
- 画面: `app/(auth)/register/page.tsx`
- メール確認後の処理: `app/auth/callback/route.ts`
- プロフィール自動作成トリガー: `supabase/migrations/009_profile_trigger.sql`

**入力項目:**

| 項目名（画面表示） | フィールド名 | 必須 | バリデーション |
|-----------------|------------|------|-------------|
| ユーザー名（表示名） | display_name | ○ | 1〜30文字 |
| お住まいの都道府県 | prefecture | 任意 | 都道府県セレクト |
| メールアドレス | email | ○ | メール形式 |
| パスワード | password | ○ | 8文字以上（`minLength=8`） |

> **ユーザーID（username）は登録画面では入力させない。** 登録時に `user_${ランダム8文字}` を自動生成してメタデータに渡す。ユーザーが任意の ID に変更したい場合はマイページのプロフィール編集で後から変更する（§6.7 参照）。

**処理フロー:**

```
① ユーザーが入力してボタンを押す
② supabase.auth.signUp() を呼び出す
    - email / password で Supabase Auth にユーザーを作成
    - options.data = { username(自動生成), display_name, prefecture } でメタデータに保存
    - options.emailRedirectTo = `${origin}/auth/callback`
③ Supabase が確認メールを送信する
    - メール内のリンクは /auth/callback?code=xxx という URL
④ 「確認メールを送信しました」画面を表示する
⑤ ユーザーがメール内リンクをクリックする
⑥ /auth/callback が code パラメータを受け取る
⑦ supabase.auth.exchangeCodeForSession(code) でセッションを確立する
    - 成功 → /mypage（または next パラメータ）へ、失敗 → /login?error=confirmation_failed
⑧ DB トリガー（on_auth_user_created）が自動で profiles を INSERT する
    ※ トリガーは手順②の auth.users INSERT 時点で発火している
```

**エラーケース:**
- パスワードが短すぎる → Supabase Auth がエラー返却 → ブラウザにエラーメッセージを表示
- 確認リンクの検証失敗 → `/login?error=confirmation_failed` に遷移しエラー表示

**profiles テーブルへの書き込みについて:**
新規登録時に profiles レコードを作るのは、DB のトリガー（`handle_new_user` 関数）です。この関数は `SECURITY DEFINER` で動作するため RLS を通らずに profiles を INSERT できます。ユーザーメタデータ（`raw_user_meta_data`）から `username`・`display_name`・`prefecture` を読み取って INSERT します（`012_add_profile_prefecture.sql` で prefecture 対応済み）。

---

#### 6.1.2 ログイン（/login）

**概要:** 登録済みのメールアドレスとパスワードでログインします。

**関連ファイル:**
- 画面: `app/(auth)/login/page.tsx`

**入力項目:**

| 項目名 | フィールド名 | 必須 |
|-------|------------|------|
| メールアドレス | email | ○ |
| パスワード | password | ○ |

**処理フロー:**

```
① ユーザーがメール・パスワードを入力してボタンを押す
② supabase.auth.signInWithPassword() を呼び出す
③ 成功した場合 → Cookie にセッションが保存される
   → URL の next パラメータに指定されたページへ遷移（デフォルトは /mypage）
④ 失敗した場合 → 「メールアドレスまたはパスワードが正しくありません」を表示
```

**補足:** `/mypage` や `/admin` などのページにログインなしでアクセスすると、`middleware.ts` が `/login?next=/mypage` のように next パラメータ付きでリダイレクトします。ログイン成功後は元のページに戻ります。

---

#### 6.1.3 ログアウト

マイページの「ログアウト」ボタンから実行します。`supabase.auth.signOut()` を呼んでセッションを破棄し、`/login` ページに遷移します。

---

### 6.2 展覧会一覧（/exhibitions）

**概要:** 全国の展覧会を一覧表示します。フィルタ・ソート機能があります。

**関連ファイル:**
- ページ: `app/exhibitions/page.tsx`（Server Component）
- フィルターUI: `components/exhibitions/ExhibitionFilters.tsx`（Client Component）
- カード表示: `components/exhibitions/ExhibitionCard.tsx`

**表示するデータ:**
- `exhibitions` テーブルから全展覧会を取得
- `museums` テーブル（開催地情報）と `exhibition_tags` → `tags` テーブル（タグ情報）を JOIN して取得

**フィルタ・ソートの仕組み:**
フィルタ条件は URL のクエリパラメータ（`?prefecture=東京都&statuses=ongoing&sort=ending_soon&date=2026-07-01` など）として管理されます。ページにアクセスするたびにサーバー側でパラメータを読み取ってDBに絞り込みクエリを実行します。

ExhibitionFilters.tsx の UI 構成:
- Row 1: キーワード入力（× クリアボタン付き）
- Row 2: ステータスピルボタン（開催予定/開催中/終了） + 日付モーダル + 都道府県モーダル + ソートピルボタン
- ソートは `default`（開始日順）・`ending_soon`（終了が近い順）・`popular`（行きたい数降順）の3択ピル

| パラメータ | 内容 | 選択肢 |
|-----------|------|--------|
| q | キーワード | 任意の文字列 |
| prefecture | 都道府県 | 都道府県名または空（全国） |
| statuses | 開催状況（複数可） | `upcoming`・`ongoing`・`ended` のカンマ区切り |
| date | 日付フィルタ | YYYY-MM-DD 形式 |
| sort | ソート順 | `default`（開始日昇順）、`ending_soon`（終了間近順）、`popular`（行きたい数降順） |

**ステータス計算:**
DBに `status` カラムはありません（削除済み）。ステータスは `start_date` / `end_date` と今日の日付を比較して動的に計算します。

```
本日 > end_date   → 「終了」
本日 < start_date → 「開催予定」
それ以外          → 「開催中」
```

---

### 6.3 展覧会詳細（/exhibitions/[id]）

展覧会詳細ページは本システムの中心的な画面です。「行った」登録・口コミ投稿・「行きたい」登録がすべてこの画面で行われます。

**関連ファイル:**
- ページ（サーバー処理）: `app/exhibitions/[id]/page.tsx`（Server Component）
- 状態管理ハブ: `components/exhibitions/ExhibitionActionsClient.tsx`（Client Component）
- Server Actions（DB操作）: `app/exhibitions/[id]/actions.ts`
- 「行った」ボタン: `components/exhibitions/VisitButton.tsx`
- 「行った」登録フォーム: `components/exhibitions/VisitRegistrationForm.tsx`
- 「行きたい」ボタン: `components/exhibitions/WishlistButton.tsx`
- 口コミ: `components/reviews/ReviewSection.tsx`

**コンポーネント階層と責務:**

```
app/exhibitions/[id]/page.tsx（Server Component）
  ├── DBからデータ取得（展覧会・訪問記録・ウィッシュリスト・口コミ・関連展覧会）
  ├── Breadcrumb（ホーム > 展覧会を探す > タイトル）
  └── ExhibitionActionsClient（Client Component）
        ├── 状態を管理: visit（訪問記録）/ reviews（口コミ一覧）/ visitFormOpen（フォーム開閉）
        ├── VisitButton（「行った」ボタン・解除ボタン）
        ├── VisitRegistrationForm（訪問登録フォーム）← visitFormOpen が true のときのみ表示
        ├── WishlistButton（「行きたい」ボタン + トースト通知）
        └── ReviewSection（口コミ表示・投稿フォーム）
              ├── フォーム非表示条件: existingVisit がない場合はグレーオーバーレイを表示
              └── TagAggregateDisplay（みんなの評価 — 3カテゴリ集計）
```

「この美術館の他の展覧会」と「[都道府県]で開催中の展覧会」のセクションも同ページ内に表示されます（Server Component として page.tsx 内で直接描画）。

**ExhibitionActionsClient の役割:**
`visit` と `reviews` の状態を一元管理する「ハブ」コンポーネントです。子コンポーネントが訪問登録・口コミ投稿を行うと、Server Action の戻り値（最新データ）を受け取って状態を更新し、画面を再描画します。これにより、ページ全体を再読み込みせずにリアルタイムで表示が更新されます。

---

#### 6.3.1 「行った」登録

**概要:** ユーザーが展覧会を訪問したことを記録します。入場時間帯・混雑度などの基本情報を必須入力させます。オプションで口コミも同時に投稿できます。

**入力項目:**

| 項目 | 種別 | 必須 | 選択肢 |
|------|------|------|--------|
| 訪問日 | 日付入力 | ○ | 本日以前の日付 |
| 混雑感 | ラジオボタン | ○ | すいてた / 普通 / 混んでた |
| 滞在時間 | ラジオボタン | ○ | 1時間未満 / 1〜2時間 / 2時間以上 |
| 口コミタグ（3カテゴリ） | トグルボタン | 任意 | 複数選択可 |
| 感想 | テキスト入力 | 任意 | 自由記述 |

**処理フロー（「行った登録」ボタン）:**

```
① 訪問日と2つのラジオ項目（混雑感・滞在時間）がすべて入力されていることを確認
   → 未入力の場合、エラーメッセージを表示して終了
② 口コミ欄（タグまたは感想）に何か入力されているか確認
   → 入力されている場合、確認ダイアログを表示「口コミは投稿されませんがよろしいですか？」
   → 「戻る」を押した場合は何もしない
   → 「OK」を押した場合は③へ進む
③ registerVisitAction(exhibitionId, visitedDate, { visit_time, entry_wait }) を呼び出す（口コミなし）
④ Server Action 内で処理:
   a. ログイン確認（未ログインならエラー）
   b. visits テーブルに INSERT（訪問記録を登録）
   c. reviews テーブルに UPSERT（visit_time・entry_wait のみ・感想は空・タグは空で保存）
   d. is_holiday（土日祝フラグ）を自動判定して保存
   e. 最新の口コミ一覧を返す
⑤ ExhibitionActionsClient の状態（visit・reviews）を更新
⑥ フォームを閉じて「行った済み」の状態を表示
```

**処理フロー（「登録＆口コミを投稿する」ボタン）:**

```
① ①と同じバリデーション
② registerVisitAction(exhibitionId, visitedDate, { visit_time, entry_wait }, { tags, body }) を呼び出す
③ Server Action 内で処理:
   a〜d は同じ
   e. ただし tags と body も一緒に reviews に保存する
④〜⑥ は同じ
```

**土日祝判定:**
`lib/holidays.ts` の `isHoliday(dateStr)` 関数が訪問日を判定します。土曜・日曜または `HOLIDAY_SET`（2023〜2028年の祝日リスト）に含まれる日であれば `true` を返します。この結果が `reviews.is_holiday` カラムに保存されます。

**関連する Server Action:** `registerVisitAction`（`app/exhibitions/[id]/actions.ts`）

---

#### 6.3.2 「行った」解除

**概要:** 訪問登録を取り消します。口コミも同時に削除されます。

**処理フロー:**

```
① 「行った済み」ボタンをクリック
② 確認ダイアログを表示「「行った」を解除すると口コミも削除されます。よろしいですか？」
③ 「解除する」をクリック → deregisterVisitAction を呼び出す
④ Server Action 内で処理:
   a. reviews テーブルから該当ユーザー・展覧会の口コミを DELETE
   b. visits テーブルから該当の訪問記録を DELETE
   c. 最新の口コミ一覧を返す（空になる）
⑤ ExhibitionActionsClient の状態（visit=null・reviews=[]）を更新
```

**関連する Server Action:** `deregisterVisitAction`（`app/exhibitions/[id]/actions.ts`）

---

#### 6.3.3 口コミ投稿・修正

**概要:** 「行った」登録後に口コミを詳しく投稿したり、既存の口コミを修正したりします。

**表示条件:**
- `visit`（訪問記録）が存在する場合のみ投稿フォームを表示します
- `myReview`（自分の口コミ）が存在する場合は「口コミを修正する」ボタンが表示されます

**表示条件:**
- 「行った」登録（`existingVisit`）がない場合、口コミフォームの代わりにグレーオーバーレイを表示し、「行ったを記録する」ボタンで訪問登録フォームにスクロールさせる（`onScrollToVisitButton` コールバック経由）

**入力項目:**

| 項目 | 種別 | 説明 |
|------|------|------|
| 混雑感・滞在時間のラジオ値 | ラジオボタン | 「行った」登録時の値で初期表示。修正可能 |
| 口コミタグ（3カテゴリ） | トグルボタン | 展示の印象・こんな人に・施設メモ。複数選択可 |
| 感想 | テキスト入力 | 自由記述 |

**投稿可能条件（canSubmit）:**
以下のいずれか1つ以上が満たされている場合に投稿ボタンが有効になります：
- タグが1つ以上選択されている
- 感想テキストが1文字以上入力されている
- ラジオ項目のいずれかが設定されている

**処理フロー:**

```
① 「口コミを書く」または「口コミを修正する」ボタンをクリック
② フォームが開く
   - 既存の口コミがある場合、そのタグ・テキスト・ラジオ値でフォームを初期化
③ 内容を入力して「投稿する」ボタンをクリック
④ submitReviewAction(exhibitionId, input) を呼び出す
⑤ Server Action 内で処理:
   a. ログイン確認
   b. reviews テーブルに UPSERT（同一 user_id・exhibition_id の場合は更新）
   c. ※ is_holiday は変更しない（登録時の値を保持）
   d. 最新の口コミ一覧を返す
⑥ ExhibitionActionsClient の reviews 状態を更新
⑦ フォームを閉じる
```

**関連する Server Action:** `submitReviewAction`（`app/exhibitions/[id]/actions.ts`）

---

#### 6.3.4 「行きたい」登録・解除

**概要:** 行きたい展覧会をブックマークします。ボタンをトグル（クリックするたびに登録↔解除）します。

**関連ファイル:** `components/exhibitions/WishlistButton.tsx`

**処理フロー:**

```
【登録する場合】
① 「行きたい」ボタンをクリック（wishlist = null の状態）
② ログイン確認 → 未ログインなら /login にリダイレクト
③ supabase.from("wishlists").insert({ user_id, exhibition_id }) を実行
④ wishlist 状態・wishlistCount を更新して表示を変える

【解除する場合】
① 「行きたい済み」ボタンをクリック（wishlist が存在する状態）
② supabase.from("wishlists").delete().eq("id", wishlist.id) を実行
③ wishlist 状態・wishlistCount を更新して表示を変える
```

**wishlist_count の同期:**
`exhibitions.wishlist_count` カラムは DB トリガー（`trg_sync_exhibition_wishlist_count`）によって、wishlists テーブルへの INSERT/DELETE のたびに自動的に±1 されます。画面上のカウントは、アクション後にコンポーネント内の state を更新することで即座に反映されます。

---

#### 6.3.5 口コミの集計表示（みんなの評価）

**概要:** その展覧会に投稿されたすべての口コミのタグを集計し、カテゴリ別の上位3件を「みんなの評価」として表示します（3カテゴリ: 展示の印象・こんな人に・施設メモ）。

**ロジック（ReviewSection 内の TagAggregateDisplay コンポーネント）:**
```
全レビューの tags 配列を展開 → TOGGLE_CATEGORIES のカテゴリ別にグループ化 → 各タグの出現回数をカウント → 上位3件を表示
```

---

### 6.4 美術館一覧（/museums）

**概要:** 全国の美術館を地方・都道府県別に一覧表示します。

**関連ファイル:**
- ページ: `app/museums/page.tsx`（Server Component）
- 地方別ナビ: `components/museums/MuseumRegionNav.tsx`

**表示の仕組み:**
`museums` テーブルから全館を取得し、`prefecture`（都道府県）でグルーピングします。地方は以下の6グループに分類します（`app/museums/page.tsx` 内の `REGIONS` 定義）：
- 北海道・東北（北海道、青森県、岩手県、宮城県、秋田県、山形県、福島県）
- 関東（茨城県、栃木県、群馬県、埼玉県、千葉県、東京都、神奈川県）
- 北陸・中部（新潟県、富山県、石川県、福井県、山梨県、長野県、岐阜県、静岡県、愛知県、**三重県**）
- 関西（滋賀県、京都府、大阪府、兵庫県、奈良県、和歌山県）
- 中四国（鳥取県、島根県、岡山県、広島県、山口県、徳島県、香川県、愛媛県、高知県）
- 九州・沖縄（福岡県、佐賀県、長崎県、熊本県、大分県、宮崎県、鹿児島県、沖縄県）

美術館が1館も存在しない地方・都道府県は表示されません。

> **⚠️ エリア定義の二重管理（要注意）:** 美術館一覧（`app/museums/page.tsx`）は上記6区分を**ファイル内にインライン定義**しているのに対し、トップページのエリアフィルター（`AreaFilterBar`）は `lib/regions.ts` の**別定義**（7区分：北陸・甲信越／東海 に分割、三重県は「東海」）を使用している。両者は区分名・三重県の所属が一致しないため、将来的に `lib/regions.ts` へ一本化するのが望ましい。

---

### 6.5 美術館詳細（/museums/[id]）

**概要:** 美術館の詳細情報と、その美術館で開催中・開催予定の展覧会を表示します。

**関連ファイル:**
- ページ: `app/museums/[id]/page.tsx`（Server Component）

**表示するデータ:**
- `museums` テーブルから対象館の情報を取得
- `exhibitions` テーブルから該当 `museum_id` の全展覧会を取得し、開催中・開催予定・終了済みに分けて表示

**Google マップ表示:**
美術館の位置情報（`latitude` / `longitude`）がある場合、Google マップを埋め込み表示します。緯度経度がない場合は `address`（住所）、それもない場合は館名を Google マップのクエリに使います。`GOOGLE_MAPS_API_KEY` 環境変数が設定されていない場合、マップは表示されません。

---

### 6.6 美術館マップ（/museums/map）

**概要:** 緯度・経度が登録されている美術館を全国マップ上にピン表示します。

**関連ファイル:**
- ページ: `app/museums/map/page.tsx`（Server Component）
- マップ描画: `components/museums/MuseumMapView.tsx`（Client Component）

**データ取得:**
- `latitude` / `longitude` が NULL でない美術館のみを取得
- `end_date` が本日以降の展覧会（開催中・開催予定）を取得し、美術館と紐付ける

**マーカーの色分け:**
| 状況 | マーカー色 |
|------|-----------|
| 開催中の展覧会あり | オレンジ |
| 開催予定の展覧会のみ | 青（#5C76F6） |
| 展覧会なし | グレー（#90A1B9） |

マーカーをクリックすると美術館名と展覧会情報が InfoWindow（吹き出し）に表示されます。

---

### 6.7 マイページ（/mypage）

**概要:** ログインユーザー自身のプロフィール確認・編集、訪問記録、「行きたい」リストを管理します。

**関連ファイル:**
- ページ: `app/mypage/page.tsx`（Server Component）
- プロフィール UI: `components/mypage/ProfileSection.tsx`（Client Component）
- Server Actions: `app/mypage/actions.ts`（`updateProfileAction`・`updateEmailAction`）

**認証:**
未ログインの場合は `/login` にリダイレクトします（`middleware.ts` が処理）。

**表示するデータ（表示順）:**

| # | セクション | 取得するテーブル | 内容 |
|---|-----------|---------------|------|
| 1 | プロフィール（`ProfileSection`） | profiles | アバター・表示名・ユーザー名（@xxx）・自己紹介 |
| 2 | マイカレンダー（`CalendarSection`） | visits + wishlists + exhibitions | 訪問日・行きたいリストをカレンダー表示 |
| 3 | 行きたいリスト（`WishlistSection`） | wishlists + exhibitions + museums | ウィッシュリストの一覧（新しい順）。3件プレビュー＋展開 |
| 4 | フォロー中の美術館（導線カード） | museum_follows | 「◯館をフォロー中」の1カード。押下で `/mypage/follows` へ遷移（一覧は展開しない） |
| 5 | 訪問記録（`VisitHistorySection`） | visits + reviews + exhibitions + museums | 口コミ本文・タグ・いいね数付きの訪問一覧。5件プレビュー＋展開 |
| 6 | 訪問サマリー | visits + museums | 「直近1年間の訪問 ◯回 · ◯館」を1行で表示 |

> **セクション非表示ルール:** 行きたいリスト・訪問記録・フォロー導線はいずれも**0件でもセクション自体は表示**し、空メッセージまたは「0館をフォロー中」を出す（丸ごと非表示にする分岐はない）。訪問サマリーの「◯回」は直近1年の訪問件数、「◯館」は全期間の訪問美術館ユニーク数（両者で集計期間が揃っていない実装上の注意点あり）。

**プロフィール編集パネル（ProfileSection）:**
ヘッダー右の「プロフィール編集」ボタンでモーダルが開き、内部は縦2段のフォーム構成。ログアウトは別モーダル、アバター変更はヘッダーの画像から行う。

| 要素 | 内容 |
|---|------|
| フォーム1段目「プロフィール」 | 表示名（display_name）／**ユーザーID（username）**／お住まいの都道府県（prefecture）／自己紹介（bio）を編集し「保存する」（`updateProfileAction`） |
| フォーム2段目「メールアドレス変更」 | 現在のメール表示 → 新メール入力 → 「確認メールを送信」（`updateEmailAction`）。成功時に新アドレスへ確認メール |
| アバター画像 | ヘッダーの画像をタップしてファイル選択。200×200px にセンタークロップ（品質0.85 JPEG）し `avatars` バケットへアップロード（`upsert`） |
| ログアウト | ヘッダーの「ログアウト」ボタン → 確認モーダル → `supabase.auth.signOut()` 後 `window.location.href = "/"` |

**仕様詳細:**
- **ユーザーID（`username`）は変更可能**（`updateProfileAction`）。バリデーション: 英数字・アンダースコアのみ・3〜30文字（`/^[a-zA-Z0-9_]{3,30}$/`）・重複不可（他ユーザーと同一なら拒否）。空欄のまま保存すると username は据え置き
- 訪問記録セクションには「行った」に紐づく口コミのみ表示（口コミなし訪問も表示）
- 自分の口コミのいいね数は表示するが、いいねボタンは非表示（自分の口コミにはいいね不可）

---

### 6.8 管理機能（/admin）

**概要:** 展覧会・美術館を新規登録し、AI編集部コメントを管理します。`profiles.role = 'admin'` のユーザーのみ利用可能です。

**関連ファイル:**
- 管理メニュー: `app/admin/page.tsx`
- 展覧会登録ページ: `app/admin/exhibitions/page.tsx`
- 美術館登録ページ: `app/admin/museums/page.tsx`
- 編集部コメント管理: `app/admin/editorial/page.tsx` + `GenerateButton.tsx`
- AI生成 API: `app/api/exhibitions/[id]/generate-editorial/route.ts`

**展覧会登録の主な機能:**
- 展覧会の基本情報入力（タイトル・開催美術館・期間・入場料・公式URL・説明文）
- ポスター画像のアップロード（Supabase Storage の `exhibition-images` バケットに保存）
- 展覧会タグの選択（複数可）
- 公式URLを入力するとOGP情報（タイトル・説明・画像）を自動取得して入力を補完する機能

**美術館登録の主な機能:**
- 美術館の基本情報入力（館名・都道府県・住所・電話・URL）
- Google Places API を利用した美術館検索と情報の自動補完
- 緯度・経度の自動取得（マップ表示に必要）

**編集部コメント管理の主な機能:**
- 終了済みを除く展覧会を「未生成」「生成済み」に分けて一覧表示
- 「生成」「再生成」ボタンで `POST /api/exhibitions/[id]/generate-editorial` を呼び出し
- Tavily で Web 検索 → Claude（`claude-sonnet-5`）で解説文生成 → DB 保存
- 生成には 10〜20 秒程度かかる

---

## 7. 共通処理

### 7.1 ステータス計算

アプリ全体で展覧会のステータス（開催中・開催予定・終了）は DB から読み取らず、毎回以下のロジックで動的に計算します。

```typescript
const today = new Date().toISOString().split("T")[0]  // "2026-06-25" 形式

const status =
  exhibition.end_date < today   ? "ended"    // 終了
  exhibition.start_date > today ? "upcoming" // 開催予定
                                : "ongoing"  // 開催中
```

### 7.2 祝日判定（lib/holidays.ts）

訪問日が平日か土日祝かを判定します。`registerVisitAction` 内で呼び出され、結果は `reviews.is_holiday` に保存されます。

```
isHoliday(dateStr) の処理:
  1. HOLIDAY_SET（2023〜2028年の国民の祝日・振替休日）に含まれているか確認
  2. または土曜（6）・日曜（0）かどうか確認
  → どちらか当てはまれば true を返す
```

口コミカードでは `is_holiday` の値に応じて「平日」（黒）または「土日・祝」（赤）を表示します。

### 7.3 Server Action の戻り値パターン

すべての Server Action は以下の形式でオブジェクトを返します。

```typescript
// 成功した場合
return { visit: ..., reviews: [...] }

// 失敗した場合
return { error: "エラーメッセージ" }
```

呼び出し元（Client Component）は `error` プロパティがあるかどうかを確認してエラー表示を行います。

### 7.4 プロフィール取得（fetchReviews）

`reviews` テーブルを取得する際、**PostgREST の埋め込み JOIN（`profile:profiles(...)`）はこのプロジェクトでは認識されない**ため、`fetchReviews`（`app/exhibitions/[id]/actions.ts`）は口コミ本体・プロフィール・自分のいいねを**3クエリに分けて手動マージ**しています（コード内コメントにも明記）。

```typescript
// ① 口コミ本体
const { data: rows } = await supabase.from("reviews").select("*")
  .eq("exhibition_id", exhibitionId).order("created_at", { ascending: false })
// ② 投稿者プロフィールを user_id でまとめて取得しマージ
const userIds = [...new Set(rows.map(r => r.user_id))]
const { data: profiles } = await supabase.from("profiles")
  .select("id, username, display_name").in("id", userIds)
// ③ ログイン中なら自分のいいねを取得し liked_by_me を付与
const { data: likes } = await supabase.from("review_likes")
  .select("review_id").eq("user_id", user.id).in("review_id", reviewIds)
```

> **補足:** `010_fk_to_profiles.sql` で `reviews.user_id → profiles(id)` の FK 自体は設定済みだが、PostgREST のスキーマキャッシュ上でリレーションが解決されず埋め込み JOIN が使えないため、トップページ（`app/page.tsx`）・展覧会詳細ページ・`fetchReviews` のいずれも同じ手動マージ方式を採用している。

### 7.5 口コミへのいいね（ReviewLikeButton）

**概要:** ログインユーザーが他ユーザーの口コミに「いいね」を付けられます。トグル式で、もう一度押すと解除されます。

**関連ファイル:**
- UI コンポーネント: `components/reviews/ReviewLikeButton.tsx`（Client Component）
- Server Action: `app/reviews/actions.ts`（`toggleLikeAction`）

**DB の仕組み:**
`review_likes` テーブルに `(user_id, review_id)` の UNIQUE 制約があり、1ユーザー1口コミに1いいねのみ。`trg_sync_review_likes_count` トリガーが INSERT/DELETE に反応して `reviews.likes_count` を自動±1 更新する。

**処理フロー:**

```
① ハートボタンをクリック（ログイン済みの場合）
② オプティミスティック更新: ローカル state（liked/count）を即時更新して UI に反映
③ toggleLikeAction(reviewId) を呼び出す
   - 既存の review_likes レコードがあれば DELETE（いいね解除）
   - なければ INSERT（いいね）
   - DB トリガーが reviews.likes_count を自動更新
④ 返却値の { liked, likes_count } で state を確定値に同期
⑤ エラーの場合はオプティミスティック更新を元に戻す
```

**表示ルール:**
| 状況 | 表示 |
|------|------|
| 他ユーザーの口コミ（ログイン済み） | ハートボタン + カウント（いいね済みなら赤） |
| 他ユーザーの口コミ（未ログイン） | ハートボタン（無効状態）。ホバーで「ログインするといいねできます」 |
| 自分の口コミ | ボタン非表示。いいね数が1以上の場合のみ数を表示 |

**表示箇所:** 展覧会詳細ページ・トップページ新着口コミ・マイページ訪問記録（自分の口コミ）

---

### 7.6 グローバルヘッダー（Header / MobileMenu）

**関連ファイル:**
- `components/ui/Header.tsx`（Server Component）
- `components/ui/MobileMenu.tsx`（Client Component）

**PC（md 以上）:** ナビリンク（アートめぐりとは？ / 展覧会を探す / 美術館一覧）をインラインで表示。ログイン状態に応じてマイページリンクまたはログイン・新規登録ボタンを表示。

**スマートフォン（md 未満）:** ナビリンクを非表示にし、ハンバーガーアイコンを表示。タップすると**画面右側から幅 `w-48`（12rem）のドロワー**がスライドイン（`flex-row-reverse` で配置し、左側は半透明オーバーレイ）。ドロワー内にナビリンクと認証ボタンを配置。pathname 変化時に自動クローズ、開放中は `document.body.style.overflow = "hidden"` でスクロールロック。

---

### 7.7 認証ガード（middleware.ts）

`middleware.ts` はすべての HTTP リクエストに対して実行されます。

- `/mypage/**` または `/admin/**` へのリクエストかどうかを確認
- Supabase のセッション Cookie を検証
- セッションがない（未ログイン）場合 → `/login?next=元のURL` にリダイレクト
- セッションがある場合 → リクエストを通過させつつ、Cookie の有効期限を延長（`updateSession()`）
- **adminロールチェック:** ミドルウェアは認証の有無のみ確認。ロールチェックは `/admin` 配下の各 Server Component で個別に実施（`profiles.role !== 'admin'` なら `/` にリダイレクト）
