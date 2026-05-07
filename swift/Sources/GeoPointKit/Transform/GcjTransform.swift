import Foundation

enum GcjTransform {
    static func outOfChina(lat: Double, lng: Double) -> Bool {
        lng < 72.004 || lng > 137.8347 || lat < 0.8293 || lat > 55.8271
    }

    static func wgs84ToGcj02(lat: Double, lng: Double) -> (lat: Double, lng: Double) {
        if outOfChina(lat: lat, lng: lng) {
            return (lat, lng)
        }

        let offset = delta(lat: lat, lng: lng)
        return (lat + offset.lat, lng + offset.lng)
    }

    static func gcj02ToWgs84(lat: Double, lng: Double) -> (lat: Double, lng: Double) {
        if outOfChina(lat: lat, lng: lng) {
            return (lat, lng)
        }

        let offset = delta(lat: lat, lng: lng)
        return (lat - offset.lat, lng - offset.lng)
    }

    private static func delta(lat: Double, lng: Double) -> (lat: Double, lng: Double) {
        var dLat = transformLat(x: lng - 105.0, y: lat - 35.0)
        var dLng = transformLng(x: lng - 105.0, y: lat - 35.0)
        let radLat = (lat / 180.0) * Constants.pi
        var magic = sin(radLat)
        magic = 1 - Constants.ee * magic * magic
        let sqrtMagic = sqrt(magic)
        dLat = (dLat * 180.0) / (((Constants.a * (1 - Constants.ee)) / (magic * sqrtMagic)) * Constants.pi)
        dLng = (dLng * 180.0) / ((Constants.a / sqrtMagic) * cos(radLat) * Constants.pi)
        return (dLat, dLng)
    }

    private static func transformLat(x: Double, y: Double) -> Double {
        var result = -100.0 + 2.0 * x + 3.0 * y + 0.2 * y * y + 0.1 * x * y + 0.2 * sqrt(abs(x))
        result += ((20.0 * sin(6.0 * x * Constants.pi)) + (20.0 * sin(2.0 * x * Constants.pi))) * 2.0 / 3.0
        result += ((20.0 * sin(y * Constants.pi)) + (40.0 * sin((y / 3.0) * Constants.pi))) * 2.0 / 3.0
        result += ((160.0 * sin((y / 12.0) * Constants.pi)) + (320.0 * sin((y * Constants.pi) / 30.0))) * 2.0 / 3.0
        return result
    }

    private static func transformLng(x: Double, y: Double) -> Double {
        var result = 300.0 + x + 2.0 * y + 0.1 * x * x + 0.1 * x * y + 0.1 * sqrt(abs(x))
        result += ((20.0 * sin(6.0 * x * Constants.pi)) + (20.0 * sin(2.0 * x * Constants.pi))) * 2.0 / 3.0
        result += ((20.0 * sin(x * Constants.pi)) + (40.0 * sin((x / 3.0) * Constants.pi))) * 2.0 / 3.0
        result += ((150.0 * sin((x / 12.0) * Constants.pi)) + (300.0 * sin((x / 30.0) * Constants.pi))) * 2.0 / 3.0
        return result
    }
}
