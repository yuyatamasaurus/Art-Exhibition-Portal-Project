"use client"

import { useState } from "react"

const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"] as const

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

function formatDateJP(str: string): string {
  const [y, m, d] = str.split("-").map(Number)
  return `${y}年${m}月${d}日`
}

interface Props {
  initialDate?: string
  onClose: () => void
  onConfirm: (date: string) => void
  onClear: () => void
}

export default function DatePickerModal({ initialDate, onClose, onConfirm, onClear }: Props) {
  const todayDate = new Date()
  const todayStr = toDateStr(todayDate)

  const initFrom = initialDate ? new Date(initialDate + "T00:00:00") : todayDate
  const [year, setYear] = useState(initFrom.getFullYear())
  const [month, setMonth] = useState(initFrom.getMonth())
  const [selected, setSelected] = useState<string | null>(initialDate ?? null)

  const weeks = getCalendarWeeks(year, month)

  function prevMonth() {
    if (month === 0) { setYear(y => y - 1); setMonth(11) }
    else setMonth(m => m - 1)
  }
  function nextMonth() {
    if (month === 11) { setYear(y => y + 1); setMonth(0) }
    else setMonth(m => m + 1)
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(14,14,13,0.5)" }}
      onClick={e => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className="bg-cream w-full max-w-sm rounded-2xl flex flex-col shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-warm-border shrink-0">
          <h2 className="font-display font-bold text-base text-foreground">日付で絞り込む</h2>
          {selected && (
            <button
              onClick={onClear}
              className="text-xs text-warm-muted hover:text-foreground mr-auto ml-4 transition-colors"
            >
              選択をクリア
            </button>
          )}
          <button
            onClick={onClose}
            aria-label="閉じる"
            className="text-warm-muted hover:text-foreground transition-colors text-xl leading-none ml-4"
          >
            ×
          </button>
        </div>

        {/* Month nav */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-warm-border">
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

        {/* Calendar grid */}
        <div className="px-3 py-3">
          {weeks.map((weekDays, wi) => (
            <div key={wi} className="grid grid-cols-7">
              {weekDays.map((day, di) => {
                const dayStr = toDateStr(day)
                const isCurrentMonth = day.getMonth() === month
                const isToday = dayStr === todayStr
                const isSelected = dayStr === selected

                return (
                  <button
                    key={dayStr}
                    onClick={() =>
                      setSelected(prev => (prev === dayStr ? null : dayStr))
                    }
                    className={`h-9 w-full flex items-center justify-center text-xs rounded-full transition-colors ${
                      isSelected
                        ? "bg-terracotta text-white font-bold"
                        : isToday && !isSelected
                        ? "border border-terracotta text-terracotta font-bold hover:bg-terracotta-light"
                        : !isCurrentMonth
                        ? "text-warm-muted"
                        : di === 0
                        ? "text-crimson hover:bg-cream-dark"
                        : di === 6
                        ? "text-blue-500 hover:bg-cream-dark"
                        : "text-foreground hover:bg-cream-dark"
                    }`}
                  >
                    {day.getDate()}
                  </button>
                )
              })}
            </div>
          ))}
        </div>

        {/* Confirm footer */}
        <div className="px-6 py-4 border-t border-warm-border shrink-0">
          <button
            onClick={() => selected && onConfirm(selected)}
            disabled={!selected}
            className="w-full bg-terracotta hover:bg-terracotta-hover disabled:opacity-40 disabled:cursor-not-allowed text-white py-3 rounded-xl font-display font-bold transition-colors text-sm"
          >
            {selected
              ? `${formatDateJP(selected)}で絞り込む`
              : "日付を選択してください"}
          </button>
        </div>
      </div>
    </div>
  )
}
