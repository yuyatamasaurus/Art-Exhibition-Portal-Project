/**
 * 主要美術館データを Google Places API で取得して Supabase に登録するスクリプト
 * 実行: npx tsx scripts/seed-museums.ts
 */

import { createClient } from "@supabase/supabase-js"
import * as fs from "fs"
import * as path from "path"
import { fileURLToPath } from "url"

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// ── .env.local パース ──────────────────────────────────────────────────────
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

const env = loadEnv(path.resolve(__dirname, "..", ".env.local"))
const SUPABASE_URL      = env["NEXT_PUBLIC_SUPABASE_URL"]   ?? ""
const SUPABASE_KEY      = env["SUPABASE_SERVICE_ROLE_KEY"]  ?? ""
const GOOGLE_API_KEY    = env["GOOGLE_MAPS_API_KEY"]        ?? ""

if (!SUPABASE_URL || !SUPABASE_KEY || !GOOGLE_API_KEY) {
  console.error("❌ 環境変数が不足しています")
  console.error(`  NEXT_PUBLIC_SUPABASE_URL   : ${SUPABASE_URL  ? "✓" : "✗"}`)
  console.error(`  SUPABASE_SERVICE_ROLE_KEY  : ${SUPABASE_KEY  ? "✓" : "✗"}`)
  console.error(`  GOOGLE_MAPS_API_KEY        : ${GOOGLE_API_KEY ? "✓" : "✗"}`)
  process.exit(1)
}

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY)
const BASE = "https://maps.googleapis.com/maps/api/place"

// ── 美術館リスト（検索クエリ） ───────────────────────────────────────────
// Places API での検索精度を上げるため、曖昧なものには地名を付加
const MUSEUMS: { query: string; nameOverride?: string }[] = [
  { query: "東京国立博物館" },
  { query: "国立西洋美術館 上野" },
  { query: "国立新美術館 六本木" },
  { query: "東京国立近代美術館" },
  { query: "東京都現代美術館" },
  { query: "東京都美術館 上野" },
  { query: "森美術館 六本木" },
  { query: "サントリー美術館 六本木" },
  { query: "上野の森美術館" },
  { query: "アーティゾン美術館 京橋" },
  { query: "三菱一号館美術館 丸の内" },
  { query: "横浜美術館" },
  { query: "ポーラ美術館 箱根" },
  { query: "箱根彫刻の森美術館" },
  { query: "国立国際美術館 大阪" },
  { query: "大阪中之島美術館" },
  { query: "大阪市立美術館 天王寺" },
  { query: "あべのハルカス美術館" },
  { query: "中之島香雪美術館" },
  { query: "山王美術館 大阪" },
  { query: "京都国立博物館" },
  { query: "京都市京セラ美術館" },
  { query: "京都国立近代美術館" },
  { query: "大山崎山荘美術館" },
  { query: "兵庫県立美術館 神戸" },
  { query: "神戸市立博物館" },
  { query: "名古屋市美術館" },
  { query: "愛知県美術館 名古屋" },
  { query: "豊田市美術館" },
  { query: "金沢21世紀美術館" },
  { query: "地中美術館 直島" },
  { query: "九州国立博物館 太宰府" },
  { query: "福岡市美術館" },
  { query: "広島県立美術館" },
  { query: "宮城県美術館 仙台" },
  { query: "北海道立近代美術館 札幌" },
  { query: "山梨県立美術館 甲府" },
]

// ── ユーティリティ ────────────────────────────────────────────────────────
function sleep(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms))
}

function normalizeAddress(address: string): string {
  return address
    .replace(/^日本[、,]\s*/, "")
    .replace(/^〒[\d-]+\s*/, "")
}

function parseAddress(address: string): { prefecture: string | null; city: string | null } {
  const normalized = normalizeAddress(address)
  const prefMatch = normalized.match(/^(東京都|北海道|(?:大阪|京都)府|.+?県)/)
  const prefecture = prefMatch?.[1] ?? null
  const rest = prefecture ? normalized.slice(prefecture.length) : normalized
  const cityMatch = rest.match(/^(.+?[市区町村])/)
  return { prefecture, city: cityMatch?.[1] ?? null }
}

async function resolvePhotoUrl(photoRef: string): Promise<string | null> {
  const url = `${BASE}/photo?maxwidth=1200&photo_reference=${photoRef}&key=${GOOGLE_API_KEY}`
  try {
    const res = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(10000) })
    return res.ok && res.url !== url ? res.url : null
  } catch {
    return null
  }
}

async function searchPlaceId(query: string): Promise<string | null> {
  const url = new URL(`${BASE}/textsearch/json`)
  url.searchParams.set("query", query)
  url.searchParams.set("language", "ja")
  url.searchParams.set("key", GOOGLE_API_KEY)

  const res = await fetch(url.toString(), { signal: AbortSignal.timeout(10000) })
  const data = await res.json() as {
    status: string
    results: { place_id: string; name: string }[]
  }

  if (data.status !== "OK" || !data.results.length) return null
  return data.results[0].place_id
}

async function getPlaceDetails(placeId: string) {
  const url = new URL(`${BASE}/details/json`)
  url.searchParams.set("place_id", placeId)
  url.searchParams.set(
    "fields",
    "name,formatted_address,formatted_phone_number,website,opening_hours,photos,geometry"
  )
  url.searchParams.set("language", "ja")
  url.searchParams.set("key", GOOGLE_API_KEY)

  const res = await fetch(url.toString(), { signal: AbortSignal.timeout(10000) })
  const data = await res.json() as {
    status: string
    result: Record<string, unknown>
  }

  if (data.status !== "OK") return null
  const r = data.result

  const address = normalizeAddress(String(r.formatted_address ?? ""))
  const { prefecture, city } = parseAddress(address)

  const ohData = r.opening_hours as { weekday_text?: string[] } | undefined
  const openingHours = ohData?.weekday_text?.join("\n") ?? null

  const photos = r.photos as { photo_reference: string }[] | undefined
  const imageUrl = photos?.[0]?.photo_reference
    ? await resolvePhotoUrl(photos[0].photo_reference)
    : null

  const geo = r.geometry as { location: { lat: number; lng: number } } | undefined

  return {
    name: String(r.name ?? ""),
    address,
    prefecture,
    city,
    phone: r.formatted_phone_number ? String(r.formatted_phone_number) : null,
    url: r.website ? String(r.website) : null,
    opening_hours: openingHours,
    image_url: imageUrl,
    latitude: geo?.location?.lat ?? null,
    longitude: geo?.location?.lng ?? null,
  }
}

// ── メイン ────────────────────────────────────────────────────────────────
async function main() {
  console.log(`\n🎨 美術館データ一括登録スクリプト`)
  console.log(`   対象: ${MUSEUMS.length}件\n`)

  const success: string[] = []
  const skipped: string[] = []
  const failed: { query: string; reason: string }[] = []

  for (const [i, { query, nameOverride }] of MUSEUMS.entries()) {
    const label = nameOverride ?? query
    process.stdout.write(`[${String(i + 1).padStart(2)}/${MUSEUMS.length}] ${label} ... `)

    try {
      // ① Text Search → place_id
      const placeId = await searchPlaceId(query)
      if (!placeId) {
        console.log("⚠️  Places APIで見つかりませんでした")
        failed.push({ query: label, reason: "Places API ZERO_RESULTS" })
        continue
      }

      await sleep(300)

      // ② Place Details
      const details = await getPlaceDetails(placeId)
      if (!details) {
        console.log("⚠️  詳細情報の取得に失敗しました")
        failed.push({ query: label, reason: "Place Details 取得失敗" })
        continue
      }

      // ③ 重複チェック（同名が既に存在する場合はスキップ）
      const { data: existing } = await supabase
        .from("museums")
        .select("id")
        .eq("name", details.name)
        .maybeSingle()

      if (existing) {
        console.log(`⏭️  登録済みのためスキップ (${details.name})`)
        skipped.push(label)
        await sleep(300)
        continue
      }

      // ④ INSERT
      const { error } = await supabase.from("museums").insert({
        name:          details.name,
        name_kana:     null,
        prefecture:    details.prefecture ?? "",
        city:          details.city,
        address:       details.address,
        latitude:      details.latitude,
        longitude:     details.longitude,
        url:           details.url,
        phone:         details.phone,
        opening_hours: details.opening_hours,
        image_url:     details.image_url,
        description:   null,
      })

      if (error) {
        console.log(`❌ DB登録失敗: ${error.message}`)
        failed.push({ query: label, reason: error.message })
      } else {
        console.log(`✅ ${details.name} (${details.prefecture ?? "?"}${details.city ?? ""})`)
        success.push(details.name)
      }
    } catch (err) {
      console.log(`❌ 例外: ${err}`)
      failed.push({ query: label, reason: String(err) })
    }

    // Places API のレート制限対策（1秒待機）
    await sleep(1000)
  }

  // ── 結果サマリー ──
  console.log("\n" + "─".repeat(50))
  console.log(`✅ 登録成功 : ${success.length}件`)
  console.log(`⏭️  スキップ : ${skipped.length}件 (既存データ)`)
  console.log(`❌ 失敗     : ${failed.length}件`)

  if (failed.length > 0) {
    console.log("\n失敗した美術館:")
    for (const f of failed) {
      console.log(`  - ${f.query}: ${f.reason}`)
    }
  }

  console.log("\n🏁 完了")
}

main().catch((err) => {
  console.error("予期しないエラー:", err)
  process.exit(1)
})
