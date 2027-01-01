import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { BackupEnvelope } from "../../schemas/backup";
import type { BackupRestorePreview } from "../../repositories/backupRepository";
import type { ImportManifest } from "../../schemas/manifest";
import {
  SettingsPage,
  type SettingsPageDependencies,
} from "./SettingsPage";

const envelope = {
  format: "project-controls-dashboard",
  formatVersion: 2,
  exportedAt: "2026-07-19T10:00:00.000Z",
  scope: "active-generation",
  dataset: {
    activeImportId: "IMPORT-001",
    manifest: {
      projectId: "ASTER",
      baselineVersion: "B0",
      dataDate: "2026-06-14",
      totals: { acceptedRows: 10 },
    },
    configuration: {},
    activities: [],
    performance: [],
  },
  applicationRecords: {
    managementRegister: null,
    riskAppetiteHistory: [],
    varianceAnalyses: [{ recordId: "SIGNED-1" }, { recordId: "SIGNED-2" }],
    reportPublications: [{ recordId: "REPORT-1" }],
    positionAssessments: [{ revision: 1 }],
    earlyWarningRegisters: [{ revision: 2, warnings: [{}, {}] }, { revision: 1, warnings: [{}] }],
  },
} as unknown as BackupEnvelope;

const restoredManifest = {
  importId: "RESTORE-001",
  importedAt: "2026-07-19T11:00:00.000Z",
} as ImportManifest;

const preview = {
  envelope,
  prepared: { manifest: restoredManifest },
  issues: [],
  createsProjectRegistry: false,
  varianceAnalysesToRestore: [{ recordId: "SIGNED-2" }],
  reportPublicationsToRestore: [{ recordId: "REPORT-1" }],
} as unknown as BackupRestorePreview;

describe("settings and data page", () => {
  let dependencies: SettingsPageDependencies;

  beforeEach(() => {
    dependencies = {
      load: vi.fn().mockResolvedValue({
        lifecycle: {
          schemaVersion: "7",
          activeImportId: "IMPORT-001",
          lastImportAt: "2026-07-19T09:00:00.000Z",
          manifestCount: 1,
          activityCount: 5,
          performanceCount: 5,
          varianceAnalysisCount: 2,
          publishedReportCount: 1,
          managementRegisterRevisionCount: 4,
          riskAppetiteRevisionCount: 2,
        },
        storage: {
          availability: "supported",
          usageBytes: 1024,
          quotaBytes: 4096,
          usagePercent: 25,
          persisted: false,
          persistenceRequestSupported: true,
          message: "Storage remains runtime-managed.",
        },
      }),
      requestPersistence: vi.fn().mockResolvedValue({
        availability: "supported",
        persisted: true,
        persistenceRequestSupported: true,
        message: "The app runtime currently marks this local storage as persistent.",
      }),
      createBackup: vi.fn().mockResolvedValue(envelope),
      previewRestore: vi.fn().mockResolvedValue(preview),
      restore: vi.fn().mockResolvedValue(restoredManifest),
      reset: vi.fn().mockResolvedValue(undefined),
    };
  });

  afterEach(() => cleanup());

  it("explains storage health and records a backup download", async () => {
    const user = userEvent.setup();
    render(<SettingsPage dependencies={dependencies} />);

    expect(
      await screen.findByRole("heading", { name: "Settings and data", level: 1 }),
    ).toBeInTheDocument();
    const health = screen.getByRole("region", { name: "Local storage health" });
    expect(within(health).getByText("1.0 KB")).toBeInTheDocument();
    expect(within(health).getByText("Best effort")).toBeInTheDocument();
    expect(within(health).getByText("IMPORT-001")).toBeInTheDocument();
    expect(
      within(health).getByText(/2 variance-analysis records/),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: "Download JSON backup" }),
    );
    expect(dependencies.createBackup).toHaveBeenCalledOnce();
    expect(
      await screen.findByText(
        "Backup downloaded for ASTER at data date 2026-06-14.",
      ),
    ).toBeInTheDocument();
  });

  it("requires validation, preview and explicit confirmation before restore", async () => {
    const user = userEvent.setup();
    render(<SettingsPage dependencies={dependencies} />);
    await screen.findByRole("heading", { name: "Settings and data", level: 1 });

    const file = new File(["{}"], "aster-backup.json", {
      type: "application/json",
    });
    await user.upload(screen.getByLabelText("Backup JSON"), file);
    await user.click(
      screen.getByRole("button", { name: "Validate and preview" }),
    );
    expect(dependencies.previewRestore).toHaveBeenCalledWith(file);
    expect(
      await screen.findByRole("heading", {
        name: "Validated backup is ready for confirmation",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "2 signed variance analyses · 1 published report revision (1 already on this device)",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("Early warnings").nextElementSibling).toHaveTextContent("2 warnings");
    expect(screen.getByText("Delivery confidence assessments").nextElementSibling).toHaveTextContent("1");
    const commit = screen.getByRole("button", { name: "Commit atomic restore" });
    expect(commit).toBeDisabled();
    await user.click(
      screen.getByRole("checkbox", {
        name: "I understand this will create and activate a new immutable generation; the current generation remains in history.",
      }),
    );
    expect(commit).toBeEnabled();
    await user.click(commit);
    expect(dependencies.restore).toHaveBeenCalledWith(preview);
    expect(
      await screen.findByText(
        "Restore committed as active generation RESTORE-001.",
      ),
    ).toBeInTheDocument();
  });

  it("gates destructive reset behind a plain-language confirmation", async () => {
    const user = userEvent.setup();
    render(<SettingsPage dependencies={dependencies} />);
    await screen.findByRole("heading", { name: "Settings and data", level: 1 });
    const resetButton = screen.getByRole("button", { name: "Reset local data" });
    expect(
      screen.getByText(/A downloaded backup brings back the active data/),
    ).toBeInTheDocument();
    expect(resetButton).toBeDisabled();
    await user.click(
      screen.getByRole("checkbox", {
        name: "I understand this action removes all local project-control data.",
      }),
    );
    await user.click(resetButton);
    expect(dependencies.reset).toHaveBeenCalledOnce();
    expect(
      await screen.findByText(
        "All local project-control data was removed. The app is ready for new input.",
      ),
    ).toBeInTheDocument();
  });

  it.each([
    [undefined, "This project has never been backed up"],
    ["2026-07-19T08:00:00.000Z", "There are changes since the last backup"],
    ["2026-07-19T12:00:00.000Z", undefined],
  ])("reminds about a backup when the last one was %s", async (lastBackupAt, reminder) => {
    const status = await dependencies.load();
    dependencies.load = vi.fn().mockResolvedValue({
      ...status,
      lifecycle: { ...status.lifecycle, lastBackupAt, lastChangeAt: "2026-07-19T09:00:00.000Z" },
    });
    render(<SettingsPage dependencies={dependencies} />);
    await screen.findByText("IMPORT-001");
    const note = screen.queryByRole("complementary", { name: "Backup reminder" });
    if (reminder === undefined) expect(note).not.toBeInTheDocument();
    else expect(note).toHaveTextContent(reminder);
  });
});
