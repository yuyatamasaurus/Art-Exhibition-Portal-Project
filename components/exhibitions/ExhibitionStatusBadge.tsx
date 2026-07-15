import type { ExhibitionStatus } from "@/types/database"

const statusConfig: Record<ExhibitionStatus, { label: string; className: string }> = {
  upcoming: { label: "開催予定", className: "bg-[#E8EEF8] text-[#2E4F78]" },
  ongoing:  { label: "開催中",   className: "bg-[#E6F2EC] text-[#2A6645]" },
  ended:    { label: "終了",     className: "bg-[#ECEEF6] text-[#8B90A8]" },
}

export default function ExhibitionStatusBadge({ status }: { status: ExhibitionStatus }) {
  const { label, className } = statusConfig[status]
  return (
    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${className}`}>
      {label}
    </span>
  )
}
