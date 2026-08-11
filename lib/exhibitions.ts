import type { ExhibitionStatus } from "@/types/database"

/**
 * 開始日・終了日・基準日（YYYY-MM-DD）からステータスを計算する。
 * 文字列比較で日付大小を判定（ISO 8601形式のため辞書順 = 日付順）。
 */
export function computeStatus(
  startDate: string,
  endDate: string,
  today: string
): ExhibitionStatus {
  if (endDate < today) return "ended"
  if (startDate > today) return "upcoming"
  return "ongoing"
}
