"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { toggleMuseumFollowAction } from "@/app/museums/actions"

interface Props {
  museumId: string
  initialFollowing: boolean
  userId: string | null
}

export default function MuseumFollowButton({ museumId, initialFollowing, userId }: Props) {
  const router = useRouter()
  const [following, setFollowing] = useState(initialFollowing)
  const [loading, setLoading] = useState(false)

  if (!userId) return null

  async function handleClick() {
    setLoading(true)
    const result = await toggleMuseumFollowAction(museumId)
    if (!result.error) {
      setFollowing(result.following)
      router.refresh()
    }
    setLoading(false)
  }

  return (
    <button
      onClick={handleClick}
      disabled={loading}
      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm border transition-colors disabled:opacity-50 ${
        following
          ? "bg-terracotta text-white border-terracotta hover:bg-red-100 hover:text-red-600 hover:border-red-300 group"
          : "bg-white text-warm-gray border-warm-border hover:border-terracotta hover:text-terracotta"
      }`}
    >
      {following ? (
        <>
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5 group-hover:hidden">
            <path fillRule="evenodd" d="M16.704 4.153a.75.75 0 0 1 .143 1.052l-8 10.5a.75.75 0 0 1-1.127.075l-4.5-4.5a.75.75 0 0 1 1.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 0 1 1.05-.143Z" clipRule="evenodd" />
          </svg>
          <span className="group-hover:hidden">{loading ? "処理中…" : "フォロー中"}</span>
          <span className="hidden group-hover:inline text-xs">{loading ? "処理中…" : "フォロー解除"}</span>
        </>
      ) : (
        <>
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5">
            <path d="M10.75 4.75a.75.75 0 0 0-1.5 0v4.5h-4.5a.75.75 0 0 0 0 1.5h4.5v4.5a.75.75 0 0 0 1.5 0v-4.5h4.5a.75.75 0 0 0 0-1.5h-4.5v-4.5Z" />
          </svg>
          {loading ? "処理中…" : "フォロー"}
        </>
      )}
    </button>
  )
}
