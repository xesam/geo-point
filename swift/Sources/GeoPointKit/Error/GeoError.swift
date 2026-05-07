import Foundation

public protocol GeoErrorContract: Error {
    var code: String { get }
    var name: String { get }
    var errorDescription: String? { get }
}

public struct InvalidGeoPointError: GeoErrorContract, LocalizedError {
    public let message: String
    public let code = "INVALID_GEO_POINT"
    public let name = "InvalidGeoPointError"

    public init(_ message: String) {
        self.message = message
    }

    public var errorDescription: String? {
        message
    }
}

public struct UnsupportedCRSError: GeoErrorContract, LocalizedError {
    public let message: String
    public let code = "UNSUPPORTED_CRS"
    public let name = "UnsupportedCRSError"

    public init(_ message: String) {
        self.message = message
    }

    public var errorDescription: String? {
        message
    }
}
