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
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5 shrink-0">
              <path fillRule="evenodd" d="m9.69 18.933.003.001C9.89 19.02 10 19 10 19s.11.02.308-.066l.002-.001.006-.003.018-.008a5.741 5.741 0 0 0 .281-.14c.186-.096.446-.24.757-.433.62-.384 1.445-.966 2.274-1.765C15.302 15.57 17 13.162 17 10a7 7 0 1 0-14 0c0 3.162 1.698 5.57 3.354 7.185a13.46 13.46 0 0 0 2.274 1.765 11.369 11.369 0 0 0 1.02.56l.018.008.006.003ZM10 11.25a1.25 1.25 0 1 0 0-2.5 1.25 1.25 0 0 0 0 2.5Z" clipRule="evenodd" />
            </svg>
            まだ開催前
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
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5 shrink-0">
              <path fillRule="evenodd" d="m9.69 18.933.003.001C9.89 19.02 10 19 10 19s.11.02.308-.066l.002-.001.006-.003.018-.008a5.741 5.741 0 0 0 .281-.14c.186-.096.446-.24.757-.433.62-.384 1.445-.966 2.274-1.765C15.302 15.57 17 13.162 17 10a7 7 0 1 0-14 0c0 3.162 1.698 5.57 3.354 7.185a13.46 13.46 0 0 0 2.274 1.765 11.369 11.369 0 0 0 1.02.56l.018.008.006.003ZM10 11.25a1.25 1.25 0 1 0 0-2.5 1.25 1.25 0 0 0 0 2.5Z" clipRule="evenodd" />
            </svg>
            行った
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
