/**
 * 国土地理院の地形分類（自然地形）タイル（Requirement 22.3〜22.5）。
 *
 * 凡例対応表の出典: 国土地理院「ベクトルタイル『地形分類』の凡例対応表」
 * https://www.gsi.go.jp/bousaichiri/bousaichiri41017.html
 * 配色は同ページの各分類の背景色（RGB部分。透明度はレイヤーのopacityで指定する）。
 */

export interface LandformClass {
  name: string;
  color: string;
}

interface LandformClassEntry extends LandformClass {
  codes: readonly string[];
}

/** 地形分類（自然地形）タイルのデータが存在するズームの上限。 */
export const LANDFORM_NATIVE_MAX_ZOOM = 16;

const LANDFORM_DATASET_PATH = "experimental_landformclassification1";

export const LANDFORM_CLASSES: readonly LandformClassEntry[] = [
  { name: "山地斜面等", color: "#d9cbae", codes: ["10101", "11201", "11202", "11203", "11204", "1010101"] },
  { name: "崖･段丘崖", color: "#9466ab", codes: ["10202", "10204", "2010201"] },
  { name: "地すべり地形", color: "#cc99ff", codes: ["10205", "10206"] },
  { name: "台地・段丘", color: "#ffaa00", codes: ["10301", "10302", "10303", "10304", "10305", "10306", "10307", "10308", "10310", "10312", "10314", "10508", "2010101"] },
  { name: "山麓堆積地形", color: "#99804d", codes: ["10401", "10402", "10403", "10404", "10406", "10407", "3010101"] },
  { name: "扇状地", color: "#cacc60", codes: ["10501", "10502", "3020101"] },
  { name: "自然堤防", color: "#ffff33", codes: ["10503", "3040101"] },
  { name: "天井川等", color: "#fbe09d", codes: ["10506", "10507", "10801"] },
  { name: "砂州・砂丘", color: "#ffff99", codes: ["10504", "10505", "10512", "3050101"] },
  { name: "凹地・浅い谷", color: "#a3cc7e", codes: ["10601", "2010301"] },
  { name: "氾濫平野・海岸平野", color: "#bbff99", codes: ["10701", "10702", "10705", "3030101"] },
  { name: "後背低地・湿地", color: "#00d1a4", codes: ["10703", "10804", "3030201"] },
  { name: "旧河道", color: "#6099f0", codes: ["10704", "3040201", "3040202"] },
  { name: "落堀", color: "#1f9999", codes: ["3040301"] },
  { name: "河川敷・浜", color: "#9f9fc4", codes: ["10802", "10803", "10807", "10808"] },
  { name: "水部", color: "#e5ffff", codes: ["10805", "10806", "10901", "10903", "5010201"] },
  { name: "旧水部", color: "#779999", codes: ["10904", "5010301"] },
  { name: "切土地", color: "#85c4d1", codes: ["11001", "11003", "11009", "11011", "4010301"] },
  { name: "農耕平坦化地", color: "#8ad8b6", codes: ["11002"] },
  { name: "干拓地", color: "#c37aff", codes: ["11008", "4010101"] },
  { name: "盛土地・埋立地", color: "#ef8888", codes: ["11004", "11005", "11006", "11007", "11014", "4010201"] },
  { name: "改変工事中", color: "#ffe8e8", codes: ["11010"] },
];

const classByCode = new Map<string, LandformClass>(
  LANDFORM_CLASSES.flatMap(({ name, color, codes }) =>
    codes.map((code): [string, LandformClass] => [code, { name, color }]),
  ),
);

export function isLandformClassificationUrl(urlTemplate: string): boolean {
  return urlTemplate.includes(LANDFORM_DATASET_PATH);
}

/** 属性`code`から分類名・配色を引く。凡例対応表にないコードはundefined。 */
export function lookupLandformClass(
  code: string | number | null | undefined,
): LandformClass | undefined {
  if (code === null || code === undefined) return undefined;
  return classByCode.get(String(code).trim());
}
