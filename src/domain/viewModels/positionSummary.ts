import { formatCompactCurrency, formatCount, formatDate } from "../../utils/format";
import type { WeeklyPosition } from "./weeklyPosition";

const index = (value: number | null) => (value === null ? "not available" : value.toFixed(2));

/** The weekly position as plain text, for an email or a chat message. */
export function positionSummary(title: string, confidence: string | undefined, position: WeeklyPosition): string {
  const { current, completion, decisions } = position;
  return [
    `${title}, to ${formatDate(position.periodEnd)}`,
    `Delivery confidence: ${confidence ?? "not assessed"}`,
    `SPI ${index(current.spi)}, CPI ${index(current.cpi)}`,
    `Forecast cost ${formatCompactCurrency(current.managementEac)} against a budget of ${formatCompactCurrency(current.bac)}`,
    `Completion forecast ${formatDate(completion.forecast)}${completion.weeks ? ` (${formatCount(completion.weeks, "week", true)})` : ""}`,
    "",
    decisions.length === 0 ? "Nothing is waiting for a decision." : "Needs a decision:",
    ...decisions.map((d) => `- ${d.text} (${d.who}${d.due ? `, by ${formatDate(d.due)}` : ""})`),
  ].join("\n");
}
