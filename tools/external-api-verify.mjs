import { Geo } from "../typescript/src/index.ts";
import { writeFileSync, existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const AMAP_KEY = process.env.AMAP_KEY;
const BAIDU_AK = process.env.BAIDU_AK;

const randomCount = Number(process.argv.find((arg) => arg.startsWith("--random="))?.slice("--random=".length) ?? "0");
const concurrency = Number(process.argv.find((arg) => arg.startsWith("--concurrency="))?.slice("--concurrency=".length) ?? "2");
const delayMs = Number(process.argv.find((arg) => arg.startsWith("--delay="))?.slice("--delay=".length) ?? "500");
const savePath = process.argv.find((arg) => arg.startsWith("--save="))?.slice("--save=".length) ?? "fixtures/authoritative-vectors.json";

const EARTH_RADIUS_METERS = 6378137.0;

function haversineDistanceMeters(pointA, pointB) {
  const toRadians = (value) => (value * Math.PI) / 180.0;
  const lat1 = toRadians(pointA.lat);
  const lat2 = toRadians(pointB.lat);
  const dLat = toRadians(pointB.lat - pointA.lat);
  const dLng = toRadians(pointB.lng - pointA.lng);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return EARTH_RADIUS_METERS * c;
}

function mulberry32(seed) {
  return function random() {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function generateRandomPoints(count, seed = 20260506) {
  const random = mulberry32(seed);
  const points = [];

  for (let i = 0; i < count; i++) {
    const lat = 18.0 + random() * 35.0;
    const lng = 73.0 + random() * 60.0;

    const outOfChina = lng < 72.004 || lng > 137.8347 || lat < 0.8293 || lat > 55.8271;

    points.push({
      name: `random_${i.toString().padStart(3, "0")}`,
      label: `随机点 ${i + 1}`,
      lat: Math.round(lat * 1000000) / 1000000,
      lng: Math.round(lng * 1000000) / 1000000,
      outOfChina,
    });
  }

  return points;
}

async function amapConvert(locations, coordsys) {
  if (!AMAP_KEY) {
    throw new Error("AMAP_KEY environment variable is required for Amap API verification");
  }

  const url = new URL("https://restapi.amap.com/v3/assistant/coordinate/convert");
  url.searchParams.set("locations", locations);
  url.searchParams.set("coordsys", coordsys);
  url.searchParams.set("output", "json");
  url.searchParams.set("key", AMAP_KEY);

  const response = await fetch(url.toString());
  const data = await response.json();

  if (data.status !== "1") {
    throw new Error(`Amap API error: ${data.info}`);
  }

  const [lng, lat] = data.locations.split(",").map(Number);
  return { lat, lng };
}

async function baiduConvert(coords, from, to) {
  if (!BAIDU_AK) {
    throw new Error("BAIDU_AK environment variable is required for Baidu API verification");
  }

  const url = new URL("http://api.map.baidu.com/geoconv/v1/");
  url.searchParams.set("coords", coords);
  url.searchParams.set("from", from);
  url.searchParams.set("to", to);
  url.searchParams.set("output", "json");
  url.searchParams.set("ak", BAIDU_AK);

  const response = await fetch(url.toString());
  const data = await response.json();

  if (data.status !== 0) {
    throw new Error(`Baidu API error: status ${data.status}`);
  }

  const result = data.result[0];
  return { lat: result.y, lng: result.x };
}

const fixedTestPoints = [
  { name: "beijing_tiananmen", label: "北京天安门", lat: 39.908823, lng: 116.39747 },
  { name: "shanghai_people_square", label: "上海人民广场", lat: 31.2304, lng: 121.4737 },
  { name: "shenzhen_civic_center", label: "深圳市民中心", lat: 22.543096, lng: 114.057865 },
  { name: "guangzhou_canton_tower", label: "广州塔", lat: 23.1085, lng: 113.3196 },
];

async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function runWithConcurrency(tasks, concurrencyLimit, delayBetweenRequests) {
  const results = [];
  const executing = new Set();
  let lastRequestTime = 0;

  for (const task of tasks) {
    const now = Date.now();
    const timeSinceLastRequest = now - lastRequestTime;
    if (timeSinceLastRequest < delayBetweenRequests) {
      await sleep(delayBetweenRequests - timeSinceLastRequest);
    }

    lastRequestTime = Date.now();
    const promise = task().then((result) => {
      executing.delete(promise);
      return result;
    });

    executing.add(promise);
    results.push(promise);

    if (executing.size >= concurrencyLimit) {
      await Promise.race(executing);
    }
  }

  return Promise.all(results);
}

async function verifyWgs84ToGcj02WithPoints(points, concurrencyLimit, delayBetweenRequests) {
  console.log(`\n=== WGS84 → GCJ02 (高德 API 验证) ===`);
  console.log(`测试点数: ${points.length}, 并发数: ${concurrencyLimit}\n`);

  const results = [];
  const vectors = [];
  let completed = 0;

  const tasks = points.map((point) => async () => {
    const localResult = Geo.transform({ lat: point.lat, lng: point.lng, crs: "WGS84" }, "GCJ02");
    const amapResult = await amapConvert(`${point.lng},${point.lat}`, "gps");

    const distanceMeters = haversineDistanceMeters(localResult, amapResult);

    completed++;
    if (completed % 10 === 0 || completed === points.length) {
      console.log(`进度: ${completed}/${points.length}`);
    }

    return {
      point,
      localResult,
      amapResult,
      distanceMeters: Math.round(distanceMeters * 100) / 100,
      outOfChina: point.outOfChina,
    };
  });

  const taskResults = await runWithConcurrency(tasks, concurrencyLimit, delayMs);

  for (const { point, localResult, amapResult, distanceMeters, outOfChina } of taskResults) {
    results.push({
      name: point.label,
      input: { lat: point.lat, lng: point.lng },
      local: localResult,
      amap: amapResult,
      distanceMeters,
      outOfChina,
    });

    vectors.push({
      id: `amap_wgs84_to_gcj02_${point.name}`,
      source: "amap_api",
      input: {
        lat: point.lat,
        lng: point.lng,
        crs: "WGS84",
      },
      targetCRS: "GCJ02",
      expected: {
        lat: amapResult.lat,
        lng: amapResult.lng,
        crs: "GCJ02",
      },
      tolerance: 0.000001,
      note: `${point.label}，高德 API 验证${outOfChina ? "（境外）" : ""}`,
    });
  }

  return { results, vectors };
}

async function verifyGcj02ToBd09WithPoints(points, concurrencyLimit, delayBetweenRequests) {
  console.log(`\n=== GCJ02 → BD09 (百度 API 验证) ===`);
  console.log(`测试点数: ${points.length}, 并发数: ${concurrencyLimit}\n`);

  const results = [];
  const vectors = [];
  let completed = 0;

  const tasks = points.map((point) => async () => {
    const gcj02Point = Geo.transform({ lat: point.lat, lng: point.lng, crs: "WGS84" }, "GCJ02");
    const localResult = Geo.transform(gcj02Point, "BD09");
    const baiduResult = await baiduConvert(`${gcj02Point.lng},${gcj02Point.lat}`, 3, 5);

    const distanceMeters = haversineDistanceMeters(localResult, baiduResult);

    completed++;
    if (completed % 10 === 0 || completed === points.length) {
      console.log(`进度: ${completed}/${points.length}`);
    }

    return {
      point,
      gcj02Point,
      localResult,
      baiduResult,
      distanceMeters: Math.round(distanceMeters * 100) / 100,
    };
  });

  const taskResults = await runWithConcurrency(tasks, concurrencyLimit, delayBetweenRequests);

  for (const { point, gcj02Point, localResult, baiduResult, distanceMeters } of taskResults) {
    results.push({
      name: point.label,
      input: gcj02Point,
      local: localResult,
      baidu: baiduResult,
      distanceMeters,
    });

    vectors.push({
      id: `baidu_gcj02_to_bd09_${point.name}`,
      source: "baidu_api",
      input: {
        lat: gcj02Point.lat,
        lng: gcj02Point.lng,
        crs: "GCJ02",
      },
      targetCRS: "BD09",
      expected: {
        lat: baiduResult.lat,
        lng: baiduResult.lng,
        crs: "BD09",
      },
      tolerance: 0.000001,
      note: `${point.label}，百度 API 验证`,
    });
  }

  return { results, vectors };
}

async function verifyBd09ToGcj02WithPoints(points, concurrencyLimit, delayBetweenRequests) {
  console.log(`\n=== BD09 → GCJ02 (百度 API 验证) ===`);
  console.log(`测试点数: ${points.length}, 并发数: ${concurrencyLimit}\n`);

  const results = [];
  const vectors = [];
  let completed = 0;

  const tasks = points.map((point) => async () => {
    const gcj02Point = Geo.transform({ lat: point.lat, lng: point.lng, crs: "WGS84" }, "GCJ02");
    const bd09Point = Geo.transform(gcj02Point, "BD09");
    const localResult = Geo.transform(bd09Point, "GCJ02");
    const baiduResult = await baiduConvert(`${bd09Point.lng},${bd09Point.lat}`, 5, 3);

    const distanceMeters = haversineDistanceMeters(localResult, baiduResult);

    completed++;
    if (completed % 10 === 0 || completed === points.length) {
      console.log(`进度: ${completed}/${points.length}`);
    }

    return {
      point,
      bd09Point,
      localResult,
      baiduResult,
      distanceMeters: Math.round(distanceMeters * 100) / 100,
    };
  });

  const taskResults = await runWithConcurrency(tasks, concurrencyLimit, delayBetweenRequests);

  for (const { point, bd09Point, localResult, baiduResult, distanceMeters } of taskResults) {
    results.push({
      name: point.label,
      input: bd09Point,
      local: localResult,
      baidu: baiduResult,
      distanceMeters,
    });

    vectors.push({
      id: `baidu_bd09_to_gcj02_${point.name}`,
      source: "baidu_api",
      input: {
        lat: bd09Point.lat,
        lng: bd09Point.lng,
        crs: "BD09",
      },
      targetCRS: "GCJ02",
      expected: {
        lat: baiduResult.lat,
        lng: baiduResult.lng,
        crs: "GCJ02",
      },
      tolerance: 0.000001,
      note: `${point.label}，百度 API 验证`,
    });
  }

  return { results, vectors };
}

async function verifyWgs84ToBd09WithPoints(points, concurrencyLimit, delayBetweenRequests) {
  console.log(`\n=== WGS84 → BD09 (百度 API 验证) ===`);
  console.log(`测试点数: ${points.length}, 并发数: ${concurrencyLimit}\n`);

  const results = [];
  const vectors = [];
  let completed = 0;

  const tasks = points.map((point) => async () => {
    const localResult = Geo.transform({ lat: point.lat, lng: point.lng, crs: "WGS84" }, "BD09");
    const baiduResult = await baiduConvert(`${point.lng},${point.lat}`, 1, 5);

    const distanceMeters = haversineDistanceMeters(localResult, baiduResult);

    completed++;
    if (completed % 10 === 0 || completed === points.length) {
      console.log(`进度: ${completed}/${points.length}`);
    }

    return {
      point,
      localResult,
      baiduResult,
      distanceMeters: Math.round(distanceMeters * 100) / 100,
    };
  });

  const taskResults = await runWithConcurrency(tasks, concurrencyLimit, delayBetweenRequests);

  for (const { point, localResult, baiduResult, distanceMeters } of taskResults) {
    results.push({
      name: point.label,
      input: { lat: point.lat, lng: point.lng },
      local: localResult,
      baidu: baiduResult,
      distanceMeters,
    });

    vectors.push({
      id: `baidu_wgs84_to_bd09_${point.name}`,
      source: "baidu_api",
      input: {
        lat: point.lat,
        lng: point.lng,
        crs: "WGS84",
      },
      targetCRS: "BD09",
      expected: {
        lat: baiduResult.lat,
        lng: baiduResult.lng,
        crs: "BD09",
      },
      tolerance: 0.000001,
      note: `${point.label}，百度 API 验证`,
    });
  }

  return { results, vectors };
}

function loadExistingVectors(filePath) {
  const absolutePath = resolve(filePath);
  if (existsSync(absolutePath)) {
    const content = readFileSync(absolutePath, "utf8");
    return JSON.parse(content);
  }
  return {
    version: "1.0.0",
    description: "地图 API 验证的坐标转换测试数据",
    sources: [],
    transform: [],
    distance: [],
  };
}

function saveVectors(filePath, newVectors, sources) {
  const existing = loadExistingVectors(filePath);

  const existingIds = new Set(existing.transform.map((v) => v.id));
  const uniqueNewVectors = newVectors.filter((v) => !existingIds.has(v.id));

  if (uniqueNewVectors.length === 0) {
    console.log(`\n没有新的测试向量需要保存 (所有 ${newVectors.length} 个向量已存在)`);
    return 0;
  }

  const existingSourceNames = new Set(existing.sources.map((s) => s.name));
  for (const source of sources) {
    if (!existingSourceNames.has(source.name)) {
      existing.sources.push(source);
    }
  }

  existing.transform.push(...uniqueNewVectors);

  const absolutePath = resolve(filePath);
  writeFileSync(absolutePath, JSON.stringify(existing, null, 2) + "\n");

  console.log(`\n已保存 ${uniqueNewVectors.length} 个新测试向量到: ${absolutePath}`);
  return uniqueNewVectors.length;
}

async function main() {
  console.log("外部 API 坐标转换验证工具");
  console.log("=".repeat(50));

  const testPoints = randomCount > 0 ? generateRandomPoints(randomCount) : fixedTestPoints;

  console.log(`\n配置:`);
  console.log(`  测试点数: ${testPoints.length}`);
  console.log(`  并发数: ${concurrency}`);
  console.log(`  请求间隔: ${delayMs}ms`);
  console.log(`  随机模式: ${randomCount > 0 ? "是" : "否"}`);

  const allResults = {
    wgs84ToGcj02: [],
    wgs84ToBd09: [],
    gcj02ToBd09: [],
    bd09ToGcj02: [],
  };

  const allVectors = [];
  const sources = [];
  const errors = [];

  if (AMAP_KEY) {
    sources.push({
      name: "amap_api",
      type: "api",
      provider: "高德地图",
      description: "高德地图坐标转换 API",
      apiDoc: "https://lbs.amap.com/api/webservice/guide/api/convert",
    });

    try {
      const { results, vectors } = await verifyWgs84ToGcj02WithPoints(testPoints, concurrency, delayMs);
      allResults.wgs84ToGcj02 = results;
      allVectors.push(...vectors);
    } catch (error) {
      errors.push({ type: "wgs84ToGcj02", error: error.message });
      console.error(`WGS84 → GCJ02 验证失败: ${error.message}`);
    }
  } else {
    console.log("\n跳过 WGS84 → GCJ02 验证: 未设置 AMAP_KEY 环境变量");
  }

  if (BAIDU_AK) {
    sources.push({
      name: "baidu_api",
      type: "api",
      provider: "百度地图",
      description: "百度地图坐标转换 API",
      apiDoc: "https://lbsyun.baidu.com/index.php?title=webapi/guide/changeposition",
    });

    try {
      const { results, vectors } = await verifyWgs84ToBd09WithPoints(testPoints, concurrency, delayMs);
      allResults.wgs84ToBd09 = results;
      allVectors.push(...vectors);
    } catch (error) {
      errors.push({ type: "wgs84ToBd09", error: error.message });
      console.error(`WGS84 → BD09 验证失败: ${error.message}`);
    }

    try {
      const { results, vectors } = await verifyGcj02ToBd09WithPoints(testPoints, concurrency, delayMs);
      allResults.gcj02ToBd09 = results;
      allVectors.push(...vectors);
    } catch (error) {
      errors.push({ type: "gcj02ToBd09", error: error.message });
      console.error(`GCJ02 → BD09 验证失败: ${error.message}`);
    }

    try {
      const { results, vectors } = await verifyBd09ToGcj02WithPoints(testPoints, concurrency, delayMs);
      allResults.bd09ToGcj02 = results;
      allVectors.push(...vectors);
    } catch (error) {
      errors.push({ type: "bd09ToGcj02", error: error.message });
      console.error(`BD09 → GCJ02 验证失败: ${error.message}`);
    }
  } else {
    console.log("\n跳过百度 API 验证: 未设置 BAIDU_AK 环境变量");
  }

  console.log("\n=== 验证摘要 ===\n");

  const allDistances = [
    ...allResults.wgs84ToGcj02.map((r) => r.distanceMeters),
    ...allResults.wgs84ToBd09.map((r) => r.distanceMeters),
    ...allResults.gcj02ToBd09.map((r) => r.distanceMeters),
    ...allResults.bd09ToGcj02.map((r) => r.distanceMeters),
  ];

  const sortedDistances = allDistances.length > 0 ? [...allDistances].sort((a, b) => a - b) : [];

  if (allDistances.length > 0) {
    const maxDistance = Math.max(...allDistances);
    const minDistance = Math.min(...allDistances);
    const avgDistance = allDistances.reduce((a, b) => a + b, 0) / allDistances.length;
    const medianDistance = sortedDistances[Math.floor(sortedDistances.length / 2)];

    console.log(`最大偏差: ${maxDistance.toFixed(2)} 米`);
    console.log(`最小偏差: ${minDistance.toFixed(2)} 米`);
    console.log(`平均偏差: ${avgDistance.toFixed(2)} 米`);
    console.log(`中位数偏差: ${medianDistance.toFixed(2)} 米`);
    console.log(`测试点数: ${allDistances.length}`);

    const inChinaResults = allResults.wgs84ToGcj02.filter((r) => !r.outOfChina);
    const outOfChinaResults = allResults.wgs84ToGcj02.filter((r) => r.outOfChina);

    console.log(`\n境内点: ${inChinaResults.length} 个`);
    if (inChinaResults.length > 0) {
      const inChinaDistances = inChinaResults.map((r) => r.distanceMeters);
      console.log(`  平均偏差: ${(inChinaDistances.reduce((a, b) => a + b, 0) / inChinaDistances.length).toFixed(2)} 米`);
      console.log(`  最大偏差: ${Math.max(...inChinaDistances).toFixed(2)} 米`);
    }

    console.log(`境外点: ${outOfChinaResults.length} 个`);
    if (outOfChinaResults.length > 0) {
      const outOfChinaDistances = outOfChinaResults.map((r) => r.distanceMeters);
      console.log(`  平均偏差: ${(outOfChinaDistances.reduce((a, b) => a + b, 0) / outOfChinaDistances.length).toFixed(2)} 米`);
      console.log(`  最大偏差: ${Math.max(...outOfChinaDistances).toFixed(2)} 米`);
    }

    const threshold = 5.0;
    const passed = allDistances.every((d) => d <= threshold);
    const failedCount = allDistances.filter((d) => d > threshold).length;

    console.log(`\n验收标准: 偏差 ≤ ${threshold} 米`);
    console.log(`验证结果: ${passed ? "✓ 通过" : "✗ 未通过"}`);

    if (!passed) {
      console.log(`\n超过阈值的测试点: ${failedCount} 个`);
      const failedResults = [...allResults.wgs84ToGcj02, ...allResults.wgs84ToBd09, ...allResults.gcj02ToBd09, ...allResults.bd09ToGcj02].filter(
        (r) => r.distanceMeters > threshold
      );
      failedResults.slice(0, 10).forEach((r) => {
        console.log(`  - ${r.name}: ${r.distanceMeters.toFixed(2)} 米`);
      });
      if (failedCount > 10) {
        console.log(`  ... 还有 ${failedCount - 10} 个`);
      }
    }

    const distribution = {
      "0-0.5米": allDistances.filter((d) => d >= 0 && d < 0.5).length,
      "0.5-1米": allDistances.filter((d) => d >= 0.5 && d < 1).length,
      "1-2米": allDistances.filter((d) => d >= 1 && d < 2).length,
      "2-5米": allDistances.filter((d) => d >= 2 && d < 5).length,
      ">5米": allDistances.filter((d) => d >= 5).length,
    };

    console.log("\n偏差分布:");
    Object.entries(distribution).forEach(([range, count]) => {
      console.log(`  ${range}: ${count} 个 (${((count / allDistances.length) * 100).toFixed(1)}%)`);
    });
  }

  if (errors.length > 0) {
    console.log("\n错误信息:");
    errors.forEach((e) => {
      console.log(`  - ${e.type}: ${e.error}`);
    });
  }

  let savedCount = 0;
  if (allVectors.length > 0) {
    console.log("\n=== 保存权威数据 ===\n");
    savedCount = saveVectors(savePath, allVectors, sources);
  }

  const output = {
    timestamp: new Date().toISOString(),
    config: {
      randomMode: randomCount > 0,
      testCount: testPoints.length,
      concurrency,
    },
    amapKeyConfigured: !!AMAP_KEY,
    baiduAkConfigured: !!BAIDU_AK,
    summary: {
      maxDistanceMeters: allDistances.length > 0 ? Math.max(...allDistances) : null,
      minDistanceMeters: allDistances.length > 0 ? Math.min(...allDistances) : null,
      avgDistanceMeters: allDistances.length > 0 ? allDistances.reduce((a, b) => a + b, 0) / allDistances.length : null,
      medianDistanceMeters: allDistances.length > 0 ? sortedDistances[Math.floor(sortedDistances.length / 2)] : null,
      testCount: allDistances.length,
      passed: allDistances.length > 0 ? allDistances.every((d) => d <= 5.0) : false,
      vectorsSaved: savedCount,
    },
    errors: errors.length > 0 ? errors : undefined,
  };

  console.log("\n完整结果 (JSON):");
  console.log(JSON.stringify(output, null, 2));
}

main().catch((error) => {
  console.error("验证失败:", error);
  process.exit(1);
});
