"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { updateProfileAction, updateEmailAction, updateAvatarUrlAction } from "@/app/mypage/actions"
import { createClient } from "@/lib/supabase/client"
import { PREFECTURES } from "@/lib/regions"
import type { Profile } from "@/types/database"

function resizeImageToBlob(file: File, size: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    img.onload = () => {
      const canvas = document.createElement("canvas")
      canvas.width = size
      canvas.height = size
      const ctx = canvas.getContext("2d")
      if (!ctx) { reject(new Error("canvas error")); return }
      const min = Math.min(img.width, img.height)
      const sx = (img.width - min) / 2
      const sy = (img.height - min) / 2
      ctx.drawImage(img, sx, sy, min, min, 0, 0, size, size)
      URL.revokeObjectURL(url)
      canvas.toBlob((blob) => blob ? resolve(blob) : reject(new Error("blob error")), "image/jpeg", 0.85)
    }
    img.onerror = reject
    img.src = url
  })
}

export default function ProfileSection({
  profile,
  email,
}: {
  profile: Profile
  email: string
}) {
  const router = useRouter()
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false)
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false)
  const [profileMessage, setProfileMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)
  const [emailMessage, setEmailMessage] = useState<{ type: "success" | "error"; text: string } | null>(null)

  const [isProfilePending, startProfileTransition] = useTransition()
  const [isEmailPending, startEmailTransition] = useTransition()
  const [isLogoutPending, startLogoutTransition] = useTransition()
  const [avatarUrl, setAvatarUrl] = useState<string | null>(profile.avatar_url)
  const [avatarUploading, setAvatarUploading] = useState(false)
  const [avatarError, setAvatarError] = useState<string | null>(null)

  const initials = (profile.display_name ?? profile.username)[0]!.toUpperCase()

  async function handleAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith("image/")) {
      setAvatarError("画像ファイルを選択してください")
      return
    }
    setAvatarUploading(true)
    setAvatarError(null)
    try {
      const blob = await resizeImageToBlob(file, 200)
      const supabase = createClient()
      const path = `${profile.id}/${Date.now()}.jpg`
      const { error: uploadError } = await supabase.storage
        .from("avatars")
        .upload(path, blob, { upsert: true, contentType: "image/jpeg" })
      if (uploadError) throw uploadError
      const { data: { publicUrl } } = supabase.storage.from("avatars").getPublicUrl(path)
      const result = await updateAvatarUrlAction(publicUrl)
      if (result.error) throw new Error(result.error)
      setAvatarUrl(publicUrl)
      router.refresh()
    } catch {
      setAvatarError("アップロードに失敗しました。もう一度お試しください。")
    } finally {
      setAvatarUploading(false)
      e.target.value = ""
    }
  }

  function openProfileModal() {
    setProfileMessage(null)
    setEmailMessage(null)
    setIsProfileModalOpen(true)
  }

  function handleProfileSubmit(formData: FormData) {
    setProfileMessage(null)
    startProfileTransition(async () => {
      const result = await updateProfileAction(formData)
      if (result.error) {
        setProfileMessage({ type: "error", text: result.error })
      } else {
        setProfileMessage({ type: "success", text: "保存しました" })
        router.refresh()
      }
    })
  }

  function handleEmailSubmit(formData: FormData) {
    setEmailMessage(null)
    startEmailTransition(async () => {
      const result = await updateEmailAction(formData)
      if (result.error) {
        setEmailMessage({ type: "error", text: result.error })
      } else {
        setEmailMessage({
          type: "success",
          text: "確認メールを送信しました。リンクをクリックして変更を完了してください。",
        })
      }
    })
  }

  function handleLogout() {
    startLogoutTransition(async () => {
      const supabase = createClient()
      await supabase.auth.signOut()
      window.location.href = "/"
    })
  }

  return (
    <div className="mb-8">
      {/* プロフィールヘッダー */}
      <div className="flex items-start gap-4">
        <label className="relative w-14 h-14 rounded-full shrink-0 cursor-pointer group">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt="プロフィール画像"
              className="w-14 h-14 rounded-full object-cover"
            />
          ) : (
            <div className="w-14 h-14 rounded-full bg-canvas flex items-center justify-center text-2xl font-bold text-warm-gray">
              {initials}
            </div>
          )}
          <div className="absolute inset-0 rounded-full bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
            {avatarUploading ? (
              <span className="text-white text-xs">...</span>
            ) : (
              <span className="text-white text-xs">変更</span>
            )}
          </div>
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleAvatarChange}
            disabled={avatarUploading}
          />
        </label>
        <div className="flex-1 min-w-0">
          <h1 className="font-bold text-xl text-foreground">{profile.display_name ?? profile.username}</h1>
          {avatarError && <p className="text-xs text-red-500 mt-0.5">{avatarError}</p>}
          <p className="text-sm text-warm-muted">@{profile.username}</p>
          {profile.bio && (
            <p className="text-sm text-warm-gray mt-1 whitespace-pre-wrap">{profile.bio}</p>
          )}
        </div>
        <div className="flex flex-col gap-2 shrink-0">
          <button
            onClick={openProfileModal}
            className="text-sm text-warm-gray hover:text-foreground border border-warm-border rounded-md px-3 py-1.5 transition-colors w-full text-center"
          >
            プロフィール編集
          </button>
          <button
            onClick={() => setIsLogoutModalOpen(true)}
            className="text-sm bg-red-600 hover:bg-red-700 text-white rounded-md px-3 py-1.5 transition-colors w-full text-center"
          >
            ログアウト
          </button>
        </div>
      </div>

      {/* プロフィール編集モーダル */}
      {isProfileModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: "rgba(14,14,13,0.5)" }}
          onClick={(e) => { if (e.target === e.currentTarget) setIsProfileModalOpen(false) }}
        >
          <div className="bg-cream w-full max-w-md rounded-2xl flex flex-col shadow-2xl max-h-[90vh] overflow-y-auto">
            {/* ヘッダー */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-warm-border sticky top-0 bg-cream z-10">
              <h2 className="font-display font-bold text-base text-foreground">プロフィール編集</h2>
              <button
                onClick={() => setIsProfileModalOpen(false)}
                className="text-warm-muted hover:text-foreground transition-colors text-xl leading-none"
                aria-label="閉じる"
              >
                ×
              </button>
            </div>

            <div className="px-6 py-5 space-y-6">
              {/* 表示名・ID・都道府県・自己紹介 */}
              <form action={handleProfileSubmit} className="space-y-4">
                <p className="text-xs font-bold text-warm-muted uppercase tracking-widest">プロフィール</p>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">表示名</label>
                  <input
                    type="text"
                    name="display_name"
                    defaultValue={profile.display_name ?? ""}
                    maxLength={30}
                    placeholder="例: 田中 花子"
                    className="w-full border border-warm-border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-terracotta bg-white"
                  />
                  <p className="text-xs text-warm-muted mt-1">30文字以内</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">ユーザーID</label>
                  <input
                    type="text"
                    name="username"
                    defaultValue={profile.username}
                    minLength={3}
                    maxLength={30}
                    pattern="[a-zA-Z0-9_]+"
                    placeholder="例: art_lover_yui"
                    className="w-full border border-warm-border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-terracotta bg-white"
                  />
                  <p className="text-xs text-warm-muted mt-1">英数字・アンダースコアのみ、3〜30文字</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">お住まいの都道府県</label>
                  <select
                    name="prefecture"
                    defaultValue={profile.prefecture ?? ""}
                    className="w-full border border-warm-border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-terracotta bg-white"
                  >
                    <option value="">選択しない</option>
                    {PREFECTURES.map((pref) => (
                      <option key={pref} value={pref}>{pref}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-foreground mb-1.5">自己紹介</label>
                  <textarea
                    name="bio"
                    defaultValue={profile.bio ?? ""}
                    maxLength={200}
                    rows={3}
                    placeholder="美術館・展覧会への想いを書いてみてください"
                    className="w-full border border-warm-border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-terracotta resize-none bg-white"
                  />
                  <p className="text-xs text-warm-muted mt-1">200文字以内</p>
                </div>
                {profileMessage && (
                  <p className={`text-sm ${profileMessage.type === "error" ? "text-red-600" : "text-green-600"}`}>
                    {profileMessage.text}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={isProfilePending}
                  className="w-full bg-terracotta hover:bg-terracotta-hover text-white py-2.5 rounded-lg text-sm font-medium disabled:opacity-50 transition-colors"
                >
                  {isProfilePending ? "保存中..." : "保存する"}
                </button>
              </form>

              <hr className="border-warm-border" />

              {/* メールアドレス変更 */}
              <form action={handleEmailSubmit} className="space-y-4 pb-1">
                <p className="text-xs font-bold text-warm-muted uppercase tracking-widest">メールアドレス変更</p>
                <p className="text-xs text-warm-muted">現在: {email}</p>
                <input
                  type="email"
                  name="email"
                  placeholder="新しいメールアドレス"
                  required
                  className="w-full border border-warm-border rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-terracotta bg-white"
                />
                {emailMessage && (
                  <p className={`text-sm ${emailMessage.type === "error" ? "text-red-600" : "text-green-600"}`}>
                    {emailMessage.text}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={isEmailPending}
                  className="w-full bg-terracotta hover:bg-terracotta-hover text-white py-2.5 rounded-lg text-sm font-medium disabled:opacity-50 transition-colors"
                >
                  {isEmailPending ? "送信中..." : "確認メールを送信"}
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* ログアウト確認モーダル */}
      {isLogoutModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          style={{ background: "rgba(14,14,13,0.5)" }}
          onClick={(e) => { if (e.target === e.currentTarget) setIsLogoutModalOpen(false) }}
        >
          <div className="bg-cream w-full max-w-sm rounded-2xl shadow-2xl p-6">
            <h2 className="font-display font-bold text-base text-foreground mb-2">ログアウト</h2>
            <p className="text-sm text-warm-gray mb-6">本当にログアウトしてよろしいですか？</p>
            <div className="flex gap-3">
              <button
                onClick={() => setIsLogoutModalOpen(false)}
                className="flex-1 border border-warm-border text-warm-gray hover:text-foreground rounded-lg py-2.5 text-sm font-medium transition-colors"
              >
                戻る
              </button>
              <button
                onClick={handleLogout}
                disabled={isLogoutPending}
                className="flex-1 bg-red-600 hover:bg-red-700 text-white rounded-lg py-2.5 text-sm font-medium disabled:opacity-50 transition-colors"
              >
                {isLogoutPending ? "処理中..." : "OK"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
