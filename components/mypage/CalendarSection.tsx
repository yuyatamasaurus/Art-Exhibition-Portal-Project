"use client"

import { useState } from "react"
import Link from "next/link"
import ExhibitionStatusBadge from "@/components/exhibitions/ExhibitionStatusBadge"
import type { ExhibitionStatus } from "@/types/database"

// ─── Types ────────────────────────────────────────────────────────────────────

interface WishlistItem {
  id: string
  exhibition: {
    id: string
    title: string
    start_date: string
    end_date: string
    poster_image_url: string | null
    museum: { name: string; prefecture: string } | null
  } | null
}

interface VisitItem {
  id: string
  visited_date: string | null
  exhibition: {
    id: string
    title: string
    start_date: string
    end_date: string
    poster_image_url: string | null
    museum: { name: string; prefecture: string } | null
  } | null
}

interface Props {
  wishlists: WishlistItem[]
  visits: VisitItem[]
}

interface BarLayout {
  key: string
  exhibitionId: string
  title: string
  startCol: number
  endCol: number
  row: number
  isStart: boolean
  isEnd: boolean
  status: "upcoming" | "ongoing"
}

// ─── Constants ────────────────────────────────────────────────────────────────

const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"] as const
const BAR_H = 14
const BAR_ROW = 18
const MAX_ROWS = 3

// ─── Helpers ──────────────────────────────────────────────────────────────────

function toDateStr(d: Date): string {
  return (
    `${d.getFullYear()}-` +
    `${String(d.getMonth() + 1).padStart(2, "0")}-` +
    `${String(d.getDate()).padStart(2, "0")}`
  )
}

function getCalendarWeeks(year: number, month: number): Date[][] {
  const firstDay = new Date(year, month, 1)
  const lastDay = new Date(year, month + 1, 0)
  const start = new Date(firstDay)
  start.setDate(firstDay.getDate() - firstDay.getDay())
  const weeks: Date[][] = []
  const cur = new Date(start)
  for (let w = 0; w < 6; w++) {
    const week: Date[] = []
    for (let d = 0; d < 7; d++) {
      week.push(new Date(cur))
      cur.setDate(cur.getDate() + 1)
    }
    weeks.push(week)
    if (cur > lastDay) break
  }
  return weeks
}

function getBarsForWeek(
  weekDays: Date[],
  wishlists: WishlistItem[],
  today: string
): BarLayout[] {
  const dayStrs = weekDays.map(toDateStr)
  const weekStart = dayStrs[0]!
  const weekEnd = dayStrs[6]!

  const active = wishlists
    .filter(w => {
      if (!w.exhibition) return false
      const { start_date, end_date } = w.exhibition
      return end_date >= today && start_date <= weekEnd && end_date >= weekStart
    })
    .sort((a, b) =>
      a.exhibition!.start_date.localeCompare(b.exhibition!.start_date)
    )

  const bars: BarLayout[] = []
  const rowEnd: (number | undefined)[] = []

  for (const w of active) {
    const ex = w.exhibition!
    const isStart = ex.start_date >= weekStart
    const isEnd = ex.end_date <= weekEnd

    const startCol = isStart ? dayStrs.indexOf(ex.start_date) : 0
    const endCol = isEnd ? dayStrs.indexOf(ex.end_date) : 6
    if (startCol < 0 || endCol < 0) continue

    let row = 0
    while (rowEnd[row] !== undefined && rowEnd[row]! >= startCol) row++
    if (row >= MAX_ROWS) continue
    rowEnd[row] = endCol

    bars.push({
      key: `${w.id}-${weekStart}`,
      exhibitionId: ex.id,
      title: ex.title,
      startCol,
      endCol,
      row,
      isStart,
      isEnd,
      status: ex.start_date <= today ? "ongoing" : "upcoming",
    })
  }
  return bars
}

function computeStatus(startDate: string, endDate: string, today: string): ExhibitionStatus {
  if (endDate < today) return "ended"
  if (startDate > today) return "upcoming"
  return "ongoing"
}

// "2026-8-21" format as specified by the user
function formatDayShort(str: string): string {
  const [y, m, d] = str.split("-").map(Number)
  return `${y}-${m}-${d}`
}

// ─── Mini exhibition card (matches ExhibitionCard visually) ───────────────────

function CalCard({
  id,
  title,
  start_date,
  end_date,
  poster_image_url,
  museum,
  today,
}: {
  id: string
  title: string
  start_date: string
  end_date: string
  poster_image_url: string | null
  museum: { name: string; prefecture: string } | null
  today: string
}) {
  const status = computeStatus(start_date, end_date, today)

  return (
    <Link
      href={`/exhibitions/${id}`}
      className="w-44 shrink-0 bg-white rounded-2xl overflow-hidden shadow-sm hover:shadow-xl
                 transition-all duration-300 hover:-translate-y-1 border border-warm-border group"
    >
      {/* Image */}
      <div className="aspect-[4/3] overflow-hidden bg-canvas relative">
        {poster_image_url ? (
          <img
            src={poster_image_url}
            alt={title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <span className="font-serif text-warm-muted text-xs">画像なし</span>
          </div>
        )}
        <div className="absolute top-2 left-2">
          <ExhibitionStatusBadge status={status} />
        </div>
      </div>
      {/* Text */}
      <div className="p-3">
        {museum && (
          <p className="text-[10px] text-warm-muted font-display tracking-wide mb-1 truncate">
            {museum.prefecture} · {museum.name}
          </p>
        )}
        <h3
          className="font-serif font-bold text-foreground line-clamp-2 text-xs leading-snug mb-1.5
                     group-hover:text-crimson transition-colors"
        >
          {title}
        </h3>
        <p className="text-[10px] text-warm-muted">
          {start_date} ～ {end_date}
        </p>
      </div>
    </Link>
  )
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function CalendarSection({ wishlists, visits }: Props) {
  const todayDate = new Date()
  const todayStr = toDateStr(todayDate)

  const [year, setYear] = useState(todayDate.getFullYear())
  const [month, setMonth] = useState(todayDate.getMonth())
  const [selectedDay, setSelectedDay] = useState<string | null>(null)

  const weeks = getCalendarWeeks(year, month)

  function prevMonth() {
    if (month === 0) { setYear(y => y - 1); setMonth(11) }
    else setMonth(m => m - 1)
    setSelectedDay(null)
  }
  function nextMonth() {
    if (month === 11) { setYear(y => y + 1); setMonth(0) }
    else setMonth(m => m + 1)
    setSelectedDay(null)
  }

  const visitsByDate = new Map<string, VisitItem[]>()
  for (const v of visits) {
    if (!v.visited_date) continue
    const arr = visitsByDate.get(v.visited_date) ?? []
    arr.push(v)
    visitsByDate.set(v.visited_date, arr)
  }

  // Wishlist exhibitions active on selectedDay
  const selWishlists = selectedDay
    ? wishlists.filter(
        w =>
          w.exhibition &&
          w.exhibition.start_date <= selectedDay &&
          w.exhibition.end_date >= selectedDay
      )
    : []
  // Visits on selectedDay
  const selVisits = selectedDay ? (visitsByDate.get(selectedDay) ?? []) : []

  return (
    <section className="mb-10">
      <h2 className="font-bold text-lg text-foreground mb-4">マイカレンダー</h2>

      <div className="bg-white border border-warm-border rounded-xl overflow-hidden shadow-sm">
        {/* Month navigation */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-warm-border bg-cream-dark">
          <button
            onClick={prevMonth}
            aria-label="前の月"
            className="w-8 h-8 flex items-center justify-center rounded-full text-lg text-warm-gray hover:bg-warm-border transition-colors"
          >
            ‹
          </button>
          <span className="font-display font-bold text-sm text-foreground">
            {year}年{month + 1}月
          </span>
          <button
            onClick={nextMonth}
            aria-label="次の月"
            className="w-8 h-8 flex items-center justify-center rounded-full text-lg text-warm-gray hover:bg-warm-border transition-colors"
          >
            ›
          </button>
        </div>

        {/* Weekday header */}
        <div className="grid grid-cols-7 border-b border-warm-border">
          {WEEKDAYS.map((label, i) => (
            <div
              key={label}
              className={`text-center text-[11px] py-1.5 font-medium ${
                i === 0 ? "text-crimson" : i === 6 ? "text-blue-500" : "text-warm-muted"
              }`}
            >
              {label}
            </div>
          ))}
        </div>

        {/* Week rows */}
        {weeks.map((weekDays, wi) => {
          const bars = getBarsForWeek(weekDays, wishlists, todayStr)
          const maxRow = bars.length > 0 ? Math.max(...bars.map(b => b.row)) + 1 : 0

          return (
            <div key={wi} className="border-b border-warm-border last:border-b-0">
              {/* Day cells */}
              <div className="grid grid-cols-7 divide-x divide-warm-border">
                {weekDays.map((day, di) => {
                  const dayStr = toDateStr(day)
                  const isCurrentMonth = day.getMonth() === month
                  const isToday = dayStr === todayStr
                  const isSelected = dayStr === selectedDay
                  const dayVisits = visitsByDate.get(dayStr) ?? []

                  return (
                    <div
                      key={dayStr}
                      onClick={() =>
                        setSelectedDay(prev => (prev === dayStr ? null : dayStr))
                      }
                      className={`min-h-[52px] p-1 cursor-pointer transition-colors ${
                        isSelected
                          ? "bg-gold-light"
                          : isCurrentMonth
                          ? "bg-white hover:bg-cream-dark"
                          : "bg-cream-dark hover:bg-canvas"
                      }`}
                    >
                      <div
                        className={`w-6 h-6 flex items-center justify-center text-xs font-semibold rounded-full mx-auto ${
                          isToday
                            ? "bg-terracotta text-white"
                            : di === 0
                            ? isCurrentMonth ? "text-crimson" : "text-warm-muted"
                            : di === 6
                            ? isCurrentMonth ? "text-blue-500" : "text-warm-muted"
                            : isCurrentMonth ? "text-foreground" : "text-warm-muted"
                        }`}
                      >
                        {day.getDate()}
                      </div>
                      {dayVisits.map(v => (
                        <div key={v.id} className="flex items-center gap-0.5 mt-0.5 overflow-hidden">
                          <span className="text-gold text-[10px] leading-none shrink-0">★</span>
                          <span className="text-[10px] text-foreground truncate leading-tight">
                            {v.exhibition?.title}
                          </span>
                        </div>
                      ))}
                    </div>
                  )
                })}
              </div>

              {/* Exhibition period bars */}
              {maxRow > 0 && (
                <div
                  className="relative"
                  style={{ height: `${maxRow * BAR_ROW + 4}px` }}
                >
                  {[1, 2, 3, 4, 5, 6].map(i => (
                    <div
                      key={i}
                      className="absolute top-0 bottom-0 pointer-events-none"
                      style={{
                        left: `${(i / 7) * 100}%`,
                        width: "1px",
                        backgroundColor: "var(--warm-border)",
                        zIndex: 10,
                      }}
                    />
                  ))}
                  {bars.map(bar => (
                    <Link
                      key={bar.key}
                      href={`/exhibitions/${bar.exhibitionId}`}
                      onClick={e => e.stopPropagation()}
                      title={bar.title}
                      className={`absolute flex items-center px-1.5 overflow-hidden transition-opacity hover:opacity-75 ${
                        bar.isStart ? "rounded-l" : ""
                      } ${bar.isEnd ? "rounded-r" : ""} ${
                        bar.status === "ongoing"
                          ? "bg-terracotta text-white"
                          : "bg-terracotta-light text-terracotta"
                      }`}
                      style={{
                        left: `calc(${(bar.startCol / 7) * 100}% + 2px)`,
                        width: `calc(${((bar.endCol - bar.startCol + 1) / 7) * 100}% - 4px)`,
                        top: `${bar.row * BAR_ROW + 2}px`,
                        height: `${BAR_H}px`,
                        fontSize: "10px",
                        lineHeight: "1",
                        zIndex: 5,
                      }}
                    >
                      {(bar.isStart || bar.startCol === 0) && (
                        <span className="truncate">{bar.title}</span>
                      )}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 px-1">
        <span className="flex items-center gap-1.5 text-xs text-warm-muted">
          <span className="inline-block w-5 h-3 rounded-sm bg-terracotta" />
          開催中（行きたい）
        </span>
        <span className="flex items-center gap-1.5 text-xs text-warm-muted">
          <span className="inline-block w-5 h-3 rounded-sm bg-terracotta-light" />
          開催予定（行きたい）
        </span>
        <span className="flex items-center gap-1.5 text-xs text-warm-muted">
          <span className="text-gold text-sm leading-none">★</span>
          訪問済み
        </span>
      </div>

      {/* Day-click modal */}
      {selectedDay && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: "rgba(14,14,13,0.5)" }}
          onClick={e => {
            if (e.target === e.currentTarget) setSelectedDay(null)
          }}
        >
          <div className="bg-cream w-full max-w-lg rounded-2xl flex flex-col shadow-2xl max-h-[85vh]">
            {/* Modal header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-warm-border rounded-t-2xl bg-cream">
              <h2 className="font-display font-bold text-base text-foreground">
                {formatDayShort(selectedDay)}
              </h2>
              <button
                onClick={() => setSelectedDay(null)}
                aria-label="閉じる"
                className="text-warm-muted hover:text-foreground transition-colors text-xl leading-none"
              >
                ×
              </button>
            </div>

            {/* Modal body — scrollable */}
            <div className="overflow-y-auto flex-1 px-6 py-5 space-y-6">
              {selVisits.length === 0 && selWishlists.length === 0 ? (
                <p className="text-sm text-warm-muted">この日の展覧会情報はありません。</p>
              ) : (
                <>
                  {/* 参加したイベント */}
                  {selVisits.length > 0 && (
                    <div>
                      <p className="text-sm font-bold text-foreground mb-3">
                        {formatDayShort(selectedDay)} に参加したイベント
                      </p>
                      <div className="flex gap-3 overflow-x-auto pb-1">
                        {selVisits.map(v => {
                          const ex = v.exhibition
                          if (!ex) return null
                          return (
                            <CalCard
                              key={v.id}
                              id={ex.id}
                              title={ex.title}
                              start_date={ex.start_date}
                              end_date={ex.end_date}
                              poster_image_url={ex.poster_image_url}
                              museum={ex.museum}
                              today={todayStr}
                            />
                          )
                        })}
                      </div>
                    </div>
                  )}

                  {/* 開催中のお気に入りイベント（行きたい登録のみ） */}
                  {selWishlists.length > 0 && (
                    <div>
                      <p className="text-sm font-bold text-foreground mb-3">
                        {formatDayShort(selectedDay)} に開催中のお気に入りイベント
                      </p>
                      <div className="flex gap-3 overflow-x-auto pb-1">
                        {selWishlists.map(w => {
                          const ex = w.exhibition
                          if (!ex) return null
                          return (
                            <CalCard
                              key={w.id}
                              id={ex.id}
                              title={ex.title}
                              start_date={ex.start_date}
                              end_date={ex.end_date}
                              poster_image_url={ex.poster_image_url}
                              museum={ex.museum}
                              today={todayStr}
                            />
                          )
                        })}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Modal sticky footer — "この他に開催中の展覧会を探す" */}
            <div className="px-6 py-4 border-t border-warm-border shrink-0 rounded-b-2xl bg-cream">
              <Link
                href={`/exhibitions?date=${selectedDay}`}
                onClick={() => setSelectedDay(null)}
                className="flex items-center justify-center gap-1 text-sm text-terracotta hover:text-terracotta-hover transition-colors font-medium"
              >
                この他に開催中の展覧会を探す
                <span aria-hidden>→</span>
              </Link>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
