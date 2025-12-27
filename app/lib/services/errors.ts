export class MarketplaceActionError extends Error {
  constructor(
    message: string,
    public statusCode = 400,
  ) {
    super(message);
    this.name = "MarketplaceActionError";
  }
}

export class DataExportError extends Error {
  constructor(
    public readonly code: string,
    public statusCode = 400,
    message?: string,
  ) {
    super(message ?? code);
    this.name = "DataExportError";
  }
}
