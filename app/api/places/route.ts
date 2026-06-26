import { NextRequest, NextResponse } from "next/server"

const BASE = "https://maps.googleapis.com/maps/api/place"

/** "日本、〒XXX-XXXX 東京都..." → "東京都..." に正規化 */
function normalizeAddress(address: string): string {
  return address
    .replace(/^日本[、,]\s*/, "")
    .replace(/^〒[\d-]+\s*/, "")
}

function parseAddress(address: string) {
  const normalized = normalizeAddress(address)
  const prefMatch = normalized.match(/^(東京都|北海道|(?:大阪|京都)府|.+?県)/)
  const prefecture = prefMatch?.[1] ?? null
  const rest = prefecture ? normalized.slice(prefecture.length) : normalized
  const cityMatch = rest.match(/^(.+?[市区町村])/)
  return { prefecture, city: cityMatch?.[1] ?? null }
}

async function resolvePhotoUrl(photoRef: string, apiKey: string): Promise<string | null> {
  const url = `${BASE}/photo?maxwidth=1200&photo_reference=${photoRef}&key=${apiKey}`
  try {
    const res = await fetch(url, { redirect: "follow", signal: AbortSignal.timeout(8000) })
    // After following the redirect, res.url is the CDN URL (no API key)
    return res.ok && res.url !== url ? res.url : null
  } catch {
    return null
  }
}

export async function GET(request: NextRequest) {
  const apiKey = process.env.GOOGLE_MAPS_API_KEY
  if (!apiKey) {
    return NextResponse.json(
      { error: "GOOGLE_MAPS_API_KEY が .env.local に設定されていません" },
      { status: 500 }
    )
  }

  const { searchParams } = request.nextUrl
  const search = searchParams.get("search")
  const placeId = searchParams.get("place_id")

  // ── Text Search ──
  if (search) {
    const url = new URL(`${BASE}/textsearch/json`)
    url.searchParams.set("query", search)
    url.searchParams.set("language", "ja")
    url.searchParams.set("key", apiKey)

    const res = await fetch(url.toString(), { signal: AbortSignal.timeout(10000) })
    const data = await res.json()

    if (data.status !== "OK" && data.status !== "ZERO_RESULTS") {
      return NextResponse.json({ error: `Places API エラー: ${data.status}` }, { status: 502 })
    }

    const candidates = (data.results as Record<string, unknown>[] ?? [])
      .slice(0, 5)
      .map((r) => ({
        place_id: r.place_id,
        name: r.name,
        address: r.formatted_address,
      }))

    return NextResponse.json({ candidates })
  }

  // ── Place Details ──
  if (placeId) {
    const url = new URL(`${BASE}/details/json`)
    url.searchParams.set("place_id", placeId)
    url.searchParams.set(
      "fields",
      "name,formatted_address,formatted_phone_number,website,opening_hours,photos,geometry"
    )
    url.searchParams.set("language", "ja")
    url.searchParams.set("key", apiKey)

    const res = await fetch(url.toString(), { signal: AbortSignal.timeout(10000) })
    const data = await res.json()

    if (data.status !== "OK") {
      return NextResponse.json({ error: `Places API エラー: ${data.status}` }, { status: 502 })
    }

    const r = data.result as Record<string, unknown>
    const address = normalizeAddress(String(r.formatted_address ?? ""))
    const { prefecture, city } = parseAddress(address)

    const ohData = r.opening_hours as { weekday_text?: string[] } | undefined
    const openingHours = ohData?.weekday_text?.join("\n") ?? null

    const photos = r.photos as { photo_reference: string }[] | undefined
    const imageUrl = photos?.[0]?.photo_reference
      ? await resolvePhotoUrl(photos[0].photo_reference, apiKey)
      : null

    const geo = r.geometry as { location: { lat: number; lng: number } } | undefined

    return NextResponse.json({
      name: r.name ?? null,
      address,
      prefecture,
      city,
      phone: r.formatted_phone_number ?? null,
      url: r.website ?? null,
      openingHours,
      imageUrl,
      latitude: geo?.location?.lat ?? null,
      longitude: geo?.location?.lng ?? null,
    })
  }

  return NextResponse.json(
    { error: "search または place_id パラメーターが必要です" },
    { status: 400 }
  )
}
