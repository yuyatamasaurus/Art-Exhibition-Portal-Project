"use client"

import { useState } from "react"
import type { AiEditorial } from "@/types/database"

interface Props {
  exhibitionId: string
  hasEditorial: boolean
  updatedAt: string | null
}

export default function GenerateButton({ exhibitionId, hasEditorial, updatedAt }: Props) {
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">("idle")
  const [editorial, setEditorial] = useState<AiEditorial | null>(null)
  const [errorMsg, setErrorMsg] = useState("")

  async function generate() {
    setStatus("loading")
    setErrorMsg("")
    try {
      const res = await fetch(`/api/exhibitions/${exhibitionId}/generate-editorial`, {
        method: "POST",
      })
      if (!res.ok) {
        const body = await res.json().catch(() => ({}))
        throw new Error(body.error ?? `HTTP ${res.status}`)
      }
      const { editorial: data } = await res.json()
      setEditorial(data)
      setStatus("done")
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : "不明なエラー")
      setStatus("error")
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-3">
        <button
          onClick={generate}
          disabled={status === "loading"}
          className="px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors disabled:opacity-50
            bg-amber-50 border-amber-300 text-amber-800 hover:bg-amber-100"
        >
          {status === "loading" ? "生成中…" : hasEditorial ? "再生成" : "解説を生成"}
        </button>
        {hasEditorial && updatedAt && status !== "done" && (
          <span className="text-xs text-gray-400">
            生成済 {new Date(updatedAt).toLocaleDateString("ja-JP")}
          </span>
        )}
        {status === "done" && (
          <span className="text-xs text-green-600 font-medium">保存しました</span>
        )}
        {status === "error" && (
          <span className="text-xs text-red-600">{errorMsg}</span>
        )}
      </div>

      {/* 生成結果プレビュー */}
      {editorial && status === "done" && (
        <div className="mt-2 p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs space-y-2 max-w-xl">
          <p className="text-gray-700 leading-relaxed">{editorial.overview}</p>
          <ul className="space-y-1 list-disc list-inside text-gray-600">
            {editorial.highlights.map((h, i) => <li key={i}>{h}</li>)}
          </ul>
          {editorial.artist_intro && (
            <p className="text-gray-600 border-t border-amber-200 pt-2">{editorial.artist_intro}</p>
          )}
        </div>
      )}
    </div>
  )
}
