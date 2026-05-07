# TypeScript Implementation

This directory contains the TypeScript implementation of GeoPoint.

## Directory Structure

```text
typescript/
├── src/
│   ├── index.ts
│   ├── model/
│   ├── transform/
│   ├── distance/
│   ├── validate/
│   └── error/
└── test/
```

## Public API

Recommended API:

```ts
import { CRS, Geo } from "geo-point-kit";

const point = Geo.point(39.908823, 116.39747, CRS.WGS84);

const gcjPoint = point.transformTo(CRS.GCJ02);
const meters = point.distanceTo(
  Geo.point(31.2304, 121.4737, CRS.WGS84),
);
```

Compatibility layer:

```ts
const gcjPoint = Geo.transform({ lat: 39.908823, lng: 116.39747, crs: "WGS84" }, "GCJ02");
const meters = Geo.distance(
  { lat: 39.908823, lng: 116.39747, crs: "WGS84" },
  { lat: 31.2304, lng: 121.4737, crs: "WGS84" },
);
```

## GeoPoint Shape

```ts
class GeoPoint {
  readonly lat: number;
  readonly lng: number;
  readonly crs: CRSType;

  transformTo(targetCRS: CRSType): GeoPoint;
  distanceTo(other: GeoPointLike): number;
}
```

## Verification

```bash
cd typescript
npm test
```

The implementation consumes `../fixtures/consistency-vectors.json`.
