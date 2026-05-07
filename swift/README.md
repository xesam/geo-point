# Swift Implementation

This directory contains the Swift implementation of GeoPoint.

## Directory Structure

```text
swift/
├── Package.swift
└── Sources/
    └── GeoPoint/
        ├── Model/
        ├── Transform/
        ├── Distance/
        ├── Validate/
        ├── Error/
        └── Geo.swift
└── Tests/
    └── GeoPointTests/
```

## Public API

Recommended API:

```swift
import GeoPointKit

let point = try Geo.point(lat: 39.908823, lng: 116.39747, crs: .wgs84)

let gcjPoint = try point.transformTo(.gcj02)
let meters = try point.distanceTo(Geo.point(lat: 31.2304, lng: 121.4737, crs: .wgs84))
```

Compatibility layer:

```swift
let gcjPoint = try Geo.transform(point, to: .gcj02)
let meters = try Geo.distance(point, otherPoint)
```

## GeoPoint Shape

```swift
struct GeoPoint {
    let lat: Double
    let lng: Double
    let crs: CRS

    func transformTo(_ targetCRS: CRS) throws -> GeoPoint
    func distanceTo(_ otherPoint: GeoPoint) throws -> Double
}
```

Swift keeps throwing semantics aligned with the existing contract. Because Swift errors are checked, the public API uses `throws`.

## Verification

```bash
cd swift
swift test
```

The implementation consumes `../fixtures/consistency-vectors.json`.
