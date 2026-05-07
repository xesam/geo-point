import type { CRS } from "../model/CRS.ts";
import { GeoPoint, type GeoPointLike } from "../model/GeoPoint.ts";
import { validateCRS } from "../validate/validator.ts";
import { bd09ToGcj02, gcj02ToBd09 } from "./bd.ts";
import { gcj02ToWgs84, wgs84ToGcj02 } from "./gcj.ts";

function withCRS(point: { lat: number; lng: number }, crs: CRS): GeoPoint {
  return new GeoPoint(point.lat, point.lng, crs);
}

export function transform(point: GeoPointLike, targetCRS: CRS): GeoPoint {
  const source = GeoPoint.from(point);
  validateCRS(targetCRS);

  if (source.crs === targetCRS) {
    return new GeoPoint(source.lat, source.lng, targetCRS);
  }

  switch (`${source.crs}->${targetCRS}`) {
    case "WGS84->GCJ02":
      return withCRS(wgs84ToGcj02(source.lat, source.lng), targetCRS);
    case "GCJ02->WGS84":
      return withCRS(gcj02ToWgs84(source.lat, source.lng), targetCRS);
    case "GCJ02->BD09":
      return withCRS(gcj02ToBd09(source.lat, source.lng), targetCRS);
    case "BD09->GCJ02":
      return withCRS(bd09ToGcj02(source.lat, source.lng), targetCRS);
    case "WGS84->BD09":
      return transform(transform(source, "GCJ02"), "BD09");
    case "BD09->WGS84":
      return transform(transform(source, "GCJ02"), "WGS84");
    default:
      throw new Error(
        `Unreachable: unhandled transformation ${source.crs} -> ${targetCRS}`,
      );
  }
}
