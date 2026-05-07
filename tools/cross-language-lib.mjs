import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";

import { Geo } from "../typescript/src/index.ts";

export function evaluateTypeScript(operation) {
  try {
    if (operation.type === "transform") {
      return {
        id: operation.id,
        type: operation.type,
        status: "ok",
        value: Geo.transform(operation.point, operation.targetCRS),
      };
    }

    if (operation.type === "error") {
      return {
        id: operation.id,
        type: operation.type,
        status: "ok",
        value: Geo.transform(operation.input, operation.targetCRS),
      };
    }

    return {
      id: operation.id,
      type: operation.type,
      status: "ok",
      value: Geo.distance(operation.pointA, operation.pointB),
    };
  } catch (error) {
    return {
      id: operation.id,
      type: operation.type,
      status: "error",
      name: error.name,
      code: Reflect.get(error, "code"),
      message: error.message,
    };
  }
}

export function evaluateTypeScriptBatch(operations) {
  return operations.map(evaluateTypeScript);
}

export function evaluateKotlinBatch(operations) {
  const request = { operations };
  const tempDir = mkdtempSync(join(tmpdir(), "geo-compare-"));
  const requestPath = join(tempDir, "request.json");
  writeFileSync(requestPath, JSON.stringify(request, null, 2));

  const kotlinRun = spawnSync(
    "./gradlew",
    ["-q", "runGeoCli", `-PgeoRequestFile=${requestPath}`],
    {
      cwd: resolve("kotlin"),
      encoding: "utf8",
    },
  );

  rmSync(tempDir, { recursive: true, force: true });

  if (kotlinRun.status !== 0) {
    throw new Error(kotlinRun.stderr || kotlinRun.stdout);
  }

  return JSON.parse(kotlinRun.stdout).results;
}

export function evaluateSwiftBatch(operations) {
  const request = { operations };
  const tempDir = mkdtempSync(join(tmpdir(), "geo-compare-"));
  const requestPath = join(tempDir, "request.json");
  writeFileSync(requestPath, JSON.stringify(request, null, 2));

  const swiftRun = spawnSync(
    "swift",
    ["run", "--package-path", resolve("swift"), "GeoPointBatchCli", requestPath],
    {
      cwd: resolve("."),
      encoding: "utf8",
    },
  );

  rmSync(tempDir, { recursive: true, force: true });

  if (swiftRun.status !== 0) {
    throw new Error(swiftRun.stderr || swiftRun.stdout);
  }

  return JSON.parse(swiftRun.stdout).results;
}

function transformEqual(left, right, tolerance) {
  return left.status === right.status
    && left.value.crs === right.value.crs
    && Math.abs(left.value.lat - right.value.lat) <= tolerance
    && Math.abs(left.value.lng - right.value.lng) <= tolerance;
}

function distanceEqual(left, right, tolerance) {
  return left.status === right.status
    && Math.abs(left.value - right.value) <= tolerance;
}

function errorEqual(left, right) {
  return left.status === right.status
    && left.name === right.name
    && left.code === right.code;
}

export function compareBatch(tsResults, kotlinResults, options = {}) {
  const transformTolerance = options.transformTolerance ?? 1e-6;
  const distanceTolerance = options.distanceTolerance ?? 1e-6;
  const byId = new Map(kotlinResults.map((result) => [result.id, result]));
  const mismatches = [];

  for (const result of tsResults) {
    const kotlinResult = byId.get(result.id);
    if (!kotlinResult) {
      mismatches.push({ id: result.id, reason: "missing peer result" });
      continue;
    }

    let matched = false;
    if (result.status === "ok" && (result.type === "transform" || result.type === "error")) {
      matched = transformEqual(result, kotlinResult, transformTolerance);
    } else if (result.status === "ok" && result.type === "distance") {
      matched = distanceEqual(result, kotlinResult, distanceTolerance);
    } else if (result.status === "error") {
      matched = errorEqual(result, kotlinResult);
    }

    if (!matched) {
      mismatches.push({
        id: result.id,
        type: result.type,
        typescript: result,
        kotlin: kotlinResult,
      });
    }
  }

  return mismatches;
}

export function compareImplementations(leftLabel, leftResults, rightLabel, rightResults, options = {}) {
  return compareBatch(leftResults, rightResults, options).map((mismatch) => ({
    left: leftLabel,
    right: rightLabel,
    ...mismatch,
    [leftLabel]: mismatch.typescript,
    [rightLabel]: mismatch.kotlin,
  }));
}
