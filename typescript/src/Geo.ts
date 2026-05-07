import type { CRS } from "./model/CRS.ts";
import { GeoPoint, type GeoPointLike } from "./model/GeoPoint.ts";
import { distance } from "./distance/haversine.ts";
import { transform } from "./transform/transformer.ts";

export const Geo = {
  point(lat: number, lng: number, crs: CRS): GeoPoint {
    return new GeoPoint(lat, lng, crs);
  },
  transform(point: GeoPointLike, targetCRS: CRS): GeoPoint {
    return transform(point, targetCRS);
  },
  distance(pointA: GeoPointLike, pointB: GeoPointLike): number {
    return distance(pointA, pointB);
  },
};
