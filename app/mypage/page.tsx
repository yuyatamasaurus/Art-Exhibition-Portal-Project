import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import Link from "next/link"
import type { Metadata } from "next"
import type { Profile } from "@/types/database"
import ProfileSection from "@/components/mypage/ProfileSection"
import AccountSettings from "@/components/mypage/AccountSettings"

export const metadata: Metadata = { title: "マイページ" }

interface VisitWithExhibition {
  id: string
  visited_date: string | null
  created_at: string
  exhibition: {
    id: string
    title: string
    start_date: string
    end_date: string
    museum: { id: string; name: string; prefecture: string }
  } | null
}

interface WishlistWithExhibition {
  id: string
  created_at: string
  exhibition: {
    id: string
    title: string
    start_date: string
    end_date: string
    museum: { name: string; prefecture: string }
  } | null
}

interface ReviewWithExhibition {
  id: string
  body: string
  tags: string[] | null
  created_at: string
  exhibition: {
    id: string
    title: string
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
  ] = await Promise.all([
    supabase
      .from("visits")
      .select("id, visited_date, created_at, exhibition:exhibitions(id, title, start_date, end_date, museum:museums(id, name, prefecture))")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("wishlists")
      .select("id, created_at, exhibition:exhibitions(id, title, start_date, end_date, museum:museums(name, prefecture))")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    supabase.from("profiles").select("*").eq("id", user.id).single(),
    supabase
      .from("reviews")
      .select("id, body, tags, created_at, exhibition:exhibitions(id, title, museum:museums(name, prefecture))")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
  ])

  const visits = (rawVisits ?? []) as unknown as VisitWithExhibition[]
  const wishlists = (rawWishlists ?? []) as unknown as WishlistWithExhibition[]
  const profile = rawProfile as Profile | null
  const reviews = (rawReviews ?? []) as unknown as ReviewWithExhibition[]

  if (!profile) redirect("/login")

  const thisYear = new Date().getFullYear()
  const thisYearVisits = visits.filter((v) =>
    new Date(v.visited_date ?? v.created_at).getFullYear() === thisYear
  )
  const uniqueMuseums = new Set(
    visits.flatMap((v) => (v.exhibition?.museum ? [v.exhibition.museum.id] : []))
  ).size

  const today = new Date().toISOString().split("T")[0]!

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <ProfileSection profile={profile} />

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

      <AccountSettings profile={profile} email={user.email ?? ""} />

      {/* 自分の口コミ */}
      <section className="mb-10">
        <h2 className="font-bold text-lg mb-4">自分の口コミ ({reviews.length}件)</h2>
        {reviews.length === 0 ? (
          <p className="text-gray-500 text-sm">まだ口コミがありません。展覧会に「行った」を記録すると口コミも投稿できます。</p>
        ) : (
          <div className="space-y-3">
            {reviews.map((r) => {
              const ex = r.exhibition
              if (!ex) return null
              return (
                <Link
                  key={r.id}
                  href={`/exhibitions/${ex.id}`}
                  className="block bg-white border border-gray-200 rounded-xl px-4 py-3 hover:shadow-sm transition-shadow"
                >
                  <p className="font-medium text-sm">{ex.title}</p>
                  <p className="text-xs text-gray-500">{ex.museum.prefecture} · {ex.museum.name}</p>
                  {r.body && (
                    <p className="text-sm text-gray-700 mt-1.5 line-clamp-2">{r.body}</p>
                  )}
                  {r.tags && r.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {r.tags.map((tag) => (
                        <span key={tag} className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                  <p className="text-xs text-gray-400 mt-1.5">{r.created_at.slice(0, 10)}</p>
                </Link>
              )
            })}
          </div>
        )}
      </section>

      {/* 行きたいリスト */}
      {wishlists.length > 0 && (
        <section className="mb-10">
          <h2 className="font-bold text-lg mb-4">行きたいリスト ({wishlists.length}件)</h2>
          <div className="space-y-3">
            {wishlists.map((w) => {
              const ex = w.exhibition
              if (!ex) return null
              const isOngoing = ex.start_date <= today && ex.end_date >= today
              const daysLeft = Math.ceil((new Date(ex.end_date).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
              const isEnded = ex.end_date < today
              return (
                <Link
                  key={w.id}
                  href={`/exhibitions/${ex.id}`}
                  className={`flex items-center justify-between border rounded-xl px-4 py-3 hover:shadow-sm transition-shadow ${
                    isEnded ? "bg-gray-50 border-gray-100" : "bg-white border-gray-200"
                  }`}
                >
                  <div>
                    <p className={`font-medium text-sm ${isEnded ? "text-gray-400" : ""}`}>{ex.title}</p>
                    <p className="text-xs text-gray-500">{ex.museum.prefecture} · {ex.museum.name}</p>
                    {isEnded && <p className="text-xs text-gray-400 mt-0.5">会期終了</p>}
                  </div>
                  {isOngoing && daysLeft <= 14 && daysLeft >= 0 && (
                    <span className="text-xs text-orange-600 font-medium shrink-0 ml-2">
                      残り{daysLeft}日
                    </span>
                  )}
                </Link>
              )
            })}
          </div>
        </section>
      )}

      {/* 訪問記録 */}
      <section>
        <h2 className="font-bold text-lg mb-4">訪問記録 ({visits.length}件)</h2>
        {visits.length === 0 && (
          <p className="text-gray-500 text-sm">まだ訪問記録がありません。展覧会ページから「行った」を記録しましょう。</p>
        )}
        <div className="space-y-3">
          {visits.map((v) => {
            const ex = v.exhibition
            if (!ex) return null
            return (
              <Link
                key={v.id}
                href={`/exhibitions/${ex.id}`}
                className="flex items-center justify-between bg-white border border-gray-200 rounded-xl px-4 py-3 hover:shadow-sm transition-shadow"
              >
                <div>
                  <p className="font-medium text-sm">{ex.title}</p>
                  <p className="text-xs text-gray-500">{ex.museum.prefecture} · {ex.museum.name}</p>
                  {v.visited_date && (
                    <p className="text-xs text-gray-400 mt-0.5">{v.visited_date} 訪問</p>
                  )}
                </div>
              </Link>
            )
          })}
        </div>
      </section>
    </div>
  )
}
