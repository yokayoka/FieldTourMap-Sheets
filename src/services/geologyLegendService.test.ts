import { describe, expect, it, vi } from "vitest";
import { GeologyLegendService } from "./geologyLegendService";

function jsonResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: async () => body,
  } as Response;
}

describe("GeologyLegendService", () => {
  it("指定地点の凡例情報（緯度経度をpointパラメータとして付与）を取得する", async () => {
    const fetchFn = vi.fn(async () =>
      jsonResponse({
        title: "新生代 第四紀, 地すべり堆積物",
        symbol: "Q22-H_sdd",
        formationAge_ja: "新生代 第四紀",
        lithology_ja: "地すべり堆積物",
        value: "e7385d",
      }),
    );
    const service = new GeologyLegendService({ fetchFn });

    const result = await service.fetchLegendAt({ lat: 37.42536721, lng: 136.9992671 });

    expect(fetchFn).toHaveBeenCalledWith(
      "https://gbank.gsj.jp/seamless/v2/api/1.3/legend.json?point=37.42536721,136.9992671",
    );
    expect(result).toEqual({
      title: "新生代 第四紀, 地すべり堆積物",
      symbol: "Q22-H_sdd",
      formationAge: "新生代 第四紀",
      lithology: "地すべり堆積物",
      colorHex: "e7385d",
    });
  });

  it("凡例データが存在しない地点では空オブジェクトが返るためnullを返す", async () => {
    const fetchFn = vi.fn(async () => jsonResponse({}));
    const service = new GeologyLegendService({ fetchFn });

    const result = await service.fetchLegendAt({ lat: 0, lng: 0 });

    expect(result).toBeNull();
  });

  it("APIがエラーステータスを返した場合はnullを返す（アプリを停止させない）", async () => {
    const fetchFn = vi.fn(async () => jsonResponse({ error: "Bad Request" }, 400));
    const service = new GeologyLegendService({ fetchFn });

    const result = await service.fetchLegendAt({ lat: 37.4, lng: 136.9 });

    expect(result).toBeNull();
  });

  it("通信エラー（fetch自体の失敗）の場合はnullを返す", async () => {
    const fetchFn = vi.fn(async () => {
      throw new Error("network error");
    });
    const service = new GeologyLegendService({ fetchFn });

    const result = await service.fetchLegendAt({ lat: 37.4, lng: 136.9 });

    expect(result).toBeNull();
  });
});
