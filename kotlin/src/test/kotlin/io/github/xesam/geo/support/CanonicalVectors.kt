package io.github.xesam.geo.support

import io.github.xesam.geo.model.CRS
import io.github.xesam.geo.model.GeoPoint
import java.io.File

data class TransformVector(
    val id: String,
    val input: GeoPoint,
    val targetCRS: CRS,
    val expected: GeoPoint,
    val tolerance: Double,
)

data class DistanceVector(
    val id: String,
    val pointA: GeoPoint,
    val pointB: GeoPoint,
    val expectedMeters: Double,
    val toleranceMeters: Double,
)

data class ErrorVector(
    val id: String,
    val input: Map<String, Any?>,
    val expectedName: String,
    val expectedCode: String,
)

data class CanonicalVectors(
    val transform: List<TransformVector>,
    val distance: List<DistanceVector>,
    val errors: List<ErrorVector>,
) {
    companion object {
        @Suppress("UNCHECKED_CAST")
        fun load(path: String): CanonicalVectors {
            val file = File(path)
            val root = JsonParser(file.readText()).parse() as Map<String, Any?>

            return CanonicalVectors(
                transform = (root.getValue("transform") as List<Map<String, Any?>>).map(::parseTransformVector),
                distance = (root.getValue("distance") as List<Map<String, Any?>>).map(::parseDistanceVector),
                errors = (root.getValue("errors") as List<Map<String, Any?>>).map(::parseErrorVector),
            )
        }

        private fun parseTransformVector(raw: Map<String, Any?>): TransformVector {
            return TransformVector(
                id = raw.string("id"),
                input = raw.geoPoint("input"),
                targetCRS = CRS.fromValue(raw.string("targetCRS")),
                expected = raw.geoPoint("expected"),
                tolerance = raw.double("tolerance"),
            )
        }

        private fun parseDistanceVector(raw: Map<String, Any?>): DistanceVector {
            return DistanceVector(
                id = raw.string("id"),
                pointA = raw.geoPoint("pointA"),
                pointB = raw.geoPoint("pointB"),
                expectedMeters = raw.double("expectedMeters"),
                toleranceMeters = raw.double("toleranceMeters"),
            )
        }

        private fun parseErrorVector(raw: Map<String, Any?>): ErrorVector {
            @Suppress("UNCHECKED_CAST")
            return ErrorVector(
                id = raw.string("id"),
                input = raw.getValue("input") as Map<String, Any?>,
                expectedName = raw.string("expectedName"),
                expectedCode = raw.string("expectedCode"),
            )
        }

        private fun Map<String, Any?>.geoPoint(key: String): GeoPoint {
            @Suppress("UNCHECKED_CAST")
            val raw = getValue(key) as Map<String, Any?>
            return GeoPoint(
                lat = raw.double("lat"),
                lng = raw.double("lng"),
                crs = CRS.fromValue(raw.string("crs")),
            )
        }

        private fun Map<String, Any?>.string(key: String): String = getValue(key) as String

        private fun Map<String, Any?>.double(key: String): Double = (getValue(key) as Number).toDouble()
    }
}
