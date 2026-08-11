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
                  <div className="w-full h-full flex items-center justify-center min-h-[96px]">
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-6 h-6 text-warm-muted/50">
                      <path fillRule="evenodd" d="M1 5.25A2.25 2.25 0 0 1 3.25 3h13.5A2.25 2.25 0 0 1 19 5.25v9.5A2.25 2.25 0 0 1 16.75 17H3.25A2.25 2.25 0 0 1 1 14.75v-9.5Zm1.5 5.81v3.69c0 .414.336.75.75.75h13.5a.75.75 0 0 0 .75-.75v-2.69l-2.22-2.219a.75.75 0 0 0-1.06 0l-1.91 1.909.47.47a.75.75 0 1 1-1.06 1.06L6.53 8.091a.75.75 0 0 0-1.06 0l-2.97 2.97ZM12 7a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z" clipRule="evenodd" />
                    </svg>
                  </div>
                )}
              </Link>
              {/* コンテンツ */}
              <div className="flex-1 min-w-0 px-3 py-2.5">
                {/* 公開バッジ + 編集ボタン */}
                <div className="flex items-center justify-between gap-2 mb-1">
                  {item.body_public ? (
                    <span className="text-xs text-green-700 bg-green-50 border border-green-200 rounded-full px-2 py-0.5">口コミ公開中</span>
                  ) : (
                    <span className="text-xs text-gray-400 bg-gray-50 border border-gray-200 rounded-full px-2 py-0.5">非公開</span>
                  )}
                  <button
                    onClick={() => setEditingVisit(item)}
                    className="text-xs text-muted hover:text-navy border border-line rounded-lg px-2.5 py-1 transition-colors shrink-0"
                  >
                    編集
                  </button>
                </div>

                {/* 訪問日 + 登録日 */}
                <div className="flex items-baseline justify-between gap-2">
                  {item.visitedDate && (() => {
                    const [y, m, d] = item.visitedDate!.split("-")
                    return (
                      <p className="text-sm font-medium text-navy flex items-center gap-1">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5 shrink-0">
                          <path fillRule="evenodd" d="m9.69 18.933.003.001C9.89 19.02 10 19 10 19s.11.02.308-.066l.002-.001.006-.003.018-.008a5.741 5.741 0 0 0 .281-.14c.186-.096.446-.24.757-.433.62-.384 1.445-.966 2.274-1.765C15.302 15.57 17 13.162 17 10a7 7 0 1 0-14 0c0 3.162 1.698 5.57 3.354 7.185a13.46 13.46 0 0 0 2.274 1.765 11.369 11.369 0 0 0 1.02.56l.018.008.006.003ZM10 11.25a1.25 1.25 0 1 0 0-2.5 1.25 1.25 0 0 0 0 2.5Z" clipRule="evenodd" />
                        </svg>
                        {y}/{parseInt(m)}/{parseInt(d)} 訪問
                      </p>
                    )
                  })()}
                  <p className="text-xs text-muted shrink-0">
                    登録日：{new Date(item.createdAt).toLocaleDateString("ja-JP")}
                  </p>
                </div>

                <Link
                  href={`/exhibitions/${item.exhibitionId}`}
                  className="font-medium text-sm hover:underline line-clamp-2 mt-0.5 block"
                >
                  {item.exhibitionTitle}
                </Link>
                <p className="text-xs text-muted mt-0.5">
                  {item.museum.prefecture} · {item.museum.name}
                </p>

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
