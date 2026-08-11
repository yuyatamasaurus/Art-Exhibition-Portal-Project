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

const STEP = 5
const CARD_H = 96   // h-24 in px
const GAP = 8       // space-y-2 in px
const PEEK = 56     // px of next card to reveal

export default function WishlistSection({ wishlists, initialLimit }: { wishlists: WishlistItem[], initialLimit?: number }) {
  const [filter, setFilter] = useState<Filter>("active")
  const [visibleCount, setVisibleCount] = useState<number | undefined>(initialLimit)

  useEffect(() => { setVisibleCount(initialLimit) }, [filter, initialLimit])

  const today = new Date().toISOString().split("T")[0]!

  const displayed = filter === "active"
    ? wishlists.filter((w) => w.exhibition && w.exhibition.end_date >= today)
    : wishlists

  const shownItems = visibleCount !== undefined ? displayed.slice(0, visibleCount) : displayed
  const hasMore = visibleCount !== undefined && visibleCount < displayed.length
  const remainingCount = hasMore ? displayed.length - visibleCount : 0

  // Clip height: show visibleCount full cards + GAP + PEEK of next card
  const clipHeight = hasMore ? visibleCount! * (CARD_H + GAP) + PEEK : undefined

  function showMore() {
    setVisibleCount(c => Math.min((c ?? 0) + STEP, displayed.length))
  }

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
        <div className="relative">
          {/* カードリスト：hasMore時は4枚目をPEEKpxだけ見せてクリップ */}
          <div
            className={hasMore ? "overflow-hidden" : ""}
            style={clipHeight !== undefined ? { maxHeight: `${clipHeight}px` } : undefined}
          >
            <div className="space-y-2">
              {(hasMore ? displayed.slice(0, visibleCount! + 1) : shownItems).map((w) => {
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
                    className="flex items-start border border-line rounded-xl overflow-hidden hover:shadow-sm transition-shadow bg-white h-24"
                  >
                    <div className="w-20 shrink-0 bg-paper-dim h-full overflow-hidden">
                      {ex.poster_image_url ? (
                        <img
                          src={ex.poster_image_url}
                          alt={ex.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-6 h-6 text-warm-muted/50">
                            <path fillRule="evenodd" d="M1 5.25A2.25 2.25 0 0 1 3.25 3h13.5A2.25 2.25 0 0 1 19 5.25v9.5A2.25 2.25 0 0 1 16.75 17H3.25A2.25 2.25 0 0 1 1 14.75v-9.5Zm1.5 5.81v3.69c0 .414.336.75.75.75h13.5a.75.75 0 0 0 .75-.75v-2.69l-2.22-2.219a.75.75 0 0 0-1.06 0l-1.91 1.909.47.47a.75.75 0 1 1-1.06 1.06L6.53 8.091a.75.75 0 0 0-1.06 0l-2.97 2.97ZM12 7a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z" clipRule="evenodd" />
                          </svg>
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0 flex flex-col justify-center px-3 py-1.5 gap-0.5">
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
          </div>

          {/* グラデーション透かし：pointer-events-none で3枚目へのタップを通過させる */}
          {hasMore && (
            <div
              className="absolute bottom-0 left-0 right-0 h-24 flex items-end justify-center pb-3 pointer-events-none"
              style={{ background: "linear-gradient(to bottom, transparent, rgb(248,248,248) 65%)" }}
            >
              <span
                className="inline-flex items-center gap-1.5 text-sm text-muted bg-white border border-line px-4 py-2 rounded-full shadow-sm cursor-pointer hover:text-navy transition-colors select-none pointer-events-auto"
                onClick={showMore}
              >
                もっと見る（残り{remainingCount}件）
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4">
                  <path fillRule="evenodd" d="M5.22 8.22a.75.75 0 0 1 1.06 0L10 11.94l3.72-3.72a.75.75 0 1 1 1.06 1.06l-4.25 4.25a.75.75 0 0 1-1.06 0L5.22 9.28a.75.75 0 0 1 0-1.06Z" clipRule="evenodd" />
                </svg>
              </span>
            </div>
          )}
        </div>
      )}
    </section>
  )
}
