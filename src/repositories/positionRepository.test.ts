import { IDBKeyRange, indexedDB } from "fake-indexeddb";
import { afterEach, describe, expect, it } from "vitest";
import { ProjectControlsDb } from "./db";
import { PositionRepository, StalePositionRevisionError } from "./positionRepository";
import type { PositionAssessmentInput } from "../domain/positionAssessment";
import type { EarlyWarning } from "../domain/earlyWarnings";
import { describeEffects, nextEarlyWarningId } from "../domain/earlyWarnings";
import { toleranceState } from "../domain/positionAssessment";

let sequence = 0;
let db: ProjectControlsDb | undefined;

const open = () => {
  sequence += 1;
  db = new ProjectControlsDb(`position-${sequence}`, { indexedDB, IDBKeyRange });
  return new PositionRepository(db);
};

const assessment: PositionAssessmentInput = {
  rating: "amber",
  reason: "Conveyor installation is three weeks late and controls work is over cost.",
  assessedBy: "Project controls lead",
  assessedOn: "2026-12-04",
  tolerances: { spiLower: 0.95, spiUpper: 1.05, cpiLower: 0.95, cpiUpper: 1.05 },
  tolerancesSetBy: "Sponsor",
};

const warning: EarlyWarning = {
  id: "EW-07",
  matter: "PLC cabinets from the supplier may arrive four weeks late.",
  effects: ["delay-key-date"],
  keyDate: "KD4",
  notifiedBy: "contractor",
  notifiedOn: "2026-11-20",
  owner: "Contractor",
  action: "Second supplier quote",
  actionDue: "2026-12-11",
  status: "open",
};

afterEach(async () => {
  await db?.delete();
  db = undefined;
});

describe("position repository", () => {
  it("keeps every assessment as a new revision and returns the latest", async () => {
    const repo = open();
    await repo.recordAssessment("ASTER", 0, assessment, "2026-12-04T09:00:00.000Z");
    await repo.recordAssessment("ASTER", 1, { ...assessment, rating: "amber-red" }, "2026-12-11T09:00:00.000Z");
    const history = await repo.assessmentHistory("ASTER");
    expect(history.map((row) => row.revision)).toEqual([2, 1]);
    expect((await repo.latestAssessment("ASTER"))?.rating).toBe("amber-red");
  });

  it("rejects a save made from an out-of-date form", async () => {
    const repo = open();
    await repo.recordAssessment("ASTER", 0, assessment, "2026-12-04T09:00:00.000Z");
    await expect(
      repo.recordAssessment("ASTER", 0, assessment, "2026-12-04T10:00:00.000Z"),
    ).rejects.toBeInstanceOf(StalePositionRevisionError);
  });

  it("refuses an assessment without a reason, because the rating is a judgement", async () => {
    const repo = open();
    await expect(
      repo.recordAssessment("ASTER", 0, { ...assessment, reason: "Fine." }, "2026-12-04T09:00:00.000Z"),
    ).rejects.toThrow();
  });

  it("issues the early warning register as numbered revisions", async () => {
    const repo = open();
    await repo.issueRegister("ASTER", 0, [warning], "2026-11-20T09:00:00.000Z");
    const second = await repo.issueRegister(
      "ASTER",
      1,
      [{ ...warning, status: "removed", removedOn: "2026-12-04" }],
      "2026-12-04T09:00:00.000Z",
    );
    expect(second.revision).toBe(2);
    expect((await repo.latestRegister("ASTER"))?.warnings[0]?.status).toBe("removed");
  });

  it("refuses a removed warning without a removal date and duplicate ids", async () => {
    const repo = open();
    await expect(repo.issueRegister("ASTER", 0, [{ ...warning, status: "removed" }], "2026-12-04T09:00:00.000Z")).rejects.toThrow();
    await expect(repo.issueRegister("ASTER", 0, [warning, warning], "2026-12-04T09:00:00.000Z")).rejects.toThrow(/twice/);
  });
});

describe("early warning and tolerance helpers", () => {
  it("words the effects as NEC4 clause 15 does and numbers the next warning", () => {
    expect(describeEffects(["increase-prices", "delay-completion", "delay-key-date"])).toBe(
      "increase the Prices, delay Completion or delay a Key Date",
    );
    expect(nextEarlyWarningId([warning, { ...warning, id: "EW-11" }])).toBe("EW-12");
    expect(nextEarlyWarningId([])).toBe("EW-01");
  });

  it("places an index inside, below or above its tolerance", () => {
    expect(toleranceState(0.9, 0.95, 1.05)).toBe("below");
    expect(toleranceState(1, 0.95, 1.05)).toBe("inside");
    expect(toleranceState(1.1, 0.95, 1.05)).toBe("above");
    expect(toleranceState(null, 0.95, 1.05)).toBe("unknown");
  });
});
