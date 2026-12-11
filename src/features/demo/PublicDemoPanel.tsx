import { LoaderCircle, PlayCircle } from "lucide-react";
import { useState } from "react";
import { useActiveDataset } from "../../app/ActiveDatasetContext";
import { getBrowserRepositories } from "../../repositories/browserRepositories";
import { createSyntheticImportFiles } from "../import/demoImportFiles";
import { changes, milestones, risks } from "../../data/demo";
import { loadPosition } from "../../app/positionStore";
import type { EarlyWarning } from "../../domain/earlyWarnings";
import {
  commitImportReview,
  reviewImportFiles,
} from "../import/importWorkflow";

/**
 * Runs the synthetic Aster files through the same validate-and-commit workflow
 * as the Import page, with the two confirmations a person would tick there.
 */
export async function loadSampleProject(
  repositories = getBrowserRepositories(),
) {
  const files = createSyntheticImportFiles();
  const review = await reviewImportFiles(
    files.schedule,
    files.performance,
    repositories,
  );
  const manifest = await commitImportReview(
    review,
    { configurationConfirmed: true, duplicateChecksumConfirmed: true },
    repositories.imports,
  );
  await seedSampleRegisters(manifest.projectId, repositories);
  await loadPosition(manifest.projectId);
  return manifest;
}

/** Made-up early warnings for the sample project (NEC4 clause 15 form). */
export const sampleEarlyWarnings: EarlyWarning[] = [
  {
    id: "EW-03",
    matter: "Control panels from the supplier may arrive two weeks late.",
    effects: ["delay-key-date", "delay-completion"],
    keyDate: "Panel installation",
    notifiedBy: "contractor",
    notifiedOn: "2026-06-01",
    owner: "Contractor",
    action: "Confirm the delivery slot in writing and price a second supplier",
    actionDue: "2026-06-17",
    status: "open",
  },
  {
    id: "EW-05",
    matter: "Night access to the depot limited to two shifts a week.",
    effects: ["delay-key-date"],
    notifiedBy: "project-manager",
    notifiedOn: "2026-06-08",
    owner: "Project Manager",
    action: "Agree extra night shifts with depot operations",
    actionDue: "2026-06-19",
    status: "open",
  },
  {
    id: "EW-06",
    matter: "Cable tray route clashes with the new fire door.",
    effects: ["increase-prices"],
    notifiedBy: "contractor",
    notifiedOn: "2026-05-20",
    owner: "Contractor",
    action: "Re-route agreed as change CR-001",
    actionDue: "2026-06-05",
    status: "removed",
    removedOn: "2026-06-05",
  },
];

/**
 * The sample's registers, assessment and early warnings, so every page of the
 * public demo has something to show. Skipped if the project already has them.
 */
async function seedSampleRegisters(
  projectId: string,
  repositories: ReturnType<typeof getBrowserRepositories>,
) {
  const now = new Date().toISOString();
  if ((await repositories.managementRegisters.loadCurrent(projectId)) === undefined) {
    await repositories.managementRegisters.commitSnapshot(
      projectId,
      { milestones, risks, changes },
      { expectedRevision: 0, recordedAt: now, reason: "created" },
    );
  }
  if ((await repositories.position.latestAssessment(projectId)) === undefined) {
    await repositories.position.recordAssessment(
      projectId,
      0,
      {
        rating: "amber",
        reason:
          "Delivery looks feasible, but work is behind plan and running over cost, and two key dates are forecast late. Recovery plans exist for both and need the sponsor's agreement this week.",
        assessedBy: "Project controls lead (sample)",
        assessedOn: "2026-06-14",
        tolerances: { spiLower: 0.95, spiUpper: 1.05, cpiLower: 0.95, cpiUpper: 1.05 },
        tolerancesSetBy: "Sponsor (sample)",
      },
      now,
    );
  }
  if ((await repositories.position.latestRegister(projectId)) === undefined) {
    await repositories.position.issueRegister(projectId, 0, sampleEarlyWarnings, now);
  }
}

/** Shown only by the public demo build, on the empty overview. */
export function PublicDemoPanel({
  load = loadSampleProject,
}: {
  load?: () => Promise<unknown>;
}) {
  const { refresh } = useActiveDataset();
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const start = async () => {
    setIsLoading(true);
    setErrorMessage("");
    try {
      await load();
      await refresh();
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "The sample project could not be loaded.",
      );
      setIsLoading(false);
    }
  };

  return (
    <section className="panel" aria-labelledby="public-demo-title">
      <div className="panel__header">
        <div>
          <p className="eyebrow">Public demo</p>
          <h2 id="public-demo-title">See it working with a sample project</h2>
          <p className="panel__description">
            This is the public demo of the app. One click loads a made-up
            project, the Aster Depot Automation Upgrade, through the same
            checks as a real import. It is stored only in this browser. The
            installed app has no sample data and starts empty.
          </p>
        </div>
        <button
          className="button button--primary public-demo__action"
          type="button"
          disabled={isLoading}
          onClick={start}
        >
          {isLoading ? (
            <LoaderCircle className="spin" size={17} aria-hidden="true" />
          ) : (
            <PlayCircle size={17} aria-hidden="true" />
          )}
          {isLoading ? "Loading the sample project…" : "Load the sample project"}
        </button>
      </div>
      {errorMessage ? (
        <div className="import-error" role="alert">
          <strong>The sample project could not be loaded.</strong>
          <span>{errorMessage}</span>
        </div>
      ) : null}
    </section>
  );
}
