import { test, expect } from "@playwright/test"

/**
 * 未ログイン状態での認証ガード（リダイレクト）テスト。
 * storageState を使わずブラウザをそのまま使う。
 */

test.describe("認証リダイレクト", () => {
  test("未ログインで /mypage にアクセスすると /login にリダイレクトされる", async ({ page }) => {
    await page.goto("/mypage")
    await expect(page).toHaveURL(/\/login/)
  })

  test("未ログインで /admin にアクセスすると /login にリダイレクトされる", async ({ page }) => {
    await page.goto("/admin")
    await expect(page).toHaveURL(/\/login/)
  })

  test("ログインページが正常に表示される", async ({ page }) => {
    await page.goto("/login")
    await expect(page.getByRole("heading", { name: "ログイン" })).toBeVisible()
    await expect(page.locator('input[name="email"]')).toBeVisible()
    await expect(page.locator('input[name="password"]')).toBeVisible()
    await expect(page.getByRole("button", { name: "ログイン" })).toBeVisible()
  })

  test("トップページが正常に表示される", async ({ page }) => {
    await page.goto("/")
    await expect(page).toHaveTitle(/アートめぐり/)
  })

  test("展示会一覧ページが未ログインでも表示される", async ({ page }) => {
    await page.goto("/exhibitions")
    // リダイレクトされないことを確認
    await expect(page).not.toHaveURL(/\/login/)
    await expect(page.getByRole("heading", { name: "展覧会を探す" })).toBeVisible()
  })
})
