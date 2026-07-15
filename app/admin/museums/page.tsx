import { createClient } from "@/lib/supabase/server"
import { redirect } from "next/navigation"
import MuseumForm from "./MuseumForm"
import type { Metadata } from "next"

export const metadata: Metadata = { title: "美術館を登録する（管理）" }

export default async function AdminMuseumsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect("/login")

  const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
  if (profile?.role !== "admin") redirect("/")

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">美術館を登録する</h1>
      <MuseumForm />
    </div>
  )
}
