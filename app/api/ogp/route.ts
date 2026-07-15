import { NextRequest, NextResponse } from "next/server"

// --- HTML parsing helpers ---

function extractMeta(html: string, property: string): string | null {
  const escaped = property.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  const patterns = [
    new RegExp(`<meta[^>]+(?:property|name)=["']${escaped}["'][^>]+content=["']([^"']+)["']`, "i"),
    new RegExp(`<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["']${escaped}["']`, "i"),
  ]
  for (const re of patterns) {
    const m = html.match(re)
    if (m) return decodeEntities(m[1])
  }
  return null
}

function extractTitle(html: string): string | null {
  const m = html.match(/<title[^>]*>([^<]+)<\/title>/i)
  return m ? decodeEntities(m[1].trim()) : null
}

function extractAllJsonLd(html: string): Record<string, unknown>[] {
  const out: Record<string, unknown>[] = []
  const re = /<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi
  let m
  while ((m = re.exec(html)) !== null) {
    try {
      const d = JSON.parse(m[1])
      if (Array.isArray(d)) out.push(...d)
      else if (d["@graph"] && Array.isArray(d["@graph"])) out.push(...d["@graph"])
      else out.push(d)
    } catch { /* ignore */ }
  }
  return out
}

function findByType(items: Record<string, unknown>[], ...types: string[]): Record<string, unknown> | null {
  return items.find((i) => types.includes(String(i["@type"] ?? ""))) ?? null
}

function resolveImageUrl(src: string, pageUrl: string): string {
  if (!src) return src
  if (/^https?:\/\//.test(src)) return src
  if (src.startsWith("//")) return "https:" + src
  try {
    const base = new URL(pageUrl)
    return src.startsWith("/") ? base.origin + src : base.href + src
  } catch {
    return src
  }
}

function extractAddressFields(item: Record<string, unknown>) {
  const raw = item.address
  if (!raw) return { address: null, prefecture: null, city: null }

  let full: string | null = null
  if (typeof raw === "string") {
    full = raw
  } else if (raw && typeof raw === "object") {
    const a = raw as Record<string, unknown>
    const parts = [a.addressRegion, a.addressLocality, a.streetAddress].filter(Boolean)
    full = parts.length ? parts.join(" ") : null
  }
  if (!full) return { address: null, prefecture: null, city: null }

  const prefMatch = full.match(/^(東京都|北海道|(?:大阪|京都)府|.+?県)/)
  const prefecture = prefMatch?.[1] ?? null
  const rest = prefecture ? full.slice(prefecture.length) : full
  const cityMatch = rest.match(/^(.+?[市区町村])/)
  const city = cityMatch?.[1] ?? null

  return { address: full, prefecture, city }
}

function decodeEntities(s: string): string {
  return s
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .trim()
}

// --- Route handler ---

export async function GET(request: NextRequest) {
  const url = request.nextUrl.searchParams.get("url")
  if (!url) return NextResponse.json({ error: "URL is required" }, { status: 400 })

  // SSRF guard — プロトコルとプライベートIPレンジを検証
  try {
    const p = new URL(url)
    if (!["http:", "https:"].includes(p.protocol)) throw new Error("invalid protocol")
    const host = p.hostname
    const privateRanges = [
      /^localhost$/i,
      /^127\./,
      /^10\./,
      /^192\.168\./,
      /^172\.(1[6-9]|2[0-9]|3[01])\./,
      /^169\.254\./,         // link-local (AWS metadata)
      /^0\.0\.0\.0$/,
      /^::1$/,
      /^fc00:/i,
      /^fe80:/i,
    ]
    if (privateRanges.some((r) => r.test(host))) throw new Error("private host")
  } catch {
    return NextResponse.json({ error: "無効なURLです" }, { status: 400 })
  }

  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; ArtMeguri/1.0)",
        "Accept-Language": "ja,en;q=0.9",
        "Accept": "text/html",
      },
      signal: AbortSignal.timeout(10000),
      redirect: "follow",
    })

    if (!res.ok) {
      return NextResponse.json(
        { error: `サイトへの接続に失敗しました (HTTP ${res.status})` },
        { status: 502 }
      )
    }

    // Shift-JIS対応
    const contentType = res.headers.get("content-type") ?? ""
    const charset = contentType.match(/charset=([^\s;]+)/i)?.[1]?.toLowerCase() ?? "utf-8"
    let html: string
    if (["shift-jis", "shift_jis", "sjis", "x-sjis"].includes(charset)) {
      html = new TextDecoder("shift-jis").decode(await res.arrayBuffer())
    } else {
      html = await res.text()
    }

    // OGP / メタタグ
    const title =
      extractMeta(html, "og:title") ??
      extractMeta(html, "twitter:title") ??
      extractTitle(html)
    const image =
      extractMeta(html, "og:image") ??
      extractMeta(html, "twitter:image:src") ??
      extractMeta(html, "twitter:image")
    const description =
      extractMeta(html, "og:description") ??
      extractMeta(html, "description")

    // JSON-LD
    const ldItems = extractAllJsonLd(html)

    // 展覧会日程（Event スキーマ）
    const eventItem = findByType(ldItems, "Event", "ExhibitionEvent", "VisualArtsEvent")
    const startDate = eventItem?.startDate
      ? String(eventItem.startDate).split("T")[0]
      : null
    const endDate = eventItem?.endDate
      ? String(eventItem.endDate).split("T")[0]
      : null

    // 美術館情報（LocalBusiness / Museum スキーマ）
    const placeItem = findByType(ldItems, "Museum", "ArtGallery", "LocalBusiness", "TouristAttraction")
    const { address, prefecture, city } = extractAddressFields(placeItem ?? {})
    const phone = placeItem?.telephone ? String(placeItem.telephone) : null
    const geoLat = (placeItem?.geo as Record<string, unknown> | undefined)?.latitude
    const geoLng = (placeItem?.geo as Record<string, unknown> | undefined)?.longitude
    const latitude = geoLat != null && !isNaN(Number(geoLat)) ? Number(geoLat) : null
    const longitude = geoLng != null && !isNaN(Number(geoLng)) ? Number(geoLng) : null

    return NextResponse.json({
      title,
      description,
      image: image ? resolveImageUrl(image, url) : null,
      // 展覧会用
      startDate,
      endDate,
      // 美術館用
      address,
      prefecture,
      city,
      phone,
      latitude,
      longitude,
    })
  } catch (err) {
    const msg = err instanceof Error ? err.message : "不明なエラー"
    return NextResponse.json({ error: `取得に失敗しました: ${msg}` }, { status: 500 })
  }
}
