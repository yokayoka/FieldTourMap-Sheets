import type { LayerDefinition } from "../types/config";

/**
 * タイルを実際に要求するズームの上限（Leafletの`maxNativeZoom`）を決める。
 * これより拡大した表示では、このズームのタイルを拡大して表示する。
 * シートの`maxNativeZoom`（任意）、`maxZoom`、データセット固有の上限
 * （地形分類（自然地形）は16）のうち最小のもの（Requirement 22.5, 22.13）。
 */
export function resolveMaxNativeZoom(
  definition: Pick<LayerDefinition, "maxZoom" | "maxNativeZoom">,
  datasetLimit = Number.POSITIVE_INFINITY,
): number {
  return Math.min(definition.maxNativeZoom ?? definition.maxZoom, definition.maxZoom, datasetLimit);
}
