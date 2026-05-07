import authoritativeVectors from "../fixtures/authoritative-vectors.json" with { type: "json" };
import { Geo } from "../typescript/src/index.ts";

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

function verifyTransform(vectors) {
  const errors = [];
  const deviations = [];

  for (const vector of vectors) {
    try {
      const result = Geo.transform(vector.input, vector.targetCRS);

      if (vector.expected) {
        const distanceMeters = haversineDistanceMeters(result, vector.expected);
        deviations.push({
          id: vector.id,
          type: `${vector.input.crs} → ${vector.targetCRS}`,
          source: vector.source,
          distanceMeters,
        });

        const latDiff = Math.abs(result.lat - vector.expected.lat);
        const lngDiff = Math.abs(result.lng - vector.expected.lng);
        const tolerance = vector.tolerance ?? 0.000001;

        if (latDiff > tolerance || lngDiff > tolerance) {
          errors.push({
            id: vector.id,
            reason: "exceeds tolerance",
            expected: vector.expected,
            actual: result,
            latDiff,
            lngDiff,
            tolerance,
            distanceMeters,
          });
        }
      }
    } catch (error) {
      errors.push({
        id: vector.id,
        reason: "unexpected error",
        error: error.message,
      });
    }
  }

  return { errors, deviations };
}

function verifyDistance(vectors) {
  const errors = [];

  for (const vector of vectors) {
    try {
      const result = Geo.distance(vector.pointA, vector.pointB);

      if (vector.expectedMeters !== undefined) {
        const diff = Math.abs(result - vector.expectedMeters);
        const tolerance = vector.toleranceMeters ?? 1.0;

        if (diff > tolerance) {
          errors.push({
            id: vector.id,
            reason: "distance exceeds tolerance",
            expected: vector.expectedMeters,
            actual: result,
            diff,
            tolerance,
          });
        }
      }
    } catch (error) {
      errors.push({
        id: vector.id,
        reason: "unexpected error",
        error: error.message,
      });
    }
  }

  return errors;
}

console.log("=== 阶段一：基准实现正确性验证 ===\n");
console.log("验证对象: TypeScript 实现（基准实现）");
console.log(`数据来源: ${authoritativeVectors.sources.map((s) => s.name).join(", ")}`);
console.log(`转换测试数: ${authoritativeVectors.transform.length}`);
console.log(`距离测试数: ${authoritativeVectors.distance.length}\n`);

const { errors: transformErrors, deviations } = verifyTransform(authoritativeVectors.transform);
const distanceErrors = verifyDistance(authoritativeVectors.distance);

console.log("坐标转换测试:");
if (transformErrors.length === 0) {
  console.log("  ✓ 所有测试通过");
} else {
  console.log(`  ✗ ${transformErrors.length} 个测试失败:`);
  transformErrors.forEach((e) => {
    console.log(`    - ${e.id}: ${e.reason}`);
    if (e.expected) {
      console.log(`      期望: lat=${e.expected.lat}, lng=${e.expected.lng}`);
      console.log(`      实际: lat=${e.actual.lat}, lng=${e.actual.lng}`);
      console.log(`      偏差: ${e.distanceMeters.toFixed(2)} 米`);
    }
  });
}

console.log("\n距离计算测试:");
if (distanceErrors.length === 0) {
  console.log("  ✓ 所有测试通过");
} else {
  console.log(`  ✗ ${distanceErrors.length} 个测试失败:`);
  distanceErrors.forEach((e) => {
    console.log(`    - ${e.id}: ${e.reason}`);
    if (e.expected !== undefined) {
      console.log(`      期望: ${e.expected} 米`);
      console.log(`      实际: ${e.actual} 米`);
      console.log(`      偏差: ${e.diff} 米 (容差: ${e.tolerance} 米)`);
    }
  });
}

console.log("\n=== 偏差统计 ===\n");

if (deviations.length > 0) {
  const distances = deviations.map((d) => d.distanceMeters);
  const maxDistance = Math.max(...distances);
  const minDistance = Math.min(...distances);
  const avgDistance = distances.reduce((a, b) => a + b, 0) / distances.length;
  const sortedDistances = [...distances].sort((a, b) => a - b);
  const medianDistance = sortedDistances[Math.floor(sortedDistances.length / 2)];

  console.log(`最大偏差: ${maxDistance.toFixed(2)} 米`);
  console.log(`最小偏差: ${minDistance.toFixed(2)} 米`);
  console.log(`平均偏差: ${avgDistance.toFixed(2)} 米`);
  console.log(`中位数偏差: ${medianDistance.toFixed(2)} 米`);
  console.log(`测试点数: ${distances.length}`);

  const byType = {};
  deviations.forEach((d) => {
    if (!byType[d.type]) byType[d.type] = [];
    byType[d.type].push(d.distanceMeters);
  });

  console.log("\n按转换类型统计:");
  Object.keys(byType).sort().forEach((type) => {
    const typeDistances = byType[type];
    const typeMax = Math.max(...typeDistances);
    const typeAvg = typeDistances.reduce((a, b) => a + b, 0) / typeDistances.length;
    console.log(`  ${type}: ${typeDistances.length} 个, 最大 ${typeMax.toFixed(2)} 米, 平均 ${typeAvg.toFixed(2)} 米`);
  });

  const distribution = {
    "0-0.5米": distances.filter((d) => d >= 0 && d < 0.5).length,
    "0.5-1米": distances.filter((d) => d >= 0.5 && d < 1).length,
    "1-2米": distances.filter((d) => d >= 1 && d < 2).length,
    "2-5米": distances.filter((d) => d >= 2 && d < 5).length,
    "5-10米": distances.filter((d) => d >= 5 && d < 10).length,
    ">10米": distances.filter((d) => d >= 10).length,
  };

  console.log("\n偏差分布:");
  Object.entries(distribution).forEach(([range, count]) => {
    if (count > 0) {
      console.log(`  ${range}: ${count} 个 (${((count / distances.length) * 100).toFixed(1)}%)`);
    }
  });
}

console.log("\n=== 验证摘要 ===\n");

const allPassed = transformErrors.length === 0 && distanceErrors.length === 0;

if (allPassed) {
  console.log("✓ 所有验证通过");
  console.log("\n结论: TypeScript 实现与权威数据一致，可作为基准实现。");
} else {
  console.log("✗ 验证未通过");
  console.log(`\n错误统计: 转换(${transformErrors.length}), 距离(${distanceErrors.length})`);
}

const output = {
  ok: allPassed,
  timestamp: new Date().toISOString(),
  stage: "authoritative-verification",
  target: "typescript",
  dataSource: authoritativeVectors.sources,
  testCount: {
    transform: authoritativeVectors.transform.length,
    distance: authoritativeVectors.distance.length,
  },
  deviation: deviations.length > 0 ? {
    maxMeters: Math.max(...deviations.map((d) => d.distanceMeters)),
    minMeters: Math.min(...deviations.map((d) => d.distanceMeters)),
    avgMeters: deviations.map((d) => d.distanceMeters).reduce((a, b) => a + b, 0) / deviations.length,
    medianMeters: [...deviations.map((d) => d.distanceMeters)].sort((a, b) => a - b)[Math.floor(deviations.length / 2)],
  } : undefined,
  results: {
    transform: { passed: transformErrors.length === 0, errorCount: transformErrors.length },
    distance: { passed: distanceErrors.length === 0, errorCount: distanceErrors.length },
  },
  errors: allPassed ? undefined : { transform: transformErrors, distance: distanceErrors },
};

console.log("\n完整结果 (JSON):");
console.log(JSON.stringify(output, null, 2));

if (!allPassed) {
  process.exit(1);
}
