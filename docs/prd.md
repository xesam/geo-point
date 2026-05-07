# GeoPoint 坐标库 PRD

---

# 一、产品概述

## 1.1 产品名称

**GeoPoint SDK**

---

## 1.2 产品定位

GeoPoint SDK 是一个按 **TypeScript / Kotlin / Swift** 实现的轻量级地理坐标工具库，用于统一处理不同坐标系下的坐标转换和距离计算。

GeoPoint SDK 不负责：

* 地图渲染
* 地理编码
* 路径规划
* 空间查询

仅提供：

1. **Coordinate Transform**
2. **Distance Calculation**

---

## 1.3 产品目标

为客户端业务提供统一的地理坐标能力，使业务方可以：

* 使用统一数据结构表示地理坐标
* 在不同坐标系之间转换
* 计算两个地理点之间的直线距离
* 屏蔽不同语言实现之间的坐标计算差异

---

# 二、使用场景

---

## 2.1 用户位置距离计算

例如：

* 用户距离门店距离
* 用户距离目标点距离
* 用户与设备距离

调用方式：

```typescript id="d0blm0"
pointA.distanceTo(pointB)
```

兼容层仍可调用：

```typescript
Geo.distance(pointA, pointB)
```

---

## 2.2 坐标标准化

例如：

* GPS 返回 WGS84
* 地图 SDK 返回 GCJ02
* 百度地图返回 BD09

统一转换为目标坐标系：

```typescript id="pt31ay"
point.transformTo(targetCRS)
```

兼容层仍可调用：

```typescript
Geo.transform(point, targetCRS)
```

---

## 2.3 跨语言统一逻辑

例如：

* TypeScript 使用同样算法
* Kotlin 使用同样算法
* Swift 使用同样算法

确保：

> 相同输入，输出一致

---

# 三、产品范围

---

# 3.1 包含功能

---

## 功能一：坐标点抽象

提供统一坐标点结构：

```typescript id="ow2awe"
GeoPoint {
  lat: number
  lng: number
  crs: CRS
}
```

字段说明：

| 字段  |     类型 | 说明  |
| --- | -----: | --- |
| lat | number | 纬度  |
| lng | number | 经度  |
| crs |    CRS | 坐标系 |

---

## 功能二：坐标系转换

支持：

```typescript id="0h43ys"
GeoPoint -> GeoPoint
```

示例：

```typescript id="1ib7wq"
point.transformTo(CRS.WGS84)
```

---

## 功能三：距离计算

支持：

```typescript id="r2xwgd"
GeoPoint + GeoPoint -> distance(meter)
```

示例：

```typescript id="2j9gnf"
pointA.distanceTo(pointB)
```

返回值：

> **单位：米**

---

# 3.2 不包含功能

本版本不支持：

* 地图投影渲染
* 多边形计算
* 区域判断
* 附近搜索
* Geohash
* 路径距离
* 海拔计算

---

# 四、核心数据结构

---

# 4.1 GeoPoint

所有语言实现统一：

```typescript id="9w3x5j"
GeoPoint {
  lat: number
  lng: number
  crs: CRS
  transformTo(targetCRS): GeoPoint
  distanceTo(otherPoint): number
}
```

要求：

---

## 必填字段

* `lat`
* `lng`
* `crs`

缺一不可。

---

## 参数约束

### latitude：

```text id="9w1r6u"
-90 <= lat <= 90
```

---

### longitude：

```text id="z5z4m4"
-180 <= lng <= 180
```

---

### crs：

必须为支持坐标系之一。

---

# 4.2 CRS 枚举

初始版本支持：

```typescript id="6kpd84"
enum CRS {
  WGS84,
  GCJ02,
  BD09
}
```

说明：

---

## WGS84

全球 GPS 标准坐标系

---

## GCJ02

中国大陆常用地图坐标系

---

## BD09

百度地图坐标系

---

后续可扩展：

* WEB_MERCATOR

---

# 五、功能需求

---

# 5.1 坐标转换

---

## 功能描述

将输入点从当前坐标系转换为目标坐标系。

---

## 输入

```typescript id="2s9tbi"
point.transformTo(targetCRS: CRS): GeoPoint
```

兼容层：

```typescript
Geo.transform(point: GeoPoint, targetCRS: CRS): GeoPoint
```

---

## 输出

返回目标坐标系下的新 GeoPoint：

```typescript id="nv5hhz"
GeoPoint {
  lat,
  lng,
  crs: targetCRS
}
```

---

## 支持转换路径

初始版本：

```text id="cdgtup"
WGS84 <-> GCJ02
GCJ02 <-> BD09
WGS84 <-> BD09
```

其中：

```text id="9w3rtp"
WGS84 <-> BD09
```

可通过：

```text id="v0ax5n"
WGS84 <-> GCJ02 <-> BD09
```

组合实现。

---

## 错误处理

若输入非法：

* lat/lng 越界
* CRS 不支持

返回错误：

```typescript id="2ov0tt"
InvalidGeoPointError
```

补充要求：

* `lat` / `lng` 越界，返回 `InvalidGeoPointError`
* `crs` 不属于支持列表，返回 `UnsupportedCRSError`
* `point` 缺字段、字段类型错误、为 `NaN` / `Infinity`，统一视为 `InvalidGeoPointError`
* 同一类输入错误在 TypeScript / Kotlin / Swift 必须映射为同名错误语义

错误对象至少包含：

```typescript
{
  name: "InvalidGeoPointError" | "UnsupportedCRSError"
  code: "INVALID_GEO_POINT" | "UNSUPPORTED_CRS"
  message: string
}
```

说明：

* `name` 用于跨语言可读性
* `code` 用于跨语言实现的稳定判断，业务侧应优先依赖 `code`
* `message` 可按接入端本地化，但不能改变 `code` 语义

---

# 5.2 距离计算

---

## 功能描述

计算两个 GeoPoint 之间的球面直线距离。

---

## 输入

```typescript id="s5l7hj"
pointA.distanceTo(pointB: GeoPoint): number
```

兼容层：

```typescript
Geo.distance(pointA: GeoPoint, pointB: GeoPoint): number
```

---

## 输出

返回：

```text id="yc2fgn"
distance in meters
```

---

## 计算规则

1. 若坐标系不同：

```text id="aj30r6"
先统一转换为 WGS84
```

2. 再使用：

> **Haversine Formula**

进行球面距离计算。

---

## 精度要求

误差控制：

```text id="h3m9sm"
<= 1 meter
```

（在正常纬度范围内）

误差定义补充：

* 距离误差指 SDK 计算值与同一公式、同一常量下基准值的绝对误差
* 坐标转换误差指 SDK 输出坐标与标准测试向量期望坐标的绝对误差
* 所有误差校验均基于 `double` 精度浮点计算结果
* `distance()` 返回值以米为单位，不要求整数，保留浮点结果

v1 验收阈值：

* 单次坐标转换：纬度误差 `<= 1e-6`，经度误差 `<= 1e-6`
* 单次距离计算：绝对误差 `<= 1m`
* 跨语言实现同输入一致性：任意两种实现结果绝对差值 `< 0.5m`

---

# 六、跨语言实现一致性要求

---

## 6.1 一致性目标

同样输入：

```typescript id="hft7db"
pointA + pointB
```

在：

* TypeScript
* Kotlin
* Swift

必须返回：

```text id="hy1u0t"
一致的距离结果
```

允许误差：

```text id="wwh4p2"
< 0.5m
```

---

## 6.2 算法一致性

所有端必须使用：

* 相同坐标转换公式
* 相同 Haversine 实现
* 相同地球半径常量

建议：

```text id="gvupvj"
Earth Radius = 6378137m
```

## 6.3 标准测试向量

为避免“三种语言实现一致”停留在口头约束，v1 必须维护一份跨语言实现共享的标准测试向量。

测试向量至少覆盖：

* `WGS84 -> GCJ02`
* `GCJ02 -> WGS84`
* `GCJ02 -> BD09`
* `BD09 -> GCJ02`
* `WGS84 -> BD09`
* `BD09 -> WGS84`
* `distance(WGS84, WGS84)`
* `distance(跨 CRS 输入，内部统一到 WGS84)`
* 非法输入与不支持坐标系

测试向量文件建议使用统一 JSON 结构，例如：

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

说明：

* 以上数值仅作为文档示例，正式实现时需要先生成并冻结一版基准向量
* 所有语言实现测试必须消费同一份向量，不允许各自手写不同期望值
* 当前仓库已提供初版基线文件：`fixtures/consistency-vectors.json`

---

# 七、性能要求

---

## 坐标转换性能

单次转换：

```text id="xqz7n2"
< 1ms
```

---

## 距离计算性能

单次计算：

```text id="9eh7m6"
< 1ms
```

---

## 批量支持

支持批量连续调用：

```text id="8yqhuh"
1000次/秒
```

在移动端不卡顿。

---

# 八、语言实现支持要求

---

## Kotlin

支持：

* 作为 JVM 侧主实现
* 可被 Kotlin / Java 调用

---

## Swift

支持：

* 作为 Apple 侧主实现

---

## TypeScript

支持：

* 作为 JS 生态主实现
* 可被 TypeScript / JavaScript 调用

---

## API 风格统一：

例如：

```typescript id="g8hdcb"
point.distanceTo(b)
point.transformTo(targetCRS)
```

兼容层保留：

```typescript
Geo.distance(a, b)
Geo.transform(point, targetCRS)
```

---

# 九、API 设计要求

---

## 创建点

```typescript id="n4m6kt"
Geo.point(lat, lng, crs)
```

---

## 转换

```typescript id="gbgz2g"
point.transformTo(CRS.WGS84)
```

---

## 距离

```typescript id="0ymnca"
pointA.distanceTo(pointB)
```

---

## 设计原则

必须：

* 简洁
* 无状态
* 纯函数
* 优先实例方法，保留门面兼容层

---

# 十、异常处理

出现以下情况必须报错：

---

## 非法纬度

```text id="mgbud5"
lat > 90 || lat < -90
```

返回：

```text
InvalidGeoPointError
code = INVALID_GEO_POINT
```

---

## 非法经度

```text id="ajm9yn"
lng > 180 || lng < -180
```

返回：

```text
InvalidGeoPointError
code = INVALID_GEO_POINT
```

---

## 不支持坐标系

```text id="4dwkoc"
UnsupportedCRSError
```

返回：

```text
code = UNSUPPORTED_CRS
```

---

## 其他非法输入

包括：

* 缺少 `lat` / `lng` / `crs`
* `lat` / `lng` 不是 number
* `lat` / `lng` 为 `NaN` 或 `Infinity`

统一返回：

```text
InvalidGeoPointError
code = INVALID_GEO_POINT
```

---

# 十一、版本规划

---

# v1

支持：

* WGS84
* GCJ02
* BD09
* transform
* distance

---

# v2

支持：

* WEB_MERCATOR
* batch transform
* batch distance

---

# v3

支持：

* Polygon
* BoundingBox

（当前不在范围内）

---

# 十二、成功标准

SDK 达到以下标准视为成功：

---

## 功能正确

* 坐标转换正确
* 距离计算正确

---

## 跨语言实现一致

同样输入：

```text id="7m9fhi"
TypeScript = Kotlin = Swift
```

误差可控。

---

## 易于接入

业务调用：

```typescript id="8g1i77"
point.distanceTo(targetPoint)
```

即可完成距离计算。

---

# 十三、一句话总结

GeoPoint SDK 的目标是：

> **提供一个按语言实现统一的 GeoPoint 坐标库，仅解决坐标转换与距离计算问题**

核心抽象固定为：

```typescript id="epg2sg"
GeoPoint {
  lat,
  lng,
  crs
}
```

核心能力固定为：

```typescript id="68hzzn"
point.transformTo(targetCRS)
point.distanceTo(pointB)
```

这是一个：

> **轻量、纯算法、跨语言实现一致** 的基础能力 SDK。
