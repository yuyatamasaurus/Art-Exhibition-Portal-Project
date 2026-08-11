import { defineConfig, devices } from '@playwright/test'
import { readFileSync } from 'fs'
import { resolve } from 'path'

// .env.test を読み込む（dotenv不要・Node.js標準機能のみ使用）
function loadEnvFile(file: string) {
  try {
    readFileSync(file, 'utf-8').split('\n').forEach((line) => {
      const clean = line.trim()
      if (!clean || clean.startsWith('#')) return
      const idx = clean.indexOf('=')
      if (idx < 1) return
      const key = clean.slice(0, idx).trim()
      const val = clean.slice(idx + 1).trim()
      if (key && !(key in process.env)) process.env[key] = val
    })
  } catch { /* .env.test が存在しない場合は無視 */ }
}
loadEnvFile(resolve(__dirname, '.env.test'))

const AUTH_FILE = 'tests/e2e/.auth/user.json'

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false, // DBの状態が競合しないよう直列実行
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: 'html',
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    // 1. ログインしてcookie状態をファイルに保存するsetup
    {
      name: 'setup',
      testMatch: /auth\.setup\.ts/,
    },
    // 2. 未ログイン状態でのテスト（リダイレクト確認など）
    {
      name: 'anonymous',
      testMatch: /auth\.spec\.ts/,
      use: { ...devices['Desktop Chrome'] },
    },
    // 3. ログイン済み状態でのテスト（setupが先に実行される）
    {
      name: 'authenticated',
      testMatch: /exhibition\.spec\.ts/,
      use: {
        ...devices['Desktop Chrome'],
        storageState: AUTH_FILE,
      },
      dependencies: ['setup'],
    },
  ],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:3000',
    reuseExistingServer: true, // 既に起動中のサーバーを再利用
    timeout: 30000,
  },
})
