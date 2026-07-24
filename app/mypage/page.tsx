import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import Link from "next/link"
import type { Metadata } from "next"
import type { Profile } from "@/types/database"
import ProfileSection from "@/components/mypage/ProfileSection"
import WishlistSection from "@/components/mypage/WishlistSection"
import CalendarSection from "@/components/mypage/CalendarSection"
import VisitHistorySection from "@/components/mypage/VisitHistorySection"
import type { VisitItem } from "@/components/mypage/VisitHistorySection"

export const metadata: Metadata = { title: "マイページ" }

interface WishlistWithExhibition {
  id: string
  created_at: string
  exhibition: {
    id: string
    title: string
    start_date: string
    end_date: string
    poster_image_url: string | null
    museum: { name: string; prefecture: string }
  } | null
}

type FollowedExhibitionItem = {
  id: string
  title: string
  start_date: string
  end_date: string
  poster_image_url: string | null
  museum: { id: string; name: string; prefecture: string } | null
}

export default async function MyPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect("/login")

  const today = new Date().toISOString().split("T")[0]!

  const [
    { data: rawVisits },
    { data: rawWishlists },
    { data: rawProfile },
    { data: rawReviews },
    { data: rawFollows },
  ] = await Promise.all([
    supabase
      .from("visits")
      .select("id, visited_date, created_at, exhibition:exhibitions(id, title, start_date, end_date, poster_image_url, museum:museums(id, name, prefecture))")
      .eq("user_id", user.id)
      .order("visited_date", { ascending: false, nullsFirst: false }),
    supabase
      .from("wishlists")
      .select("id, created_at, exhibition:exhibitions(id, title, start_date, end_date, poster_image_url, museum:museums(name, prefecture))")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    supabase.from("profiles").select("*").eq("id", user.id).single(),
    supabase
      .from("reviews")
      .select("id, exhibition_id, body, favorite, body_public, tags, visit_time, entry_wait, likes_count, created_at")
      .eq("user_id", user.id),
    supabase
      .from("museum_follows" as never)
      .select("museum_id")
      .eq("user_id", user.id) as unknown as Promise<{ data: { museum_id: string }[] | null }>,
  ])

  const profile = rawProfile as Profile | null
  if (!profile) redirect("/login")

  // フォロー中美術館の新着展覧会（2-stage query）
  const followedMuseumIds = (rawFollows ?? []).map(f => f.museum_id)
  let followedExhibitions: FollowedExhibitionItem[] = []
  if (followedMuseumIds.length > 0) {
    const { data } = await supabase
      .from("exhibitions")
      .select("id, title, start_date, end_date, poster_image_url, museum:museums(id, name, prefecture)")
      .in("museum_id", followedMuseumIds)
      .gte("end_date", today)
      .order("start_date", { ascending: true })
      .limit(6)
    followedExhibitions = (data ?? []) as FollowedExhibitionItem[]
  }

  const visits = (rawVisits ?? []) as unknown as {
    id: string
    visited_date: string | null
    created_at: string
    exhibition: {
      id: string
      title: string
      start_date: string
      end_date: string
      poster_image_url: string | null
      museum: { id: string; name: string; prefecture: string }
    } | null
  }[]

  const wishlists = (rawWishlists ?? []) as unknown as WishlistWithExhibition[]

  type ReviewRow = {
    id: string
    exhibition_id: string
    body: string | null
    favorite: string | null
    body_public: boolean
    tags: string[] | null
    visit_time: string | null
    entry_wait: string | null
    likes_count: number
    created_at: string
  }
  const reviewMap = Object.fromEntries(
    ((rawReviews ?? []) as unknown as ReviewRow[]).map((r) => [r.exhibition_id, r])
  )

  const visitItems: VisitItem[] = visits.map((v) => {
    const review = reviewMap[v.exhibition?.id ?? ""]
    return {
      visitId: v.id,
      exhibitionId: v.exhibition?.id ?? "",
      exhibitionTitle: v.exhibition?.title ?? "",
      posterImageUrl: v.exhibition?.poster_image_url ?? null,
      museum: v.exhibition?.museum ?? { name: "", prefecture: "" },
      visitedDate: v.visited_date,
      reviewId: review?.id ?? null,
      body: review?.body ?? null,
      favorite: review?.favorite ?? null,
      body_public: review?.body_public ?? false,
      tags: review?.tags ?? null,
      visit_time: review?.visit_time ?? null,
      entry_wait: review?.entry_wait ?? null,
      likes_count: review?.likes_count ?? 0,
      createdAt: v.created_at,
    }
  })

  const thisYear = new Date().getFullYear()
  const thisYearVisits = visits.filter((v) =>
    new Date(v.visited_date ?? v.created_at).getFullYear() === thisYear
  )
  const uniqueMuseums = new Set(
    visits.flatMap((v) => (v.exhibition?.museum ? [v.exhibition.museum.id] : []))
  ).size


  return (
    <div className="max-w-3xl mx-auto px-4 py-8">

      {/* 1. プロフィール */}
      <ProfileSection profile={profile} email={user.email ?? ""} />

      {/* 2. カレンダー */}
      <CalendarSection wishlists={wishlists} visits={visits} />

      {/* 3. 行きたいリスト（3件プレビュー、展開可能） */}
      <WishlistSection wishlists={wishlists} initialLimit={3} />

      {/* 4. フォロー中美術館の新着展覧会 */}
      {followedExhibitions.length > 0 && (
        <section className="mb-10">
          <h2 className="font-bold text-lg mb-4">フォロー中美術館の新着展覧会</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {followedExhibitions.map((ex) => (
              <Link
                key={ex.id}
                href={`/exhibitions/${ex.id}`}
                className="flex items-start border border-line rounded-xl overflow-hidden hover:shadow-sm transition-shadow bg-white"
              >
                <div className="w-24 shrink-0 bg-paper-dim overflow-hidden self-stretch">
                  {ex.poster_image_url ? (
                    <img src={ex.poster_image_url} alt={ex.title} className="w-full h-full object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-2xl min-h-[80px]">🖼️</div>
                  )}
                </div>
                <div className="flex-1 min-w-0 px-3 py-3">
                  <p className="text-xs text-muted">{ex.museum?.prefecture} · {ex.museum?.name}</p>
                  <p className="font-medium text-sm text-ink line-clamp-2 mt-0.5">{ex.title}</p>
                  <p className="text-xs text-muted mt-1">{ex.start_date} ～ {ex.end_date}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* 6. 訪問記録（全件・編集可能） */}
      <section id="visit-history" className="mb-10">
        <h2 className="font-bold text-lg mb-4">訪問記録（{visitItems.length}件）</h2>
        {visitItems.length === 0 ? (
          <p className="text-muted text-sm">まだ訪問記録がありません。展覧会ページから「行った」を記録しましょう。</p>
        ) : (
          <VisitHistorySection visits={visitItems} userId={user.id} initialLimit={5} />
        )}
      </section>

      {/* 統計サマリー */}
      <p className="text-sm text-muted text-center pb-4">
        累計 {visits.length}回訪問 · 今年 {thisYearVisits.length}回 · {uniqueMuseums}館
      </p>

    </div>
  )
}
