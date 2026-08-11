import { submitReviewAction } from "@/app/exhibitions/[id]/actions"
import { createClient } from "@/lib/supabase/server"
import { revalidatePath } from "next/cache"
import { makeChain, makeSupabase } from "./helpers"

vi.mock("@/lib/supabase/server")
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }))

// submitReviewAction の from() 呼び出し順序:
//   1. from("reviews") .upsert()               — レビュー upsert
//   2. from("reviews") .select().eq().order()  — fetchReviews（空を返して早期終了）

const USER          = { id: "user-1" }
const EXHIBITION_ID = "exhibition-1"

const REVIEW_INPUT = {
  body: "とても良い展示でした",
  tags: ["感動した", "子供と一緒に楽しめる"],
  visit_time: "午前中",
  entry_wait: "なし",
}

describe("submitReviewAction", () => {
  beforeEach(() => vi.clearAllMocks())

  it("未ログインの場合はエラーを返す", async () => {
    vi.mocked(createClient).mockResolvedValue(makeSupabase(null) as never)

    const result = await submitReviewAction(EXHIBITION_ID, REVIEW_INPUT)

    expect(result.error).toBe("ログインが必要です")
    expect(result.reviews).toBeUndefined()
  })

  it("レビュー投稿が成功して正しいパラメータでupsertを呼ぶ", async () => {
    const reviewsUpsertChain = makeChain({ data: null, error: null })
    const reviewsSelectChain = makeChain({ data: [], error: null })

    vi.mocked(createClient).mockResolvedValue(
      makeSupabase(USER, [reviewsUpsertChain, reviewsSelectChain]) as never
    )

    const result = await submitReviewAction(EXHIBITION_ID, REVIEW_INPUT)

    expect(result.error).toBeUndefined()
    expect(result.reviews).toEqual([])
    expect(reviewsUpsertChain.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        user_id: USER.id,
        exhibition_id: EXHIBITION_ID,
        body: REVIEW_INPUT.body,
        tags: REVIEW_INPUT.tags,
        visit_time: REVIEW_INPUT.visit_time,
        entry_wait: REVIEW_INPUT.entry_wait,
      }),
      expect.objectContaining({ onConflict: "user_id,exhibition_id" })
    )
  })

  it("投稿成功後にrevalidatePathを呼ぶ", async () => {
    const reviewsUpsertChain = makeChain({ data: null, error: null })
    const reviewsSelectChain = makeChain({ data: [], error: null })

    vi.mocked(createClient).mockResolvedValue(
      makeSupabase(USER, [reviewsUpsertChain, reviewsSelectChain]) as never
    )

    await submitReviewAction(EXHIBITION_ID, REVIEW_INPUT)

    expect(revalidatePath).toHaveBeenCalledWith(`/exhibitions/${EXHIBITION_ID}`)
    expect(revalidatePath).toHaveBeenCalledWith("/mypage")
  })

  it("DBエラーが発生した場合はerrorを返しrevalidatePathを呼ばない", async () => {
    const reviewsUpsertChain = makeChain({ data: null, error: { message: "constraint violation" } })

    vi.mocked(createClient).mockResolvedValue(
      makeSupabase(USER, [reviewsUpsertChain]) as never
    )

    const result = await submitReviewAction(EXHIBITION_ID, REVIEW_INPUT)

    expect(result.error).toBe("constraint violation")
    expect(result.reviews).toBeUndefined()
    expect(revalidatePath).not.toHaveBeenCalled()
  })
})
