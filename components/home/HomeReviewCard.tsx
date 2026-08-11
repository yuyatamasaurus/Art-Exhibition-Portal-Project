"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import ReviewLikeButton from "@/components/reviews/ReviewLikeButton"

interface RawReview {
  id: string
  user_id: string
  body: string
  favorite: string | null
  body_public: boolean
  tags: string[] | null
  visit_time: string | null
  entry_wait: string | null
  comfort: string | null
  is_holiday: boolean | null
  likes_count: number
  created_at: string
  exhibition: { id: string; title: string; poster_image_url: string | null; museum: { name: string; prefecture: string } } | null
}

export interface HomeReview extends RawReview {
  profile: { display_name: string | null; username: string } | null
  liked_by_me?: boolean
}

interface Props {
  review: HomeReview
  userId: string | null
}

export default function HomeReviewCard({ review, userId }: Props) {
  const profile = review.profile
  const displayName = profile?.display_name ?? profile?.username ?? "名無しユーザー"
  const ex = review.exhibition
  const initial = displayName[0]?.toUpperCase() ?? "?"

  const radioFields = [
    { label: "入場時間帯", value: review.visit_time },
    { label: "入場待ち", value: review.entry_wait },
  ].filter((f) => f.value != null)

  const hasMetadata = review.is_holiday != null || radioFields.length > 0
  const isOwn = userId != null && review.user_id === userId

  const bodyRef = useRef<HTMLParagraphElement>(null)
  const [expanded, setExpanded] = useState(false)
  const [isTruncated, setIsTruncated] = useState(false)

  useEffect(() => {
    if (bodyRef.current) {
      setIsTruncated(bodyRef.current.scrollHeight > bodyRef.current.clientHeight)
    }
  }, [review.body])

  return (
    <div className="bg-white rounded-xl border border-warm-border shadow-sm hover:shadow-md transition-shadow overflow-hidden">
      <div className="flex">
        {/* 左: ポスター画像 */}
        {ex?.poster_image_url && (
          <Link href={`/exhibitions/${ex.id}`} className="shrink-0 w-24 sm:w-32">
            <img
              src={ex.poster_image_url}
              alt={ex.title}
              className="w-full h-full object-cover"
              style={{ minHeight: "120px" }}
            />
          </Link>
        )}

        {/* 右: 口コミ内容 */}
        <div className="flex-1 min-w-0 p-3">
          {ex && (
            <Link href={`/exhibitions/${ex.id}`} className="block mb-2 group">
              <p className="text-xs line-clamp-1">
                <span className="font-display font-bold text-foreground group-hover:text-terracotta transition-colors">
                  {ex.title}
                </span>
                <span className="text-warm-muted"> / {ex.museum.prefecture}・{ex.museum.name}</span>
              </p>
            </Link>
          )}

          <div className="flex items-center gap-2 mb-2">
            <div className="w-6 h-6 rounded-full bg-terracotta flex items-center justify-center text-xs font-bold text-white shrink-0">
              {initial}
            </div>
            <div className="flex items-baseline gap-1.5">
              <Link
                href={isOwn ? "/mypage" : profile?.username ? `/users/${profile.username}` : "#"}
                className="text-xs font-medium text-foreground hover:text-terracotta transition-colors"
              >
                {displayName}
              </Link>
              <span className="text-xs text-warm-muted">
                {new Date(review.created_at).toLocaleDateString("ja-JP")}
              </span>
            </div>
          </div>

          {hasMetadata && (
            <div className="flex flex-wrap gap-1 mb-2">
              {review.is_holiday != null && (
                <span className={`text-xs px-2 py-0.5 rounded-full border ${
                  review.is_holiday
                    ? "bg-gray-100 border-gray-200 text-gray-700"
                    : "bg-gray-100 border-gray-200 text-gray-500"
                }`}>
                  {review.is_holiday ? "土日・祝" : "平日"}
                </span>
              )}
              {radioFields.map((f) => (
                <span key={f.label} className="text-xs bg-gray-100 border border-gray-200 text-gray-600 px-2 py-0.5 rounded-full">
                  {f.label}：{f.value}
                </span>
              ))}
            </div>
          )}

          {(review.favorite || review.body) && (
            <div className="space-y-1">
              {review.favorite && (
                <p className="text-xs text-gray-700 border-b-2 border-gold pb-1">
                  <span className="mr-1">💎</span>
                  <span className="text-xs text-gray-500 mr-1">お気に入り：</span>
                  {review.favorite}
                </p>
              )}
              {review.body && (
                <>
                  <p
                    ref={bodyRef}
                    className={`text-xs text-warm-gray leading-relaxed whitespace-pre-wrap pl-3 ${expanded ? "" : "line-clamp-4"}`}
                  >
                    {review.body}
                  </p>
                  {isTruncated && (
                    <button
                      onClick={() => setExpanded((v) => !v)}
                      className="text-xs text-terracotta hover:underline pl-3"
                    >
                      {expanded ? "閉じる" : "もっと表示"}
                    </button>
                  )}
                </>
              )}
            </div>
          )}

          <div className="flex justify-end mt-1.5">
            {isOwn ? (
              review.likes_count > 0 ? (
                <span className="flex items-center gap-1.5 text-xs text-warm-muted px-2 py-1">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-4 h-4 text-terracotta">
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
      </div>
    </div>
  )
}
