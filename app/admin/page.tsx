import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import Link from "next/link"
import type { Metadata } from "next"

export const metadata: Metadata = { title: "管理メニュー" }

export default async function AdminPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
  if (profile?.role !== "admin") redirect("/")

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-2">管理メニュー</h1>
      <p className="text-sm text-gray-500 mb-8">展覧会・美術館データの登録を行います。</p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
        <Link
          href="/admin/exhibitions"
          className="block p-6 bg-white border border-gray-200 rounded-xl hover:shadow-md transition-shadow group"
        >
          <div className="text-2xl mb-3">🎨</div>
          <div className="font-bold text-gray-900 mb-1 group-hover:text-blue-600 transition-colors">
            展覧会を登録
          </div>
          <div className="text-sm text-gray-500">新しい展覧会の情報を追加する</div>
        </Link>
        <Link
          href="/admin/museums"
          className="block p-6 bg-white border border-gray-200 rounded-xl hover:shadow-md transition-shadow group"
        >
          <div className="text-2xl mb-3">🏛️</div>
          <div className="font-bold text-gray-900 mb-1 group-hover:text-blue-600 transition-colors">
            美術館を登録
          </div>
          <div className="text-sm text-gray-500">新しい美術館の情報を追加する</div>
        </Link>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Link
          href="/admin/editorial"
          className="block p-6 bg-white border border-gray-200 rounded-xl hover:shadow-md transition-shadow group"
        >
          <div className="text-2xl mb-3">✍️</div>
          <div className="font-bold text-gray-900 mb-1 group-hover:text-blue-600 transition-colors">
            編集部コメント管理
          </div>
          <div className="text-sm text-gray-500">AI解説文の生成・再生成を行う</div>
        </Link>
      </div>
    </div>
  )
}
