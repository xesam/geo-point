# GeoPoint

GeoPoint 是一个按语言实现统一的轻量级地理坐标库，当前目标只覆盖两件事：

- 坐标系转换
- 距离计算

核心数据结构固定为：

```text
GeoPoint {
  lat: number
  lng: number
  crs: CRS
}
```

当前支持的坐标系：

- `WGS84`
- `GCJ02`
- `BD09`

## Current Status

当前仓库已经包含：

- `TypeScript` 实现
- `Kotlin` 实现
- `Swift` 实现
- 两阶段验证框架
- 权威数据集和一致性数据集

当前还未完成：

- CI 接入
- 对外发布配置完善

## Repository Layout

```text
geo-point/
├── docs/
├── fixtures/
├── tools/
├── typescript/
├── kotlin/
└── swift/
```

- `docs/`：PRD、技术设计和实现计划
- `fixtures/`：测试数据集
  - `authoritative-vectors.json`：权威数据集（来自高德/百度 API）
  - `consistency-vectors.json`：一致性数据集（用于跨语言验证）
- `tools/`：验证脚本和工具
- `typescript/`：TypeScript 实现
- `kotlin/`：Kotlin/Gradle 实现
- `swift/`：Swift Package 实现

## Implementations

### TypeScript

入口：

- [typescript/src/index.ts](typescript/src/index.ts)

验证：

```bash
cd typescript
npm test
```

### Kotlin

标准包名：

- `io.github.xesam.geo`

入口：

- [kotlin/src/main/kotlin/io/github/xesam/geo/Geo.kt](kotlin/src/main/kotlin/io/github/xesam/geo/Geo.kt)

验证：

```bash
cd kotlin
./gradlew test
```

### Swift

入口：

- [swift/Sources/GeoPointKit/Geo.swift](swift/Sources/GeoPointKit/Geo.swift)

验证：

```bash
cd swift
swift test
```

## Usage Example

推荐把 `GeoPoint` 当成主 API，对象自身负责转换和距离计算。
`Geo` 会继续保留，主要作为 facade / compatibility layer 使用。

### TypeScript

```ts
import { CRS, Geo } from "geo-point-kit";

const point = Geo.point(39.908823, 116.39747, CRS.WGS84);

const gcjPoint = point.transformTo(CRS.GCJ02);
const meters = point.distanceTo(
  Geo.point(31.2304, 121.4737, CRS.WGS84),
);
```

### Kotlin

```kotlin
import io.github.xesam.geo.Geo
import io.github.xesam.geo.model.CRS
import io.github.xesam.geo.model.GeoPoint

val point = GeoPoint(39.908823, 116.39747, CRS.WGS84)

val gcjPoint = point.transformTo(CRS.GCJ02)
val meters = point.distanceTo(GeoPoint(31.2304, 121.4737, CRS.WGS84))
```

### Swift

```swift
import GeoPointKit

let point = try Geo.point(lat: 39.908823, lng: 116.39747, crs: .wgs84)
let gcjPoint = try point.transformTo(.gcj02)
let meters = try point.distanceTo(
  try Geo.point(lat: 31.2304, lng: 121.4737, crs: .wgs84)
)
```

## Verification Strategy

本项目采用**两阶段验证策略**，确保算法正确性和跨语言一致性。

### 阶段一：基准实现正确性验证

**目的**：验证 TypeScript 实现（基准实现）与权威数据一致。

**数据源**：`fixtures/authoritative-vectors.json`（来自高德/百度 API）

**验证脚本**：`tools/verify-authoritative.mjs`

```bash
node --experimental-strip-types tools/verify-authoritative.mjs
```

**验证流程**：

```
权威数据（高德/百度 API）→ TypeScript 实现 → 验证通过 → 作为基准实现
```

### 阶段二：跨语言实现一致性验证

**目的**：验证 Kotlin、Swift 实现与基准实现一致。

**数据源**：`fixtures/consistency-vectors.json`

**验证脚本**：`tools/verify-consistency.mjs`

```bash
node --experimental-strip-types tools/verify-consistency.mjs
```

**验证流程**：

```
TypeScript 实现（基准）→ Kotlin 实现 → 验证一致性
TypeScript 实现（基准）→ Swift 实现 → 验证一致性
```

### 完整验证流程

```bash
# 阶段一：验证基准实现正确性
node --experimental-strip-types tools/verify-authoritative.mjs

# 阶段二：验证跨语言一致性
node --experimental-strip-types tools/verify-consistency.mjs

# 可选：随机回归测试
node --experimental-strip-types tools/random-regression.mjs --count=200
```

### 生成权威数据

如需更新权威数据集，使用外部 API 验证工具：

```bash
# 使用高德 API
AMAP_KEY=your_key node --experimental-strip-types tools/external-api-verify.mjs --random=100 --delay=500

# 使用百度 API
BAIDU_AK=your_ak node --experimental-strip-types tools/external-api-verify.mjs --random=100 --delay=1000
```

## Important Notes

### 境外判断策略

本库使用简化的矩形边界判断坐标点是否在大陆境内：

```text
经度范围: 72.004 ~ 137.8347
纬度范围: 0.8293 ~ 55.8271
```

1. **重要**：此边界为简化版本，与高德、百度等地图服务商的精确多边形边界存在差异。
2. **使用方需自行保证传入的坐标点位于大陆境内**。

如需精确匹配地图服务商行为，建议：

1. 直接使用对应地图服务商的坐标转换 API

## Documentation

项目设计和约束见：

- [docs/prd.md](docs/prd.md)
- [docs/tech-spec.md](docs/tech-spec.md)
