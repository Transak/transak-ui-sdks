import { describe, it, expect } from "vitest";

import { APPLE_PAY_EVENT } from "./events";
import { translateApplePayEvent } from "./translate";

describe("translateApplePayEvent", () => {
  it("returns null for non-object input", () => {
    expect(translateApplePayEvent(null)).toBeNull();
    expect(translateApplePayEvent("hello")).toBeNull();
    expect(translateApplePayEvent(42)).toBeNull();
  });

  it("returns null for objects with unknown event_id", () => {
    expect(translateApplePayEvent({ event_id: "SOMETHING_ELSE" })).toBeNull();
  });

  it("translates the ready event", () => {
    expect(translateApplePayEvent({ event_id: APPLE_PAY_EVENT.READY })).toEqual(
      { type: "ready" },
    );
  });

  it("translates a payment-captured event with a requestId", () => {
    expect(
      translateApplePayEvent({
        event_id: APPLE_PAY_EVENT.PAYMENT_CAPTURED,
        data: { requestId: "req_abc" },
      }),
    ).toEqual({ type: "captured", payload: { requestId: "req_abc" } });
  });

  it("returns null when payment-captured is missing a requestId", () => {
    expect(
      translateApplePayEvent({
        event_id: APPLE_PAY_EVENT.PAYMENT_CAPTURED,
        data: {},
      }),
    ).toBeNull();
  });

  it("translates the closed event", () => {
    expect(
      translateApplePayEvent({ event_id: APPLE_PAY_EVENT.PAYMENT_CLOSED }),
    ).toEqual({ type: "closed" });
  });

  it("translates a payment-error event with a known code", () => {
    expect(
      translateApplePayEvent({
        event_id: APPLE_PAY_EVENT.PAYMENT_ERROR,
        data: {
          code: "MERCHANT_VALIDATION_FAILED",
          message: "validation failed",
        },
      }),
    ).toEqual({
      type: "error",
      payload: {
        code: "MERCHANT_VALIDATION_FAILED",
        message: "validation failed",
      },
    });
  });

  it("falls back to CAPTURE_FAILED for an unknown error code", () => {
    const result = translateApplePayEvent({
      event_id: APPLE_PAY_EVENT.PAYMENT_ERROR,
      data: { code: "WEIRD_THING", message: "weird" },
    });

    expect(result).toEqual({
      type: "error",
      payload: { code: "CAPTURE_FAILED", message: "weird" },
    });
  });

  it("uses a default message when payment-error omits one", () => {
    const result = translateApplePayEvent({
      event_id: APPLE_PAY_EVENT.PAYMENT_ERROR,
      data: { code: "SESSION_EXPIRED" },
    });

    expect(result).toEqual({
      type: "error",
      payload: {
        code: "SESSION_EXPIRED",
        message: "Apple Pay payment failed.",
      },
    });
  });
});
