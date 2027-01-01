import { expect, it } from "vitest";
import { nextRegisterId } from "./nextRegisterId";

it("continues the numbering already in use", () => {
  expect(nextRegisterId([], "R-001")).toBe("R-001");
  expect(nextRegisterId(["R-001", "R-007"], "R-001")).toBe("R-008");
  expect(nextRegisterId(["MS-9", "MS-10"], "M-001")).toBe("MS-11");
  expect(nextRegisterId(["GATE"], "M-001")).toBe("M-001");
});
