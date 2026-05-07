package io.github.xesam.geo.transform

import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.sin
import kotlin.math.sqrt

object GcjTransform {
    private fun transformLat(x: Double, y: Double): Double {
        var result = -100.0 + 2.0 * x + 3.0 * y + 0.2 * y * y + 0.1 * x * y + 0.2 * sqrt(abs(x))
        result += (20.0 * sin(6.0 * x * Constants.PI) + 20.0 * sin(2.0 * x * Constants.PI)) * 2.0 / 3.0
        result += (20.0 * sin(y * Constants.PI) + 40.0 * sin(y / 3.0 * Constants.PI)) * 2.0 / 3.0
        result += (160.0 * sin(y / 12.0 * Constants.PI) + 320.0 * sin(y * Constants.PI / 30.0)) * 2.0 / 3.0
        return result
    }

    private fun transformLng(x: Double, y: Double): Double {
        var result = 300.0 + x + 2.0 * y + 0.1 * x * x + 0.1 * x * y + 0.1 * sqrt(abs(x))
        result += (20.0 * sin(6.0 * x * Constants.PI) + 20.0 * sin(2.0 * x * Constants.PI)) * 2.0 / 3.0
        result += (20.0 * sin(x * Constants.PI) + 40.0 * sin(x / 3.0 * Constants.PI)) * 2.0 / 3.0
        result += (150.0 * sin(x / 12.0 * Constants.PI) + 300.0 * sin(x / 30.0 * Constants.PI)) * 2.0 / 3.0
        return result
    }

    private fun delta(lat: Double, lng: Double): Pair<Double, Double> {
        var dLat = transformLat(lng - 105.0, lat - 35.0)
        var dLng = transformLng(lng - 105.0, lat - 35.0)
        val radLat = lat / 180.0 * Constants.PI
        var magic = sin(radLat)
        magic = 1 - Constants.EE * magic * magic
        val sqrtMagic = sqrt(magic)
        dLat = dLat * 180.0 / (((Constants.A * (1 - Constants.EE)) / (magic * sqrtMagic)) * Constants.PI)
        dLng = dLng * 180.0 / ((Constants.A / sqrtMagic) * cos(radLat) * Constants.PI)
        return dLat to dLng
    }

    fun outOfChina(lat: Double, lng: Double): Boolean {
        return lng < 72.004 || lng > 137.8347 || lat < 0.8293 || lat > 55.8271
    }

    fun wgs84ToGcj02(lat: Double, lng: Double): Pair<Double, Double> {
        if (outOfChina(lat, lng)) {
            return lat to lng
        }

        val (dLat, dLng) = delta(lat, lng)
        return lat + dLat to lng + dLng
    }

    fun gcj02ToWgs84(lat: Double, lng: Double): Pair<Double, Double> {
        if (outOfChina(lat, lng)) {
            return lat to lng
        }

        val (dLat, dLng) = delta(lat, lng)
        return lat - dLat to lng - dLng
    }
}
