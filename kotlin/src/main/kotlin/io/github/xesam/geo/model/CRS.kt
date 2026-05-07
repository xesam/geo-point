package io.github.xesam.geo.model

import io.github.xesam.geo.error.UnsupportedCRSError

enum class CRS {
    WGS84,
    GCJ02,
    BD09;

    companion object {
        fun fromValue(value: String?): CRS {
            return entries.firstOrNull { it.name == value }
                ?: throw UnsupportedCRSError("crs must be one of WGS84, GCJ02, BD09")
        }
    }
}
