import vectors from "../fixtures/consistency-vectors.json" with { type: "json" };
import {
  compareImplementations,
  evaluateKotlinBatch,
  evaluateSwiftBatch,
  evaluateTypeScriptBatch,
} from "./cross-language-lib.mjs";

const skipSwift = process.argv.includes("--skip-swift");

function toTransformOperation(vector) {
  return {
    id: vector.id,
    type: "transform",
    point: vector.input,
    targetCRS: vector.targetCRS,
  };
}

function toDistanceOperation(vector) {
  return {
    id: vector.id,
    type: "distance",
    pointA: vector.pointA,
    pointB: vector.pointB,
  };
}

function toErrorOperation(vector) {
  return {
    id: vector.id,
    type: "error",
    input: vector.input,
    targetCRS: "WGS84",
  };
}

const operations = [
  ...vectors.transform.map(toTransformOperation),
  ...vectors.distance.map(toDistanceOperation),
  ...vectors.errors.map(toErrorOperation),
];

console.log("=== 阶段二：跨语言实现一致性验证 ===\n");
console.log("基准实现: TypeScript");
console.log(`验证对象: Kotlin${skipSwift ? "" : "、Swift"} 实现`);
console.log(`测试向量数: ${operations.length}\n`);

const tsResults = evaluateTypeScriptBatch(operations);
const kotlinResults = evaluateKotlinBatch(operations);

const mismatches = [...compareImplementations("typescript", tsResults, "kotlin", kotlinResults)];

let swiftResults = null;
if (!skipSwift) {
  try {
    swiftResults = evaluateSwiftBatch(operations);
    mismatches.push(
      ...compareImplementations("typescript", tsResults, "swift", swiftResults),
      ...compareImplementations("kotlin", kotlinResults, "swift", swiftResults)
    );
  } catch (error) {
    console.log(`Swift 验证跳过: ${error.message}\n`);
  }
}

if (mismatches.length > 0) {
  console.log("✗ 验证未通过\n");
  console.log(`发现 ${mismatches.length} 个不一致:`);
  mismatches.slice(0, 10).forEach((m) => {
    console.log(`  - ${m.id}: ${m.left} vs ${m.right}`);
  });
  if (mismatches.length > 10) {
    console.log(`  ... 还有 ${mismatches.length - 10} 个`);
  }
  console.log("\n完整结果 (JSON):");
  console.log(JSON.stringify({ ok: false, mismatches }, null, 2));
  process.exit(1);
}

console.log("✓ 所有验证通过\n");

const verifiedImplementations = ["typescript", "kotlin", ...(swiftResults ? ["swift"] : [])];
console.log(`结论: ${verifiedImplementations.join("、")} ${verifiedImplementations.length > 2 ? "三种" : "两种"}实现结果一致。`);

const output = {
  ok: true,
  timestamp: new Date().toISOString(),
  stage: "consistency-verification",
  baseline: "typescript",
  targets: swiftResults ? ["kotlin", "swift"] : ["kotlin"],
  compared: tsResults.length,
  implementations: verifiedImplementations,
};

console.log("\n完整结果 (JSON):");
console.log(JSON.stringify(output, null, 2));
