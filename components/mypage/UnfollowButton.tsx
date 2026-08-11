"use client"

import { useState } from "react"
import { unfollowMuseumAction } from "@/app/mypage/follows/actions"

export default function UnfollowButton({ museumId }: { museumId: string }) {
  const [loading, setLoading] = useState(false)

  async function handleUnfollow() {
    if (!confirm("フォローを解除しますか？")) return
    setLoading(true)
    await unfollowMuseumAction(museumId)
    setLoading(false)
  }

  return (
    <button
      onClick={handleUnfollow}
      disabled={loading}
      className="text-xs text-muted hover:text-red-500 border border-line hover:border-red-300 rounded-full px-3 py-1.5 transition-colors disabled:opacity-50 shrink-0"
    >
      {loading ? "解除中..." : "フォロー中 ✕"}
    </button>
  )
}
