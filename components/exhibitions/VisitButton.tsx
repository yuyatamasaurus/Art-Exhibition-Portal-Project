"use client"

import { useState } from "react"
import { usePathname } from "next/navigation"
import type { Visit, Review } from "@/types/database"
import { deregisterVisitAction } from "@/app/exhibitions/[id]/actions"

interface Props {
  exhibitionId: string
  userId: string | null
  visit: Visit | null
  visitCount: number
  formOpen: boolean
  isUpcoming?: boolean
  onFormOpenChange: (open: boolean) => void
  onVisitChange: (visit: Visit | null) => void
  onReviewsChange: (reviews: Review[]) => void
}

export default function VisitButton({
  exhibitionId,
  userId,
  visit,
  visitCount,
  formOpen,
  isUpcoming = false,
  onFormOpenChange,
  onVisitChange,
  onReviewsChange,
}: Props) {
  const [removeLoading, setRemoveLoading] = useState(false)
  const [showRemoveConfirm, setShowRemoveConfirm] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const pathname = usePathname()

  function handleClick() {
    if (!userId) {
      window.location.href = `/login?next=${encodeURIComponent(pathname)}`
      return
    }
    if (visit) {
      setShowRemoveConfirm(true)
    } else {
      onFormOpenChange(!formOpen)
    }
  }

  async function handleDeregister() {
    if (!visit) return
    setRemoveLoading(true)
    setErrorMsg(null)

    const result = await deregisterVisitAction(exhibitionId, visit.id)
    setRemoveLoading(false)

    if (result.error) {
      setErrorMsg(result.error)
      setShowRemoveConfirm(false)
      return
    }

    onVisitChange(null)
    if (result.reviews) onReviewsChange(result.reviews)
    setShowRemoveConfirm(false)
  }

  return (
    <>
      {/* 解除確認モーダル */}
      {showRemoveConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl">
            <h2 className="font-bold text-base mb-2">「行った」を解除しますか？</h2>
            <p className="text-sm text-gray-600 mb-6">
              「行った」の記録と口コミ情報が削除されます。よろしいですか？
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowRemoveConfirm(false)}
                disabled={removeLoading}
                className="flex-1 border border-gray-300 py-2.5 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 transition-colors"
              >
                解除しない
              </button>
              <button
                onClick={handleDeregister}
                disabled={removeLoading}
                className="flex-1 bg-red-600 text-white py-2.5 rounded-lg text-sm font-medium hover:bg-red-700 disabled:opacity-50 transition-colors"
              >
                {removeLoading ? "削除中..." : "OK（解除する）"}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-1">
        {isUpcoming && !visit ? (
          <button
            disabled
            title="この展覧会はまだ始まっていません"
            className="flex items-center gap-1 px-3 py-1.5 rounded-lg font-medium text-xs
                       bg-gray-100 border border-gray-200 text-gray-400 cursor-not-allowed"
          >
            📍 まだ開催前
            {visitCount > 0 && (
              <span className="text-xs font-normal text-gray-400">{visitCount}</span>
            )}
          </button>
        ) : (
          <button
            onClick={handleClick}
            className={`flex items-center gap-1 px-3 py-1.5 rounded-lg font-medium text-xs transition-colors ${
              visit
                ? "bg-green-100 text-green-800 hover:bg-green-200 border border-green-300"
                : "bg-white border border-gray-300 text-gray-700 hover:bg-gray-100 hover:border-gray-400 hover:shadow-sm"
            }`}
          >
            📍 行った
            {visitCount > 0 && (
              <span className={`text-xs font-normal ${visit ? "text-green-700" : "text-gray-400"}`}>
                {visitCount}
              </span>
            )}
          </button>
        )}

        {visit?.visited_date && (
          <p className="text-xs text-gray-500 px-1">{visit.visited_date} 訪問</p>
        )}

        {errorMsg && <p className="text-xs text-red-500">{errorMsg}</p>}
      </div>
    </>
  )
}
