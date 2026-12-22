import { test, expect } from "vitest";
import { inspect, conflict, type Puzzle } from "./rules";
import { readFileSync } from "node:fs";
const lib: Puzzle[] = JSON.parse(
  readFileSync("public/puzzles/library.json", "utf8"),
).puzzles;
test("vandret, lodret, diagonal og samme område", () => {
  const p = { ...lib[0], cols: 3, regions: [0, 1, 0, 2, 3, 4, 5, 6, 7] };
  for (const j of [1, 2, 3, 4, 8]) {
    const a = p.regions.map((_, i) => (i === 0 || i === j ? 1 : 0));
    expect(conflict(p, a, 0)).toBe(j !== 8);
  }
});
test("alle områder har forskellige nabotoner", () => {
  for (const p of lib) {
    const { colors } = inspect(p);
    p.regions.forEach((v, i) => {
      for (const j of [i - p.cols, i % p.cols ? i - 1 : -1])
        if (j >= 0 && p.regions[j] !== v)
          expect(colors[v]).not.toBe(colors[p.regions[j]]);
    });
  }
});
test("afvis ugyldige data", () => {
  for (const patch of [
    { id: "<script>" },
    { regions: [] },
    { solution: [] },
    { givens: [6] },
    { schemaVersion: 2 },
    { difficulty: "other" },
  ])
    expect(() => inspect({ ...lib[0], ...patch } as Puzzle)).toThrow();
});
