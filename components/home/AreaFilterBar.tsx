"use client"

import { useRouter } from "next/navigation"
import { REGIONS } from "@/lib/regions"

export default function AreaFilterBar({ activeArea }: { activeArea: string | null }) {
  const router = useRouter()

  const btnClass = (active: boolean) =>
    `shrink-0 px-4 py-1.5 rounded-full text-sm font-medium transition-colors whitespace-nowrap ${
      active
        ? "bg-terracotta text-white"
        : "bg-white border border-warm-border text-warm-gray hover:border-terracotta hover:text-terracotta"
    }`

  return (
    <div className="flex gap-2 overflow-x-auto pb-1 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
      <button onClick={() => router.push("/", { scroll: false })} className={btnClass(activeArea === null)}>
        全国
      </button>
      {REGIONS.map((region) => (
        <button
          key={region.name}
          onClick={() => router.push(`/?area=${encodeURIComponent(region.name)}`, { scroll: false })}
          className={btnClass(activeArea === region.name)}
        >
          {region.name}
        </button>
      ))}
    </div>
  )
}
