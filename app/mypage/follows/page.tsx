import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import Link from "next/link"
import type { Metadata } from "next"
import type { Exhibition } from "@/types/database"
import ExhibitionCard from "@/components/exhibitions/ExhibitionCard"
import UnfollowButton from "@/components/mypage/UnfollowButton"

export const metadata: Metadata = { title: "フォロー中の美術館 | アートめぐり" }

type MuseumFollow = {
  museum_id: string
  museum: {
    id: string
    name: string
    prefecture: string
    image_url: string | null
    is_published: boolean
  }
}

export default async function FollowsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  const today = new Date().toISOString().split("T")[0]!

  const { data: rawFollows } = await supabase
    .from("museum_follows" as never)
    .select("museum_id, museum:museums(id, name, prefecture, image_url, is_published)")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false }) as unknown as { data: MuseumFollow[] | null }

  const follows = (rawFollows ?? []).filter(f => f.museum.is_published !== false)
  const museumIds = follows.map(f => f.museum_id)

  let exhibitionsByMuseum: Record<string, Exhibition[]> = {}
  if (museumIds.length > 0) {
    const { data: rawExhibitions } = await supabase
      .from("exhibitions")
      .select("*, museum:museums(id, name, prefecture)")
      .eq("is_published", true)
      .in("museum_id", museumIds)
      .gte("end_date", today)
      .order("start_date", { ascending: true })

    const exhibitions = (rawExhibitions ?? []) as unknown as Exhibition[]
    exhibitionsByMuseum = exhibitions.reduce<Record<string, Exhibition[]>>((acc, ex) => {
      if (!acc[ex.museum_id]) acc[ex.museum_id] = []
      acc[ex.museum_id].push(ex)
      return acc
    }, {})
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <div className="flex items-center gap-3 mb-8">
        <Link href="/mypage" className="text-muted hover:text-navy transition-colors">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-5 h-5">
            <path fillRule="evenodd" d="M11.78 5.22a.75.75 0 0 1 0 1.06L8.06 10l3.72 3.72a.75.75 0 1 1-1.06 1.06l-4.25-4.25a.75.75 0 0 1 0-1.06l4.25-4.25a.75.75 0 0 1 1.06 0Z" clipRule="evenodd" />
          </svg>
        </Link>
        <h1 className="font-bold text-xl">フォロー中の美術館（{follows.length}館）</h1>
      </div>

      {follows.length === 0 ? (
        <div className="text-center py-16">
          <p className="text-muted text-sm mb-4">フォロー中の美術館はありません。</p>
          <Link href="/museums" className="text-navy text-sm underline">
            美術館を探す
          </Link>
        </div>
      ) : (
        <div className="space-y-10">
          {follows.map(({ museum_id, museum }) => {
            const exhibitions = exhibitionsByMuseum[museum_id] ?? []
            return (
              <section key={museum_id}>
                <div className="flex items-start justify-between mb-3 gap-3">
                  <div className="min-w-0">
                    <Link
                      href={`/museums/${museum_id}`}
                      className="font-bold text-base hover:underline line-clamp-1"
                    >
                      {museum.name}
                    </Link>
                    <p className="text-xs text-muted mt-0.5">{museum.prefecture}</p>
                  </div>
                  <UnfollowButton museumId={museum_id} />
                </div>

                {exhibitions.length === 0 ? (
                  <p className="text-sm text-muted py-4 bg-paper-dim rounded-xl text-center">
                    現在、開催予定の展覧会はありません。
                  </p>
                ) : (
                  <div className="flex gap-4 overflow-x-auto pb-2 -mx-4 px-4 sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
                    {exhibitions.map(ex => (
                      <div key={ex.id} className="w-[calc(50vw-40px)] sm:w-[200px] shrink-0 flex flex-col">
                        <ExhibitionCard exhibition={ex} />
                      </div>
                    ))}
                  </div>
                )}

                <div className="border-b border-line mt-10" />
              </section>
            )
          })}
        </div>
      )}
    </div>
  )
}
