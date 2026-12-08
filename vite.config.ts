/// <reference types="vitest/config" />
import { defineConfig } from "vite";
import { fileURLToPath, URL } from "node:url";

// GitHub Pagesはリポジトリ名のサブパス配下に配信されるため、
// 本番ビルド時のみ base をリポジトリ名に切り替える（Requirement 12.4）。
const repoName = "FieldTourMap-Sheets";

export default defineConfig(({ command }) => ({
  base: command === "build" ? `/${repoName}/` : "/",
  build: {
    // 本フォークではAdmin Config Toolを削除したため、参加者向け
    // Map Viewer（index.html）のみをビルドする。
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL("./index.html", import.meta.url)),
      },
    },
  },
  test: {
    environment: "jsdom",
    include: ["src/**/*.test.ts"],
    coverage: {
      provider: "v8",
      reporter: ["text", "html"],
      include: ["src/**/*.ts"],
      exclude: [
        "**/*.test.ts",
        "src/types/**",
        // main.tsはLeaflet地図・DOM全体の配線を担う
        // アプリ起動コードで、design.mdのTesting Strategyに従いPlaywright
        // E2Eで検証する（単体テストのモック化コストに見合わないため）。
        "src/main.ts",
      ],
    },
  },
}));
