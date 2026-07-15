import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import Link from "next/link"
import type { Metadata } from "next"
import GenerateButton from "./GenerateButton"
import type { AiEditorial } from "@/types/database"

export const metadata: Metadata = { title: "編集部コメント管理" }

export default async function EditorialAdminPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
  if (profile?.role !== "admin") redirect("/")

  const today = new Date().toISOString().split("T")[0]

  // 終了済みを除く展覧会を一覧取得（ai_editorial の有無で並び替え）
  const { data: exhibitions } = await supabase
    .from("exhibitions")
    .select("id, title, start_date, end_date, ai_editorial, ai_editorial_updated_at, museum:museums(name)")
    .gte("end_date", today)
    .order("start_date", { ascending: true })

  type Row = {
    id: string
    title: string
    start_date: string
    end_date: string
    ai_editorial: AiEditorial | null
    ai_editorial_updated_at: string | null
    museum: { name: string } | null
  }

  const rows = (exhibitions ?? []) as unknown as Row[]
  const withoutEditorial = rows.filter((r) => !r.ai_editorial)
  const withEditorial = rows.filter((r) => r.ai_editorial)

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <div className="flex items-center gap-4 mb-2">
        <Link href="/admin" className="text-sm text-gray-500 hover:underline">← 管理メニュー</Link>
      </div>
      <h1 className="text-2xl font-bold mb-1">編集部コメント管理</h1>
      <p className="text-sm text-gray-500 mb-8">
        TavilyでWeb検索 → Claude で解説文を生成してDBに保存します。
        生成には10〜20秒かかります。
      </p>

      {/* 未生成 */}
      <section className="mb-10">
        <h2 className="font-bold text-base mb-4 flex items-center gap-2">
          未生成
          <span className="text-xs font-normal text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">
            {withoutEditorial.length}件
          </span>
        </h2>
        {withoutEditorial.length === 0 ? (
          <p className="text-sm text-gray-400">すべて生成済みです</p>
        ) : (
          <div className="divide-y divide-gray-100 border border-gray-200 rounded-xl overflow-hidden">
            {withoutEditorial.map((ex) => (
              <div key={ex.id} className="p-4 bg-white">
                <div className="flex items-start justify-between gap-4 mb-2">
                  <div>
                    <Link
                      href={`/exhibitions/${ex.id}`}
                      target="_blank"
                      className="font-medium text-sm hover:underline text-gray-900"
                    >
                      {ex.title}
                    </Link>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {ex.museum?.name} · {ex.start_date} ～ {ex.end_date}
                    </p>
                  </div>
                </div>
                <GenerateButton
                  exhibitionId={ex.id}
                  hasEditorial={false}
                  updatedAt={null}
                />
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 生成済み */}
      {withEditorial.length > 0 && (
        <section>
          <h2 className="font-bold text-base mb-4 flex items-center gap-2">
            生成済み
            <span className="text-xs font-normal text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">
              {withEditorial.length}件
            </span>
          </h2>
          <div className="divide-y divide-gray-100 border border-gray-200 rounded-xl overflow-hidden">
            {withEditorial.map((ex) => (
              <div key={ex.id} className="p-4 bg-white">
                <div className="flex items-start justify-between gap-4 mb-2">
                  <div>
                    <Link
                      href={`/exhibitions/${ex.id}`}
                      target="_blank"
                      className="font-medium text-sm hover:underline text-gray-900"
                    >
                      {ex.title}
                    </Link>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {ex.museum?.name} · {ex.start_date} ～ {ex.end_date}
                    </p>
                  </div>
                </div>
                <GenerateButton
                  exhibitionId={ex.id}
                  hasEditorial={true}
                  updatedAt={ex.ai_editorial_updated_at}
                />
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
