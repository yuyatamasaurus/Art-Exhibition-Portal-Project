import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import Link from "next/link"
import CandidateActions from "./CandidateActions"

export const dynamic = "force-dynamic"

type Candidate = {
  id: string
  title: string
  title_sub: string | null
  start_date: string | null
  end_date: string | null
  official_url: string | null
  poster_image_url: string | null
  confidence: "high" | "low"
  duplicate_of: string | null
  museum: { name: string; prefecture: string } | null
}

export default async function CandidatesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  const { data: profile } = await supabase
    .from("profiles").select("role").eq("id", user.id).single()
  if (profile?.role !== "admin") redirect("/")

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { data: candidates } = await (supabase as any)
    .from("exhibition_candidates")
    .select("id, title, title_sub, start_date, end_date, official_url, poster_image_url, confidence, duplicate_of, museum:museums(name, prefecture)")
    .eq("status", "pending")
    .order("confidence", { ascending: false }) // high（JSON-LD）を先頭に
    .order("created_at", { ascending: false })

  const items = (candidates ?? []) as Candidate[]
  const total = items.length

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">展覧会候補の承認</h1>
          <p className="text-sm text-warm-muted mt-1">
            自動収集された展覧会候補を確認してください（承認待ち: {total}件）
          </p>
        </div>
        <Link href="/admin" className="text-sm text-warm-muted hover:text-foreground">
          ← 管理トップ
        </Link>
      </div>

      {total === 0 ? (
        <div className="text-center py-20 text-warm-muted">
          <p>承認待ちの候補はありません。</p>
          <p className="text-sm mt-2">スクリプトを実行して展覧会候補を収集してください。</p>
          <code className="block mt-4 text-xs bg-gray-100 rounded px-4 py-2 inline-block">
            npx tsx scripts/collect-exhibitions.ts
          </code>
        </div>
      ) : (
        <div className="divide-y divide-line">
          {items.map((c) => {
            const hasDate = c.start_date && c.end_date
            const isHigh = c.confidence === "high"
            return (
              <div key={c.id} className="py-5">
                <div className="flex flex-col sm:flex-row sm:items-start gap-4">
                  {/* サムネイル */}
                  {c.poster_image_url && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={c.poster_image_url}
                      alt={c.title}
                      className="w-20 h-20 object-cover shrink-0 rounded"
                    />
                  )}

                  {/* 情報 */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                          isHigh
                            ? "bg-[#E6F2EC] text-[#2A6645]"
                            : "bg-[#FFF3CD] text-[#856404]"
                        }`}
                      >
                        {isHigh ? "JSON-LD（高信頼）" : "AI抽出（要確認）"}
                      </span>
                      {c.duplicate_of && (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-red-100 text-red-600 font-medium">
                          重複の可能性あり
                        </span>
                      )}
                    </div>

                    <p className="font-semibold text-foreground">{c.title}</p>
                    {c.title_sub && (
                      <p className="text-sm text-warm-muted">{c.title_sub}</p>
                    )}
                    <p className="text-xs text-warm-muted mt-1">
                      {c.museum?.name}（{c.museum?.prefecture}）
                    </p>
                    <p className="text-xs text-warm-muted mt-0.5">
                      {hasDate
                        ? `${c.start_date} 〜 ${c.end_date}`
                        : "⚠️ 会期不明（承認前に公式ページで確認が必要）"}
                    </p>
                    {c.official_url && (
                      <a
                        href={c.official_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-[#1a2a4a] hover:underline mt-1 inline-block"
                      >
                        公式ページを確認 →
                      </a>
                    )}
                  </div>

                  {/* 承認・却下ボタン */}
                  <CandidateActions candidateId={c.id} />
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
