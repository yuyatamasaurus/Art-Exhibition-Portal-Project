import { createClient } from "@/lib/supabase/server"
import { createAdminClient } from "@/lib/supabase/admin"
import { notFound } from "next/navigation"
import type { Metadata } from "next"
import type { Profile } from "@/types/database"
import UserProfileSection from "@/components/users/UserProfileSection"
import UserVisitHistorySection from "@/components/users/UserVisitHistorySection"
import type { VisitItem } from "@/components/mypage/VisitHistorySection"

interface Props {
  params: Promise<{ username: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username } = await params
  return { title: `${username} さんのページ` }
}

export default async function UserPage({ params }: Props) {
  const { username } = await params
  // プロフィール取得は anon クライアントで可（profiles は公開）
  const supabase = await createClient()
  // visits/reviews は RLS で自分のデータしか読めないため、管理者クライアントで取得
  const adminSupabase = createAdminClient()

  const { data: rawProfile } = await supabase
    .from("profiles")
    .select("*")
    .eq("username", username)
    .single()

  if (!rawProfile) notFound()

  const profile = rawProfile as Profile

  const [{ data: rawVisits }, { data: rawPublicReviews }] = await Promise.all([
    adminSupabase
      .from("visits")
      .select("id, visited_date, created_at, exhibition:exhibitions(id, title, poster_image_url, is_published, museum:museums(name, prefecture))")
      .eq("user_id", profile.id)
      .order("visited_date", { ascending: false, nullsFirst: false }),
    adminSupabase
      .from("reviews")
      .select("id, exhibition_id, body, favorite, body_public, tags, visit_time, entry_wait, likes_count, created_at")
      .eq("user_id", profile.id),
  ])

  const visits = ((rawVisits ?? []) as unknown as {
    id: string
    visited_date: string | null
    created_at: string
    exhibition: {
      id: string
      title: string
      poster_image_url: string | null
      is_published: boolean
      museum: { name: string; prefecture: string }
    } | null
  }[]).filter(v => !v.exhibition || v.exhibition.is_published !== false)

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
  const publicReviewMap = Object.fromEntries(
    ((rawPublicReviews ?? []) as unknown as ReviewRow[])
      .filter((r) => r.body_public)
      .map((r) => [r.exhibition_id, r])
  )

  // 全訪問を表示、レビューは公開（body_public=true）のもののみ紐付ける
  const publicVisitItems: VisitItem[] = visits
    .filter((v) => v.exhibition?.id)
    .map((v) => {
      const review = publicReviewMap[v.exhibition!.id] ?? null
      return {
        visitId: v.id,
        exhibitionId: v.exhibition!.id,
        exhibitionTitle: v.exhibition!.title,
        posterImageUrl: v.exhibition!.poster_image_url,
        museum: v.exhibition!.museum,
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
  const lastYearVisits = visits.filter(
    (v) => new Date(v.visited_date ?? v.created_at) >= oneYearAgo
  )

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <UserProfileSection
        profile={profile}
        lastYearVisits={lastYearVisits.length}
      />

      {/* 訪問記録（公開のみ） */}
      <section>
        <h2 className="font-bold text-lg mb-4">訪問記録 ({publicVisitItems.length}件)</h2>
        {publicVisitItems.length === 0 ? (
          <p className="text-gray-500 text-sm">訪問記録はありません。</p>
        ) : (
          <UserVisitHistorySection visits={publicVisitItems} />
        )}
      </section>
    </div>
  )
}
