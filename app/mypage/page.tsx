import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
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
      .select("museum_id, museum:museums(id, name, prefecture)")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }) as unknown as Promise<{ data: { museum_id: string; museum: { id: string; name: string; prefecture: string } | null }[] | null }>,
  ])

  const profile = rawProfile as Profile | null
  if (!profile) redirect("/login")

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
      <ProfileSection profile={profile} email={user.email ?? ""} />

      {/* 訪問数サマリー */}
      <div className="grid grid-cols-3 gap-3 mb-10">
        <div className="bg-white border border-gray-200 rounded-xl px-4 py-4 text-center">
          <p className="text-3xl font-bold text-gray-900">{visits.length}</p>
          <p className="text-xs text-gray-500 mt-1">累計訪問</p>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl px-4 py-4 text-center">
          <p className="text-3xl font-bold text-gray-900">{thisYearVisits.length}</p>
          <p className="text-xs text-gray-500 mt-1">今年の訪問</p>
        </div>
        <div className="bg-white border border-gray-200 rounded-xl px-4 py-4 text-center">
          <p className="text-3xl font-bold text-gray-900">{uniqueMuseums}</p>
          <p className="text-xs text-gray-500 mt-1">訪問美術館</p>
        </div>
      </div>

      {/* カレンダー */}
      <CalendarSection wishlists={wishlists} visits={visits} />

      {/* 行きたいリスト */}
      {wishlists.length > 0 && <WishlistSection wishlists={wishlists} />}

      {/* フォロー中の美術館 */}
      {(rawFollows ?? []).length > 0 && (
        <section className="mb-10">
          <h2 className="font-bold text-lg mb-4">
            フォロー中の美術館（{(rawFollows ?? []).length}館）
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {(rawFollows ?? []).map((f) => {
              const m = f.museum
              if (!m) return null
              return (
                <a
                  key={f.museum_id}
                  href={`/museums/${m.id}`}
                  className="flex items-center justify-between bg-white border border-gray-200 rounded-xl px-4 py-3 hover:shadow-sm transition-shadow group"
                >
                  <div>
                    <p className="text-sm font-medium text-gray-800 group-hover:text-terracotta transition-colors">
                      {m.name}
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5">{m.prefecture}</p>
                  </div>
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4 text-gray-300 group-hover:text-terracotta transition-colors shrink-0">
                    <path fillRule="evenodd" d="M8.22 5.22a.75.75 0 0 1 1.06 0l4.25 4.25a.75.75 0 0 1 0 1.06l-4.25 4.25a.75.75 0 0 1-1.06-1.06L11.94 10 8.22 6.28a.75.75 0 0 1 0-1.06Z" clipRule="evenodd" />
                  </svg>
                </a>
              )
            })}
          </div>
          <a
            href="/exhibitions?followed=1"
            className="mt-3 inline-block text-sm text-warm-muted hover:text-terracotta transition-colors"
          >
            フォロー中の美術館の展覧会を見る →
          </a>
        </section>
      )}

      {/* 訪問記録 */}
      <section>
        <h2 className="font-bold text-lg mb-4">訪問記録 ({visitItems.length}件)</h2>
        {visitItems.length === 0 ? (
          <p className="text-gray-500 text-sm">まだ訪問記録がありません。展覧会ページから「行った」を記録しましょう。</p>
        ) : (
          <VisitHistorySection visits={visitItems} userId={user.id} />
        )}
      </section>
    </div>
  )
}
