import { createHmac, timingSafeEqual } from "crypto";
import { SwapKitError } from "./errors";

export interface VerifyOptions {
  /** Maximum age of the signature in seconds (default: 300 = 5 minutes) */
  tolerance?: number;
}

/**
 * Verifies a webhook signature from the X-Webhook-Signature header.
 *
 * Signature format: `t={unix_timestamp},v1={hex_hmac}`
 * HMAC signs: `{timestamp}.{body}` (dot-separated, matching server-side Go implementation)
 *
 * @param payload - Raw request body (string or Buffer)
 * @param signature - Value of the X-Webhook-Signature header
 * @param secret - Your webhook secret (starts with whsec_)
 * @param options - Optional verification options
 * @returns true if signature is valid
 * @throws SwapKitError if signature format is invalid or timestamp is too old
 *
 * @example
 * ```ts
 * const isValid = verifyWebhookSignature(
 *   req.body,
 *   req.headers["x-webhook-signature"],
 *   process.env.WEBHOOK_SECRET
 * );
 * ```
 */
export function verifyWebhookSignature(
  payload: string | Buffer,
  signature: string,
  secret: string,
  options?: VerifyOptions
): boolean {
  const tolerance = options?.tolerance ?? 300;

  // Parse "t={timestamp},v1={hex_hmac}"
  const parts = signature.split(",");
  const timestampPart = parts.find((p) => p.startsWith("t="));
  const signaturePart = parts.find((p) => p.startsWith("v1="));

  if (!timestampPart || !signaturePart) {
    throw new SwapKitError("INVALID_SIGNATURE", "Invalid webhook signature format");
  }

  const timestamp = parseInt(timestampPart.slice(2), 10);
  const expectedSig = signaturePart.slice(3);

  if (isNaN(timestamp)) {
    throw new SwapKitError("INVALID_SIGNATURE", "Invalid timestamp in signature");
  }

  // Check timestamp tolerance (replay protection)
  const now = Math.floor(Date.now() / 1000);
  if (Math.abs(now - timestamp) > tolerance) {
    throw new SwapKitError("SIGNATURE_EXPIRED", "Webhook signature timestamp too old");
  }

  // Compute HMAC: "{timestamp}.{body}" -- matches Go's ComputeSignature
  const body = typeof payload === "string" ? payload : payload.toString("utf-8");
  const message = `${timestamp}.${body}`;
  const mac = createHmac("sha256", secret).update(message).digest("hex");

  // Constant-time comparison (use Uint8Array for TS compatibility)
  const expected = new Uint8Array(Buffer.from(expectedSig, "hex"));
  const actual = new Uint8Array(Buffer.from(mac, "hex"));

  if (expected.length !== actual.length) {
    return false;
  }

  return timingSafeEqual(expected, actual);
}
