import { render } from "@testing-library/react";
import { expect, it } from "vitest";
import { demoSnapshot } from "../data/demo";
import { KeyDateSlipChart } from "./ControlCharts";

it("keeps a long key date name inside its column", () => {
  const name = "Completion of the main commissioning and handover works";
  const { container } = render(
    <KeyDateSlipChart milestones={[{ ...demoSnapshot.milestones[0]!, id: "M-1", name }]} dataDate="2026-06-14" />,
  );
  const label = container.querySelector(".slip-chart__name")!;
  expect(label.lastChild?.textContent).toMatch(/^M-1 Completion of the main.*…$/);
  expect(label.lastChild!.textContent!.length).toBeLessThanOrEqual(36);
  expect(label.querySelector("title")).toHaveTextContent(`M-1 ${name}`);
});
