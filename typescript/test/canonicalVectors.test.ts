import assert from "node:assert/strict";
import test from "node:test";

import vectors from "../../fixtures/consistency-vectors.json" with { type: "json" };
import { Geo } from "../src/index.ts";

type CRS = "WGS84" | "GCJ02" | "BD09";

type GeoPoint = {
  lat: number;
  lng: number;
  crs: CRS;
};

type TransformVector = {
  id: string;
  input: GeoPoint;
  targetCRS: CRS;
  expected: GeoPoint;
  tolerance: number;
};

type DistanceVector = {
  id: string;
  pointA: GeoPoint;
  pointB: GeoPoint;
  expectedMeters: number;
  toleranceMeters: number;
};

type ErrorVector = {
  id: string;
  input: unknown;
  expectedName: string;
  expectedCode: string;
};

test("Geo.point creates a GeoPoint instance with instance methods", () => {
  const point = Geo.point(39.908823, 116.39747, "WGS84");
  const transformed = point.transformTo("GCJ02");
  const distance = point.distanceTo({ lat: 31.2304, lng: 121.4737, crs: "WGS84" });

  assert.equal(point.crs, "WGS84");
  assert.equal(transformed.crs, "GCJ02");
  assert.ok(typeof distance === "number");
});

test("Geo.transform still accepts a plain object input", () => {
  const transformed = Geo.transform({ lat: 39.908823, lng: 116.39747, crs: "WGS84" }, "GCJ02");

  assert.equal(transformed.crs, "GCJ02");
});

for (const vector of vectors.transform as TransformVector[]) {
  test(`transform vector: ${vector.id}`, () => {
    const result = Geo.transform(vector.input, vector.targetCRS);

    assert.equal(result.crs, vector.expected.crs);
    assert.ok(Math.abs(result.lat - vector.expected.lat) <= vector.tolerance);
    assert.ok(Math.abs(result.lng - vector.expected.lng) <= vector.tolerance);
  });
}

for (const vector of vectors.distance as DistanceVector[]) {
  test(`distance vector: ${vector.id}`, () => {
    const result = Geo.distance(vector.pointA, vector.pointB);

    assert.ok(Math.abs(result - vector.expectedMeters) <= vector.toleranceMeters);
  });
}

for (const vector of vectors.errors as ErrorVector[]) {
  test(`error vector: ${vector.id}`, () => {
    assert.throws(
      () => Geo.transform(vector.input as GeoPoint, "WGS84"),
      (error: unknown) => {
        assert.ok(error instanceof Error);
        assert.equal(error.name, vector.expectedName);
        assert.equal(Reflect.get(error, "code"), vector.expectedCode);
        return true;
      },
    );
  });
}
