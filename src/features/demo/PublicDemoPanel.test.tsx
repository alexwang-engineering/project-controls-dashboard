import { IDBKeyRange, indexedDB } from "fake-indexeddb";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { isPublicDemoBuild } from "../../app/publicDemo";
import { DatasetRepository } from "../../repositories/datasetRepository";
import { ProjectControlsDb } from "../../repositories/db";
import { ImportRepository } from "../../repositories/importRepository";
import { ProjectConfigurationRepository } from "../../repositories/projectConfigurationRepository";
import { loadSampleProject, PublicDemoPanel } from "./PublicDemoPanel";

describe("public demo", () => {
  afterEach(() => {
    cleanup();
  });

  it("is off in the product build", () => {
    expect(isPublicDemoBuild).toBe(false);
  });

  it("commits the synthetic project through the normal import workflow", async () => {
    const db = new ProjectControlsDb("public-demo-test", {
      indexedDB,
      IDBKeyRange,
    });
    const imports = new ImportRepository(db);
    const manifest = await loadSampleProject({
      datasets: new DatasetRepository(db),
      imports,
      configurations: new ProjectConfigurationRepository(db),
    } as Parameters<typeof loadSampleProject>[0]);

    expect(manifest.projectConfigurationConfirmed).toBe(true);
    expect(await db.activities.count()).toBe(60);
    db.close();
  });

  it("loads once when asked and reports a failure in words", async () => {
    const user = userEvent.setup();
    const load = vi
      .fn<() => Promise<unknown>>()
      .mockRejectedValueOnce(new Error("Storage is full."))
      .mockResolvedValueOnce(undefined);
    render(<PublicDemoPanel load={load} />);

    await user.click(
      screen.getByRole("button", { name: "Load the sample project" }),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Storage is full.",
    );

    await user.click(
      screen.getByRole("button", { name: "Load the sample project" }),
    );
    expect(load).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
