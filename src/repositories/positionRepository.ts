import {
  positionAssessmentInputSchema,
  positionAssessmentRecordSchema,
  type PositionAssessmentInput,
  type PositionAssessmentRecord,
} from "../domain/positionAssessment";
import {
  earlyWarningRegisterRecordSchema,
  earlyWarningSchema,
  type EarlyWarning,
  type EarlyWarningRegisterRecord,
} from "../domain/earlyWarnings";
import { ProjectControlsDb } from "./db";

export class StalePositionRevisionError extends Error {
  constructor() {
    super("Someone saved a newer version after this form was opened. Reload before saving.");
    this.name = "StalePositionRevisionError";
  }
}

/**
 * Stores the delivery confidence assessment and the NEC4 early warning register
 * as append-only revisions: an earlier assessment or register issue is never
 * overwritten, so the history stays traceable (GovS 002, 7.8).
 */
export class PositionRepository {
  constructor(private readonly db: ProjectControlsDb) {}

  async latestAssessment(projectId: string): Promise<PositionAssessmentRecord | undefined> {
    const all = await this.assessmentHistory(projectId);
    return all[0];
  }

  async assessmentHistory(projectId: string): Promise<PositionAssessmentRecord[]> {
    const rows = await this.db.positionAssessments.where("projectId").equals(projectId).toArray();
    return rows
      .map((row) => positionAssessmentRecordSchema.parse(row))
      .sort((a, b) => b.revision - a.revision);
  }

  async recordAssessment(
    projectId: string,
    expectedRevision: number,
    input: PositionAssessmentInput,
    recordedAt: string,
  ): Promise<PositionAssessmentRecord> {
    const parsed = positionAssessmentInputSchema.parse(input);
    let saved: PositionAssessmentRecord | undefined;
    await this.db.transaction("rw", [this.db.positionAssessments], async () => {
      const latest = await this.db.positionAssessments
        .where("projectId")
        .equals(projectId)
        .toArray()
        .then((rows) => rows.reduce((max, row) => Math.max(max, row.revision), 0));
      if (latest !== expectedRevision) throw new StalePositionRevisionError();
      saved = positionAssessmentRecordSchema.parse({
        ...parsed,
        projectId,
        revision: latest + 1,
        recordedAt,
      });
      await this.db.positionAssessments.add(saved);
    });
    return saved as PositionAssessmentRecord;
  }

  async latestRegister(projectId: string): Promise<EarlyWarningRegisterRecord | undefined> {
    const rows = await this.db.earlyWarningRegisters.where("projectId").equals(projectId).toArray();
    const sorted = rows
      .map((row) => earlyWarningRegisterRecordSchema.parse(row))
      .sort((a, b) => b.revision - a.revision);
    return sorted[0];
  }

  async issueRegister(
    projectId: string,
    expectedRevision: number,
    warnings: readonly EarlyWarning[],
    issuedAt: string,
  ): Promise<EarlyWarningRegisterRecord> {
    const parsed = warnings.map((warning) => earlyWarningSchema.parse(warning));
    const ids = new Set<string>();
    for (const warning of parsed) {
      if (ids.has(warning.id)) throw new Error(`${warning.id} appears twice in the register.`);
      ids.add(warning.id);
    }
    let saved: EarlyWarningRegisterRecord | undefined;
    await this.db.transaction("rw", [this.db.earlyWarningRegisters], async () => {
      const latest = await this.db.earlyWarningRegisters
        .where("projectId")
        .equals(projectId)
        .toArray()
        .then((rows) => rows.reduce((max, row) => Math.max(max, row.revision), 0));
      if (latest !== expectedRevision) throw new StalePositionRevisionError();
      saved = earlyWarningRegisterRecordSchema.parse({
        projectId,
        revision: latest + 1,
        issuedAt,
        warnings: parsed,
      });
      await this.db.earlyWarningRegisters.add(saved);
    });
    return saved as EarlyWarningRegisterRecord;
  }
}
