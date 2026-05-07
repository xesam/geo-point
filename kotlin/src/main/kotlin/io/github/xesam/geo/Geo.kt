package io.github.xesam.geo

import io.github.xesam.geo.distance.Haversine
import io.github.xesam.geo.model.CRS
import io.github.xesam.geo.model.GeoPoint
import io.github.xesam.geo.transform.Transformer

object Geo {
    fun point(lat: Double, lng: Double, crs: CRS): GeoPoint {
        return GeoPoint(lat, lng, crs)
    }

    fun transform(point: GeoPoint, targetCRS: CRS): GeoPoint {
        return Transformer.transform(point, targetCRS)
    }

    fun distance(pointA: GeoPoint, pointB: GeoPoint): Double {
        return Haversine.distance(pointA, pointB)
    }
}
