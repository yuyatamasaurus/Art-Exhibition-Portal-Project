"use client"

import { useState } from "react"
import ExhibitionCard from "@/components/exhibitions/ExhibitionCard"
import type { Exhibition } from "@/types/database"

const PAGE_SIZE = 12

export default function ExhibitionGrid({ exhibitions }: { exhibitions: Exhibition[] }) {
  const [displayCount, setDisplayCount] = useState(PAGE_SIZE)

  const visible = exhibitions.slice(0, displayCount)
  const hasMore = displayCount < exhibitions.length
  const remaining = exhibitions.length - displayCount

  return (
    <>
      <p className="mt-4 text-sm text-warm-muted">
        {exhibitions.length === 0 ? "" : `${exhibitions.length}件の展覧会が見つかりました`}
      </p>
      <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {visible.map((exhibition) => (
          <ExhibitionCard key={exhibition.id} exhibition={exhibition} />
        ))}
        {exhibitions.length === 0 && (
          <p className="col-span-3 text-center text-gray-500 py-16">
            該当する展覧会が見つかりませんでした。
          </p>
        )}
      </div>
      {hasMore && (
        <div className="mt-8 text-center">
          <button
            onClick={() => setDisplayCount((c) => c + PAGE_SIZE)}
            className="px-6 py-2.5 rounded-full border border-warm-border text-warm-gray hover:border-terracotta hover:text-terracotta text-sm font-medium transition-colors"
          >
            さらに表示する（残り {remaining} 件）
          </button>
        </div>
      )}
    </>
  )
}
