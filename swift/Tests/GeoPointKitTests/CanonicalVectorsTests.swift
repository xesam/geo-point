import Foundation
import XCTest
@testable import GeoPointKit

final class CanonicalVectorsTests: XCTestCase {
    func testGeoPointFactoryAndInstanceMethods() throws {
        let point = try Geo.point(lat: 39.908823, lng: 116.39747, crs: .wgs84)
        let transformed = try point.transformTo(.gcj02)
        let distance = try point.distanceTo(Geo.point(lat: 31.2304, lng: 121.4737, crs: .wgs84))

        XCTAssertEqual(point.crs, .wgs84)
        XCTAssertEqual(transformed.crs, .gcj02)
        XCTAssertGreaterThan(distance, 0)
    }

    func testTransformVectors() throws {
        for vector in try loadCanonicalVectors().transform {
            let result = try Geo.transform(fixturePoint(vector.input), to: crs(vector.targetCRS))

            XCTAssertEqual(result.crs, crs(vector.expected.crs), vector.id)
            XCTAssertLessThanOrEqual(abs(result.lat - vector.expected.lat), vector.tolerance, vector.id)
            XCTAssertLessThanOrEqual(abs(result.lng - vector.expected.lng), vector.tolerance, vector.id)
        }
    }

    func testDistanceVectors() throws {
        for vector in try loadCanonicalVectors().distance {
            let result = try Geo.distance(fixturePoint(vector.pointA), fixturePoint(vector.pointB))

            XCTAssertLessThanOrEqual(abs(result - vector.expectedMeters), vector.toleranceMeters, vector.id)
        }
    }

    func testErrorVectors() throws {
        for vector in try loadCanonicalVectors().errors {
            do {
                switch vector.id {
                case "invalid_latitude_overflow":
                    _ = try Geo.point(lat: 91, lng: 121.4737, crs: .wgs84)
                case "invalid_longitude_underflow":
                    _ = try Geo.point(lat: 31.2304, lng: -181, crs: .wgs84)
                case "nan_latitude":
                    _ = try Geo.point(lat: Double.nan, lng: 121.4737, crs: .wgs84)
                case "unsupported_crs_epsg3857":
                    _ = try CRS.fromValue("EPSG3857")
                case "missing_crs_field":
                    _ = try CRS.fromValue(nil)
                default:
                    XCTFail("Unhandled error vector \(vector.id)")
                }
                XCTFail("Expected error for vector \(vector.id)")
            } catch let error as GeoErrorContract {
                XCTAssertEqual(error.name, vector.expectedName, vector.id)
                XCTAssertEqual(error.code, vector.expectedCode, vector.id)
            }
        }
    }
}

private struct CanonicalVectors: Decodable {
    let transform: [TransformVector]
    let distance: [DistanceVector]
    let errors: [ErrorVector]
}

private struct TransformVector: Decodable {
    let id: String
    let input: FixtureGeoPoint
    let targetCRS: String
    let expected: FixtureGeoPoint
    let tolerance: Double
}

private struct DistanceVector: Decodable {
    let id: String
    let pointA: FixtureGeoPoint
    let pointB: FixtureGeoPoint
    let expectedMeters: Double
    let toleranceMeters: Double
}

private struct ErrorVector: Decodable {
    let id: String
    let expectedName: String
    let expectedCode: String
}

private struct FixtureGeoPoint: Decodable {
    let lat: Double
    let lng: Double
    let crs: String
}

private func loadCanonicalVectors() throws -> CanonicalVectors {
    let url = URL(fileURLWithPath: #filePath)
        .deletingLastPathComponent()
        .deletingLastPathComponent()
        .deletingLastPathComponent()
        .deletingLastPathComponent()
        .appendingPathComponent("fixtures")
        .appendingPathComponent("consistency-vectors.json")
    let data = try Data(contentsOf: url)
    return try JSONDecoder().decode(CanonicalVectors.self, from: data)
}

private func fixturePoint(_ point: FixtureGeoPoint) throws -> GeoPoint {
    try Geo.point(lat: point.lat, lng: point.lng, crs: crs(point.crs))
}

private func crs(_ rawValue: String) -> CRS {
    switch rawValue {
    case "WGS84":
        return .wgs84
    case "GCJ02":
        return .gcj02
    case "BD09":
        return .bd09
    default:
        fatalError("Unsupported fixture CRS \(rawValue)")
    }
}
