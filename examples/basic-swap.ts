/**
 * Basic swap flow example: list assets -> estimate -> quote -> check status
 *
 * Run: npx tsx examples/basic-swap.ts
 * Requires: L2PASS_API_KEY environment variable
 * Optional: L2PASS_BASE_URL (default https://api.l2pass.com — use http://127.0.0.1:18080 for local Docker)
 */
import { createSwapKit, FinalSwapStatuses, SwapStatus } from "../src";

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
  console.log(`Your commission: ${me!.partner_fee_bps} bps (max ${me!.partner_fee_bps_max})`);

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
    amount: "100000000", // 100 USDC (6 decimals), integer string in smallest units
    decimals: 6, // optional check: must match the origin asset
    recipient: "0x742d35cc6634c0532925a3b844bc9e7595f2bd18",
    // slippage_bps defaults to 5
  });
  if (estimateErr) {
    console.error("Estimate failed:", estimateErr);
    return;
  }
  console.log(`Estimated output after fees: ${estimate!.amount_out}`);
  console.log(`User pays ${estimate!.fees.total_fee_bps} bps in total (rate ${estimate!.exchange_rate})`);

  // 3. Create a live quote (gets deposit address)
  // Optional deadline: RFC3339 between 1h and 24h from server time; omit for API default (1h).
  const customDeadline = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
  const { data: quote, error: quoteErr } = await kit.swap.quote({
    origin_asset: originAsset.id,
    dest_asset: destAsset.id,
    amount: "100000000",
    recipient: "0x742d35cc6634c0532925a3b844bc9e7595f2bd18",
    refund_to: "0x9642438c800E4616B977cF52AA1310725754c807",
    deadline: customDeadline,
  });
  if (quoteErr) {
    console.error("Quote failed:", quoteErr);
    return;
  }
  // Swaps are exact-input: the user sends exactly amount_in before the deadline.
  console.log(`Send exactly ${quote!.amount_in} to ${quote!.deposit_address}`);
  if (quote!.deposit_memo) console.log(`With memo: ${quote!.deposit_memo}`); // Stellar
  console.log(`Deadline: ${quote!.deadline}`);

  // 4. Check swap status
  const { data: status, error: statusErr } = await kit.swap.getStatus(quote!.quote_id);
  if (statusErr) {
    console.error("Status check failed:", statusErr);
    return;
  }
  console.log(`Status: ${status!.status}`);
  console.log(`Transitions: ${status!.transitions.length}`);
  // INCOMPLETE_DEPOSIT: less than amount_in arrived; the rest can still come before the deadline,
  // otherwise the deposit is refunded (REFUNDED).
  if (status!.status === SwapStatus.INCOMPLETE_DEPOSIT) {
    console.log(`Deposited so far: ${status!.deposited_amount} of ${status!.amount_in}`);
  }
  if (FinalSwapStatuses.includes(status!.status)) {
    console.log("Final status, stop polling");
  }
}

main().catch(console.error);
