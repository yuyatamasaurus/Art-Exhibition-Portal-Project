"use server"

import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"
import { isHoliday } from "@/lib/holidays"
import type { Review, Visit } from "@/types/database"

interface ReviewInput {
  body: string
  tags: string[]
  visit_time: string | null
  entry_wait: string | null
  comfort: string | null
}

// ── レビュー単体の編集（行った登録済みの状態で使う）──────────────────────────

export async function submitReviewAction(
  exhibitionId: string,
  input: ReviewInput
): Promise<{ reviews?: Review[]; error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return { error: "ログインが必要です" }

  const { error: dbError } = await supabase
    .from("reviews")
    .upsert(
      {
        user_id: user.id,
        exhibition_id: exhibitionId,
        body: input.body,
        tags: input.tags,
        visit_time: input.visit_time,
        entry_wait: input.entry_wait,
        comfort: input.comfort,
      },
      { onConflict: "user_id,exhibition_id" }
    )

  if (dbError) {
    console.error("[submitReviewAction] DB error:", dbError)
    return { error: dbError.message }
  }

  revalidatePath(`/exhibitions/${exhibitionId}`)

  return { reviews: await fetchReviews(supabase, exhibitionId) }
}

// ── 「行った」登録（visit + review を同時作成）────────────────────────────────

export async function registerVisitAction(
  exhibitionId: string,
  visitedDate: string,
  radioValues: { visit_time: string; entry_wait: string; comfort: string },
  review?: { tags: string[]; body: string }
): Promise<{ visit?: Visit; reviews?: Review[]; error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return { error: "ログインが必要です" }

  const { data: newVisit, error: visitError } = await supabase
    .from("visits")
    .insert({
      user_id: user.id,
      exhibition_id: exhibitionId,
      visited_date: visitedDate,
    })
    .select()
    .single()

  if (visitError || !newVisit) {
    console.error("[registerVisitAction] visit error:", visitError)
    return { error: visitError?.message ?? "登録に失敗しました" }
  }

  const { error: reviewError } = await supabase
    .from("reviews")
    .upsert(
      {
        user_id: user.id,
        exhibition_id: exhibitionId,
        body: review?.body ?? "",
        tags: review?.tags ?? [],
        visit_time: radioValues.visit_time,
        entry_wait: radioValues.entry_wait,
        comfort: radioValues.comfort,
        is_holiday: isHoliday(visitedDate),
      },
      { onConflict: "user_id,exhibition_id" }
    )

  if (reviewError) {
    console.error("[registerVisitAction] review error:", reviewError)
  }

  revalidatePath(`/exhibitions/${exhibitionId}`)

  return {
    visit: newVisit as Visit,
    reviews: await fetchReviews(supabase, exhibitionId),
  }
}

// ── 「行った」解除（visit + review を同時削除）────────────────────────────────

export async function deregisterVisitAction(
  exhibitionId: string,
  visitId: string
): Promise<{ reviews?: Review[]; error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return { error: "ログインが必要です" }

  await supabase
    .from("reviews")
    .delete()
    .eq("exhibition_id", exhibitionId)
    .eq("user_id", user.id)

  const { error } = await supabase.from("visits").delete().eq("id", visitId)
  if (error) {
    console.error("[deregisterVisitAction] error:", error)
    return { error: error.message }
  }

  revalidatePath(`/exhibitions/${exhibitionId}`)

  return { reviews: await fetchReviews(supabase, exhibitionId) }
}

// ── 共通：レビュー一覧取得（profiles を PostgREST JOIN で1クエリ取得）────────

async function fetchReviews(
  supabase: Awaited<ReturnType<typeof createClient>>,
  exhibitionId: string
): Promise<Review[]> {
  const { data } = await supabase
    .from("reviews")
    .select("*, profile:profiles(id, username, display_name)")
    .eq("exhibition_id", exhibitionId)
    .order("created_at", { ascending: false })

  return (data ?? []) as unknown as Review[]
}
