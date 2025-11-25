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
    message: string,
    public statusCode = 400,
  ) {
    super(message);
    this.name = "DataExportError";
  }
}
