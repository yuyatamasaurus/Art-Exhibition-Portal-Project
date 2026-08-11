import { registerVisitAction } from "@/app/exhibitions/[id]/actions"
import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"
import { makeChain, makeSupabase } from "./helpers"

vi.mock("@/lib/supabase/server")
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }))

// registerVisitAction の from() 呼び出し順序:
//   1. from("exhibitions") .select().eq().single()     — 開幕日チェック
//   2. from("visits")      .insert().select().single() — 訪問登録
//   3. from("reviews")     .upsert()                   — レビュー登録
//   4. from("reviews")     .select().eq().order()      — fetchReviews（空を返して早期終了）

const USER         = { id: "user-1" }
const EXHIBITION_ID = "exhibition-1"
const PAST_START   = "2026-01-01"
const FUTURE_START = "2099-12-31"

const MOCK_VISIT = {
  id: "visit-1",
  user_id: USER.id,
  exhibition_id: EXHIBITION_ID,
  visited_date: "2026-07-10",
}

const RADIO_VALUES = { visit_time: "午後", entry_wait: "なし" }
const REVIEW_DATA  = { favorite: "", body: "素晴らしかった", body_public: true, tags: [] }

describe("registerVisitAction", () => {
  beforeEach(() => vi.clearAllMocks())

  it("未ログインの場合はエラーを返す", async () => {
    vi.mocked(createClient).mockResolvedValue(makeSupabase(null) as never)

    const result = await registerVisitAction(EXHIBITION_ID, "2026-07-10", RADIO_VALUES, REVIEW_DATA)

    expect(result.error).toBe("ログインが必要です")
    expect(result.visit).toBeUndefined()
  })

  it("まだ始まっていない展覧会への登録はエラーを返す", async () => {
    const exhibitionChain = makeChain({ data: { start_date: FUTURE_START }, error: null })

    vi.mocked(createClient).mockResolvedValue(
      makeSupabase(USER, [exhibitionChain]) as never
    )

    const result = await registerVisitAction(EXHIBITION_ID, "2026-07-10", RADIO_VALUES, REVIEW_DATA)

    expect(result.error).toBe("この展覧会はまだ始まっていません")
    expect(result.visit).toBeUndefined()
  })

  it("正常な訪問登録が成功してvisitとreviewsを返す", async () => {
    const exhibitionChain    = makeChain({ data: { start_date: PAST_START }, error: null })
    const visitsChain        = makeChain({ data: MOCK_VISIT, error: null })
    const reviewsUpsertChain = makeChain({ data: null, error: null })
    const reviewsSelectChain = makeChain({ data: [], error: null }) // fetchReviews: 空→早期return

    vi.mocked(createClient).mockResolvedValue(
      makeSupabase(USER, [exhibitionChain, visitsChain, reviewsUpsertChain, reviewsSelectChain]) as never
    )

    const result = await registerVisitAction(EXHIBITION_ID, "2026-07-10", RADIO_VALUES, REVIEW_DATA)

    expect(result.error).toBeUndefined()
    expect(result.visit).toEqual(MOCK_VISIT)
    expect(result.reviews).toEqual([])
    expect(revalidatePath).toHaveBeenCalledWith(`/exhibitions/${EXHIBITION_ID}`)
    expect(revalidatePath).toHaveBeenCalledWith("/mypage")
  })

  it("visit insertでDBエラーが発生した場合はエラーを返す", async () => {
    const exhibitionChain = makeChain({ data: { start_date: PAST_START }, error: null })
    const visitsChain     = makeChain({ data: null, error: { message: "duplicate key value" } })

    vi.mocked(createClient).mockResolvedValue(
      makeSupabase(USER, [exhibitionChain, visitsChain]) as never
    )

    const result = await registerVisitAction(EXHIBITION_ID, "2026-07-10", RADIO_VALUES, REVIEW_DATA)

    expect(result.error).toBe("duplicate key value")
    expect(result.visit).toBeUndefined()
    expect(revalidatePath).not.toHaveBeenCalled()
  })

  it("祝日（元日）に訪問した場合は is_holiday:true でreviewをupsertする", async () => {
    const exhibitionChain    = makeChain({ data: { start_date: PAST_START }, error: null })
    const visitsChain        = makeChain({ data: MOCK_VISIT, error: null })
    const reviewsUpsertChain = makeChain({ data: null, error: null })
    const reviewsSelectChain = makeChain({ data: [], error: null })

    vi.mocked(createClient).mockResolvedValue(
      makeSupabase(USER, [exhibitionChain, visitsChain, reviewsUpsertChain, reviewsSelectChain]) as never
    )

    await registerVisitAction(EXHIBITION_ID, "2026-01-01", RADIO_VALUES, REVIEW_DATA) // 元日

    expect(reviewsUpsertChain.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ is_holiday: true }),
      expect.any(Object)
    )
  })

  it("平日に訪問した場合は is_holiday:false でreviewをupsertする", async () => {
    const exhibitionChain    = makeChain({ data: { start_date: PAST_START }, error: null })
    const visitsChain        = makeChain({ data: MOCK_VISIT, error: null })
    const reviewsUpsertChain = makeChain({ data: null, error: null })
    const reviewsSelectChain = makeChain({ data: [], error: null })

    vi.mocked(createClient).mockResolvedValue(
      makeSupabase(USER, [exhibitionChain, visitsChain, reviewsUpsertChain, reviewsSelectChain]) as never
    )

    await registerVisitAction(EXHIBITION_ID, "2026-03-05", RADIO_VALUES, REVIEW_DATA) // 木曜日

    expect(reviewsUpsertChain.upsert).toHaveBeenCalledWith(
      expect.objectContaining({ is_holiday: false }),
      expect.any(Object)
    )
  })
})
