import { defineConfig, devices } from "@playwright/test";
import { E2E_DEFAULT_PROJECT_ID } from "./e2e/support/defaultProject";

const PORT = 4173;
// 既定のスプレッドシートID（VITE_DEFAULT_PROJECT_ID, Requirement 16.10）を
// 設定した状態の動作を検証するため、既定ID付きの開発サーバーを別ポートで
// 起動する。既存のE2E（既定ID未設定＝予備JSON）とは独立させる。
const DEFAULT_PROJECT_PORT = 4174;
const DEFAULT_PROJECT_SPEC = /default-project\.spec\.ts/;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "on-first-retry",
  },
  webServer: [
    {
      command: `npm run dev -- --port ${PORT} --strictPort`,
      url: `http://localhost:${PORT}`,
      reuseExistingServer: !process.env.CI,
      timeout: 30_000,
      // 開発者の.env.local等で既定IDが設定されていても、既存のE2Eは
      // 既定ID未設定（予備JSON）の前提で動かす。
      env: { VITE_DEFAULT_PROJECT_ID: "" },
    },
    {
      command: `npm run dev -- --port ${DEFAULT_PROJECT_PORT} --strictPort`,
      url: `http://localhost:${DEFAULT_PROJECT_PORT}`,
      reuseExistingServer: !process.env.CI,
      timeout: 30_000,
      env: { VITE_DEFAULT_PROJECT_ID: E2E_DEFAULT_PROJECT_ID },
    },
  ],
  projects: [
    {
      // スマートフォン実利用を想定し、モバイル端末プロファイル（タッチ操作・
      // モバイルビューポート）をデフォルトで用いる（Requirement 6）。
      name: "mobile-chromium",
      testIgnore: DEFAULT_PROJECT_SPEC,
      use: { ...devices["Pixel 7"] },
    },
    {
      name: "mobile-chromium-default-project",
      testMatch: DEFAULT_PROJECT_SPEC,
      use: { ...devices["Pixel 7"], baseURL: `http://localhost:${DEFAULT_PROJECT_PORT}` },
    },
  ],
});
