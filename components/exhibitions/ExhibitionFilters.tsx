"use client"

import { useState, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import DatePickerModal from "./DatePickerModal"
import PrefectureModal from "@/components/home/PrefectureModal"

const STATUS_OPTIONS = [
  { value: "upcoming", label: "開催予定" },
  { value: "ongoing",  label: "開催中" },
  { value: "ended",    label: "終了" },
] as const

const SORT_OPTIONS = [
  { value: "",              label: "開始日順" },
  { value: "ending_soon",   label: "終了が近い順" },
  { value: "wishlist_desc", label: "行きたいが多い順" },
]

interface Props {
  currentPrefecture?: string
  currentStatuses: string[]
  currentSort: string
  currentKeyword?: string
  currentDate?: string
  currentEndingSoon?: boolean
  currentFollowed?: boolean
  isLoggedIn?: boolean
}

export default function ExhibitionFilters({
  currentPrefecture,
  currentStatuses,
  currentSort,
  currentKeyword,
  currentDate,
  currentEndingSoon,
  currentFollowed,
  isLoggedIn,
}: Props) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [modal, setModal] = useState<"date" | "prefecture" | null>(null)
  const [keywordInput, setKeywordInput] = useState(currentKeyword ?? "")

  useEffect(() => {
    setKeywordInput(currentKeyword ?? "")
  }, [currentKeyword])

  const prefList = currentPrefecture
    ? currentPrefecture.split(",").filter(Boolean)
    : []

  const effectiveStatuses =
    currentStatuses.length === 0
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
      if (next.size === 0) return
    } else {
      next.add(status)
    }
    const params = new URLSearchParams(searchParams.toString())
    if (next.size === 3) {
      params.delete("statuses")
    } else {
      params.set("statuses", [...next].join(","))
    }
    router.push(`/exhibitions?${params.toString()}`)
  }

  function submitKeyword() {
    updateParam("q", keywordInput.trim())
  }

  function handleKeywordKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") submitKeyword()
  }

  function formatDateLabel(dateStr: string): string {
    const [, m, d] = dateStr.split("-").map(Number)
    return `${m}/${d}`
  }

  function prefLabel(): string {
    if (prefList.length === 0) return "都道府県"
    if (prefList.length <= 2) return prefList.join("・")
    return `${prefList[0]} 他${prefList.length - 1}件`
  }

  return (
    <div className="space-y-3">
      {/* Row 1: キーワード検索 */}
      <div className="flex gap-2">
        <div className="relative flex-1">
          <input
            type="text"
            value={keywordInput}
            onChange={(e) => setKeywordInput(e.target.value)}
            onKeyDown={handleKeywordKeyDown}
            placeholder="例: 印象派、ゴッホ、東京都現代美術館…"
            className="w-full border border-warm-border bg-white rounded-lg pl-4 pr-9 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-terracotta placeholder:text-warm-muted"
          />
          {keywordInput && (
            <button
              onClick={() => { setKeywordInput(""); updateParam("q", "") }}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-warm-muted hover:text-foreground transition-colors"
              aria-label="キーワードをクリア"
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
              </svg>
            </button>
          )}
        </div>
        <button
          onClick={submitKeyword}
          className="bg-terracotta text-white px-5 py-2.5 rounded-lg text-sm font-medium hover:bg-terracotta-hover transition-colors whitespace-nowrap"
        >
          検索
        </button>
      </div>

      {/* Row 2: ステータス・フィルター・ソートを一列に集約 */}
      <div className="flex flex-wrap items-center gap-2">

        {/* ステータスピル（アクティブカラーをterracottaに統一） */}
        {STATUS_OPTIONS.map(({ value, label }) => {
          const active = effectiveStatuses.includes(value)
          return (
            <button
              key={value}
              onClick={() => toggleStatus(value)}
              className={`px-3 py-1.5 rounded-full text-sm border transition-colors ${
                active
                  ? "bg-terracotta text-white border-terracotta"
                  : "border-warm-border text-warm-muted hover:border-terracotta hover:text-terracotta"
              }`}
            >
              {label}
            </button>
          )
        })}

        {/* フォロー中のみフィルター（ログイン時のみ表示） */}
        {isLoggedIn && (
          <button
            onClick={() => updateParam("followed", currentFollowed ? "" : "1")}
            className={`px-3 py-1.5 rounded-full text-sm border transition-colors ${
              currentFollowed
                ? "bg-terracotta text-white border-terracotta"
                : "border-warm-border text-warm-muted hover:border-terracotta hover:text-terracotta"
            }`}
          >
            ★ フォロー中
          </button>
        )}

        {/* もうすぐ終了フィルター */}
        <button
          onClick={() => updateParam("ending_soon", currentEndingSoon ? "" : "1")}
          className={`px-3 py-1.5 rounded-full text-sm border transition-colors ${
            currentEndingSoon
              ? "bg-terracotta text-white border-terracotta"
              : "border-warm-border text-warm-muted hover:border-terracotta hover:text-terracotta"
          }`}
        >
          もうすぐ終了
        </button>

        {/* セパレーター */}
        <div className="hidden sm:block w-px h-5 bg-warm-border mx-0.5" />

        {/* 日付フィルター：選択中は値を直接表示 + ×で解除 */}
        <div className="flex items-center">
          <button
            onClick={() => setModal("date")}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-sm border transition-colors ${
              currentDate
                ? "bg-terracotta-light text-terracotta border-terracotta rounded-l-full"
                : "border-warm-border text-warm-gray hover:bg-cream-dark rounded-full"
            }`}
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5 shrink-0">
              <path fillRule="evenodd" d="M5.75 2a.75.75 0 0 1 .75.75V4h7V2.75a.75.75 0 0 1 1.5 0V4h.25A2.75 2.75 0 0 1 18 6.75v8.5A2.75 2.75 0 0 1 15.25 18H4.75A2.75 2.75 0 0 1 2 15.25v-8.5A2.75 2.75 0 0 1 4.75 4H5V2.75A.75.75 0 0 1 5.75 2Zm-1 5.5c-.69 0-1.25.56-1.25 1.25v6.5c0 .69.56 1.25 1.25 1.25h10.5c.69 0 1.25-.56 1.25-1.25v-6.5c0-.69-.56-1.25-1.25-1.25H4.75Z" clipRule="evenodd" />
            </svg>
            {currentDate ? formatDateLabel(currentDate) : "日付"}
          </button>
          {currentDate && (
            <button
              onClick={() => updateParam("date", "")}
              className="flex items-center justify-center w-6 h-[34px] rounded-r-full border border-l-0 border-terracotta bg-terracotta-light text-terracotta hover:bg-terracotta hover:text-white transition-colors text-xs leading-none"
              aria-label="日付フィルターをクリア"
            >
              ×
            </button>
          )}
        </div>

        {/* 都道府県フィルター：選択中は都道府県名を直接表示 + ×で全解除 */}
        <div className="flex items-center">
          <button
            onClick={() => setModal("prefecture")}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-sm border transition-colors ${
              prefList.length > 0
                ? "bg-terracotta-light text-terracotta border-terracotta rounded-l-full"
                : "border-warm-border text-warm-gray hover:bg-cream-dark rounded-full"
            }`}
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5 shrink-0">
              <path fillRule="evenodd" d="m9.69 18.933.003.001C9.89 19.02 10 19 10 19s.11.02.308-.066l.002-.001.006-.003.018-.008a5.741 5.741 0 0 0 .281-.14c.186-.096.446-.24.757-.433.62-.384 1.445-.966 2.274-1.765C15.302 15.57 17 13.162 17 10a7 7 0 1 0-14 0c0 3.162 1.698 5.57 3.354 7.185a13.46 13.46 0 0 0 2.274 1.765 11.369 11.369 0 0 0 1.02.56l.018.008.006.003ZM10 11.25a1.25 1.25 0 1 0 0-2.5 1.25 1.25 0 0 0 0 2.5Z" clipRule="evenodd" />
            </svg>
            {prefLabel()}
          </button>
          {prefList.length > 0 && (
            <button
              onClick={() => updateParam("prefecture", "")}
              className="flex items-center justify-center w-6 h-[34px] rounded-r-full border border-l-0 border-terracotta bg-terracotta-light text-terracotta hover:bg-terracotta hover:text-white transition-colors text-xs leading-none"
              aria-label="都道府県フィルターをクリア"
            >
              ×
            </button>
          )}
        </div>

        {/* ソート：ドロップダウンに集約（右端） */}
        <div className="ml-auto">
          <select
            value={currentSort}
            onChange={(e) => updateParam("sort", e.target.value)}
            className="text-sm border border-warm-border rounded-full pl-3 pr-7 py-1.5 bg-white text-warm-gray
                       focus:outline-none focus:ring-2 focus:ring-terracotta cursor-pointer appearance-none
                       bg-[url('data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2016%2016%22%3E%3Cpath%20fill%3D%22%238A8880%22%20d%3D%22M4.22%206.22a.75.75%200%200%201%201.06%200L8%208.94l2.72-2.72a.75.75%200%201%201%201.06%201.06l-3.25%203.25a.75.75%200%200%201-1.06%200L4.22%207.28a.75.75%200%200%201%200-1.06Z%22%2F%3E%3C%2Fsvg%3E')]
                       bg-[position:right_0.5rem_center] bg-no-repeat"
          >
            {SORT_OPTIONS.map(({ value, label }) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </div>
      </div>

      {/* モーダル */}
      {modal === "date" && (
        <DatePickerModal
          initialDate={currentDate}
          onClose={() => setModal(null)}
          onConfirm={d => { updateParam("date", d); setModal(null) }}
          onClear={() => { updateParam("date", ""); setModal(null) }}
        />
      )}
      {modal === "prefecture" && (
        <PrefectureModal
          initialSelected={prefList}
          onClose={() => setModal(null)}
          onConfirm={prefs => {
            updateParam("prefecture", prefs.join(","))
            setModal(null)
          }}
        />
      )}
    </div>
  )
}
