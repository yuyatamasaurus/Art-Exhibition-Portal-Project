/**
 * latitude / longitude が null の美術館に対して
 * Google Places API で座標を取得して UPDATE するスクリプト
 *
 * 実行: npx tsx scripts/fix-missing-coordinates.ts
 */

import { createClient } from "@supabase/supabase-js"
import * as fs from "fs"
import * as path from "path"
import { fileURLToPath } from "url"

const __dirname = path.dirname(fileURLToPath(import.meta.url))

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
const SUPABASE_URL   = env["NEXT_PUBLIC_SUPABASE_URL"]  ?? ""
const SUPABASE_KEY   = env["SUPABASE_SERVICE_ROLE_KEY"] ?? ""
const GOOGLE_API_KEY = env["GOOGLE_MAPS_API_KEY"]       ?? ""

if (!SUPABASE_URL || !SUPABASE_KEY || !GOOGLE_API_KEY) {
  console.error("❌ 環境変数が不足しています")
  process.exit(1)
}

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY)
const BASE = "https://maps.googleapis.com/maps/api/place"

function sleep(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms))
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

async function fetchCoordinates(placeId: string): Promise<{ lat: number; lng: number } | null> {
  const url = new URL(`${BASE}/details/json`)
  url.searchParams.set("place_id", placeId)
  url.searchParams.set("fields", "geometry")
  url.searchParams.set("key", GOOGLE_API_KEY)

  const res = await fetch(url.toString(), { signal: AbortSignal.timeout(10000) })
  const data = await res.json() as {
    status: string
    result: { geometry?: { location: { lat: number; lng: number } } }
  }

  if (data.status !== "OK") return null
  const loc = data.result?.geometry?.location
  return loc ? { lat: loc.lat, lng: loc.lng } : null
}

async function main() {
  // 緯度経度が null の美術館を取得
  const { data: museums, error } = await supabase
    .from("museums")
    .select("id, name, prefecture, address")
    .or("latitude.is.null,longitude.is.null")
    .order("name")

  if (error) {
    console.error("❌ DB取得エラー:", error.message)
    process.exit(1)
  }

  if (!museums?.length) {
    console.log("✅ 緯度経度が欠損している美術館はありません")
    return
  }

  console.log(`\n📍 座標補完スクリプト`)
  console.log(`   対象: ${museums.length}件\n`)

  let successCount = 0
  let failedCount = 0

  for (const [i, museum] of museums.entries()) {
    const label = `${museum.name}（${museum.prefecture}）`
    process.stdout.write(`[${String(i + 1).padStart(2)}/${museums.length}] ${label} ... `)

    try {
      // 美術館名 + 都道府県で検索（精度向上のため）
      const query = `${museum.name} ${museum.prefecture}`
      const placeId = await searchPlaceId(query)
      if (!placeId) {
        console.log("⚠️  Places API で見つかりませんでした")
        failedCount++
        await sleep(500)
        continue
      }

      await sleep(300)

      const coords = await fetchCoordinates(placeId)
      if (!coords) {
        console.log("⚠️  座標の取得に失敗しました")
        failedCount++
        await sleep(500)
        continue
      }

      const { error: updateError } = await supabase
        .from("museums")
        .update({ latitude: coords.lat, longitude: coords.lng })
        .eq("id", museum.id)

      if (updateError) {
        console.log(`❌ DB更新失敗: ${updateError.message}`)
        failedCount++
      } else {
        console.log(`✅ lat: ${coords.lat.toFixed(6)}, lng: ${coords.lng.toFixed(6)}`)
        successCount++
      }
    } catch (err) {
      console.log(`❌ 例外: ${err}`)
      failedCount++
    }

    await sleep(1000)
  }

  console.log("\n" + "─".repeat(50))
  console.log(`✅ 更新成功: ${successCount}件`)
  console.log(`❌ 失敗    : ${failedCount}件`)
  console.log("\n🏁 完了")
}

main().catch((err) => {
  console.error("予期しないエラー:", err)
  process.exit(1)
})
