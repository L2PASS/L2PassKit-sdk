import { createSwapKitClient, type SwapKitClientOptions, type SwapKitRawClient } from "./client";
import type { operations } from "./generated/openapi";
import { SwapKitError } from "./errors";
import { swapKitErrorFromResponseBody } from "./swapkit-error-parse";
import type { SwapRequest } from "./types";

/** Per-request options forwarded to `fetch` (e.g. cancellation / timeouts). */
export interface SwapKitRequestOptions {
  signal?: AbortSignal;
}

export interface CreateSwapKitOptions extends SwapKitClientOptions {
  /**
   * When `true`, API error responses throw {@link SwapKitError} instead of returning an `error` field.
   * Successful results keep the same `{ data, response }` shape (no `error`).
   */
  throwOnError?: boolean;
}

type ListTransactionsQuery = NonNullable<operations["listTransactions"]["parameters"]["query"]>;
type GetAnalyticsQuery = NonNullable<operations["getAnalytics"]["parameters"]["query"]>;

function signalInit(options?: SwapKitRequestOptions): { signal?: AbortSignal } | undefined {
  return options?.signal !== undefined ? { signal: options.signal } : undefined;
}

async function applyThrow<T extends { error?: unknown; response: Response }>(
  promise: Promise<T>,
  throwOnError: boolean
): Promise<T> {
  const result = await promise;
  if (!throwOnError) {
    return result;
  }
  if (result.error !== undefined && result.error !== null) {
    throw swapKitErrorFromResponseBody(result.error, result.response.status);
  }
  return result;
}

/**
 * High-level SwapKit client: named methods and nested namespaces instead of raw path strings.
 *
 * Create with {@link createSwapKit}. For full control over URLs and middleware, use {@link createSwapKitClient}.
 */
export class SwapKit {
  constructor(
    private readonly raw: SwapKitRawClient,
    private readonly throwOnError: boolean
  ) {}

  /**
   * Supported assets (stablecoins, native coins and tokens) for swaps.
   */
  readonly assets = {
    /**
     * List all active assets. Use each item's `id` in swap requests.
     */
    list: (options?: SwapKitRequestOptions) =>
      applyThrow(this.raw.GET("/v1/assets", signalInit(options)), this.throwOnError),
  };

  /**
   * Swap estimates, quotes, and status polling.
   */
  readonly swap = {
    /**
     * Preview of a swap: output, fees and rate. No deposit address; its `quote_id` cannot be tracked.
     */
    estimate: (body: SwapRequest, options?: SwapKitRequestOptions) =>
      applyThrow(
        this.raw.POST("/v1/swap/estimate", { body, ...signalInit(options) }),
        this.throwOnError
      ),

    /**
     * Create a swap and get its deposit address. Send exactly `amount_in` to `deposit_address`
     * (with `deposit_memo` when set, e.g. Stellar) before `deadline`.
     */
    quote: (body: SwapRequest, options?: SwapKitRequestOptions) =>
      applyThrow(
        this.raw.POST("/v1/swap/quote", { body, ...signalInit(options) }),
        this.throwOnError
      ),

    /**
     * Current swap status and transition history for a quote.
     */
    getStatus: (quoteId: string, options?: SwapKitRequestOptions) =>
      applyThrow(
        this.raw.GET("/v1/swap/status/{quoteId}", {
          params: { path: { quoteId } },
          ...signalInit(options),
        }),
        this.throwOnError
      ),
  };

  /**
   * Partner profile, key rotation, transactions, and analytics.
   */
  readonly partner = {
    /**
     * Your profile: commission and its maximum, fees per route category, webhook URL, rate limits.
     */
    getProfile: (options?: SwapKitRequestOptions) =>
      applyThrow(this.raw.GET("/v1/partner/me", signalInit(options)), this.throwOnError),

    /**
     * Set your commission in basis points (0 to `partner_fee_bps_max` from {@link getProfile}).
     * Applies to quotes created afterwards. Returns the updated profile.
     */
    updateCommission: (partnerFeeBps: number, options?: SwapKitRequestOptions) =>
      applyThrow(
        this.raw.PATCH("/v1/partner/me", {
          body: { partner_fee_bps: partnerFeeBps },
          ...signalInit(options),
        }),
        this.throwOnError
      ),

    /**
     * Rotate the API key. The previous key stops working immediately; store the new key securely.
     */
    rotateApiKey: (options?: SwapKitRequestOptions) =>
      applyThrow(
        this.raw.POST("/v1/partner/rotate-key", { ...signalInit(options) }),
        this.throwOnError
      ),

    /**
     * Paginated swap transactions for this partner.
     */
    listTransactions: (query?: ListTransactionsQuery, options?: SwapKitRequestOptions) =>
      applyThrow(
        this.raw.GET("/v1/partner/transactions", {
          params: { query: query ?? {} },
          ...signalInit(options),
        }),
        this.throwOnError
      ),

    /**
     * Aggregated metrics for a time window (`24h`, `7d`, `30d`).
     */
    getAnalytics: (query?: GetAnalyticsQuery, options?: SwapKitRequestOptions) =>
      applyThrow(
        this.raw.GET("/v1/partner/analytics", {
          params: { query: query ?? {} },
          ...signalInit(options),
        }),
        this.throwOnError
      ),
  };

  /**
   * Underlying `openapi-fetch` client (paths like `/v1/assets`, full request control).
   */
  get rawClient(): SwapKitRawClient {
    return this.raw;
  }
}

/**
 * Creates a high-level SwapKit client with grouped methods (`assets`, `swap`, `partner`).
 *
 * @example
 * ```ts
 * const kit = createSwapKit({ apiKey: process.env.L2PASS_API_KEY! });
 * const { data: assets } = await kit.assets.list();
 * ```
 */
export function createSwapKit(options: CreateSwapKitOptions): SwapKit {
  const { throwOnError = false, ...clientOptions } = options;
  const raw = createSwapKitClient(clientOptions);
  return new SwapKit(raw, throwOnError);
}
