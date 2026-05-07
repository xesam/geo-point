package io.github.xesam.geo.validate

import io.github.xesam.geo.error.InvalidGeoPointError
import io.github.xesam.geo.model.GeoPoint

object Validator {
    fun validateGeoPoint(point: GeoPoint): GeoPoint {
        if (!point.lat.isFinite() || point.lat.isNaN()) {
            throw InvalidGeoPointError("lat must be a finite number")
        }

        if (!point.lng.isFinite() || point.lng.isNaN()) {
            throw InvalidGeoPointError("lng must be a finite number")
        }

        if (point.lat < -90.0 || point.lat > 90.0) {
            throw InvalidGeoPointError("lat must be between -90 and 90")
        }

        if (point.lng < -180.0 || point.lng > 180.0) {
            throw InvalidGeoPointError("lng must be between -180 and 180")
        }

        return point
    }
}
