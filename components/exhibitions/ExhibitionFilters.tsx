"use client"

import { useRouter, useSearchParams } from "next/navigation"

const PREFECTURES = [
  "北海道", "青森", "岩手", "宮城", "秋田", "山形", "福島",
  "茨城", "栃木", "群馬", "埼玉", "千葉", "東京", "神奈川",
  "新潟", "富山", "石川", "福井", "山梨", "長野", "岐阜",
  "静岡", "愛知", "三重", "滋賀", "京都", "大阪", "兵庫",
  "奈良", "和歌山", "鳥取", "島根", "岡山", "広島", "山口",
  "徳島", "香川", "愛媛", "高知", "福岡", "佐賀", "長崎",
  "熊本", "大分", "宮崎", "鹿児島", "沖縄",
]

const STATUS_OPTIONS = [
  { value: "upcoming", label: "開催予定" },
  { value: "ongoing",  label: "開催中" },
  { value: "ended",    label: "終了" },
] as const

const SORT_OPTIONS = [
  { value: "",             label: "開始日順" },
  { value: "ending_soon",  label: "終了が近い順" },
  { value: "wishlist_desc", label: "行きたいが多い順" },
]

interface Props {
  currentPrefecture?: string
  currentStatuses: string[]
  currentSort: string
}

export default function ExhibitionFilters({ currentPrefecture, currentStatuses, currentSort }: Props) {
  const router = useRouter()
  const searchParams = useSearchParams()

  // currentStatuses が空 = すべて表示（= 全部アクティブ扱い）
  const effectiveStatuses = currentStatuses.length === 0
    ? ["upcoming", "ongoing", "ended"]
    : currentStatuses

  function updateParam(key: string, value: string) {
    const params = new URLSearchParams(searchParams.toString())
    if (value) params.set(key, value)
    else params.delete(key)
    router.push(`/exhibitions?${params.toString()}`)
  }

  function toggleStatus(status: string) {
    const next = new Set(effectiveStatuses)
    if (next.has(status)) {
      next.delete(status)
      if (next.size === 0) return // 最後の1つは外せない
    } else {
      next.add(status)
    }
    const params = new URLSearchParams(searchParams.toString())
    if (next.size === 3) {
      params.delete("statuses") // 全選択 = フィルターなし
    } else {
      params.set("statuses", [...next].join(","))
    }
    router.push(`/exhibitions?${params.toString()}`)
  }

  return (
    <div className="space-y-3">
      {/* 状況トグル */}
      <div className="flex flex-wrap gap-2">
        {STATUS_OPTIONS.map(({ value, label }) => {
          const active = effectiveStatuses.includes(value)
          return (
            <button
              key={value}
              onClick={() => toggleStatus(value)}
              className={`px-3 py-1.5 rounded-full text-sm border transition-colors ${
                active
                  ? "bg-gray-900 text-white border-gray-900"
                  : "border-gray-300 text-gray-400 hover:bg-gray-50"
              }`}
            >
              {label}
            </button>
          )
        })}
      </div>

      {/* 都道府県・並び替え */}
      <div className="flex flex-wrap gap-3">
        <select
          value={currentPrefecture ?? ""}
          onChange={(e) => updateParam("prefecture", e.target.value)}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white"
        >
          <option value="">すべての都道府県</option>
          {PREFECTURES.map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
        <select
          value={currentSort}
          onChange={(e) => updateParam("sort", e.target.value)}
          className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white"
        >
          {SORT_OPTIONS.map(({ value, label }) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      </div>
    </div>
  )
}
