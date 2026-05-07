import Foundation

enum Validator {
    static func validate(lat: Double, lng: Double, crs: CRS) throws {
        _ = crs

        guard lat.isFinite, !lat.isNaN else {
            throw InvalidGeoPointError("lat must be a finite number")
        }
        guard lng.isFinite, !lng.isNaN else {
            throw InvalidGeoPointError("lng must be a finite number")
        }
        guard (-90.0...90.0).contains(lat) else {
            throw InvalidGeoPointError("lat must be between -90 and 90")
        }
        guard (-180.0...180.0).contains(lng) else {
            throw InvalidGeoPointError("lng must be between -180 and 180")
        }
    }
}
