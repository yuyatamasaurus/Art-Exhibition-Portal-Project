import Link from "next/link"

export default function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="text-center">
        <p className="text-4xl font-bold text-gray-300 mb-4">404</p>
        <h1 className="text-xl font-bold text-gray-900 mb-2">ページが見つかりません</h1>
        <p className="text-sm text-gray-500 mb-6">
          お探しのページは存在しないか、移動した可能性があります。
        </p>
        <Link
          href="/"
          className="px-4 py-2 bg-gray-900 text-white text-sm rounded-lg hover:bg-gray-700 transition-colors"
        >
          トップページへ戻る
        </Link>
      </div>
    </div>
  )
}
