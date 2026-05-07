package io.github.xesam.geo.error

sealed class GeoException(
    override val message: String,
    val code: String,
) : IllegalArgumentException(message)

class InvalidGeoPointError(
    message: String,
) : GeoException(message, "INVALID_GEO_POINT")

class UnsupportedCRSError(
    message: String,
) : GeoException(message, "UNSUPPORTED_CRS")
