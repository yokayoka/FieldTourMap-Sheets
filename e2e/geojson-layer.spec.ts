import { test, expect, type Page } from "@playwright/test";
import { layersToSheet, mergeTourIntoSheets } from "../src/services/googleSheetsRowMapping";
import type { LayerDefinition, TourConfig } from "../src/types/config";
import { lngLatToTileCoords } from "../src/utils/geojsonGeometry";
import { rowsToCsvText } from "./support/csv";

const PROJECT_ID = "geojson-layer-sheet-id";
const CENTER = { lat: 37.4, lng: 136.9 };
const ZOOM = 15;

const layers: LayerDefinition[] = [
  {
    id: "base",
    name: "ベースマップ",
    type: "base",
    urlTemplate: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution: "base",
    opacity: 1,
    minZoom: 2,
    maxZoom: 19,
    defaultVisible: true,
  },
  {
    id: "gsi-landform",
    name: "地理院地形分類",
    type: "overlay",
    // 実際の主催者シートと同じく、先頭にタブ文字が混入したURL（Requirement 22.9）
    urlTemplate:
      "\thttps://cyberjapandata.gsi.go.jp/xyz/experimental_landformclassification1/{z}/{x}/{y}.geojson",
    attribution: "地理院タイル（国土地理院）",
    opacity: 0.6,
    minZoom: 15,
    maxZoom: 16,
    defaultVisible: false,
  },
  {
    id: "landslide",
    name: "地すべり（崩壊判読）",
    type: "overlay",
    urlTemplate:
      "https://yokayoka.github.io/FieldTourMap-VectorTiles/tiles/noto2024_rinya_hokubu/landslide/{z}/{x}/{y}.geojson",
    attribution: "林野庁",
    opacity: 0.6,
    minZoom: 14,
    maxZoom: 16,
    defaultVisible: false,
    color: "#e0301e",
  },
  {
    id: "runout-z18",
    name: "流下域（ズーム18まで）",
    type: "overlay",
    urlTemplate:
      "https://yokayoka.github.io/FieldTourMap-VectorTiles/tiles/noto2024_rinya_hokubu/runout/{z}/{x}/{y}.geojson",
    attribution: "林野庁",
    opacity: 0.6,
    minZoom: 14,
    maxZoom: 18,
    maxNativeZoom: 16,
    defaultVisible: false,
    color: "#e0301e",
  },
];

const tour: TourConfig = {
  id: "landform-tour",
  title: "地形分類の巡検",
  description: "",
  layerIds: ["base"],
  pois: [],
  routes: [],
};

/** CENTERを中心とする扇状地（code 10501）のポリゴン。 */
const fanPolygon = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      properties: { code: "10501" },
      geometry: {
        type: "Polygon",
        coordinates: [
          [
            [CENTER.lng - 0.002, CENTER.lat - 0.002],
            [CENTER.lng + 0.002, CENTER.lat - 0.002],
            [CENTER.lng + 0.002, CENTER.lat + 0.002],
            [CENTER.lng - 0.002, CENTER.lat + 0.002],
            [CENTER.lng - 0.002, CENTER.lat - 0.002],
          ],
        ],
      },
    },
  ],
};

async function mockProject(page: Page): Promise<void> {
  const merged = mergeTourIntoSheets({}, tour);
  const sheets: Record<string, string[][]> = {
    Layers: layersToSheet(layers),
    Tours: merged.Tours ?? [],
    POIs: merged.POIs ?? [],
    Media: merged.Media ?? [],
    ReferencePapers: merged.ReferencePapers ?? [],
    Routes: merged.Routes ?? [],
    RoutePoints: merged.RoutePoints ?? [],
  };
  await page.route(
    (url) => url.hostname === "docs.google.com",
    (route) => {
      const rows = sheets[new URL(route.request().url()).searchParams.get("sheet") ?? ""];
      return route.fulfill({
        status: rows ? 200 : 404,
        contentType: "text/csv",
        headers: { "Access-Control-Allow-Origin": "*" },
        body: rows ? rowsToCsvText(rows) : "",
      });
    },
  );
}

/**
 * 地形分類タイルのモック。中心のタイルだけデータを返し、右隣は500（取得失敗）、
 * それ以外は404（データなし）とする。
 */
async function mockLandformTiles(page: Page): Promise<string[]> {
  const requested: string[] = [];
  const center = lngLatToTileCoords(CENTER.lng, CENTER.lat, ZOOM);
  await page.route(
    (url) => url.pathname.includes("/experimental_landformclassification1/"),
    (route) => {
      const path = new URL(route.request().url()).pathname;
      requested.push(path);
      const [z, x, y] = path.replace(".geojson", "").split("/").slice(-3).map(Number);
      const headers = { "Access-Control-Allow-Origin": "*" };
      if (z === center.z && x === center.x && y === center.y) {
        return route.fulfill({ status: 200, headers, json: fanPolygon });
      }
      if (z === center.z && x === center.x + 1 && y === center.y) {
        return route.fulfill({ status: 500, headers, body: "error" });
      }
      return route.fulfill({ status: 404, headers, body: "" });
    },
  );
  return requested;
}

function viewUrl(overlay?: string, zoom = ZOOM): string {
  const params = new URLSearchParams({
    project: PROJECT_ID,
    lat: String(CENTER.lat),
    lng: String(CENTER.lng),
    zoom: String(zoom),
    base: "base",
  });
  if (overlay) params.set("overlay", overlay);
  return `/?${params.toString()}`;
}

test.describe("GeoJSONタイルのオーバーレイ（Requirement 22）", () => {
  test.beforeEach(async ({ page }) => {
    await mockProject(page);
  });

  test("ONにするとGeoJSONタイルを取得してCanvasに描画し、404・500でも灰色表示やエラーにならない", async ({
    page,
  }) => {
    const requested = await mockLandformTiles(page);
    const pageErrors: string[] = [];
    page.on("pageerror", (error) => pageErrors.push(String(error)));

    await page.goto(viewUrl());
    await page.getByRole("checkbox", { name: "地理院地形分類" }).check();

    const drawnTile = page.locator(
      ".geojson-tile-layer canvas.leaflet-tile[data-feature-count='1']",
    );
    await expect(drawnTile).toHaveCount(1);
    expect(requested.length).toBeGreaterThan(1);
    expect(requested.every((path) => path.startsWith("/xyz/"))).toBe(true);
    await expect(page.locator(".tile-error")).toHaveCount(0);
    expect(pageErrors).toEqual([]);
  });

  test("地形分類のポリゴンは凡例の配色で塗られる（Requirement 22.3）", async ({ page }) => {
    await mockLandformTiles(page);
    await page.goto(viewUrl("gsi-landform"));

    const drawnTile = page.locator(
      ".geojson-tile-layer canvas.leaflet-tile[data-feature-count='1']",
    );
    await expect(drawnTile).toHaveCount(1);

    // 扇状地の配色 #cacc60 = rgb(202, 204, 96) で塗られた画素があること
    const hasFanColor = await drawnTile.evaluate((canvas: HTMLCanvasElement) => {
      const data = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height).data;
      for (let i = 0; i < data.length; i += 4) {
        if (data[i] === 202 && data[i + 1] === 204 && data[i + 2] === 96 && data[i + 3] > 0) {
          return true;
        }
      }
      return false;
    });
    expect(hasFanColor).toBe(true);
  });

  test("ON時に地図をタップすると、その地点の地形分類名をポップアップ表示する（Requirement 22.7）", async ({
    page,
  }) => {
    await mockLandformTiles(page);
    await page.goto(viewUrl("gsi-landform"));
    await expect(
      page.locator(".geojson-tile-layer canvas.leaflet-tile[data-feature-count='1']"),
    ).toHaveCount(1);

    // 地図の中心＝CENTER（扇状地ポリゴンの中心）をタップする
    await page.locator("#map").click();

    await expect(page.locator(".landform-popup")).toHaveText("扇状地");
  });

  test("地物のない地点・OFF時・観察メモ配置モード中はポップアップを表示しない（22.7, 22.8）", async ({
    page,
  }) => {
    await mockLandformTiles(page);
    await page.goto(viewUrl("gsi-landform"));
    await expect(
      page.locator(".geojson-tile-layer canvas.leaflet-tile[data-feature-count='1']"),
    ).toHaveCount(1);
    const mapBox = (await page.locator("#map").boundingBox())!;
    const center = { x: mapBox.width / 2, y: mapBox.height / 2 };

    // ポリゴンの外側（中心から右へ150px ≒ 500m）
    await page.locator("#map").click({ position: { x: center.x + 150, y: center.y } });
    await page.waitForTimeout(300);
    await expect(page.locator(".landform-popup")).toHaveCount(0);

    // 観察メモ配置モード中
    await page.locator(".memo-control__toggle").click();
    await page.locator("#map").click({ position: center });
    await page.waitForTimeout(300);
    await expect(page.locator(".landform-popup")).toHaveCount(0);
    await page.keyboard.press("Escape");

    // OFF時
    await page.reload();
    await page.getByRole("checkbox", { name: "地理院地形分類" }).uncheck();
    await page.locator("#map").click({ position: center });
    await page.waitForTimeout(300);
    await expect(page.locator(".landform-popup")).toHaveCount(0);
  });

  test("color列を指定したGeoJSONタイルはその色で塗られる（Requirement 22.11）", async ({ page }) => {
    const center = lngLatToTileCoords(CENTER.lng, CENTER.lat, ZOOM);
    await page.route(
      (url) => url.pathname.includes("/FieldTourMap-VectorTiles/"),
      (route) => {
        const [z, x, y] = new URL(route.request().url()).pathname
          .replace(".geojson", "")
          .split("/")
          .slice(-3)
          .map(Number);
        const headers = { "Access-Control-Allow-Origin": "*" };
        // 地物の属性は崩壊判読データ（地すべり）と同じ形
        const body = {
          ...fanPolygon,
          features: fanPolygon.features.map((feature) => ({
            ...feature,
            properties: { 市町村CD: "204", 地すべりID: 1, 面積_m2: 944.4, 巨石有無: 0 },
          })),
        };
        return z === center.z && x === center.x && y === center.y
          ? route.fulfill({ status: 200, headers, json: body })
          : route.fulfill({ status: 404, headers, body: "" });
      },
    );
    await page.goto(viewUrl("landslide"));

    const drawnTile = page.locator(
      ".geojson-tile-layer canvas.leaflet-tile[data-feature-count='1']",
    );
    await expect(drawnTile).toHaveCount(1);
    // #e0301e = rgb(224, 48, 30) で塗られた画素があること
    const hasLayerColor = await drawnTile.evaluate((canvas: HTMLCanvasElement) => {
      const data = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height).data;
      for (let i = 0; i < data.length; i += 4) {
        if (data[i] === 224 && data[i + 1] === 48 && data[i + 2] === 30 && data[i + 3] > 0) {
          return true;
        }
      }
      return false;
    });
    expect(hasLayerColor).toBe(true);
  });

  test("maxNativeZoom列を指定すると、それより拡大した表示ではそのズームのタイルを拡大して描画する（Requirement 22.13）", async ({
    page,
  }) => {
    const requestedZooms = new Set<number>();
    const center16 = lngLatToTileCoords(CENTER.lng, CENTER.lat, 16);
    await page.route(
      (url) => url.pathname.includes("/FieldTourMap-VectorTiles/"),
      (route) => {
        const [z, x, y] = new URL(route.request().url()).pathname
          .replace(".geojson", "")
          .split("/")
          .slice(-3)
          .map(Number);
        requestedZooms.add(z);
        const headers = { "Access-Control-Allow-Origin": "*" };
        return z === 16 && x === center16.x && y === center16.y
          ? route.fulfill({ status: 200, headers, json: fanPolygon })
          : route.fulfill({ status: 404, headers, body: "" });
      },
    );
    await page.goto(viewUrl("runout-z18", 18));

    await expect(
      page.locator(".geojson-tile-layer canvas.leaflet-tile[data-feature-count='1']"),
    ).toHaveCount(1);
    expect([...requestedZooms]).toEqual([16]);
  });
});
