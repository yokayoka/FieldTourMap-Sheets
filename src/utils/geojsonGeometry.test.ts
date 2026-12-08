import { describe, expect, it } from "vitest";
import { lngLatToTilePixel, pointInGeometry, type Geometry } from "./geojsonGeometry";

describe("lngLatToTilePixel", () => {
  it("ズーム0の唯一のタイルで、経緯度0,0は中心(128,128)になる", () => {
    const [px, py] = lngLatToTilePixel(0, 0, { z: 0, x: 0, y: 0 });
    expect(px).toBeCloseTo(128);
    expect(py).toBeCloseTo(128);
  });

  it("ズーム0のタイル左上はWebメルカトルの北西端", () => {
    const [px, py] = lngLatToTilePixel(-180, 85.0511287798, { z: 0, x: 0, y: 0 });
    expect(px).toBeCloseTo(0);
    expect(py).toBeCloseTo(0, 3);
  });

  it("タイルの原点を差し引いたピクセル座標を返す", () => {
    // ズーム1の右上タイル(1,0)から見ると、経緯度0,0は左下の角
    const [px, py] = lngLatToTilePixel(0, 0, { z: 1, x: 1, y: 0 });
    expect(px).toBeCloseTo(0);
    expect(py).toBeCloseTo(256);
  });
});

const square = (minLng: number, minLat: number, size: number): [number, number][] => [
  [minLng, minLat],
  [minLng + size, minLat],
  [minLng + size, minLat + size],
  [minLng, minLat + size],
  [minLng, minLat],
];

describe("pointInGeometry", () => {
  const polygon: Geometry = { type: "Polygon", coordinates: [square(137, 37, 1)] };

  it("Polygonの内側の点はtrue、外側はfalse", () => {
    expect(pointInGeometry([137.5, 37.5], polygon)).toBe(true);
    expect(pointInGeometry([138.5, 37.5], polygon)).toBe(false);
  });

  it("穴（内側のリング）の中の点はfalse", () => {
    const withHole: Geometry = {
      type: "Polygon",
      coordinates: [square(137, 37, 1), square(137.25, 37.25, 0.5)],
    };
    expect(pointInGeometry([137.5, 37.5], withHole)).toBe(false);
    expect(pointInGeometry([137.1, 37.1], withHole)).toBe(true);
  });

  it("MultiPolygonはいずれかのポリゴンに含まれればtrue", () => {
    const multi: Geometry = {
      type: "MultiPolygon",
      coordinates: [[square(137, 37, 1)], [square(139, 37, 1)]],
    };
    expect(pointInGeometry([139.5, 37.5], multi)).toBe(true);
    expect(pointInGeometry([138.5, 37.5], multi)).toBe(false);
  });

  it("面でないジオメトリはfalse", () => {
    expect(pointInGeometry([137, 37], { type: "Point", coordinates: [137, 37] })).toBe(false);
    expect(
      pointInGeometry([137, 37], {
        type: "LineString",
        coordinates: [
          [136, 37],
          [138, 37],
        ],
      }),
    ).toBe(false);
  });
});
