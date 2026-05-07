export type GeoErrorCode = "INVALID_GEO_POINT" | "UNSUPPORTED_CRS";

export class InvalidGeoPointError extends Error {
  code: GeoErrorCode;

  constructor(message: string) {
    super(message);
    this.name = "InvalidGeoPointError";
    this.code = "INVALID_GEO_POINT";
  }
}

export class UnsupportedCRSError extends Error {
  code: GeoErrorCode;

  constructor(message: string) {
    super(message);
    this.name = "UnsupportedCRSError";
    this.code = "UNSUPPORTED_CRS";
  }
}
