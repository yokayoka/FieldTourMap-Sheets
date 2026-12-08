import { describe, expect, it } from "vitest";
import { detectTileFormat } from "./tileFormat";

describe("detectTileFormat", () => {
  it("URLが.geojsonで終わる場合はgeojsonと判定する", () => {
    expect(
      detectTileFormat(
        "https://cyberjapandata.gsi.go.jp/xyz/experimental_landformclassification1/{z}/{x}/{y}.geojson",
      ),
    ).toBe("geojson");
  });

  it("画像タイルのURLはrasterと判定する", () => {
    expect(detectTileFormat("https://example.com/{z}/{x}/{y}.png")).toBe("raster");
    expect(detectTileFormat("https://example.com/{z}/{x}/{y}.jpg")).toBe("raster");
  });

  it("拡張子のないURLはrasterと判定する（既存の画像タイルの扱いを変えない）", () => {
    expect(detectTileFormat("https://example.com/tiles/{z}/{x}/{y}")).toBe("raster");
  });

  it("クエリ文字列・ハッシュは除いて判定する", () => {
    expect(detectTileFormat("https://example.com/{z}/{x}/{y}.geojson?key=abc")).toBe("geojson");
    expect(detectTileFormat("https://example.com/{z}/{x}/{y}.geojson#v1")).toBe("geojson");
  });

  it("拡張子の大文字小文字・前後の空白は区別しない", () => {
    expect(detectTileFormat("  https://example.com/{z}/{x}/{y}.GeoJSON\t")).toBe("geojson");
  });
});
