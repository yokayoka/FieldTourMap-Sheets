import { describe, expect, it } from "vitest";
import {
  LANDFORM_CLASSES,
  LANDFORM_NATIVE_MAX_ZOOM,
  isLandformClassificationUrl,
  lookupLandformClass,
} from "./landformClassification";

describe("isLandformClassificationUrl", () => {
  it("国土地理院の地形分類（自然地形）タイルのURLを判定する", () => {
    expect(
      isLandformClassificationUrl(
        "https://cyberjapandata.gsi.go.jp/xyz/experimental_landformclassification1/{z}/{x}/{y}.geojson",
      ),
    ).toBe(true);
  });

  it("その他のURLはfalse", () => {
    expect(isLandformClassificationUrl("https://example.com/{z}/{x}/{y}.geojson")).toBe(false);
    expect(
      isLandformClassificationUrl("https://cyberjapandata.gsi.go.jp/xyz/std/{z}/{x}/{y}.png"),
    ).toBe(false);
  });
});

describe("lookupLandformClass", () => {
  it("土地条件図由来の5桁コードを分類名・配色に対応付ける", () => {
    expect(lookupLandformClass("10206")).toEqual({ name: "地すべり地形", color: "#cc99ff" });
    expect(lookupLandformClass("10501")).toEqual({ name: "扇状地", color: "#cacc60" });
  });

  it("治水地形分類図由来の7桁コードを分類名・配色に対応付ける", () => {
    expect(lookupLandformClass("3030101")).toEqual({
      name: "氾濫平野・海岸平野",
      color: "#bbff99",
    });
    expect(lookupLandformClass("5010201")).toEqual({ name: "水部", color: "#e5ffff" });
  });

  it("数値のコードも受け付ける", () => {
    expect(lookupLandformClass(3040201)).toEqual({ name: "旧河道", color: "#6099f0" });
  });

  it("凡例対応表にないコード・空値はundefined", () => {
    expect(lookupLandformClass("99999")).toBeUndefined();
    expect(lookupLandformClass(undefined)).toBeUndefined();
    expect(lookupLandformClass(null)).toBeUndefined();
  });
});

describe("LANDFORM_CLASSES", () => {
  it("凡例対応表の22分類を持ち、コードの重複がない", () => {
    expect(LANDFORM_CLASSES).toHaveLength(22);
    const allCodes = LANDFORM_CLASSES.flatMap((entry) => entry.codes);
    expect(new Set(allCodes).size).toBe(allCodes.length);
  });

  it("データが存在するズームの上限は16", () => {
    expect(LANDFORM_NATIVE_MAX_ZOOM).toBe(16);
  });
});
