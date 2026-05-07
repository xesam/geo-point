import Foundation

enum Haversine {
    static func distance(_ pointA: GeoPoint, _ pointB: GeoPoint) throws -> Double {
        let normalizedA = pointA.crs == .wgs84 ? pointA : try Transformer.transform(pointA, to: .wgs84)
        let normalizedB = pointB.crs == .wgs84 ? pointB : try Transformer.transform(pointB, to: .wgs84)

        let lat1 = radians(normalizedA.lat)
        let lat2 = radians(normalizedB.lat)
        let dLat = radians(normalizedB.lat - normalizedA.lat)
        let dLng = radians(normalizedB.lng - normalizedA.lng)

        let a = pow(sin(dLat / 2), 2) + cos(lat1) * cos(lat2) * pow(sin(dLng / 2), 2)
        let c = 2 * atan2(sqrt(a), sqrt(1 - a))
        return Constants.earthRadiusMeters * c
    }

    private static func radians(_ value: Double) -> Double {
        (value * Double.pi) / 180.0
    }
}
