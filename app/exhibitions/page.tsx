import { createClient } from "@/lib/supabase/server"
import Link from "next/link"
import ExhibitionCard from "@/components/exhibitions/ExhibitionCard"
import ExhibitionFilters from "@/components/exhibitions/ExhibitionFilters"
import type { Exhibition, ExhibitionStatus } from "@/types/database"
import type { Metadata } from "next"

function computeStatus(startDate: string, endDate: string, today: string): ExhibitionStatus {
  if (endDate < today) return "ended"
  if (startDate > today) return "upcoming"
  return "ongoing"
}

export const metadata: Metadata = { title: "展覧会を探す" }

interface SearchParams {
  prefecture?: string
  statuses?: string   // カンマ区切り: "ongoing,upcoming"
  sort?: string       // "" | "ending_soon" | "wishlist_desc"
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
  const { prefecture, statuses, sort = "" } = await searchParams
  const supabase = await createClient()

  const statusList = statuses
    ? statuses.split(",").filter((s) => ["upcoming", "ongoing", "ended"].includes(s))
    : []

  const museumJoin = prefecture ? "museum:museums!inner(*)" : "museum:museums(*)"

  let query = supabase
    .from("exhibitions")
    .select(`*, ${museumJoin}, tags:exhibition_tags(tag:tags(*))`)
    .order("start_date", { ascending: true })

  if (prefecture) {
    query = query.eq("museum.prefecture", prefecture)
  }

  const { data: rawExhibitions, error } = await query

  if (error) console.error(error)

  const today = new Date().toISOString().split("T")[0]

  // status を日付から動的に計算し、statusList によるフィルタも JS 側で実施
  const rawList = (rawExhibitions ?? []) as unknown as Exhibition[]
  const exhibitionsWithComputedStatus = rawList.map((e) => ({
    ...e,
    status: computeStatus(e.start_date, e.end_date, today),
  }))

  const filtered =
    statusList.length > 0 && statusList.length < 3
      ? exhibitionsWithComputedStatus.filter((e) => statusList.includes(e.status))
      : exhibitionsWithComputedStatus

  const exhibitions = sortExhibitions(filtered, sort)

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">展覧会を探す</h1>
        <div className="flex items-center gap-1 bg-gray-100 rounded-lg p-1">
          <span className="text-xs px-3 py-1.5 rounded-md bg-white font-medium text-gray-900 shadow-sm">
            一覧
          </span>
          <Link
            href="/museums/map"
            className="text-xs px-3 py-1.5 rounded-md text-gray-500 hover:text-gray-900 transition-colors"
          >
            🗺 地図
          </Link>
        </div>
      </div>
      <ExhibitionFilters
        currentPrefecture={prefecture}
        currentStatuses={statusList}
        currentSort={sort}
      />
      <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {exhibitions.map((exhibition) => (
          <ExhibitionCard key={exhibition.id} exhibition={exhibition} />
        ))}
        {!exhibitions.length && (
          <p className="col-span-3 text-center text-gray-500 py-16">
            該当する展覧会が見つかりませんでした。
          </p>
        )}
      </div>
    </div>
  )
}
