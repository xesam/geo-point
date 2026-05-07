export const CRS = {
  WGS84: "WGS84",
  GCJ02: "GCJ02",
  BD09: "BD09",
} as const;

export const CRS_VALUES = Object.values(CRS);

export type CRS = (typeof CRS)[keyof typeof CRS];

export function isCRS(value: unknown): value is CRS {
  return typeof value === "string" && CRS_VALUES.includes(value as CRS);
}
