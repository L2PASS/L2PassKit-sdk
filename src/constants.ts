/**
 * Runtime constants mirroring enums in `spec/openapi.yaml`.
 * Regenerate or adjust when the public OpenAPI spec changes.
 */

/** Values for `SwapStatusResponse.status` and related swap state. */
export const SwapStatus = {
  CREATED: "CREATED",
  PENDING: "PENDING",
  DEPOSIT_RECEIVED: "DEPOSIT_RECEIVED",
  SWAP_IN_PROGRESS: "SWAP_IN_PROGRESS",
  COMPLETED: "COMPLETED",
  FAILED: "FAILED",
  REFUNDED: "REFUNDED",
  INCOMPLETE_DEPOSIT: "INCOMPLETE_DEPOSIT",
  /** No deposit by the deadline. Can still move on if a late deposit arrives within 24 hours. */
  EXPIRED: "EXPIRED",
} as const;

/** Statuses after which the swap does not change (EXPIRED only changes if a late deposit arrives). */
export const FinalSwapStatuses: readonly SwapStatusCode[] = [
  SwapStatus.COMPLETED,
  SwapStatus.REFUNDED,
  SwapStatus.FAILED,
  SwapStatus.EXPIRED,
];

export type SwapStatusCode = (typeof SwapStatus)[keyof typeof SwapStatus];

/** Allowed `status` query values for `GET /v1/partner/transactions` (subset: no `CREATED`). */
export const TransactionListStatus = {
  PENDING: "PENDING",
  DEPOSIT_RECEIVED: "DEPOSIT_RECEIVED",
  SWAP_IN_PROGRESS: "SWAP_IN_PROGRESS",
  COMPLETED: "COMPLETED",
  FAILED: "FAILED",
  REFUNDED: "REFUNDED",
  INCOMPLETE_DEPOSIT: "INCOMPLETE_DEPOSIT",
  EXPIRED: "EXPIRED",
} as const;

export type TransactionListStatusCode = (typeof TransactionListStatus)[keyof typeof TransactionListStatus];

/** `period` query for `GET /v1/partner/analytics`. */
export const AnalyticsPeriod = {
  HOURS_24: "24h",
  DAYS_7: "7d",
  DAYS_30: "30d",
} as const;

export type AnalyticsPeriodCode = (typeof AnalyticsPeriod)[keyof typeof AnalyticsPeriod];

/** `event_type` on webhook payloads. */
export const WebhookEventType = {
  SWAP_STATUS_CHANGED: "swap.status_changed",
} as const;

export type WebhookEventTypeCode = (typeof WebhookEventType)[keyof typeof WebhookEventType];

/**
 * Builds an asset id in `chain:symbol` form. Prefer ids returned by `GET /v1/assets` / `SwapKit.assets.list()`.
 */
export function assetId(chain: string, symbol: string): string {
  return `${chain}:${symbol}`;
}
