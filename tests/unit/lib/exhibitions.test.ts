import { computeStatus } from "@/lib/exhibitions"

describe("computeStatus", () => {
  describe("開催中（ongoing）", () => {
    it("開始日が今日より前・終了日が今日より後 → ongoing", () => {
      expect(computeStatus("2026-01-01", "2026-12-31", "2026-07-15")).toBe("ongoing")
    })

    it("開始日が今日と同じ → ongoing", () => {
      expect(computeStatus("2026-07-15", "2026-12-31", "2026-07-15")).toBe("ongoing")
    })

    it("終了日が今日と同じ → ongoing（当日は開催中）", () => {
      expect(computeStatus("2026-01-01", "2026-07-15", "2026-07-15")).toBe("ongoing")
    })

    it("開始日・終了日・基準日がすべて同じ → ongoing", () => {
      expect(computeStatus("2026-07-15", "2026-07-15", "2026-07-15")).toBe("ongoing")
    })
  })

  describe("開催予定（upcoming）", () => {
    it("開始日が今日より後 → upcoming", () => {
      expect(computeStatus("2026-08-01", "2026-10-31", "2026-07-15")).toBe("upcoming")
    })

    it("開始日が翌日 → upcoming", () => {
      expect(computeStatus("2026-07-16", "2026-12-31", "2026-07-15")).toBe("upcoming")
    })
  })

  describe("終了（ended）", () => {
    it("終了日が今日より前 → ended", () => {
      expect(computeStatus("2026-01-01", "2026-06-30", "2026-07-15")).toBe("ended")
    })

    it("終了日が昨日 → ended", () => {
      expect(computeStatus("2026-01-01", "2026-07-14", "2026-07-15")).toBe("ended")
    })

    it("開始日・終了日ともに過去 → ended", () => {
      expect(computeStatus("2025-01-01", "2025-03-31", "2026-07-15")).toBe("ended")
    })
  })

  describe("境界値", () => {
    it("終了日が today - 1日 → ended", () => {
      expect(computeStatus("2026-07-01", "2026-07-14", "2026-07-15")).toBe("ended")
    })

    it("開始日が today + 1日 → upcoming", () => {
      expect(computeStatus("2026-07-16", "2026-07-31", "2026-07-15")).toBe("upcoming")
    })

    it("1日だけの会期で当日 → ongoing", () => {
      expect(computeStatus("2026-07-15", "2026-07-15", "2026-07-15")).toBe("ongoing")
    })

    it("1日だけの会期で翌日 → ended", () => {
      expect(computeStatus("2026-07-15", "2026-07-15", "2026-07-16")).toBe("ended")
    })

    it("1日だけの会期で前日 → upcoming", () => {
      expect(computeStatus("2026-07-15", "2026-07-15", "2026-07-14")).toBe("upcoming")
    })
  })
})
