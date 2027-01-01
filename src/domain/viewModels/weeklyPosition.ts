import { differenceInCalendarDays, parseISO } from "date-fns";
import { calculateEarnedValue, type EarnedValueResult } from "../calculations/earnedValue";
import { isAdverseMilestoneStatus, milestoneStatusAt } from "../milestones";
import type { ChangeRequest, Milestone, MilestoneStatus } from "../types";
import type { EarlyWarning } from "../earlyWarnings";
import { describeEffects } from "../earlyWarnings";
import { toleranceState, type Tolerances, type ToleranceState } from "../positionAssessment";
import {
  cumulativePerformanceForScope,
  type ProjectPerformanceSnapshot,
} from "./projectPerformance";

export interface Decision {
  key: string;
  who: string;
  text: string;
  due?: string;
  source: "tolerance" | "change" | "key-date" | "early-warning";
}

export interface KeyDateSlip {
  id: string;
  name: string;
  baseline: string;
  forecast: string;
  actual?: string;
  weeks: number;
  status: MilestoneStatus;
}

export interface WeeklyPosition {
  current: EarnedValueResult;
  previous?: EarnedValueResult;
  periodEnd: string;
  previousPeriodEnd?: string;
  spiState: ToleranceState;
  cpiState: ToleranceState;
  completion: { baseline: string; forecast: string; weeks: number };
  keyDates: KeyDateSlip[];
  decisions: Decision[];
  openWarnings: EarlyWarning[];
}

const weeksBetween = (from: string, to: string) =>
  Math.round(differenceInCalendarDays(parseISO(to), parseISO(from)) / 7);

const money = (value: number) =>
  `${value < 0 ? "−" : "+"}£${Math.abs(value).toLocaleString("en-GB", { maximumFractionDigits: 0 })}`;

/**
 * Builds the weekly position for one scope. Earned value follows the PMI and APM
 * definitions (via calculateEarnedValue); tolerance checks follow GovS 002 7.1;
 * decisions gather what GovS 002 7.5 says a report must ask for.
 */
export function buildWeeklyPosition(
  snapshot: ProjectPerformanceSnapshot,
  scope: string,
  registers: { milestones: readonly Milestone[]; changes: readonly ChangeRequest[] },
  warnings: readonly EarlyWarning[],
  tolerances: Tolerances | undefined,
): WeeklyPosition {
  const date = snapshot.project.reportingDate;
  const selected = snapshot.workPackages.find((wp) => wp.id === scope);
  const bac = selected?.bac ?? snapshot.project.originalBac;
  const trend = cumulativePerformanceForScope(snapshot, scope).filter((p) => p.period <= date);
  const last = trend.at(-1) ?? cumulativePerformanceForScope(snapshot, scope).at(-1);
  if (last === undefined) throw new Error("The selected dataset has no performance periods.");
  const before = trend.length > 1 ? trend.at(-2) : undefined;
  const current = calculateEarnedValue({ bac, pv: last.pv, ev: last.ev, ac: last.ac });
  const previous = before
    ? calculateEarnedValue({ bac, pv: before.pv, ev: before.ev, ac: before.ac })
    : undefined;

  // Until the sponsor records tolerances nothing is judged against them.
  const spiState = tolerances ? toleranceState(current.spi, tolerances.spiLower, tolerances.spiUpper) : "unknown";
  const cpiState = tolerances ? toleranceState(current.cpi, tolerances.cpiLower, tolerances.cpiUpper) : "unknown";

  const inScope = <T extends { wbsId: string }>(row: T) => scope === "all" || row.wbsId === scope;
  const keyDates: KeyDateSlip[] = registers.milestones
    .filter(inScope)
    .map((m) => ({
      id: m.id,
      name: m.name,
      baseline: m.baselineDate,
      forecast: m.actualDate ?? m.forecastDate,
      actual: m.actualDate,
      weeks: weeksBetween(m.baselineDate, m.actualDate ?? m.forecastDate),
      status: milestoneStatusAt(m, date),
    }))
    .sort((a, b) => a.baseline.localeCompare(b.baseline));

  const baselineFinish = snapshot.project.baselineFinish;
  const forecastFinish = selected?.forecastFinish ?? snapshot.project.forecastFinish;

  const decisions: Decision[] = [];
  if ([spiState, cpiState].some((state) => state === "below" || state === "above")) {
    const parts = [
      spiState === "below" || spiState === "above" ? `SPI ${current.spi?.toFixed(2)}` : "",
      cpiState === "below" || cpiState === "above" ? `CPI ${current.cpi?.toFixed(2)}` : "",
    ].filter(Boolean);
    decisions.push({
      key: "tolerance",
      who: "Sponsor",
      text: `${parts.join(" and ")} ${parts.length > 1 ? "are" : "is"} outside the agreed tolerance. Agree the escalation and the recovery plan.`,
      source: "tolerance",
    });
  }
  for (const change of registers.changes.filter(inScope)) {
    if (change.status !== "submitted") continue;
    const days = change.scheduleImpactDays;
    decisions.push({
      key: `change-${change.id}`,
      who: change.decisionAuthority?.trim() || "Change authority",
      text: `Approve or reject ${change.id}, ${change.title} (${money(change.costImpact)}${days ? `, ${days > 0 ? "+" : ""}${days} day${Math.abs(days) === 1 ? "" : "s"}` : ""}).`,
      due: change.decisionDue,
      source: "change",
    });
  }
  for (const m of registers.milestones.filter(inScope)) {
    const status = milestoneStatusAt(m, date);
    if (!isAdverseMilestoneStatus(status) || !m.decisionRequired?.trim()) continue;
    decisions.push({
      key: `key-date-${m.id}`,
      who: m.actionOwner?.trim() || m.owner,
      text: `${m.id}: ${m.decisionRequired.trim()}`,
      due: m.actionDueDate,
      source: "key-date",
    });
  }
  const openWarnings = warnings.filter((w) => w.status === "open");
  for (const w of openWarnings) {
    if (differenceInCalendarDays(parseISO(w.actionDue), parseISO(date)) > 7) continue;
    decisions.push({
      key: `ew-${w.id}`,
      who: w.owner,
      text: `${w.id} could ${describeEffects(w.effects)}. Agreed action: ${w.action}.`,
      due: w.actionDue,
      source: "early-warning",
    });
  }
  decisions.sort((a, b) => (a.due ?? "0000").localeCompare(b.due ?? "0000"));

  return {
    current,
    previous,
    periodEnd: last.period,
    previousPeriodEnd: before?.period,
    spiState,
    cpiState,
    completion: { baseline: baselineFinish, forecast: forecastFinish, weeks: weeksBetween(baselineFinish, forecastFinish) },
    keyDates,
    decisions,
    openWarnings,
  };
}
