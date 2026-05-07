package io.github.xesam.geo.transform

import io.github.xesam.geo.model.CRS
import io.github.xesam.geo.model.GeoPoint

object Transformer {
    private fun withCRS(point: Pair<Double, Double>, crs: CRS): GeoPoint {
        return GeoPoint(point.first, point.second, crs)
    }

    fun transform(point: GeoPoint, targetCRS: CRS): GeoPoint {
        if (point.crs == targetCRS) {
            return point.copy(crs = targetCRS)
        }

        return when ("${point.crs}->${targetCRS}") {
            "WGS84->GCJ02" -> withCRS(GcjTransform.wgs84ToGcj02(point.lat, point.lng), targetCRS)
            "GCJ02->WGS84" -> withCRS(GcjTransform.gcj02ToWgs84(point.lat, point.lng), targetCRS)
            "GCJ02->BD09" -> withCRS(BdTransform.gcj02ToBd09(point.lat, point.lng), targetCRS)
            "BD09->GCJ02" -> withCRS(BdTransform.bd09ToGcj02(point.lat, point.lng), targetCRS)
            "WGS84->BD09" -> transform(transform(point, CRS.GCJ02), CRS.BD09)
            "BD09->WGS84" -> transform(transform(point, CRS.GCJ02), CRS.WGS84)
            else -> throw IllegalStateException("Unsupported transformation: ${point.crs} -> $targetCRS")
        }
    }
}
