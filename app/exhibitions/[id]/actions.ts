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
}

interface ReviewData {
  favorite: string
  body: string
  body_public: boolean
  tags: string[]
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
      },
      { onConflict: "user_id,exhibition_id" }
    )

  if (dbError) {
    console.error("[submitReviewAction] DB error:", dbError)
    return { error: dbError.message }
  }

  revalidatePath(`/exhibitions/${exhibitionId}`)
  revalidatePath("/mypage")

  return { reviews: await fetchReviews(supabase, exhibitionId) }
}

// ── 「行った」登録（visit + review を同時作成）────────────────────────────────

export async function registerVisitAction(
  exhibitionId: string,
  visitedDate: string,
  radioValues: { visit_time: string; entry_wait: string },
  reviewData: ReviewData
): Promise<{ visit?: Visit; reviews?: Review[]; error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return { error: "ログインが必要です" }

  const today = new Date().toISOString().split("T")[0]
  const { data: exhibition } = await supabase
    .from("exhibitions")
    .select("start_date")
    .eq("id", exhibitionId)
    .single()
  if (exhibition && exhibition.start_date > today) {
    return { error: "この展覧会はまだ始まっていません" }
  }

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
        favorite: reviewData.favorite || null,
        body: reviewData.body,
        body_public: reviewData.body_public,
        tags: reviewData.tags,
        visit_time: radioValues.visit_time,
        entry_wait: radioValues.entry_wait,
        is_holiday: isHoliday(visitedDate),
      },
      { onConflict: "user_id,exhibition_id" }
    )

  if (reviewError) {
    console.error("[registerVisitAction] review error:", reviewError)
  }

  revalidatePath(`/exhibitions/${exhibitionId}`)
  revalidatePath("/mypage")

  return {
    visit: newVisit as Visit,
    reviews: await fetchReviews(supabase, exhibitionId),
  }
}

// ── 「行った」記録の更新（日付・ラジオ値・口コミ）───────────────────────────

export async function updateVisitAction(
  visitId: string,
  exhibitionId: string,
  visitedDate: string,
  radioValues: { visit_time: string; entry_wait: string },
  reviewData: ReviewData
): Promise<{ visit?: Visit; reviews?: Review[]; error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return { error: "ログインが必要です" }

  const { data: updatedVisit, error: visitError } = await supabase
    .from("visits")
    .update({ visited_date: visitedDate })
    .eq("id", visitId)
    .eq("user_id", user.id)
    .select()
    .single()

  if (visitError || !updatedVisit) {
    console.error("[updateVisitAction] visit error:", visitError)
    return { error: visitError?.message ?? "更新に失敗しました" }
  }

  const { error: reviewError } = await supabase
    .from("reviews")
    .upsert(
      {
        user_id: user.id,
        exhibition_id: exhibitionId,
        favorite: reviewData.favorite || null,
        body: reviewData.body,
        body_public: reviewData.body_public,
        tags: reviewData.tags,
        visit_time: radioValues.visit_time,
        entry_wait: radioValues.entry_wait,
        is_holiday: isHoliday(visitedDate),
      },
      { onConflict: "user_id,exhibition_id" }
    )

  if (reviewError) {
    console.error("[updateVisitAction] review error:", reviewError)
  }

  revalidatePath(`/exhibitions/${exhibitionId}`)
  revalidatePath("/mypage")

  return {
    visit: updatedVisit as Visit,
    reviews: await fetchReviews(supabase, exhibitionId),
  }
}

// ── 口コミのみ削除（訪問記録は残す）────────────────────────────────────────────

export async function deleteReviewAction(
  exhibitionId: string
): Promise<{ reviews?: Review[]; error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return { error: "ログインが必要です" }

  const { error: dbError } = await supabase
    .from("reviews")
    .delete()
    .eq("user_id", user.id)
    .eq("exhibition_id", exhibitionId)

  if (dbError) {
    console.error("[deleteReviewAction] DB error:", dbError)
    return { error: dbError.message }
  }

  revalidatePath(`/exhibitions/${exhibitionId}`)
  revalidatePath("/mypage")

  return { reviews: await fetchReviews(supabase, exhibitionId) }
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
  revalidatePath("/mypage")

  return { reviews: await fetchReviews(supabase, exhibitionId) }
}

// ── 共通：レビュー一覧取得（profiles と liked_by_me をマージ）─────────────────
// PostgREST FK join (profile:profiles(...)) はこのプロジェクトでは非対応のため手動マージ

async function fetchReviews(
  supabase: Awaited<ReturnType<typeof createClient>>,
  exhibitionId: string
): Promise<Review[]> {
  const { data: { user } } = await supabase.auth.getUser()

  const { data } = await supabase
    .from("reviews")
    .select("*")
    .eq("exhibition_id", exhibitionId)
    .order("created_at", { ascending: false })

  const rows = (data ?? []) as unknown as (Review & { user_id: string; id: string })[]
  if (rows.length === 0) return []

  const userIds = [...new Set(rows.map((r) => r.user_id))]
  const { data: profiles } = await supabase
    .from("profiles")
    .select("id, username, display_name")
    .in("id", userIds)
  const profileMap = Object.fromEntries((profiles ?? []).map((p) => [p.id, p]))

  const rowsWithProfile = rows.map((r) => ({ ...r, profile: profileMap[r.user_id] ?? null }))

  if (!user) return rowsWithProfile as unknown as Review[]

  const reviewIds = rows.map((r) => r.id)
  const { data: likes } = await supabase
    .from("review_likes")
    .select("review_id")
    .eq("user_id", user.id)
    .in("review_id", reviewIds)

  const likedSet = new Set((likes ?? []).map((l) => l.review_id as string))
  return rowsWithProfile.map((r) => ({ ...r, liked_by_me: likedSet.has(r.id) })) as unknown as Review[]
}
