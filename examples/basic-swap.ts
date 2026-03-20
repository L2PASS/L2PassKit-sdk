/**
 * Basic swap flow example: list assets -> estimate -> quote -> check status
 *
 * Run: npx tsx examples/basic-swap.ts
 * Requires: L2PASS_API_KEY environment variable
 * Optional: L2PASS_BASE_URL (default https://api.l2pass.com — use http://127.0.0.1:18080 for local Docker)
 */
import { createSwapKit, SwapStatus } from "../src";

async function main() {
  const kit = createSwapKit({
    apiKey: process.env.L2PASS_API_KEY!,
    baseUrl: process.env.L2PASS_BASE_URL,
  });

  const { data: me, error: meErr } = await kit.partner.getProfile();
  if (meErr) {
    console.error("Failed to load partner profile:", meErr);
    return;
  }
  if (me && "affiliate_recipient" in me && (me.affiliate_recipient === null || me.affiliate_recipient === "")) {
    console.error(
      "affiliate_recipient is null: run DB migration 000011 or PATCH /admin/v1/partners/{id} after redeploying a current API image.",
    );
    return;
  }

  // 1. List available assets
  const { data: assets, error: assetsErr } = await kit.assets.list();
  if (assetsErr) {
    console.error("Failed to list assets:", assetsErr);
    return;
  }
  console.log(`Available assets: ${assets!.length}`);

  // Use asset.id exactly as returned by GET /v1/assets (chain:symbol).
  const originAsset = assets!.find((asset) => asset.id === "ethereum:USDC");
  const destAsset = assets!.find((asset) => asset.id === "arbitrum:USDC");
  if (!originAsset || !destAsset) {
    console.error("Required assets are not available in this environment");
    return;
  }

  // 2. Get a dry quote (estimate)
  const { data: estimate, error: estimateErr } = await kit.swap.estimate({
    origin_asset: originAsset.id,
    dest_asset: destAsset.id,
    amount: "100000000", // 100 USDC (6 decimals)
    decimals: 6,
    slippage_bps: 25,
    recipient: "0x742d35cc6634c0532925a3b844bc9e7595f2bd18",
  });
  if (estimateErr) {
    console.error("Estimate failed:", estimateErr);
    return;
  }
  console.log(`Estimated output: ${estimate!.amount_out}`);
  console.log(`Fees: ${estimate!.fees.total_fee} (${estimate!.fees.platform_fee_bps + estimate!.fees.partner_fee_bps} bps)`);

  // 3. Create a live quote (gets deposit address)
  // Optional deadline: RFC3339 between 1h and 24h from server time; omit for API default (1h).
  const customDeadline = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
  const { data: quote, error: quoteErr } = await kit.swap.quote({
    origin_asset: originAsset.id,
    dest_asset: destAsset.id,
    amount: "100000000",
    decimals: 6,
    slippage_bps: 25,
    recipient: "0x742d35cc6634c0532925a3b844bc9e7595f2bd18",
    refund_to: "0x9642438c800E4616B977cF52AA1310725754c807",
    deadline: customDeadline,
  });
  if (quoteErr) {
    console.error("Quote failed:", quoteErr);
    return;
  }
  console.log(`Deposit to: ${quote!.deposit_address}`);
  console.log(`Deadline: ${quote!.deadline}`);
  console.log(`Minimum accepted input: ${quote!.min_amount_in}`);
  console.log(`Inactive after: ${quote!.time_when_inactive}`);

  // 4. Check swap status
  const { data: status, error: statusErr } = await kit.swap.getStatus(quote!.quote_id);
  if (statusErr) {
    console.error("Status check failed:", statusErr);
    return;
  }
  console.log(`Status: ${status!.status}`);
  console.log(`Transitions: ${status!.transitions.length}`);
  // INCOMPLETE_DEPOSIT may still resolve if more funds arrive before the quote deadline.
  if (status!.status === SwapStatus.INCOMPLETE_DEPOSIT) {
    console.log(`Deposited: ${status!.deposited_amount}`);
    console.log(`Minimum needed: ${status!.min_amount_in}`);
    console.log(`Reason: ${status!.refund_reason}`);
  }
}

main().catch(console.error);
