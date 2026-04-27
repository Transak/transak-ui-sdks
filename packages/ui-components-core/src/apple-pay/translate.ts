import { APPLE_PAY_EVENT } from "./events";
import type { ApplePayMessage } from "./events";
import type { ApplePayError, ApplePayErrorCode } from "./types";

export type TranslatedApplePayEvent =
  | { type: "ready" }
  | { type: "captured"; payload: { requestId: string } }
  | { type: "closed" }
  | { type: "error"; payload: ApplePayError };

const PAYMENT_FLOW_ERROR_CODES = new Set<string>([
  "MERCHANT_VALIDATION_FAILED",
  "CAPTURE_FAILED",
  "SESSION_EXPIRED",
  "CONFIG_LOAD_FAILED",
]);

const isApplePayMessage = (value: unknown): value is ApplePayMessage => {
  if (value === null || typeof value !== "object") return false;
  const candidate = value as { event_id?: unknown };

  if (typeof candidate.event_id !== "string") return false;

  const knownIds: string[] = Object.values(APPLE_PAY_EVENT);

  return knownIds.includes(candidate.event_id);
};

const toErrorCode = (value: unknown): ApplePayErrorCode => {
  if (typeof value === "string" && PAYMENT_FLOW_ERROR_CODES.has(value)) {
    return value as ApplePayErrorCode;
  }

  return "CAPTURE_FAILED";
};

export const translateApplePayEvent = (
  raw: unknown,
): TranslatedApplePayEvent | null => {
  if (!isApplePayMessage(raw)) return null;

  switch (raw.event_id) {
    case APPLE_PAY_EVENT.READY:
      return { type: "ready" };

    case APPLE_PAY_EVENT.PAYMENT_CAPTURED: {
      const requestId = raw.data?.requestId;

      if (typeof requestId !== "string" || requestId.length === 0) return null;

      return { type: "captured", payload: { requestId } };
    }

    case APPLE_PAY_EVENT.PAYMENT_CLOSED:
      return { type: "closed" };

    case APPLE_PAY_EVENT.PAYMENT_ERROR: {
      const code = toErrorCode(raw.data?.code);
      const message =
        typeof raw.data?.message === "string"
          ? raw.data.message
          : "Apple Pay payment failed.";

      return { type: "error", payload: { code, message } };
    }

    default:
      return null;
  }
};
