public enum CRS: String, CaseIterable, Sendable {
    case wgs84 = "WGS84"
    case gcj02 = "GCJ02"
    case bd09 = "BD09"

    public static func fromValue(_ value: String?) throws -> CRS {
        guard let value, let crs = CRS(rawValue: value) else {
            throw UnsupportedCRSError("crs must be one of WGS84, GCJ02, BD09")
        }
        return crs
    }
}
