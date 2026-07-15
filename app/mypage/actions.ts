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
  const newUsername = (formData.get("username") as string | null)?.trim() ?? ""
  const prefecture = (formData.get("prefecture") as string | null)?.trim() || null

  const updateData: Record<string, string | null> = {
    display_name: display_name || null,
    bio: bio || null,
    prefecture,
  }

  if (newUsername) {
    if (!/^[a-zA-Z0-9_]{3,30}$/.test(newUsername)) {
      return { error: "IDは英数字・アンダースコアのみ、3〜30文字で入力してください" }
    }
    const { data: existing } = await supabase
      .from("profiles")
      .select("id")
      .eq("username", newUsername)
      .neq("id", user.id)
      .maybeSingle()
    if (existing) return { error: "このIDはすでに使用されています" }
    updateData.username = newUsername
  }

  const { error } = await supabase
    .from("profiles")
    .update(updateData)
    .eq("id", user.id)

  if (error) return { error: error.message }
  revalidatePath("/mypage")
  return { success: true }
}

export async function updateAvatarUrlAction(
  avatarUrl: string
): Promise<{ error?: string }> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: "ログインが必要です" }

  const { error } = await supabase
    .from("profiles")
    .update({ avatar_url: avatarUrl })
    .eq("id", user.id)

  if (error) return { error: error.message }
  revalidatePath("/mypage")
  return {}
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
