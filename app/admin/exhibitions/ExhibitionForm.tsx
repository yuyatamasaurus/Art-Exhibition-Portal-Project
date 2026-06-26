"use client"

import { useState, useEffect } from "react"
import { createClient } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"
import type { Museum, Tag } from "@/types/database"

type ImageMode = "url" | "upload"

interface Props {
  museums: Pick<Museum, "id" | "name" | "prefecture">[]
  tags: Tag[]
}

export default function ExhibitionForm({ museums, tags }: Props) {
  const router = useRouter()
  const [form, setForm] = useState({
    museum_id: "",
    title: "",
    title_sub: "",
    description: "",
    start_date: "",
    end_date: "",
    admission_info: "",
    admission_fee_adult: "",
    official_url: "",
    poster_image_url: "",
  })
  const [selectedTags, setSelectedTags] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  const [imageMode, setImageMode] = useState<ImageMode>("url")
  const [uploadFile, setUploadFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)

  // OGP自動入力
  const [ogpUrl, setOgpUrl] = useState("")
  const [ogpLoading, setOgpLoading] = useState(false)
  const [ogpMessage, setOgpMessage] = useState<{ type: "error" | "success"; text: string } | null>(null)

  useEffect(() => {
    return () => {
      if (previewUrl?.startsWith("blob:")) URL.revokeObjectURL(previewUrl)
    }
  }, [previewUrl])

  function setField(key: string, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  function toggleTag(tagId: string) {
    setSelectedTags((prev) =>
      prev.includes(tagId) ? prev.filter((t) => t !== tagId) : [...prev, tagId]
    )
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null
    if (previewUrl?.startsWith("blob:")) URL.revokeObjectURL(previewUrl)
    setUploadFile(file)
    setPreviewUrl(file ? URL.createObjectURL(file) : null)
  }

  function switchMode(mode: ImageMode) {
    setImageMode(mode)
    if (mode === "url") {
      if (previewUrl?.startsWith("blob:")) URL.revokeObjectURL(previewUrl)
      setUploadFile(null)
      setPreviewUrl(null)
    }
  }

  async function fetchFromOgp() {
    if (!ogpUrl) return
    setOgpLoading(true)
    setOgpMessage(null)
    try {
      const res = await fetch(`/api/ogp?url=${encodeURIComponent(ogpUrl)}`)
      const data = await res.json()
      if (!res.ok || data.error) {
        setOgpMessage({ type: "error", text: data.error ?? "情報の取得に失敗しました" })
        return
      }
      setForm((prev) => ({
        ...prev,
        title: data.title ?? prev.title,
        description: data.description ?? prev.description,
        official_url: ogpUrl,
        start_date: data.startDate ?? prev.start_date,
        end_date: data.endDate ?? prev.end_date,
        poster_image_url: data.image ?? prev.poster_image_url,
      }))
      if (data.image) setImageMode("url")

      const filled = [data.title, data.description, data.image, data.startDate, data.endDate]
        .filter(Boolean).length
      setOgpMessage({
        type: "success",
        text: `${filled}項目を自動入力しました。内容を確認のうえ、不足している項目を追記してください。`,
      })
    } catch {
      setOgpMessage({ type: "error", text: "ネットワークエラーが発生しました" })
    } finally {
      setOgpLoading(false)
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const supabase = createClient()

    let posterImageUrl: string | null = form.poster_image_url || null

    if (imageMode === "upload" && uploadFile) {
      const ext = uploadFile.name.split(".").pop() ?? "jpg"
      const fileName = `${Date.now()}_${Math.random().toString(36).slice(2)}.${ext}`
      const { error: uploadError } = await supabase.storage
        .from("exhibition-images")
        .upload(fileName, uploadFile, { upsert: false })

      if (uploadError) {
        setError("画像のアップロードに失敗しました: " + uploadError.message)
        setLoading(false)
        return
      }

      const { data: { publicUrl } } = supabase.storage
        .from("exhibition-images")
        .getPublicUrl(fileName)
      posterImageUrl = publicUrl
    }

    const { data: exhibition, error: insertError } = await supabase
      .from("exhibitions")
      .insert({
        museum_id: form.museum_id,
        title: form.title,
        title_sub: form.title_sub || null,
        description: form.description || null,
        start_date: form.start_date,
        end_date: form.end_date,
        admission_info: form.admission_info || null,
        admission_fee_adult: form.admission_fee_adult ? parseInt(form.admission_fee_adult) : null,
        official_url: form.official_url || null,
        poster_image_url: posterImageUrl,
      })
      .select()
      .single()

    if (insertError || !exhibition) {
      setError("登録に失敗しました: " + insertError?.message)
      setLoading(false)
      return
    }

    if (selectedTags.length > 0) {
      await supabase.from("exhibition_tags").insert(
        selectedTags.map((tag_id) => ({ exhibition_id: exhibition.id, tag_id }))
      )
    }

    setSuccess(true)
    setLoading(false)
    setTimeout(() => router.push(`/exhibitions/${exhibition.id}`), 1500)
  }

  const urlPreview = imageMode === "url" && form.poster_image_url ? form.poster_image_url : null
  const activePreview = previewUrl ?? urlPreview

  if (success) {
    return (
      <div className="text-center py-12 text-green-600 font-medium">
        展覧会を登録しました。展覧会ページに移動します...
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">

      {/* OGP自動入力 */}
      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 space-y-2">
        <p className="text-sm font-semibold text-blue-900">公式URLから自動入力</p>
        <div className="flex gap-2">
          <input
            type="url"
            value={ogpUrl}
            onChange={(e) => setOgpUrl(e.target.value)}
            placeholder="https://example.com/exhibitions/xxx"
            className="flex-1 border border-blue-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-400"
          />
          <button
            type="button"
            onClick={fetchFromOgp}
            disabled={ogpLoading || !ogpUrl}
            className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 disabled:opacity-50 whitespace-nowrap transition-colors"
          >
            {ogpLoading ? "取得中..." : "情報を取得"}
          </button>
        </div>
        {ogpMessage && (
          <p className={`text-xs ${ogpMessage.type === "error" ? "text-red-600" : "text-green-700"}`}>
            {ogpMessage.text}
          </p>
        )}
        <p className="text-xs text-blue-600">
          タイトル・説明・チラシ画像・会期を自動入力します。取得できない項目は手動で入力してください。
        </p>
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">美術館 *</label>
        <select
          value={form.museum_id}
          onChange={(e) => setField("museum_id", e.target.value)}
          required
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
        >
          <option value="">選択してください</option>
          {museums.map((m) => (
            <option key={m.id} value={m.id}>
              {m.prefecture} / {m.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">展覧会タイトル *</label>
        <input
          type="text"
          value={form.title}
          onChange={(e) => setField("title", e.target.value)}
          required
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">サブタイトル</label>
        <input
          type="text"
          value={form.title_sub}
          onChange={(e) => setField("title_sub", e.target.value)}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium mb-1">開始日 *</label>
          <input
            type="date"
            value={form.start_date}
            onChange={(e) => setField("start_date", e.target.value)}
            required
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">終了日 *</label>
          <input
            type="date"
            value={form.end_date}
            onChange={(e) => setField("end_date", e.target.value)}
            required
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">入場料情報（テキスト）</label>
        <input
          type="text"
          value={form.admission_info}
          onChange={(e) => setField("admission_info", e.target.value)}
          placeholder="例: 一般1,600円 / 大学生1,200円 / 高校生以下無料"
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">公式サイトURL</label>
        <input
          type="url"
          value={form.official_url}
          onChange={(e) => setField("official_url", e.target.value)}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
        />
      </div>

      {/* チラシ画像（URL or アップロード） */}
      <div>
        <label className="block text-sm font-medium mb-2">チラシ画像</label>
        <div className="flex gap-1 mb-3 border border-gray-200 rounded-lg p-1 w-fit">
          <button
            type="button"
            onClick={() => switchMode("url")}
            className={`text-xs px-3 py-1.5 rounded-md transition-colors ${
              imageMode === "url" ? "bg-gray-900 text-white" : "text-gray-600 hover:bg-gray-50"
            }`}
          >
            URLを入力
          </button>
          <button
            type="button"
            onClick={() => switchMode("upload")}
            className={`text-xs px-3 py-1.5 rounded-md transition-colors ${
              imageMode === "upload" ? "bg-gray-900 text-white" : "text-gray-600 hover:bg-gray-50"
            }`}
          >
            ファイルをアップロード
          </button>
        </div>

        {imageMode === "url" ? (
          <div key="image-url-mode">
            <input
              type="url"
              value={form.poster_image_url}
              onChange={(e) => setField("poster_image_url", e.target.value)}
              placeholder="https://example.com/poster.jpg"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
            />
            <p className="text-xs text-gray-400 mt-1">公式サイト掲載のチラシ・フライヤー画像のURLを入力</p>
          </div>
        ) : (
          <div key="image-upload-mode">
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              className="w-full text-sm text-gray-600 border border-gray-300 rounded-lg px-3 py-2 file:mr-3 file:py-1 file:px-3 file:rounded-md file:border-0 file:text-xs file:bg-gray-900 file:text-white hover:file:bg-gray-700 cursor-pointer"
            />
            <p className="text-xs text-gray-400 mt-1">JPEG・PNG・WebP、最大5MB</p>
          </div>
        )}

        {activePreview && (
          <div className="mt-3">
            <p className="text-xs text-gray-500 mb-1">プレビュー</p>
            <div className="border border-gray-200 rounded-lg overflow-hidden w-40">
              <img
                src={activePreview}
                alt="チラシプレビュー"
                className="w-full object-cover"
                onError={(e) => {
                  const el = e.currentTarget.parentElement
                  if (el) el.style.display = "none"
                }}
              />
            </div>
          </div>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">説明・見どころ</label>
        <textarea
          value={form.description}
          onChange={(e) => setField("description", e.target.value)}
          rows={5}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm resize-none"
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">タグ</label>
        <div className="flex flex-wrap gap-2">
          {tags.map((tag) => (
            <button
              key={tag.id}
              type="button"
              onClick={() => toggleTag(tag.id)}
              className={`text-sm px-3 py-1 rounded-full border transition-colors ${
                selectedTags.includes(tag.id)
                  ? "bg-gray-900 text-white border-gray-900"
                  : "border-gray-300 text-gray-600 hover:bg-gray-50"
              }`}
            >
              {tag.name}
            </button>
          ))}
        </div>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={loading}
        className="w-full bg-gray-900 text-white py-3 rounded-lg font-medium hover:bg-gray-700 transition-colors disabled:opacity-50"
      >
        {loading ? "登録中..." : "展覧会を登録する"}
      </button>
    </form>
  )
}
