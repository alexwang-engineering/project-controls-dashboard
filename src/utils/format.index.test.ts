import { expect, it } from "vitest";
import { isBelowOne } from "./format";

it("judges an index by the figure that is printed", () => {
  expect(isBelowOne(0.9996)).toBe(false);
  expect(isBelowOne(0.9994)).toBe(true);
  expect(isBelowOne(0.996, 2)).toBe(false);
  expect(isBelowOne(null)).toBe(false);
});
