import type { components, paths } from "./generated/openapi";

// Re-export for consumer convenience
export type { paths, components };

// Named type aliases for common schemas
export type Asset = components["schemas"]["Asset"];
export type SwapRequest = components["schemas"]["SwapRequest"];
export type SwapEstimateResponse = components["schemas"]["SwapEstimateResponse"];
export type SwapQuoteResponse = components["schemas"]["SwapQuoteResponse"];
export type SwapStatusResponse = components["schemas"]["SwapStatusResponse"];
export type StatusTransition = components["schemas"]["StatusTransition"];
export type FeeBreakdown = components["schemas"]["FeeBreakdown"];
export type TransactionListResponse = components["schemas"]["TransactionListResponse"];
export type TransactionSummary = components["schemas"]["TransactionSummary"];
export type PartnerAnalyticsResponse = components["schemas"]["PartnerAnalyticsResponse"];
export type TradingPair = components["schemas"]["TradingPair"];
export type DailyVolume = components["schemas"]["DailyVolume"];
/** Your profile from `GET`/`PATCH /v1/partner/me`: commission, fees per route category, webhook URL, rate limits. */
export type PartnerProfile = components["schemas"]["PartnerMe"];
/** Effective fees for one route category (item of `PartnerProfile.fee_schedule`). */
export type FeeCategory = components["schemas"]["FeeCategory"];
/** Error body of 4xx/5xx responses. */
export type ApiErrorBody = components["schemas"]["Error"];
/** @deprecated Renamed to {@link PartnerProfile}; the profile no longer includes internal settings. */
export type Partner = PartnerProfile;
export type RotateKeyResponse = components["schemas"]["RotateKeyResponse"];
export type WebhookPayload = components["schemas"]["WebhookPayload"];
