export const REGIONS = [
  { name: "北海道・東北", prefs: ["北海道", "青森県", "岩手県", "宮城県", "秋田県", "山形県", "福島県"] },
  { name: "関東",         prefs: ["茨城県", "栃木県", "群馬県", "埼玉県", "千葉県", "東京都", "神奈川県"] },
  { name: "北陸・甲信越", prefs: ["新潟県", "富山県", "石川県", "福井県", "山梨県", "長野県"] },
  { name: "東海",         prefs: ["岐阜県", "静岡県", "愛知県", "三重県"] },
  { name: "関西",         prefs: ["滋賀県", "京都府", "大阪府", "兵庫県", "奈良県", "和歌山県"] },
  { name: "中国・四国",   prefs: ["鳥取県", "島根県", "岡山県", "広島県", "山口県", "徳島県", "香川県", "愛媛県", "高知県"] },
  { name: "九州・沖縄",   prefs: ["福岡県", "佐賀県", "長崎県", "熊本県", "大分県", "宮崎県", "鹿児島県", "沖縄県"] },
] as const

export type RegionName = (typeof REGIONS)[number]["name"]

export const PREFECTURES: string[] = REGIONS.flatMap((r) => [...r.prefs])

export function getRegionByPrefecture(prefecture: string): string | null {
  return REGIONS.find((r) => (r.prefs as readonly string[]).includes(prefecture))?.name ?? null
}

export function getPrefecturesByRegion(regionName: string): string[] {
  return [...(REGIONS.find((r) => r.name === regionName)?.prefs ?? [])]
}
