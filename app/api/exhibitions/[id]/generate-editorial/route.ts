import { NextRequest, NextResponse } from "next/server"
import Anthropic from "@anthropic-ai/sdk"
import { createAdminClient } from "@/lib/supabase/admin"
import { createClient } from "@/lib/supabase/server"
import type { AiEditorial } from "@/types/database"

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY })
const TAVILY_API_KEY = process.env.TAVILY_API_KEY

// Tavily検索結果の型
interface TavilyResult {
  title: string
  url: string
  content: string
  score: number
}

async function tavilySearch(query: string): Promise<TavilyResult[]> {
  const res = await fetch("https://api.tavily.com/search", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      api_key: TAVILY_API_KEY,
      query,
      search_depth: "advanced",
      max_results: 5,
      include_answer: false,
    }),
  })
  if (!res.ok) throw new Error(`Tavily error: ${res.status}`)
  const data = await res.json()
  return (data.results ?? []) as TavilyResult[]
}

function buildSearchContext(results: TavilyResult[]): string {
  return results
    .map((r, i) => `[${i + 1}] ${r.title}\n${r.content}`)
    .join("\n\n")
}

export async function POST(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  // 管理者チェック
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 })

  const { data: profile } = await supabase
    .from("profiles").select("role").eq("id", user.id).single()
  if (profile?.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  const { id } = await params
  const adminSupabase = createAdminClient()

  // 展覧会データ取得
  const { data: exhibition } = await adminSupabase
    .from("exhibitions")
    .select("*, museum:museums(name, prefecture)")
    .eq("id", id)
    .single()

  if (!exhibition) return NextResponse.json({ error: "Not found" }, { status: 404 })

  const museum = exhibition.museum as { name: string; prefecture: string } | null
  const searchQueries = [
    `${exhibition.title} ${museum?.name ?? ""} ${exhibition.start_date.slice(0, 4)}`,
    `${exhibition.title} 見どころ 作品`,
  ]

  // Tavily検索（2クエリ並列）
  let searchContext = ""
  try {
    const [r1, r2] = await Promise.all(searchQueries.map(tavilySearch))
    const combined = [...r1, ...r2].filter(
      (r, i, arr) => arr.findIndex((x) => x.url === r.url) === i // URL重複排除
    )
    searchContext = buildSearchContext(combined)
  } catch (e) {
    // 検索失敗時はClaudeの学習データのみで生成（警告だけ出す）
    console.warn("Tavily search failed, falling back to model knowledge:", e)
  }

  // Claude で解説文生成
  const prompt = `あなたは日本のアート情報ポータルの編集者です。
以下の展覧会情報と参考資料をもとに、オリジナルの編集部解説文を日本語で作成してください。

## 展覧会情報
- タイトル: ${exhibition.title}${exhibition.title_sub ? `（${exhibition.title_sub}）` : ""}
- 会場: ${museum?.name ?? "不明"}（${museum?.prefecture ?? ""}）
- 会期: ${exhibition.start_date} ～ ${exhibition.end_date}
- 公式説明: ${exhibition.description ?? "なし"}

## 参考資料（Web検索結果）
${searchContext || "（検索結果なし。学習データをもとに記述してください）"}

## 出力ルール
- 参考資料をそのままコピーせず、必ず自分の言葉で再構成してください
- 確認できない情報は書かないでください（捏造禁止）
- 以下のJSON形式のみで出力し、他のテキストは一切含めないでください

\`\`\`json
{
  "overview": "展覧会の概要・見どころを200字程度で。何を、なぜ今見るべきかを伝える文章。",
  "highlights": [
    "見どころ①（1文で具体的に）",
    "見どころ②（1文で具体的に）",
    "見どころ③（1文で具体的に）"
  ],
  "artist_intro": "個展・回顧展の場合はアーティスト紹介を150字程度で。グループ展や企画展の場合はnullにしてください。"
}
\`\`\``

  let editorial: AiEditorial
  try {
    const message = await anthropic.messages.create({
      model: "claude-sonnet-5",
      max_tokens: 1024,
      messages: [{ role: "user", content: prompt }],
    })

    const raw = message.content[0].type === "text" ? message.content[0].text : ""
    const jsonMatch = raw.match(/```json\s*([\s\S]*?)```/)
    const parsed = JSON.parse(jsonMatch ? jsonMatch[1] : raw)

    editorial = {
      overview: parsed.overview ?? "",
      highlights: Array.isArray(parsed.highlights) ? parsed.highlights.slice(0, 3) : [],
      artist_intro: parsed.artist_intro ?? null,
      generated_at: new Date().toISOString(),
      search_queries: searchQueries,
    }
  } catch (e) {
    console.error("Claude generation failed:", e)
    return NextResponse.json({ error: "Generation failed" }, { status: 500 })
  }

  // DBに保存
  const { error: saveError } = await adminSupabase
    .from("exhibitions")
    .update({
      ai_editorial: editorial,
      ai_editorial_updated_at: new Date().toISOString(),
    })
    .eq("id", id)

  if (saveError) {
    console.error("Save failed:", saveError)
    return NextResponse.json({ error: "Save failed" }, { status: 500 })
  }

  return NextResponse.json({ editorial })
}
