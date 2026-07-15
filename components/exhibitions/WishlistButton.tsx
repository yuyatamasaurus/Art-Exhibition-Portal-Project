"use client"

import { useState } from "react"
import { usePathname } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import toast from "react-hot-toast"
import type { Wishlist } from "@/types/database"

interface Props {
  exhibitionId: string
  userId: string | null
  initialWishlist: Wishlist | null
  initialWishlistCount: number
}

export default function WishlistButton({ exhibitionId, userId, initialWishlist, initialWishlistCount }: Props) {
  const [wishlist, setWishlist] = useState<Wishlist | null>(initialWishlist)
  const [wishlistCount, setWishlistCount] = useState(initialWishlistCount)
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const pathname = usePathname()

  async function toggle() {
    if (!userId) {
      window.location.href = `/login?next=${encodeURIComponent(pathname)}`
      return
    }
    setLoading(true)
    setErrorMsg(null)
    const supabase = createClient()

    if (wishlist) {
      const { error } = await supabase.from("wishlists").delete().eq("id", wishlist.id)
      if (error) {
        console.error("Wishlist delete error:", error)
        setErrorMsg("削除に失敗しました")
        toast.error("行きたいリストの削除に失敗しました")
      } else {
        setWishlist(null)
        setWishlistCount((c) => Math.max(c - 1, 0))
        toast("行きたいリストから削除しました")
      }
    } else {
      const { data, error } = await supabase
        .from("wishlists")
        .insert({ user_id: userId, exhibition_id: exhibitionId })
        .select()
        .single()
      if (error) {
        console.error("Wishlist insert error:", error)
        setErrorMsg("登録に失敗しました")
        toast.error("行きたいリストへの追加に失敗しました")
      } else {
        setWishlist(data as Wishlist)
        setWishlistCount((c) => c + 1)
        toast.success("行きたいリストに追加しました ♥")
      }
    }
    setLoading(false)
  }

  return (
    <div className="flex flex-col gap-1">
      <button
        onClick={toggle}
        disabled={loading}
        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium text-xs transition-colors disabled:opacity-50 ${
          wishlist
            ? "text-orange-600 border border-orange-300 bg-orange-50 hover:bg-orange-100"
            : "bg-white border border-gray-300 text-gray-700 hover:bg-gray-100 hover:border-gray-400 hover:shadow-sm"
        }`}
      >
        <span>{wishlist ? "♥" : "♡"}</span>
        <span>{loading ? "..." : "行きたい"}</span>
        {wishlistCount > 0 && (
          <span className={`text-xs font-normal ${wishlist ? "text-orange-500" : "text-gray-400"}`}>
            {wishlistCount}
          </span>
        )}
      </button>
      {errorMsg && <p className="text-xs text-red-500">{errorMsg}</p>}
    </div>
  )
}
