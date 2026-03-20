import { SwapKitError } from "./errors";

/** Parse openapi-fetch error body (JSON object, string, or unknown) into SwapKitError. */
export function swapKitErrorFromResponseBody(body: unknown, httpStatus: number): SwapKitError {
  if (typeof body === "object" && body !== null && "error" in body) {
    const wrapped = (body as { error?: { code?: string; message?: string } }).error;
    const code = wrapped?.code;
    const message = wrapped?.message;
    if (typeof code === "string" && typeof message === "string") {
      return new SwapKitError(code, message, httpStatus);
    }
  }
  if (typeof body === "string" && body.length > 0) {
    return new SwapKitError("INTERNAL", body, httpStatus);
  }
  return new SwapKitError("INTERNAL", `HTTP ${httpStatus}`, httpStatus);
}
