import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TableScroll } from "./TableScroll";

function setWidths(scrollWidth: number, clientWidth: number) {
  vi.spyOn(HTMLElement.prototype, "scrollWidth", "get").mockReturnValue(scrollWidth);
  vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(clientWidth);
}

const table = (
  <table>
    <caption>Periods</caption>
    <tbody><tr><td>P1</td></tr></tbody>
  </table>
);

describe("TableScroll", () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("is a named, focusable region while the table is wider than its box", () => {
    setWidths(640, 320);
    render(<TableScroll label="Performance by period">{table}</TableScroll>);

    const region = screen.getByRole("region", { name: "Performance by period" });
    expect(region).toHaveAttribute("tabindex", "0");
    expect(region).toHaveClass("table-scroll");
    expect(region).toContainElement(screen.getByRole("table", { name: "Periods" }));
  });

  it("adds no region or tab stop when the table fits", () => {
    setWidths(320, 320);
    const { container } = render(<TableScroll label="Performance by period">{table}</TableScroll>);

    expect(screen.queryByRole("region")).toBeNull();
    const box = container.querySelector(".table-scroll");
    expect(box).not.toHaveAttribute("tabindex");
    expect(box).not.toHaveAttribute("aria-label");
  });
});
