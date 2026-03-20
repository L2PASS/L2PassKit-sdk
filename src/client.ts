import createClient, { type Middleware } from "openapi-fetch";
import type { paths } from "./generated/openapi";
import { SDK_PACKAGE_NAME, SDK_VERSION } from "./version";

export interface SwapKitClientOptions {
  /** Partner API key */
  apiKey: string;
  /** Base URL (default: https://api.l2pass.com) */
  baseUrl?: string;
  /**
   * Overrides the default `User-Agent` (`@l2pass/swapkit-sdk/{version}`).
   * Set to empty string to omit the header (not recommended).
   */
  userAgent?: string;
}

const DEFAULT_BASE_URL = "https://api.l2pass.com";

function defaultUserAgent(): string {
  return `${SDK_PACKAGE_NAME}/${SDK_VERSION}`;
}

/**
 * Creates a typed SwapKit API client (low-level `openapi-fetch`).
 *
 * @example
 * ```ts
 * const client = createSwapKitClient({ apiKey: "sk_..." });
 * const { data } = await client.GET("/v1/assets");
 * ```
 */
export function createSwapKitClient(options: SwapKitClientOptions) {
  const ua =
    options.userAgent === undefined
      ? defaultUserAgent()
      : options.userAgent.length > 0
        ? options.userAgent
        : null;

  const client = createClient<paths>({
    baseUrl: options.baseUrl ?? DEFAULT_BASE_URL,
  });

  const authMiddleware: Middleware = {
    async onRequest({ request }) {
      request.headers.set("X-API-Key", options.apiKey);
      if (ua !== null) {
        request.headers.set("User-Agent", ua);
      }
      return request;
    },
  };

  client.use(authMiddleware);
  return client;
}

export type SwapKitRawClient = ReturnType<typeof createSwapKitClient>;
