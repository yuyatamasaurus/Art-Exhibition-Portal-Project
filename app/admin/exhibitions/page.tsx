import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import ExhibitionForm from "./ExhibitionForm"
import type { Metadata } from "next"

export const metadata: Metadata = { title: "展覧会を登録する（管理）" }

export default async function AdminExhibitionsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
  if (profile?.role !== "admin") redirect("/")

  const { data: museums } = await supabase
    .from("museums")
    .select("id, name, prefecture")
    .order("prefecture")
    .order("name")

  const { data: tags } = await supabase.from("tags").select("*").order("name")

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">展覧会を登録する</h1>
      <ExhibitionForm museums={museums ?? []} tags={tags ?? []} />
    </div>
  )
}
