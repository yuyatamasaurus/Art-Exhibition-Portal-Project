"use server"

import { createClient } from "@/lib/supabase/server"
import type { ActionResult } from "@/lib/types/action-result"

interface CreateExhibitionParams {
  museum_id: string
  title: string
  title_sub?: string | null
  description?: string | null
  start_date: string
  end_date: string
  admission_info?: string | null
  admission_fee_adult?: number | null
  official_url?: string | null
  poster_image_url?: string | null
  tag_ids: string[]
}

export async function createExhibitionAction(
  params: CreateExhibitionParams
): Promise<ActionResult<{ exhibitionId: string }>> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { success: false, error: "ログインが必要です" }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single()
  if (profile?.role !== "admin") return { success: false, error: "管理者権限が必要です" }

  const { data: exhibition, error: insertError } = await supabase
    .from("exhibitions")
    .insert({
      museum_id: params.museum_id,
      title: params.title,
      title_sub: params.title_sub ?? null,
      description: params.description ?? null,
      start_date: params.start_date,
      end_date: params.end_date,
      admission_info: params.admission_info ?? null,
      admission_fee_adult: params.admission_fee_adult ?? null,
      official_url: params.official_url ?? null,
      poster_image_url: params.poster_image_url ?? null,
    })
    .select("id")
    .single()

  if (insertError || !exhibition) {
    return { success: false, error: insertError?.message ?? "展覧会の登録に失敗しました" }
  }

  if (params.tag_ids.length > 0) {
    const { error: tagError } = await supabase.from("exhibition_tags").insert(
      params.tag_ids.map((tag_id) => ({ exhibition_id: exhibition.id, tag_id }))
    )
    if (tagError) {
      return { success: false, error: "タグの登録に失敗しました: " + tagError.message }
    }
  }

  return { success: true, data: { exhibitionId: exhibition.id } }
}
