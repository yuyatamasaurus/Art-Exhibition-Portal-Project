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
      className="group bg-white rounded-2xl overflow-hidden shadow-md hover:shadow-xl
                 transition-all duration-300 hover:-translate-y-1 border border-warm-border/60
                 h-full flex flex-col"
    >
      {/* 画像エリア */}
      <div className="aspect-[4/3] overflow-hidden bg-canvas relative">
        {exhibition.poster_image_url ? (
          <img
            src={exhibition.poster_image_url}
            alt={exhibition.title}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <span className="font-serif text-warm-muted text-sm">画像なし</span>
          </div>
        )}
        {isEndingSoon && (
          <div className="absolute top-3 right-3">
            <span className="text-xs bg-[#FEF0E0] text-[#9A4E18] font-medium px-2 py-0.5 rounded-full shadow-sm">
              {daysLeft === 0 ? "本日まで" : `残り${daysLeft}日`}
            </span>
          </div>
        )}
      </div>

      {/* ステータス＋お気に入り数の行 */}
      <div className="flex items-center justify-between px-4 pt-3 pb-0">
        <ExhibitionStatusBadge status={status} />
        {exhibition.wishlist_count > 0 && (
          <span className="text-xs text-gold font-medium flex items-center gap-0.5">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5">
              <path fillRule="evenodd" d="M3.172 5.172a4 4 0 0 1 5.656 0L10 6.343l1.172-1.171a4 4 0 1 1 5.656 5.656L10 17.657l-6.828-6.829a4 4 0 0 1 0-5.656Z" clipRule="evenodd" />
            </svg>
            {exhibition.wishlist_count}
          </span>
        )}
      </div>

      {/* テキストエリア */}
      <div className="px-4 pt-2 pb-4 flex-1">
        {exhibition.museum && (
          <p className="text-xs text-warm-muted font-display tracking-wide mb-1.5">
            {exhibition.museum.prefecture} · {exhibition.museum.name}
          </p>
        )}
        <h3 className="font-serif font-bold text-foreground line-clamp-2 mb-2 text-sm leading-snug
                       group-hover:text-crimson transition-colors">
          {exhibition.title}
        </h3>
        <p className="text-xs text-warm-muted">
          {exhibition.start_date} ～ {exhibition.end_date}
        </p>
      </div>
    </Link>
  )
}
