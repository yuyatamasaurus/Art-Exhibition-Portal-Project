import Link from "next/link"
import type { VisitItem } from "@/components/mypage/VisitHistorySection"

interface Props {
  visits: VisitItem[]
}

export default function UserVisitHistorySection({ visits }: Props) {
  return (
    <div className="space-y-3">
      {visits.map((item) => (
        <div key={item.visitId} className="bg-white border border-gray-200 rounded-xl overflow-hidden">
          <div className="flex items-start gap-0">
            {/* サムネイル */}
            <Link
              href={`/exhibitions/${item.exhibitionId}`}
              className="w-28 shrink-0 bg-gray-100 self-stretch hover:opacity-80 transition-opacity"
            >
              {item.posterImageUrl ? (
                <img
                  src={item.posterImageUrl}
                  alt={item.exhibitionTitle}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center min-h-[96px]">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-6 h-6 text-gray-300">
                    <path fillRule="evenodd" d="M1 5.25A2.25 2.25 0 0 1 3.25 3h13.5A2.25 2.25 0 0 1 19 5.25v9.5A2.25 2.25 0 0 1 16.75 17H3.25A2.25 2.25 0 0 1 1 14.75v-9.5Zm1.5 5.81v3.69c0 .414.336.75.75.75h13.5a.75.75 0 0 0 .75-.75v-2.69l-2.22-2.219a.75.75 0 0 0-1.06 0l-1.91 1.909.47.47a.75.75 0 1 1-1.06 1.06L6.53 8.091a.75.75 0 0 0-1.06 0l-2.97 2.97ZM12 7a1 1 0 1 1-2 0 1 1 0 0 1 2 0Z" clipRule="evenodd" />
                  </svg>
                </div>
              )}
            </Link>

            {/* コンテンツ */}
            <div className="flex-1 min-w-0 px-3 py-3">
              <div className="flex items-baseline justify-between gap-2">
                {item.visitedDate && (() => {
                  const [y, m, d] = item.visitedDate!.split("-")
                  return (
                    <p className="text-sm font-medium text-blue-900 flex items-center gap-1">
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5 shrink-0">
                        <path fillRule="evenodd" d="m9.69 18.933.003.001C9.89 19.02 10 19 10 19s.11.02.308-.066l.002-.001.006-.003.018-.008a5.741 5.741 0 0 0 .281-.14c.186-.096.446-.24.757-.433.62-.384 1.445-.966 2.274-1.765C15.302 15.57 17 13.162 17 10a7 7 0 1 0-14 0c0 3.162 1.698 5.57 3.354 7.185a13.46 13.46 0 0 0 2.274 1.765 11.369 11.369 0 0 0 1.02.56l.018.008.006.003ZM10 11.25a1.25 1.25 0 1 0 0-2.5 1.25 1.25 0 0 0 0 2.5Z" clipRule="evenodd" />
                      </svg>
                      {y}/{parseInt(m)}/{parseInt(d)} 訪問
                    </p>
                  )
                })()}
                <p className="text-xs text-gray-400 shrink-0">
                  登録日：{new Date(item.createdAt).toLocaleDateString("ja-JP")}
                </p>
              </div>

              <Link
                href={`/exhibitions/${item.exhibitionId}`}
                className="font-medium text-sm hover:underline line-clamp-2 mt-0.5"
              >
                {item.exhibitionTitle}
              </Link>
              <p className="text-xs text-gray-500 mt-0.5">
                {item.museum.prefecture} · {item.museum.name}
              </p>

              {(item.favorite || item.body) && (
                <div className="border border-transparent rounded-lg mt-2 px-3 py-2 space-y-2">
                  {item.favorite && (
                    <p className="text-sm text-gray-700 border-b-2 border-gold pb-1">
                      <span className="mr-1">💎</span>
                      <span className="text-xs text-gray-500 mr-1">私のお気に入り作品：</span>
                      {item.favorite}
                    </p>
                  )}
                  {item.body && (
                    <p className="text-sm whitespace-pre-wrap text-gray-700 pl-3">
                      {item.body}
                    </p>
                  )}
                </div>
              )}

              {item.likes_count > 0 && (
                <span className="flex items-center gap-1 text-xs text-gray-400 mt-1.5">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5 text-red-400">
                    <path fillRule="evenodd" d="M3.172 5.172a4 4 0 0 1 5.656 0L10 6.343l1.172-1.171a4 4 0 1 1 5.656 5.656L10 17.657l-6.828-6.829a4 4 0 0 1 0-5.656Z" clipRule="evenodd" />
                  </svg>
                  {item.likes_count}
                </span>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
