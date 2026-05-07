import { readFileSync, writeFileSync } from "node:fs";

const PI = Math.PI;
const A = 6378245.0;
const EE = 0.00669342162296594323;
const X_PI = (PI * 3000.0) / 180.0;
const EARTH_RADIUS_METERS = 6378137.0;

const seedPoints = {
  beijingTiananmen: { lat: 39.908823, lng: 116.39747 },
  shanghaiPeopleSquare: { lat: 31.2304, lng: 121.4737 },
  shenzhenCivicCenter: { lat: 22.543096, lng: 114.057865 },
  guangzhouCantonTower: { lat: 23.1085, lng: 113.3196 },
  tokyoStation: { lat: 35.681236, lng: 139.767125 },
};

function outOfChina(lat, lng) {
  return lng < 72.004 || lng > 137.8347 || lat < 0.8293 || lat > 55.8271;
}

function transformLat(x, y) {
  let result = -100.0 + 2.0 * x + 3.0 * y + 0.2 * y * y + 0.1 * x * y + 0.2 * Math.sqrt(Math.abs(x));
  result += (20.0 * Math.sin(6.0 * x * PI) + 20.0 * Math.sin(2.0 * x * PI)) * 2.0 / 3.0;
  result += (20.0 * Math.sin(y * PI) + 40.0 * Math.sin((y / 3.0) * PI)) * 2.0 / 3.0;
  result += (160.0 * Math.sin((y / 12.0) * PI) + 320.0 * Math.sin((y * PI) / 30.0)) * 2.0 / 3.0;
  return result;
}

function transformLng(x, y) {
  let result = 300.0 + x + 2.0 * y + 0.1 * x * x + 0.1 * x * y + 0.1 * Math.sqrt(Math.abs(x));
  result += (20.0 * Math.sin(6.0 * x * PI) + 20.0 * Math.sin(2.0 * x * PI)) * 2.0 / 3.0;
  result += (20.0 * Math.sin(x * PI) + 40.0 * Math.sin((x / 3.0) * PI)) * 2.0 / 3.0;
  result += (150.0 * Math.sin((x / 12.0) * PI) + 300.0 * Math.sin((x / 30.0) * PI)) * 2.0 / 3.0;
  return result;
}

function delta(lat, lng) {
  let dLat = transformLat(lng - 105.0, lat - 35.0);
  let dLng = transformLng(lng - 105.0, lat - 35.0);
  const radLat = (lat / 180.0) * PI;
  let magic = Math.sin(radLat);
  magic = 1 - EE * magic * magic;
  const sqrtMagic = Math.sqrt(magic);
  dLat = (dLat * 180.0) / (((A * (1 - EE)) / (magic * sqrtMagic)) * PI);
  dLng = (dLng * 180.0) / ((A / sqrtMagic) * Math.cos(radLat) * PI);
  return { lat: dLat, lng: dLng };
}

function wgs84ToGcj02(lat, lng) {
  if (outOfChina(lat, lng)) {
    return { lat, lng };
  }
  const offset = delta(lat, lng);
  return { lat: lat + offset.lat, lng: lng + offset.lng };
}

function gcj02ToWgs84(lat, lng) {
  if (outOfChina(lat, lng)) {
    return { lat, lng };
  }
  const offset = delta(lat, lng);
  return { lat: lat - offset.lat, lng: lng - offset.lng };
}

function gcj02ToBd09(lat, lng) {
  const z = Math.sqrt(lng * lng + lat * lat) + 0.00002 * Math.sin(lat * X_PI);
  const theta = Math.atan2(lat, lng) + 0.000003 * Math.cos(lng * X_PI);
  return { lat: z * Math.sin(theta) + 0.006, lng: z * Math.cos(theta) + 0.0065 };
}

function bd09ToGcj02(lat, lng) {
  const x = lng - 0.0065;
  const y = lat - 0.006;
  const z = Math.sqrt(x * x + y * y) - 0.00002 * Math.sin(y * X_PI);
  const theta = Math.atan2(y, x) - 0.000003 * Math.cos(x * X_PI);
  return { lat: z * Math.sin(theta), lng: z * Math.cos(theta) };
}

function wgs84ToBd09(lat, lng) {
  return gcj02ToBd09(...Object.values(wgs84ToGcj02(lat, lng)));
}

function bd09ToWgs84(lat, lng) {
  return gcj02ToWgs84(...Object.values(bd09ToGcj02(lat, lng)));
}

function haversine(pointA, pointB) {
  const toRadians = (value) => (value * PI) / 180.0;
  const lat1 = toRadians(pointA.lat);
  const lat2 = toRadians(pointB.lat);
  const dLat = toRadians(pointB.lat - pointA.lat);
  const dLng = toRadians(pointB.lng - pointA.lng);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_METERS * c;
}

function withCRS(point, crs) {
  return { lat: point.lat, lng: point.lng, crs };
}

const beijingGcj = wgs84ToGcj02(seedPoints.beijingTiananmen.lat, seedPoints.beijingTiananmen.lng);
const beijingBd = wgs84ToBd09(seedPoints.beijingTiananmen.lat, seedPoints.beijingTiananmen.lng);
const shanghaiGcj = wgs84ToGcj02(seedPoints.shanghaiPeopleSquare.lat, seedPoints.shanghaiPeopleSquare.lng);
const shanghaiBd = gcj02ToBd09(shanghaiGcj.lat, shanghaiGcj.lng);
const shenzhenBd = wgs84ToBd09(seedPoints.shenzhenCivicCenter.lat, seedPoints.shenzhenCivicCenter.lng);
const guangzhouBd = wgs84ToBd09(seedPoints.guangzhouCantonTower.lat, seedPoints.guangzhouCantonTower.lng);

const generated = {
  version: "1.0.0",
  generatedFrom: "tools/generate-consistency-vectors.mjs",
  coordinatePrecision: "double",
  constants: {
    wgs84ToGcj02: { a: A, ee: EE },
    gcj02ToBd09: { x_pi: X_PI },
    haversine: { earthRadiusMeters: EARTH_RADIUS_METERS },
  },
  transform: [
    {
      id: "wgs84_to_gcj02_beijing_tiananmen",
      input: withCRS(seedPoints.beijingTiananmen, "WGS84"),
      targetCRS: "GCJ02",
      expected: withCRS(beijingGcj, "GCJ02"),
      tolerance: 1e-6,
    },
    {
      id: "gcj02_to_wgs84_beijing_tiananmen",
      input: withCRS(beijingGcj, "GCJ02"),
      targetCRS: "WGS84",
      expected: withCRS(gcj02ToWgs84(beijingGcj.lat, beijingGcj.lng), "WGS84"),
      tolerance: 1e-6,
    },
    {
      id: "gcj02_to_bd09_shanghai_people_square",
      input: withCRS(shanghaiGcj, "GCJ02"),
      targetCRS: "BD09",
      expected: withCRS(shanghaiBd, "BD09"),
      tolerance: 1e-6,
    },
    {
      id: "bd09_to_gcj02_shanghai_people_square",
      input: withCRS(shanghaiBd, "BD09"),
      targetCRS: "GCJ02",
      expected: withCRS(bd09ToGcj02(shanghaiBd.lat, shanghaiBd.lng), "GCJ02"),
      tolerance: 1e-6,
    },
    {
      id: "wgs84_to_bd09_shenzhen_civic_center",
      input: withCRS(seedPoints.shenzhenCivicCenter, "WGS84"),
      targetCRS: "BD09",
      expected: withCRS(shenzhenBd, "BD09"),
      tolerance: 1e-6,
    },
    {
      id: "bd09_to_wgs84_guangzhou_canton_tower",
      input: withCRS(guangzhouBd, "BD09"),
      targetCRS: "WGS84",
      expected: withCRS(bd09ToWgs84(guangzhouBd.lat, guangzhouBd.lng), "WGS84"),
      tolerance: 1e-6,
    },
    {
      id: "wgs84_to_gcj02_tokyo_station_out_of_china_noop",
      input: withCRS(seedPoints.tokyoStation, "WGS84"),
      targetCRS: "GCJ02",
      expected: withCRS(seedPoints.tokyoStation, "GCJ02"),
      tolerance: 0.0,
    },
    {
      id: "wgs84_to_wgs84_identity_shanghai_people_square",
      input: withCRS(seedPoints.shanghaiPeopleSquare, "WGS84"),
      targetCRS: "WGS84",
      expected: withCRS(seedPoints.shanghaiPeopleSquare, "WGS84"),
      tolerance: 0.0,
    },
  ],
  distance: [
    {
      id: "wgs84_shanghai_people_square_to_beijing_tiananmen",
      pointA: withCRS(seedPoints.shanghaiPeopleSquare, "WGS84"),
      pointB: withCRS(seedPoints.beijingTiananmen, "WGS84"),
      expectedMeters: haversine(seedPoints.shanghaiPeopleSquare, seedPoints.beijingTiananmen),
      toleranceMeters: 1.0,
    },
    {
      id: "mixed_crs_shanghai_wgs84_to_beijing_bd09",
      pointA: withCRS(seedPoints.shanghaiPeopleSquare, "WGS84"),
      pointB: withCRS(beijingBd, "BD09"),
      expectedMeters: haversine(seedPoints.shanghaiPeopleSquare, bd09ToWgs84(beijingBd.lat, beijingBd.lng)),
      toleranceMeters: 1.0,
    },
    {
      id: "mixed_crs_shenzhen_gcj02_to_guangzhou_bd09",
      pointA: withCRS(wgs84ToGcj02(seedPoints.shenzhenCivicCenter.lat, seedPoints.shenzhenCivicCenter.lng), "GCJ02"),
      pointB: withCRS(guangzhouBd, "BD09"),
      expectedMeters: haversine(
        gcj02ToWgs84(
          wgs84ToGcj02(seedPoints.shenzhenCivicCenter.lat, seedPoints.shenzhenCivicCenter.lng).lat,
          wgs84ToGcj02(seedPoints.shenzhenCivicCenter.lat, seedPoints.shenzhenCivicCenter.lng).lng,
        ),
        bd09ToWgs84(guangzhouBd.lat, guangzhouBd.lng),
      ),
      toleranceMeters: 1.0,
    },
  ],
  errors: [
    {
      id: "invalid_latitude_overflow",
      input: { lat: 91.0, lng: 121.4737, crs: "WGS84" },
      expectedName: "InvalidGeoPointError",
      expectedCode: "INVALID_GEO_POINT",
    },
    {
      id: "invalid_longitude_underflow",
      input: { lat: 31.2304, lng: -181.0, crs: "WGS84" },
      expectedName: "InvalidGeoPointError",
      expectedCode: "INVALID_GEO_POINT",
    },
    {
      id: "unsupported_crs_epsg3857",
      input: { lat: 31.2304, lng: 121.4737, crs: "EPSG3857" },
      expectedName: "UnsupportedCRSError",
      expectedCode: "UNSUPPORTED_CRS",
    },
    {
      id: "missing_crs_field",
      input: { lat: 31.2304, lng: 121.4737 },
      expectedName: "UnsupportedCRSError",
      expectedCode: "UNSUPPORTED_CRS",
    },
    {
      id: "nan_latitude",
      input: { lat: "NaN", lng: 121.4737, crs: "WGS84" },
      expectedName: "InvalidGeoPointError",
      expectedCode: "INVALID_GEO_POINT",
    },
  ],
};

const output = `${JSON.stringify(generated, null, 2)}\n`;
const writePath = process.argv.find((arg) => arg.startsWith("--write="))?.slice("--write=".length);
const checkPath = process.argv.find((arg) => arg.startsWith("--check="))?.slice("--check=".length);

if (writePath) {
  writeFileSync(writePath, output);
}

if (checkPath) {
  const current = readFileSync(checkPath, "utf8");
  if (current !== output) {
    console.error(JSON.stringify({ ok: false, reason: "fixture mismatch", checkPath }, null, 2));
    process.exit(1);
  }
  console.log(JSON.stringify({ ok: true, checkPath }, null, 2));
  process.exit(0);
}

process.stdout.write(output);
