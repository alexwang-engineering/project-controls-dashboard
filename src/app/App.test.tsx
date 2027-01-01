import { act, cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { demoSnapshot } from "../data/demo";
import { createSyntheticImportFiles } from "../features/import/demoImportFiles";
import { getBrowserRepositories } from "../repositories/browserRepositories";
import { usePositionStore } from "./positionStore";
import { useProjectStore } from "./store";
import { App } from "./App";

describe("project controls application", () => {
  beforeEach(() => {
    window.history.replaceState({}, "", "/");
    useProjectStore.setState({
      selectedWorkPackage: "all",
      reportingDate: demoSnapshot.project.reportingDate,
      announcement: "",
      milestones: [...demoSnapshot.milestones],
      risks: [...demoSnapshot.risks],
      changes: [...demoSnapshot.changes],
    });
  });

  afterEach(() => cleanup());

  afterAll(async () => {
    await getBrowserRepositories().db.delete();
  });

  it("presents the reconciled Week 10 management position", async () => {
    render(<App />);

    expect(
      await screen.findByRole("heading", { name: "Weekly position", level: 1 }),
    ).toBeInTheDocument();
    const indicators = screen.getByRole("table", {
      name: "Headline performance indicators",
    });
    const spi = within(indicators).getByRole("row", { name: /Schedule performance/ });
    expect(spi).toHaveTextContent("0.90");
    const cpi = within(indicators).getByRole("row", { name: /Cost performance/ });
    expect(cpi).toHaveTextContent("0.94");
    // Delivery confidence is a judgement: nothing is shown until a person records it.
    expect(screen.getByText(/Not assessed yet/)).toBeInTheDocument();
  });

  it.each([
    ["/import", "Import and data quality"],
    ["/milestones", "Key dates"],
    ["/risks", "Risks and early warnings"],
    ["/changes", "Change control"],
    ["/report", "Weekly management report"],
    ["/settings", "Settings and data"],
  ])("provides a three-step page guide on %s", async (path, pageName) => {
    window.history.replaceState({}, "", path);
    render(<App />);

    expect(
      await screen.findByRole("heading", { name: pageName, level: 1 }),
    ).toBeInTheDocument();

    const guide = screen.getByRole("region", {
      name: `How to use ${pageName}`,
    });
    expect(
      within(guide).getByRole("heading", {
        name: "How to use this page",
        level: 2,
      }),
    ).toBeInTheDocument();
    expect(within(guide).getAllByRole("listitem")).toHaveLength(3);
  });

  it("carries one global work-package scope through performance and registers", async () => {
    const user = userEvent.setup();
    render(<App />);

    await screen.findByRole("heading", { name: "Weekly position", level: 1 });

    await user.selectOptions(
      screen.getByRole("combobox", { name: "Work package scope" }),
      "WP300",
    );

    expect(screen.getByRole("status")).toHaveTextContent(
      "Global scope changed to WP300.",
    );
    const overviewIndicators = screen.getByRole("table", {
      name: "Headline performance indicators",
    });
    expect(within(overviewIndicators).getByRole("row", { name: /Schedule performance/ })).toHaveTextContent("0.8");
    expect(screen.getByText(/WP300 .*, to /)).toBeInTheDocument();

    const navigation = screen.getByRole("navigation", {
      name: "Primary navigation",
    });
    await user.click(within(navigation).getByRole("link", { name: "Performance" }));
    await screen.findByRole("heading", { name: "Performance", level: 1 });
    expect(
      screen.getByRole("combobox", { name: "Work package scope" }),
    ).toHaveValue("WP300");
    const scheduleIndicators = screen.getByRole("region", {
      name: "Selected scope performance indicators",
    });
    expect(within(scheduleIndicators).getByText("0.825")).toBeInTheDocument();

    await user.click(within(navigation).getByRole("link", { name: "Key dates" }));
    await screen.findByRole("heading", { name: "Key dates", level: 1 });
    const milestones = screen.getByRole("table", {
      name: "Scoped project milestone register",
    });
    expect(within(milestones).getByRole("row", { name: /Mechanical completion/ })).toBeInTheDocument();
    expect(within(milestones).queryByRole("row", { name: /Electrical energisation/ })).not.toBeInTheDocument();

    await user.click(within(navigation).getByRole("link", { name: "Risks and early warnings" }));
    await screen.findByRole("heading", { name: "Risks and early warnings", level: 1 });
    const risks = screen.getByRole("table", {
      name: "Filtered project risk register",
    });
    expect(within(risks).getByRole("row", { name: /Mechanical alignment exceeds tolerance/ })).toBeInTheDocument();
    expect(within(risks).queryByRole("row", { name: /Panel FAT defects/ })).not.toBeInTheDocument();

    await user.click(within(navigation).getByRole("link", { name: "Change control" }));
    await screen.findByRole("heading", { name: "Change control", level: 1 });
    const changes = screen.getByRole("table", {
      name: "Scoped project change-request register",
    });
    expect(within(changes).getByRole("row", { name: /Revise guarding support detail/ })).toBeInTheDocument();
    expect(within(changes).queryByRole("row", { name: /panel ventilation/ })).not.toBeInTheDocument();
    expect(
      screen.getByText(/Baseline reconciliation remains full project/i),
    ).toBeInTheDocument();

    await user.click(within(navigation).getByRole("link", { name: "Weekly report" }));
    await screen.findByRole("heading", {
      name: "Weekly management report",
      level: 1,
    });
    expect(screen.getByText("The weekly report always covers the whole project.")).toBeInTheDocument();
    expect(
      screen.queryByRole("combobox", { name: "Work package scope" }),
    ).not.toBeInTheDocument();
  });

  it("repairs a stale work-package scope and announces the reset", async () => {
    useProjectStore.setState({ selectedWorkPackage: "WP999" });
    render(<App />);

    await screen.findByRole("heading", { name: "Weekly position", level: 1 });
    await waitFor(() =>
      expect(
        screen.getByRole("combobox", { name: "Work package scope" }),
      ).toHaveValue("all"),
    );
    expect(useProjectStore.getState().selectedWorkPackage).toBe("all");
    expect(screen.getByRole("status")).toHaveTextContent(
      "Global scope reset because the selected work package is not in the active project.",
    );
  });

  it("says on every page when a register change was not saved", async () => {
    window.history.replaceState({}, "", "/changes");
    useProjectStore.setState({
      registerPersistenceStatus: "error",
      registerPersistenceError: "The disk is full.",
    });
    render(<App />);
    await screen.findByRole("heading", { name: "Change control", level: 1 });
    const alert = screen.getByText(/not saved/).closest("[role=alert]");
    expect(alert).toHaveTextContent("The disk is full.");
    expect(screen.getByRole("button", { name: "Try saving again" })).toBeInTheDocument();
    useProjectStore.setState({
      registerPersistenceStatus: "idle",
      registerPersistenceError: undefined,
    });
  });

  it("explains an unknown address instead of showing an empty page", async () => {
    window.history.replaceState({}, "", "/no-such-page");
    render(<App />);
    expect(await screen.findByRole("heading", { name: "Page not found" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Open the weekly position" })).toHaveAttribute("href", "/");
  });

  it("keeps the menu when one page cannot be drawn", async () => {
    const user = userEvent.setup();
    const quiet = vi.spyOn(console, "error").mockImplementation(() => undefined);
    useProjectStore.setState({ milestones: [{ ...demoSnapshot.milestones[0]!, baselineDate: "not-a-date" }] });
    window.history.replaceState({}, "", "/milestones");
    render(<App />);
    expect(await screen.findByRole("heading", { name: "This page could not be shown" })).toBeInTheDocument();
    await user.click(screen.getByRole("link", { name: "Settings and backup" }));
    expect(await screen.findByRole("heading", { name: "Settings and data" })).toBeInTheDocument();
    quiet.mockRestore();
  });

  it("keeps dates still to come on the weekly position and counts the rest", async () => {
    const done = demoSnapshot.milestones[0]!;
    const open = { ...done, actualDate: undefined };
    useProjectStore.setState({
      milestones: [
        ...[1, 2, 3, 4, 5, 6].map((n) => ({ ...done, id: `D-${n}`, name: `Done ${n}`, baselineDate: "2026-04-10", forecastDate: "2026-04-10", actualDate: "2026-04-10" })),
        { ...open, id: "N-1", name: "Still to come", baselineDate: "2026-09-10", forecastDate: "2026-09-24" },
      ],
    });
    render(<App />);
    expect(await screen.findByText(/Still to come/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "1 more on Key dates" })).toHaveAttribute("href", "/milestones");
  });

  it("shows how delivery confidence was judged before", async () => {
    const record = (revision: number, rating: "amber" | "green", reason: string) => ({
      projectId: "ASTER", revision, recordedAt: "2026-06-14T09:00:00.000Z", rating, reason,
      assessedBy: "Lead", assessedOn: "2026-06-14", tolerancesSetBy: "Sponsor",
      tolerances: { spiLower: 0.95, spiUpper: 1.05, cpiLower: 0.95, cpiUpper: 1.05 },
    });
    const history = [record(2, "amber", "Work is behind plan this week."), record(1, "green", "Everything was on plan last week.")];
    usePositionStore.setState({ assessment: history[0], assessmentHistory: history });
    render(<App />);
    // The app reads its own (empty) store first, so set the history again once it is drawn.
    await screen.findByRole("heading", { name: "Weekly position", level: 1 });
    act(() => usePositionStore.setState({ assessment: history[0], assessmentHistory: history }));
    expect(screen.getByText("Earlier assessments (1)")).toBeInTheDocument();
    expect(screen.getByText(/Everything was on plan last week/)).toBeInTheDocument();
    act(() => usePositionStore.setState({ assessment: undefined, assessmentHistory: [] }));
  });

  it("leads from a decision to its page and marks an overdue one", async () => {
    useProjectStore.setState({
      milestones: [],
      changes: [{ ...demoSnapshot.changes[0]!, id: "CR-77", status: "submitted", decisionDue: "2026-01-05" }],
    });
    render(<App />);
    const link = await screen.findByRole("link", { name: /Approve or reject CR-77/ });
    expect(link).toHaveAttribute("href", "/changes");
    expect(link.closest("li")).toHaveTextContent("overdue since 5 Jan 2026");
  });

  it("navigates to the risk register and exposes the heatmap as a table", async () => {
    const user = userEvent.setup();
    render(<App />);

    await screen.findByRole("heading", { name: "Weekly position", level: 1 });

    const navigation = screen.getByRole("navigation", {
      name: "Primary navigation",
    });
    await user.click(within(navigation).getByRole("link", { name: "Risks and early warnings" }));

    expect(
      await screen.findByRole("heading", { name: "Risks and early warnings", level: 1 }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("table", {
        name: /Residual risk heatmap/,
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText(/^1 R-\d+: probability 4, impact 4$/),
    ).toHaveTextContent("R-001");
  });

  it("refreshes Overview and Schedule & Cost from the generation committed in the same session", async () => {
    const user = userEvent.setup();
    window.history.replaceState({}, "", "/import");
    render(<App />);

    await screen.findByRole("heading", {
      name: "Import and data quality",
      level: 1,
    });
    const inputFiles = createSyntheticImportFiles();
    await user.upload(screen.getByLabelText("Schedule CSV"), inputFiles.schedule);
    await user.upload(
      screen.getByLabelText("Performance CSV"),
      inputFiles.performance,
    );
    await user.click(screen.getByRole("button", { name: "Validate both files" }));
    await screen.findByRole("heading", {
      name: "The data pair is technically valid.",
    });
    await user.click(
      await screen.findByRole("checkbox", {
        name: "I confirm this proposed project registry.",
      }),
    );
    await user.click(
      screen.getByRole("button", { name: "Commit validated import" }),
    );
    await screen.findByRole("heading", {
      name: "The validated generation is now active.",
    });

    const navigation = screen.getByRole("navigation", {
      name: "Primary navigation",
    });
    await user.click(
      within(navigation).getByRole("link", { name: "Weekly position" }),
    );
    await screen.findByRole("heading", { name: "Weekly position", level: 1 });
    await waitFor(() => expect(screen.getByText(/^Data date /)).toBeInTheDocument());
    expect(screen.getByRole("table", { name: "Headline performance indicators" })).toBeInTheDocument();

    await user.click(
      within(navigation).getByRole("link", { name: "Performance" }),
    );
    expect(
      await screen.findByRole("heading", { name: "Performance", level: 1 }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("region", { name: "Selected scope performance indicators" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("table", {
        name: "Activity-level schedule and cost evidence",
      }),
    ).toBeInTheDocument();
    expect(screen.getByRole("row", { name: /A-003/ })).toHaveTextContent(
      "WP100",
    );

    await user.click(
      within(navigation).getByRole("link", { name: "Settings and backup" }),
    );
    expect(
      await screen.findByRole("heading", { name: "Settings and data", level: 1 }),
    ).toBeInTheDocument();
    const storageHealth = screen.getByRole("region", {
      name: "Local storage health",
    });
    expect(await within(storageHealth).findByText(/^IMPORT-/)).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Download JSON backup" }),
    ).toBeEnabled();
  });
});
