import { distance } from "../distance/haversine.ts";
import { InvalidGeoPointError, UnsupportedCRSError } from "../error/GeoError.ts";
import { transform } from "../transform/transformer.ts";
import { CRS, CRS_VALUES, isCRS, type CRS as CRSType } from "./CRS.ts";

export type GeoPointInit = {
  lat: number;
  lng: number;
  crs: CRSType;
};

export type GeoPointLike = GeoPoint | GeoPointInit;

function assertFiniteNumber(value: number, field: "lat" | "lng"): void {
  if (typeof value !== "number" || Number.isNaN(value) || !Number.isFinite(value)) {
    throw new InvalidGeoPointError(`${field} must be a finite number`);
  }
}

export class GeoPoint {
  readonly lat: number;
  readonly lng: number;
  readonly crs: CRSType;

  constructor(lat: number, lng: number, crs: CRSType) {
    assertFiniteNumber(lat, "lat");
    assertFiniteNumber(lng, "lng");
    if (!isCRS(crs)) {
      throw new UnsupportedCRSError(`crs must be one of ${CRS_VALUES_STRING}`);
    }
    if (lat < -90 || lat > 90) {
      throw new InvalidGeoPointError("lat must be between -90 and 90");
    }
    if (lng < -180 || lng > 180) {
      throw new InvalidGeoPointError("lng must be between -180 and 180");
    }

    this.lat = lat;
    this.lng = lng;
    this.crs = crs;
  }

  static from(point: GeoPointLike): GeoPoint {
    if (point instanceof GeoPoint) {
      return point;
    }
    return new GeoPoint(point.lat, point.lng, point.crs);
  }

  transformTo(targetCRS: CRSType): GeoPoint {
    return transform(this, targetCRS);
  }

  distanceTo(other: GeoPointLike): number {
    return distance(this, other);
  }
}

const CRS_VALUES_STRING = CRS_VALUES.join(", ");
