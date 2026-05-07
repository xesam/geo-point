import {
  compareImplementations,
  evaluateKotlinBatch,
  evaluateSwiftBatch,
  evaluateTypeScriptBatch,
} from "./cross-language-lib.mjs";

const CRS_VALUES = ["WGS84", "GCJ02", "BD09"];
const sampleCount = Number(process.argv.find((arg) => arg.startsWith("--count="))?.slice("--count=".length) ?? "200");

function mulberry32(seed) {
  return function random() {
    let t = seed += 0x6D2B79F5;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const random = mulberry32(20260427);

function randomBetween(min, max) {
  return min + (max - min) * random();
}

function randomCRS() {
  return CRS_VALUES[Math.floor(random() * CRS_VALUES.length)];
}

function randomPoint() {
  return {
    lat: randomBetween(-89.9, 89.9),
    lng: randomBetween(-179.9, 179.9),
    crs: randomCRS(),
  };
}

const operations = [];
for (let index = 0; index < sampleCount; index += 1) {
  operations.push({
    id: `transform_${index}`,
    type: "transform",
    point: randomPoint(),
    targetCRS: randomCRS(),
  });
  operations.push({
    id: `distance_${index}`,
    type: "distance",
    pointA: randomPoint(),
    pointB: randomPoint(),
  });
}

const tsResults = evaluateTypeScriptBatch(operations);
const kotlinResults = evaluateKotlinBatch(operations);
const swiftResults = evaluateSwiftBatch(operations);
const mismatches = [
  ...compareImplementations("typescript", tsResults, "kotlin", kotlinResults),
  ...compareImplementations("typescript", tsResults, "swift", swiftResults),
  ...compareImplementations("kotlin", kotlinResults, "swift", swiftResults),
];

if (mismatches.length > 0) {
  console.error(JSON.stringify({ ok: false, mismatches: mismatches.slice(0, 20), totalMismatches: mismatches.length }, null, 2));
  process.exit(1);
}

console.log(JSON.stringify({ ok: true, operations: operations.length, sampleCount }, null, 2));
