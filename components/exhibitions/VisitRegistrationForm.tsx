"use client"

import { useState } from "react"
import type { Visit, Review } from "@/types/database"
import { RadioBar } from "@/components/ui/RadioBar"
import { registerVisitAction, updateVisitAction } from "@/app/exhibitions/[id]/actions"
import { RADIO_CATEGORIES, TOGGLE_CATEGORIES, type RadioId, type RadioValues } from "@/components/reviews/reviewConstants"
import { isHoliday } from "@/lib/holidays"
import toast from "react-hot-toast"

interface Props {
  exhibitionId: string
  userId: string
  onRegister: (visit: Visit, reviews: Review[]) => void
  // 編集モード用（省略時は新規登録モード）
  existingVisitId?: string
  existingVisitedDate?: string
  existingRadioValues?: RadioValues
  existingTags?: string[]
  existingFavorite?: string
  existingBody?: string
  existingBodyPublic?: boolean
}

export default function VisitRegistrationForm({
  exhibitionId,
  userId,
  onRegister,
  existingVisitId,
  existingVisitedDate,
  existingRadioValues,
  existingTags,
  existingFavorite,
  existingBody,
  existingBodyPublic,
}: Props) {
  const isEditMode = !!existingVisitId
  const today = new Date().toISOString().split("T")[0]

  const [visitedDate, setVisitedDate] = useState(existingVisitedDate ?? today)
  const [radioValues, setRadioValues] = useState<RadioValues>(
    existingRadioValues ?? { visit_time: null, entry_wait: null }
  )
  const [selectedTags, setSelectedTags] = useState<string[]>(existingTags ?? [])
  const [favorite, setFavorite] = useState(existingFavorite ?? "")
  const [body, setBody] = useState(existingBody ?? "")
  const [bodyPublic, setBodyPublic] = useState(existingBodyPublic ?? false)
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const requiredFilled =
    visitedDate.length > 0 &&
    radioValues.visit_time !== null &&
    radioValues.entry_wait !== null

  function handleRadioChange(id: RadioId, value: string | null) {
    setRadioValues((prev) => ({ ...prev, [id]: value }))
  }

  function toggleTag(tag: string) {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    )
  }

  async function handleSubmit() {
    if (!requiredFilled) {
      setErrorMsg("訪問日と * の項目をすべて選択してください")
      return
    }
    setLoading(true)
    setErrorMsg(null)

    const reviewData = {
      favorite: favorite.trim(),
      body: body.trim(),
      body_public: bodyPublic,
      tags: selectedTags,
    }

    let result
    if (isEditMode) {
      result = await updateVisitAction(
        existingVisitId!,
        exhibitionId,
        visitedDate,
        { visit_time: radioValues.visit_time!, entry_wait: radioValues.entry_wait! },
        reviewData
      )
    } else {
      result = await registerVisitAction(
        exhibitionId,
        visitedDate,
        { visit_time: radioValues.visit_time!, entry_wait: radioValues.entry_wait! },
        reviewData
      )
    }

    setLoading(false)

    if (result.error) {
      setErrorMsg(result.error)
      toast.error(isEditMode ? "更新に失敗しました" : "登録に失敗しました")
      return
    }

    toast.success(isEditMode ? "訪問記録を更新しました ★" : "訪問記録を保存しました ★")
    onRegister(result.visit!, result.reviews ?? [])
  }

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-5 mb-6 space-y-5">
      {/* 訪問日 */}
      <div>
        <p className="flex items-center gap-1 text-xs font-semibold text-gray-500 mb-1.5">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5">
            <path fillRule="evenodd" d="M5.75 2a.75.75 0 0 1 .75.75V4h7V2.75a.75.75 0 0 1 1.5 0V4h.25A2.75 2.75 0 0 1 18 6.75v8.5A2.75 2.75 0 0 1 15.25 18H4.75A2.75 2.75 0 0 1 2 15.25v-8.5A2.75 2.75 0 0 1 4.75 4H5V2.75A.75.75 0 0 1 5.75 2Zm-1 5.5c-.69 0-1.25.56-1.25 1.25v6.5c0 .69.56 1.25 1.25 1.25h10.5c.69 0 1.25-.56 1.25-1.25v-6.5c0-.69-.56-1.25-1.25-1.25H4.75Z" clipRule="evenodd" />
          </svg>
          訪問日 <span className="text-red-400">*</span>
        </p>
        <input
          type="date"
          value={visitedDate}
          onChange={(e) => setVisitedDate(e.target.value)}
          max={today}
          className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-gray-900"
        />
        {visitedDate && (
          <p className={`text-xs mt-1.5 font-medium ${isHoliday(visitedDate) ? "text-red-500" : "text-gray-500"}`}>
            {isHoliday(visitedDate) ? "土日・祝" : "平日"}
          </p>
        )}
      </div>

      {/* 必須ラジオ */}
      {RADIO_CATEGORIES.map((cat) => (
        <RadioBar
          key={cat.id}
          label={cat.label}
          options={cat.options}
          value={radioValues[cat.id]}
          onChange={(v) => handleRadioChange(cat.id, v)}
          selectedColors={cat.selectedColors}
          required
        />
      ))}

      {errorMsg && <p className="text-xs text-red-500">{errorMsg}</p>}

      {/* 口コミセクション */}
      <div className="space-y-4">
        <div className="flex items-center gap-3 my-1">
          <div className="flex-1 h-px bg-gray-200" />
          <span className="text-xs text-gray-400 font-medium shrink-0">口コミも同時に投稿する</span>
          <div className="flex-1 h-px bg-gray-200" />
        </div>

        {/* トグルタグ */}
        {TOGGLE_CATEGORIES.map((cat) => (
          <div key={cat.id}>
            <p className="text-xs font-semibold text-gray-500 mb-2">{cat.label}</p>
            <div className="flex flex-wrap gap-2">
              {cat.tags.map((tag) => {
                const active = selectedTags.includes(tag)
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag(tag)}
                    className={`text-xs px-3 py-1.5 rounded-full border transition-colors ${
                      active
                        ? "bg-green-700 text-white border-green-700"
                        : "border-gray-300 text-gray-600 hover:bg-gray-50"
                    }`}
                  >
                    {tag}
                  </button>
                )
              })}
            </div>
          </div>
        ))}

        {/* 私のお気に入り */}
        <div>
          <div className="flex justify-between items-baseline mb-1.5">
            <p className="text-xs font-semibold text-gray-500">📌 私のお気に入り（任意）</p>
            <span className="text-xs text-gray-400">{favorite.length}/50</span>
          </div>
          <textarea
            value={favorite}
            onChange={(e) => setFavorite(e.target.value)}
            maxLength={50}
            placeholder="この展示のお気に入りポイントを一言で..."
            className="w-full border border-gray-200 rounded-lg p-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-gray-900"
            rows={2}
          />
        </div>

        {/* 感想 */}
        <div>
          <div className="flex justify-between items-baseline mb-1.5">
            <p className="text-xs font-semibold text-gray-500">💬 感想（任意）</p>
            <span className="text-xs text-gray-400">{body.length}/400</span>
          </div>
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            maxLength={400}
            placeholder="展覧会の感想を自由に書いてください..."
            className="w-full border border-gray-200 rounded-lg p-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-gray-900"
            rows={4}
          />
          <label className="flex items-center gap-2 mt-2 text-sm text-gray-600 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={bodyPublic}
              onChange={(e) => setBodyPublic(e.target.checked)}
              className="w-4 h-4 rounded accent-terracotta"
            />
            感想を口コミとして公開する
          </label>
        </div>
      </div>

      {/* 登録ボタン */}
      <button
        type="button"
        onClick={handleSubmit}
        disabled={loading}
        className="w-full bg-gray-900 text-white py-2.5 rounded-lg text-sm font-medium hover:bg-gray-700 disabled:opacity-50 transition-colors"
      >
        {loading
          ? isEditMode ? "更新中..." : "登録中..."
          : isEditMode ? "更新する" : "行った登録"}
      </button>
    </div>
  )
}
