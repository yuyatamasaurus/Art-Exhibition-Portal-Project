"use client"

import { useState, useTransition } from "react"
import { createClient } from "@/lib/supabase/client"
import Link from "next/link"
import { PREFECTURES } from "@/lib/regions"

export default function RegisterPage() {
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const [registeredEmail, setRegisteredEmail] = useState("")
  const [isPending, startTransition] = useTransition()

  function handleRegister(formData: FormData) {
    const email = formData.get("email") as string
    const password = formData.get("password") as string
    const display_name = formData.get("display_name") as string
    const prefecture = (formData.get("prefecture") as string) || undefined
    const username = `user_${Math.random().toString(36).slice(2, 10)}`
    setError(null)

    startTransition(async () => {
      const supabase = createClient()
      const { error: signUpError } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
          data: { username, display_name, prefecture },
        },
      })

      if (signUpError) {
        setError(signUpError.message)
        return
      }

      setRegisteredEmail(email)
      setDone(true)
    })
  }

  if (done) {
    return (
      <div className="max-w-sm mx-auto px-4 py-16 text-center">
        <h1 className="text-2xl font-bold mb-4">確認メールを送信しました</h1>
        <p className="text-gray-600 text-sm">
          {registeredEmail} に確認メールを送りました。<br />
          メール内のリンクをクリックして登録を完了してください。
        </p>
      </div>
    )
  }

  return (
    <div className="max-w-sm mx-auto px-4 py-16">
      <h1 className="text-2xl font-bold text-center mb-8">新規登録</h1>
      <form action={handleRegister} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            ユーザー名 <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            name="display_name"
            required
            minLength={1}
            maxLength={30}
            placeholder="例: 田中 花子"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900"
          />
          <p className="text-xs text-gray-400 mt-1">口コミなどに表示される名前。漢字・仮名・英数字など1〜30文字</p>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            お住まいの都道府県
          </label>
          <select
            name="prefecture"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900 bg-white"
          >
            <option value="">選択しない</option>
            {PREFECTURES.map((pref) => (
              <option key={pref} value={pref}>{pref}</option>
            ))}
          </select>
          <p className="text-xs text-gray-400 mt-1">お近くの展示会表示に使用します（任意・後から変更可）</p>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            メールアドレス <span className="text-red-500">*</span>
          </label>
          <input
            type="email"
            name="email"
            required
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            パスワード <span className="text-red-500">*</span>
          </label>
          <input
            type="password"
            name="password"
            required
            minLength={8}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900"
          />
        </div>
        {error && <p className="text-sm text-red-600">{error}</p>}
        <button
          type="submit"
          disabled={isPending}
          className="w-full bg-gray-900 text-white py-2.5 rounded-lg font-medium text-sm hover:bg-gray-700 transition-colors disabled:opacity-50"
        >
          {isPending ? "登録中..." : "登録する"}
        </button>
      </form>
      <p className="text-center text-sm text-gray-600 mt-6">
        すでにアカウントをお持ちの方は{" "}
        <Link href="/login" className="text-blue-600 hover:underline">ログイン</Link>
      </p>
    </div>
  )
}
