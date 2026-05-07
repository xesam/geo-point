package io.github.xesam.geo.transform

import kotlin.math.atan2
import kotlin.math.cos
import kotlin.math.sin
import kotlin.math.sqrt

object BdTransform {
    fun gcj02ToBd09(lat: Double, lng: Double): Pair<Double, Double> {
        val z = sqrt(lng * lng + lat * lat) + 0.00002 * sin(lat * Constants.X_PI)
        val theta = atan2(lat, lng) + 0.000003 * cos(lng * Constants.X_PI)
        return z * sin(theta) + 0.006 to z * cos(theta) + 0.0065
    }

    fun bd09ToGcj02(lat: Double, lng: Double): Pair<Double, Double> {
        val x = lng - 0.0065
        val y = lat - 0.006
        val z = sqrt(x * x + y * y) - 0.00002 * sin(y * Constants.X_PI)
        val theta = atan2(y, x) - 0.000003 * cos(x * Constants.X_PI)
        return z * sin(theta) to z * cos(theta)
    }
}
