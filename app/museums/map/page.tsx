import { createClient } from "@/lib/supabase/server"
import type { Metadata } from "next"
import MuseumMapView from "@/components/museums/MuseumMapView"
import type { MapMuseum } from "@/components/museums/MuseumMapView"

export const metadata: Metadata = { title: "美術館マップ" }

export default async function MuseumMapPage() {
  const supabase = await createClient()

  // today を YYYY-MM-DD 形式で取得（サーバー側で日付計算）
  const today = new Date().toISOString().split("T")[0]

  const [{ data: museums }, { data: exhibitions }] = await Promise.all([
    supabase
      .from("museums")
      .select("id, name, prefecture, city, address, latitude, longitude")
      .not("latitude", "is", null)
      .not("longitude", "is", null),
    supabase
      .from("exhibitions")
      .select("id, title, start_date, end_date, museum_id")
      .gte("end_date", today)   // 終了日が今日以降（終了していない）
      .order("end_date"),
  ])

  const museumsWithExhibitions: MapMuseum[] = (museums ?? []).map((m) => ({
    id: m.id,
    name: m.name,
    prefecture: m.prefecture,
    city: m.city,
    address: m.address,
    latitude: m.latitude as number,
    longitude: m.longitude as number,
    exhibitions: (exhibitions ?? [])
      .filter((e) => e.museum_id === m.id)
      .map((e) => ({
        id: e.id,
        title: e.title,
        status: e.start_date <= today ? "ongoing" : "upcoming",
        start_date: e.start_date,
        end_date: e.end_date,
      })),
  }))

  const apiKey = process.env.GOOGLE_MAPS_API_KEY ?? ""

  return <MuseumMapView museums={museumsWithExhibitions} apiKey={apiKey} />
}
