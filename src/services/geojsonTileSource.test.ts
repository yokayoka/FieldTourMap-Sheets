import { describe, expect, it, vi } from "vitest";
import { GeoJsonTileSource } from "./geojsonTileSource";

const TEMPLATE = "https://example.com/tiles/{z}/{x}/{y}.geojson";

const collection = {
  type: "FeatureCollection",
  features: [
    {
      type: "Feature",
      geometry: { type: "Point", coordinates: [137, 37] },
      properties: { code: "10501" },
    },
  ],
};

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as Response;
}

describe("GeoJsonTileSource", () => {
  it("URLテンプレートにz/x/yを埋めて取得し、FeatureCollectionを返す", async () => {
    const fetchFn = vi.fn(async () => jsonResponse(collection));
    const source = new GeoJsonTileSource(TEMPLATE, { fetchFn });

    const result = await source.getTile({ z: 15, x: 28850, y: 12700 });

    expect(fetchFn).toHaveBeenCalledWith("https://example.com/tiles/15/28850/12700.geojson");
    expect(result).toEqual(collection);
  });

  it("同じタイルは再取得しない（描画とタップ判定で共有する）", async () => {
    const fetchFn = vi.fn(async () => jsonResponse(collection));
    const source = new GeoJsonTileSource(TEMPLATE, { fetchFn });

    await Promise.all([
      source.getTile({ z: 15, x: 1, y: 2 }),
      source.getTile({ z: 15, x: 1, y: 2 }),
    ]);
    await source.getTile({ z: 15, x: 1, y: 2 });

    expect(fetchFn).toHaveBeenCalledTimes(1);
  });

  it("404はデータなしとして空のFeatureCollectionを返す（Requirement 22.6）", async () => {
    const source = new GeoJsonTileSource(TEMPLATE, {
      fetchFn: async () => jsonResponse("not found", 404),
    });

    expect(await source.getTile({ z: 15, x: 1, y: 2 })).toEqual({
      type: "FeatureCollection",
      features: [],
    });
  });

  it("404以外のエラーステータス・通信エラーはnullを返し、次回は再取得する", async () => {
    const fetchFn = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(jsonResponse("error", 500))
      .mockRejectedValueOnce(new TypeError("network error"))
      .mockResolvedValueOnce(jsonResponse(collection));
    const source = new GeoJsonTileSource(TEMPLATE, { fetchFn });
    const coords = { z: 15, x: 1, y: 2 };

    expect(await source.getTile(coords)).toBeNull();
    expect(await source.getTile(coords)).toBeNull();
    expect(await source.getTile(coords)).toEqual(collection);
    expect(fetchFn).toHaveBeenCalledTimes(3);
  });

  it("FeatureCollectionでない応答・JSONとして不正な応答はnull", async () => {
    const notCollection = new GeoJsonTileSource(TEMPLATE, {
      fetchFn: async () => jsonResponse({ type: "Feature" }),
    });
    const invalidJson = new GeoJsonTileSource(TEMPLATE, {
      fetchFn: async () =>
        ({
          ok: true,
          status: 200,
          json: async () => {
            throw new SyntaxError("Unexpected token");
          },
        }) as unknown as Response,
    });

    expect(await notCollection.getTile({ z: 15, x: 1, y: 2 })).toBeNull();
    expect(await invalidJson.getTile({ z: 15, x: 1, y: 2 })).toBeNull();
  });

  it("キャッシュ上限を超えると古いタイルから破棄する", async () => {
    const fetchFn = vi.fn(async () => jsonResponse(collection));
    const source = new GeoJsonTileSource(TEMPLATE, { fetchFn, maxCachedTiles: 2 });

    await source.getTile({ z: 15, x: 1, y: 0 });
    await source.getTile({ z: 15, x: 2, y: 0 });
    await source.getTile({ z: 15, x: 3, y: 0 });
    await source.getTile({ z: 15, x: 1, y: 0 });

    expect(fetchFn).toHaveBeenCalledTimes(4);
  });
});
