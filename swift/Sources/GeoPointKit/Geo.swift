public enum Geo {
    public static func point(lat: Double, lng: Double, crs: CRS) throws -> GeoPoint {
        try GeoPoint(lat: lat, lng: lng, crs: crs)
    }

    public static func transform(_ point: GeoPoint, to targetCRS: CRS) throws -> GeoPoint {
        try Transformer.transform(point, to: targetCRS)
    }

    public static func distance(_ pointA: GeoPoint, _ pointB: GeoPoint) throws -> Double {
        try Haversine.distance(pointA, pointB)
    }
}
