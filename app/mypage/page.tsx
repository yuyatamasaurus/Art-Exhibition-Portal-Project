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
    is_published: boolean
    museum: { name: string; prefecture: string }
  } | null
}


export default async function MyPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect("/login")

  const [
    { data: rawVisits },
    { data: rawWishlists },
    { data: rawProfile },
    { data: rawReviews },
    { data: rawFollows },
  ] = await Promise.all([
    supabase
      .from("visits")
      .select("id, visited_date, created_at, exhibition:exhibitions(id, title, start_date, end_date, poster_image_url, is_published, museum:museums(id, name, prefecture))")
      .eq("user_id", user.id)
      .order("visited_date", { ascending: false, nullsFirst: false }),
    supabase
      .from("wishlists")
      .select("id, created_at, exhibition:exhibitions(id, title, start_date, end_date, poster_image_url, is_published, museum:museums(name, prefecture))")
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

  const followCount = (rawFollows ?? []).length

  const visits = ((rawVisits ?? []) as unknown as {
    id: string
    visited_date: string | null
    created_at: string
    exhibition: {
      id: string
      title: string
      start_date: string
      end_date: string
      poster_image_url: string | null
      is_published: boolean
      museum: { id: string; name: string; prefecture: string }
    } | null
  }[]).filter(v => !v.exhibition || v.exhibition.is_published !== false)

  const wishlists = ((rawWishlists ?? []) as unknown as WishlistWithExhibition[])
    .filter(w => !w.exhibition || w.exhibition.is_published !== false)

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

  const oneYearAgo = new Date()
  oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1)
  const lastYearVisits = visits.filter((v) =>
    new Date(v.visited_date ?? v.created_at) >= oneYearAgo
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

      {/* 4. フォロー中の美術館（サブページへの遷移） */}
      <section className="mb-10">
        <Link
          href="/mypage/follows"
          className="flex items-center justify-between px-4 py-3.5 bg-white border border-line rounded-xl hover:shadow-sm transition-shadow"
        >
          <div className="flex items-center gap-3">
            <span className="text-lg">♥</span>
            <div>
              <p className="font-medium text-sm text-foreground">フォロー中の美術館</p>
              <p className="text-xs text-muted mt-0.5">{followCount}館をフォロー中</p>
            </div>
          </div>
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4 text-muted shrink-0">
            <path fillRule="evenodd" d="M8.22 5.22a.75.75 0 0 1 1.06 0l4.25 4.25a.75.75 0 0 1 0 1.06l-4.25 4.25a.75.75 0 0 1-1.06-1.06L11.94 10 8.22 6.28a.75.75 0 0 1 0-1.06Z" clipRule="evenodd" />
          </svg>
        </Link>
      </section>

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
        直近1年間の訪問 {lastYearVisits.length}回 · {uniqueMuseums}館
      </p>

    </div>
  )
}
