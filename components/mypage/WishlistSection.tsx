"use client"

import { useState, useEffect } from "react"
import Link from "next/link"

interface WishlistItem {
  id: string
  created_at: string
  exhibition: {
    id: string
    title: string
    start_date: string
    end_date: string
    poster_image_url: string | null
    museum: { name: string; prefecture: string }
  } | null
}

type Filter = "active" | "all"

export default function WishlistSection({ wishlists, initialLimit }: { wishlists: WishlistItem[], initialLimit?: number }) {
  const [filter, setFilter] = useState<Filter>("active")
  const [expanded, setExpanded] = useState(false)

  useEffect(() => { setExpanded(false) }, [filter])

  const today = new Date().toISOString().split("T")[0]!

  // "active" = 開催予定 + 開催中（end_date が今日以降）
  const displayed = filter === "active"
    ? wishlists.filter((w) => w.exhibition && w.exhibition.end_date >= today)
    : wishlists

  const limitedItems = initialLimit && !expanded ? displayed.slice(0, initialLimit) : displayed
  const hasMore = !!initialLimit && !expanded && displayed.length > initialLimit

  return (
    <section className="mb-10">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-bold text-lg text-foreground">
          行きたいリスト ({displayed.length}件)
        </h2>
        <div className="flex gap-1 bg-canvas rounded-lg p-1">
          {(["active", "all"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`text-xs px-3 py-1.5 rounded-md transition-colors ${
                filter === f
                  ? "bg-white font-medium text-foreground shadow-sm"
                  : "text-muted hover:text-foreground"
              }`}
            >
              {f === "active" ? "開催予定・開催中" : "すべて"}
            </button>
          ))}
        </div>
      </div>

      {displayed.length === 0 ? (
        <p className="text-muted text-sm">
          {filter === "active"
            ? "開催予定・開催中の行きたい展覧会はありません。"
            : "行きたいリストはまだありません。"}
        </p>
      ) : (
        <div className="space-y-3">
          {limitedItems.map((w) => {
            const ex = w.exhibition
            if (!ex) return null
            const isOngoing = ex.start_date <= today && ex.end_date >= today
            const daysLeft = Math.ceil(
              (new Date(ex.end_date).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
            )
            const isEnded = ex.end_date < today
            const statusLabel = isEnded ? "会期終了" : isOngoing ? "開催中" : "開催予定"
            const statusColor = isEnded
              ? "text-muted bg-paper-dim border-line"
              : isOngoing
                ? "text-green-700 bg-green-50 border-green-200"
                : "text-blue-700 bg-blue-50 border-blue-200"

            return (
              <Link
                key={w.id}
                href={`/exhibitions/${ex.id}`}
                className="flex items-start border border-line rounded-xl overflow-hidden hover:shadow-sm transition-shadow bg-white h-32"
              >
                {/* サムネイル */}
                <div className="w-28 shrink-0 bg-paper-dim h-full overflow-hidden">
                  {ex.poster_image_url ? (
                    <img
                      src={ex.poster_image_url}
                      alt={ex.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-2xl">
                      🖼️
                    </div>
                  )}
                </div>
                {/* コンテンツ */}
                <div className="flex-1 min-w-0 flex flex-col justify-center px-3 py-2 gap-1">
                  <div className="flex items-center gap-2">
                    <span className={`text-xs border rounded-full px-2 py-0.5 shrink-0 ${statusColor}`}>
                      {statusLabel}
                    </span>
                    {isOngoing && daysLeft <= 14 && daysLeft >= 0 && (
                      <span className="text-xs text-orange-600 font-medium shrink-0">
                        残り{daysLeft}日
                      </span>
                    )}
                  </div>
                  <p className="font-medium text-sm text-foreground line-clamp-2">{ex.title}</p>
                  <p className="text-xs text-muted">{ex.museum.prefecture} · {ex.museum.name}</p>
                  <p className="text-xs text-muted">{ex.start_date} ～ {ex.end_date}</p>
                </div>
              </Link>
            )
          })}
        </div>
      )}
      {hasMore && (
        <button
          onClick={() => setExpanded(true)}
          className="mt-3 w-full py-2.5 text-sm text-muted hover:text-navy border border-line rounded-xl transition-colors"
        >
          もっと見る（残り{displayed.length - initialLimit!}件）
        </button>
      )}
    </section>
  )
}
