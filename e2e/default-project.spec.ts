import { test, expect, type Page } from "@playwright/test";
import { layersToSheet, mergeTourIntoSheets } from "../src/services/googleSheetsRowMapping";
import type { LayerDefinition, TourConfig } from "../src/types/config";
import { rowsToCsvText } from "./support/csv";
import { E2E_DEFAULT_PROJECT_ID } from "./support/defaultProject";

// このspecは、VITE_DEFAULT_PROJECT_ID=E2E_DEFAULT_PROJECT_IDで起動した
// 開発サーバー（playwright.config.tsのmobile-chromium-default-project）で動く。

const OTHER_PROJECT_ID = "e2e-other-sheet-id";

function buildProject(prefix: string, title: string): Record<string, string[][]> {
  const layers: LayerDefinition[] = [
    {
      id: `${prefix}-base`,
      name: `${title}のベースマップ`,
      type: "base",
      urlTemplate: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
      attribution: prefix,
      opacity: 1,
      minZoom: 2,
      maxZoom: 19,
      defaultVisible: true,
    },
  ];
  const tour: TourConfig = {
    id: `${prefix}-tour`,
    title,
    description: `${title}の説明`,
    layerIds: [`${prefix}-base`],
    pois: [
      {
        id: `${prefix}-poi`,
        name: `${title}のPOI`,
        description: "観察地点",
        // DEFAULT_CENTER（東京付近）から離れた地点。スプレッドシート読み込み時は
        // 初期表示でPOI範囲へ再センタリングされるため、マーカーをクリックできる。
        position: { lat: 37.4, lng: 136.9 },
        media: [],
        referencePapers: [],
      },
    ],
    routes: [],
  };
  const merged = mergeTourIntoSheets({}, tour);
  return {
    Layers: layersToSheet(layers),
    Tours: merged.Tours ?? [],
    POIs: merged.POIs ?? [],
    Media: merged.Media ?? [],
    ReferencePapers: merged.ReferencePapers ?? [],
    Routes: merged.Routes ?? [],
    RoutePoints: merged.RoutePoints ?? [],
  };
}

const PROJECTS: Record<string, Record<string, string[][]>> = {
  [E2E_DEFAULT_PROJECT_ID]: buildProject("default", "既定スプレッドシートの巡検"),
  [OTHER_PROJECT_ID]: buildProject("other", "別スプレッドシートの巡検"),
};

/** スプレッドシートIDごとに異なる内容を返す、公開CSVエンドポイントのモック。 */
async function mockPublicSheets(page: Page): Promise<void> {
  await page.route(
    (url) => url.hostname === "docs.google.com" && url.pathname.includes("/spreadsheets/"),
    (route) => {
      const url = new URL(route.request().url());
      const spreadsheetId = url.pathname.split("/d/")[1]?.split("/")[0] ?? "";
      const rows = PROJECTS[spreadsheetId]?.[url.searchParams.get("sheet") ?? ""];
      const headers = { "Access-Control-Allow-Origin": "*" };
      if (!rows) {
        return route.fulfill({ status: 404, contentType: "text/plain", headers, body: "" });
      }
      return route.fulfill({
        status: 200,
        contentType: "text/csv",
        headers,
        body: rowsToCsvText(rows),
      });
    },
  );
}

test.describe("既定のスプレッドシートID（Requirement 16.10）", () => {
  test.beforeEach(async ({ page }) => {
    await mockPublicSheets(page);
  });

  test("projectパラメータなしで既定のスプレッドシートが読み込まれる（16.5）", async ({ page }) => {
    await page.goto("/");

    await expect(page.locator(".tour-selector-control__button")).toHaveText(
      "既定スプレッドシートの巡検",
    );
    await page.locator(".leaflet-marker-icon:not(.location-marker)").first().click();
    await expect(page.locator(".poi-detail-panel__title")).toHaveText(
      "既定スプレッドシートの巡検のPOI",
    );
  });

  test("projectパラメータを指定すると既定よりそちらが優先される（16.1）", async ({ page }) => {
    await page.goto(`/?project=${OTHER_PROJECT_ID}`);

    await expect(page.locator(".tour-selector-control__button")).toHaveText(
      "別スプレッドシートの巡検",
    );
  });

  test("既定のスプレッドシート表示中の共有URLにはprojectを含めない（16.8）", async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/");
    await expect(page.locator(".tour-selector-control__button")).toHaveText(
      "既定スプレッドシートの巡検",
    );

    await page.locator(".share-control__button").click();
    const sharedUrl = await page.evaluate(() => navigator.clipboard.readText());
    expect(new URL(sharedUrl).searchParams.has("project")).toBe(false);
  });

  test("既定IDと同じprojectを指定した場合は、projectなしと同じ保存先を使う（16.9）", async ({
    page,
  }) => {
    await page.goto(`/?project=${E2E_DEFAULT_PROJECT_ID}`);
    await page.getByRole("radio", { name: "既定スプレッドシートの巡検のベースマップ" }).click();

    const keys = await page.evaluate(() => Object.keys(localStorage));
    expect(keys).toContain("fieldtour.layerState.v1");
    expect(keys.some((key) => key.includes(".project."))).toBe(false);
  });
});
