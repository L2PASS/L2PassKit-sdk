/**
 * Express webhook endpoint example for receiving L2Pass SwapKit notifications
 *
 * Run: npx tsx examples/webhook-handler.ts
 * Requires: WEBHOOK_SECRET environment variable, express installed
 */
import express from "express";
import { verifyWebhookSignature } from "../src";
import type { WebhookPayload } from "../src";

const app = express();

// IMPORTANT: Use raw body for signature verification
app.post("/webhooks/swapkit", express.raw({ type: "application/json" }), (req, res) => {
  const signature = req.headers["x-webhook-signature"] as string;

  if (!signature) {
    res.status(400).json({ error: "Missing X-Webhook-Signature header" });
    return;
  }

  try {
    const isValid = verifyWebhookSignature(
      req.body,
      signature,
      process.env.WEBHOOK_SECRET!
    );

    if (!isValid) {
      res.status(401).json({ error: "Invalid signature" });
      return;
    }
  } catch (err) {
    console.error("Signature verification failed:", err);
    res.status(401).json({ error: "Signature verification failed" });
    return;
  }

  // Parse the verified payload. Delivery is at least once and can be out of order:
  // skip events you have already handled (event.event_id) and use event.data.updated_at.
  const event: WebhookPayload = JSON.parse(req.body.toString());

  console.log(`Received event: ${event.event_type}`);
  console.log(`Quote: ${event.data.quote_id}`);
  console.log(`Status: ${event.data.status}`);

  switch (event.data.status) {
    case "DEPOSIT_RECEIVED":
      console.log("Deposit received, swap in progress...");
      break;
    case "COMPLETED":
      console.log(`Swap completed! Output: ${event.data.amount_out}`);
      break;
    case "FAILED":
      console.log("Swap failed.");
      break;
    case "REFUNDED":
      console.log("Swap refunded.");
      break;
    case "INCOMPLETE_DEPOSIT":
      // Less than amount_in arrived. The rest can still come before the deadline;
      // otherwise the deposit is refunded and a REFUNDED event follows.
      console.log(`Deposited so far: ${event.data.deposited_amount} of ${event.data.amount_in}`);
      break;
    case "EXPIRED":
      console.log("No deposit by the deadline.");
      break;
  }

  // Always respond 200 to acknowledge receipt
  res.status(200).json({ received: true });
});

app.listen(3000, () => console.log("Webhook server listening on port 3000"));
