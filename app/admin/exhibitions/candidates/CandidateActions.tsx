"use client"

import { useState } from "react"
import { approveCandidateAction, rejectCandidateAction } from "./actions"

export default function CandidateActions({ candidateId }: { candidateId: string }) {
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  async function handleApprove() {
    setLoading(true)
    setMessage(null)
    const result = await approveCandidateAction(candidateId)
    setMessage(result.error ? `❌ ${result.error}` : "✅ 承認しました")
    setLoading(false)
  }

  async function handleReject() {
    if (!confirm("この候補を却下しますか？")) return
    setLoading(true)
    setMessage(null)
    const result = await rejectCandidateAction(candidateId)
    setMessage(result.error ? `❌ ${result.error}` : "🚫 却下しました")
    setLoading(false)
  }

  if (message) {
    return <p className="text-sm text-foreground">{message}</p>
  }

  return (
    <div className="flex gap-2 shrink-0">
      <button
        onClick={handleApprove}
        disabled={loading}
        className="px-3 py-1.5 text-sm bg-[#1a2a4a] text-white rounded hover:opacity-80 disabled:opacity-50 transition-opacity"
      >
        {loading ? "処理中…" : "承認"}
      </button>
      <button
        onClick={handleReject}
        disabled={loading}
        className="px-3 py-1.5 text-sm border border-red-300 text-red-600 rounded hover:bg-red-50 disabled:opacity-50 transition-colors"
      >
        {loading ? "処理中…" : "却下"}
      </button>
    </div>
  )
}
