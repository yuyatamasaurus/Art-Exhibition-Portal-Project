"use client"

import { useState } from "react"
import type { Visit, Review } from "@/types/database"
import { RadioBar } from "@/components/ui/RadioBar"
import { registerVisitAction } from "@/app/exhibitions/[id]/actions"
import { RADIO_CATEGORIES, TOGGLE_CATEGORIES, type RadioId, type RadioValues } from "@/components/reviews/reviewConstants"
import { isHoliday } from "@/lib/holidays"

interface Props {
  exhibitionId: string
  userId: string
  onRegister: (visit: Visit, reviews: Review[]) => void
}

export default function VisitRegistrationForm({ exhibitionId, userId, onRegister }: Props) {
  const today = new Date().toISOString().split("T")[0]

  const [visitedDate, setVisitedDate] = useState(today)
  const [radioValues, setRadioValues] = useState<RadioValues>({
    visit_time: null,
    entry_wait: null,
    comfort: null,
  })
  const [selectedTags, setSelectedTags] = useState<string[]>([])
  const [body, setBody] = useState("")
  const [loading, setLoading] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [showNoReviewConfirm, setShowNoReviewConfirm] = useState(false)

  const requiredFilled =
    visitedDate.length > 0 &&
    radioValues.visit_time !== null &&
    radioValues.entry_wait !== null &&
    radioValues.comfort !== null

  const hasReviewContent = selectedTags.length > 0 || body.trim().length > 0

  function handleRadioChange(id: RadioId, value: string | null) {
    setRadioValues((prev) => ({ ...prev, [id]: value }))
  }

  function toggleTag(tag: string) {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    )
  }

  function handleRegisterOnly() {
    if (!requiredFilled) {
      setErrorMsg("訪問日と * の項目をすべて選択してください")
      return
    }
    if (hasReviewContent) {
      setShowNoReviewConfirm(true)
    } else {
      doRegister(false)
    }
  }

  function handleRegisterWithReview() {
    if (!requiredFilled) {
      setErrorMsg("訪問日と * の項目をすべて選択してください")
      return
    }
    doRegister(true)
  }

  async function doRegister(withReview: boolean) {
    setLoading(true)
    setErrorMsg(null)
    setShowNoReviewConfirm(false)

    const result = await registerVisitAction(
      exhibitionId,
      visitedDate,
      {
        visit_time: radioValues.visit_time!,
        entry_wait: radioValues.entry_wait!,
        comfort: radioValues.comfort!,
      },
      withReview ? { tags: selectedTags, body: body.trim() } : undefined
    )

    setLoading(false)

    if (result.error) {
      setErrorMsg(result.error)
      return
    }

    onRegister(result.visit!, result.reviews ?? [])
  }

  return (
    <>
      {/* 口コミなし登録確認モーダル */}
      {showNoReviewConfirm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-xl">
            <h2 className="font-bold text-base mb-2">口コミは投稿されません</h2>
            <p className="text-sm text-gray-600 mb-6">
              入力した口コミの内容は投稿されませんが、よろしいですか？
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowNoReviewConfirm(false)}
                disabled={loading}
                className="flex-1 border border-gray-300 py-2.5 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 transition-colors"
              >
                戻る
              </button>
              <button
                onClick={() => doRegister(false)}
                disabled={loading}
                className="flex-1 bg-gray-900 text-white py-2.5 rounded-lg text-sm font-medium hover:bg-gray-700 disabled:opacity-50 transition-colors"
              >
                {loading ? "登録中..." : "OK（口コミなしで登録）"}
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white border border-gray-200 rounded-xl p-5 mb-6 space-y-5">
        {/* 訪問日 */}
        <div>
          <p className="text-xs font-semibold text-gray-500 mb-1.5">
            📅 訪問日 <span className="text-red-400">*</span>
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

        {/* 行った登録ボタン */}
        <button
          type="button"
          onClick={handleRegisterOnly}
          disabled={loading}
          className="w-full bg-gray-900 text-white py-2.5 rounded-lg text-sm font-medium hover:bg-gray-700 disabled:opacity-50 transition-colors"
        >
          {loading ? "登録中..." : "行った登録"}
        </button>

        {/* 口コミセクション */}
        <div>
          <div className="flex items-center gap-3 my-1">
            <div className="flex-1 h-px bg-gray-200" />
            <span className="text-xs text-gray-400 font-medium shrink-0">口コミも同時に投稿する</span>
            <div className="flex-1 h-px bg-gray-200" />
          </div>

          <div className="space-y-4 mt-4">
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

            <div>
              <p className="text-xs font-semibold text-gray-500 mb-1.5">💬 感想（任意）</p>
              <textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="展覧会の感想を自由に書いてください..."
                className="w-full border border-gray-200 rounded-lg p-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-gray-900"
                rows={4}
              />
            </div>

            <button
              type="button"
              onClick={handleRegisterWithReview}
              disabled={loading}
              className="w-full bg-green-700 text-white py-2.5 rounded-lg text-sm font-medium hover:bg-green-800 disabled:opacity-50 transition-colors"
            >
              {loading ? "登録中..." : "登録＆口コミを投稿する"}
            </button>
          </div>
        </div>
      </div>
    </>
  )
}
