import Foundation

enum BdTransform {
    static func gcj02ToBd09(lat: Double, lng: Double) -> (lat: Double, lng: Double) {
        let z = sqrt(lng * lng + lat * lat) + 0.00002 * sin(lat * Constants.xPi)
        let theta = atan2(lat, lng) + 0.000003 * cos(lng * Constants.xPi)
        return (z * sin(theta) + 0.006, z * cos(theta) + 0.0065)
    }

    static func bd09ToGcj02(lat: Double, lng: Double) -> (lat: Double, lng: Double) {
        let x = lng - 0.0065
        let y = lat - 0.006
        let z = sqrt(x * x + y * y) - 0.00002 * sin(y * Constants.xPi)
        let theta = atan2(y, x) - 0.000003 * cos(x * Constants.xPi)
        return (z * sin(theta), z * cos(theta))
    }
}
