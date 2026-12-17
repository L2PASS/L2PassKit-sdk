# Changelog

## 0.3.0

Types regenerated from the current API spec.

**Added**
- Request fields `slippage_bps` (default 5), `deadline`, `private`; `decimals` is optional.
- `deposit_memo` on quotes and status (Stellar deposits must include it).
- `fees.provider_fee` (infrastructure fee amount).
- `kit.partner.updateCommission(bps)` for `PATCH /v1/partner/me`.
- `SwapStatus.EXPIRED` (no deposit by the deadline), also in `TransactionListStatus`.
- `FinalSwapStatuses`, `PartnerProfile`, `FeeCategory`, `ApiErrorBody`, `ErrorCodes.INVALID_DEADLINE`.
- `origin_decimals` / `dest_decimals` on transactions.

**Fixed**
- Request fields with a server default (`slippage_bps`, `private`) are optional in the types (generated with `--default-non-nullable=false`).

**Changed**
- `GET /v1/partner/me` returns your profile: commission and its maximum, `fee_schedule`, webhook URL, rate limits. Platform fee overrides, `affiliate_recipient` and `referral_tag` are no longer returned.
- `Partner` type renamed to `PartnerProfile`; `Partner` stays as a deprecated alias.
- `exchange_rate` is destination tokens per 1 origin token with decimals applied.
- Partner volume in analytics is in USD.

## 0.2.1

- Initial public release.
