"use server"

import { createClient } from "@/lib/supabase/server"

export async function toggleLikeAction(
  reviewId: string
): Promise<{ liked: boolean; likes_count: number; error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) return { liked: false, likes_count: 0, error: "ログインが必要です" }

  const { data: existing } = await supabase
    .from("review_likes")
    .select("id")
    .eq("user_id", user.id)
    .eq("review_id", reviewId)
    .maybeSingle()

  if (existing) {
    await supabase.from("review_likes").delete().eq("id", existing.id)
  } else {
    await supabase.from("review_likes").insert({ user_id: user.id, review_id: reviewId })
  }

  const { data: review } = await supabase
    .from("reviews")
    .select("likes_count")
    .eq("id", reviewId)
    .single()

  return {
    liked: !existing,
    likes_count: review?.likes_count ?? 0,
  }
}
