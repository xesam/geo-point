package io.github.xesam.geo.distance

import io.github.xesam.geo.model.CRS
import io.github.xesam.geo.model.GeoPoint
import io.github.xesam.geo.transform.Constants
import io.github.xesam.geo.transform.Transformer
import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.sin
import kotlin.math.sqrt

object Haversine {
    private fun toRadians(value: Double): Double = value * Math.PI / 180.0

    fun distance(pointA: GeoPoint, pointB: GeoPoint): Double {
        val normalizedA = if (pointA.crs == CRS.WGS84) pointA else Transformer.transform(pointA, CRS.WGS84)
        val normalizedB = if (pointB.crs == CRS.WGS84) pointB else Transformer.transform(pointB, CRS.WGS84)

        val lat1 = toRadians(normalizedA.lat)
        val lat2 = toRadians(normalizedB.lat)
        val dLat = toRadians(normalizedB.lat - normalizedA.lat)
        val dLng = toRadians(normalizedB.lng - normalizedA.lng)

        val a = sin(dLat / 2) * sin(dLat / 2) +
            cos(lat1) * cos(lat2) * sin(dLng / 2) * sin(dLng / 2)
        val c = 2 * atan2(sqrt(a), sqrt(1 - a))

        return Constants.EARTH_RADIUS_METERS * c
    }
}
