"use client"

import { useState } from "react"
import { submitReviewAction } from "@/app/exhibitions/[id]/actions"
import { RadioBar } from "@/components/ui/RadioBar"
import {
  RADIO_CATEGORIES,
  TOGGLE_CATEGORIES,
  type RadioId,
  type RadioValues,
} from "@/components/reviews/reviewConstants"
import type { Review, Visit } from "@/types/database"

// ── 評価集計（トグルタグ上位3件）────────────────────────────────────────────

function TagAggregateDisplay({ reviews }: { reviews: Review[] }) {
  const categoryStats = TOGGLE_CATEGORIES.map((cat) => {
    const tagSet = new Set(cat.tags)
    const counts: Record<string, number> = {}
    for (const review of reviews) {
      for (const tag of review.tags ?? []) {
        if (tagSet.has(tag)) counts[tag] = (counts[tag] ?? 0) + 1
      }
    }
    const top3 = Object.entries(counts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
    return { label: cat.label, top3 }
  }).filter((c) => c.top3.length > 0)

  if (categoryStats.length === 0) return null

  return (
    <div className="mb-6">
      <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">みんなの評価</p>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {categoryStats.map((cat) => (
          <div key={cat.label} className="bg-gray-50 rounded-xl p-3">
            <p className="text-xs font-semibold text-gray-500 mb-2 leading-tight">{cat.label}</p>
            <div className="space-y-1.5">
              {cat.top3.map(([tag, count], rank) => (
                <div key={tag} className="flex items-center gap-1.5">
                  <span className="text-xs text-gray-300 w-3 shrink-0">{rank + 1}</span>
                  <span className="text-xs text-gray-700 truncate flex-1">{tag}</span>
                  <span className="text-xs font-semibold text-gray-400 shrink-0">{count}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ── 主コンポーネント ─────────────────────────────────────────────────────────

interface UserProfile {
  id: string
  username: string
  display_name: string | null
}

interface Props {
  exhibitionId: string
  reviews: Review[]
  userId: string | null
  existingVisit: Visit | null
  userProfile: UserProfile | null
  onReviewsChange: (reviews: Review[]) => void
}

export default function ReviewSection({
  exhibitionId,
  reviews,
  userId,
  existingVisit,
  userProfile,
  onReviewsChange,
}: Props) {
  const myReview = reviews.find((r) => r.user_id === userId) ?? null
  const isEditing = myReview !== null

  const [body, setBody] = useState<string>("")
  const [selectedTags, setSelectedTags] = useState<string[]>([])
  const [radioValues, setRadioValues] = useState<RadioValues>({
    visit_time: null,
    entry_wait: null,
    comfort: null,
  })
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [formOpen, setFormOpen] = useState(false)

  function handleOpenForm() {
    if (myReview) {
      setBody(myReview.body ?? "")
      setSelectedTags(myReview.tags ?? [])
      setRadioValues({
        visit_time: myReview.visit_time ?? null,
        entry_wait: myReview.entry_wait ?? null,
        comfort: myReview.comfort ?? null,
      })
    } else {
      setBody("")
      setSelectedTags([])
      setRadioValues({ visit_time: null, entry_wait: null, comfort: null })
    }
    setFormOpen(true)
  }

  function toggleTag(tag: string) {
    setSelectedTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]))
  }

  function setRadioValue(id: RadioId, value: string | null) {
    setRadioValues((prev) => ({ ...prev, [id]: value }))
  }

  async function submitReview() {
    if (!userId) return
    setSubmitting(true)
    setSubmitError(null)

    const result = await submitReviewAction(exhibitionId, {
      body: body.trim(),
      tags: selectedTags,
      visit_time: radioValues.visit_time,
      entry_wait: radioValues.entry_wait,
      comfort: radioValues.comfort,
    })

    if (result.error) {
      setSubmitError("投稿に失敗しました。もう一度お試しください。")
      setSubmitting(false)
      return
    }

    if (result.reviews) {
      onReviewsChange(result.reviews)
    }

    setSubmitting(false)
    setFormOpen(false)
  }

  const canSubmit =
    selectedTags.length > 0 ||
    body.trim().length > 0 ||
    Object.values(radioValues).some((v) => v !== null)

  return (
    <section>
      <h2 className="font-bold text-lg mb-4">口コミ ({reviews.length}件)</h2>

      {/* 編集フォーム（行った登録済みの場合） */}
      {userId && existingVisit && (
        <div className="mb-6">
          <button
            type="button"
            onClick={() => (formOpen ? setFormOpen(false) : handleOpenForm())}
            className="flex items-center gap-2 text-sm font-medium text-gray-700 bg-white border border-gray-200 rounded-xl px-4 py-2.5 hover:bg-gray-50 transition-colors w-full sm:w-auto"
          >
            <span>{isEditing ? "口コミを修正する" : "口コミを書く"}</span>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 20 20"
              fill="currentColor"
              className={`w-4 h-4 text-gray-400 transition-transform ${formOpen ? "rotate-180" : ""}`}
            >
              <path fillRule="evenodd" d="M5.22 8.22a.75.75 0 0 1 1.06 0L10 11.94l3.72-3.72a.75.75 0 1 1 1.06 1.06l-4.25 4.25a.75.75 0 0 1-1.06 0L5.22 9.28a.75.75 0 0 1 0-1.06Z" clipRule="evenodd" />
            </svg>
          </button>

          {formOpen && (
            <div className="bg-white border border-gray-200 rounded-xl p-4 mt-2 space-y-5">
              {RADIO_CATEGORIES.map((cat) => (
                <RadioBar
                  key={cat.id}
                  label={cat.label}
                  options={cat.options}
                  value={radioValues[cat.id]}
                  onChange={(v) => setRadioValue(cat.id, v)}
                  selectedColors={cat.selectedColors}
                />
              ))}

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

              {submitError && <p className="text-xs text-red-500">{submitError}</p>}

              <div className="flex justify-end">
                <button
                  onClick={submitReview}
                  disabled={submitting || !canSubmit}
                  className="bg-gray-900 text-white px-4 py-2 rounded-lg text-sm font-medium disabled:opacity-50 hover:bg-gray-700 transition-colors"
                >
                  {submitting ? "投稿中..." : isEditing ? "修正する" : "投稿する"}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {userId && !existingVisit && (
        <p className="text-sm text-gray-500 mb-6">「行った」を記録すると口コミを投稿できます。</p>
      )}

      <TagAggregateDisplay reviews={reviews} />

      <div className="space-y-4">
        {reviews.map((review) => (
          <ReviewCard key={review.id} review={review} />
        ))}
        {reviews.length === 0 && (
          <p className="text-gray-500 text-sm text-center py-8">まだ口コミはありません。</p>
        )}
      </div>
    </section>
  )
}

// ── 口コミカード ────────────────────────────────────────────────────────────

function ReviewCard({ review }: { review: Review }) {
  const profile = review.profile as { display_name: string | null; username: string } | null
  const displayName = profile?.display_name ?? profile?.username ?? "名無しユーザー"

  const radioFields = [
    { label: "🌤️ 入場時間帯", value: review.visit_time },
    { label: "🏃 入場", value: review.entry_wait },
    { label: "😌 快適さ", value: review.comfort },
  ].filter((f) => f.value != null)

  const hasMetadata = review.is_holiday != null || radioFields.length > 0

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-4">
      <div className="flex items-center gap-2 mb-3">
        <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center text-sm font-medium text-gray-600">
          {displayName[0]?.toUpperCase() ?? "?"}
        </div>
        <div>
          <p className="text-sm font-medium">{displayName}</p>
          <p className="text-xs text-gray-400">{new Date(review.created_at).toLocaleDateString("ja-JP")}</p>
        </div>
      </div>

      {hasMetadata && (
        <div className="flex flex-wrap gap-2 mb-3">
          {review.is_holiday != null && (
            <div className="flex items-center gap-1.5 bg-gray-50 border border-gray-100 rounded-lg px-2.5 py-1">
              <span className="text-xs text-gray-400">📅 訪問日</span>
              <span className={`text-xs font-medium ${review.is_holiday ? "text-red-600" : "text-gray-700"}`}>
                {review.is_holiday ? "土日・祝" : "平日"}
              </span>
            </div>
          )}
          {radioFields.map((f) => (
            <div key={f.label} className="flex items-center gap-1.5 bg-gray-50 border border-gray-100 rounded-lg px-2.5 py-1">
              <span className="text-xs text-gray-400">{f.label}</span>
              <span className="text-xs font-medium text-gray-700">{f.value}</span>
            </div>
          ))}
        </div>
      )}

      {review.tags && review.tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-3">
          {review.tags.map((tag) => (
            <span key={tag} className="text-xs bg-gray-100 text-gray-600 px-2.5 py-1 rounded-full">
              {tag}
            </span>
          ))}
        </div>
      )}

      {review.body && (
        <p className="text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">{review.body}</p>
      )}
    </div>
  )
}
