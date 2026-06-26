export const RADIO_CATEGORIES = [
  {
    id: "visit_time" as const,
    label: "🌤️ 入場時間帯",
    options: ["開館直後", "午前", "午後 (15:00より前)", "午後 (15:00より後)"] as string[],
    selectedColors: undefined as string[] | undefined,
  },
  {
    id: "entry_wait" as const,
    label: "🏃 入場",
    options: ["並ばずスイスイ", "少し並んだ (5分程度)", "そこそこ並んだ (10分以上)"] as string[],
    selectedColors: [
      "bg-sky-100 text-sky-700",
      "bg-orange-100 text-orange-700",
      "bg-red-100 text-red-700",
    ] as string[],
  },
  {
    id: "comfort" as const,
    label: "😌 快適さ・鑑賞環境",
    options: ["ゆっくり鑑賞できる", "普通", "時間帯によっては混雑", "かなり混雑"] as string[],
    selectedColors: [
      "bg-sky-100 text-sky-700",
      "bg-blue-50 text-blue-500",
      "bg-red-50 text-red-400",
      "bg-red-100 text-red-700",
    ] as string[],
  },
]

export type RadioId = (typeof RADIO_CATEGORIES)[number]["id"]
export type RadioValues = Record<RadioId, string | null>

export const TOGGLE_CATEGORIES = [
  {
    id: "artwork",
    label: "🖼️ 作品・展示内容",
    tags: [
      "目玉作品・レア展示あり",
      "知られざる名作",
      "初公開・国内初展示",
      "作品数が多い",
      "テーマが独創的",
      "特定の作者の作品が多い",
      "作品撮影可能",
    ],
  },
  {
    id: "learning",
    label: "💡 解説・学び",
    tags: ["丁寧な作品解説", "音声ガイドがおすすめ", "初心者に優しい", "知識が深まる"],
  },
  {
    id: "facilities",
    label: "🎁 グッズ・施設",
    tags: ["グッズが充実", "図録あり", "カフェ・レストランあり", "コインロッカーあり"],
  },
  {
    id: "experience",
    label: "✨ 体験・感動",
    tags: [
      "感動・心を揺さぶる",
      "非日常感",
      "荘厳・息をのむ",
      "何度も見たい",
      "空間デザインが美しい",
      "体感型・インタラクティブ",
      "子供も楽しめる",
      "デートにおすすめ",
      "一人でじっくり向き合える",
    ],
  },
]
