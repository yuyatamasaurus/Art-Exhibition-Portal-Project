/**
 * 美術館の address を「東京都...」形式に統一するスクリプト
 * 実行: npx tsx scripts/fix-museum-address.ts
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
const supabase = createClient(env["NEXT_PUBLIC_SUPABASE_URL"] ?? "", env["SUPABASE_SERVICE_ROLE_KEY"] ?? "")

/** "日本、〒XXX-XXXX 東京都..." → "東京都..." に正規化 */
function normalizeAddress(address: string): string {
  return address
    .replace(/^日本[、,]\s*/, "")
    .replace(/^〒[\d-]+\s*/, "")
}

async function main() {
  console.log("🔧 住所フォーマットを統一します\n")

  const { data: museums, error } = await supabase
    .from("museums")
    .select("id, name, address")

  if (error || !museums) {
    console.error("❌ データ取得失敗:", error?.message)
    process.exit(1)
  }

  let updated = 0
  let unchanged = 0

  for (const museum of museums) {
    if (!museum.address) { unchanged++; continue }

    const fixed = normalizeAddress(museum.address)
    if (fixed === museum.address) {
      console.log(`✓  ${museum.name}: 変更なし`)
      unchanged++
      continue
    }

    const { error: err } = await supabase
      .from("museums")
      .update({ address: fixed })
      .eq("id", museum.id)

    if (err) {
      console.log(`❌ ${museum.name}: ${err.message}`)
    } else {
      console.log(`✅ ${museum.name}`)
      console.log(`   修正前: ${museum.address}`)
      console.log(`   修正後: ${fixed}`)
      updated++
    }
  }

  console.log("\n" + "─".repeat(50))
  console.log(`✅ 更新: ${updated}件 / 変更なし: ${unchanged}件`)
}

main().catch(console.error)
