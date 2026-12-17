# @l2pass/swapkit-sdk

TypeScript client for the **L2Pass SwapKit** partner HTTP API: typed requests, helpers, and webhook signature verification.

## Documentation

- **Interactive reference** (HTTP API + this SDK guide): [api.l2pass.com/docs](https://api.l2pass.com/docs)
- **Package on npm**: [@l2pass/swapkit-sdk](https://www.npmjs.com/package/@l2pass/swapkit-sdk)
- **Examples**: [`examples/basic-swap.ts`](./examples/basic-swap.ts), [`examples/webhook-handler.ts`](./examples/webhook-handler.ts)

## Installation

```bash
npm install @l2pass/swapkit-sdk
```

## Quick start

Use **`createSwapKit`** for grouped methods (`kit.assets.list()`, `kit.swap.quote()`, …). Each call returns the same `{ data, error, response }` shape as [`openapi-fetch`](https://github.com/openapi-ts/openapi-typescript/tree/main/packages/openapi-fetch).

```typescript
import { createSwapKit, AnalyticsPeriod, FinalSwapStatuses } from "@l2pass/swapkit-sdk";

const kit = createSwapKit({
  apiKey: "sk_live_...",
  // baseUrl optional; default https://api.l2pass.com
});

const { data: assets } = await kit.assets.list();
const originAsset = assets?.find((a) => a.id === "ethereum:USDC");
const destAsset = assets?.find((a) => a.id === "arbitrum:USDC");
if (!originAsset || !destAsset) throw new Error("Assets unavailable");

const { data: estimate } = await kit.swap.estimate({
  origin_asset: originAsset.id,
  dest_asset: destAsset.id,
  amount: "100000000", // integer string in smallest units: 100 USDC (6 decimals)
  decimals: 6, // optional check: must match the origin asset, else INVALID_AMOUNT
  recipient: "0x742d35cc6634c0532925a3b844bc9e7595f2bd18",
});
// estimate.amount_out is already after all fees (equals estimate.fees.net_output).

const { data: quote } = await kit.swap.quote({
  origin_asset: originAsset.id,
  dest_asset: destAsset.id,
  amount: "100000000",
  recipient: "0x742d35cc6634c0532925a3b844bc9e7595f2bd18",
  refund_to: "0x9642438c800E4616B977cF52AA1310725754c807",
  // Optional:
  // slippage_bps: 5,   // default 5; volatile pairs need more
  // deadline: "...",   // RFC3339, 1 to 24 hours ahead; default 1 hour
  // private: true,     // confidential swap
});

// Show the user: send exactly quote.amount_in to quote.deposit_address before quote.deadline.
// On Stellar, quote.deposit_memo is set and the deposit must include it.
if (quote?.deposit_memo) console.log("Memo:", quote.deposit_memo);

const { data: status } = await kit.swap.getStatus(quote!.quote_id);
if (status && FinalSwapStatuses.includes(status.status)) {
  // COMPLETED, REFUNDED, FAILED or EXPIRED (no deposit by the deadline)
}

const { data: analytics } = await kit.partner.getAnalytics({
  period: AnalyticsPeriod.DAYS_7,
});
```

### Your commission

```typescript
const { data: me } = await kit.partner.getProfile();
// me.partner_fee_bps, me.partner_fee_bps_max, me.fee_schedule (what users pay per route category)
await kit.partner.updateCommission(10); // 10 bps, from 0 to me.partner_fee_bps_max
```

### Throw on error

Pass **`throwOnError: true`** to fail fast with **`SwapKitError`**:

```typescript
const kit = createSwapKit({ apiKey: "...", throwOnError: true });
const { data: me } = await kit.partner.getProfile();
```

### Cancellation / timeouts

Pass [`AbortSignal`](https://developer.mozilla.org/en-US/docs/Web/API/AbortSignal) as the last argument:

```typescript
const c = new AbortController();
setTimeout(() => c.abort(), 10_000);
const { data } = await kit.assets.list({ signal: c.signal });
```

## Versioning

The package follows [Semantic Versioning](https://semver.org/). See [`CHANGELOG.md`](CHANGELOG.md).

Export **`SDK_VERSION`** reflects the running package version (also used for the default `User-Agent`).

## Constants

| Export | Use |
|--------|-----|
| `SwapStatus` | Swap lifecycle (`SwapStatus.PENDING`, …, `SwapStatus.EXPIRED`); type `SwapStatusCode` |
| `FinalSwapStatuses` | `COMPLETED`, `REFUNDED`, `FAILED`, `EXPIRED`: stop polling (`EXPIRED` changes only if a late deposit arrives) |
| `TransactionListStatus` | `GET /v1/partner/transactions?status=`; type `TransactionListStatusCode` |
| `AnalyticsPeriod` | Analytics `period` (`AnalyticsPeriod.DAYS_7`, …); type `AnalyticsPeriodCode` |
| `WebhookEventType` | Webhook `event_type`; type `WebhookEventTypeCode` |
| `assetId(chain, symbol)` | Builds `chain:symbol`; prefer ids from `kit.assets.list()` |

## Low-level client

**`createSwapKitClient`** exposes typed **`GET` / `POST`** with path strings (same types as the facade, optional [`openapi-fetch` middleware](https://github.com/openapi-ts/openapi-typescript/tree/main/packages/openapi-fetch#middleware)).

```typescript
import { createSwapKitClient } from "@l2pass/swapkit-sdk";

const client = createSwapKitClient({
  apiKey: "sk_...",
  baseUrl: "https://api.l2pass.com", // optional
  userAgent: "@l2pass/swapkit-sdk/custom", // optional; "" omits User-Agent
});

const { data } = await client.GET("/v1/assets");
```

**`kit.rawClient`** on the high-level instance is the same low-level client.

### HTTP routes (reference)

| Method | Path | Description |
|--------|------|-------------|
| `GET` | `/v1/assets` | List supported assets |
| `POST` | `/v1/swap/estimate` | Swap preview (no deposit address) |
| `POST` | `/v1/swap/quote` | Swap with deposit address |
| `GET` | `/v1/swap/status/{quoteId}` | Swap status and transitions |
| `POST` | `/v1/partner/rotate-key` | Rotate API key |
| `GET` | `/v1/partner/me` | Your profile: commission, fees, webhook URL, rate limits |
| `PATCH` | `/v1/partner/me` | Set your commission (`kit.partner.updateCommission`) |
| `GET` | `/v1/partner/transactions` | Paginated transactions |
| `GET` | `/v1/partner/analytics` | Aggregated analytics |

Request bodies accept only documented fields: an unknown field (for example `slippageTolerance`) returns `400 INVALID_REQUEST`.

## `verifyWebhookSignature(payload, signature, secret, options?)`

Verifies the `X-Webhook-Signature` header (constant-time HMAC-SHA256, same format as the API).

```typescript
import { verifyWebhookSignature } from "@l2pass/swapkit-sdk";

app.post("/webhooks", express.raw({ type: "application/json" }), (req, res) => {
  try {
    const isValid = verifyWebhookSignature(
      req.body,
      req.headers["x-webhook-signature"] as string,
      process.env.WEBHOOK_SECRET!,
      { tolerance: 300 }
    );
    if (!isValid) return res.status(401).json({ error: "Invalid signature" });
    const event = JSON.parse(req.body.toString());
    res.status(200).json({ received: true });
  } catch {
    res.status(401).json({ error: "Verification failed" });
  }
});
```

Use the **raw** request body (e.g. `express.raw()`), not re-serialized JSON.

Webhooks are delivered at least once and can arrive out of order: deduplicate by `event_id` (also in the `X-Webhook-Event-ID` header) and reply with 2xx within 5 seconds. Failed deliveries are retried after 10 s, 30 s, 2 min, 10 min and 30 min. L2Pass sets up your webhook URL on request and sends you the secret.

## `SwapKitError` and error codes

Typed API errors (including with `throwOnError: true`). See **`ErrorCodes`**.

| Code | HTTP | Description |
|------|------|-------------|
| `INVALID_ASSET` | 400 | Unknown asset id |
| `INVALID_AMOUNT` | 400 | Invalid amount, or `decimals` does not match the origin asset |
| `INVALID_SLIPPAGE` | 400 | Slippage out of range |
| `INVALID_DEADLINE` | 400 | `deadline` not RFC3339 or not 1 to 24 hours ahead |
| `INVALID_RECIPIENT` | 400 | Missing recipient (a malformed address returns `UPSTREAM_VALIDATION`) |
| `MISSING_REFUND_ADDRESS` | 400 | Refund address required |
| `INVALID_QUOTE_ID` | 400 | Bad quote UUID |
| `QUOTE_NOT_FOUND` | 404 | Quote not found |
| `UPSTREAM_VALIDATION` | 400 | Upstream rejected request |
| `UPSTREAM_ERROR` | 502 | Upstream provider error |
| `UNAUTHORIZED` | 401 | Bad or missing API key |
| `RATE_LIMITED` | 429 | Rate limited |
| `INVALID_REQUEST` | 400 | Bad JSON, unknown field in the body, or bad parameters |
| `INTERNAL` | 500 | Server error |

## Types

Named exports mirror API schemas; `paths` and `components` are re-exported for advanced typing.

```typescript
import type {
  Asset,
  SwapRequest,
  SwapEstimateResponse,
  SwapQuoteResponse,
  SwapStatusResponse,
  PartnerProfile, // was `Partner` (still exported, deprecated)
  FeeCategory,
  paths,
  components,
} from "@l2pass/swapkit-sdk";
```

## License

MIT
