import { GeoPoint, type GeoPointLike } from "../model/GeoPoint.ts";
import { transform } from "../transform/transformer.ts";
import { EARTH_RADIUS_METERS } from "../transform/constants.ts";

function toRadians(value: number): number {
  return (value * Math.PI) / 180.0;
}

export function distance(pointA: GeoPointLike, pointB: GeoPointLike): number {
  const sourceA = GeoPoint.from(pointA);
  const sourceB = GeoPoint.from(pointB);

  const normalizedA = sourceA.crs === "WGS84" ? sourceA : transform(sourceA, "WGS84");
  const normalizedB = sourceB.crs === "WGS84" ? sourceB : transform(sourceB, "WGS84");

  const lat1 = toRadians(normalizedA.lat);
  const lat2 = toRadians(normalizedB.lat);
  const dLat = toRadians(normalizedB.lat - normalizedA.lat);
  const dLng = toRadians(normalizedB.lng - normalizedA.lng);

  const a = Math.sin(dLat / 2) ** 2
    + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return EARTH_RADIUS_METERS * c;
}
