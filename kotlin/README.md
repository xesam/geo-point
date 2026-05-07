# Kotlin Implementation

This directory contains the Kotlin implementation of GeoPoint.

## Directory Structure

```text
kotlin/
├── build.gradle.kts
├── settings.gradle.kts
├── gradle.properties
└── src/
    ├── main/
    │   └── kotlin/io/github/xesam/geo/
    │       ├── model/
    │       ├── transform/
    │       ├── distance/
    │       ├── validate/
    │       └── error/
    └── test/
```

## Public API

Recommended API:

```kotlin
import io.github.xesam.geo.Geo
import io.github.xesam.geo.model.CRS
import io.github.xesam.geo.model.GeoPoint

val point = GeoPoint(39.908823, 116.39747, CRS.WGS84)

val gcjPoint = point.transformTo(CRS.GCJ02)
val meters = point.distanceTo(GeoPoint(31.2304, 121.4737, CRS.WGS84))
```

Compatibility layer:

```kotlin
val gcjPoint = Geo.transform(GeoPoint(39.908823, 116.39747, CRS.WGS84), CRS.GCJ02)
val meters = Geo.distance(
    GeoPoint(39.908823, 116.39747, CRS.WGS84),
    GeoPoint(31.2304, 121.4737, CRS.WGS84)
)
```

## GeoPoint Shape

```kotlin
data class GeoPoint(
    val lat: Double,
    val lng: Double,
    val crs: CRS,
) {
    fun transformTo(targetCRS: CRS): GeoPoint
    fun distanceTo(other: GeoPoint): Double
}
```

## Verification

```bash
cd kotlin
./gradlew test
```

The implementation consumes `../fixtures/consistency-vectors.json`.
