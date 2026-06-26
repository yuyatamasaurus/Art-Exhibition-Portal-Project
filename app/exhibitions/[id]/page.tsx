import { createClient } from "@/lib/supabase/server"
import { notFound } from "next/navigation"
import Link from "next/link"
import type { Metadata } from "next"
import ExhibitionActionsClient from "@/components/exhibitions/ExhibitionActionsClient"
import ExhibitionStatusBadge from "@/components/exhibitions/ExhibitionStatusBadge"
import type { Exhibition, Visit, Wishlist, Review, ExhibitionStatus } from "@/types/database"

interface ExhibitionWithJoins extends Omit<Exhibition, "museum" | "tags"> {
  museum: { id: string; name: string; prefecture: string; address: string | null; url: string | null } | null
  tags: { tag: { id: string; name: string; slug: string; created_at: string } | null }[]
  wishlist_count: number
}

interface Props {
  params: Promise<{ id: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const supabase = await createClient()
  const { data } = await supabase
    .from("exhibitions")
    .select("title")
    .eq("id", id)
    .single()
  return { title: data?.title ?? "展覧会詳細" }
}

export default async function ExhibitionDetailPage({ params }: Props) {
  const { id } = await params
  const supabase = await createClient()

  const { data: rawExhibition } = await supabase
    .from("exhibitions")
    .select("*, museum:museums(*), tags:exhibition_tags(tag:tags(*))")
    .eq("id", id)
    .single()

  if (!rawExhibition) notFound()
  const exhibition = rawExhibition as unknown as ExhibitionWithJoins

  // status を日付から動的に計算
  const today = new Date().toISOString().split("T")[0]
  const computedStatus: ExhibitionStatus =
    exhibition.end_date < today ? "ended" :
    exhibition.start_date > today ? "upcoming" : "ongoing"

  const { data: { user } } = await supabase.auth.getUser()

  const [{ data: rawVisit }, { data: rawWishlist }, { data: rawReviews }, { data: rawProfile }] = await Promise.all([
    user
      ? supabase.from("visits").select("*").eq("exhibition_id", id).eq("user_id", user.id).single()
      : { data: null },
    user
      ? supabase.from("wishlists").select("*").eq("exhibition_id", id).eq("user_id", user.id).single()
      : { data: null },
    supabase
      .from("reviews")
      .select("*")
      .eq("exhibition_id", id)
      .order("created_at", { ascending: false }),
    user
      ? supabase.from("profiles").select("id, username, display_name").eq("id", user.id).single()
      : { data: null },
  ])

  // reviews に profile を手動でマージ（FK未定義時のフォールバック）
  const reviewRows = (rawReviews ?? []) as { user_id: string; [key: string]: unknown }[]
  const reviewUserIds = [...new Set(reviewRows.map((r) => r.user_id))]
  let profileMap: Record<string, unknown> = {}
  if (reviewUserIds.length > 0) {
    const { data: reviewProfiles } = await supabase
      .from("profiles")
      .select("id, username, display_name")
      .in("id", reviewUserIds)
    profileMap = Object.fromEntries((reviewProfiles ?? []).map((p) => [p.id, p]))
  }
  const reviews = reviewRows.map((r) => ({ ...r, profile: profileMap[r.user_id] ?? null })) as unknown as Review[]

  const visit = rawVisit as Visit | null
  const wishlist = rawWishlist as Wishlist | null
  const userProfile = rawProfile as { id: string; username: string; display_name: string | null } | null
  const museum = exhibition.museum

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      {/* ポスター画像 */}
      {exhibition.poster_image_url && (
        <div className="mb-6 rounded-xl overflow-hidden border border-gray-200">
          <img
            src={exhibition.poster_image_url}
            alt={`${exhibition.title} チラシ`}
            className="w-full max-h-80 object-cover"
          />
        </div>
      )}

      {/* ヘッダー */}
      <div className="mb-6">
        <div className="flex items-center gap-2 mb-2">
          <ExhibitionStatusBadge status={computedStatus} />
        </div>
        <h1 className="text-2xl font-bold text-gray-900 mb-1">{exhibition.title}</h1>
        {exhibition.title_sub && (
          <p className="text-gray-600">{exhibition.title_sub}</p>
        )}
      </div>

      {/* 基本情報 */}
      <div className="bg-white rounded-xl border border-gray-200 p-5 mb-6 space-y-3 text-sm">
        <div className="flex gap-4">
          <span className="text-gray-500 w-20 shrink-0">会場</span>
          {museum ? (
            <Link href={`/museums/${museum.id}`} className="font-medium text-blue-600 hover:underline">
              {museum.name}
            </Link>
          ) : null}
        </div>
        <div className="flex gap-4">
          <span className="text-gray-500 w-20 shrink-0">所在地</span>
          <span>{museum?.prefecture} {museum?.address}</span>
        </div>
        <div className="flex gap-4">
          <span className="text-gray-500 w-20 shrink-0">会期</span>
          <span>{exhibition.start_date} ～ {exhibition.end_date}</span>
        </div>
        {exhibition.admission_info && (
          <div className="flex gap-4">
            <span className="text-gray-500 w-20 shrink-0">入場料</span>
            <span>{exhibition.admission_info}</span>
          </div>
        )}
        {exhibition.official_url && (
          <div className="flex gap-4">
            <span className="text-gray-500 w-20 shrink-0">公式サイト</span>
            <a
              href={exhibition.official_url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 hover:underline"
            >
              {exhibition.official_url}
            </a>
          </div>
        )}
      </div>

      <ExhibitionActionsClient
        exhibitionId={exhibition.id}
        userId={user?.id ?? null}
        initialVisit={visit}
        initialWishlist={wishlist}
        initialWishlistCount={exhibition.wishlist_count ?? 0}
        reviews={reviews ?? []}
        userProfile={userProfile}
      >
        {/* 説明 */}
        {exhibition.description && (
          <section className="mb-8">
            <h2 className="font-bold text-lg mb-3">展覧会について</h2>
            <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">{exhibition.description}</p>
          </section>
        )}
      </ExhibitionActionsClient>
    </div>
  )
}
