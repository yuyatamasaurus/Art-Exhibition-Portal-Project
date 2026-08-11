import { createClient } from "@/lib/supabase/server"
import { notFound } from "next/navigation"
import Link from "next/link"
import type { Metadata } from "next"
import ExhibitionActionsClient from "@/components/exhibitions/ExhibitionActionsClient"
import ExhibitionStatusBadge from "@/components/exhibitions/ExhibitionStatusBadge"
import ExhibitionCard from "@/components/exhibitions/ExhibitionCard"
import Breadcrumb from "@/components/ui/Breadcrumb"
import ShareButtons from "@/components/exhibitions/ShareButtons"
import type { Exhibition, Visit, Wishlist, Review, ExhibitionStatus } from "@/types/database"
import { computeStatus } from "@/lib/exhibitions"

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
    .select("title, description, poster_image_url, start_date, end_date, museum:museums(name, prefecture)")
    .eq("id", id)
    .eq("is_published", true)
    .single()

  if (!data) return { title: "展覧会詳細" }

  const museum = data.museum as { name: string; prefecture: string } | null
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"
  const pageUrl = `${appUrl}/exhibitions/${id}`
  const description = data.description
    ?? (museum ? `${museum.name}（${museum.prefecture}）にて${data.start_date}〜${data.end_date}開催。` : undefined)

  return {
    title: data.title,
    description,
    openGraph: {
      title: data.title,
      description,
      url: pageUrl,
      type: "website",
      ...(data.poster_image_url && {
        images: [{ url: data.poster_image_url, width: 1200, height: 630, alt: data.title }],
      }),
    },
    twitter: {
      card: data.poster_image_url ? "summary_large_image" : "summary",
      title: data.title,
      description,
      ...(data.poster_image_url && { images: [data.poster_image_url] }),
    },
  }
}

export default async function ExhibitionDetailPage({ params }: Props) {
  const { id } = await params
  const supabase = await createClient()

  const { data: rawExhibition } = await supabase
    .from("exhibitions")
    .select("*, museum:museums(*), tags:exhibition_tags(tag:tags(*))")
    .eq("id", id)
    .eq("is_published", true)
    .single()

  if (!rawExhibition) notFound()
  const exhibition = rawExhibition as unknown as ExhibitionWithJoins

  // status を日付から動的に計算
  const today = new Date().toISOString().split("T")[0]
  const computedStatus: ExhibitionStatus = computeStatus(exhibition.start_date, exhibition.end_date, today)

  const { data: { user } } = await supabase.auth.getUser()

  const [
    { data: rawVisit },
    { data: rawWishlist },
    { data: rawReviews },
    { data: rawProfile },
    { data: rawUserLikes },
    { data: rawRelated },
    { data: nearbyMuseums },
    { count: visitCount },
  ] = await Promise.all([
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
    user
      ? supabase.from("review_likes").select("review_id").eq("user_id", user.id)
      : { data: null },
    // この美術館の他の展覧会（終了済みを除く、最大4件）
    supabase
      .from("exhibitions")
      .select("*, museum:museums(*)")
      .eq("is_published", true)
      .eq("museum_id", exhibition.museum_id)
      .neq("id", id)
      .gte("end_date", today)
      .order("start_date", { ascending: true })
      .limit(4),
    // 近くの美術館IDを取得（同都道府県、別美術館）
    exhibition.museum
      ? supabase.from("museums").select("id").eq("is_published", true).eq("prefecture", exhibition.museum.prefecture).neq("id", exhibition.museum.id)
      : { data: [] as { id: string }[] },
    // 訪問者数カウント
    supabase.from("visits").select("*", { count: "exact", head: true }).eq("exhibition_id", id),
  ])

  // 近くで開催中（近隣美術館の展覧会）
  const nearbyMuseumIds = (nearbyMuseums ?? []).map((m: { id: string }) => m.id)
  let rawNearby: unknown[] = []
  if (nearbyMuseumIds.length > 0) {
    const { data } = await supabase
      .from("exhibitions")
      .select("*, museum:museums(*)")
      .eq("is_published", true)
      .in("museum_id", nearbyMuseumIds)
      .gte("end_date", today)
      .order("wishlist_count", { ascending: false })
      .limit(4)
    rawNearby = data ?? []
  }

  function withStatus(list: unknown[]): Exhibition[] {
    return (list as Exhibition[]).map((e) => ({
      ...e,
      status: e.end_date < today ? "ended" : e.start_date > today ? "upcoming" : "ongoing",
    }))
  }

  const relatedExhibitions = withStatus(rawRelated ?? [])
  const nearbyExhibitions = withStatus(rawNearby)

  // reviews に profile と liked_by_me を手動でマージ
  const reviewRows = (rawReviews ?? []) as { user_id: string; id: string; [key: string]: unknown }[]
  const reviewUserIds = [...new Set(reviewRows.map((r) => r.user_id))]
  let profileMap: Record<string, unknown> = {}
  if (reviewUserIds.length > 0) {
    const { data: reviewProfiles } = await supabase
      .from("profiles")
      .select("id, username, display_name")
      .in("id", reviewUserIds)
    profileMap = Object.fromEntries((reviewProfiles ?? []).map((p) => [p.id, p]))
  }
  const likedSet = new Set((rawUserLikes ?? []).map((l) => l.review_id as string))
  const reviews = reviewRows.map((r) => ({
    ...r,
    profile: profileMap[r.user_id] ?? null,
    liked_by_me: likedSet.has(r.id),
  })) as unknown as Review[]

  const visit = rawVisit as Visit | null
  const wishlist = rawWishlist as Wishlist | null
  const userProfile = rawProfile as { id: string; username: string; display_name: string | null } | null
  const museum = exhibition.museum

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <Breadcrumb crumbs={[
        { label: "ホーム", href: "/" },
        { label: "展覧会を探す", href: "/exhibitions" },
        { label: exhibition.title },
      ]} />

      {/* ポスター画像 */}
      {exhibition.poster_image_url && (
        <div className="mb-3 flex justify-center">
          <img
            src={exhibition.poster_image_url}
            alt={`${exhibition.title} チラシ`}
            className="max-h-80 w-auto object-contain rounded-xl shadow-sm"
          />
        </div>
      )}

      <ExhibitionActionsClient
        exhibitionId={exhibition.id}
        startDate={exhibition.start_date}
        userId={user?.id ?? null}
        initialVisit={visit}
        initialWishlist={wishlist}
        initialWishlistCount={exhibition.wishlist_count ?? 0}
        initialVisitCount={visitCount ?? 0}
        reviews={reviews ?? []}
        userProfile={userProfile}
        titleSlot={
          <>
            <div className="mb-2">
              <ExhibitionStatusBadge status={computedStatus} />
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-1 border-l-4 border-gold pl-4 leading-snug">
              {exhibition.title}
            </h1>
            {exhibition.title_sub && (
              <p className="text-warm-muted pl-4 mt-1">{exhibition.title_sub}</p>
            )}
          </>
        }
      >
        {/* 基本情報 */}
        <div className="mb-8 text-sm divide-y divide-warm-border">
          <div className="flex gap-4 py-1.5">
            <span className="text-warm-muted w-20 shrink-0">会場</span>
            {museum ? (
              <Link href={`/museums/${museum.id}`} className="font-medium text-terracotta hover:underline">
                {museum.name}
              </Link>
            ) : null}
          </div>
          <div className="flex gap-4 py-1.5">
            <span className="text-warm-muted w-20 shrink-0">所在地</span>
            <span className="text-foreground">{museum?.prefecture} {museum?.address}</span>
          </div>
          <div className="flex gap-4 py-1.5">
            <span className="text-warm-muted w-20 shrink-0">会期</span>
            <span className="text-foreground">{exhibition.start_date} ～ {exhibition.end_date}</span>
          </div>
          {exhibition.admission_info && (
            <div className="flex gap-4 py-1.5">
              <span className="text-warm-muted w-20 shrink-0">入場料</span>
              <span className="text-foreground">{exhibition.admission_info}</span>
            </div>
          )}
          <div className="flex items-center justify-between gap-4 py-1.5">
            <div className="flex gap-4">
              <span className="text-warm-muted w-20 shrink-0">公式サイト</span>
              {exhibition.official_url ? (
                <a
                  href={exhibition.official_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-terracotta hover:underline"
                >
                  公式サイトへ
                  <svg className="w-3 h-3 shrink-0" viewBox="0 0 12 12" fill="currentColor" aria-hidden>
                    <path d="M3.5 3a.5.5 0 0 0 0 1H7.29L2.15 9.15a.5.5 0 1 0 .7.7L8 4.71V8.5a.5.5 0 0 0 1 0v-5a.5.5 0 0 0-.5-.5h-5Z"/>
                  </svg>
                </a>
              ) : <span className="text-warm-muted">—</span>}
            </div>
            <ShareButtons
              title={exhibition.title}
              url={`${process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/exhibitions/${exhibition.id}`}
            />
          </div>
        </div>

        {/* 説明 */}
        {exhibition.description && (
          <section className="mb-8">
            <h2 className="font-bold text-lg mb-3">展覧会について</h2>
            <p className="text-gray-700 leading-relaxed whitespace-pre-wrap">{exhibition.description}</p>
          </section>
        )}

        {/* AI編集部コメント */}
        {exhibition.ai_editorial && (
          <section className="mb-8 border border-warm-border rounded-xl overflow-hidden">
            <div className="flex items-center justify-between px-5 py-3 bg-[#FBFBF0] border-b border-warm-border">
              <h2 className="font-bold text-sm text-foreground">編集部コメント</h2>
              <span className="text-[10px] text-warm-muted bg-white border border-warm-border px-2 py-0.5 rounded-full">
                AI生成
              </span>
            </div>
            <div className="px-5 py-4 space-y-4 bg-white">
              <p className="text-sm text-gray-700 leading-relaxed">
                {exhibition.ai_editorial.overview}
              </p>
              {exhibition.ai_editorial.highlights.length > 0 && (
                <div>
                  <p className="text-xs font-bold text-warm-muted mb-2 uppercase tracking-wide">見どころ</p>
                  <ul className="space-y-1.5">
                    {exhibition.ai_editorial.highlights.map((h, i) => (
                      <li key={i} className="flex gap-2 text-sm text-gray-700">
                        <span className="text-gold shrink-0 mt-0.5">▸</span>
                        {h}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              {exhibition.ai_editorial.artist_intro && (
                <div className="border-t border-warm-border pt-4">
                  <p className="text-xs font-bold text-warm-muted mb-2 uppercase tracking-wide">アーティストについて</p>
                  <p className="text-sm text-gray-700 leading-relaxed">
                    {exhibition.ai_editorial.artist_intro}
                  </p>
                </div>
              )}
            </div>
          </section>
        )}
      </ExhibitionActionsClient>

      {/* この美術館の他の展覧会 */}
      {relatedExhibitions.length > 0 && (
        <section className="mt-12">
          <h2 className="font-serif text-xl font-bold mb-5">この美術館の他の展覧会</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {relatedExhibitions.map((e) => (
              <ExhibitionCard key={e.id} exhibition={e} />
            ))}
          </div>
        </section>
      )}

      {/* 近くで開催中 */}
      {nearbyExhibitions.length > 0 && (
        <section className="mt-10">
          <h2 className="font-serif text-xl font-bold mb-5">
            {museum?.prefecture}で開催中の展覧会
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {nearbyExhibitions.map((e) => (
              <ExhibitionCard key={e.id} exhibition={e} />
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
