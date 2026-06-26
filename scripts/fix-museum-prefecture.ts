/**
 * 登録済み美術館の prefecture / city をアドレス文字列から再計算して UPDATE するスクリプト
 * 実行: npx tsx scripts/fix-museum-prefecture.ts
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
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) val = val.slice(1, -1)
    env[key] = val
  }
  return env
}

const env = loadEnv(path.resolve(__dirname, "..", ".env.local"))
const SUPABASE_URL = env["NEXT_PUBLIC_SUPABASE_URL"] ?? ""
const SUPABASE_KEY = env["SUPABASE_SERVICE_ROLE_KEY"] ?? ""

if (!SUPABASE_URL || !SUPABASE_KEY) {
  console.error("❌ 環境変数が不足しています")
  process.exit(1)
}

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY)

// Google Places API の住所形式 "日本、〒XXX-XXXX 東京都..." に対応した正しいパーサー
function parseAddress(address: string): { prefecture: string | null; city: string | null } {
  // "日本、〒XXX-XXXX " または "〒XXX-XXXX " の先頭部分を除去
  const normalized = address
    .replace(/^日本[、,]\s*/, "")
    .replace(/^〒[\d-]+\s*/, "")

  const prefMatch = normalized.match(/^(東京都|北海道|(?:大阪|京都)府|.+?県)/)
  const prefecture = prefMatch?.[1] ?? null
  const rest = prefecture ? normalized.slice(prefecture.length) : normalized
  const cityMatch = rest.match(/^(.+?[市区町村])/)
  return { prefecture, city: cityMatch?.[1] ?? null }
}

async function main() {
  console.log("🔧 美術館の prefecture / city を修正します\n")

  const { data: museums, error } = await supabase
    .from("museums")
    .select("id, name, address, prefecture, city")
    .order("created_at", { ascending: true })

  if (error || !museums) {
    console.error("❌ 美術館データの取得に失敗:", error?.message)
    process.exit(1)
  }

  console.log(`対象: ${museums.length}件\n`)

  let updated = 0
  let unchanged = 0

  for (const museum of museums) {
    if (!museum.address) {
      console.log(`⚠️  ${museum.name}: address が未設定のためスキップ`)
      unchanged++
      continue
    }

    const { prefecture, city } = parseAddress(museum.address)

    const prefChanged = museum.prefecture !== (prefecture ?? "")
    const cityChanged = museum.city !== city

    if (!prefChanged && !cityChanged) {
      console.log(`✓  ${museum.name}: 変更なし (${museum.prefecture} ${museum.city})`)
      unchanged++
      continue
    }

    const { error: updateError } = await supabase
      .from("museums")
      .update({ prefecture: prefecture ?? "", city })
      .eq("id", museum.id)

    if (updateError) {
      console.log(`❌ ${museum.name}: 更新失敗 - ${updateError.message}`)
    } else {
      const before = `${museum.prefecture ?? "null"} / ${museum.city ?? "null"}`
      const after  = `${prefecture ?? ""} / ${city ?? "null"}`
      console.log(`✅ ${museum.name}: ${before} → ${after}`)
      updated++
    }
  }

  console.log("\n" + "─".repeat(50))
  console.log(`✅ 更新: ${updated}件`)
  console.log(`✓  変更なし: ${unchanged}件`)
  console.log("\n🏁 完了")
}

main().catch((err) => {
  console.error("予期しないエラー:", err)
  process.exit(1)
})
