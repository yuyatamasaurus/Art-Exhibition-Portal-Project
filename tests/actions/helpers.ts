import { vi } from "vitest"

/**
 * Supabase クエリチェーン（.from().select().eq()...）を模倣するモックを生成する。
 * - .single() / .maybeSingle() は Promise を返す
 * - await chain （.single()なし）でも resolved に解決できるよう thenable にする
 */
export function makeChain(
  resolved: { data: unknown; error: unknown } = { data: null, error: null }
) {
  const c: Record<string, unknown> & {
    then: (resolve: (v: unknown) => unknown, reject?: (v: unknown) => unknown) => Promise<unknown>
  } = {} as never

  for (const m of [
    "select", "eq", "neq", "insert", "update", "delete",
    "upsert", "in", "order", "gte", "lte", "not", "limit",
  ]) {
    c[m] = vi.fn().mockReturnValue(c)
  }
  c.single      = vi.fn().mockResolvedValue(resolved)
  c.maybeSingle = vi.fn().mockResolvedValue(resolved)
  c.then = (resolve, reject) => Promise.resolve(resolved).then(resolve, reject)

  return c
}

/**
 * createClient() が返すモッククライアントを生成する。
 * fromChains は from() が呼ばれるたびに順番に返されるチェーンの配列。
 */
export function makeSupabase(
  user: { id: string } | null,
  fromChains: ReturnType<typeof makeChain>[] = []
) {
  const fromMock = vi.fn()
  fromChains.forEach((chain) => fromMock.mockReturnValueOnce(chain))

  return {
    auth: {
      getUser: vi.fn().mockResolvedValue({ data: { user } }),
    },
    from: fromMock,
  }
}
