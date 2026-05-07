public struct GeoPoint: Sendable, Equatable {
    public let lat: Double
    public let lng: Double
    public let crs: CRS

    public init(lat: Double, lng: Double, crs: CRS) throws {
        try Validator.validate(lat: lat, lng: lng, crs: crs)
        self.lat = lat
        self.lng = lng
        self.crs = crs
    }

    public func transformTo(_ targetCRS: CRS) throws -> GeoPoint {
        try Transformer.transform(self, to: targetCRS)
    }

    public func distanceTo(_ other: GeoPoint) throws -> Double {
        try Haversine.distance(self, other)
    }
}
