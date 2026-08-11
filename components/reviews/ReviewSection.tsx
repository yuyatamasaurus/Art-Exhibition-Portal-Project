"use client"

import Link from "next/link"
import ReviewLikeButton from "@/components/reviews/ReviewLikeButton"
import {
  TOGGLE_CATEGORIES,
} from "@/components/reviews/reviewConstants"
import type { Review, Visit } from "@/types/database"

// ── 評価集計（トグルタグ上位3件）────────────────────────────────────────────

function TagAggregateDisplay({ reviews }: { reviews: Review[] }) {
  const categoryStats = TOGGLE_CATEGORIES.map((cat) => {
    const tagSet = new Set(cat.tags)
    const counts: Record<string, number> = {}
    for (const review of reviews) {
      for (const tag of review.tags ?? []) {
        if (tagSet.has(tag)) counts[tag] = (counts[tag] ?? 0) + 1
      }
    }
    const top3 = Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
    return { label: cat.label, top3 }
  }).filter((c) => c.top3.length > 0)

  if (categoryStats.length === 0) return null

  return (
    <div className="mb-6 border border-gray-200 rounded-xl p-4 bg-gray-50/50">
      <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">みんなの評価</p>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {categoryStats.map((cat) => (
          <div key={cat.label} className="bg-white rounded-xl p-3 border border-gray-100">
            <p className="text-xs font-semibold text-gray-500 mb-2 leading-tight">{cat.label}</p>
            <div className="space-y-1.5">
              {cat.top3.map(([tag, count]) => (
                <div key={tag} className="flex items-center gap-1.5">
                  <span className="text-xs text-gray-700">{tag}</span>
                  <span className="text-xs font-semibold text-gray-400 shrink-0 ml-1">{count}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ── 主コンポーネント ─────────────────────────────────────────────────────────

interface Props {
  exhibitionId: string
  reviews: Review[]
  userId: string | null
  existingVisit: Visit | null
  onScrollToVisitButton?: () => void
}

export default function ReviewSection({
  reviews,
  userId,
  existingVisit,
  onScrollToVisitButton,
}: Props) {
  const ownReview = userId ? reviews.find((r) => r.user_id === userId) ?? null : null
  const otherReviews = ownReview ? reviews.filter((r) => r.id !== ownReview.id) : reviews

  return (
    <section>
      <h2 className="font-bold text-lg mb-4">口コミ ({reviews.length}件)</h2>

      <TagAggregateDisplay reviews={reviews} />

      {/* あなたの口コミ */}
      {ownReview && (
        <div className="mb-8">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-sm text-gray-700">あなたの口コミ</h3>
            <Link href="/mypage" className="text-xs text-warm-muted hover:text-terracotta hover:underline transition-colors">
              口コミの編集・削除はマイページから
            </Link>
          </div>
          <ReviewCard review={ownReview} userId={userId} />
        </div>
      )}

      {/* 他のユーザーへの口コミ投稿促進（未訪問） */}
      {userId && !existingVisit && (
        <div className="relative mb-6">
          <div className="opacity-25 pointer-events-none select-none bg-white border border-gray-200 rounded-xl p-4 space-y-4">
            <div className="h-8 bg-gray-100 rounded-full w-1/2" />
            <div className="flex gap-2 flex-wrap">
              {["とても良い", "良い", "普通", "悪い"].map(t => (
                <span key={t} className="text-xs px-3 py-1.5 rounded-full border border-gray-300 text-gray-400">{t}</span>
              ))}
            </div>
            <div className="h-20 bg-gray-100 rounded-lg w-full" />
          </div>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="bg-white/95 backdrop-blur-sm rounded-2xl px-8 py-6 text-center shadow-lg border border-warm-border">
              <p className="font-serif text-base font-bold mb-1">口コミを書くには</p>
              <p className="text-xs text-warm-muted mb-4">この展覧会の訪問記録が必要です</p>
              <button
                onClick={onScrollToVisitButton}
                className="px-5 py-2 bg-terracotta text-white rounded-full text-sm font-medium hover:bg-terracotta-hover transition-colors"
              >
                ★ 行ったを記録する
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 他のユーザーの口コミ */}
      {otherReviews.length > 0 && (
        <div>
          {ownReview && (
            <h3 className="font-semibold text-sm text-gray-700 mb-3">他のユーザーの口コミ</h3>
          )}
          <div className="space-y-4">
            {otherReviews.map((review) => (
              <ReviewCard key={review.id} review={review} userId={userId} />
            ))}
          </div>
        </div>
      )}

      {reviews.length === 0 && (
        <p className="text-gray-500 text-sm text-center py-8">まだ口コミはありません。</p>
      )}
    </section>
  )
}

// ── 口コミカード ────────────────────────────────────────────────────────────

function CalendarIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5">
      <path fillRule="evenodd" d="M5.75 2a.75.75 0 0 1 .75.75V4h7V2.75a.75.75 0 0 1 1.5 0V4h.25A2.75 2.75 0 0 1 18 6.75v8.5A2.75 2.75 0 0 1 15.25 18H4.75A2.75 2.75 0 0 1 2 15.25v-8.5A2.75 2.75 0 0 1 4.75 4H5V2.75A.75.75 0 0 1 5.75 2Zm-1 5.5c-.69 0-1.25.56-1.25 1.25v6.5c0 .69.56 1.25 1.25 1.25h10.5c.69 0 1.25-.56 1.25-1.25v-6.5c0-.69-.56-1.25-1.25-1.25H4.75Z" clipRule="evenodd" />
    </svg>
  )
}

function UsersIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5">
      <path d="M7 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM14.5 9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM1.615 16.428a1.224 1.224 0 0 1-.569-1.175 6.002 6.002 0 0 1 11.908 0c.058.467-.172.92-.57 1.174A9.953 9.953 0 0 1 7 18a9.953 9.953 0 0 1-5.385-1.572ZM14.5 16h-.106c.07-.297.088-.611.048-.933a7.47 7.47 0 0 0-1.588-3.755 4.502 4.502 0 0 1 5.874 2.636.818.818 0 0 1-.36.98A7.465 7.465 0 0 1 14.5 16Z" />
    </svg>
  )
}

function ClockIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5">
      <path fillRule="evenodd" d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM10.75 6a.75.75 0 0 0-1.5 0v4c0 .414.336.75.75.75h3a.75.75 0 0 0 0-1.5h-2.25V6Z" clipRule="evenodd" />
    </svg>
  )
}

function ReviewCard({ review, userId }: { review: Review; userId: string | null }) {
  const profile = review.profile as { display_name: string | null; username: string } | null
  const displayName = profile?.display_name ?? profile?.username ?? "名無しユーザー"

  const radioFields = [
    { label: "混雑感", icon: <UsersIcon />, value: review.entry_wait },
    { label: "滞在時間", icon: <ClockIcon />, value: review.visit_time },
  ].filter((f) => f.value != null)

  const hasMetadata = review.is_holiday != null || radioFields.length > 0
  const isOwn = userId != null && review.user_id === userId

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-4">
      <div className="flex items-center gap-2 mb-3">
        <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center text-sm font-medium text-gray-600">
          {displayName[0]?.toUpperCase() ?? "?"}
        </div>
        <div>
          {profile?.username ? (
            <Link href={isOwn ? "/mypage" : `/users/${profile.username}`} className="text-sm font-medium hover:underline hover:text-terracotta transition-colors">
              {displayName}
            </Link>
          ) : (
            <p className="text-sm font-medium">{displayName}</p>
          )}
          <p className="text-xs text-gray-400">{new Date(review.created_at).toLocaleDateString("ja-JP")}</p>
        </div>
      </div>

      {hasMetadata && (
        <div className="flex flex-wrap gap-2 mb-3">
          {review.is_holiday != null && (
            <div className="flex items-center gap-1.5 bg-gray-50 border border-gray-100 rounded-lg px-2.5 py-1">
              <span className="flex items-center gap-1 text-xs text-gray-400"><CalendarIcon />訪問日</span>
              <span className={`text-xs font-medium ${review.is_holiday ? "text-red-600" : "text-gray-700"}`}>
                {review.is_holiday ? "土日・祝" : "平日"}
              </span>
            </div>
          )}
          {radioFields.map((f) => (
            <div key={f.label} className="flex items-center gap-1.5 bg-gray-50 border border-gray-100 rounded-lg px-2.5 py-1">
              <span className="flex items-center gap-1 text-xs text-gray-400">{f.icon}{f.label}</span>
              <span className="text-xs font-medium text-gray-700">{f.value}</span>
            </div>
          ))}
        </div>
      )}

      {/* 公開コンテンツ（body_public=true のときのみ表示） */}
      {review.body_public && (review.favorite || review.body) && (
        <div className="mt-2 space-y-2">
          {review.favorite && (
            <p className="text-sm text-gray-700 border-b-2 border-gold pb-1">
              <span className="mr-1">💎</span>
              <span className="text-xs text-gray-500 mr-1">私のお気に入り作品：</span>
              {review.favorite}
            </p>
          )}
          {review.body && (
            <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap pl-3">{review.body}</p>
          )}
        </div>
      )}

      <div className="flex justify-end mt-3 pt-2 border-t border-gray-100">
        {isOwn ? (
          review.likes_count > 0 ? (
            <span className="flex items-center gap-1.5 text-xs text-gray-400 px-2.5 py-1.5">
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4 text-red-400">
                <path fillRule="evenodd" d="M3.172 5.172a4 4 0 0 1 5.656 0L10 6.343l1.172-1.171a4 4 0 1 1 5.656 5.656L10 17.657l-6.828-6.829a4 4 0 0 1 0-5.656Z" clipRule="evenodd" />
              </svg>
              {review.likes_count}
            </span>
          ) : null
        ) : (
          <ReviewLikeButton
            reviewId={review.id}
            initialLiked={review.liked_by_me ?? false}
            initialCount={review.likes_count}
            userId={userId}
          />
        )}
      </div>
    </div>
  )
}
