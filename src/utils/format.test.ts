import { describe, expect, it } from "vitest";
import { formatCount, formatCompactCurrency, formatCurrency } from "./format";

describe("money", () => {
  it("never shows a minus sign in front of zero", () => {
    expect(formatCurrency(-0.3)).toBe("£0");
    expect(formatCompactCurrency(-0)).toBe("£0");
    expect(formatCurrency(-1200)).toBe("-£1,200");
  });
});

it("counts one day and two days", () => {
  expect(formatCount(1, "day", true)).toBe("+1 day");
  expect(formatCount(-1, "week", true)).toBe("-1 week");
  expect(formatCount(0, "link")).toBe("0 links");
});
