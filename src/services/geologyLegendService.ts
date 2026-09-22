import type { GeologyLegend, LatLng } from "../types/config";

export interface GeologyLegendServiceOptions {
  fetchFn?: typeof fetch;
}

/**
 * 産総研シームレス地質図V2の凡例取得Web API（Requirement 21）。
 * https://gbank.gsj.jp/seamless/v2/api/1.3/legend.json?point={lat},{lng}
 */
export class GeologyLegendService {
  private readonly fetchFn: typeof fetch;

  constructor(options: GeologyLegendServiceOptions = {}) {
    // ネイティブfetchはwindowにバインドされていないとメソッド呼び出し
    // （this.fetchFn(url)）で"Illegal invocation"になるため、アロー関数で
    // ラップする（PublicSheetProjectLoader・OfflineCacheServiceと同じ既知の不具合パターン）。
    this.fetchFn = options.fetchFn ?? ((...args) => fetch(...args));
  }

  /**
   * 該当地点に凡例データが無い場合（APIが空オブジェクトを返す）、
   * および通信エラー・エラーステータスの場合はnullを返す（Requirement 21.3）。
   */
  async fetchLegendAt(point: LatLng): Promise<GeologyLegend | null> {
    const url = `https://gbank.gsj.jp/seamless/v2/api/1.3/legend.json?point=${point.lat},${point.lng}`;

    let response: Response;
    try {
      response = await this.fetchFn(url);
    } catch {
      return null;
    }
    if (!response.ok) return null;

    let data: Record<string, unknown>;
    try {
      data = (await response.json()) as Record<string, unknown>;
    } catch {
      return null;
    }

    if (typeof data.title !== "string") return null;

    return {
      title: data.title,
      symbol: String(data.symbol ?? ""),
      formationAge: String(data.formationAge_ja ?? ""),
      lithology: String(data.lithology_ja ?? ""),
      colorHex: String(data.value ?? ""),
    };
  }
}
