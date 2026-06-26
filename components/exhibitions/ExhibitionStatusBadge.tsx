import type { ExhibitionStatus } from "@/types/database"

const statusConfig: Record<ExhibitionStatus, { label: string; className: string }> = {
  upcoming: { label: "開催予定", className: "bg-blue-100 text-blue-700" },
  ongoing: { label: "開催中", className: "bg-green-100 text-green-700" },
  ended: { label: "終了", className: "bg-gray-100 text-gray-500" },
}

export default function ExhibitionStatusBadge({ status }: { status: ExhibitionStatus }) {
  const { label, className } = statusConfig[status]
  return (
    <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${className}`}>
      {label}
    </span>
  )
}
