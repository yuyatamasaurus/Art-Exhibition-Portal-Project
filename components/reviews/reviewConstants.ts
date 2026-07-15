export const RADIO_CATEGORIES = [
  {
    id: "entry_wait" as const,
    label: "👥 混雑感",
    options: ["すいてた", "普通", "混んでた"] as string[],
    selectedColors: [
      "bg-sky-100 text-sky-700",
      "bg-blue-50 text-blue-500",
      "bg-red-100 text-red-700",
    ] as string[],
  },
  {
    id: "visit_time" as const,
    label: "⏱ 滞在時間",
    options: ["1時間未満", "1〜2時間", "2時間以上"] as string[],
    selectedColors: undefined as string[] | undefined,
  },
]

export type RadioId = (typeof RADIO_CATEGORIES)[number]["id"]
export type RadioValues = Record<RadioId, string | null>

export const TOGGLE_CATEGORIES = [
  {
    id: "impression",
    label: "🖼️ 展示の印象",
    tags: [
      "感動的・心に響く",
      "珍しい・レア展示",
      "作品数・ボリュームが多い",
      "空間デザイン・演出が見事",
      "テーマ・切り口が独創的",
      "優しい・穏やか",
      "味わい深い",
      "考えさせられる",
      "衝撃的",
    ],
  },
  {
    id: "recommendation",
    label: "👥 こんな人に",
    tags: [
      "初心者・誰でも",
      "コアなファンにも",
      "子ども連れOK",
      "デート・カップルにおすすめ",
    ],
  },
  {
    id: "facilities",
    label: "🏛️ 施設メモ",
    tags: [
      "写真撮影できるエリアあり",
      "音声ガイドあり・おすすめ",
      "グッズ・図録が充実",
      "カフェ・レストランあり",
    ],
  },
]
