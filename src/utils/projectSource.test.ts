import { describe, expect, it } from "vitest";
import { resolveProjectSource } from "./projectSource";

const DEFAULT_ID = "default-sheet-id";

describe("resolveProjectSource", () => {
  it("projectパラメータが既定IDと異なる場合は、そのIDを読み込み元かつ明示指定として扱う", () => {
    expect(resolveProjectSource("?project=other-sheet", DEFAULT_ID)).toEqual({
      spreadsheetId: "other-sheet",
      explicitProjectId: "other-sheet",
    });
  });

  it("既定IDが未設定でもprojectパラメータがあればそれを明示指定として読み込む", () => {
    expect(resolveProjectSource("?project=other-sheet", undefined)).toEqual({
      spreadsheetId: "other-sheet",
      explicitProjectId: "other-sheet",
    });
  });

  it("projectパラメータが既定IDと同じ場合は、パラメータなしと同じ扱い（明示指定なし）にする", () => {
    expect(resolveProjectSource(`?project=${DEFAULT_ID}`, DEFAULT_ID)).toEqual({
      spreadsheetId: DEFAULT_ID,
      explicitProjectId: undefined,
    });
  });

  it("projectパラメータがなければ既定IDを読み込む", () => {
    expect(resolveProjectSource("", DEFAULT_ID)).toEqual({
      spreadsheetId: DEFAULT_ID,
      explicitProjectId: undefined,
    });
  });

  it("projectパラメータが空文字の場合はパラメータなしと同じ扱いにする", () => {
    expect(resolveProjectSource("?project=", DEFAULT_ID)).toEqual({
      spreadsheetId: DEFAULT_ID,
      explicitProjectId: undefined,
    });
  });

  it("projectパラメータも既定IDもなければ、予備の静的JSONを読む（spreadsheetIdなし）", () => {
    expect(resolveProjectSource("?tour=sample-tour", undefined)).toEqual({
      spreadsheetId: undefined,
      explicitProjectId: undefined,
    });
  });

  it("既定IDが空文字・空白のみの場合は未設定として扱う", () => {
    expect(resolveProjectSource("", "")).toEqual({
      spreadsheetId: undefined,
      explicitProjectId: undefined,
    });
    expect(resolveProjectSource("", "   ")).toEqual({
      spreadsheetId: undefined,
      explicitProjectId: undefined,
    });
  });

  it("前後の空白は取り除いて比較する", () => {
    expect(resolveProjectSource(`?project=%20${DEFAULT_ID}%20`, ` ${DEFAULT_ID} `)).toEqual({
      spreadsheetId: DEFAULT_ID,
      explicitProjectId: undefined,
    });
  });
});
