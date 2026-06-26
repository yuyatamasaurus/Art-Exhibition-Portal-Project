"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase/client"
import { updateUsernameAction, updateEmailAction } from "@/app/mypage/actions"
import type { Profile } from "@/types/database"

type OpenSection = "username" | "email" | null

interface Message {
  section: OpenSection
  type: "success" | "error"
  text: string
}

export default function AccountSettings({
  profile,
  email,
}: {
  profile: Profile
  email: string
}) {
  const router = useRouter()
  const [openSection, setOpenSection] = useState<OpenSection>(null)
  const [message, setMessage] = useState<Message | null>(null)
  const [isPending, startTransition] = useTransition()

  function toggleSection(section: OpenSection) {
    setOpenSection(prev => (prev === section ? null : section))
    setMessage(null)
  }

  function handleUsernameSubmit(formData: FormData) {
    setMessage(null)
    startTransition(async () => {
      const result = await updateUsernameAction(formData)
      if (result.error) {
        setMessage({ section: "username", type: "error", text: result.error })
      } else {
        setMessage({ section: "username", type: "success", text: "ユーザー名を変更しました" })
        setOpenSection(null)
        router.refresh()
      }
    })
  }

  function handleEmailSubmit(formData: FormData) {
    setMessage(null)
    startTransition(async () => {
      const result = await updateEmailAction(formData)
      if (result.error) {
        setMessage({ section: "email", type: "error", text: result.error })
      } else {
        setMessage({
          section: "email",
          type: "success",
          text: "確認メールを送信しました。新しいメールアドレスのリンクをクリックして変更を完了してください。",
        })
        setOpenSection(null)
      }
    })
  }

  function handleLogout() {
    startTransition(async () => {
      const supabase = createClient()
      await supabase.auth.signOut()
      window.location.href = "/"
    })
  }

  return (
    <section className="mb-10">
      <h2 className="font-bold text-lg mb-4">アカウント設定</h2>

      {message && openSection === null && (
        <p className={`text-sm mb-3 px-1 ${message.type === "error" ? "text-red-600" : "text-green-600"}`}>
          {message.text}
        </p>
      )}

      <div className="bg-white border border-gray-200 rounded-xl divide-y divide-gray-100">
        {/* ユーザー名変更 */}
        <div>
          <button
            onClick={() => toggleSection("username")}
            className="w-full flex items-center justify-between px-4 py-3.5 text-left hover:bg-gray-50 transition-colors"
          >
            <div>
              <p className="text-sm font-medium">ユーザー名</p>
              <p className="text-xs text-gray-500 mt-0.5">@{profile.username}</p>
            </div>
            <span className="text-xs text-gray-400 ml-2">{openSection === "username" ? "▲" : "▶"}</span>
          </button>
          {openSection === "username" && (
            <form action={handleUsernameSubmit} className="px-4 pb-4 space-y-2">
              <input
                type="text"
                name="username"
                defaultValue={profile.username}
                pattern="[a-zA-Z0-9_]+"
                minLength={3}
                maxLength={30}
                required
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900"
              />
              <p className="text-xs text-gray-400">英数字・アンダースコアのみ、3〜30文字</p>
              {message?.section === "username" && (
                <p className={`text-sm ${message.type === "error" ? "text-red-600" : "text-green-600"}`}>
                  {message.text}
                </p>
              )}
              <button
                type="submit"
                disabled={isPending}
                className="bg-gray-900 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-700 disabled:opacity-50 transition-colors"
              >
                {isPending ? "変更中..." : "変更する"}
              </button>
            </form>
          )}
        </div>

        {/* メールアドレス変更 */}
        <div>
          <button
            onClick={() => toggleSection("email")}
            className="w-full flex items-center justify-between px-4 py-3.5 text-left hover:bg-gray-50 transition-colors"
          >
            <div>
              <p className="text-sm font-medium">メールアドレス</p>
              <p className="text-xs text-gray-500 mt-0.5">{email}</p>
            </div>
            <span className="text-xs text-gray-400 ml-2">{openSection === "email" ? "▲" : "▶"}</span>
          </button>
          {openSection === "email" && (
            <form action={handleEmailSubmit} className="px-4 pb-4 space-y-2">
              <input
                type="email"
                name="email"
                placeholder="新しいメールアドレス"
                required
                className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900"
              />
              <p className="text-xs text-gray-400">変更確認のメールを送信します</p>
              {message?.section === "email" && (
                <p className={`text-sm ${message.type === "error" ? "text-red-600" : "text-green-600"}`}>
                  {message.text}
                </p>
              )}
              <button
                type="submit"
                disabled={isPending}
                className="bg-gray-900 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-gray-700 disabled:opacity-50 transition-colors"
              >
                {isPending ? "送信中..." : "確認メールを送信"}
              </button>
            </form>
          )}
        </div>

        {/* ログアウト */}
        <div className="px-4 py-3.5">
          <button
            onClick={handleLogout}
            disabled={isPending}
            className="text-sm text-red-600 hover:text-red-800 font-medium disabled:opacity-50 transition-colors"
          >
            {isPending ? "処理中..." : "ログアウト"}
          </button>
        </div>
      </div>
    </section>
  )
}
