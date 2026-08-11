import { isHoliday } from "@/lib/holidays"

describe("isHoliday", () => {
  describe("祝日判定", () => {
    it("元日（2026-01-01）は祝日と判定する", () => {
      expect(isHoliday("2026-01-01")).toBe(true)
    })

    it("成人の日（2026-01-12）は祝日と判定する", () => {
      expect(isHoliday("2026-01-12")).toBe(true)
    })

    it("憲法記念日（2026-05-03）は祝日と判定する", () => {
      expect(isHoliday("2026-05-03")).toBe(true)
    })

    it("天皇誕生日（2026-02-23）は祝日と判定する", () => {
      expect(isHoliday("2026-02-23")).toBe(true)
    })

    it("文化の日（2025-11-03）は祝日と判定する", () => {
      expect(isHoliday("2025-11-03")).toBe(true)
    })
  })

  describe("振替休日・国民の休日判定", () => {
    it("2026年の国民の休日（2026-09-22 敬老の日と秋分の日の間）は休日と判定する", () => {
      expect(isHoliday("2026-09-22")).toBe(true)
    })

    it("2024年の振替休日（2024-02-12 建国記念の日の振替）は休日と判定する", () => {
      expect(isHoliday("2024-02-12")).toBe(true)
    })
  })

  describe("土日判定", () => {
    it("土曜日（2026-07-04）は休日と判定する", () => {
      expect(isHoliday("2026-07-04")).toBe(true)
    })

    it("日曜日（2026-07-05）は休日と判定する", () => {
      expect(isHoliday("2026-07-05")).toBe(true)
    })
  })

  describe("平日判定", () => {
    it("平日の月曜日（2026-07-06）は休日ではない", () => {
      expect(isHoliday("2026-07-06")).toBe(false)
    })

    it("平日の金曜日（2026-07-10）は休日ではない", () => {
      expect(isHoliday("2026-07-10")).toBe(false)
    })

    it("祝日でない平日（2026-03-05）は休日ではない", () => {
      expect(isHoliday("2026-03-05")).toBe(false)
    })
  })

  describe("リスト対象外の年（土日のみで判定）", () => {
    it("2029年以降の土曜日は休日と判定する", () => {
      expect(isHoliday("2029-01-06")).toBe(true) // 土曜日
    })

    it("2029年以降の日曜日は休日と判定する", () => {
      expect(isHoliday("2029-01-07")).toBe(true) // 日曜日
    })

    it("2029年以降の平日は休日ではない（祝日リストに頼れない）", () => {
      expect(isHoliday("2029-01-08")).toBe(false) // 月曜日（実際は成人の日だが、リスト外）
    })
  })
})
