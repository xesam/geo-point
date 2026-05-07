package io.github.xesam.geo

import io.github.xesam.geo.error.GeoException
import io.github.xesam.geo.model.CRS
import io.github.xesam.geo.model.GeoPoint
import io.github.xesam.geo.support.CanonicalVectors
import io.github.xesam.geo.support.DistanceVector
import io.github.xesam.geo.support.ErrorVector
import io.github.xesam.geo.support.TransformVector
import kotlin.math.abs

fun main() {
    val vectors = CanonicalVectors.load("../fixtures/consistency-vectors.json")

    assertInstanceMethods()
    vectors.transform.forEach(::assertTransformVector)
    vectors.distance.forEach(::assertDistanceVector)
    vectors.errors.forEach(::assertErrorVector)
}

private fun assertInstanceMethods() {
    val point = GeoPoint(39.908823, 116.39747, CRS.WGS84)
    val transformed = point.transformTo(CRS.GCJ02)
    val distance = point.distanceTo(GeoPoint(31.2304, 121.4737, CRS.WGS84))

    check(point.crs == CRS.WGS84)
    check(transformed.crs == CRS.GCJ02)
    check(distance > 0.0)
}

private fun assertTransformVector(vector: TransformVector) {
    val result = Geo.transform(vector.input, vector.targetCRS)

    check(result.crs == vector.expected.crs) {
        "Transform ${vector.id}: expected CRS ${vector.expected.crs} but got ${result.crs}"
    }
    check(abs(result.lat - vector.expected.lat) <= vector.tolerance) {
        "Transform ${vector.id}: expected lat ${vector.expected.lat} but got ${result.lat}"
    }
    check(abs(result.lng - vector.expected.lng) <= vector.tolerance) {
        "Transform ${vector.id}: expected lng ${vector.expected.lng} but got ${result.lng}"
    }
}

private fun assertDistanceVector(vector: DistanceVector) {
    val result = Geo.distance(vector.pointA, vector.pointB)
    check(abs(result - vector.expectedMeters) <= vector.toleranceMeters) {
        "Distance ${vector.id}: expected ${vector.expectedMeters} but got $result"
    }
}

private fun assertErrorVector(vector: ErrorVector) {
    val throwable = runCatching {
        when (vector.id) {
            "invalid_latitude_overflow" -> Geo.transform(
                GeoPoint(91.0, 121.4737, CRS.WGS84),
                CRS.WGS84,
            )
            "invalid_longitude_underflow" -> Geo.transform(
                GeoPoint(31.2304, -181.0, CRS.WGS84),
                CRS.WGS84,
            )
            "nan_latitude" -> Geo.transform(
                GeoPoint(Double.NaN, 121.4737, CRS.WGS84),
                CRS.WGS84,
            )
            "unsupported_crs_epsg3857" -> CRS.fromValue(vector.input["crs"] as String)
            "missing_crs_field" -> CRS.fromValue(vector.input["crs"] as String?)
            else -> error("Unhandled error vector ${vector.id}")
        }
    }.exceptionOrNull()

    check(throwable is GeoException) {
        "Error ${vector.id}: expected GeoException but got $throwable"
    }
    check(throwable::class.simpleName == vector.expectedName) {
        "Error ${vector.id}: expected ${vector.expectedName} but got ${throwable::class.simpleName}"
    }
    check(throwable.code == vector.expectedCode) {
        "Error ${vector.id}: expected code ${vector.expectedCode} but got ${throwable.code}"
    }
}
