import { createClient } from "@/lib/supabase/server"
import { notFound } from "next/navigation"
import Link from "next/link"
import type { Metadata } from "next"
import type { Museum, Exhibition, ExhibitionStatus } from "@/types/database"
import ExhibitionCard from "@/components/exhibitions/ExhibitionCard"
import ExhibitionStatusBadge from "@/components/exhibitions/ExhibitionStatusBadge"
import Breadcrumb from "@/components/ui/Breadcrumb"
import MuseumFollowButton from "@/components/museums/MuseumFollowButton"

interface Props {
  params: Promise<{ id: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const supabase = await createClient()
  const { data } = await supabase.from("museums").select("name").eq("id", id).eq("is_published", true).single()
  return { title: data?.name ?? "美術館詳細" }
}

export default async function MuseumDetailPage({ params }: Props) {
  const { id } = await params
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()

  const { data: rawMuseum } = await supabase
    .from("museums")
    .select("*")
    .eq("id", id)
    .eq("is_published", true)
    .single()

  if (!rawMuseum) notFound()
  const museum = rawMuseum as Museum

  const { data: followData } = user
    ? await (supabase
        .from("museum_follows" as never)
        .select("id")
        .eq("user_id", user.id)
        .eq("museum_id", id)
        .maybeSingle() as unknown as Promise<{ data: { id: string } | null }>)
    : { data: null }

  const isFollowing = !!followData

  const { data: rawExhibitions } = await supabase
    .from("exhibitions")
    .select("*, museum:museums(*), tags:exhibition_tags(tag:tags(*))")
    .eq("museum_id", id)
    .eq("is_published", true)
    .order("start_date", { ascending: false })

  // status を日付から動的に計算し、開催中 → 開催予定 → 終了 の順に並べ替え
  const today = new Date().toISOString().split("T")[0]
  const priority: Record<ExhibitionStatus, number> = { ongoing: 0, upcoming: 1, ended: 2 }
  const exhibitions = ((rawExhibitions ?? []) as unknown as Exhibition[])
    .map((e) => ({
      ...e,
      status: (e.end_date < today ? "ended" : e.start_date > today ? "upcoming" : "ongoing") as ExhibitionStatus,
    }))
    .sort((a, b) => {
      const pa = priority[a.status] ?? 2
      const pb = priority[b.status] ?? 2
      if (pa !== pb) return pa - pb
      return a.end_date < b.end_date ? -1 : 1
    })

  const ongoingOrUpcoming = exhibitions.filter((e) => e.status !== "ended")
  const ended = exhibitions.filter((e) => e.status === "ended")

  // Google Maps Embed URL を構築
  // /v1/place に名称+住所を渡すと「選択状態」で表示される。
  // 座標を q= に渡すと Place 未一致エラーになるため、常に名称で検索する。
  const mapsApiKey = process.env.GOOGLE_MAPS_API_KEY
  let mapsEmbedUrl: string | null = null
  if (mapsApiKey) {
    const query = museum.address ? `${museum.name} ${museum.address}` : museum.name
    mapsEmbedUrl = `https://www.google.com/maps/embed/v1/place?key=${mapsApiKey}&q=${encodeURIComponent(query)}&language=ja&zoom=16`
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <Breadcrumb crumbs={[
        { label: "ホーム", href: "/" },
        { label: "美術館一覧", href: "/museums" },
        { label: museum.name },
      ]} />

      {/* 名称 + 基本情報（左）/ 画像（右）の2カラムレイアウト
          items-stretch（デフォルト）で両カラムを同じ高さに揃え、画像は h-full で追随する */}
      <div className={`mb-6 ${museum.image_url ? "grid grid-cols-1 sm:grid-cols-2 gap-6" : ""}`}>
        <div>
          {/* 名称 + フォローボタン */}
          <div className="flex items-center justify-between gap-3 mb-1">
            <h1 className="text-2xl font-bold text-ink">{museum.name}</h1>
            <MuseumFollowButton museumId={museum.id} initialFollowing={isFollowing} userId={user?.id ?? null} />
          </div>
          {museum.name_kana && (
            <p className="text-sm text-muted mb-4">{museum.name_kana}</p>
          )}

          {/* 基本情報 */}
          <div className="bg-white rounded-xl border border-gray-200 p-5 space-y-3 text-sm">
            {museum.address && (
              <div className="flex gap-4">
                <span className="text-muted w-20 shrink-0">住所</span>
                <span className="text-foreground">{museum.address}</span>
              </div>
            )}
            {museum.phone && (
              <div className="flex gap-4">
                <span className="text-muted w-20 shrink-0">電話番号</span>
                <span className="text-foreground">{museum.phone}</span>
              </div>
            )}
            {museum.opening_hours && (
              <div className="flex gap-4">
                <span className="text-muted w-20 shrink-0">営業時間</span>
                <pre className="text-foreground text-sm whitespace-pre-wrap font-sans leading-relaxed">
                  {museum.opening_hours}
                </pre>
              </div>
            )}
            {museum.url && (
              <div className="flex gap-4">
                <span className="text-muted w-20 shrink-0">公式サイト</span>
                <a
                  href={museum.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-navy hover:underline break-all"
                >
                  {museum.url}
                </a>
              </div>
            )}
          </div>
        </div>

        {/* 画像（右カラム）- h-full で左カラム（基本情報）の高さに追随して下端を揃える */}
        {museum.image_url && (
          <div className="rounded-xl overflow-hidden border border-gray-200 h-full min-h-56">
            <img
              src={museum.image_url}
              alt={museum.name}
              className="w-full h-full object-cover"
            />
          </div>
        )}
      </div>

      {/* 紹介文（＜美術館紹介＞＜所蔵作品＞＜常設展情報＞の3セクション構造） */}
      {museum.description && (
        <div className="mb-8 space-y-4">
          {museum.description.split(/\n(?=＜)/).map((section, i) => {
            const lines = section.split("\n")
            const header = lines[0].match(/^＜(.+)＞$/)
            const body = lines.slice(1).join("\n").trim()
            if (!header || !body) return null
            return (
              <div key={i}>
                <h2 className="text-sm font-bold text-muted uppercase tracking-wide mb-1">
                  {header[1]}
                </h2>
                <p className="text-foreground text-sm leading-relaxed whitespace-pre-wrap">{body}</p>
              </div>
            )
          })}
        </div>
      )}

      {/* 開催中・開催予定の展覧会 */}
      {ongoingOrUpcoming.length > 0 && (
        <section className="mb-8">
          <h2 className="font-bold text-lg mb-4">開催中・開催予定の展覧会</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {ongoingOrUpcoming.map((e) => (
              <ExhibitionCard key={e.id} exhibition={e} />
            ))}
          </div>
        </section>
      )}

      {/* アクセス（地図） */}
      {mapsEmbedUrl && (
        <section className="mb-8">
          <h2 className="font-bold text-lg mb-4">アクセス</h2>
          <div className="rounded-xl overflow-hidden border border-gray-200">
            <iframe
              src={mapsEmbedUrl}
              width="100%"
              height="360"
              style={{ border: 0 }}
              allowFullScreen
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              title={`${museum.name}の地図`}
            />
          </div>
        </section>
      )}

      {/* 過去の展覧会 */}
      {ended.length > 0 && (
        <section>
          <h2 className="font-bold text-lg mb-4 text-gray-600">過去の展覧会</h2>
          <div className="space-y-2">
            {ended.map((e) => (
              <Link
                key={e.id}
                href={`/exhibitions/${e.id}`}
                className="flex items-center justify-between bg-white border border-gray-200 rounded-xl px-4 py-3 hover:shadow-sm transition-shadow"
              >
                <div>
                  <p className="text-sm font-medium text-foreground">{e.title}</p>
                  <p className="text-xs text-muted">{e.start_date} ～ {e.end_date}</p>
                </div>
                <ExhibitionStatusBadge status={e.status} />
              </Link>
            ))}
          </div>
        </section>
      )}

      {exhibitions.length === 0 && (
        <p className="text-muted text-sm">この美術館の展覧会はまだ登録されていません。</p>
      )}
    </div>
  )
}
