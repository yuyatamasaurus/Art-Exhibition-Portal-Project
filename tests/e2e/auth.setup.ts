import { test as setup, expect } from "@playwright/test"
import path from "path"

const AUTH_FILE = path.join(__dirname, ".auth/user.json")

/**
 * ログインしてcookie状態をファイルに保存する。
 * authenticated プロジェクトのテストが実行される前に1回だけ実行される。
 */
setup("ログインしてauth状態を保存する", async ({ page }) => {
  const email    = process.env.TEST_USER_EMAIL
  const password = process.env.TEST_USER_PASSWORD

  if (!email || !password) {
    throw new Error(
      ".env.test に TEST_USER_EMAIL と TEST_USER_PASSWORD を設定してください"
    )
  }

  await page.goto("/login")
  await expect(page.getByRole("heading", { name: "ログイン" })).toBeVisible()

  await page.locator('input[name="email"]').fill(email)
  await page.locator('input[name="password"]').fill(password)
  await page.getByRole("button", { name: "ログイン" }).click()

  // ログイン後に /mypage へリダイレクトされることを確認
  await page.waitForURL("**/mypage", { timeout: 10000 })

  // cookie状態をファイルに保存（以降のテストで再利用）
  await page.context().storageState({ path: AUTH_FILE })
})
