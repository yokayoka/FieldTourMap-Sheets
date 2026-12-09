import L from "leaflet";
import type { LayerDefinition } from "../types/config";
import {
  TILE_SIZE,
  lngLatToTileCoords,
  lngLatToTilePixel,
  pointInGeometry,
  type Feature,
  type Geometry,
  type Position,
  type TileCoords,
} from "../utils/geojsonGeometry";
import { normalizeHexColor } from "../utils/color";
import { resolveMaxNativeZoom } from "../utils/nativeZoom";
import { GeoJsonTileSource } from "./geojsonTileSource";
import {
  LANDFORM_NATIVE_MAX_ZOOM,
  isLandformClassificationUrl,
  lookupLandformClass,
} from "./landformClassification";

/** color列のないGeoJSONタイル・地形分類の未知のコードの地物に使う既定色（Requirement 22.4, 22.11）。 */
export const DEFAULT_FEATURE_COLOR = "#3388ff";

type FeatureColorFn = (feature: Feature) => string;

function landformColor(feature: Feature): string {
  return lookupLandformClass(feature.properties?.code as string | undefined)?.color ??
    DEFAULT_FEATURE_COLOR;
}

function traceRing(ctx: CanvasRenderingContext2D, ring: Position[], tile: TileCoords): void {
  ring.forEach(([lng, lat], i) => {
    const [px, py] = lngLatToTilePixel(lng, lat, tile);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
  ctx.closePath();
}

function traceLine(ctx: CanvasRenderingContext2D, line: Position[], tile: TileCoords): void {
  line.forEach(([lng, lat], i) => {
    const [px, py] = lngLatToTilePixel(lng, lat, tile);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  });
}

function drawGeometry(
  ctx: CanvasRenderingContext2D,
  geometry: Geometry,
  tile: TileCoords,
  color: string,
): void {
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.beginPath();
  switch (geometry.type) {
    case "Polygon":
      geometry.coordinates.forEach((ring) => traceRing(ctx, ring, tile));
      // 穴（内側リング）を抜くためevenoddで塗る
      ctx.fill("evenodd");
      return;
    case "MultiPolygon":
      geometry.coordinates.forEach((rings) => rings.forEach((ring) => traceRing(ctx, ring, tile)));
      ctx.fill("evenodd");
      return;
    case "LineString":
      traceLine(ctx, geometry.coordinates, tile);
      ctx.lineWidth = 2;
      ctx.stroke();
      return;
    case "MultiLineString":
      geometry.coordinates.forEach((line) => traceLine(ctx, line, tile));
      ctx.lineWidth = 2;
      ctx.stroke();
      return;
    case "Point":
    case "MultiPoint": {
      const points = geometry.type === "Point" ? [geometry.coordinates] : geometry.coordinates;
      points.forEach(([lng, lat]) => {
        const [px, py] = lngLatToTilePixel(lng, lat, tile);
        ctx.moveTo(px + 3, py);
        ctx.arc(px, py, 3, 0, Math.PI * 2);
      });
      ctx.fill();
      return;
    }
  }
}

/**
 * GeoJSONタイル（1タイル＝1つのFeatureCollection）をCanvasに描画するレイヤー
 * （Requirement 22）。新規npm依存を追加せず、L.GridLayerを拡張して実装する。
 */
export class GeoJsonTileLayer extends L.GridLayer {
  /** 国土地理院の地形分類（自然地形）タイルか（タップ時の分類名表示に用いる）。 */
  readonly isLandformClassification: boolean;
  private readonly source: GeoJsonTileSource;
  private readonly colorOf: FeatureColorFn;
  private readonly nativeMaxZoom: number;

  constructor(definition: LayerDefinition, source = new GeoJsonTileSource(definition.urlTemplate)) {
    const isLandform = isLandformClassificationUrl(definition.urlTemplate);
    // データが存在するズームより拡大した表示では、そのズームのタイルを拡大して
    // 表示する（Requirement 22.5, 22.13）。
    const nativeMaxZoom = resolveMaxNativeZoom(
      definition,
      isLandform ? LANDFORM_NATIVE_MAX_ZOOM : undefined,
    );
    super({
      attribution: definition.attribution,
      opacity: definition.opacity,
      minZoom: definition.minZoom,
      maxZoom: definition.maxZoom,
      maxNativeZoom: nativeMaxZoom,
      tileSize: TILE_SIZE,
      className: "geojson-tile-layer",
    });
    this.isLandformClassification = isLandform;
    this.source = source;
    // 地形分類は凡例の配色を優先し、それ以外はシートのcolor列（未指定・不正なら既定色）
    // で塗る（Requirement 22.3, 22.11）。
    const layerColor = normalizeHexColor(definition.color) ?? DEFAULT_FEATURE_COLOR;
    this.colorOf = isLandform ? landformColor : () => layerColor;
    this.nativeMaxZoom = nativeMaxZoom;
  }

  createTile(coords: L.Coords, done: L.DoneCallback): HTMLElement {
    const canvas = L.DomUtil.create("canvas", "leaflet-tile") as HTMLCanvasElement;
    canvas.width = TILE_SIZE;
    canvas.height = TILE_SIZE;
    const tile: TileCoords = { z: coords.z, x: coords.x, y: coords.y };

    void this.source.getTile(tile).then((collection) => {
      const ctx = canvas.getContext("2d");
      // 取得失敗（null）・データなし（空）は何も描かない。灰色の代替表示は
      // 行わず、エラーとしても扱わない（Requirement 22.6）。
      if (ctx && collection) {
        collection.features.forEach((feature) => {
          if (feature.geometry) drawGeometry(ctx, feature.geometry, tile, this.colorOf(feature));
        });
      }
      canvas.dataset.featureCount = String(collection?.features.length ?? 0);
      done(undefined, canvas);
    });

    return canvas;
  }

  /**
   * 地点を含む面地物を返す（Requirement 22.7）。描画済みのタイルはキャッシュから
   * 引くため、通常は再取得しない。
   */
  async featureAt(latlng: L.LatLng, zoom: number): Promise<Feature | undefined> {
    const z = Math.min(Math.round(zoom), this.nativeMaxZoom);
    const collection = await this.source.getTile(lngLatToTileCoords(latlng.lng, latlng.lat, z));
    return collection?.features.find(
      (feature) => feature.geometry && pointInGeometry([latlng.lng, latlng.lat], feature.geometry),
    );
  }
}
