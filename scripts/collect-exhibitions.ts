/**
 * 展覧会情報の自動収集スクリプト（フェーズ1: JSON-LD + フェーズ2: Claude Haiku）
 *
 * 実行: npx tsx scripts/collect-exhibitions.ts
 *
 * 処理の流れ:
 *   1. museums テーブルから exhibitions_url が設定された館を取得
 *   2. 各館の展覧会一覧ページからリンクURLを抽出
 *   3. 各詳細URLから JSON-LD(Event) で情報を機械的に取得
 *      → JSON-LD がない場合は Claude Haiku で本文から抽出（ANTHROPIC_API_KEY が必要）
 *   4. 重複チェック後、exhibition_candidates テーブルに保存
 */

import { createClient } from "@supabase/supabase-js"
import Anthropic from "@anthropic-ai/sdk"
import * as fs from "fs"
import * as path from "path"
import { fileURLToPath } from "url"

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// ─── 環境変数の読み込み ─────────────────────────────────────────────
// ローカル実行時は .env.local から、GitHub Actions 実行時は process.env から読む

function loadEnv(filePath: string): Record<string, string> {
  const env: Record<string, string> = {}
  if (!fs.existsSync(filePath)) return env
  for (const line of fs.readFileSync(filePath, "utf-8").split("\n")) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith("#")) continue
    const eqIdx = trimmed.indexOf("=")
    if (eqIdx < 0) continue
    const key = trimmed.slice(0, eqIdx).trim()
    let val = trimmed.slice(eqIdx + 1).trim()
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1)
    }
    env[key] = val
  }
  return env
}

const localEnv = loadEnv(path.resolve(__dirname, "..", ".env.local"))
const get = (key: string) => localEnv[key] ?? process.env[key] ?? ""

// --only=美術館名1,美術館名2 で特定の館のみ処理（省略時は全館）
const ONLY_MUSEUMS = process.argv.slice(2)
  .find((a) => a.startsWith("--only="))
  ?.replace("--only=", "")
  ?.split(",")
  .map((s) => s.trim())
  ?? null

const SUPABASE_URL = get("NEXT_PUBLIC_SUPABASE_URL")
const SUPABASE_KEY = get("SUPABASE_SERVICE_ROLE_KEY")
const ANTHROPIC_API_KEY = get("ANTHROPIC_API_KEY")

if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error("❌ NEXT_PUBLIC_SUPABASE_URL または SUPABASE_SERVICE_ROLE_KEY が未設定です")
  process.exit(1)
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const supabase = createClient(SUPABASE_URL, SUPABASE_KEY) as any

const anthropic = ANTHROPIC_API_KEY ? new Anthropic({ apiKey: ANTHROPIC_API_KEY }) : null

if (!anthropic) {
  console.warn("⚠️  ANTHROPIC_API_KEY が未設定のため Haiku 抽出は無効です（JSON-LD のみ収集）")
}

const UA = "Mozilla/5.0 (compatible; ArtMeguri/1.0; +https://art-meguri.vercel.app)"

function sleep(ms: number) {
  return new Promise<void>((r) => setTimeout(r, ms))
}

// ─── HTML取得 ────────────────────────────────────────────────────────

async function fetchHtml(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": UA, "Accept-Language": "ja,en;q=0.9", Accept: "text/html" },
      signal: AbortSignal.timeout(15000),
      redirect: "follow",
    })
    if (!res.ok) {
      console.warn(`  ⚠️  HTTP ${res.status}: ${url}`)
      return null
    }
    const ct = res.headers.get("content-type") ?? ""
    const charset = ct.match(/charset=([^\s;]+)/i)?.[1]?.toLowerCase() ?? "utf-8"
    if (["shift-jis", "shift_jis", "sjis", "x-sjis"].includes(charset)) {
      return new TextDecoder("shift-jis").decode(await res.arrayBuffer())
    }
    return await res.text()
  } catch (err) {
    console.warn(`  ⚠️  取得失敗: ${url}`, err instanceof Error ? err.message : "")
    return null
  }
}

// ─── JSON-LD 抽出 ────────────────────────────────────────────────────

function extractAllJsonLd(html: string): Record<string, unknown>[] {
  const out: Record<string, unknown>[] = []
  const re = /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
  let m
  while ((m = re.exec(html)) !== null) {
    try {
      const d = JSON.parse(m[1])
      if (Array.isArray(d)) out.push(...d)
      else if (d["@graph"] && Array.isArray(d["@graph"])) out.push(...d["@graph"])
      else out.push(d)
    } catch { /* ignore */ }
  }
  return out
}

function findByType(
  items: Record<string, unknown>[],
  ...types: string[]
): Record<string, unknown> | null {
  return items.find((i) => types.includes(String(i["@type"] ?? ""))) ?? null
}

function extractOgImage(html: string): string | null {
  const m =
    html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i) ??
    html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i)
  return m ? m[1] : null
}

// ─── 一覧ページからリンクURLを抽出 ──────────────────────────────────
// 一覧ページより「深い」パスのリンクだけを候補にする
// 例: 一覧 /exhibitions/ → 候補 /exhibitions/2026/some-show/

function extractExhibitionLinks(html: string, listingUrl: string): string[] {
  const urls = new Set<string>()
  const re = /href=["']([^"'#?]+)["']/gi
  let m
  const base = new URL(listingUrl)
  // ファイル名で終わるパス（/index.html など）は親ディレクトリを基準にする
  let listingPath = base.pathname.replace(/\/$/, "")
  if (/\.[a-z]{2,5}$/i.test(listingPath)) {
    listingPath = listingPath.replace(/\/[^/]+$/, "")
  }

  while ((m = re.exec(html)) !== null) {
    const href = m[1]
    if (!href) continue
    try {
      const absolute = href.startsWith("http") ? href : new URL(href, base).href
      const parsed = new URL(absolute)
      if (parsed.hostname !== base.hostname) continue
      if (/\.(jpg|jpeg|png|gif|webp|svg|css|js|pdf|zip)(\?|$)/i.test(parsed.pathname)) continue
      // 一覧URLより深い階層のパスのみを候補にする
      if (listingPath && !parsed.pathname.startsWith(listingPath + "/")) continue
      if (parsed.pathname === listingPath || parsed.pathname === listingPath + "/") continue
      urls.add(absolute)
    } catch { /* ignore */ }
  }
  return Array.from(urls)
}

// ─── 重複チェック ────────────────────────────────────────────────────

async function findDuplicateExhibition(museumId: string, title: string): Promise<string | null> {
  const { data } = await supabase
    .from("exhibitions")
    .select("id")
    .eq("museum_id", museumId)
    .eq("title", title)
    .maybeSingle()
  return data?.id ?? null
}

async function isAlreadyCandidate(sourceUrl: string): Promise<boolean> {
  const { data } = await supabase
    .from("exhibition_candidates")
    .select("id")
    .eq("source_url", sourceUrl)
    .maybeSingle()
  return !!data
}

// ─── 候補として保存 ──────────────────────────────────────────────────

interface CandidateData {
  museum_id: string
  title: string
  title_sub?: string | null
  description?: string | null
  start_date?: string | null
  end_date?: string | null
  admission_info?: string | null
  official_url: string
  poster_image_url?: string | null
  source_url: string
  raw_snapshot: string
  confidence: "high" | "low"
  duplicate_of?: string | null
}

async function saveCandidate(data: CandidateData): Promise<void> {
  const { error } = await supabase.from("exhibition_candidates").insert({
    museum_id:        data.museum_id,
    title:            data.title,
    title_sub:        data.title_sub ?? null,
    description:      data.description ?? null,
    start_date:       data.start_date ?? null,
    end_date:         data.end_date ?? null,
    admission_info:   data.admission_info ?? null,
    official_url:     data.official_url,
    poster_image_url: data.poster_image_url ?? null,
    source_url:       data.source_url,
    raw_snapshot:     data.raw_snapshot.slice(0, 3000),
    confidence:       data.confidence,
    duplicate_of:     data.duplicate_of ?? null,
  })

  if (error) {
    console.error(`    ❌ 保存失敗: ${error.message}`)
  } else {
    const badge = data.confidence === "high" ? "✅" : "🤖"
    console.log(`    ${badge} [${data.confidence}] ${data.title}`)
  }
}

// ─── Claude Haiku による構造化抽出 ──────────────────────────────────

interface HaikuResult {
  is_exhibition: boolean
  title?: string
  title_sub?: string | null
  start_date?: string | null
  end_date?: string | null
  description?: string | null
  admission_info?: string | null
}

async function extractWithHaiku(pageText: string, pageUrl: string): Promise<HaikuResult | null> {
  if (!anthropic) return null

  try {
    const response = await anthropic.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 512,
      messages: [
        {
          role: "user",
          content: `以下のウェブページのテキストから展覧会情報を抽出してください。
ページテキストに書かれていない情報は絶対に追加せず、不明な項目はnullにしてください。

URL: ${pageUrl}

ページテキスト（先頭3000文字）:
${pageText.slice(0, 3000)}`,
        },
      ],
      tools: [
        {
          name: "extract_exhibition_info",
          description: "展覧会ページから展覧会情報を構造化して抽出する",
          input_schema: {
            type: "object" as const,
            properties: {
              is_exhibition: {
                type: "boolean",
                description: "このページが展覧会の紹介ページかどうか",
              },
              title: {
                type: "string",
                description: "展覧会のタイトル（is_exhibitionがtrueの場合のみ）",
              },
              title_sub: {
                type: ["string", "null"] as const,
                description: "サブタイトルまたは英語タイトル",
              },
              start_date: {
                type: ["string", "null"] as const,
                description: "開催開始日（YYYY-MM-DD形式）",
              },
              end_date: {
                type: ["string", "null"] as const,
                description: "開催終了日（YYYY-MM-DD形式）",
              },
              description: {
                type: ["string", "null"] as const,
                description: "展覧会の説明（200文字以内）",
              },
              admission_info: {
                type: ["string", "null"] as const,
                description: "入館料・料金情報",
              },
            },
            required: ["is_exhibition"],
          },
        },
      ],
      tool_choice: { type: "tool", name: "extract_exhibition_info" },
    })

    const toolUse = response.content.find((b: { type: string }) => b.type === "tool_use")
    if (!toolUse || toolUse.type !== "tool_use") return null

    return (toolUse as { type: "tool_use"; input: HaikuResult }).input
  } catch (err) {
    console.warn(`  ⚠️  Haiku 抽出エラー: ${err instanceof Error ? err.message : ""}`)
    return null
  }
}

// ─── 日付の妥当性チェック ────────────────────────────────────────────

function isValidDates(startDate: string | null, endDate: string | null): boolean {
  if (startDate && endDate && startDate > endDate) return false
  return true
}

function isTooOld(endDate: string | null): boolean {
  if (!endDate) return false
  const diffDays = (Date.now() - new Date(endDate).getTime()) / 86400000
  return diffDays > 730 // 2年以上前に終了した展覧会はスキップ
}

// ─── 1件の展覧会URLを処理 ────────────────────────────────────────────

async function processUrl(url: string, museumId: string): Promise<boolean> {
  if (await isAlreadyCandidate(url)) {
    console.log(`    ↩️  登録済みスキップ`)
    return false
  }

  const html = await fetchHtml(url)
  if (!html) return false

  const rawText = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ")
  const ldItems = extractAllJsonLd(html)
  const event = findByType(ldItems, "Event", "ExhibitionEvent", "VisualArtsEvent")

  if (event) {
    // ── JSON-LD による高信頼抽出 ──
    const title = typeof event.name === "string" ? event.name.trim() : null
    if (!title) return false

    const startDate = event.startDate ? String(event.startDate).split("T")[0] : null
    const endDate   = event.endDate   ? String(event.endDate).split("T")[0]   : null

    if (!isValidDates(startDate, endDate)) {
      console.log(`    ⚠️  日付異常（スキップ）: ${title}`)
      return false
    }
    if (isTooOld(endDate)) {
      console.log(`    ⏭  終了済み（2年以上前）: ${title}`)
      return false
    }

    const duplicateOf = await findDuplicateExhibition(museumId, title)
    await saveCandidate({
      museum_id:        museumId,
      title,
      description:      typeof event.description === "string" ? event.description.slice(0, 500) : null,
      start_date:       startDate,
      end_date:         endDate,
      official_url:     url,
      poster_image_url: extractOgImage(html),
      source_url:       url,
      raw_snapshot:     rawText,
      confidence:       "high",
      duplicate_of:     duplicateOf,
    })
    return true
  }

  // ── Haiku による低信頼抽出（JSON-LD がない場合）──
  const result = await extractWithHaiku(rawText, url)
  if (!result?.is_exhibition || !result.title) return false

  const startDate = result.start_date ?? null
  const endDate   = result.end_date   ?? null

  if (!isValidDates(startDate, endDate)) {
    console.log(`    ⚠️  日付異常（スキップ）: ${result.title}`)
    return false
  }
  if (isTooOld(endDate)) return false

  const duplicateOf = await findDuplicateExhibition(museumId, result.title)
  await saveCandidate({
    museum_id:        museumId,
    title:            result.title,
    title_sub:        result.title_sub ?? null,
    description:      result.description ?? null,
    start_date:       startDate,
    end_date:         endDate,
    admission_info:   result.admission_info ?? null,
    official_url:     url,
    poster_image_url: extractOgImage(html),
    source_url:       url,
    raw_snapshot:     rawText,
    confidence:       "low",
    duplicate_of:     duplicateOf,
  })
  return true
}

// ─── メイン処理 ──────────────────────────────────────────────────────

async function main() {
  console.log("🎨 展覧会情報収集スクリプト")
  console.log(`   モード: JSON-LD${anthropic ? " + Haiku" : " のみ"}`)
  console.log(`   開始: ${new Date().toLocaleString("ja-JP")}\n`)

  const { data: museums, error } = await supabase
    .from("museums")
    .select("id, name, prefecture, exhibitions_url")
    .not("exhibitions_url", "is", null)
    .order("name")

  if (error) {
    console.error("❌ 美術館取得エラー:", error.message)
    process.exit(1)
  }

  if (!museums?.length) {
    console.log("⚠️  exhibitions_url が設定された美術館がありません")
    console.log("   Supabase の museums テーブルで exhibitions_url を設定してください")
    return
  }

  const targetMuseums = ONLY_MUSEUMS
    ? museums.filter((m) => ONLY_MUSEUMS.includes(m.name))
    : museums

  if (ONLY_MUSEUMS) {
    console.log(`🎯 フィルタ: ${ONLY_MUSEUMS.join(", ")}`)
    const notFound = ONLY_MUSEUMS.filter((n) => !museums.some((m) => m.name === n))
    if (notFound.length > 0) console.log(`   ⚠️  未登録: ${notFound.join(", ")}`)
  }

  console.log(`🏛  対象美術館: ${targetMuseums.length}件\n`)

  // 接続テスト
  if (ONLY_MUSEUMS) {
    console.log("🔗 接続テスト中...\n")
    for (const museum of targetMuseums) {
      process.stdout.write(`   ${museum.name}: ${museum.exhibitions_url}\n`)
      try {
        const res = await fetch(museum.exhibitions_url, {
          headers: { "User-Agent": UA },
          signal: AbortSignal.timeout(10000),
          redirect: "follow",
        })
        console.log(`   → HTTP ${res.status} ${res.ok ? "✅ 接続OK" : "❌ 接続NG"}`)
      } catch (e) {
        console.log(`   → ❌ 接続失敗: ${e instanceof Error ? e.message : ""}`)
      }
    }
    console.log()
  }

  let totalSaved = 0

  for (const museum of targetMuseums) {
    console.log(`\n📍 ${museum.name}（${museum.prefecture}）`)
    console.log(`   一覧URL: ${museum.exhibitions_url}`)

    await sleep(1000)

    const listHtml = await fetchHtml(museum.exhibitions_url)
    if (!listHtml) {
      await sleep(3000)
      continue
    }

    const links = extractExhibitionLinks(listHtml, museum.exhibitions_url)
    console.log(`   詳細URL候補: ${links.length}件`)

    if (links.length === 0) {
      console.log("   ⚠️  リンクが見つかりません（URLが展覧会一覧ページか確認してください）")
      await sleep(3000)
      continue
    }

    let museumSaved = 0
    for (const link of links.slice(0, 30)) { // 1館あたり最大30件
      await sleep(1500) // レート制限: 1.5秒間隔
      const saved = await processUrl(link, museum.id)
      if (saved) { museumSaved++; totalSaved++ }
    }

    console.log(`   → 候補登録: ${museumSaved}件`)
    await sleep(3000) // 館間の待機
  }

  console.log("\n" + "─".repeat(50))
  console.log(`✅ 収集完了: 候補${totalSaved}件登録`)
  console.log(`   完了時刻: ${new Date().toLocaleString("ja-JP")}`)
}

main().catch((err) => {
  console.error("❌ 予期しないエラー:", err)
  process.exit(1)
})
