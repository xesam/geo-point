# GeoPoint SDK 技术设计文档

---

# 一、设计目标

GeoPoint SDK 需要满足：

1. **跨语言实现一致**
2. **轻量无状态**
3. **纯算法实现**
4. **易扩展坐标系**
5. **统一 API**

核心能力：

* `point.transformTo(targetCRS)`
* `point.distanceTo(pointB)`
* 兼容层保留 `Geo.transform(point, targetCRS)` / `Geo.distance(pointA, pointB)`

核心数据结构：

```typescript id="wlvdqk"
GeoPoint {
  lat: number
  lng: number
  crs: CRS
  transformTo(targetCRS): GeoPoint
  distanceTo(otherPoint): number
}
```

---

# 二、整体架构设计

建议采用：

> **Core Spec + Language Implementations**

即：

```text id="c8v61p"
GeoPoint SDK
├── Core Spec
│   ├── GeoPoint
│   ├── CRS
│   ├── Transformer
│   └── DistanceCalculator
├── TypeScript Implementation
├── Kotlin Implementation
└── Swift Implementation
```

---

## 核心思想：

---

### Core：

负责：

* 坐标转换算法
* 距离算法
* 参数校验

---

### Language Implementation：

负责：

* 语言侧 API 暴露
* 语言侧类型适配

---

这样可以保证：

> **算法统一，语言差异最小**

---

# 三、核心模块设计

---

# 3.1 GeoPoint Model

统一数据结构：

```typescript id="u1t2uv"
interface GeoPoint {
  lat: number
  lng: number
  crs: CRS
  transformTo(targetCRS): GeoPoint
  distanceTo(otherPoint): number
}
```

职责：

* 表示坐标点
* 保存坐标系信息
* 提供对象级行为入口

要求：

* 不可变对象（immutable）

---

### Kotlin

```kotlin id="48m3sx"
data class GeoPoint(...) {
  fun transformTo(targetCRS: CRS): GeoPoint
  fun distanceTo(otherPoint: GeoPoint): Double
}
```

---

### Swift

```swift id="p6hnmd"
struct GeoPoint {
  func transformTo(_ targetCRS: CRS) throws -> GeoPoint
  func distanceTo(_ otherPoint: GeoPoint) throws -> Double
}
```

---

### TypeScript

```typescript id="gl7upw"
class GeoPoint {
  readonly lat: number
  readonly lng: number
  readonly crs: CRS
  transformTo(targetCRS: CRS): GeoPoint
  distanceTo(otherPoint: GeoPoint): number
}
```

---

# 3.2 CRS Module

坐标系枚举：

```typescript id="8z9vfd"
enum CRS {
  WGS84,
  GCJ02,
  BD09
}
```

职责：

* 标识坐标系
* 驱动转换路由

---

## 为什么独立？

因为：

> **坐标转换是 CRS 到 CRS 的映射**

例如：

```text id="m4qj3m"
GCJ02 -> WGS84
```

---

# 3.3 Transformer Module

核心接口：

```typescript id="u8aqqj"
transform(point, targetCRS): GeoPoint
```

职责：

* 根据源 CRS 与目标 CRS 选择转换算法
* 作为 `GeoPoint.transformTo()` 的底层实现

---

建议结构：

```text id="z6otzc"
Transformer
 ├── WGS84ToGCJ02
 ├── GCJ02ToWGS84
 ├── GCJ02ToBD09
 └── BD09ToGCJ02
```

---

## 路由层：

```text id="ud20la"
sourceCRS + targetCRS
      ↓
 select transformer
```

例如：

```text id="2p2vrr"
WGS84 -> BD09
```

执行：

```text id="o1q34g"
WGS84 -> GCJ02 -> BD09
```

---

所以核心调度器：

```typescript id="gxv1m5"
CoordinateTransformer.transform(point, targetCRS)
```

---

# 3.4 Distance Module

核心接口：

```typescript id="cvjlwm"
distance(pointA, pointB): number
```

职责：

1. 将两个点转换到统一 CRS
2. 执行距离计算
3. 作为 `GeoPoint.distanceTo()` 的底层实现

---

流程：

```text id="iq6r3z"
pointA -> WGS84
pointB -> WGS84
      ↓
Haversine
      ↓
meters
```

---

结构：

```text id="7w0w6m"
DistanceCalculator
 ├── normalize()
 └── haversine()
```

---

# 四、推荐目录结构

建议仓库先按语言实现拆分，再在各语言目录内保持相似职责划分：

```text
geo-point/
├── docs/
├── fixtures/
│   └── consistency-vectors.json
├── typescript/
├── kotlin/
└── swift/
```

说明：

* `docs/` 保存 PRD 与技术设计
* `fixtures/` 保存跨语言实现共享基线向量
* `typescript/`、`kotlin/`、`swift/` 分别承载各自实现与测试

---

# TypeScript

```text id="7sdwwa"
typescript/
├── src/
│   ├── model/
│   │   ├── GeoPoint.ts
│   │   └── CRS.ts
│   ├── transform/
│   │   ├── transformer.ts
│   │   ├── gcj.ts
│   │   └── bd.ts
│   ├── distance/
│   │   └── haversine.ts
│   ├── validate/
│   │   └── validator.ts
│   └── index.ts
└── test/
    └── canonicalVectors.test.ts
```

---

# Kotlin

```text id="wdwts2"
kotlin/
└── src/
    ├── main/
    │   └── kotlin/
    │       └── io/github/xesam/geo/
    │           ├── model/
    │           ├── transform/
    │           ├── distance/
    │           ├── validate/
    │           └── Geo.kt
    └── test/
        └── kotlin/
            └── io/github/xesam/geo/
                └── CanonicalVectorsTest.kt
```

---

# Swift

```text id="pk2fwy"
swift/
├── Sources/
│   └── GeoPointKit/
│       ├── Model/
│       ├── Transform/
│       ├── Distance/
│       ├── Validate/
│       └── Geo.swift
└── Tests/
    └── GeoPointKitTests/
        └── CanonicalVectorsTests.swift
```

---

这样按语言拆分后的结构一致。

---

# 五、API 设计规范

---

# 5.1 主推荐 API 与门面 API

推荐优先暴露：

```typescript
point.transformTo(targetCRS)
point.distanceTo(otherPoint)
```

其中：

* `GeoPoint` 是主推荐领域对象
* `Geo` 保留为 facade / compatibility layer

---

兼容层继续提供：

```typescript id="9y6ezt"
Geo.transform()
Geo.distance()
```

---

实例 API 示例：

```typescript
const point = Geo.point(39.908823, 116.39747, CRS.WGS84)
const gcjPoint = point.transformTo(CRS.GCJ02)
const meters = point.distanceTo(otherPoint)
```

---

兼容层示例：

```typescript id="nq6qdx"
Geo.transform(point, CRS.WGS84)
Geo.distance(a, b)
```

内部隐藏：

* 坐标转换细节
* Haversine 细节

这样可以同时满足：

* 领域对象的 OOP 支持
* 旧调用方式兼容
* 跨语言 API 语义对齐

---

# 5.2 API 示例

---

## 转换：

```typescript id="ms2s4x"
point.transformTo(CRS.WGS84)
```

---

## 距离：

```typescript id="3ru5pb"
pointA.distanceTo(pointB)
```

---

## 优势：

统一：

```text id="v0wnbj"
TypeScript / Kotlin / Swift API 完全一致
```

说明：

* 主推荐风格：实例方法
* 兼容风格：`Geo.transform()` / `Geo.distance()`

---

# 六、算法实现规范

---

# 6.1 坐标转换算法

必须保证：

> **三端使用同一套公式**

包括：

---

## WGS84 ↔ GCJ02

统一：

```text id="gyibd2"
a = 6378245.0
ee = 0.00669342162296594323
```

---

## GCJ02 ↔ BD09

统一：

```text id="0zhnp8"
x_pi = π * 3000 / 180
```

---

如果常量不统一：

> 跨语言实现结果会不一致

---

# 6.2 距离算法

统一：

> **Haversine**

统一常量：

```text id="r6r4sh"
R = 6378137
```

必须固定：

> **地球半径一致**

否则：

> TypeScript / Kotlin 距离不同

---

# 七、校验模块设计

统一校验：

---

## latitude

```text id="gmzqib"
-90 <= lat <= 90
```

---

## longitude

```text id="8xcmvk"
-180 <= lng <= 180
```

---

## crs

必须属于：

```text id="wm3njj"
WGS84 / GCJ02 / BD09
```

---

建议：

```typescript id="9ifm1j"
validate(point)
```

所有入口统一校验。

---

# 7.1 错误语义统一

推荐错误模型：

```typescript
type GeoErrorCode =
  | "INVALID_GEO_POINT"
  | "UNSUPPORTED_CRS"

interface GeoErrorShape {
  name: "InvalidGeoPointError" | "UnsupportedCRSError"
  code: GeoErrorCode
  message: string
}
```

约束：

* `transform()` 与 `distance()` 在进入算法前先做参数校验
* 同一输入错误必须在三端映射到相同 `code`
* 业务层跨语言判断只依赖 `code`，不依赖语言原生异常类型

判定规则：

* `lat` / `lng` 越界、缺字段、非数字、`NaN`、`Infinity` -> `INVALID_GEO_POINT`
* `crs` 缺失、空值、未在支持列表中 -> `UNSUPPORTED_CRS`

语言映射建议：

* TypeScript: `class InvalidGeoPointError extends Error`
* Kotlin: `sealed class GeoException : IllegalArgumentException()`
* Swift: `enum GeoError: Error`

但三种语言实现对外暴露的 `name` 与 `code` 必须一致。

---

# 八、测试设计

---

# 8.1 单元测试

测试：

---

## 坐标转换

```text id="ajw92s"
WGS84 -> GCJ02
GCJ02 -> BD09
```

验证结果误差：

```text id="e4g1zx"
< 1e-6
```

---

## 标准测试向量

必须维护一份跨语言实现共享测试向量，作为唯一验收基准。

建议目录：

```text
fixtures/
└── consistency-vectors.json
```

文件结构：

```json
{
  "transform": [
    {
      "id": "wgs84_to_gcj02_beijing_tiananmen",
      "input": { "lat": 39.908823, "lng": 116.39747, "crs": "WGS84" },
      "targetCRS": "GCJ02",
      "expected": { "lat": 39.91022649807321, "lng": 116.4037135824225, "crs": "GCJ02" },
      "tolerance": 1e-6
    }
  ],
  "distance": [
    {
      "id": "wgs84_shanghai_to_beijing",
      "pointA": { "lat": 31.2304, "lng": 121.4737, "crs": "WGS84" },
      "pointB": { "lat": 39.9042, "lng": 116.4074, "crs": "WGS84" },
      "expectedMeters": 1068505.81,
      "toleranceMeters": 1.0
    }
  ],
  "errors": [
    {
      "id": "invalid_latitude",
      "input": { "lat": 91, "lng": 121.4737, "crs": "WGS84" },
      "expectedCode": "INVALID_GEO_POINT"
    }
  ]
}
```

要求：

* 所有语言实现测试从同一份 JSON 读取用例
* 禁止在语言实现侧硬编码另一套期望值
* 向量一旦发布，需要版本化维护，不允许静默改值
* 当前仓库已提供初版基线文件：`fixtures/consistency-vectors.json`

说明：

* 上述数值是文档示例
* 正式实现前，需要先由主实现生成一版基准值并冻结

---

## 距离计算

固定点距离：

```text id="f5t8si"
Shanghai -> Beijing
```

验证误差：

```text id="dpp8mc"
< 1 meter
```

---

## 误差定义

为避免不同人对“误差”理解不同，统一定义如下：

* 坐标转换误差：输出坐标与测试向量期望值的绝对差
* 距离误差：输出距离与测试向量基准值的绝对差
* 跨语言实现一致性误差：任意两种实现运行同一向量结果的绝对差

统一阈值：

```text
transform.lat error <= 1e-6
transform.lng error <= 1e-6
distance abs error <= 1.0 meter
cross-platform delta < 0.5 meter
```

补充约束：

* 所有语言实现使用 `double` 精度
* 不在 API 层做四舍五入
* 断言时按阈值比较，不按字符串格式化结果比较

---

# 8.2 跨语言实现一致性测试

同样输入：

```text id="vx8w0m"
TypeScript = Kotlin = Swift
```

允许误差：

```text id="9kcfku"
< 0.5m
```

执行方式：

* 选取同一批 `consistency-vectors.json`
* TypeScript / Kotlin / Swift 分别跑完整向量
* 汇总每条用例结果，比较与基准值误差以及端间差值

验收重点：

* 转换链路是否一致
* 距离算法常量是否一致
* 错误 `code` 是否一致

---

这是核心验收标准。

---

# 九、发布方案

---

# TypeScript

发布为：

* npm package

例如：

```text id="c5b4i4"
@company/geopoint
```

---

# Kotlin

发布为：

* Maven package
* 目录根建议为 `kotlin/`

---

# Swift

发布为：

* Swift Package
* 目录根建议为 `swift/`

---

保证：

> 各语言实现版本号同步

例如：

```text id="jst7qe"
1.0.0
```

---

# 十、推荐技术路线（非常关键）

---

## 最推荐：

> **先定义统一基线向量，再分别实现 TypeScript / Kotlin / Swift**

原因：

---

## 1. 算法简单

只有：

* transform
* distance

代码量很小。

---

## 2. TypeScript 易验证

TypeScript 先实现：

* 调试方便
* 单测方便

---

## 3. 再实现 Kotlin / Swift

保持：

> **相同公式 + 相同常量 + 相同测试向量**

即可实现一致性。

---

# 十一、v1 实现优先级

---

# 第一优先级：

实现：

```text id="s1wq54"
GeoPoint
CRS
transform()
distance()
```

---

# 第二优先级：

实现：

```text id="xnsr6m"
参数校验
异常处理
```

---

# 第三优先级：

实现：

```text id="4w0zef"
跨语言实现一致性测试
```

---

# 十二、一句话架构总结

GeoPoint SDK 的最佳 API 结构：

```text id="n4n86d"
GeoPoint instance methods
    ↓
Facade compatibility layer
    ↓
Transformer + Distance
    ↓
GeoPoint + CRS
```

主推荐调用：

```typescript
point.transformTo()
point.distanceTo()
```

兼容层调用：

```typescript id="l2g3ff"
Geo.transform()
Geo.distance()
```

底层统一：

* 坐标转换公式
* Haversine 算法
* 常量定义

从而保证：

> **TypeScript / Kotlin / Swift 完全一致**
