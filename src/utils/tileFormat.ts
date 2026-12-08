export type TileFormat = "raster" | "geojson";

/**
 * レイヤーのタイル形式をURLテンプレートの拡張子から判定する（Requirement 22.1）。
 * スプレッドシートに列を追加せずに済むよう、`.geojson`で終わるものだけを
 * GeoJSONタイルとし、それ以外（拡張子なしを含む）は従来どおり画像タイルとする。
 */
export function detectTileFormat(urlTemplate: string): TileFormat {
  const path = urlTemplate.trim().split(/[?#]/)[0];
  return path.toLowerCase().endsWith(".geojson") ? "geojson" : "raster";
}
