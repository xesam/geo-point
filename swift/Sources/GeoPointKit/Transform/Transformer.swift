enum Transformer {
    static func transform(_ point: GeoPoint, to targetCRS: CRS) throws -> GeoPoint {
        if point.crs == targetCRS {
            return try GeoPoint(lat: point.lat, lng: point.lng, crs: targetCRS)
        }

        switch (point.crs, targetCRS) {
        case (.wgs84, .gcj02):
            let next = GcjTransform.wgs84ToGcj02(lat: point.lat, lng: point.lng)
            return try GeoPoint(lat: next.lat, lng: next.lng, crs: targetCRS)
        case (.gcj02, .wgs84):
            let next = GcjTransform.gcj02ToWgs84(lat: point.lat, lng: point.lng)
            return try GeoPoint(lat: next.lat, lng: next.lng, crs: targetCRS)
        case (.gcj02, .bd09):
            let next = BdTransform.gcj02ToBd09(lat: point.lat, lng: point.lng)
            return try GeoPoint(lat: next.lat, lng: next.lng, crs: targetCRS)
        case (.bd09, .gcj02):
            let next = BdTransform.bd09ToGcj02(lat: point.lat, lng: point.lng)
            return try GeoPoint(lat: next.lat, lng: next.lng, crs: targetCRS)
        case (.wgs84, .bd09):
            return try transform(transform(point, to: .gcj02), to: .bd09)
        case (.bd09, .wgs84):
            return try transform(transform(point, to: .gcj02), to: .wgs84)
        default:
            fatalError("Unreachable: same-CRS transformations should be handled by the early return guard")
        }
    }
}
