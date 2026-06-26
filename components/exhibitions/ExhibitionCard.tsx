import Link from "next/link"
import type { Exhibition, ExhibitionStatus } from "@/types/database"
import ExhibitionStatusBadge from "./ExhibitionStatusBadge"

interface Props {
  exhibition: Exhibition
}

function computeStatus(startDate: string, endDate: string): ExhibitionStatus {
  const today = new Date().toISOString().split("T")[0]
  if (endDate < today) return "ended"
  if (startDate > today) return "upcoming"
  return "ongoing"
}

export default function ExhibitionCard({ exhibition }: Props) {
  const status = computeStatus(exhibition.start_date, exhibition.end_date)
  const daysLeft = Math.ceil(
    (new Date(exhibition.end_date).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
  )
  const isEndingSoon = status === "ongoing" && daysLeft >= 0 && daysLeft <= 7

  return (
    <Link
      href={`/exhibitions/${exhibition.id}`}
      className="group bg-white rounded-xl border border-gray-200 overflow-hidden hover:shadow-md transition-shadow"
    >
      {exhibition.poster_image_url ? (
        <div className="aspect-[4/3] overflow-hidden bg-gray-100">
          <img
            src={exhibition.poster_image_url}
            alt={exhibition.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        </div>
      ) : (
        <div className="aspect-[4/3] bg-gray-100 flex items-center justify-center text-gray-400 text-sm">
          画像なし
        </div>
      )}
      <div className="p-4">
        <div className="flex items-center gap-2 mb-2">
          <ExhibitionStatusBadge status={status} />
          {isEndingSoon && (
            <span className="text-xs text-orange-600 font-medium">もうすぐ終了</span>
          )}
        </div>
        <h3 className="font-bold text-gray-900 line-clamp-2 mb-1 text-sm leading-snug">
          {exhibition.title}
        </h3>
        {exhibition.museum && (
          <p className="text-xs text-gray-500">
            {exhibition.museum.prefecture} · {exhibition.museum.name}
          </p>
        )}
        <p className="text-xs text-gray-400 mt-1">
          {exhibition.start_date} ～ {exhibition.end_date}
        </p>
        {exhibition.wishlist_count > 0 && (
          <p className="text-xs text-orange-400 mt-1">♥ {exhibition.wishlist_count}</p>
        )}
      </div>
    </Link>
  )
}
