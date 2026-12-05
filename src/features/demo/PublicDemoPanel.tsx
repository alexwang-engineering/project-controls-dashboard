import { LoaderCircle, PlayCircle } from "lucide-react";
import { useState } from "react";
import { useActiveDataset } from "../../app/ActiveDatasetContext";
import { getBrowserRepositories } from "../../repositories/browserRepositories";
import { createSyntheticImportFiles } from "../import/demoImportFiles";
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
  return commitImportReview(
    review,
    { configurationConfirmed: true, duplicateChecksumConfirmed: true },
    repositories.imports,
  );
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
