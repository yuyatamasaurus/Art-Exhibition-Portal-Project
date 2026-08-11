import { createClient } from "@/lib/supabase/server"
import Link from "next/link"
import ExhibitionCard from "@/components/exhibitions/ExhibitionCard"
import HomeReviewCard, { type HomeReview } from "@/components/home/HomeReviewCard"
import AreaFilterBar from "@/components/home/AreaFilterBar"
import { getRegionByPrefecture, getPrefecturesByRegion } from "@/lib/regions"
import type { Exhibition } from "@/types/database"

type RawReview = Omit<HomeReview, "profile" | "liked_by_me">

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
        .eq("is_published", true)
        .in("museum_id", followedIds)
        .gte("end_date", today)
        .order("start_date", { ascending: true })
        .limit(8)
      followedExhibitions = (followedRaw ?? []) as unknown as Exhibition[]
    }
  }

  // エリアに属する美術館IDを取得
  let areaMuseumIds: string[] | null = null
  let areaPrefs: string[] = []
  if (activeArea) {
    areaPrefs = getPrefecturesByRegion(activeArea)
    const { data: areaMuseums } = await supabase
      .from("museums")
      .select("id")
      .eq("is_published", true)
      .in("prefecture", areaPrefs)
    areaMuseumIds = (areaMuseums ?? []).map((m: { id: string }) => m.id)
  }
  const areaPrefectureQuery = areaPrefs.length > 0 ? `&prefecture=${encodeURIComponent(areaPrefs.join(","))}` : ""

  const skipQuery = areaMuseumIds !== null && areaMuseumIds.length === 0

  // 展覧会クエリ構築
  let ongoingQ = supabase
    .from("exhibitions")
    .select("*, museum:museums(*)")
    .eq("is_published", true)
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
    .eq("is_published", true)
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
      <div className="max-w-5xl mx-auto px-4 py-8 sm:py-14">

        {/* フォロー中の美術館の展覧会 */}
        {followedExhibitions.length > 0 && (
          <section className="mb-10 sm:mb-16">
            <div className="flex items-center justify-between mb-4 sm:mb-6 pb-3 border-b border-line">
              <h2 className="font-serif text-xl sm:text-2xl font-bold text-foreground">
                フォロー中の美術館の展覧会
              </h2>
              <Link
                href="/exhibitions?followed=1"
                className="text-sm text-warm-brown hover:text-terracotta transition-colors shrink-0"
              >
                すべて見る →
              </Link>
            </div>
            <div className="flex gap-4 overflow-x-auto pb-3 -mx-4 px-4 sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
              {followedExhibitions.map((e) => (
                <div key={e.id} className="w-[calc(50vw-40px)] sm:w-[240px] shrink-0 flex flex-col">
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
            <section className="mt-6 sm:mt-10 mb-10 sm:mb-16">
              <div className="flex items-center justify-between mb-4 sm:mb-6 pb-3 border-b border-line">
                <h2 className="font-serif text-xl sm:text-2xl font-bold text-foreground">
                  {activeArea ? `${activeArea}で開催中の注目の展示会` : "開催中の注目の展示会"}
                </h2>
                <Link
                  href={`/exhibitions?statuses=ongoing&sort=wishlist_desc${areaPrefectureQuery}`}
                  className="text-sm text-warm-brown hover:text-terracotta transition-colors shrink-0"
                >
                  すべて見る →
                </Link>
              </div>
              <div className="flex gap-4 overflow-x-auto pb-3 -mx-4 px-4 sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                {ongoingExhibitions.map((e) => (
                  <div key={e.id} className="w-[calc(50vw-40px)] sm:w-[240px] shrink-0 flex flex-col">
                    <ExhibitionCard exhibition={e} />
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 今後注目の展示会 */}
          {upcomingExhibitions.length > 0 && (
            <section className="mb-10 sm:mb-16">
              <div className="flex items-center justify-between mb-4 sm:mb-6 pb-3 border-b border-line">
                <h2 className="font-serif text-xl sm:text-2xl font-bold text-foreground">
                  {activeArea ? `${activeArea}で今後注目の展示会` : "今後注目の展示会"}
                </h2>
                <Link
                  href={`/exhibitions?statuses=upcoming&sort=wishlist_desc${areaPrefectureQuery}`}
                  className="text-sm text-warm-brown hover:text-terracotta transition-colors shrink-0"
                >
                  すべて見る →
                </Link>
              </div>
              <div className="flex gap-4 overflow-x-auto pb-3 -mx-4 px-4 sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                {upcomingExhibitions.map((e) => (
                  <div key={e.id} className="w-[calc(50vw-40px)] sm:w-[240px] shrink-0 flex flex-col">
                    <ExhibitionCard exhibition={e} />
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* 新着口コミ（03）はコンテナの外 → エリアフィルターstickyはここでは外れる */}
        <section>
          <div className="mb-6 pb-3 border-b border-line">
            <h2 className="font-serif text-xl sm:text-2xl font-bold text-foreground">
              新着口コミ
            </h2>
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
