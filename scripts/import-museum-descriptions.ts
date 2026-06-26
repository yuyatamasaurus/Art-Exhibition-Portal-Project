/**
 * Excelの美術館紹介文をSupabaseのmuseumsテーブルにインポートするスクリプト
 * 実行: npx tsx scripts/import-museum-descriptions.ts
 */

import * as XLSX from "xlsx"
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
const supabase = createClient(
  env["NEXT_PUBLIC_SUPABASE_URL"] ?? "",
  env["SUPABASE_SERVICE_ROLE_KEY"] ?? ""
)

const EXCEL_PATH = "C:/Users/yuya.kawaguchi/Downloads/museum_descriptions_ver2.xlsx"

// ── Excelを読み込む ──────────────────────────────────────────────────────
interface ExcelRow {
  no: number
  name: string
  intro: string
  collection: string
  permanent: string
}

function readExcel(): ExcelRow[] {
  const wb = XLSX.readFile(EXCEL_PATH)
  const ws = wb.Sheets[wb.SheetNames[0]]
  const rows = XLSX.utils.sheet_to_json<(string | number)[]>(ws, { header: 1 })
  return rows.slice(1).map((r) => ({
    no:         Number(r[0]),
    name:       String(r[1] ?? "").trim(),
    intro:      String(r[2] ?? "").trim(),
    collection: String(r[3] ?? "").trim(),
    permanent:  String(r[4] ?? "").trim(),
  })).filter((r) => r.name)
}

// ── 3セクションを1つのdescriptionに結合 ─────────────────────────────────
function buildDescription(row: ExcelRow): string {
  return [
    "＜美術館紹介＞",
    row.intro,
    "",
    "＜所蔵作品＞",
    row.collection,
    "",
    "＜常設展情報＞",
    row.permanent,
  ].join("\n")
}

// ── 名称マッチング（完全一致 → 部分一致） ──────────────────────────────
function findMatch(
  excelName: string,
  dbMuseums: { id: string; name: string }[]
): { id: string; name: string } | null {
  // 1. 完全一致
  const exact = dbMuseums.find((m) => m.name === excelName)
  if (exact) return exact

  // 2. DBの名称がExcel名称を含む、またはその逆
  const partial = dbMuseums.find(
    (m) => m.name.includes(excelName) || excelName.includes(m.name)
  )
  if (partial) return partial

  return null
}

// ── メイン ────────────────────────────────────────────────────────────────
async function main() {
  console.log("📥 美術館紹介文のインポートを開始します\n")

  // Excel読み込み
  const excelRows = readExcel()
  console.log(`Excel: ${excelRows.length}行 読み込み完了`)

  // DB全館取得
  const { data: dbMuseums, error } = await supabase
    .from("museums")
    .select("id, name")
    .order("name")

  if (error || !dbMuseums) {
    console.error("❌ DB取得失敗:", error?.message)
    process.exit(1)
  }
  console.log(`DB: ${dbMuseums.length}館 取得完了\n`)

  const updated: string[] = []
  const notFound: string[] = []
  const nameFixed: { excel: string; db: string }[] = []

  for (const row of excelRows) {
    const match = findMatch(row.name, dbMuseums)

    if (!match) {
      console.log(`❌ [No.${row.no}] 「${row.name}」 → DBに対応館なし`)
      notFound.push(row.name)
      continue
    }

    // 名称が変換された場合はログに記録
    if (match.name !== row.name) {
      nameFixed.push({ excel: row.name, db: match.name })
    }

    const description = buildDescription(row)

    const { error: updateError } = await supabase
      .from("museums")
      .update({ description })
      .eq("id", match.id)

    if (updateError) {
      console.log(`❌ [No.${row.no}] 「${match.name}」 更新失敗: ${updateError.message}`)
    } else {
      const label = match.name !== row.name
        ? `「${row.name}」→「${match.name}」`
        : `「${match.name}」`
      console.log(`✅ [No.${row.no}] ${label}`)
      updated.push(match.name)
    }
  }

  // ── サマリー ──
  console.log("\n" + "─".repeat(50))
  console.log(`✅ 更新成功: ${updated.length}件`)
  if (nameFixed.length > 0) {
    console.log(`\n⚠️  名称を自動マッチングした館:`)
    nameFixed.forEach((f) => console.log(`  Excel: 「${f.excel}」 → DB: 「${f.db}」`))
  }
  if (notFound.length > 0) {
    console.log(`\n❌ DBに見つからなかった館 (${notFound.length}件):`)
    notFound.forEach((n) => console.log(`  - ${n}`))
  }
  console.log("\n🏁 完了")
}

main().catch(console.error)
