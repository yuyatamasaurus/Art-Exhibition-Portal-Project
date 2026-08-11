"use server"

import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"

async function getAdminUser() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { supabase: null, user: null, error: "ログインが必要です" }

  const { data: profile } = await supabase
    .from("profiles").select("role").eq("id", user.id).single()
  if (profile?.role !== "admin") return { supabase: null, user: null, error: "管理者権限が必要です" }

  return { supabase, user, error: null }
}

export async function approveCandidateAction(candidateId: string): Promise<{ error?: string }> {
  const { supabase, user, error: authError } = await getAdminUser()
  if (authError || !supabase || !user) return { error: authError ?? "認証エラー" }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const db = supabase as any

  const { data: c, error: fetchError } = await db
    .from("exhibition_candidates")
    .select("*")
    .eq("id", candidateId)
    .eq("status", "pending")
    .single()

  if (fetchError || !c) return { error: "候補が見つかりません" }

  if (!c.start_date || !c.end_date) {
    return {
      error:
        "会期（開始日・終了日）が不明のため承認できません。公式ページを確認し、手動で登録してください。",
    }
  }

  const { data: exhibition, error: insertError } = await supabase
    .from("exhibitions")
    .insert({
      museum_id:        c.museum_id,
      title:            c.title,
      title_sub:        c.title_sub ?? null,
      description:      c.description ?? null,
      start_date:       c.start_date,
      end_date:         c.end_date,
      admission_info:   c.admission_info ?? null,
      official_url:     c.official_url ?? null,
      poster_image_url: c.poster_image_url ?? null,
    })
    .select("id")
    .single()

  if (insertError || !exhibition) {
    return { error: insertError?.message ?? "展覧会の登録に失敗しました" }
  }

  await db.from("exhibition_candidates").update({
    status:      "approved",
    reviewed_at: new Date().toISOString(),
    reviewed_by: user.id,
  }).eq("id", candidateId)

  revalidatePath("/admin/exhibitions/candidates")
  return {}
}

export async function rejectCandidateAction(candidateId: string): Promise<{ error?: string }> {
  const { supabase, user, error: authError } = await getAdminUser()
  if (authError || !supabase || !user) return { error: authError ?? "認証エラー" }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { error } = await (supabase as any)
    .from("exhibition_candidates")
    .update({
      status:      "rejected",
      reviewed_at: new Date().toISOString(),
      reviewed_by: user.id,
    })
    .eq("id", candidateId)

  if (error) return { error: error.message }

  revalidatePath("/admin/exhibitions/candidates")
  return {}
}
