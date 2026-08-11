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

  // Google Places の写真URL（lh3.googleusercontent.com）は有効期限があるため
  // Supabase ストレージに転送保存して永続URLに差し替える
  if (params.image_url?.startsWith("https://lh3.googleusercontent.com/")) {
    const permanentUrl = await uploadGooglePhotoToStorage(supabase, params.image_url, museum.id)
    if (permanentUrl) {
      await supabase.from("museums").update({ image_url: permanentUrl }).eq("id", museum.id)
    }
  }

  return { success: true, data: { museumId: museum.id } }
}

/**
 * Google Places の写真URLをダウンロードし、Supabase ストレージに保存して永続URLを返す。
 * 失敗した場合は null を返す（元のURLをそのまま使う）。
 */
async function uploadGooglePhotoToStorage(
  supabase: Awaited<ReturnType<typeof createClient>>,
  googleUrl: string,
  museumId: string
): Promise<string | null> {
  try {
    const res = await fetch(googleUrl)
    if (!res.ok) {
      console.error(`[uploadGooglePhotoToStorage] fetch failed: ${res.status}`)
      return null
    }

    const arrayBuffer = await res.arrayBuffer()
    const contentType = res.headers.get("Content-Type") ?? "image/jpeg"
    const ext = contentType.includes("png") ? "png" : "jpg"
    const storagePath = `museums/${museumId}.${ext}`

    const { error: uploadError } = await supabase.storage
      .from("exhibition-images")
      .upload(storagePath, arrayBuffer, { contentType, upsert: true })

    if (uploadError) {
      console.error("[uploadGooglePhotoToStorage] upload error:", uploadError)
      return null
    }

    const { data: { publicUrl } } = supabase.storage
      .from("exhibition-images")
      .getPublicUrl(storagePath)

    return publicUrl
  } catch (err) {
    console.error("[uploadGooglePhotoToStorage] unexpected error:", err)
    return null
  }
}
