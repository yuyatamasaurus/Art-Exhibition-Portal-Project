"use client"

interface Props {
  error: Error & { digest?: string }
  reset: () => void
}

export default function GlobalError({ error, reset }: Props) {
  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="text-center">
        <p className="text-4xl font-bold text-gray-300 mb-4">500</p>
        <h1 className="text-xl font-bold text-gray-900 mb-2">エラーが発生しました</h1>
        <p className="text-sm text-gray-500 mb-6">
          {error.message || "予期しないエラーが発生しました。しばらく経ってから再度お試しください。"}
        </p>
        <button
          onClick={reset}
          className="px-4 py-2 bg-gray-900 text-white text-sm rounded-lg hover:bg-gray-700 transition-colors"
        >
          再試行
        </button>
      </div>
    </div>
  )
}
