import Foundation
import GeoPoint

private struct TransformRequest {
    let id: String
    let point: GeoPoint
    let targetCRS: CRS
}

private struct DistanceRequest {
    let id: String
    let pointA: GeoPoint
    let pointB: GeoPoint
}

private struct ErrorRequest {
    let id: String
    let input: [String: Any]
    let targetCRS: CRS
}

private func parseOperations(_ source: String) throws -> [[String: Any]] {
    let data = Data(source.utf8)
    let root = try JSONSerialization.jsonObject(with: data) as? [String: Any]
    guard let operations = root?["operations"] as? [[String: Any]] else {
        throw InvalidGeoPointError("operations must be an array")
    }
    return operations
}

private func transformRequest(_ raw: [String: Any]) throws -> TransformRequest {
    TransformRequest(
        id: try string(raw, key: "id"),
        point: try geoPoint(raw, key: "point"),
        targetCRS: try CRS.fromValue(try string(raw, key: "targetCRS"))
    )
}

private func distanceRequest(_ raw: [String: Any]) throws -> DistanceRequest {
    DistanceRequest(
        id: try string(raw, key: "id"),
        pointA: try geoPoint(raw, key: "pointA"),
        pointB: try geoPoint(raw, key: "pointB")
    )
}

private func errorRequest(_ raw: [String: Any]) throws -> ErrorRequest {
    guard let input = raw["input"] as? [String: Any] else {
        throw InvalidGeoPointError("input must be an object")
    }
    return ErrorRequest(
        id: try string(raw, key: "id"),
        input: input,
        targetCRS: try CRS.fromValue(try string(raw, key: "targetCRS"))
    )
}

private func transformResult(_ request: TransformRequest) -> [String: Any] {
    do {
        let result = try Geo.transform(request.point, to: request.targetCRS)
        return [
            "id": request.id,
            "type": "transform",
            "status": "ok",
            "value": [
                "lat": result.lat,
                "lng": result.lng,
                "crs": request.targetCRS.rawValue,
            ],
        ]
    } catch let error as GeoErrorContract {
        return errorResult(id: request.id, type: "transform", error: error)
    } catch {
        return [
            "id": request.id,
            "type": "transform",
            "status": "error",
            "name": String(describing: type(of: error)),
            "code": "UNKNOWN",
            "message": error.localizedDescription,
        ]
    }
}

private func distanceResult(_ request: DistanceRequest) -> [String: Any] {
    do {
        let result = try Geo.distance(request.pointA, request.pointB)
        return [
            "id": request.id,
            "type": "distance",
            "status": "ok",
            "value": result,
        ]
    } catch let error as GeoErrorContract {
        return errorResult(id: request.id, type: "distance", error: error)
    } catch {
        return [
            "id": request.id,
            "type": "distance",
            "status": "error",
            "name": String(describing: type(of: error)),
            "code": "UNKNOWN",
            "message": error.localizedDescription,
        ]
    }
}

private func errorOpResult(_ request: ErrorRequest) -> [String: Any] {
    do {
        let result = try Geo.transform(try coerceGeoPoint(request.input), to: request.targetCRS)
        return [
            "id": request.id,
            "type": "error",
            "status": "ok",
            "value": [
                "lat": result.lat,
                "lng": result.lng,
                "crs": result.crs.rawValue,
            ],
        ]
    } catch let error as GeoErrorContract {
        return errorResult(id: request.id, type: "error", error: error)
    } catch {
        return [
            "id": request.id,
            "type": "error",
            "status": "error",
            "name": String(describing: type(of: error)),
            "code": "UNKNOWN",
            "message": error.localizedDescription,
        ]
    }
}

private func errorResult(id: String, type: String, error: GeoErrorContract) -> [String: Any] {
    [
        "id": id,
        "type": type,
        "status": "error",
        "name": error.name,
        "code": error.code,
        "message": error.errorDescription ?? "",
    ]
}

private func geoPoint(_ raw: [String: Any], key: String) throws -> GeoPoint {
    guard let value = raw[key] as? [String: Any] else {
        throw InvalidGeoPointError("\(key) must be an object")
    }
    return try coerceGeoPoint(value)
}

private func coerceGeoPoint(_ raw: [String: Any]) throws -> GeoPoint {
    let lat = try coerceNumber(raw["lat"], field: "lat")
    let lng = try coerceNumber(raw["lng"], field: "lng")
    let crsRaw = raw["crs"] as? String
    return try Geo.point(lat: lat, lng: lng, crs: CRS.fromValue(crsRaw))
}

private func coerceNumber(_ raw: Any?, field: String) throws -> Double {
    if let number = raw as? NSNumber {
        return number.doubleValue
    }
    if let string = raw as? String, string == "NaN" {
        return .nan
    }
    throw InvalidGeoPointError("\(field) must be a finite number")
}

private func string(_ raw: [String: Any], key: String) throws -> String {
    guard let value = raw[key] as? String else {
        throw InvalidGeoPointError("\(key) must be a string")
    }
    return value
}

@main
struct GeoPointBatchCliMain {
    static func main() throws {
        guard CommandLine.arguments.count > 1 else {
            throw InvalidGeoPointError("Expected request file path")
        }

        let requestPath = CommandLine.arguments[1]
        let source = try String(contentsOfFile: requestPath, encoding: .utf8)
        let operations = try parseOperations(source)
        let results = try operations.map { operation in
            switch try string(operation, key: "type") {
            case "transform":
                transformResult(try transformRequest(operation))
            case "distance":
                distanceResult(try distanceRequest(operation))
            case "error":
                errorOpResult(try errorRequest(operation))
            default:
                throw InvalidGeoPointError("Unsupported operation type")
            }
        }

        let data = try JSONSerialization.data(withJSONObject: ["results": results], options: [.prettyPrinted, .sortedKeys])
        guard let text = String(data: data, encoding: .utf8) else {
            throw InvalidGeoPointError("Failed to encode JSON output")
        }
        print(text)
    }
}
