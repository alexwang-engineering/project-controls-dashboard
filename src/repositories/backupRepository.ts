import type {
  NormalisedActivity,
  PerformanceRecord,
  ProjectConfigurationInput,
  SourcedRecord,
} from "../domain/records";
import { validateCrossFile } from "../domain/import/crossFile";
import { analyseScheduleGraph } from "../domain/import/scheduleGraph";
import {
  BACKUP_FORMAT,
  BACKUP_FORMAT_VERSION,
  BackupValidationError,
  backupEnvelopeSchema,
  parseBackupJson,
  type BackupEnvelope,
} from "../schemas/backup";
import { importManifestDraftSchema } from "../schemas/manifest";
import type { ValidationIssue } from "../schemas/validationIssue";
import { DatasetRepository } from "./datasetRepository";
import { DATABASE_SCHEMA_VERSION, ProjectControlsDb } from "./db";
import {
  ImportRepository,
  type PreparedImportGeneration,
} from "./importRepository";
import { ManagementRegisterRepository } from "./managementRegisterRepository";
import { RiskAppetiteRepository } from "./riskAppetiteRepository";
import {
  assertStoredRecord as assertStoredReportRecord,
  publishedRecordId,
} from "./reportPublicationRepository";
import { signedRecordId } from "./varianceAnalysisRepository";
import type { VarianceAnalysisRecord } from "../domain/varianceAnalysis";
import type { WeeklyReportPublicationRecord } from "../domain/reports/reportPublication";

const backupSource = <Value>(
  values: readonly Value[],
  offset: number,
): SourcedRecord<Value>[] =>
  values.map((value, index) => ({
    value,
    source: {
      fileName: "backup.json",
      recordNumber: index + offset,
    },
  }));

const configurationSignature = (configuration: ProjectConfigurationInput) =>
  JSON.stringify({
    projectId: configuration.projectId,
    workPackageIds: [...configuration.workPackageIds].sort(),
    calendarIds: [...configuration.calendarIds].sort(),
    authorisedStartActivityIds: [
      ...configuration.authorisedStartActivityIds,
    ].sort(),
    authorisedFinishActivityIds: [
      ...configuration.authorisedFinishActivityIds,
    ].sort(),
  });

const validateBackupDomain = (backup: BackupEnvelope) => {
  const activities = backupSource<NormalisedActivity>(
    backup.dataset.activities,
    2,
  );
  const performance = backupSource<PerformanceRecord>(
    backup.dataset.performance,
    activities.length + 2,
  );
  const configuration = backup.dataset.configuration;
  const crossFile = validateCrossFile({
    activities,
    performance,
    configuration,
  });
  const graph = analyseScheduleGraph({ activities, configuration });
  const issues = [...crossFile.issues, ...graph.issues];
  const blocking = issues.filter((issue) => issue.severity === "blocking");
  if (blocking.length > 0) {
    const codes = [...new Set(blocking.map((issue) => issue.code))].join(", ");
    throw new BackupValidationError(
      `Backup contains ${blocking.length} blocking domain issue${blocking.length === 1 ? "" : "s"}: ${codes}.`,
    );
  }
  if (crossFile.dataDate !== backup.dataset.manifest.dataDate) {
    throw new BackupValidationError(
      "Backup performance periods do not reproduce the manifest data date.",
    );
  }
  return { activities, performance, issues };
};

/** Key order does not matter when comparing a backed-up record with a local one. */
const canonicalJson = (value: unknown): string =>
  JSON.stringify(value, (_key, entry: unknown) =>
    entry !== null && typeof entry === "object" && !Array.isArray(entry)
      ? Object.fromEntries(
          Object.entries(entry as Record<string, unknown>).sort(([left], [right]) =>
            left < right ? -1 : left > right ? 1 : 0,
          ),
        )
      : entry,
  );

const varianceContextKey = (record: VarianceAnalysisRecord) =>
  [
    record.projectId,
    record.baselineVersion,
    record.scopeType,
    record.scopeId,
    record.reportingPeriod,
  ].join("|");

/**
 * Checks each governed evidence record the same way the app checks its own
 * stored records, so a hand-edited backup cannot plant a signed analysis or a
 * published report that the app itself would refuse to load.
 */
const validateGovernedEvidence = (backup: BackupEnvelope) => {
  for (const record of backup.applicationRecords.varianceAnalyses) {
    if (
      record.contextKey !== varianceContextKey(record) ||
      record.recordId !== signedRecordId(record.contextKey, record.revision ?? 0)
    ) {
      throw new BackupValidationError(
        "Backup variance analysis failed its record-identity check.",
      );
    }
  }
  for (const record of backup.applicationRecords.reportPublications) {
    try {
      assertStoredReportRecord(record);
    } catch {
      throw new BackupValidationError(
        "Backup report publication failed its source-integrity check.",
      );
    }
    if (record.recordId !== publishedRecordId(record.contextKey, record.revision ?? 0)) {
      throw new BackupValidationError(
        "Backup report publication failed its record-identity check.",
      );
    }
  }
};

/**
 * Governed evidence is append-only. A record that already exists locally must
 * be identical; anything else would silently rewrite signed history.
 */
const missingEvidence = <Evidence extends { recordId: string }>(
  incoming: readonly Evidence[],
  local: readonly (Evidence | undefined)[],
  label: string,
) => {
  const missing: Evidence[] = [];
  incoming.forEach((record, index) => {
    const existing = local[index];
    if (existing === undefined) {
      missing.push(record);
      return;
    }
    if (canonicalJson(existing) !== canonicalJson(record)) {
      throw new BackupValidationError(
        `Backup ${label} ${record.recordId} conflicts with the local signed record.`,
      );
    }
  });
  return missing;
};

const restoreId = (restoredAt: string) => {
  const timestamp = restoredAt.replace(/\D/g, "").slice(0, 14);
  const suffix = globalThis.crypto.randomUUID().replaceAll("-", "").slice(0, 8).toUpperCase();
  return `RESTORE-${timestamp}-${suffix}`;
};

export interface BackupRestorePreview {
  envelope: BackupEnvelope;
  prepared: PreparedImportGeneration;
  issues: readonly ValidationIssue[];
  createsProjectRegistry: boolean;
  expectedRegisterRevision: number;
  expectedRiskAppetiteRevision: number;
  restoreRiskAppetiteHistory: boolean;
  /** Signed analyses in the backup that this device does not hold yet. */
  varianceAnalysesToRestore: readonly VarianceAnalysisRecord[];
  /** Published report revisions in the backup that this device does not hold yet. */
  reportPublicationsToRestore: readonly WeeklyReportPublicationRecord[];
}

export interface BackupLifecycleStatus {
  schemaVersion: string;
  activeImportId?: string;
  lastImportAt?: string;
  lastBackupAt?: string;
  lastRestoreAt?: string;
  /** When anything a backup would contain was last saved. */
  lastChangeAt?: string;
  manifestCount: number;
  activityCount: number;
  performanceCount: number;
  varianceAnalysisCount: number;
  publishedReportCount: number;
  managementRegisterRevisionCount: number;
  riskAppetiteRevisionCount: number;
}

export class BackupRepository {
  private readonly datasets: DatasetRepository;
  private readonly imports: ImportRepository;
  private readonly managementRegisters: ManagementRegisterRepository;
  private readonly riskAppetite: RiskAppetiteRepository;

  constructor(
    private readonly db: ProjectControlsDb,
    imports?: ImportRepository,
  ) {
    this.datasets = new DatasetRepository(db);
    this.imports = imports ?? new ImportRepository(db);
    this.managementRegisters = new ManagementRegisterRepository(db);
    this.riskAppetite = new RiskAppetiteRepository(db);
  }

  async createActiveBackup(exportedAt: string): Promise<BackupEnvelope> {
    const dataset = await this.datasets.getActiveDataset();
    if (dataset === undefined) {
      throw new Error("There is no active imported generation to back up.");
    }
    const projectId = dataset.manifest.projectId;
    const [
      managementRegister,
      riskAppetiteHistory,
      positionAssessments,
      earlyWarningRegisters,
      varianceAnalyses,
      reportPublications,
    ] = await Promise.all([
      this.managementRegisters.loadCurrent(projectId),
      this.riskAppetite.loadHistory(projectId),
      this.db.positionAssessments.where("projectId").equals(projectId).sortBy("revision"),
      this.db.earlyWarningRegisters.where("projectId").equals(projectId).sortBy("revision"),
      this.db.varianceAnalyses.where("projectId").equals(projectId).sortBy("recordId"),
      this.db.reportPublications.where("projectId").equals(projectId).sortBy("recordId"),
    ]);
    return backupEnvelopeSchema.parse({
      format: BACKUP_FORMAT,
      formatVersion: BACKUP_FORMAT_VERSION,
      exportedAt,
      scope: "active-generation",
      dataset: {
        activeImportId: dataset.importId,
        manifest: dataset.manifest,
        configuration: dataset.configuration,
        activities: dataset.activities,
        performance: dataset.performance,
      },
      applicationRecords: {
        managementRegister:
          managementRegister === undefined
            ? null
            : {
                revision: managementRegister.revision,
                snapshot: managementRegister.snapshot,
                recordedAt: managementRegister.recordedAt,
                reason: managementRegister.reason,
              },
        riskAppetiteHistory,
        positionAssessments,
        earlyWarningRegisters,
        varianceAnalyses: varianceAnalyses.filter(
          ({ recordType }) => recordType === "signed",
        ),
        reportPublications: reportPublications.filter(
          ({ recordType }) => recordType === "published",
        ),
      },
    });
  }

  recordBackupCompleted(exportedAt: string): Promise<string> {
    return this.db.meta
      .put({ key: "lastBackupAt", value: exportedAt })
      .then(() => exportedAt);
  }

  async previewRestore(
    text: string,
    options: { restoredAt: string; restoreImportId?: string },
  ): Promise<BackupRestorePreview> {
    const envelope = parseBackupJson(text);
    const validated = validateBackupDomain(envelope);
    validateGovernedEvidence(envelope);
    const candidateImportId =
      options.restoreImportId ?? restoreId(options.restoredAt);
    const [
      activeImportId,
      storedConfiguration,
      existingManifest,
      currentRegister,
      currentRiskAppetiteHistory,
      localAnalyses,
      localReports,
    ] =
      await Promise.all([
        this.datasets.getActiveImportId(),
        this.db.projectConfigurations.get(envelope.dataset.manifest.projectId),
        this.db.manifests.get(candidateImportId),
        this.managementRegisters.loadCurrent(envelope.dataset.manifest.projectId),
        this.riskAppetite.loadHistory(envelope.dataset.manifest.projectId),
        this.db.varianceAnalyses.bulkGet(
          envelope.applicationRecords.varianceAnalyses.map(({ recordId }) => recordId),
        ),
        this.db.reportPublications.bulkGet(
          envelope.applicationRecords.reportPublications.map(({ recordId }) => recordId),
        ),
      ]);
    const varianceAnalysesToRestore = missingEvidence(
      envelope.applicationRecords.varianceAnalyses,
      localAnalyses,
      "variance analysis",
    );
    const reportPublicationsToRestore = missingEvidence(
      envelope.applicationRecords.reportPublications,
      localReports,
      "report publication",
    );
    if (existingManifest !== undefined) {
      throw new BackupValidationError("Restore generation ID already exists.");
    }
    if (
      storedConfiguration !== undefined &&
      configurationSignature(storedConfiguration.configuration) !==
        configurationSignature(envelope.dataset.configuration)
    ) {
      throw new BackupValidationError(
        "Backup registry does not match the confirmed local project registry.",
      );
    }
    if (
      envelope.applicationRecords.riskAppetiteHistory.some(
        ({ projectId }) => projectId !== envelope.dataset.manifest.projectId,
      )
    ) {
      throw new BackupValidationError(
        "Backup risk-appetite history does not match the manifest project.",
      );
    }
    const canonicalAppetite = (history: typeof currentRiskAppetiteHistory) =>
      JSON.stringify([...history].sort((left, right) => left.revision - right.revision));
    if (
      currentRiskAppetiteHistory.length > 0 &&
      envelope.applicationRecords.riskAppetiteHistory.length > 0 &&
      canonicalAppetite(currentRiskAppetiteHistory) !==
        canonicalAppetite(envelope.applicationRecords.riskAppetiteHistory)
    ) {
      throw new BackupValidationError(
        "Backup risk-appetite history conflicts with the authorised local history.",
      );
    }

    const {
      previousImportId: _previousImportId,
      duplicateChecksumMatches: _duplicateChecksumMatches,
      ...sourceManifest
    } = envelope.dataset.manifest;
    const manifest = importManifestDraftSchema.parse({
      ...sourceManifest,
      importId: candidateImportId,
      importedAt: options.restoredAt,
      projectConfigurationConfirmed: true,
      duplicateChecksumConfirmed: true,
    });
    const configuration: ProjectConfigurationInput =
      storedConfiguration?.configuration ?? {
        ...envelope.dataset.configuration,
        source: "proposed",
      };

    return {
      envelope,
      prepared: {
        manifest,
        activities: validated.activities,
        performance: validated.performance,
        configuration,
        expectedActiveImportId: activeImportId ?? null,
      },
      issues: validated.issues,
      createsProjectRegistry: storedConfiguration === undefined,
      expectedRegisterRevision: currentRegister?.revision ?? 0,
      expectedRiskAppetiteRevision:
        currentRiskAppetiteHistory[0]?.revision ?? 0,
      restoreRiskAppetiteHistory:
        currentRiskAppetiteHistory.length === 0 &&
        envelope.applicationRecords.riskAppetiteHistory.length > 0,
      varianceAnalysesToRestore,
      reportPublicationsToRestore,
    };
  }

  async restorePreview(preview: BackupRestorePreview) {
    let restoredManifest: Awaited<ReturnType<ImportRepository["commitGeneration"]>> | undefined;
    await this.db.transaction(
      "rw",
      [
        this.db.meta,
        this.db.manifests,
        this.db.activities,
        this.db.performance,
        this.db.projectConfigurations,
        this.db.projectConfigurationHistory,
        this.db.baselineSnapshots,
        this.db.managementRegisterHeads,
        this.db.managementRegisterRevisions,
        this.db.riskAppetiteRevisions,
        this.db.positionAssessments,
        this.db.earlyWarningRegisters,
        this.db.varianceAnalyses,
        this.db.reportPublications,
      ],
      () =>
        this.imports
          .commitGeneration(preview.prepared)
          .then((manifest) => {
            restoredManifest = manifest;
            const managementRegister =
              preview.envelope.applicationRecords.managementRegister;
            if (managementRegister === null) return undefined;
            return this.managementRegisters.commitSnapshot(
              manifest.projectId,
              managementRegister.snapshot,
              {
                expectedRevision: preview.expectedRegisterRevision,
                recordedAt: manifest.importedAt,
                reason: "restore",
              },
            );
          })
          .then(() => {
            if (!preview.restoreRiskAppetiteHistory) return undefined;
            return this.db.riskAppetiteRevisions
              .where("projectId")
              .equals(preview.prepared.manifest.projectId)
              .toArray()
              .then((current) => {
                const currentRevision = current.reduce(
                  (highest, revision) => Math.max(highest, revision.revision),
                  0,
                );
                if (currentRevision !== preview.expectedRiskAppetiteRevision) {
                  throw new BackupValidationError(
                    "Risk appetite changed after restore preview; validate the backup again.",
                  );
                }
                return this.db.riskAppetiteRevisions.bulkAdd(
                  preview.envelope.applicationRecords.riskAppetiteHistory,
                );
              });
          })
          .then(() => this.restoreAppendOnly(preview)),
    );
    if (restoredManifest === undefined) {
      throw new Error("Restore transaction completed without a manifest.");
    }
    const manifest = restoredManifest;
    // The dataset is already committed at this point. A cosmetic lifecycle
    // timestamp must not make a successful atomic restore appear to have failed.
    await this.db.meta
      .put({
        key: "lastRestoreAt",
        value: manifest.importedAt,
      })
      .catch(() => undefined);
    return manifest;
  }

  /** Restores assessments and early warning registers only into an empty history, so nothing local is overwritten. */
  private async restoreAppendOnly(preview: BackupRestorePreview): Promise<void> {
    const projectId = preview.prepared.manifest.projectId;
    const { positionAssessments, earlyWarningRegisters } = preview.envelope.applicationRecords;
    const [assessed, warned] = await Promise.all([
      this.db.positionAssessments.where("projectId").equals(projectId).count(),
      this.db.earlyWarningRegisters.where("projectId").equals(projectId).count(),
    ]);
    if (assessed === 0 && positionAssessments.length > 0) {
      await this.db.positionAssessments.bulkAdd(positionAssessments.filter((row) => row.projectId === projectId));
    }
    if (warned === 0 && earlyWarningRegisters.length > 0) {
      await this.db.earlyWarningRegisters.bulkAdd(earlyWarningRegisters.filter((row) => row.projectId === projectId));
    }
    // bulkAdd never overwrites: if a record appeared after the preview, the
    // key clash aborts the whole restore transaction.
    if (preview.varianceAnalysesToRestore.length > 0) {
      await this.db.varianceAnalyses.bulkAdd([...preview.varianceAnalysesToRestore]);
    }
    if (preview.reportPublicationsToRestore.length > 0) {
      await this.db.reportPublications.bulkAdd([...preview.reportPublicationsToRestore]);
    }
  }

  async getLifecycleStatus(): Promise<BackupLifecycleStatus> {
    const [
      meta,
      active,
      manifestCount,
      varianceAnalysisCount,
      publishedReportCount,
      managementRegisterRevisionCount,
      riskAppetiteRevisionCount,
      lastChangeAt,
    ] =
      await Promise.all([
        this.db.meta.toArray(),
        this.datasets.getActiveDataset(),
        this.db.manifests.count(),
        this.db.varianceAnalyses.count(),
        this.db.reportPublications
          .toArray()
          .then(
            (records) =>
              records.filter(({ recordType }) => recordType === "published")
                .length,
          ),
        this.db.managementRegisterRevisions.count(),
        this.db.riskAppetiteRevisions.count(),
        this.lastChangeAt(),
      ]);
    const metaValue = (key: string) =>
      meta.find((record) => record.key === key)?.value;
    return {
      schemaVersion: metaValue("schemaVersion") ?? DATABASE_SCHEMA_VERSION,
      activeImportId: active?.importId,
      lastImportAt: active?.manifest.importedAt,
      lastBackupAt: metaValue("lastBackupAt"),
      lastRestoreAt: metaValue("lastRestoreAt"),
      manifestCount,
      activityCount: active?.activities.length ?? 0,
      performanceCount: active?.performance.length ?? 0,
      varianceAnalysisCount,
      publishedReportCount,
      managementRegisterRevisionCount,
      riskAppetiteRevisionCount,
      lastChangeAt,
    };
  }

  private async lastChangeAt(): Promise<string | undefined> {
    const times: (string | undefined)[][] = await Promise.all([
      this.db.manifests.toArray((rows) => rows.map((row) => row.importedAt)),
      this.db.managementRegisterRevisions.toArray((rows) => rows.map((row) => row.recordedAt)),
      this.db.riskAppetiteRevisions.toArray((rows) => rows.map((row) => row.recordedAt)),
      this.db.positionAssessments.toArray((rows) => rows.map((row) => row.recordedAt)),
      this.db.earlyWarningRegisters.toArray((rows) => rows.map((row) => row.issuedAt)),
      // Unsigned drafts are not in a backup, so they do not count.
      this.db.varianceAnalyses.toArray((rows) => rows.map((row) => ("signedAt" in row ? row.signedAt : undefined))),
      this.db.reportPublications.toArray((rows) => rows.map((row) => ("publishedAt" in row ? row.publishedAt : undefined))),
    ]);
    return times.flat().filter((time) => time !== undefined).sort().at(-1);
  }

  resetAllLocalData(): Promise<void> {
    return this.db.transaction(
      "rw",
      [
        this.db.meta,
        this.db.manifests,
        this.db.activities,
        this.db.performance,
        this.db.projectConfigurations,
        this.db.projectConfigurationHistory,
        this.db.varianceAnalyses,
        this.db.baselineSnapshots,
        this.db.reportPublications,
        this.db.managementRegisterHeads,
        this.db.managementRegisterRevisions,
        this.db.riskAppetiteRevisions,
        this.db.positionAssessments,
        this.db.earlyWarningRegisters,
      ],
      () =>
        this.db.performance
          .clear()
          .then(() => this.db.activities.clear())
          .then(() => this.db.manifests.clear())
          .then(() => this.db.projectConfigurations.clear())
          .then(() => this.db.projectConfigurationHistory.clear())
          .then(() => this.db.varianceAnalyses.clear())
          .then(() => this.db.baselineSnapshots.clear())
          .then(() => this.db.reportPublications.clear())
          .then(() => this.db.managementRegisterHeads.clear())
          .then(() => this.db.managementRegisterRevisions.clear())
          .then(() => this.db.riskAppetiteRevisions.clear())
          .then(() => this.db.positionAssessments.clear())
          .then(() => this.db.earlyWarningRegisters.clear())
          .then(() => this.db.meta.clear())
          .then(() =>
            this.db.meta.add({
              key: "schemaVersion",
              value: DATABASE_SCHEMA_VERSION,
            }),
          )
          .then(() => undefined),
    );
  }
}
