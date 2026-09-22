import { test, expect } from "@playwright/test";

test.describe("シームレス地質図V2の凡例ポップアップ（Requirement 21）", () => {
  test("aist-geologyオーバーレイがONの状態で地図をタップすると凡例ポップアップが表示される", async ({
    page,
  }) => {
    await page.route("https://gbank.gsj.jp/seamless/v2/api/1.3/legend.json**", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          title: "新生代 第四紀,地すべり堆積物",
          symbol: "Q22-H_sdd",
          formationAge_ja: "新生代 第四紀",
          lithology_ja: "地すべり堆積物",
          value: "e7385d",
        }),
      }),
    );

    await page.goto("/");
    await expect(page.locator(".leaflet-container")).toBeVisible();

    await page.getByLabel("シームレス地質図V2").check();
    await page.locator("#map").click({ position: { x: 195, y: 150 } });

    await expect(page.locator(".geology-legend-popup")).toBeVisible();
    await expect(page.locator(".geology-legend-popup")).toContainText("地すべり堆積物");
  });

  test("aist-geologyオーバーレイがOFFのままでは地図をタップしても凡例ポップアップは表示されない（Requirement 21.4）", async ({
    page,
  }) => {
    let requested = false;
    await page.route("https://gbank.gsj.jp/seamless/v2/api/1.3/legend.json**", (route) => {
      requested = true;
      return route.fulfill({ status: 200, contentType: "application/json", body: "{}" });
    });

    await page.goto("/");
    await expect(page.locator(".leaflet-container")).toBeVisible();

    await page.locator("#map").click({ position: { x: 195, y: 150 } });
    await page.waitForTimeout(300);

    expect(requested).toBe(false);
    await expect(page.locator(".geology-legend-popup")).toHaveCount(0);
  });

  test("凡例データが存在しない地点（空オブジェクト応答）ではポップアップを表示しない（Requirement 21.3）", async ({
    page,
  }) => {
    await page.route("https://gbank.gsj.jp/seamless/v2/api/1.3/legend.json**", (route) =>
      route.fulfill({ status: 200, contentType: "application/json", body: "{}" }),
    );

    await page.goto("/");
    await page.getByLabel("シームレス地質図V2").check();
    await page.locator("#map").click({ position: { x: 195, y: 150 } });
    await page.waitForTimeout(300);

    await expect(page.locator(".geology-legend-popup")).toHaveCount(0);
  });

  test("観察メモ配置モード中は凡例ポップアップを表示しない（Requirement 21.5）", async ({
    page,
  }) => {
    let requested = false;
    await page.route("https://gbank.gsj.jp/seamless/v2/api/1.3/legend.json**", (route) => {
      requested = true;
      return route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ title: "テスト凡例" }),
      });
    });

    await page.goto("/");
    await page.getByLabel("シームレス地質図V2").check();
    await page.locator(".memo-control__toggle").click();
    await page.locator("#map").click({ position: { x: 195, y: 150 } });
    await page.waitForTimeout(300);

    expect(requested).toBe(false);
    await expect(page.locator(".geology-legend-popup")).toHaveCount(0);
  });
});
