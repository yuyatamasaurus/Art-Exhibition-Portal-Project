/**
 * Google Places の期限切れ写真URL（lh3.googleusercontent.com）を
 * Supabase ストレージに転送保存し、永続URLに差し替えるスクリプト
 *
 * 実行: npx tsx scripts/migrate-museum-images.ts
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
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1)
    }
    env[key] = val
  }
  return env
}

const env = loadEnv(path.resolve(__dirname, "../.env.local"))

const SUPABASE_URL = env.NEXT_PUBLIC_SUPABASE_URL
const SERVICE_ROLE_KEY = env.SUPABASE_SERVICE_ROLE_KEY
const GOOGLE_API_KEY = env.GOOGLE_MAPS_API_KEY
const BUCKET = "exhibition-images"
const STORAGE_PREFIX = "museums"

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error("❌ NEXT_PUBLIC_SUPABASE_URL または SUPABASE_SERVICE_ROLE_KEY が未設定です")
  process.exit(1)
}
if (!GOOGLE_API_KEY) {
  console.error("❌ GOOGLE_MAPS_API_KEY が未設定です")
  process.exit(1)
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
})

// Google Places Text Search で place_id を取得
async function findPlaceId(name: string, address: string): Promise<string | null> {
  const query = encodeURIComponent(`${name} ${address}`)
  const url = `https://maps.googleapis.com/maps/api/place/findplacefromtext/json?input=${query}&inputtype=textquery&fields=place_id&language=ja&key=${GOOGLE_API_KEY}`
  const res = await fetch(url)
  if (!res.ok) return null
  const json = (await res.json()) as { candidates?: { place_id: string }[]; status: string }
  if (json.status !== "OK" || !json.candidates?.length) return null
  return json.candidates[0].place_id
}

// place_id から photo_reference を取得
async function getPhotoReference(placeId: string): Promise<string | null> {
  const url = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&fields=photos&language=ja&key=${GOOGLE_API_KEY}`
  const res = await fetch(url)
  if (!res.ok) return null
  const json = (await res.json()) as {
    result?: { photos?: { photo_reference: string }[] }
    status: string
  }
  if (json.status !== "OK" || !json.result?.photos?.length) return null
  return json.result.photos[0].photo_reference
}

// photo_reference から画像バイナリを取得
async function fetchPhoto(photoReference: string): Promise<{ buffer: ArrayBuffer; contentType: string } | null> {
  const url = `https://maps.googleapis.com/maps/api/place/photo?photo_reference=${photoReference}&maxwidth=800&key=${GOOGLE_API_KEY}`
  const res = await fetch(url)
  if (!res.ok) return null
  const buffer = await res.arrayBuffer()
  const contentType = res.headers.get("Content-Type") ?? "image/jpeg"
  return { buffer, contentType }
}

// Supabase ストレージにアップロードして公開URLを返す
async function uploadToStorage(
  museumId: string,
  buffer: ArrayBuffer,
  contentType: string
): Promise<string | null> {
  const ext = contentType.includes("png") ? "png" : "jpg"
  const storagePath = `${STORAGE_PREFIX}/${museumId}.${ext}`

  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(storagePath, buffer, { contentType, upsert: true })

  if (error) {
    console.error(`    ストレージエラー: ${error.message}`)
    return null
  }

  const { data: { publicUrl } } = supabase.storage
    .from(BUCKET)
    .getPublicUrl(storagePath)

  return publicUrl
}

async function main() {
  console.log("=== 美術館画像マイグレーション開始 ===\n")

  // 対象レコード取得
  const { data: museums, error } = await supabase
    .from("museums")
    .select("id, name, prefecture, city, address, image_url")
    .like("image_url", "https://lh3.googleusercontent.com/%")
    .order("name")

  if (error) {
    console.error("❌ DBクエリ失敗:", error.message)
    process.exit(1)
  }

  console.log(`対象: ${museums.length} 件\n`)

  const results = { success: 0, skipped: 0, failed: [] as string[] }

  for (let i = 0; i < museums.length; i++) {
    const m = museums[i]
    const label = `[${i + 1}/${museums.length}] ${m.name}`
    const addressStr = [m.prefecture, m.city, m.address].filter(Boolean).join(" ")

    process.stdout.write(`${label}...`)

    // 1. place_id を検索
    const placeId = await findPlaceId(m.name, addressStr)
    if (!placeId) {
      console.log(" place_id取得失敗 → スキップ")
      results.skipped++
      results.failed.push(`${m.name}（place_id未取得）`)
      continue
    }

    // 2. photo_reference を取得
    const photoRef = await getPhotoReference(placeId)
    if (!photoRef) {
      console.log(" 写真なし → スキップ")
      results.skipped++
      results.failed.push(`${m.name}（Placesに写真なし）`)
      continue
    }

    // 3. 画像バイナリ取得
    const photo = await fetchPhoto(photoRef)
    if (!photo) {
      console.log(" 画像ダウンロード失敗 → スキップ")
      results.skipped++
      results.failed.push(`${m.name}（画像ダウンロード失敗）`)
      continue
    }

    // 4. Supabase ストレージにアップロード
    const publicUrl = await uploadToStorage(m.id, photo.buffer, photo.contentType)
    if (!publicUrl) {
      console.log(" アップロード失敗 → スキップ")
      results.skipped++
      results.failed.push(`${m.name}（ストレージアップロード失敗）`)
      continue
    }

    // 5. DB更新
    const { error: updateError } = await supabase
      .from("museums")
      .update({ image_url: publicUrl })
      .eq("id", m.id)

    if (updateError) {
      console.log(` DB更新失敗: ${updateError.message}`)
      results.skipped++
      results.failed.push(`${m.name}（DB更新失敗）`)
      continue
    }

    console.log(" ✓")
    results.success++

    // APIレート制限を避けるため200msウェイト
    await new Promise((r) => setTimeout(r, 200))
  }

  console.log("\n=== 完了 ===")
  console.log(`成功: ${results.success} 件`)
  console.log(`スキップ: ${results.skipped} 件`)

  if (results.failed.length > 0) {
    console.log("\n手動対応が必要な美術館:")
    results.failed.forEach((name) => console.log(`  - ${name}`))
    console.log("\n※ 管理画面から画像URLを手動で設定してください")
  }
}

main().catch((err) => {
  console.error("予期しないエラー:", err)
  process.exit(1)
})
