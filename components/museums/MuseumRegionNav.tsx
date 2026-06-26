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
          className="text-sm px-4 py-1.5 rounded-full border border-gray-300 text-gray-600 hover:bg-gray-900 hover:text-white hover:border-gray-900 transition-colors"
        >
          {region.name}
        </button>
      ))}
    </div>
  )
}
