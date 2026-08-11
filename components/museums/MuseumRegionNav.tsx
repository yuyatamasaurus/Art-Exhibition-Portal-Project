"use client"

interface Region {
  id: string
  name: string
}

export default function MuseumRegionNav({ regions }: { regions: Region[] }) {
  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" })
  }

  return (
    <div className="flex flex-wrap gap-2 mb-8">
      {regions.map((region) => (
        <button
          key={region.id}
          onClick={() => scrollTo(region.id)}
          className="text-sm px-4 py-1.5 rounded border border-warm-border text-warm-gray hover:bg-terracotta hover:text-white hover:border-terracotta transition-colors"
        >
          {region.name}
        </button>
      ))}
    </div>
  )
}
