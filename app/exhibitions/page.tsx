import { createClient } from "@/lib/supabase/server"
import Link from "next/link"
import ExhibitionFilters from "@/components/exhibitions/ExhibitionFilters"
import ExhibitionGrid from "@/components/exhibitions/ExhibitionGrid"
import type { Exhibition, ExhibitionStatus } from "@/types/database"
import type { Metadata } from "next"
import { computeStatus } from "@/lib/exhibitions"

export const metadata: Metadata = { title: "展覧会を探す" }

interface SearchParams {
  prefecture?: string   // カンマ区切りで複数可: "東京都,大阪府"
  statuses?: string    // カンマ区切り: "ongoing,upcoming"
  sort?: string        // "" | "ending_soon" | "wishlist_desc"
  q?: string           // キーワード検索
  date?: string        // YYYY-MM-DD: その日に開催中の展覧会のみ
  ending_soon?: string // "1": 残り7日以内の開催中展覧会のみ
  followed?: string    // "1": フォロー中の美術館のみ
}

function sortExhibitions(exhibitions: Exhibition[], sort: string): Exhibition[] {
  if (sort === "wishlist_desc") {
    return [...exhibitions].sort((a, b) => b.wishlist_count - a.wishlist_count)
  }
  if (sort === "ending_soon") {
    const priority: Record<ExhibitionStatus, number> = { ongoing: 0, upcoming: 1, ended: 2 }
    return [...exhibitions].sort((a, b) => {
      const pa = priority[a.status] ?? 2
      const pb = priority[b.status] ?? 2
      if (pa !== pb) return pa - pb
      return a.end_date < b.end_date ? -1 : 1
    })
  }
  // デフォルト: start_date 昇順（クエリ側で指定済み）
  return exhibitions
}

export default async function ExhibitionsPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  const { prefecture, statuses, sort = "", q, date, ending_soon, followed } = await searchParams
  const endingSoon = ending_soon === "1"
  const followedOnly = followed === "1"
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()

  const statusList = statuses
    ? statuses.split(",").filter((s) => ["upcoming", "ongoing", "ended"].includes(s))
    : []

  const prefList = prefecture ? prefecture.split(",").filter(Boolean) : []

  // フォロー中美術館IDの取得
  let followedMuseumIds: string[] | null = null
  if (followedOnly && user) {
    const { data: followData } = await supabase
      .from("museum_follows" as never)
      .select("museum_id")
      .eq("user_id", user.id) as { data: { museum_id: string }[] | null }
    followedMuseumIds = (followData ?? []).map((f) => f.museum_id)
  }

  // 都道府県フィルタ: embedded resource フィルタは不安定なため
  // museums テーブルで先に id を取得し、museum_id で直接 IN フィルタする
  let museumIdFilter: string[] | null = null
  if (prefList.length > 0) {
    const { data: museumsForPref } = await supabase
      .from("museums")
      .select("id")
      .eq("is_published", true)
      .in("prefecture", prefList)
    museumIdFilter = (museumsForPref ?? []).map((m: { id: string }) => m.id)
  }

  // フォロー中フィルタと都道府県フィルタを合成（AND条件）
  if (followedMuseumIds !== null) {
    museumIdFilter = museumIdFilter !== null
      ? museumIdFilter.filter((id) => followedMuseumIds!.includes(id))
      : followedMuseumIds
  }

  // キーワードで美術館名を検索（OR 検索のために museum_id リストを事前取得）
  let kwMuseumIds: string[] = []
  if (q) {
    const { data: kwMuseums } = await supabase
      .from("museums")
      .select("id")
      .eq("is_published", true)
      .ilike("name", `%${q}%`)
    kwMuseumIds = (kwMuseums ?? []).map((m: { id: string }) => m.id)
  }

  let rawExhibitions: unknown[] = []
  let fetchError: unknown = null

  // 対象美術館が 0 件の場合はクエリをスキップ（空確定）
  if (museumIdFilter === null || museumIdFilter.length > 0) {
    let query = supabase
      .from("exhibitions")
      .select("*, museum:museums(*), tags:exhibition_tags(tag:tags(*))")
      .eq("is_published", true)
      .order("start_date", { ascending: true })

    if (museumIdFilter !== null) {
      query = query.in("museum_id", museumIdFilter)
    }

    if (q) {
      // タイトル・説明・美術館名の OR 検索
      // 美術館名マッチがある場合は museum_id.in.() を OR 条件に加える
      if (kwMuseumIds.length > 0) {
        query = query.or(
          `title.ilike.%${q}%,description.ilike.%${q}%,museum_id.in.(${kwMuseumIds.join(",")})`
        )
      } else {
        query = query.or(`title.ilike.%${q}%,description.ilike.%${q}%`)
      }
    }

    // 日付フィルタ: start_date <= date <= end_date の展覧会のみ
    if (date) {
      query = query.lte("start_date", date).gte("end_date", date)
    }

    const { data, error } = await query
    if (error) {
      console.error(error)
      fetchError = error
    }
    rawExhibitions = data ?? []
  }

  if (fetchError) console.error(fetchError)

  const today = new Date().toISOString().split("T")[0]

  // status を日付から動的に計算し、statusList によるフィルタも JS 側で実施
  const rawList = rawExhibitions as unknown as Exhibition[]
  const exhibitionsWithComputedStatus = rawList.map((e) => ({
    ...e,
    status: computeStatus(e.start_date, e.end_date, today),
  }))

  const filtered =
    statusList.length > 0 && statusList.length < 3
      ? exhibitionsWithComputedStatus.filter((e) => statusList.includes(e.status))
      : exhibitionsWithComputedStatus

  const endingSoonFiltered = endingSoon
    ? filtered.filter((e) => {
        if (e.status !== "ongoing") return false
        const daysLeft = Math.ceil(
          (new Date(e.end_date).getTime() - new Date(today).getTime()) / (1000 * 60 * 60 * 24)
        )
        return daysLeft >= 0 && daysLeft <= 7
      })
    : filtered

  const exhibitions = sortExhibitions(endingSoonFiltered, sort)

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-serif text-2xl font-bold text-foreground">展覧会を探す</h1>
        <div className="flex items-center gap-1 bg-cream-dark rounded-lg p-1">
          <span className="text-xs px-3 py-1.5 rounded-md bg-white font-medium text-foreground shadow-sm">
            一覧
          </span>
          <Link
            href="/museums/map"
            className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-md text-warm-muted hover:text-foreground transition-colors"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5">
              <path fillRule="evenodd" d="m9.69 18.933.003.001C9.89 19.02 10 19 10 19s.11.02.308-.066l.002-.001.006-.003.018-.008a5.741 5.741 0 0 0 .281-.14c.186-.096.446-.24.757-.433.62-.384 1.445-.966 2.274-1.765C15.302 15.57 17 13.162 17 10a7 7 0 1 0-14 0c0 3.162 1.698 5.57 3.354 7.185a13.46 13.46 0 0 0 2.274 1.765 11.369 11.369 0 0 0 1.02.56l.018.008.006.003ZM10 11.25a1.25 1.25 0 1 0 0-2.5 1.25 1.25 0 0 0 0 2.5Z" clipRule="evenodd" />
            </svg>
            地図
          </Link>
        </div>
      </div>
      <ExhibitionFilters
        currentPrefecture={prefecture}
        currentStatuses={statusList}
        currentSort={sort}
        currentKeyword={q}
        currentDate={date}
        currentEndingSoon={endingSoon}
        currentFollowed={followedOnly}
        isLoggedIn={!!user}
      />
      <ExhibitionGrid
        key={`${prefecture}-${statuses}-${sort}-${q}-${date}-${ending_soon}-${followed}`}
        exhibitions={exhibitions}
      />
    </div>
  )
}
