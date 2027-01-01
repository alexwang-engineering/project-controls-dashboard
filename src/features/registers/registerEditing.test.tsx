import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useProjectStore } from "../../app/store";
import { demoSnapshot } from "../../data/demo";
import { MilestonesPage } from "../milestones/MilestonesPage";
import { ChangesPage } from "../changes/ChangesPage";
import { RisksPage } from "../risks/RisksPage";

describe("everyday register use", () => {
  beforeEach(() => {
    useProjectStore.setState({
      selectedWorkPackage: "all",
      reportingDate: "",
      milestones: [...demoSnapshot.milestones],
      risks: [...demoSnapshot.risks],
      changes: [...demoSnapshot.changes],
    });
  });

  afterEach(() => cleanup());

  it("flags an overdue treatment against the date of the imported data", () => {
    const first = demoSnapshot.risks[0]!;
    useProjectStore.setState({
      risks: [{ ...first, status: "active", treatmentDue: "2026-01-05", reviewDate: "2026-01-06" }],
    });
    render(<RisksPage />);

    const exceptions = screen.getByRole("region", { name: "Risk exceptions requiring attention" });
    expect(within(exceptions).getByText(/Treatment overdue/)).toHaveTextContent("Review overdue");
    expect(within(exceptions).queryByText(/not yet set/)).not.toBeInTheDocument();
  });

  it("fills the form afresh when another record is opened while editing", async () => {
    const user = userEvent.setup();
    const [first, second] = demoSnapshot.risks;
    useProjectStore.setState({
      risks: [
        { ...first!, title: "First risk title", triggerStatus: "breached", status: "active" },
        { ...second!, title: "Second risk title", triggerStatus: "clear", status: "active" },
      ],
    });
    render(<RisksPage />);

    await user.click(screen.getByRole("button", { name: `Edit ${first!.id}` }));
    await user.type(screen.getByLabelText("Risk title"), " changed");
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
    await user.click(screen.getByRole("button", { name: `Edit ${second!.id}` }));
    confirm.mockRestore();

    expect(screen.getByLabelText("Risk title")).toHaveValue("Second risk title");
    expect(screen.getByLabelText("Trigger status")).toHaveValue("clear");
  });

  it("moves to the form when it opens and back to the button when it closes", async () => {
    const user = userEvent.setup();
    render(<RisksPage />);
    const edit = screen.getByRole("button", { name: `Edit ${demoSnapshot.risks[0]!.id}` });

    await user.click(edit);
    expect(screen.getByRole("heading", { name: `Edit risk ${demoSnapshot.risks[0]!.id}` })).toHaveFocus();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(edit).toHaveFocus();
  });

  it("counts only the key dates in the chosen work package, whatever the table filter", async () => {
    const user = userEvent.setup();
    const wbsId = demoSnapshot.milestones[0]!.wbsId;
    const expected = demoSnapshot.milestones.filter((item) => item.wbsId === wbsId).length;
    useProjectStore.setState({ selectedWorkPackage: wbsId });
    render(<MilestonesPage />);

    const summary = screen.getByRole("region", { name: "Milestone summary" });
    expect(within(summary).getByText("Milestones recorded").parentElement).toHaveTextContent(
      `Milestones recorded${expected}`,
    );
    const chart = screen.getByRole("img", { name: "Key dates from baseline to forecast" });
    const lanes = chart.querySelectorAll("circle").length;
    expect(lanes).toBe(expected);
    await user.click(screen.getByRole("button", { name: "Next 30 days" }));
    expect(chart.querySelectorAll("circle")).toHaveLength(expected);
  });

  it("offers the project's work packages and warns about an unknown one", async () => {
    const user = userEvent.setup();
    render(<MilestonesPage />);
    await user.click(screen.getByRole("button", { name: "Add milestone" }));
    const field = screen.getByLabelText("Work package ID");
    expect(document.querySelector("#register-work-packages option[value=WP300]")).not.toBeNull();
    await user.type(field, "wp300");
    expect(field).toHaveAccessibleDescription(/Mechanical/);
    await user.clear(field);
    await user.type(field, "WP999");
    expect(field).toHaveAccessibleDescription(/Not a work package in this project/);
  });

  it("lists key dates in date order, like the chart above them", () => {
    render(<MilestonesPage />);
    const table = screen.getByRole("table", { name: "Scoped project milestone register" });
    const names = within(table).getAllByRole("rowheader").map((cell) => cell.textContent ?? "");
    const expected = [...demoSnapshot.milestones]
      .sort((a, b) => a.baselineDate.localeCompare(b.baselineDate) || a.id.localeCompare(b.id))
      .map(({ name }) => name);
    expect(names.map((text, index) => text.startsWith(expected[index]!))).toEqual(expected.map(() => true));
  });

  it("asks before typed changes are lost", async () => {
    const user = userEvent.setup();
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    const [first, second] = demoSnapshot.risks;
    render(<RisksPage />);
    await user.click(screen.getByRole("button", { name: `Edit ${first!.id}` }));
    await user.type(screen.getByLabelText("Risk title"), " changed");
    await user.click(screen.getByRole("button", { name: `Edit ${second!.id}` }));
    expect(confirm).toHaveBeenCalledOnce();
    expect(screen.getByLabelText("Risk title")).toHaveValue(`${first!.title} changed`);

    confirm.mockReturnValue(true);
    await user.click(screen.getByRole("button", { name: `Edit ${second!.id}` }));
    expect(screen.getByLabelText("Risk title")).toHaveValue(second!.title);
    // Nothing typed in this one, so nothing to ask about.
    await user.click(screen.getByRole("button", { name: `Edit ${first!.id}` }));
    expect(confirm).toHaveBeenCalledTimes(2);
    confirm.mockRestore();
  });

  it("finds risks by any word in the record", async () => {
    const user = userEvent.setup();
    const [first, second] = demoSnapshot.risks;
    useProjectStore.setState({
      risks: [
        { ...first!, title: "Late crane", treatment: "Book a second supplier", status: "active" },
        { ...second!, title: "Ground water", treatment: "Pump daily", status: "active" },
      ],
    });
    render(<RisksPage />);
    await user.type(screen.getByLabelText("Find a risk"), "SECOND supplier");
    expect(screen.getByText("1 of 2 risks shown")).toBeInTheDocument();
    expect(screen.getByRole("row", { name: /Late crane/ })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    expect(screen.getByText("2 of 2 risks shown")).toBeInTheDocument();
  });

  it("finds a change by words and by status", async () => {
    const user = userEvent.setup();
    const change = demoSnapshot.changes[0]!;
    useProjectStore.setState({
      changes: [
        { ...change, id: "CR-1", title: "Thicker slab", status: "draft" },
        { ...change, id: "CR-2", title: "Second lift", status: "submitted" },
      ],
    });
    render(<ChangesPage />);
    await user.type(screen.getByLabelText("Find a change"), "slab");
    expect(screen.getByText("1 of 2 shown")).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Status"), "submitted");
    expect(screen.getByText("No change requests match this search.")).toBeInTheDocument();
    await user.clear(screen.getByLabelText("Find a change"));
    expect(screen.getByText("1 of 2 shown")).toBeInTheDocument();
    expect(screen.getByRole("row", { name: /Second lift/ })).toBeInTheDocument();
  });

  it("finds a key date by name or owner", async () => {
    const user = userEvent.setup();
    const milestone = demoSnapshot.milestones[0]!;
    useProjectStore.setState({
      milestones: [
        { ...milestone, id: "M-1", name: "Roof sealed", owner: "Ada" },
        { ...milestone, id: "M-2", name: "Power on", owner: "Ben" },
      ],
    });
    render(<MilestonesPage />);
    await user.type(screen.getByLabelText("Find a key date"), "ben");
    expect(screen.getByText("1 of 2 shown")).toBeInTheDocument();
    expect(screen.getByRole("row", { name: /Power on/ })).toBeInTheDocument();
    expect(screen.queryByRole("row", { name: /Roof sealed/ })).not.toBeInTheDocument();
  });

  it("marks an overdue treatment in the risk table", () => {
    const [first, second] = demoSnapshot.risks;
    useProjectStore.setState({
      risks: [
        { ...first!, id: "R-LATE", status: "active", treatmentDue: "2026-01-05" },
        { ...second!, id: "R-FINE", status: "active", treatmentDue: "2026-12-05" },
      ],
    });
    render(<RisksPage reportingDateOverride="2026-06-14" />);
    expect(within(screen.getByRole("table", { name: "Filtered project risk register" })).getByRole("row", { name: /R-LATE/ })).toHaveTextContent("5 Jan 2026Overdue");
    expect(within(screen.getByRole("table", { name: "Filtered project risk register" })).getByRole("row", { name: /R-FINE/ })).not.toHaveTextContent("Overdue");
  });

  it("closes a form with Escape, and asks first when something was typed", async () => {
    const user = userEvent.setup();
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
    render(<RisksPage />);
    await user.click(screen.getByRole("button", { name: "Add risk" }));
    await user.click(screen.getByLabelText("Risk title"));
    await user.keyboard("{Escape}");
    expect(screen.queryByLabelText("Risk title")).not.toBeInTheDocument();
    expect(confirm).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: "Add risk" }));
    await user.type(screen.getByLabelText("Risk title"), "New{Escape}");
    expect(screen.getByLabelText("Risk title")).toHaveValue("New");
    expect(confirm).toHaveBeenCalledOnce();
    confirm.mockRestore();
  });

  it("opens a risk from the list of exceptions", async () => {
    const user = userEvent.setup();
    useProjectStore.setState({ risks: [{ ...demoSnapshot.risks[0]!, id: "R-9", status: "active", triggerStatus: "breached" }] });
    render(<RisksPage />);
    await user.click(screen.getByRole("button", { name: "Review risk R-9" }));
    expect(screen.getByRole("heading", { name: "Edit risk R-9" })).toBeInTheDocument();
  });

  it("offers owners and categories already in the register", async () => {
    const user = userEvent.setup();
    const risk = demoSnapshot.risks[0]!;
    useProjectStore.setState({ risks: [{ ...risk, id: "R-1", owner: "Ben" }, { ...risk, id: "R-2", owner: "Ada" }, { ...risk, id: "R-3", owner: "Ben" }] });
    render(<RisksPage />);
    await user.click(screen.getByRole("button", { name: "Add risk" }));
    const list = document.getElementById(screen.getByLabelText("Owner").getAttribute("list")!)!;
    expect([...list.querySelectorAll("option")].map((option) => option.value)).toEqual(["Ada", "Ben"]);
  });

  it("marks a recovery action that is past its date", () => {
    const milestone = { ...demoSnapshot.milestones[0]!, actualDate: undefined, baselineDate: "2026-06-01", forecastDate: "2026-07-01", cause: "c", recoveryAction: "r", actionOwner: "o", decisionRequired: "d" };
    useProjectStore.setState({
      reportingDate: "2026-06-14",
      milestones: [
        { ...milestone, id: "M-1", name: "Roof sealed", actionDueDate: "2026-06-10" },
        { ...milestone, id: "M-2", name: "Power on", actionDueDate: "2026-06-20" },
      ],
    });
    render(<MilestonesPage />);
    expect(screen.getByRole("row", { name: /Roof sealed/ })).toHaveTextContent("Action overdue since 10 Jun 2026");
    expect(screen.getByRole("row", { name: /Power on/ })).not.toHaveTextContent("overdue since");
  });

  it("offers to clear risk filters only when one is set", async () => {
    const user = userEvent.setup();
    useProjectStore.setState({ risks: [{ ...demoSnapshot.risks[0]!, status: "active" }] });
    render(<RisksPage />);
    expect(screen.getByRole("button", { name: "Clear filters" })).toBeDisabled();
    await user.type(screen.getByLabelText("Find a risk"), "nothing like this");
    expect(screen.getByRole("button", { name: "Clear filters" })).toBeEnabled();
    await user.click(screen.getByRole("button", { name: "Show all active risks" }));
    expect(screen.getByText("1 of 1 risks shown")).toBeInTheDocument();
  });

  it("leads back to the whole project from an empty scope", async () => {
    const user = userEvent.setup();
    useProjectStore.setState({
      selectedWorkPackage: "WP-NONE",
      changes: [{ ...demoSnapshot.changes[0]!, id: "CR-1", title: "Thicker slab" }],
    });
    render(<ChangesPage />);
    await user.click(screen.getByRole("button", { name: "Show the whole project" }));
    expect(screen.getByRole("row", { name: /Thicker slab/ })).toBeInTheDocument();
  });
});
