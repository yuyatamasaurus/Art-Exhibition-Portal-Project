"use client"

import { useEffect, useRef, useState, useCallback } from "react"
import { setOptions, importLibrary } from "@googlemaps/js-api-loader"
import Link from "next/link"

export type MapExhibition = {
  id: string
  title: string
  status: "ongoing" | "upcoming"
  start_date: string
  end_date: string
}

export type MapMuseum = {
  id: string
  name: string
  prefecture: string
  city: string | null
  address: string | null
  latitude: number
  longitude: number
  exhibitions: MapExhibition[]
}

interface Props {
  museums: MapMuseum[]
  apiKey: string
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

function fmtDate(iso: string): string {
  const [, m, d] = iso.split("-")
  return `${parseInt(m)}/${parseInt(d)}`
}

export default function MuseumMapView({ museums, apiKey }: Props) {
  const mapDivRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<google.maps.Map | null>(null)
  const markersRef = useRef<Map<string, google.maps.Marker>>(new Map())
  const infoWindowRef = useRef<google.maps.InfoWindow | null>(null)
  const cardRefs = useRef<Map<string, HTMLDivElement>>(new Map())

  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [visibleIds, setVisibleIds] = useState<Set<string>>(
    new Set(museums.map((m) => m.id))
  )
  const [mapError, setMapError] = useState<string | null>(null)

  const openInfoWindow = useCallback((museum: MapMuseum) => {
    const map = mapRef.current
    const iw = infoWindowRef.current
    const marker = markersRef.current.get(museum.id)
    if (!map || !iw || !marker) return

    const ongoing = museum.exhibitions.filter((e) => e.status === "ongoing")
    const upcoming = museum.exhibitions.filter((e) => e.status === "upcoming")

    const rows = [
      ...ongoing.slice(0, 4).map(
        (e) =>
          `<a href="/exhibitions/${e.id}" style="display:block;font-family:'Noto Sans JP',sans-serif;font-size:12px;font-weight:500;color:#2A6645;text-decoration:none;line-height:1.7;margin-bottom:3px">● ${escapeHtml(e.title)}<span style="font-size:11px;font-weight:400;color:#2A6645;margin-left:4px">${fmtDate(e.start_date)}~${fmtDate(e.end_date)}</span></a>`
      ),
      ...upcoming.slice(0, 2).map(
        (e) =>
          `<a href="/exhibitions/${e.id}" style="display:block;font-family:'Noto Sans JP',sans-serif;font-size:12px;font-weight:500;color:#5C76F6;text-decoration:none;line-height:1.7;margin-bottom:3px">◷ ${escapeHtml(e.title)}<span style="font-size:11px;font-weight:400;color:#5C76F6;margin-left:4px">${fmtDate(e.start_date)}~${fmtDate(e.end_date)}</span></a>`
      ),
    ].join("")

    iw.setContent(`
      <div style="font-family:'Noto Sans JP',sans-serif;padding:4px 2px 4px;min-width:220px;max-width:280px">
        <p style="font-family:'Zen Kaku Gothic New',sans-serif;font-weight:700;font-size:15px;margin:0 0 2px;color:#111">${escapeHtml(museum.name)}</p>
        <p style="font-size:11px;font-weight:400;color:#6b7280;margin:0 0 8px">${escapeHtml(museum.prefecture)}</p>
        ${rows || `<p style="font-size:12px;font-weight:400;color:#9ca3af;margin:0 0 8px">開催中の展覧会はありません</p>`}
        <a href="/museums/${museum.id}"
           style="display:inline-block;margin-top:6px;font-family:'Noto Sans JP',sans-serif;font-size:12px;font-weight:700;background:#111;color:#fff;border-radius:4px;padding:5px 12px;text-decoration:none">
          美術館を見る →
        </a>
      </div>
    `)
    iw.open({ map, anchor: marker })
    map.panTo({ lat: museum.latitude, lng: museum.longitude })
    setSelectedId(museum.id)
    cardRefs.current.get(museum.id)?.scrollIntoView({ behavior: "smooth", block: "nearest" })
  }, [])

  useEffect(() => {
    if (!apiKey) {
      setMapError("Google Maps API キーが設定されていません。")
      return
    }
    const container = mapDivRef.current
    if (!container) return

    setOptions({ key: apiKey, v: "weekly" })

    importLibrary("maps")
      .then(({ Map, InfoWindow }) => {
        const map = new Map(container, {
          center: { lat: 36.5, lng: 137.5 },
          zoom: 6,
          mapTypeControl: false,
          streetViewControl: false,
          fullscreenControl: true,
          gestureHandling: "greedy",
        })
        mapRef.current = map

        const iw = new InfoWindow()
        infoWindowRef.current = iw
        iw.addListener("closeclick", () => setSelectedId(null))

        museums.forEach((museum) => {
          const hasOngoing = museum.exhibitions.some((e) => e.status === "ongoing")
          const hasAny = museum.exhibitions.length > 0

          const marker = new google.maps.Marker({
            position: { lat: museum.latitude, lng: museum.longitude },
            map,
            title: museum.name,
            icon: {
              path: google.maps.SymbolPath.CIRCLE,
              fillColor: hasOngoing ? "#f97316" : hasAny ? "#5C76F6" : "#90A1B9",
              fillOpacity: 1,
              strokeColor: "#ffffff",
              strokeWeight: 2.5,
              scale: hasOngoing ? 9 : 7,
            },
          })

          marker.addListener("click", () => openInfoWindow(museum))
          markersRef.current.set(museum.id, marker)
        })

        map.addListener("bounds_changed", () => {
          const bounds = map.getBounds()
          if (!bounds) return
          const visible = new Set<string>()
          museums.forEach((m) => {
            if (bounds.contains({ lat: m.latitude, lng: m.longitude })) {
              visible.add(m.id)
            }
          })
          setVisibleIds(visible)
        })
      })
      .catch(() => setMapError("地図の読み込みに失敗しました。"))
  }, [museums, apiKey, openInfoWindow])

  const visibleMuseums = museums
    .filter((m) => visibleIds.has(m.id))
    .sort((a, b) => {
      const aOng = a.exhibitions.filter((e) => e.status === "ongoing").length
      const bOng = b.exhibitions.filter((e) => e.status === "ongoing").length
      return bOng - aOng || a.name.localeCompare(b.name, "ja")
    })

  return (
    <div className="flex flex-col" style={{ height: "calc(100dvh - 56px)" }}>
      {/* タブ / ステータスバー */}
      <div className="flex items-center gap-1 px-4 h-10 border-b border-gray-200 bg-white shrink-0">
        <Link
          href="/museums"
          className="text-xs px-3 py-1 rounded-full text-gray-500 hover:bg-gray-100 transition-colors"
        >
          一覧
        </Link>
        <span className="flex items-center gap-1 text-xs px-3 py-1 rounded-full bg-gray-900 text-white font-medium">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor" className="w-3.5 h-3.5">
            <path fillRule="evenodd" d="m9.69 18.933.003.001C9.89 19.02 10 19 10 19s.11.02.308-.066l.002-.001.006-.003.018-.008a5.741 5.741 0 0 0 .281-.14c.186-.096.446-.24.757-.433.62-.384 1.445-.966 2.274-1.765C15.302 15.57 17 13.162 17 10a7 7 0 1 0-14 0c0 3.162 1.698 5.57 3.354 7.185a13.46 13.46 0 0 0 2.274 1.765 11.369 11.369 0 0 0 1.02.56l.018.008.006.003ZM10 11.25a1.25 1.25 0 1 0 0-2.5 1.25 1.25 0 0 0 0 2.5Z" clipRule="evenodd" />
          </svg>
          地図
        </span>
        <span className="ml-3 text-xs text-gray-400 hidden sm:block">
          表示中 {visibleIds.size}件
        </span>

        {/* マーカー凡例 */}
        <div className="ml-auto flex items-center gap-3">
          <span className="flex items-center gap-1 text-xs text-gray-500">
            <span className="inline-block w-3 h-3 rounded-full bg-orange-400" />
            開催中あり
          </span>
          <span className="flex items-center gap-1 text-xs text-gray-500">
            <span className="inline-block w-2.5 h-2.5 rounded-full" style={{ backgroundColor: "#5C76F6" }} />
            開催予定のみ
          </span>
        </div>
      </div>

      {/* メインエリア（左パネル + 地図） */}
      <div className="flex flex-1 overflow-hidden">
        {/* 左パネル（md 以上で表示） */}
        <aside className="hidden md:flex flex-col w-72 lg:w-80 border-r border-gray-200 bg-white shrink-0 overflow-hidden">
          <div className="px-3 py-2 border-b border-gray-100 shrink-0">
            <p className="text-xs text-gray-400">
              地図を動かすとリストが絞り込まれます
            </p>
          </div>
          <div className="overflow-y-auto flex-1">
            {visibleMuseums.length === 0 ? (
              <p className="text-xs text-gray-400 text-center py-8">
                この範囲に美術館はありません
              </p>
            ) : (
              visibleMuseums.map((museum) => {
                const ongoingCount = museum.exhibitions.filter(
                  (e) => e.status === "ongoing"
                ).length
                const upcomingCount = museum.exhibitions.filter(
                  (e) => e.status === "upcoming"
                ).length
                const isSelected = selectedId === museum.id
                return (
                  <div
                    key={museum.id}
                    ref={(el) => {
                      if (el) cardRefs.current.set(museum.id, el)
                    }}
                    onClick={() => openInfoWindow(museum)}
                    className={[
                      "px-4 py-3 cursor-pointer border-b border-gray-100 hover:bg-gray-50 transition-colors",
                      isSelected ? "bg-[#E6F2EC] border-l-2 border-l-[#2A6645]" : "",
                    ].join(" ")}
                  >
                    <p className="text-sm font-medium text-gray-900 leading-tight">
                      {museum.name}
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5">{museum.prefecture}</p>
                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                      {ongoingCount > 0 && (
                        <span className="text-xs font-medium bg-[#E6F2EC] text-[#2A6645] rounded-full px-2 py-0.5">
                          開催中 {ongoingCount}件
                        </span>
                      )}
                      {upcomingCount > 0 && (
                        <span className="text-xs font-medium bg-[#E8EEF8] text-[#2E4F78] rounded-full px-2 py-0.5">
                          開催予定 {upcomingCount}件
                        </span>
                      )}
                      {ongoingCount === 0 && upcomingCount === 0 && (
                        <span className="text-xs text-gray-300">開催なし</span>
                      )}
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </aside>

        {/* 地図エリア */}
        <div className="flex-1 relative">
          {mapError ? (
            <div className="flex items-center justify-center h-full bg-gray-100">
              <div className="text-center">
                <p className="text-sm text-gray-500">{mapError}</p>
              </div>
            </div>
          ) : (
            <div ref={mapDivRef} className="absolute inset-0" />
          )}
        </div>
      </div>
    </div>
  )
}
