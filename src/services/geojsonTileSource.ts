import type { FeatureCollection, TileCoords } from "../utils/geojsonGeometry";

export interface GeoJsonTileSourceOptions {
  fetchFn?: typeof fetch;
  /** メモリに保持するタイル数の上限（超えたら古いものから破棄）。 */
  maxCachedTiles?: number;
}

const DEFAULT_MAX_CACHED_TILES = 256;

function emptyCollection(): FeatureCollection {
  return { type: "FeatureCollection", features: [] };
}

function isFeatureCollection(value: unknown): value is FeatureCollection {
  return (
    typeof value === "object" &&
    value !== null &&
    (value as { type?: unknown }).type === "FeatureCollection" &&
    Array.isArray((value as { features?: unknown }).features)
  );
}

/**
 * GeoJSONタイル（Requirement 22）の取得とメモリキャッシュ。描画（GeoJsonTileLayer）と
 * タップ判定で同じタイルを共有し、再取得しない。404は「データなし」（空）、その他の
 * 失敗はnull（描画省略。キャッシュしないので次回は再取得する）とする（Requirement 22.6）。
 */
export class GeoJsonTileSource {
  private readonly urlTemplate: string;
  private readonly fetchFn: typeof fetch;
  private readonly maxCachedTiles: number;
  private readonly cache = new Map<string, Promise<FeatureCollection | null>>();

  constructor(urlTemplate: string, options: GeoJsonTileSourceOptions = {}) {
    this.urlTemplate = urlTemplate;
    // ネイティブfetchを素の関数参照で呼ぶと"Illegal invocation"になるため、
    // アロー関数でラップする（他サービスと同じ既知の不具合パターン）。
    this.fetchFn = options.fetchFn ?? ((...args) => fetch(...args));
    this.maxCachedTiles = options.maxCachedTiles ?? DEFAULT_MAX_CACHED_TILES;
  }

  tileUrl({ z, x, y }: TileCoords): string {
    return this.urlTemplate
      .replace("{z}", String(z))
      .replace("{x}", String(x))
      .replace("{y}", String(y));
  }

  getTile(coords: TileCoords): Promise<FeatureCollection | null> {
    const url = this.tileUrl(coords);
    const cached = this.cache.get(url);
    if (cached) return cached;

    const pending = this.fetchTile(url).then((result) => {
      // 一時的な失敗はキャッシュせず、次回の表示・タップで再取得できるようにする。
      if (result === null) this.cache.delete(url);
      return result;
    });
    this.cache.set(url, pending);
    this.evictOldest();
    return pending;
  }

  private async fetchTile(url: string): Promise<FeatureCollection | null> {
    let response: Response;
    try {
      response = await this.fetchFn(url);
    } catch {
      return null;
    }
    if (response.status === 404) return emptyCollection();
    if (!response.ok) return null;

    try {
      const data: unknown = await response.json();
      return isFeatureCollection(data) ? data : null;
    } catch {
      return null;
    }
  }

  private evictOldest(): void {
    while (this.cache.size > this.maxCachedTiles) {
      const oldestKey = this.cache.keys().next().value;
      if (oldestKey === undefined) return;
      this.cache.delete(oldestKey);
    }
  }
}
