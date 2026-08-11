import { createClient } from "@/lib/supabase/server"
import Link from "next/link"
import type { Metadata } from "next"
import MuseumRegionNav from "@/components/museums/MuseumRegionNav"
import MuseumFollowButton from "@/components/museums/MuseumFollowButton"

export const metadata: Metadata = { title: "美術館一覧" }

// 都道府県の表記は DB の prefecture カラムの値（都道府県の正式名称）に合わせる
const REGIONS = [
  {
    id: "hokkaido-tohoku",
    name: "北海道・東北",
    prefectures: ["北海道", "青森県", "岩手県", "宮城県", "秋田県", "山形県", "福島県"],
  },
  {
    id: "kanto",
    name: "関東",
    prefectures: ["茨城県", "栃木県", "群馬県", "埼玉県", "千葉県", "東京都", "神奈川県"],
  },
  {
    id: "chubu",
    name: "北陸・中部",
    prefectures: ["新潟県", "富山県", "石川県", "福井県", "山梨県", "長野県", "岐阜県", "静岡県", "愛知県", "三重県"],
  },
  {
    id: "kansai",
    name: "関西",
    prefectures: ["滋賀県", "京都府", "大阪府", "兵庫県", "奈良県", "和歌山県"],
  },
  {
    id: "chushikoku",
    name: "中四国",
    prefectures: ["鳥取県", "島根県", "岡山県", "広島県", "山口県", "徳島県", "香川県", "愛媛県", "高知県"],
  },
  {
    id: "kyushu",
    name: "九州・沖縄",
    prefectures: ["福岡県", "佐賀県", "長崎県", "熊本県", "大分県", "宮崎県", "鹿児島県", "沖縄県"],
  },
]

export default async function MuseumsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: museums } = await supabase
    .from("museums")
    .select("*")
    .eq("is_published", true)
    .order("name")

  let followedSet = new Set<string>()
  if (user) {
    const { data: followData } = await supabase
      .from("museum_follows" as never)
      .select("museum_id")
      .eq("user_id", user.id) as { data: { museum_id: string }[] | null }
    followedSet = new Set((followData ?? []).map((f) => f.museum_id))
  }

  // 都道府県別にグループ化
  const grouped = (museums ?? []).reduce<Record<string, typeof museums>>((acc, m) => {
    if (!m) return acc
    const pref = m.prefecture
    if (!acc[pref]) acc[pref] = []
    acc[pref]!.push(m)
    return acc
  }, {})

  // 実際に美術館が存在する地方のみ表示
  const activeRegions = REGIONS.filter((r) =>
    r.prefectures.some((p) => (grouped[p]?.length ?? 0) > 0)
  )

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      {/* ページヘッダー + ビュー切替タブ */}
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-foreground">美術館一覧</h1>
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

      {/* 地方ナビゲーション */}
      <MuseumRegionNav regions={activeRegions} />

      {/* 地方別 → 都道府県別リスト */}
      {activeRegions.map((region) => {
        const activePrefectures = region.prefectures.filter(
          (p) => (grouped[p]?.length ?? 0) > 0
        )
        return (
          <section key={region.id} id={region.id} className="mb-12 scroll-mt-24">
            <h2 className="text-base font-bold text-foreground mb-5 pb-2 border-b-2 border-terracotta">
              {region.name}
            </h2>
            {activePrefectures.map((pref) => (
              <section key={pref} className="mb-6">
                <h3 className="font-bold text-warm-muted text-sm mb-3">{pref}</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {grouped[pref]?.map((museum) => (
                    <div
                      key={museum.id}
                      className="bg-white border border-warm-border rounded-xl px-4 py-3 hover:shadow-sm transition-shadow flex items-center gap-2"
                    >
                      <Link href={`/museums/${museum.id}`} className="flex-1 min-w-0">
                        <p className="font-medium text-sm text-foreground">{museum.name}</p>
                        {museum.address && (
                          <p className="text-xs text-warm-muted mt-0.5">{museum.address}</p>
                        )}
                      </Link>
                      <MuseumFollowButton
                        museumId={museum.id}
                        initialFollowing={followedSet.has(museum.id)}
                        userId={user?.id ?? null}
                      />
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </section>
        )
      })}

      {!museums?.length && (
        <p className="text-warm-muted text-center py-16">美術館データがまだ登録されていません。</p>
      )}
    </div>
  )
}
