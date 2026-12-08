import { describe, expect, it } from "vitest";
import { normalizeHexColor } from "./color";

describe("normalizeHexColor", () => {
  it("#rrggbb・#rgb形式の色を受け付け、前後の空白を除去する", () => {
    expect(normalizeHexColor("#e0301e")).toBe("#e0301e");
    expect(normalizeHexColor(" #F80\t")).toBe("#F80");
  });

  it("空欄・未指定・色として解釈できない値はundefined（既定色に倒す）", () => {
    expect(normalizeHexColor("")).toBeUndefined();
    expect(normalizeHexColor(undefined)).toBeUndefined();
    expect(normalizeHexColor("red")).toBeUndefined();
    expect(normalizeHexColor("e0301e")).toBeUndefined();
    expect(normalizeHexColor("#e0301")).toBeUndefined();
    expect(normalizeHexColor("#zzzzzz")).toBeUndefined();
  });
});
