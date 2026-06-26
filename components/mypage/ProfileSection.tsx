"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { updateProfileAction } from "@/app/mypage/actions"
import type { Profile } from "@/types/database"

export default function ProfileSection({ profile }: { profile: Profile }) {
  const router = useRouter()
  const [isEditing, setIsEditing] = useState(false)
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)
  const [isPending, startTransition] = useTransition()

  const initials = (profile.display_name ?? profile.username)[0]!.toUpperCase()

  function handleSubmit(formData: FormData) {
    setMessage(null)
    startTransition(async () => {
      const result = await updateProfileAction(formData)
      if (result.error) {
        setMessage({ type: "error", text: result.error })
      } else {
        setMessage({ type: "success", text: "保存しました" })
        setIsEditing(false)
        router.refresh()
      }
    })
  }

  return (
    <div className="mb-8">
      <div className="flex items-start gap-4 mb-4">
        <div className="w-14 h-14 rounded-full bg-gray-200 flex items-center justify-center text-2xl font-bold text-gray-500 shrink-0">
          {initials}
        </div>
        <div className="flex-1 min-w-0">
          <h1 className="font-bold text-xl">{profile.display_name ?? profile.username}</h1>
          <p className="text-sm text-gray-500">@{profile.username}</p>
          {profile.bio && <p className="text-sm text-gray-700 mt-1 whitespace-pre-wrap">{profile.bio}</p>}
        </div>
        <button
          onClick={() => { setIsEditing(!isEditing); setMessage(null) }}
          className="text-sm text-gray-500 hover:text-gray-900 border border-gray-300 rounded-md px-3 py-1.5 transition-colors shrink-0"
        >
          {isEditing ? "キャンセル" : "プロフィール編集"}
        </button>
      </div>

      {isEditing && (
        <form action={handleSubmit} className="bg-gray-50 rounded-xl p-4 space-y-3 border border-gray-200">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              表示名
            </label>
            <input
              type="text"
              name="display_name"
              defaultValue={profile.display_name ?? ""}
              maxLength={30}
              placeholder="例: 田中 花子"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900"
            />
            <p className="text-xs text-gray-400 mt-1">口コミなどに表示される名前（30文字以内）</p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              自己紹介
            </label>
            <textarea
              name="bio"
              defaultValue={profile.bio ?? ""}
              maxLength={200}
              rows={3}
              placeholder="美術館・展覧会への想いを書いてみてください"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900 resize-none"
            />
            <p className="text-xs text-gray-400 mt-1">200文字以内</p>
          </div>
          {message && (
            <p className={`text-sm ${message.type === "error" ? "text-red-600" : "text-green-600"}`}>
              {message.text}
            </p>
          )}
          <button
            type="submit"
            disabled={isPending}
            className="bg-gray-900 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-700 disabled:opacity-50 transition-colors"
          >
            {isPending ? "保存中..." : "保存する"}
          </button>
        </form>
      )}
    </div>
  )
}
