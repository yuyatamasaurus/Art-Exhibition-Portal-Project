"use server"

import { createClient } from "@/lib/supabase/server"
import type { ActionResult } from "@/lib/types/action-result"

interface CreateMuseumParams {
  name: string
  name_kana?: string | null
  prefecture: string
  city?: string | null
  address?: string | null
  url?: string | null
  phone?: string | null
  opening_hours?: string | null
  description?: string | null
  image_url?: string | null
  latitude: number
  longitude: number
}

export async function createMuseumAction(
  params: CreateMuseumParams
): Promise<ActionResult<{ museumId: string }>> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { success: false, error: "ログインが必要です" }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single()
  if (profile?.role !== "admin") return { success: false, error: "管理者権限が必要です" }

  const { data: museum, error: insertError } = await supabase
    .from("museums")
    .insert({
      name: params.name,
      name_kana: params.name_kana ?? null,
      prefecture: params.prefecture,
      city: params.city ?? null,
      address: params.address ?? null,
      url: params.url ?? null,
      phone: params.phone ?? null,
      opening_hours: params.opening_hours ?? null,
      description: params.description ?? null,
      image_url: params.image_url ?? null,
      latitude: params.latitude,
      longitude: params.longitude,
    })
    .select("id")
    .single()

  if (insertError || !museum) {
    return { success: false, error: insertError?.message ?? "美術館の登録に失敗しました" }
  }

  return { success: true, data: { museumId: museum.id } }
}
