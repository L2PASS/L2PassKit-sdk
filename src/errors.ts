/**
 * Error thrown by the SwapKit SDK for API errors.
 */
export class SwapKitError extends Error {
  /** API error code (e.g., INVALID_ASSET, RATE_LIMITED) */
  public readonly code: string;
  /** HTTP status code if available */
  public readonly statusCode?: number;

  constructor(code: string, message: string, statusCode?: number) {
    super(message);
    this.name = "SwapKitError";
    this.code = code;
    this.statusCode = statusCode;
  }
}

/** All API error codes returned by the SwapKit API */
export const ErrorCodes = {
  INVALID_ASSET: "INVALID_ASSET",
  INVALID_AMOUNT: "INVALID_AMOUNT",
  INVALID_SLIPPAGE: "INVALID_SLIPPAGE",
  INVALID_DEADLINE: "INVALID_DEADLINE",
  INVALID_RECIPIENT: "INVALID_RECIPIENT",
  MISSING_REFUND_ADDRESS: "MISSING_REFUND_ADDRESS",
  INVALID_QUOTE_ID: "INVALID_QUOTE_ID",
  QUOTE_NOT_FOUND: "QUOTE_NOT_FOUND",
  UPSTREAM_VALIDATION: "UPSTREAM_VALIDATION",
  UPSTREAM_ERROR: "UPSTREAM_ERROR",
  UNAUTHORIZED: "UNAUTHORIZED",
  RATE_LIMITED: "RATE_LIMITED",
  INVALID_REQUEST: "INVALID_REQUEST",
  INTERNAL: "INTERNAL",
  INTERNAL_ERROR: "INTERNAL_ERROR",
} as const;

export type ErrorCode = (typeof ErrorCodes)[keyof typeof ErrorCodes];
