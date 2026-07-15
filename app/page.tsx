import { createClient } from "@/lib/supabase/server"
import Link from "next/link"
import ExhibitionCard from "@/components/exhibitions/ExhibitionCard"
import ReviewLikeButton from "@/components/reviews/ReviewLikeButton"
import AreaFilterBar from "@/components/home/AreaFilterBar"
import { getRegionByPrefecture, getPrefecturesByRegion } from "@/lib/regions"
import type { Exhibition } from "@/types/database"

interface RawReview {
  id: string
  user_id: string
  body: string
  favorite: string | null
  body_public: boolean
  tags: string[] | null
  visit_time: string | null
  entry_wait: string | null
  comfort: string | null
  is_holiday: boolean | null
  likes_count: number
  created_at: string
  exhibition: { id: string; title: string; poster_image_url: string | null; museum: { name: string; prefecture: string } } | null
}

interface HomeReview extends RawReview {
  profile: { display_name: string | null; username: string } | null
  liked_by_me?: boolean
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ area?: string }>
}) {
  const { area: areaParam } = await searchParams
  const supabase = await createClient()
  const today = new Date().toISOString().split("T")[0]!
  const twoMonthsLater = new Date()
  twoMonthsLater.setMonth(twoMonthsLater.getMonth() + 2)
  const twoMonthsLaterStr = twoMonthsLater.toISOString().split("T")[0]!

  const { data: { user } } = await supabase.auth.getUser()

  // エリアフィルターの決定（URLパラメータ優先、未設定時はログインユーザーの都道府県から判定）
  let activeArea: string | null = typeof areaParam === "string" ? areaParam || null : null
  if (activeArea === null && user) {
    const { data: userProfile } = await supabase
      .from("profiles")
      .select("prefecture")
      .eq("id", user.id)
      .single()
    if (userProfile?.prefecture) {
      activeArea = getRegionByPrefecture(userProfile.prefecture)
    }
  }

  // フォロー中美術館の展覧会取得
  let followedExhibitions: Exhibition[] = []
  if (user) {
    const { data: followedData } = await supabase
      .from("museum_follows" as never)
      .select("museum_id")
      .eq("user_id", user.id) as { data: { museum_id: string }[] | null }
    const followedIds = (followedData ?? []).map((f) => f.museum_id)
    if (followedIds.length > 0) {
      const { data: followedRaw } = await supabase
        .from("exhibitions")
        .select("*, museum:museums(*)")
        .in("museum_id", followedIds)
        .gte("end_date", today)
        .order("start_date", { ascending: true })
        .limit(8)
      followedExhibitions = (followedRaw ?? []) as unknown as Exhibition[]
    }
  }

  // エリアに属する美術館IDを取得
  let areaMuseumIds: string[] | null = null
  if (activeArea) {
    const areaPrefs = getPrefecturesByRegion(activeArea)
    const { data: areaMuseums } = await supabase
      .from("museums")
      .select("id")
      .in("prefecture", areaPrefs)
    areaMuseumIds = (areaMuseums ?? []).map((m: { id: string }) => m.id)
  }

  const skipQuery = areaMuseumIds !== null && areaMuseumIds.length === 0

  // 展覧会クエリ構築
  let ongoingQ = supabase
    .from("exhibitions")
    .select("*, museum:museums(*)")
    .lte("start_date", today)
    .gte("end_date", today)
    .order("wishlist_count", { ascending: false })
    .limit(8)
  if (areaMuseumIds && areaMuseumIds.length > 0) {
    ongoingQ = ongoingQ.in("museum_id", areaMuseumIds)
  }

  let upcomingQ = supabase
    .from("exhibitions")
    .select("*, museum:museums(*)")
    .gt("start_date", today)
    .lte("start_date", twoMonthsLaterStr)
    .order("wishlist_count", { ascending: false })
    .limit(8)
  if (areaMuseumIds && areaMuseumIds.length > 0) {
    upcomingQ = upcomingQ.in("museum_id", areaMuseumIds)
  }

  const [ongoingResult, upcomingResult, reviewsResult] = await Promise.all([
    skipQuery ? Promise.resolve({ data: [] as unknown[], error: null }) : ongoingQ,
    skipQuery ? Promise.resolve({ data: [] as unknown[], error: null }) : upcomingQ,
    supabase
      .from("reviews")
      .select("id, user_id, body, favorite, body_public, tags, visit_time, entry_wait, comfort, is_holiday, likes_count, created_at, exhibition:exhibitions(id, title, poster_image_url, museum:museums(name, prefecture))")
      .order("created_at", { ascending: false })
      .limit(20),
  ])

  if (reviewsResult.error) {
    console.error("[HomePage] reviews query error:", JSON.stringify(reviewsResult.error))
  }

  const ongoingExhibitions = (ongoingResult.data ?? []) as unknown as Exhibition[]
  const upcomingExhibitions = (upcomingResult.data ?? []) as unknown as Exhibition[]
  const rawReviews = ((reviewsResult.data ?? []) as unknown as RawReview[])
    .filter((r) => r.body_public)
    .slice(0, 3)

  let reviews: HomeReview[] = []
  if (rawReviews.length > 0) {
    const userIds = [...new Set(rawReviews.map((r) => r.user_id))]
    const { data: profileData, error: profileError } = await supabase
      .from("profiles")
      .select("id, display_name, username")
      .in("id", userIds)

    if (profileError) {
      console.error("[HomePage] profiles query error:", JSON.stringify(profileError))
    }

    const profileMap = Object.fromEntries(
      (profileData ?? []).map((p) => [p.id, { display_name: p.display_name, username: p.username }])
    )

    let likedSet = new Set<string>()
    if (user) {
      const reviewIds = rawReviews.map((r) => r.id)
      const { data: userLikes } = await supabase
        .from("review_likes")
        .select("review_id")
        .eq("user_id", user.id)
        .in("review_id", reviewIds)
      likedSet = new Set((userLikes ?? []).map((l) => l.review_id as string))
    }

    reviews = rawReviews.map((r) => ({
      ...r,
      profile: profileMap[r.user_id] ?? null,
      liked_by_me: likedSet.has(r.id),
    }))
  }

  return (
    <div>
      {/* ヒーロー（バナーバー） */}
      <section className="border-b border-warm-border bg-cream">
        <div className="max-w-5xl mx-auto px-6 py-5 flex items-center justify-between gap-6">
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-foreground leading-tight shrink-0">
            美術館へ、今週末。
          </h1>
          <div className="flex items-center gap-3 shrink-0">
            <Link
              href="/exhibitions"
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full
                         bg-terracotta text-white font-display font-medium text-sm tracking-wide
                         hover:bg-terracotta-hover transition-colors"
            >
              展覧会を探す
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5">
                <path fillRule="evenodd" d="M3 10a.75.75 0 0 1 .75-.75h10.638L10.23 5.29a.75.75 0 1 1 1.04-1.08l5.5 5.25a.75.75 0 0 1 0 1.08l-5.5 5.25a.75.75 0 1 1-1.04-1.08l4.158-3.96H3.75A.75.75 0 0 1 3 10Z" clipRule="evenodd" />
              </svg>
            </Link>
            <Link
              href="/museums/map"
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-full
                         border border-warm-border text-warm-gray font-display font-medium text-sm tracking-wide
                         hover:border-terracotta/40 hover:text-terracotta transition-colors"
            >
              マップ
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5">
                <path fillRule="evenodd" d="m9.69 18.933.003.001C9.89 19.02 10 19 10 19s.11.02.308-.066l.002-.001.006-.003.018-.008a5.741 5.741 0 0 0 .281-.14c.186-.096.446-.24.757-.433.62-.384 1.445-.966 2.274-1.765C15.302 15.57 17 13.162 17 10a7 7 0 1 0-14 0c0 3.162 1.698 5.57 3.354 7.185a13.46 13.46 0 0 0 2.274 1.765 11.369 11.369 0 0 0 1.02.56l.018.008.006.003ZM10 11.25a1.25 1.25 0 1 0 0-2.5 1.25 1.25 0 0 0 0 2.5Z" clipRule="evenodd" />
              </svg>
            </Link>
          </div>
        </div>
      </section>

      <div className="max-w-5xl mx-auto px-4 py-14">

        {/* フォロー中の美術館の展覧会 */}
        {followedExhibitions.length > 0 && (
          <section className="mb-16">
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-end gap-4">
                <span className="text-5xl font-serif font-bold text-gold/40 leading-none select-none" aria-hidden>
                  ★
                </span>
                <div>
                  <p className="text-xs tracking-[0.35em] text-gold font-display mb-0.5">
                    FOLLOWED MUSEUMS
                  </p>
                  <h2 className="font-serif text-2xl font-bold text-foreground">
                    フォロー中の美術館の展覧会
                  </h2>
                </div>
              </div>
              <Link
                href="/exhibitions?followed=1"
                className="text-sm text-warm-brown hover:text-terracotta transition-colors shrink-0"
              >
                すべて見る →
              </Link>
            </div>
            <div className="flex gap-4 overflow-x-auto pb-3 -mx-4 px-4 sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
              {followedExhibitions.map((e) => (
                <div key={e.id} className="min-w-[240px] w-[240px] shrink-0 flex flex-col">
                  <ExhibitionCard exhibition={e} />
                </div>
              ))}
            </div>
          </section>
        )}

        {/* エリアフィルター（sticky）＋ 01・02セクションを同一コンテナに入れる
            CSS sticky はコンテナ範囲内にしか効かないため、コンテナが終わると自然に外れる */}
        <div>
          <div className="sticky top-14 z-40 bg-cream/95 backdrop-blur-sm border-b border-warm-border -mx-4 px-4 py-3 sm:-mx-0 sm:px-0">
            <AreaFilterBar activeArea={activeArea} />
          </div>

          {/* 開催中の注目の展示会 */}
          {ongoingExhibitions.length > 0 && (
            <section className="mt-10 mb-16">
              <div className="flex items-center justify-between mb-8">
                <div className="flex items-end gap-4">
                  <span className="text-5xl font-serif font-bold text-gold/40 leading-none select-none" aria-hidden>
                    01
                  </span>
                  <div>
                    <p className="text-xs tracking-[0.35em] text-gold font-display mb-0.5">
                      FEATURED EXHIBITIONS
                    </p>
                    <h2 className="font-serif text-2xl font-bold text-foreground">
                      {activeArea ? `${activeArea}で開催中の注目の展示会` : "開催中の注目の展示会"}
                    </h2>
                  </div>
                </div>
                <Link
                  href="/exhibitions?statuses=ongoing&sort=wishlist_desc"
                  className="text-sm text-warm-brown hover:text-terracotta transition-colors shrink-0"
                >
                  すべて見る →
                </Link>
              </div>
              <div className="flex gap-4 overflow-x-auto pb-3 -mx-4 px-4 sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                {ongoingExhibitions.map((e) => (
                  <div key={e.id} className="min-w-[240px] w-[240px] shrink-0 flex flex-col">
                    <ExhibitionCard exhibition={e} />
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 今後注目の展示会 */}
          {upcomingExhibitions.length > 0 && (
            <section className="mb-16">
              <div className="flex items-center justify-between mb-8">
                <div className="flex items-end gap-4">
                  <span className="text-5xl font-serif font-bold text-gold/40 leading-none select-none" aria-hidden>
                    02
                  </span>
                  <div>
                    <p className="text-xs tracking-[0.35em] text-gold font-display mb-0.5">
                      UPCOMING EXHIBITIONS
                    </p>
                    <h2 className="font-serif text-2xl font-bold text-foreground">
                      {activeArea ? `${activeArea}で今後注目の展示会` : "今後注目の展示会"}
                    </h2>
                  </div>
                </div>
                <Link
                  href="/exhibitions?statuses=upcoming&sort=wishlist_desc"
                  className="text-sm text-warm-brown hover:text-terracotta transition-colors shrink-0"
                >
                  すべて見る →
                </Link>
              </div>
              <div className="flex gap-4 overflow-x-auto pb-3 -mx-4 px-4 sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                {upcomingExhibitions.map((e) => (
                  <div key={e.id} className="min-w-[240px] w-[240px] shrink-0 flex flex-col">
                    <ExhibitionCard exhibition={e} />
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* 新着口コミ（03）はコンテナの外 → エリアフィルターstickyはここでは外れる */}
        <section>
          <div className="flex items-end gap-4 mb-6">
            <span className="text-5xl font-serif font-bold text-gold/40 leading-none select-none" aria-hidden>
              03
            </span>
            <div>
              <p className="text-xs tracking-[0.35em] text-gold font-display mb-0.5">
                LATEST REVIEWS
              </p>
              <h2 className="font-serif text-2xl font-bold text-foreground">
                新着口コミ
              </h2>
            </div>
          </div>
          {reviews.length === 0 ? (
            <p className="text-warm-muted text-sm">まだ口コミはありません。</p>
          ) : (
            <div className="space-y-4">
              {reviews.map((review) => (
                <HomeReviewCard key={review.id} review={review} userId={user?.id ?? null} />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  )
}

function HomeReviewCard({ review, userId }: { review: HomeReview; userId: string | null }) {
  const profile = review.profile
  const displayName = profile?.display_name ?? profile?.username ?? "名無しユーザー"
  const ex = review.exhibition
  const initial = displayName[0]?.toUpperCase() ?? "?"

  const radioFields = [
    { label: "入場時間帯", value: review.visit_time },
    { label: "入場待ち", value: review.entry_wait },
    { label: "快適さ", value: review.comfort },
  ].filter((f) => f.value != null)

  const hasMetadata = review.is_holiday != null || radioFields.length > 0
  const isOwn = userId != null && review.user_id === userId

  return (
    <div className="bg-white rounded-xl border border-warm-border shadow-sm hover:shadow-md transition-shadow overflow-hidden">
      <div className="flex">
        {/* 左: ポスター画像 */}
        {ex?.poster_image_url && (
          <Link href={`/exhibitions/${ex.id}`} className="shrink-0 w-24 sm:w-32">
            <img
              src={ex.poster_image_url}
              alt={ex.title}
              className="w-full h-full object-cover"
              style={{ minHeight: "120px" }}
            />
          </Link>
        )}

        {/* 右: 口コミ内容 */}
        <div className="flex-1 min-w-0 p-4">
          {ex && (
            <Link href={`/exhibitions/${ex.id}`} className="block mb-3 group">
              <p className="text-xs text-warm-muted mb-0.5">
                {ex.museum.prefecture} · {ex.museum.name}
              </p>
              <p className="font-display font-bold text-sm text-foreground group-hover:text-terracotta transition-colors line-clamp-2">
                {ex.title}
              </p>
            </Link>
          )}

          <div className="flex items-center gap-2 mb-3">
            <div className="w-7 h-7 rounded-full bg-terracotta flex items-center justify-center text-xs font-bold text-white shrink-0">
              {initial}
            </div>
            <div>
              <Link
                href={isOwn ? "/mypage" : profile?.username ? `/users/${profile.username}` : "#"}
                className="text-sm font-medium text-foreground hover:text-terracotta transition-colors leading-none"
              >
                {displayName}
              </Link>
              <p className="text-xs text-warm-muted mt-0.5">
                {new Date(review.created_at).toLocaleDateString("ja-JP")}
              </p>
            </div>
          </div>

          {hasMetadata && (
            <div className="flex flex-wrap gap-1.5 mb-2">
              {review.is_holiday != null && (
                <span className={`text-xs px-2.5 py-1 rounded-full border ${
                  review.is_holiday
                    ? "bg-gray-100 border-gray-200 text-gray-700"
                    : "bg-gray-100 border-gray-200 text-gray-500"
                }`}>
                  {review.is_holiday ? "土日・祝" : "平日"}
                </span>
              )}
              {radioFields.map((f) => (
                <span key={f.label} className="text-xs bg-gray-100 border border-gray-200 text-gray-600 px-2.5 py-1 rounded-full">
                  {f.label}：{f.value}
                </span>
              ))}
            </div>
          )}

          {review.tags && review.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mb-2">
              {review.tags.map((tag) => (
                <span key={tag} className="text-xs bg-gray-100 text-gray-600 px-2.5 py-1 rounded-full">
                  {tag}
                </span>
              ))}
            </div>
          )}

          {(review.favorite || review.body) && (
            <div className="mt-2 space-y-2">
              {review.favorite && (
                <p className="text-sm text-gray-700 border-b-2 border-gold pb-1">
                  <span className="mr-1">💎</span>
                  <span className="text-xs text-gray-500 mr-1">私のお気に入り作品：</span>
                  {review.favorite}
                </p>
              )}
              {review.body && (
                <p className="text-sm text-warm-gray leading-relaxed whitespace-pre-wrap pl-3">{review.body}</p>
              )}
            </div>
          )}

          <div className="flex justify-end mt-3">
            {isOwn ? (
              review.likes_count > 0 ? (
                <span className="flex items-center gap-1.5 text-xs text-warm-muted px-2.5 py-1.5">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4 text-terracotta">
                    <path fillRule="evenodd" d="M3.172 5.172a4 4 0 0 1 5.656 0L10 6.343l1.172-1.171a4 4 0 1 1 5.656 5.656L10 17.657l-6.828-6.829a4 4 0 0 1 0-5.656Z" clipRule="evenodd" />
                  </svg>
                  {review.likes_count}
                </span>
              ) : null
            ) : (
              <ReviewLikeButton
                reviewId={review.id}
                initialLiked={review.liked_by_me ?? false}
                initialCount={review.likes_count}
                userId={userId}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
