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
export type Partner = components["schemas"]["Partner"];
export type RotateKeyResponse = components["schemas"]["RotateKeyResponse"];
export type WebhookPayload = components["schemas"]["WebhookPayload"];
