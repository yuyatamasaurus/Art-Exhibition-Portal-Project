"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import PrefectureModal from "./PrefectureModal"
import DatePickerModal from "@/components/exhibitions/DatePickerModal"

export default function HomeSearchBar() {
  const router = useRouter()
  const [keyword, setKeyword] = useState("")
  const [date, setDate] = useState<string | null>(null)
  const [selectedPrefs, setSelectedPrefs] = useState<string[]>([])
  const [modal, setModal] = useState<"date" | "prefecture" | null>(null)

  function handleSearch() {
    const params = new URLSearchParams()
    const q = keyword.trim()
    if (q) params.set("q", q)
    if (date) params.set("date", date)
    if (selectedPrefs.length > 0) params.set("prefecture", selectedPrefs.join(","))
    params.set("statuses", "ongoing,upcoming")
    router.push(`/exhibitions?${params.toString()}`)
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") handleSearch()
  }

  function formatDateBadge(dateStr: string): string {
    const [y, m, d] = dateStr.split("-").map(Number)
    return `${y}年${m}月${d}日`
  }

  const hasActiveBadges = !!(date || selectedPrefs.length > 0)

  return (
    <>
      {modal === "date" && (
        <DatePickerModal
          initialDate={date ?? undefined}
          onClose={() => setModal(null)}
          onConfirm={(d) => { setDate(d); setModal(null) }}
          onClear={() => { setDate(null); setModal(null) }}
        />
      )}
      {modal === "prefecture" && (
        <PrefectureModal
          initialSelected={selectedPrefs}
          onClose={() => setModal(null)}
          onConfirm={(prefs) => { setSelectedPrefs(prefs); setModal(null) }}
        />
      )}

      <div className="w-full max-w-xl mx-auto space-y-3">
        {/* Filter buttons */}
        <div className="flex gap-2 justify-center">
          <button
            onClick={() => setModal("date")}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-sm border transition-colors ${
              date
                ? "bg-terracotta text-white border-terracotta"
                : "border-warm-border text-warm-gray bg-white hover:border-warm-brown"
            }`}
          >
            <span>🗓</span>日付で絞る
          </button>
          <button
            onClick={() => setModal("prefecture")}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-sm border transition-colors ${
              selectedPrefs.length > 0
                ? "bg-gray-900 text-white border-gray-900"
                : "border-warm-border text-warm-gray bg-white hover:border-warm-brown"
            }`}
          >
            <span>📍</span>都道府県で絞る
            {selectedPrefs.length > 0 && (
              <span className="text-xs opacity-80">({selectedPrefs.length})</span>
            )}
          </button>
        </div>

        {/* Active filter badges */}
        {hasActiveBadges && (
          <div className="flex flex-wrap gap-2 justify-center">
            {date && (
              <span className="flex items-center gap-1.5 bg-terracotta text-white text-xs px-3 py-1.5 rounded-full">
                {formatDateBadge(date)}
                <button
                  onClick={() => setDate(null)}
                  className="hover:text-white/70 leading-none transition-colors"
                  aria-label="日付をクリア"
                >
                  ×
                </button>
              </span>
            )}
            {selectedPrefs.map((p) => (
              <span
                key={p}
                className="flex items-center gap-1.5 bg-gray-900 text-white text-xs px-3 py-1.5 rounded-full"
              >
                {p}
                <button
                  onClick={() => setSelectedPrefs((prev) => prev.filter((x) => x !== p))}
                  className="hover:text-gray-300 leading-none transition-colors"
                  aria-label={`${p}を解除`}
                >
                  ×
                </button>
              </span>
            ))}
          </div>
        )}

        {/* Freeword input */}
        <div className="flex items-center gap-3">
          <span className="text-xs text-warm-gray whitespace-nowrap shrink-0">フリーワード検索</span>
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="例: 印象派、ゴッホ、東京都現代美術館…"
            className="flex-1 border border-warm-border bg-white rounded-lg px-3 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-terracotta placeholder:text-warm-muted"
          />
        </div>

        {/* Search button */}
        <div className="flex justify-center">
          <button
            onClick={handleSearch}
            className="bg-terracotta text-white px-10 py-2.5 rounded-lg text-sm font-medium hover:bg-terracotta-hover transition-colors"
          >
            検索
          </button>
        </div>
      </div>
    </>
  )
}
