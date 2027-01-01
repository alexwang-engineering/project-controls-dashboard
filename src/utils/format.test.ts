import { describe, expect, it } from "vitest";
import { formatCompactCurrency, formatCurrency } from "./format";

describe("money", () => {
  it("never shows a minus sign in front of zero", () => {
    expect(formatCurrency(-0.3)).toBe("£0");
    expect(formatCompactCurrency(-0)).toBe("£0");
    expect(formatCurrency(-1200)).toBe("-£1,200");
  });
});
