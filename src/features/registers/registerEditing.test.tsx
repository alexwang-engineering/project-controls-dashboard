import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { useProjectStore } from "../../app/store";
import { demoSnapshot } from "../../data/demo";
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
});
