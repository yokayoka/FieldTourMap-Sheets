import { describe, expect, it } from "vitest";
import { resolveMaxNativeZoom } from "./nativeZoom";

describe("resolveMaxNativeZoom (Requirement 22.5, 22.13)", () => {
  it("uses maxZoom when maxNativeZoom is not specified", () => {
    expect(resolveMaxNativeZoom({ maxZoom: 18 })).toBe(18);
  });

  it("uses maxNativeZoom when it is below maxZoom", () => {
    expect(resolveMaxNativeZoom({ maxZoom: 18, maxNativeZoom: 16 })).toBe(16);
  });

  it("caps maxNativeZoom at maxZoom", () => {
    expect(resolveMaxNativeZoom({ maxZoom: 16, maxNativeZoom: 18 })).toBe(16);
  });

  it("caps at the dataset limit (e.g. landform classification = 16)", () => {
    expect(resolveMaxNativeZoom({ maxZoom: 18 }, 16)).toBe(16);
    expect(resolveMaxNativeZoom({ maxZoom: 18, maxNativeZoom: 15 }, 16)).toBe(15);
    expect(resolveMaxNativeZoom({ maxZoom: 15 }, 16)).toBe(15);
  });
});
