"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import VisitRegistrationForm from "@/components/exhibitions/VisitRegistrationForm"
import { deleteReviewAction } from "@/app/exhibitions/[id]/actions"
import type { Visit, Review } from "@/types/database"
import type { RadioValues } from "@/components/reviews/reviewConstants"

export interface VisitItem {
  visitId: string
  exhibitionId: string
  exhibitionTitle: string
  posterImageUrl: string | null
  museum: { name: string; prefecture: string }
  visitedDate: string | null
  reviewId: string | null
  body: string | null
  favorite: string | null
  body_public: boolean
  tags: string[] | null
  visit_time: string | null
  entry_wait: string | null
  likes_count: number
  createdAt: string
}

interface Props {
  visits: VisitItem[]
  userId: string
  initialLimit?: number
}

export default function VisitHistorySection({ visits, userId, initialLimit }: Props) {
  const router = useRouter()
  const [editingVisit, setEditingVisit] = useState<VisitItem | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [expanded, setExpanded] = useState(false)

  const displayedVisits = initialLimit && !expanded ? visits.slice(0, initialLimit) : visits
  const hasMore = !!initialLimit && !expanded && visits.length > initialLimit

  function handleRegister(_visit: Visit, _reviews: Review[]) {
    setEditingVisit(null)
    router.refresh()
  }

  async function handleDeleteReview() {
    if (!editingVisit) return
    if (!window.confirm("口コミを削除しますか？この操作は元に戻せません。")) return
    setDeleting(true)
    const result = await deleteReviewAction(editingVisit.exhibitionId)
    setDeleting(false)
    if (result.error) {
      alert("削除に失敗しました。もう一度お試しください。")
      return
    }
    setEditingVisit(null)
    router.refresh()
  }

  const existingRadioValues: RadioValues | undefined =
    editingVisit != null && editingVisit.visit_time !== null && editingVisit.entry_wait !== null
      ? { visit_time: editingVisit.visit_time, entry_wait: editingVisit.entry_wait }
      : undefined

  return (
    <>
      {/* 編集モーダル */}
      {editingVisit && (
        <div className="fixed inset-0 bg-black/50 flex items-start justify-center z-50 px-4 py-8 overflow-y-auto">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-xl my-auto">
            <div className="flex items-center justify-between px-5 py-4 border-b border-line">
              <div className="flex-1 min-w-0 pr-3">
                <p className="font-bold text-sm line-clamp-1">{editingVisit.exhibitionTitle}</p>
                <p className="text-xs text-muted">{editingVisit.museum.prefecture} · {editingVisit.museum.name}</p>
              </div>
              <button
                onClick={() => setEditingVisit(null)}
                className="shrink-0 text-muted hover:text-ink text-lg leading-none"
                aria-label="閉じる"
              >
                ✕
              </button>
            </div>

            <div className="px-5 pb-5">
              <VisitRegistrationForm
                exhibitionId={editingVisit.exhibitionId}
                userId={userId}
                onRegister={handleRegister}
                existingVisitId={editingVisit.visitId}
                existingVisitedDate={editingVisit.visitedDate ?? undefined}
                existingRadioValues={existingRadioValues}
                existingTags={editingVisit.tags ?? []}
                existingFavorite={editingVisit.favorite ?? ""}
                existingBody={editingVisit.body ?? ""}
                existingBodyPublic={editingVisit.body_public}
              />

              {editingVisit.reviewId && (
                <div className="border-t border-line pt-4 -mt-2">
                  <button
                    onClick={handleDeleteReview}
                    disabled={deleting}
                    className="text-sm text-red-500 hover:text-red-700 disabled:opacity-50 transition-colors"
                  >
                    {deleting ? "削除中..." : "口コミを削除する"}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 訪問記録リスト */}
      <div className="space-y-3">
        {displayedVisits.map((item) => (
          <div key={item.visitId} className="bg-white border border-line rounded-xl overflow-hidden">
            <div className="flex items-start gap-0">
              {/* サムネイル */}
              <Link href={`/exhibitions/${item.exhibitionId}`} className="w-28 shrink-0 bg-paper-dim self-stretch hover:opacity-80 transition-opacity">
                {item.posterImageUrl ? (
                  <img
                    src={item.posterImageUrl}
                    alt={item.exhibitionTitle}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-2xl min-h-[96px]">
                    🖼️
                  </div>
                )}
              </Link>
              {/* コンテンツ */}
              <div className="flex-1 min-w-0 px-3 py-3">
                <div className="flex items-baseline justify-between gap-2">
                  {item.visitedDate && (() => {
                    const [y, m, d] = item.visitedDate!.split("-")
                    return (
                      <p className="text-sm font-medium text-navy">
                        📍 {y}/{parseInt(m)}/{parseInt(d)} 訪問
                      </p>
                    )
                  })()}
                  <p className="text-xs text-muted shrink-0">
                    登録日：{new Date(item.createdAt).toLocaleDateString("ja-JP")}
                  </p>
                </div>
                <Link
                  href={`/exhibitions/${item.exhibitionId}`}
                  className="font-medium text-sm hover:underline line-clamp-2 mt-0.5"
                >
                  {item.exhibitionTitle}
                </Link>
                <p className="text-xs text-muted mt-0.5">
                  {item.museum.prefecture} · {item.museum.name}
                </p>

                {item.tags && item.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-2">
                    {item.tags.map((tag) => (
                      <span key={tag} className="text-xs bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
                        {tag}
                      </span>
                    ))}
                  </div>
                )}

                {(item.favorite || item.body) && (
                  <div className="border border-transparent rounded-lg mt-2 px-3 py-2 space-y-2">
                    {item.favorite && (
                      <p className="text-sm text-ink border-b-2 border-gold pb-1">
                        <span className="mr-1">💎</span>
                        <span className="text-xs text-muted mr-1">私のお気に入り作品：</span>
                        {item.favorite}
                      </p>
                    )}
                    {item.body && (
                      <p className="text-sm whitespace-pre-wrap text-ink pl-3">
                        {item.body}
                      </p>
                    )}
                  </div>
                )}

                {item.likes_count > 0 && (
                  <span className="flex items-center gap-1 text-xs text-muted mt-1.5">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5 text-red-400">
                      <path fillRule="evenodd" d="M3.172 5.172a4 4 0 0 1 5.656 0L10 6.343l1.172-1.171a4 4 0 1 1 5.656 5.656L10 17.657l-6.828-6.829a4 4 0 0 1 0-5.656Z" clipRule="evenodd" />
                    </svg>
                    {item.likes_count}
                  </span>

                )}
              </div>

              <div className="flex flex-col items-end gap-2 mt-3 pt-0.5 mr-3 shrink-0">
                {item.body_public ? (
                  <span className="text-xs text-green-700 bg-green-50 border border-green-200 rounded-full px-2 py-0.5">口コミ公開中</span>
                ) : (
                  <span className="text-xs text-gray-400 bg-gray-50 border border-gray-200 rounded-full px-2 py-0.5">非公開</span>
                )}
                <button
                  onClick={() => setEditingVisit(item)}
                  className="text-xs text-muted hover:text-navy border border-line rounded-lg px-2.5 py-1.5 transition-colors"
                >
                  編集
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
      {hasMore && (
        <button
          onClick={() => setExpanded(true)}
          className="mt-3 w-full py-2.5 text-sm text-muted hover:text-navy border border-line rounded-xl transition-colors"
        >
          もっと見る（残り{visits.length - initialLimit!}件）
        </button>
      )}
    </>
  )
}
