import { toggleLikeAction } from "@/app/reviews/actions"
import { createClient } from "@/lib/supabase/server"
import { makeChain, makeSupabase } from "./helpers"

vi.mock("@/lib/supabase/server")

// toggleLikeAction の from() 呼び出し順序:
//   1. from("review_likes") .select().eq().eq().maybeSingle()  — 既存いいね確認
//   2. from("review_likes") .insert() or .delete().eq()        — 追加 or 削除
//   3. from("reviews")      .select().eq().single()            — 更新後のlikes_count取得

const USER = { id: "user-1" }

describe("toggleLikeAction", () => {
  beforeEach(() => vi.clearAllMocks())

  it("未ログインの場合はエラーを返す", async () => {
    vi.mocked(createClient).mockResolvedValue(makeSupabase(null) as never)

    const result = await toggleLikeAction("review-1")

    expect(result).toEqual({ liked: false, likes_count: 0, error: "ログインが必要です" })
  })

  it("いいねがない場合は insert してliked:trueを返す", async () => {
    const checkChain  = makeChain({ data: null, error: null })
    const insertChain = makeChain({ data: null, error: null })
    const reviewChain = makeChain({ data: { likes_count: 3 }, error: null })

    vi.mocked(createClient).mockResolvedValue(
      makeSupabase(USER, [checkChain, insertChain, reviewChain]) as never
    )

    const result = await toggleLikeAction("review-1")

    expect(result.liked).toBe(true)
    expect(result.likes_count).toBe(3)
    expect(result.error).toBeUndefined()
    expect(insertChain.insert).toHaveBeenCalledWith({
      user_id: USER.id,
      review_id: "review-1",
    })
  })

  it("いいねがある場合は delete してliked:falseを返す", async () => {
    const checkChain  = makeChain({ data: { id: "like-abc" }, error: null })
    const deleteChain = makeChain({ data: null, error: null })
    const reviewChain = makeChain({ data: { likes_count: 1 }, error: null })

    vi.mocked(createClient).mockResolvedValue(
      makeSupabase(USER, [checkChain, deleteChain, reviewChain]) as never
    )

    const result = await toggleLikeAction("review-1")

    expect(result.liked).toBe(false)
    expect(result.likes_count).toBe(1)
    expect(result.error).toBeUndefined()
    expect(deleteChain.delete).toHaveBeenCalled()
    expect(deleteChain.eq).toHaveBeenCalledWith("id", "like-abc")
  })

  it("reviewが取得できない場合はlikes_count:0を返す", async () => {
    const checkChain  = makeChain({ data: null, error: null })
    const insertChain = makeChain({ data: null, error: null })
    const reviewChain = makeChain({ data: null, error: null }) // review not found

    vi.mocked(createClient).mockResolvedValue(
      makeSupabase(USER, [checkChain, insertChain, reviewChain]) as never
    )

    const result = await toggleLikeAction("review-1")

    expect(result.likes_count).toBe(0)
  })
})
