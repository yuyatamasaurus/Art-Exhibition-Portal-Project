import { test, expect } from "@playwright/test"

/**
 * ログイン済み状態での展示会詳細ページのテスト。
 * playwright.config.ts の authenticated プロジェクトで実行される。
 * storageState により auth.setup.ts で保存したcookieが自動的に使われる。
 */

test.describe("展示会詳細ページ（ログイン済み）", () => {
  test("マイページに正常にアクセスできる（ログイン確認）", async ({ page }) => {
    await page.goto("/mypage")
    // リダイレクトされずにマイページが表示される
    await expect(page).not.toHaveURL(/\/login/)
    // マイページ固有の見出し（訪問記録）が表示される
    await expect(page.getByRole("heading", { name: /訪問記録/ })).toBeVisible({ timeout: 10000 })
  })

  test("「行きたい」ボタンを押すとトーストが表示されてボタン状態が切り替わる", async ({ page }) => {
    // 展示会一覧ページから最初の展示会に移動
    await page.goto("/exhibitions")
    const firstCard = page.locator('a[href^="/exhibitions/"]').first()
    await expect(firstCard).toBeVisible({ timeout: 10000 })
    await firstCard.click()

    // 展示会詳細ページで「行きたい」ボタンを見つける
    const wishlistBtn = page.getByRole("button", { name: /行きたい/ })
    await expect(wishlistBtn).toBeVisible({ timeout: 10000 })

    // クリック前のボタンテキスト（♡か♥か）を記録
    const beforeText = await wishlistBtn.textContent()
    const wasInWishlist = beforeText?.includes("♥") ?? false

    // ボタンをクリック
    await wishlistBtn.click()

    // トーストが表示されることを確認
    if (wasInWishlist) {
      await expect(page.getByText("行きたいリストから削除しました")).toBeVisible({ timeout: 5000 })
    } else {
      await expect(page.getByText("行きたいリストに追加しました")).toBeVisible({ timeout: 5000 })
    }

    // ボタンの状態が反転していることを確認
    const afterText = await wishlistBtn.textContent()
    const isNowInWishlist = afterText?.includes("♥") ?? false
    expect(isNowInWishlist).toBe(!wasInWishlist)

    // テスト後に元の状態に戻す（テストの副作用を消す）
    await wishlistBtn.click()
    if (wasInWishlist) {
      await expect(page.getByText("行きたいリストに追加しました")).toBeVisible({ timeout: 5000 })
    } else {
      await expect(page.getByText("行きたいリストから削除しました")).toBeVisible({ timeout: 5000 })
    }
  })

  test("展示会詳細ページにレビューセクションが表示される", async ({ page }) => {
    await page.goto("/exhibitions")
    await page.locator('a[href^="/exhibitions/"]').first().click()

    // 口コミセクションの見出し（"口コミ (X件)"）が表示される
    await expect(page.getByRole("heading", { name: /口コミ/ })).toBeVisible({ timeout: 10000 })
  })
})
