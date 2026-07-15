"use client"

import { useState, useTransition } from "react"
import { toggleLikeAction } from "@/app/reviews/actions"

interface Props {
  reviewId: string
  initialLiked: boolean
  initialCount: number
  userId: string | null
}

export default function ReviewLikeButton({ reviewId, initialLiked, initialCount, userId }: Props) {
  const [liked, setLiked] = useState(initialLiked)
  const [count, setCount] = useState(initialCount)
  const [isPending, startTransition] = useTransition()

  function handleClick() {
    if (!userId || isPending) return
    const willLike = !liked
    setLiked(willLike)
    setCount((prev) => (willLike ? prev + 1 : prev - 1))

    startTransition(async () => {
      const result = await toggleLikeAction(reviewId)
      if (!result.error) {
        setLiked(result.liked)
        setCount(result.likes_count)
      } else {
        // 失敗時は元に戻す
        setLiked(!willLike)
        setCount((prev) => (willLike ? prev - 1 : prev + 1))
      }
    })
  }

  return (
    <button
      onClick={handleClick}
      disabled={!userId || isPending}
      title={!userId ? "ログインするといいねできます" : liked ? "いいねを解除" : "いいね"}
      className={`flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg transition-colors ${
        liked
          ? "text-red-500 bg-red-50 hover:bg-red-100"
          : userId
            ? "text-gray-400 hover:text-red-400 hover:bg-red-50"
            : "text-gray-300 cursor-default"
      }`}
    >
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 20 20"
        fill={liked ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth={1.5}
        className="w-4 h-4"
      >
        <path
          fillRule="evenodd"
          d="M3.172 5.172a4 4 0 0 1 5.656 0L10 6.343l1.172-1.171a4 4 0 1 1 5.656 5.656L10 17.657l-6.828-6.829a4 4 0 0 1 0-5.656Z"
          clipRule="evenodd"
        />
      </svg>
      <span>{count > 0 ? count : "いいね"}</span>
    </button>
  )
}
