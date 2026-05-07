// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "GeoPointKit",
    platforms: [
        .macOS(.v13),
        .iOS(.v16),
    ],
    products: [
        .library(
            name: "GeoPointKit",
            targets: ["GeoPointKit"]
        ),
        .executable(
            name: "GeoPointBatchCli",
            targets: ["GeoPointBatchCli"]
        ),
    ],
    targets: [
        .target(
            name: "GeoPointKit",
            path: "Sources/GeoPointKit"
        ),
        .executableTarget(
            name: "GeoPointBatchCli",
            dependencies: ["GeoPointKit"],
            path: "Sources/GeoPointBatchCli"
        ),
        .testTarget(
            name: "GeoPointKitTests",
            dependencies: ["GeoPointKit"],
            path: "Tests/GeoPointKitTests"
        ),
    ]
)
