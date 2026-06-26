"use server"

import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"

export async function updateProfileAction(
  formData: FormData
): Promise<{ error?: string; success?: boolean }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: "ログインが必要です" }

  const display_name = (formData.get("display_name") as string).trim()
  const bio = (formData.get("bio") as string).trim()

  const { error } = await supabase
    .from("profiles")
    .update({ display_name: display_name || null, bio: bio || null })
    .eq("id", user.id)

  if (error) return { error: error.message }
  revalidatePath("/mypage")
  return { success: true }
}

export async function updateUsernameAction(
  formData: FormData
): Promise<{ error?: string; success?: boolean }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: "ログインが必要です" }

  const username = (formData.get("username") as string).trim()
  if (!/^[a-zA-Z0-9_]{3,30}$/.test(username)) {
    return { error: "英数字・アンダースコアのみ、3〜30文字で入力してください" }
  }

  const { error } = await supabase
    .from("profiles")
    .update({ username })
    .eq("id", user.id)

  if (error) {
    if (error.code === "23505") return { error: "そのユーザー名は既に使われています" }
    return { error: error.message }
  }
  revalidatePath("/mypage")
  return { success: true }
}

export async function updateEmailAction(
  formData: FormData
): Promise<{ error?: string; success?: boolean }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: "ログインが必要です" }

  const email = (formData.get("email") as string).trim()
  const { error } = await supabase.auth.updateUser({ email })
  if (error) return { error: error.message }
  return { success: true }
}
