import { IDBKeyRange, indexedDB } from "fake-indexeddb";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createSyntheticImportFiles } from "../features/import/demoImportFiles";
import {
  commitImportReview,
  reviewImportFiles,
} from "../features/import/importWorkflow";
import { calculateEarnedValue } from "../domain/calculations/earnedValue";
import {
  createVarianceAnalysisContext,
  type VarianceAnalysisDetails,
} from "../domain/varianceAnalysis";
import {
  buildReportSourceFingerprint,
  type WeeklyReportNarrative,
  type WeeklyReportSourceEvidence,
} from "../domain/reports/reportPublication";
import type { WeeklyReportSnapshot } from "../domain/reports/weeklyReport";
import { encodeBackupJson } from "../schemas/backup";
import { BackupRepository } from "./backupRepository";
import { DatasetRepository } from "./datasetRepository";
import { ProjectControlsDb } from "./db";
import { ImportRepository } from "./importRepository";
import { ProjectConfigurationRepository } from "./projectConfigurationRepository";
import { ReportPublicationRepository } from "./reportPublicationRepository";
import { VarianceAnalysisRepository } from "./varianceAnalysisRepository";

const SOURCE_IMPORT = "IMPORT-BACKUP-SOURCE";
let sequence = 0;

const createDb = (label: string) =>
  new ProjectControlsDb(`backup-evidence-${label}-${String(sequence)}`, {
    indexedDB,
    IDBKeyRange,
  });

const commitSynthetic = async (db: ProjectControlsDb) => {
  const files = createSyntheticImportFiles();
  const imports = new ImportRepository(db);
  const review = await reviewImportFiles(files.schedule, files.performance, {
    datasets: new DatasetRepository(db),
    imports,
    configurations: new ProjectConfigurationRepository(db),
  });
  return commitImportReview(
    review,
    {
      configurationConfirmed: true,
      duplicateChecksumConfirmed: false,
      importId: SOURCE_IMPORT,
      importedAt: "2026-07-19T09:00:00.000Z",
    },
    imports,
  );
};

const details: VarianceAnalysisDetails = {
  rootCause: "Late control-panel release constrained installation.",
  dependencyImpact: "Mechanical completion and test entry are delayed.",
  milestoneImpact: "Site acceptance is forecast seven days late.",
  criticalPathImpact: "Source schedule does not identify critical path.",
  costEacEffect: "CPI continuation indicates a £160,000 overrun.",
  correctiveAction: "Add a second wiring team and resequence dry testing.",
  owner: "Controls Manager",
  dueDate: "2026-06-21",
  recoveryEvidence: "Weekly completed-panel count reaches four units.",
  expectedRecoveryPeriod: "2026-06-28",
  status: "open",
  author: "Project Controls Engineer",
};

const varianceContext = (scopeId = "all") =>
  createVarianceAnalysisContext({
    projectId: "ASTER",
    baselineVersion: "B0",
    scopeId,
    reportingPeriod: "2026-06-14",
    sourceImportId: SOURCE_IMPORT,
    expectedActiveImportId: SOURCE_IMPORT,
    managementScenario: "cpi",
    metrics: calculateEarnedValue({
      bac: 2_400_000,
      pv: 1_500_000,
      ev: 1_350_000,
      ac: 1_440_000,
      managementEac: 2_560_000,
    }),
  });

const report = {
  identity: {
    projectId: "ASTER",
    projectName: "Project Aster",
    reportingPeriod: "2026-06-14",
    baselineVersion: "B0",
    generatedAt: "2026-07-19T18:00:00.000Z",
    sourceImportId: SOURCE_IMPORT,
  },
  canPublish: true,
} as WeeklyReportSnapshot;

const evidence: WeeklyReportSourceEvidence = {
  activeImportId: SOURCE_IMPORT,
  signedAnalyses: [],
  milestones: [],
  risks: [],
  changes: [],
};

const narrative: WeeklyReportNarrative = {
  author: "Project Controls Manager",
  managementSummary: "Management has reviewed the reconciled project position and forecast.",
  decisionsRequired: "Approve the recorded recovery resources this week.",
  nextPeriodFocus: "Track recovery output and close the late milestone exception.",
};

/** One signed analysis, one open draft, one published report and one report draft. */
const recordGovernedEvidence = async (db: ProjectControlsDb) => {
  const analyses = new VarianceAnalysisRepository(db);
  await analyses.saveDraft({
    context: varianceContext(),
    details,
    savedAt: "2026-07-19T12:00:00.000Z",
  });
  await analyses.signOff({
    context: varianceContext(),
    details,
    signedAt: "2026-07-19T12:05:00.000Z",
  });
  await analyses.saveDraft({
    context: varianceContext("WP200"),
    details: { ...details, rootCause: "" },
    savedAt: "2026-07-19T12:10:00.000Z",
  });
  const reports = new ReportPublicationRepository(db);
  const input = {
    report,
    evidence,
    sourceFingerprint: buildReportSourceFingerprint(report, evidence),
    narrative,
  };
  await reports.saveDraft({ ...input, savedAt: "2026-07-19T18:05:00.000Z" });
  await reports.publish({ ...input, publishedAt: "2026-07-19T18:10:00.000Z" });
  await reports.saveDraft({
    ...input,
    narrative: { ...narrative, decisionsRequired: "A newer unpublished draft." },
    savedAt: "2026-07-19T18:20:00.000Z",
  });
};

describe("backup of signed variance analyses and published reports", () => {
  let sourceDb: ProjectControlsDb;
  let targetDb: ProjectControlsDb;

  beforeEach(() => {
    sequence += 1;
    sourceDb = createDb("source");
    targetDb = createDb("target");
  });

  afterEach(async () => {
    await sourceDb.delete();
    await targetDb.delete();
  });

  const backupJson = async () => {
    await commitSynthetic(sourceDb);
    await recordGovernedEvidence(sourceDb);
    return encodeBackupJson(
      await new BackupRepository(sourceDb).createActiveBackup("2026-07-19T19:00:00.000Z"),
    );
  };

  it("carries signed and published records, not drafts, and restores them unchanged", async () => {
    const json = await backupJson();
    const { varianceAnalyses, reportPublications } = JSON.parse(json).applicationRecords;
    expect(varianceAnalyses.map((record: { recordType: string }) => record.recordType)).toEqual(["signed"]);
    expect(reportPublications.map((record: { recordType: string }) => record.recordType)).toEqual(["published"]);

    const target = new BackupRepository(targetDb);
    const preview = await target.previewRestore(json, {
      restoredAt: "2026-07-20T09:00:00.000Z",
      restoreImportId: "RESTORE-001",
    });
    expect(preview.varianceAnalysesToRestore).toHaveLength(1);
    expect(preview.reportPublicationsToRestore).toHaveLength(1);
    await target.restorePreview(preview);

    const signedAtSource = (await sourceDb.varianceAnalyses.toArray()).filter(
      ({ recordType }) => recordType === "signed",
    );
    expect(await targetDb.varianceAnalyses.toArray()).toEqual(signedAtSource);

    // The restored revision loads through the report page's own integrity check.
    const restored = await new ReportPublicationRepository(targetDb).loadContext({
      projectId: "ASTER",
      baselineVersion: "B0",
      reportingPeriod: "2026-06-14",
      sourceImportId: "RESTORE-001",
    });
    expect(restored.publishedRevisions.map(({ revision }) => revision)).toEqual([1]);
    expect(restored.publishedRevisions[0]?.sourceImportId).toBe(SOURCE_IMPORT);
    expect(restored.currentDraft).toBeUndefined();
    const lifecycle = await target.getLifecycleStatus();
    expect(lifecycle.varianceAnalysisCount).toBe(1);
    expect(lifecycle.publishedReportCount).toBe(1);
  });

  it("skips identical records already on the device", async () => {
    const json = await backupJson();
    const target = new BackupRepository(targetDb);
    await target.restorePreview(
      await target.previewRestore(json, {
        restoredAt: "2026-07-20T09:00:00.000Z",
        restoreImportId: "RESTORE-001",
      }),
    );
    const again = await target.previewRestore(json, {
      restoredAt: "2026-07-20T10:00:00.000Z",
      restoreImportId: "RESTORE-002",
    });
    expect(again.varianceAnalysesToRestore).toEqual([]);
    expect(again.reportPublicationsToRestore).toEqual([]);
    await target.restorePreview(again);
    expect(await targetDb.varianceAnalyses.count()).toBe(1);
    expect(await targetDb.reportPublications.count()).toBe(1);
  });

  it("refuses a backup whose signed record differs from the local one", async () => {
    const json = await backupJson();
    const target = new BackupRepository(targetDb);
    await target.restorePreview(
      await target.previewRestore(json, {
        restoredAt: "2026-07-20T09:00:00.000Z",
        restoreImportId: "RESTORE-001",
      }),
    );
    const changed = JSON.parse(json);
    changed.applicationRecords.varianceAnalyses[0].details.owner = "Someone else";

    await expect(
      target.previewRestore(JSON.stringify(changed), {
        restoredAt: "2026-07-20T10:00:00.000Z",
        restoreImportId: "RESTORE-002",
      }),
    ).rejects.toThrow("conflicts with the local signed record");
    expect(await targetDb.manifests.get("RESTORE-002")).toBeUndefined();
  });

  it("rejects tampered evidence before any repository write", async () => {
    const json = await backupJson();
    const cases: Array<[string, (backup: any) => void, string]> = [
      [
        "a report whose source evidence no longer matches its fingerprint",
        (backup) => {
          backup.applicationRecords.reportPublications[0].sourceEvidence.activeImportId =
            "IMPORT-ELSEWHERE";
        },
        "source-integrity check",
      ],
      [
        "a signed analysis moved to another revision",
        (backup) => {
          backup.applicationRecords.varianceAnalyses[0].revision = 2;
        },
        "record-identity check",
      ],
      [
        "a draft analysis",
        (backup) => {
          const record = backup.applicationRecords.varianceAnalyses[0];
          record.recordType = "draft";
          delete record.revision;
          delete record.signedAt;
        },
        "Only signed variance analyses",
      ],
      [
        "evidence for another project",
        (backup) => {
          backup.applicationRecords.reportPublications[0].projectId = "OTHER";
        },
        "must match the manifest project",
      ],
    ];
    for (const [, tamper, message] of cases) {
      const backup = JSON.parse(json);
      tamper(backup);
      await expect(
        new BackupRepository(targetDb).previewRestore(JSON.stringify(backup), {
          restoredAt: "2026-07-20T09:00:00.000Z",
        }),
      ).rejects.toThrow(message);
    }
    expect(await targetDb.manifests.count()).toBe(0);
    expect(await targetDb.varianceAnalyses.count()).toBe(0);
    expect(await targetDb.reportPublications.count()).toBe(0);
  });

  it("still restores a version 2 backup made before evidence was included", async () => {
    const backup = JSON.parse(await backupJson());
    delete backup.applicationRecords.varianceAnalyses;
    delete backup.applicationRecords.reportPublications;
    const target = new BackupRepository(targetDb);
    const preview = await target.previewRestore(JSON.stringify(backup), {
      restoredAt: "2026-07-20T09:00:00.000Z",
      restoreImportId: "RESTORE-001",
    });
    expect(preview.envelope.applicationRecords.varianceAnalyses).toEqual([]);
    await target.restorePreview(preview);
    expect(await targetDb.varianceAnalyses.count()).toBe(0);
  });
});
