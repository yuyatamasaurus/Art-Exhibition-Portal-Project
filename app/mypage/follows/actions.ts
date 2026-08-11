"use server"

import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"

export async function unfollowMuseumAction(museumId: string): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: "ログインが必要です" }

  const { data: existing } = await supabase
    .from("museum_follows" as never)
    .select("id")
    .eq("user_id", user.id)
    .eq("museum_id", museumId)
    .maybeSingle() as { data: { id: string } | null }

  if (existing) {
    await supabase
      .from("museum_follows" as never)
      .delete()
      .eq("id", existing.id)
    revalidatePath("/mypage/follows")
    revalidatePath("/mypage")
    revalidatePath(`/museums/${museumId}`)
  }

  return {}
}
