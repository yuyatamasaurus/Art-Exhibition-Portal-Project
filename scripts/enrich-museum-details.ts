/**
 * phone / opening_hours / image_url が null の美術館に対して
 * Google Places API で情報を取得して UPDATE するスクリプト
 *
 * 実行: npx tsx scripts/enrich-museum-details.ts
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

interface PlaceDetails {
  phone: string | null
  opening_hours: string | null
  photo_reference: string | null
}

async function searchPlaceId(query: string): Promise<string | null> {
  const url = new URL(`${BASE}/textsearch/json`)
  url.searchParams.set("query", query)
  url.searchParams.set("language", "ja")
  url.searchParams.set("key", GOOGLE_API_KEY)

  const res = await fetch(url.toString(), { signal: AbortSignal.timeout(10000) })
  const data = await res.json() as {
    status: string
    results: { place_id: string }[]
  }

  if (data.status !== "OK" || !data.results.length) return null
  return data.results[0].place_id
}

async function fetchPlaceDetails(placeId: string): Promise<PlaceDetails | null> {
  const url = new URL(`${BASE}/details/json`)
  url.searchParams.set("place_id", placeId)
  url.searchParams.set("fields", "formatted_phone_number,opening_hours,photos")
  url.searchParams.set("language", "ja")
  url.searchParams.set("key", GOOGLE_API_KEY)

  const res = await fetch(url.toString(), { signal: AbortSignal.timeout(10000) })
  const data = await res.json() as {
    status: string
    result: {
      formatted_phone_number?: string
      opening_hours?: { weekday_text?: string[] }
      photos?: { photo_reference: string }[]
    }
  }

  if (data.status !== "OK") return null
  const r = data.result

  const weekdayText = r.opening_hours?.weekday_text
  const openingHours = weekdayText?.length ? weekdayText.join("\n") : null

  return {
    phone: r.formatted_phone_number ?? null,
    opening_hours: openingHours,
    photo_reference: r.photos?.[0]?.photo_reference ?? null,
  }
}

function buildPhotoUrl(photoReference: string, maxWidth = 800): string {
  return `${BASE}/photo?maxwidth=${maxWidth}&photo_reference=${encodeURIComponent(photoReference)}&key=${GOOGLE_API_KEY}`
}

async function resolvePhotoUrl(photoReference: string): Promise<string | null> {
  // Places Photo API は最終的に画像にリダイレクトする。
  // リダイレクト先の URL を image_url として保存する。
  const src = buildPhotoUrl(photoReference)
  try {
    const res = await fetch(src, { method: "HEAD", redirect: "follow", signal: AbortSignal.timeout(10000) })
    return res.url || null
  } catch {
    return null
  }
}

async function main() {
  // phone / opening_hours / image_url のいずれかが null の美術館を取得
  const { data: museums, error } = await supabase
    .from("museums")
    .select("id, name, prefecture, phone, opening_hours, image_url")
    .or("phone.is.null,opening_hours.is.null,image_url.is.null")
    .order("name")

  if (error) {
    console.error("❌ DB取得エラー:", error.message)
    process.exit(1)
  }

  if (!museums?.length) {
    console.log("✅ 欠損している美術館はありません")
    return
  }

  console.log(`\n🏛  美術館詳細情報補完スクリプト`)
  console.log(`   対象: ${museums.length}件（phone / opening_hours / image_url のいずれかが欠損）\n`)

  let successCount = 0
  let skipCount = 0
  let failedCount = 0

  for (const [i, museum] of museums.entries()) {
    const missing = [
      !museum.phone && "phone",
      !museum.opening_hours && "opening_hours",
      !museum.image_url && "image_url",
    ].filter(Boolean).join(", ")

    const label = `${museum.name}（${museum.prefecture}）`
    process.stdout.write(`[${String(i + 1).padStart(2)}/${museums.length}] ${label}\n  欠損: ${missing}\n  → `)

    try {
      const placeId = await searchPlaceId(`${museum.name} ${museum.prefecture}`)
      if (!placeId) {
        console.log("⚠️  Places API で見つかりませんでした")
        failedCount++
        await sleep(500)
        continue
      }

      await sleep(300)

      const details = await fetchPlaceDetails(placeId)
      if (!details) {
        console.log("⚠️  詳細情報の取得に失敗しました")
        failedCount++
        await sleep(500)
        continue
      }

      // 欠損しているフィールドだけを上書き（既存データは保持）
      const patch: Record<string, string | null> = {}
      if (!museum.phone && details.phone)             patch.phone = details.phone
      if (!museum.opening_hours && details.opening_hours) patch.opening_hours = details.opening_hours

      if (!museum.image_url && details.photo_reference) {
        await sleep(300)
        const imageUrl = await resolvePhotoUrl(details.photo_reference)
        if (imageUrl) patch.image_url = imageUrl
      }

      if (Object.keys(patch).length === 0) {
        console.log("— Places API にも該当データなし（スキップ）")
        skipCount++
        await sleep(500)
        continue
      }

      const { error: updateError } = await supabase
        .from("museums")
        .update(patch)
        .eq("id", museum.id)

      if (updateError) {
        console.log(`❌ DB更新失敗: ${updateError.message}`)
        failedCount++
      } else {
        const updated = Object.keys(patch).join(", ")
        console.log(`✅ 更新: ${updated}`)
        successCount++
      }
    } catch (err) {
      console.log(`❌ 例外: ${err}`)
      failedCount++
    }

    await sleep(1200)
  }

  console.log("\n" + "─".repeat(50))
  console.log(`✅ 更新成功: ${successCount}件`)
  console.log(`— データなし: ${skipCount}件`)
  console.log(`❌ 失敗      : ${failedCount}件`)
  console.log("\n🏁 完了")
}

main().catch((err) => {
  console.error("予期しないエラー:", err)
  process.exit(1)
})
