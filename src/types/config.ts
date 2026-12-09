export interface LatLng {
  lat: number;
  lng: number;
}

export type LayerType = "base" | "overlay";

export interface LayerDefinition {
  id: string;
  name: string;
  type: LayerType;
  urlTemplate: string;
  attribution: string;
  opacity: number;
  minZoom: number;
  maxZoom: number;
  defaultVisible: boolean;
  /** 任意。GeoJSONタイルの描画色（#rgb / #rrggbb、Requirement 22.11）。 */
  color?: string;
  /** 任意。データが存在するズームの上限。これより拡大した表示ではタイルを拡大する（Requirement 22.13）。 */
  maxNativeZoom?: number;
}

export type MediaType = "photo" | "video";

export interface MediaLink {
  url: string;
  caption: string;
  type: MediaType;
}

export interface ReferencePaper {
  url: string;
  citation: string;
}

export interface PointOfInterest {
  id: string;
  name: string;
  description: string;
  position: LatLng;
  media: MediaLink[];
  referencePapers: ReferencePaper[];
}

export interface RoutePath {
  id: string;
  name: string;
  points: LatLng[];
}

export interface TourConfig {
  id: string;
  title: string;
  description?: string;
  layerIds: string[];
  pois: PointOfInterest[];
  routes: RoutePath[];
}

export interface ObservationMemo {
  id: string;
  position: LatLng;
  text: string;
  createdAt: string;
  updatedAt: string;
}

export interface ShareViewState {
  lat: number;
  lng: number;
  zoom: number;
  baseLayerId: string;
  overlayLayerIds: string[];
  poiId?: string;
  tourId?: string;
  projectId?: string;
}

export interface GoogleMapsLinkParams {
  lat: number;
  lng: number;
}

export interface GeologyLegend {
  title: string;
  symbol: string;
  formationAge: string;
  lithology: string;
  colorHex: string;
}
