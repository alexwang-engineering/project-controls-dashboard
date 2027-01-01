import { expect, it } from "vitest";
import { recordsToCsv } from "./downloadCsv";

it("writes one safe line per record and keeps negative numbers as numbers", () => {
  const rows: { id: string; title: string; cost: number; due?: string }[] = [
    { id: "CR-1", title: "=SUM(A1)", cost: -1200 },
    { id: "CR-2", title: "Walls, roof", cost: 5, due: "2026-08-01" },
  ];
  expect(recordsToCsv([["ID", "id"], ["Title", "title"], ["Cost", "cost"], ["Due", "due"]], rows)).toBe(
    'ID,Title,Cost,Due\r\nCR-1,"\'=SUM(A1)",-1200,\r\nCR-2,"Walls, roof",5,2026-08-01\r\n',
  );
});
