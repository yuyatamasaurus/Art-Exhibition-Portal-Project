"use client"

import { useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { useRouter } from "next/navigation"

const PREFECTURES = [
  "北海道", "青森県", "岩手県", "宮城県", "秋田県", "山形県", "福島県",
  "茨城県", "栃木県", "群馬県", "埼玉県", "千葉県", "東京都", "神奈川県",
  "新潟県", "富山県", "石川県", "福井県", "山梨県", "長野県", "岐阜県",
  "静岡県", "愛知県", "三重県", "滋賀県", "京都府", "大阪府", "兵庫県",
  "奈良県", "和歌山県", "鳥取県", "島根県", "岡山県", "広島県", "山口県",
  "徳島県", "香川県", "愛媛県", "高知県", "福岡県", "佐賀県", "長崎県",
  "熊本県", "大分県", "宮崎県", "鹿児島県", "沖縄県",
]

interface Candidate {
  place_id: string
  name: string
  address: string
}

export default function MuseumForm() {
  const router = useRouter()
  const [form, setForm] = useState({
    name: "",
    name_kana: "",
    prefecture: "",
    city: "",
    address: "",
    url: "",
    phone: "",
    opening_hours: "",
    description: "",
    image_url: "",
    latitude: "",
    longitude: "",
  })
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  // Google Places 検索
  const [query, setQuery] = useState("")
  const [searchLoading, setSearchLoading] = useState(false)
  const [detailLoading, setDetailLoading] = useState(false)
  const [candidates, setCandidates] = useState<Candidate[]>([])
  const [placesMsg, setPlacesMsg] = useState<{ type: "error" | "success"; text: string } | null>(null)

  function setField(key: string, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  async function searchPlaces() {
    if (!query.trim()) return
    setSearchLoading(true)
    setCandidates([])
    setPlacesMsg(null)
    try {
      const res = await fetch(`/api/places?search=${encodeURIComponent(query)}`)
      const data = await res.json()
      if (!res.ok || data.error) {
        setPlacesMsg({ type: "error", text: data.error ?? "検索に失敗しました" })
        return
      }
      if (data.candidates.length === 0) {
        setPlacesMsg({ type: "error", text: "該当する場所が見つかりませんでした。別のキーワードで試してください。" })
        return
      }
      setCandidates(data.candidates)
    } catch {
      setPlacesMsg({ type: "error", text: "ネットワークエラーが発生しました" })
    } finally {
      setSearchLoading(false)
    }
  }

  async function selectPlace(placeId: string) {
    setDetailLoading(true)
    setCandidates([])
    setPlacesMsg(null)
    try {
      const res = await fetch(`/api/places?place_id=${encodeURIComponent(placeId)}`)
      const data = await res.json()
      if (!res.ok || data.error) {
        setPlacesMsg({ type: "error", text: data.error ?? "詳細の取得に失敗しました" })
        return
      }
      setForm((prev) => ({
        ...prev,
        name: data.name ?? prev.name,
        address: data.address ?? prev.address,
        prefecture: data.prefecture ?? prev.prefecture,
        city: data.city ?? prev.city,
        phone: data.phone ?? prev.phone,
        url: data.url ?? prev.url,
        opening_hours: data.openingHours ?? prev.opening_hours,
        image_url: data.imageUrl ?? prev.image_url,
        latitude: data.latitude != null ? String(data.latitude) : prev.latitude,
        longitude: data.longitude != null ? String(data.longitude) : prev.longitude,
      }))
      const filled = [data.name, data.address, data.phone, data.url, data.openingHours, data.imageUrl]
        .filter(Boolean).length
      setPlacesMsg({ type: "success", text: `${filled}項目を自動入力しました。内容を確認して登録してください。` })
    } catch {
      setPlacesMsg({ type: "error", text: "ネットワークエラーが発生しました" })
    } finally {
      setDetailLoading(false)
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!form.prefecture) { setError("都道府県を選択してください"); return }
    if (!form.latitude || !form.longitude) {
      setError("緯度・経度は必須です。「Googleマップから情報を自動取得」で入力してください。")
      return
    }
    setLoading(true)
    setError(null)

    const supabase = createClient()
    const { data: museum, error: insertError } = await supabase
      .from("museums")
      .insert({
        name: form.name,
        name_kana: form.name_kana || null,
        prefecture: form.prefecture,
        city: form.city || null,
        address: form.address || null,
        url: form.url || null,
        phone: form.phone || null,
        opening_hours: form.opening_hours || null,
        description: form.description || null,
        image_url: form.image_url || null,
        latitude: form.latitude ? parseFloat(form.latitude) : null,
        longitude: form.longitude ? parseFloat(form.longitude) : null,
      })
      .select()
      .single()

    if (insertError || !museum) {
      setError("登録に失敗しました: " + insertError?.message)
      setLoading(false)
      return
    }

    setSuccess(true)
    setLoading(false)
    setTimeout(() => router.push("/admin"), 1500)
  }

  if (success) {
    return (
      <div className="text-center py-12 text-green-600 font-medium">
        美術館を登録しました。管理画面に戻ります...
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">

      {/* Google Mapsから検索 */}
      <div className="bg-green-50 border border-green-200 rounded-xl p-4 space-y-3">
        <p className="text-sm font-semibold text-green-900">Googleマップから情報を自動取得</p>
        <div className="flex gap-2">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); searchPlaces() } }}
            placeholder="例: 大阪中之島美術館"
            className="flex-1 border border-green-200 rounded-lg px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-green-400"
          />
          <button
            type="button"
            onClick={searchPlaces}
            disabled={searchLoading || detailLoading || !query.trim()}
            className="px-4 py-2 bg-green-600 text-white text-sm font-medium rounded-lg hover:bg-green-700 disabled:opacity-50 whitespace-nowrap transition-colors"
          >
            {searchLoading ? "検索中..." : detailLoading ? "取得中..." : "検索"}
          </button>
        </div>

        {/* 候補リスト */}
        {candidates.length > 0 && (
          <div className="border border-green-200 rounded-lg overflow-hidden bg-white">
            <p className="text-xs text-green-700 px-3 py-2 bg-green-50 border-b border-green-100">
              該当する美術館を選択してください
            </p>
            {candidates.map((c) => (
              <button
                key={c.place_id}
                type="button"
                onClick={() => selectPlace(c.place_id)}
                className="w-full text-left px-4 py-3 hover:bg-green-50 border-b border-green-100 last:border-0 transition-colors"
              >
                <div className="text-sm font-medium text-gray-900">{c.name}</div>
                <div className="text-xs text-gray-500">{c.address}</div>
              </button>
            ))}
          </div>
        )}

        {placesMsg && (
          <p className={`text-xs ${placesMsg.type === "error" ? "text-red-600" : "text-green-700"}`}>
            {placesMsg.text}
          </p>
        )}
        <p className="text-xs text-green-600">
          名称・住所・電話番号・公式サイト・営業時間・写真を自動入力します。
        </p>
      </div>

      {/* 取得した画像プレビュー */}
      {form.image_url && (
        <div className="border border-gray-200 rounded-lg overflow-hidden w-48">
          <img
            src={form.image_url}
            alt="プレビュー"
            className="w-full object-cover"
            onError={(e) => {
              const el = e.currentTarget.parentElement
              if (el) el.style.display = "none"
            }}
          />
        </div>
      )}

      <div>
        <label className="block text-sm font-medium mb-1">美術館名 *</label>
        <input
          type="text"
          value={form.name}
          onChange={(e) => setField("name", e.target.value)}
          required
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">美術館名（よみがな）</label>
        <input
          type="text"
          value={form.name_kana}
          onChange={(e) => setField("name_kana", e.target.value)}
          placeholder="おおさかなかのしまびじゅつかん"
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium mb-1">都道府県 *</label>
          <select
            value={form.prefecture}
            onChange={(e) => setField("prefecture", e.target.value)}
            required
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
          >
            <option value="">選択してください</option>
            {PREFECTURES.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">市区町村</label>
          <input
            type="text"
            value={form.city}
            onChange={(e) => setField("city", e.target.value)}
            placeholder="大阪市北区"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">住所</label>
        <input
          type="text"
          value={form.address}
          onChange={(e) => setField("address", e.target.value)}
          placeholder="大阪府大阪市北区中之島4丁目3-1"
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">公式サイトURL</label>
        <input
          type="url"
          value={form.url}
          onChange={(e) => setField("url", e.target.value)}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">電話番号</label>
        <input
          type="tel"
          value={form.phone}
          onChange={(e) => setField("phone", e.target.value)}
          placeholder="06-4301-7285"
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">営業時間</label>
        <textarea
          value={form.opening_hours}
          onChange={(e) => setField("opening_hours", e.target.value)}
          rows={7}
          placeholder={"月曜日: 休館\n火曜日: 10:00〜17:00\n水曜日: 10:00〜17:00\n..."}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm resize-none"
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">説明</label>
        <textarea
          value={form.description}
          onChange={(e) => setField("description", e.target.value)}
          rows={4}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm resize-none"
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">画像URL</label>
        <input
          type="url"
          value={form.image_url}
          onChange={(e) => setField("image_url", e.target.value)}
          className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium mb-1">緯度</label>
          <input
            type="text"
            value={form.latitude}
            onChange={(e) => setField("latitude", e.target.value)}
            placeholder="34.6923"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">経度</label>
          <input
            type="text"
            value={form.longitude}
            onChange={(e) => setField("longitude", e.target.value)}
            placeholder="135.4982"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm"
          />
        </div>
      </div>

      {error && <p className="text-sm text-red-600">{error}</p>}

      <button
        type="submit"
        disabled={loading}
        className="w-full bg-gray-900 text-white py-3 rounded-lg font-medium hover:bg-gray-700 transition-colors disabled:opacity-50"
      >
        {loading ? "登録中..." : "美術館を登録する"}
      </button>
    </form>
  )
}
