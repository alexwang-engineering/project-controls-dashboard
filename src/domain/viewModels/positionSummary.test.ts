import { expect, it } from "vitest";
import { calculateEarnedValue } from "../calculations/earnedValue";
import { positionSummary } from "./positionSummary";

it("writes the position as text that can be pasted into a message", () => {
  const text = positionSummary("Aster", "Amber", {
    current: calculateEarnedValue({ bac: 1000, pv: 500, ev: 400, ac: 500 }),
    periodEnd: "2026-06-14",
    spiState: "unknown",
    cpiState: "unknown",
    completion: { baseline: "2026-08-01", forecast: "2026-08-15", weeks: 2 },
    keyDates: [],
    decisions: [{ key: "a", who: "Board", text: "Approve CR-1.", due: "2026-06-20", source: "change" }],
    openWarnings: [],
  });
  expect(text).toBe(
    [
      "Aster, to 14 Jun 2026",
      "Delivery confidence: Amber",
      "SPI 0.80, CPI 0.80",
      "Forecast cost £1.3k against a budget of £1k",
      "Completion forecast 15 Aug 2026 (+2 weeks)",
      "",
      "Needs a decision:",
      "- Approve CR-1. (Board, by 20 Jun 2026)",
    ].join("\n"),
  );
});
