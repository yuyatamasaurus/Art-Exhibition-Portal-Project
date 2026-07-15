"use server"

import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"

export async function toggleMuseumFollowAction(
  museumId: string
): Promise<{ error?: string; following: boolean }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: "ログインが必要です", following: false }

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
    revalidatePath(`/museums/${museumId}`)
    revalidatePath("/mypage")
    revalidatePath("/")
    return { following: false }
  } else {
    await supabase
      .from("museum_follows" as never)
      .insert({ user_id: user.id, museum_id: museumId } as never)
    revalidatePath(`/museums/${museumId}`)
    revalidatePath("/mypage")
    revalidatePath("/")
    return { following: true }
  }
}
