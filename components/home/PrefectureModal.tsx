"use client"

import { useState } from "react"
import { REGIONS } from "@/lib/regions"

interface Props {
  initialSelected?: string[]
  onClose: () => void
  onConfirm: (selected: string[]) => void
}

export default function PrefectureModal({ initialSelected = [], onClose, onConfirm }: Props) {
  const [selected, setSelected] = useState<Set<string>>(new Set(initialSelected))

  function toggle(pref: string) {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(pref)) next.delete(pref)
      else next.add(pref)
      return next
    })
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ background: "rgba(14,14,13,0.5)" }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
    >
      <div className="bg-cream w-full max-w-2xl max-h-[82vh] rounded-2xl flex flex-col shadow-2xl">
        {/* ヘッダー */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-warm-border shrink-0">
          <h2 className="font-display font-bold text-base text-foreground">エリア絞り込み</h2>
          {selected.size > 0 && (
            <button
              onClick={() => setSelected(new Set())}
              className="text-xs text-warm-muted hover:text-foreground mr-auto ml-4 transition-colors"
            >
              すべて解除
            </button>
          )}
          <button
            onClick={onClose}
            className="text-warm-muted hover:text-foreground transition-colors text-xl leading-none ml-4"
            aria-label="閉じる"
          >
            ×
          </button>
        </div>

        {/* スクロール可能な本文 */}
        <div className="overflow-y-auto flex-1 px-6">
          {REGIONS.map((region, i) => (
            <div key={region.name}>
              <div className="py-4 grid gap-4 items-start" style={{ gridTemplateColumns: "7.5rem 1fr" }}>
                <p className="font-bold text-sm text-foreground pt-0.5 shrink-0">{region.name}</p>
                <div className="flex flex-wrap gap-x-5 gap-y-3">
                  {region.prefs.map((pref) => (
                    <label
                      key={pref}
                      className="flex items-center gap-1.5 cursor-pointer select-none group"
                    >
                      <input
                        type="checkbox"
                        checked={selected.has(pref)}
                        onChange={() => toggle(pref)}
                        className="w-4 h-4 rounded cursor-pointer accent-[#3C4188]"
                      />
                      <span className="text-sm text-foreground group-hover:text-terracotta transition-colors">
                        {pref}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
              {i < REGIONS.length - 1 && <hr className="border-warm-border" />}
            </div>
          ))}
        </div>

        {/* フッター */}
        <div className="px-6 py-4 border-t border-warm-border shrink-0">
          <button
            onClick={() => onConfirm(Array.from(selected))}
            disabled={selected.size === 0}
            className="w-full bg-terracotta hover:bg-terracotta-hover disabled:opacity-40 disabled:cursor-not-allowed text-white py-3 rounded-xl font-display font-bold transition-colors text-sm"
          >
            {selected.size > 0
              ? `${selected.size}都道府県で絞り込む`
              : "都道府県を選択してください"}
          </button>
        </div>
      </div>
    </div>
  )
}
