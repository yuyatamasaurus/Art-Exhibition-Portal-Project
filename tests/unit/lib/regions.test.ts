import {
  REGIONS,
  PREFECTURES,
  getRegionByPrefecture,
  getPrefecturesByRegion,
} from "@/lib/regions"

describe("REGIONS", () => {
  it("7つの地域が定義されている", () => {
    expect(REGIONS).toHaveLength(7)
  })

  it("全地域名が重複なく定義されている", () => {
    const names = REGIONS.map((r) => r.name)
    expect(new Set(names).size).toBe(names.length)
  })
})

describe("PREFECTURES", () => {
  it("47都道府県すべてが含まれている", () => {
    expect(PREFECTURES).toHaveLength(47)
  })

  it("重複した都道府県が存在しない", () => {
    expect(new Set(PREFECTURES).size).toBe(47)
  })

  it("東京都が含まれている", () => {
    expect(PREFECTURES).toContain("東京都")
  })

  it("沖縄県が含まれている", () => {
    expect(PREFECTURES).toContain("沖縄県")
  })
})

describe("getRegionByPrefecture", () => {
  it("東京都 → 関東 を返す", () => {
    expect(getRegionByPrefecture("東京都")).toBe("関東")
  })

  it("大阪府 → 関西 を返す", () => {
    expect(getRegionByPrefecture("大阪府")).toBe("関西")
  })

  it("北海道 → 北海道・東北 を返す", () => {
    expect(getRegionByPrefecture("北海道")).toBe("北海道・東北")
  })

  it("沖縄県 → 九州・沖縄 を返す", () => {
    expect(getRegionByPrefecture("沖縄県")).toBe("九州・沖縄")
  })

  it("石川県 → 北陸・甲信越 を返す", () => {
    expect(getRegionByPrefecture("石川県")).toBe("北陸・甲信越")
  })

  it("存在しない都道府県 → null を返す", () => {
    expect(getRegionByPrefecture("存在しない県")).toBeNull()
  })

  it("空文字 → null を返す", () => {
    expect(getRegionByPrefecture("")).toBeNull()
  })
})

describe("getPrefecturesByRegion", () => {
  it("関東 → 7都県のリストを返す", () => {
    const result = getPrefecturesByRegion("関東")
    expect(result).toHaveLength(7)
    expect(result).toContain("東京都")
    expect(result).toContain("神奈川県")
  })

  it("九州・沖縄 → 8県のリストを返す", () => {
    const result = getPrefecturesByRegion("九州・沖縄")
    expect(result).toHaveLength(8)
    expect(result).toContain("沖縄県")
  })

  it("存在しない地域名 → 空配列を返す", () => {
    expect(getPrefecturesByRegion("存在しない地域")).toEqual([])
  })

  it("空文字 → 空配列を返す", () => {
    expect(getPrefecturesByRegion("")).toEqual([])
  })

  it("getRegionByPrefecture と往復できる（東京都）", () => {
    const region = getRegionByPrefecture("東京都")!
    const prefs = getPrefecturesByRegion(region)
    expect(prefs).toContain("東京都")
  })
})
