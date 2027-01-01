import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { usePositionStore } from "../../app/positionStore";
import { sampleEarlyWarnings } from "../demo/PublicDemoPanel";
import { EarlyWarningRegister } from "./EarlyWarningRegister";

const [panels, access] = sampleEarlyWarnings;

describe("early warning register", () => {
  beforeEach(() => {
    usePositionStore.setState({
      projectId: "ASTER",
      warnings: [
        { ...panels!, actionDue: "2026-09-30" },
        { ...access!, actionDue: "2026-01-05" },
      ],
      registerRevision: 1,
      registerIssuedAt: "2026-06-14T09:00:00.000Z",
    });
  });

  afterEach(() => cleanup());

  it("puts the most urgent action first and marks it overdue", () => {
    render(<EarlyWarningRegister />);
    const rows = within(screen.getByRole("table")).getAllByRole("row").slice(1);
    expect(rows[0]).toHaveTextContent(access!.id);
    expect(rows[0]).toHaveTextContent("Overdue");
    expect(rows[1]).not.toHaveTextContent("Overdue");
  });

  it("puts back a warning that was removed by mistake", async () => {
    const user = userEvent.setup();
    render(<EarlyWarningRegister />);
    await user.click(screen.getByRole("button", { name: `Remove ${panels!.id}` }));
    expect(screen.getAllByRole("row")).toHaveLength(2);
    await user.click(screen.getByRole("button", { name: `Put back ${panels!.id}` }));
    expect(screen.getAllByRole("row")).toHaveLength(3);
    expect(screen.queryByText(/Draft changes not issued/)).not.toBeInTheDocument();
  });

  it("revises an action and its due date in the draft", async () => {
    const user = userEvent.setup();
    render(<EarlyWarningRegister />);
    await user.click(screen.getByRole("button", { name: `Edit ${access!.id}` }));
    const form = screen.getByRole("form", { name: `Edit ${access!.id}` });
    expect(within(form).getByLabelText("The matter")).toHaveValue(access!.matter);
    fireEvent.change(within(form).getByLabelText("Action due"), { target: { value: "2026-12-01" } });
    await user.click(within(form).getByRole("button", { name: `Update ${access!.id} in the draft` }));
    expect(screen.getAllByRole("row")).toHaveLength(3);
    expect(screen.getByRole("row", { name: new RegExp(access!.id) })).toHaveTextContent("1 Dec 2026");
    expect(screen.getByText(/Draft changes not issued/)).toBeInTheDocument();
  });
});
