/**
 * GeoJSONタイル（Requirement 22）の描画・タップ判定に必要な最小限の
 * ジオメトリ計算。Leafletに依存しない純粋関数とする。
 */

export type Position = [number, number] | number[];

export type Geometry =
  | { type: "Point"; coordinates: Position }
  | { type: "MultiPoint"; coordinates: Position[] }
  | { type: "LineString"; coordinates: Position[] }
  | { type: "MultiLineString"; coordinates: Position[][] }
  | { type: "Polygon"; coordinates: Position[][] }
  | { type: "MultiPolygon"; coordinates: Position[][][] };

export interface Feature {
  type: "Feature";
  geometry: Geometry | null;
  properties: Record<string, unknown> | null;
}

export interface FeatureCollection {
  type: "FeatureCollection";
  features: Feature[];
}

export interface TileCoords {
  z: number;
  x: number;
  y: number;
}

export const TILE_SIZE = 256;

/** 経緯度をズームzの世界ピクセル座標（Webメルカトル、左上原点）に変換する。 */
function lngLatToWorldPixel(lng: number, lat: number, z: number): [number, number] {
  const worldSize = TILE_SIZE * 2 ** z;
  const sinLat = Math.sin((lat * Math.PI) / 180);
  const worldX = ((lng + 180) / 360) * worldSize;
  const worldY = (0.5 - Math.log((1 + sinLat) / (1 - sinLat)) / (4 * Math.PI)) * worldSize;
  return [worldX, worldY];
}

/** 経緯度を、指定タイルの左上を原点とするピクセル座標に変換する。 */
export function lngLatToTilePixel(lng: number, lat: number, tile: TileCoords): [number, number] {
  const [worldX, worldY] = lngLatToWorldPixel(lng, lat, tile.z);
  return [worldX - tile.x * TILE_SIZE, worldY - tile.y * TILE_SIZE];
}

/** ズームzで経緯度を含むタイルの番号を返す。 */
export function lngLatToTileCoords(lng: number, lat: number, z: number): TileCoords {
  const [worldX, worldY] = lngLatToWorldPixel(lng, lat, z);
  return { z, x: Math.floor(worldX / TILE_SIZE), y: Math.floor(worldY / TILE_SIZE) };
}

/** レイキャスティング法による点のリング内判定。 */
function pointInRing(point: Position, ring: Position[]): boolean {
  const [px, py] = point;
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    const crosses = yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi;
    if (crosses) inside = !inside;
  }
  return inside;
}

/** 外周リングに含まれ、かつどの穴にも含まれない場合にtrue。 */
function pointInPolygon(point: Position, rings: Position[][]): boolean {
  const [outer, ...holes] = rings;
  if (!outer || !pointInRing(point, outer)) return false;
  return !holes.some((hole) => pointInRing(point, hole));
}

/** 点（[経度, 緯度]）が面ジオメトリに含まれるか。面でないジオメトリは常にfalse。 */
export function pointInGeometry(point: Position, geometry: Geometry): boolean {
  switch (geometry.type) {
    case "Polygon":
      return pointInPolygon(point, geometry.coordinates);
    case "MultiPolygon":
      return geometry.coordinates.some((rings) => pointInPolygon(point, rings));
    default:
      return false;
  }
}
