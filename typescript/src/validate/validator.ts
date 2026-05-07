import { InvalidGeoPointError, UnsupportedCRSError } from "../error/GeoError.ts";
import { isCRS, type CRS } from "../model/CRS.ts";
import type { GeoPointLike } from "../model/GeoPoint.ts";

function assertFiniteNumber(value: unknown, field: "lat" | "lng"): asserts value is number {
  if (typeof value !== "number" || Number.isNaN(value) || !Number.isFinite(value)) {
    throw new InvalidGeoPointError(`${field} must be a finite number`);
  }
}

export function validateCRS(value: unknown): asserts value is CRS {
  if (!isCRS(value)) {
    throw new UnsupportedCRSError("crs must be one of WGS84, GCJ02, BD09");
  }
}

export function validateGeoPoint(point: unknown): asserts point is GeoPointLike {
  if (typeof point !== "object" || point === null) {
    throw new InvalidGeoPointError("point must be an object");
  }

  const candidate = point as Record<string, unknown>;

  assertFiniteNumber(candidate.lat, "lat");
  assertFiniteNumber(candidate.lng, "lng");
  validateCRS(candidate.crs);

  if (candidate.lat < -90 || candidate.lat > 90) {
    throw new InvalidGeoPointError("lat must be between -90 and 90");
  }

  if (candidate.lng < -180 || candidate.lng > 180) {
    throw new InvalidGeoPointError("lng must be between -180 and 180");
  }
}
