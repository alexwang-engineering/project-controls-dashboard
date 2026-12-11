import { describe, expect, it } from "vitest";
import { buildSyntheticPerformanceSnapshot } from "./projectPerformance";
import { buildWeeklyPosition } from "./weeklyPosition";
import { placeholderTolerances } from "../positionAssessment";
import type { ChangeRequest, Milestone } from "../types";
import type { EarlyWarning } from "../earlyWarnings";

const snapshot = buildSyntheticPerformanceSnapshot();
const date = snapshot.project.reportingDate;

const change = {
  id: "CR-04",
  title: "Second induction point",
  wbsId: snapshot.workPackages[0]!.id,
  costImpact: 48000,
  scheduleImpactDays: 10,
  decisionDue: date,
  status: "submitted",
  decisionAuthority: "Sponsor",
} as ChangeRequest;

const warning: EarlyWarning = {
  id: "EW-07",
  matter: "PLC cabinets may arrive four weeks late.",
  effects: ["delay-key-date", "increase-prices"],
  notifiedBy: "contractor",
  notifiedOn: date,
  owner: "Contractor",
  action: "Second supplier quote",
  actionDue: date,
  status: "open",
};

describe("weekly position", () => {
  it("uses the earned value definitions for the latest period on or before the data date", () => {
    const position = buildWeeklyPosition(snapshot, "all", { milestones: [], changes: [] }, [], placeholderTolerances);
    const last = snapshot.trend.filter((p) => p.period <= date).at(-1)!;
    expect(position.current.spi).toBeCloseTo(last.ev / last.pv, 10);
    expect(position.current.cpi).toBeCloseTo(last.ev / last.ac, 10);
    expect(position.current.sv).toBeCloseTo(last.ev - last.pv, 6);
    expect(position.periodEnd).toBe(last.period);
  });

  it("asks the sponsor to decide when an index is outside tolerance (GovS 002 7.1)", () => {
    const tight = { spiLower: 0.99, spiUpper: 1.01, cpiLower: 0.99, cpiUpper: 1.01 };
    const position = buildWeeklyPosition(snapshot, "all", { milestones: [], changes: [] }, [], tight);
    expect(position.decisions.some((d) => d.source === "tolerance" && d.who === "Sponsor")).toBe(true);
  });

  it("lists changes awaiting a decision and early warnings with actions due this week", () => {
    const position = buildWeeklyPosition(snapshot, "all", { milestones: [] as Milestone[], changes: [change] }, [warning], placeholderTolerances);
    const texts = position.decisions.map((d) => d.text).join(" | ");
    expect(texts).toContain("Approve or reject CR-04");
    expect(texts).toContain("EW-07 could delay a Key Date or increase the Prices");
    expect(position.openWarnings).toHaveLength(1);
  });

  it("does not judge tolerance until the sponsor has set it", () => {
    const position = buildWeeklyPosition(snapshot, "all", { milestones: [], changes: [] }, [], undefined);
    expect(position.spiState).toBe("unknown");
    expect(position.decisions.some((d) => d.source === "tolerance")).toBe(false);
  });

  it("leaves removed early warnings out", () => {
    const position = buildWeeklyPosition(snapshot, "all", { milestones: [], changes: [] }, [{ ...warning, status: "removed", removedOn: date }], placeholderTolerances);
    expect(position.openWarnings).toHaveLength(0);
  });
});
