package io.github.xesam.geo.model

import io.github.xesam.geo.distance.Haversine
import io.github.xesam.geo.transform.Transformer
import io.github.xesam.geo.validate.Validator

data class GeoPoint(
    val lat: Double,
    val lng: Double,
    val crs: CRS,
) {
    init {
        Validator.validateGeoPoint(this)
    }

    fun transformTo(targetCRS: CRS): GeoPoint {
        return Transformer.transform(this, targetCRS)
    }

    fun distanceTo(other: GeoPoint): Double {
        return Haversine.distance(this, other)
    }
}
