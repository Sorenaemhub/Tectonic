export const names = {
  easy: "Let",
  medium: "Middel",
  hard: "Svær",
  expert: "Ekspert",
};
export type Puzzle = {
  id: string;
  rows: number;
  cols: number;
  regions: number[];
  givens: number[];
  solution: number[];
  difficulty: keyof typeof names;
  schemaVersion: number;
  generatorVersion: string;
  difficultyReason: string;
};
export function near(p: Puzzle, i: number, j: number) {
  return [
    Math.abs((i % p.cols) - (j % p.cols)),
    Math.abs(Math.floor(i / p.cols) - Math.floor(j / p.cols)),
  ];
}
export function conflict(p: Puzzle, a: number[], i: number) {
  return (
    !!a[i] &&
    a.some(
      (v, j) =>
        j !== i &&
        v === a[i] &&
        (p.regions[i] === p.regions[j] || Math.max(...near(p, i, j)) <= 1),
    )
  );
}
export function inspect(p: Puzzle) {
  const { regions: r, rows: h, cols: w, givens: a, solution: z } = p;
  const k = Object.keys(names).indexOf(p.difficulty);
  const fail = () => {
    throw Error("Ugyldig opgave");
  };
  if (
    k < 0 ||
    !["5x5 5x6 6x6", "6x6 6x7 7x7", "7x7 7x8 8x8", "8x8 8x9 8x10"][k]
      .split(" ")
      .includes(h + "x" + w) ||
    ![h, w].every(Number.isInteger) ||
    p.schemaVersion !== 1 ||
    p.generatorVersion !== "1" ||
    p.difficultyReason !==
      ["naked-single", "hidden-single", "pair/common-neighbour", "search"][k] ||
    typeof p.id !== "string" ||
    !/^([a-f0-9]{12})$/.test(p.id) ||
    ![r, a, z].every(
      (t) =>
        Array.isArray(t) && t.length === h * w && t.every(Number.isInteger),
    )
  )
    fail();
  const colors: number[] = [],
    sizes: number[] = [];
  let bends = 0;
  for (const x of new Set(r)) {
    if (x !== sizes.length) fail();
    const g = r.map((_, i) => i).filter((i) => r[i] === x);
    const edges = g.map((i) =>
      r
        .map((_, j) => j)
        .filter((j) => near(p, i, j).reduce((a, b) => a + b) === 1),
    );
    const seen = new Set([g[0]]);
    seen.forEach((i) =>
      edges[g.indexOf(i)].forEach((j) => {
        if (r[j] === x) seen.add(j);
      }),
    );
    if (
      g.length > 5 ||
      seen.size !== g.length ||
      g.some(
        (i) =>
          z[i] < 1 ||
          z[i] > g.length ||
          conflict(p, z, i) ||
          (a[i] !== 0 && a[i] !== z[i]),
      )
    )
      fail();
    if (
      g.some((i) => i % w !== g[0] % w) &&
      g.some((i) => Math.floor(i / w) !== Math.floor(g[0] / w))
    )
      bends++;
    sizes.push(g.length);
    const used = edges.flat().map((j) => colors[r[j]]);
    let c = 0;
    while (used.includes(c)) c++;
    colors.push(c);
  }
  if (new Set(sizes).size < 2 || 2 * bends < sizes.length || !a.includes(0))
    fail();
  return { colors, sizes };
}
