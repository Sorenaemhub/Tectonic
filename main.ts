import { names, conflict, inspect, type Puzzle } from "./rules";
const el = (id: string) => document.getElementById(id) as HTMLButtonElement;
const board = el("board"),
  dialog = document.querySelector("dialog")!,
  article = document.querySelector("article")!;
const msg = (s: string) => (el("message").textContent = s);
const media = matchMedia("(prefers-color-scheme: dark)");
let state = {
  theme: "System",
  errors: true,
  note: false,
  current: "",
  games: {} as Record<string, Game>,
};
function theme() {
  document.documentElement.classList.toggle(
    "dark",
    state.theme === "Mørk" || (state.theme === "System" && media.matches),
  );
}
media.onchange = theme;
type Game = {
  values: number[];
  notes: number[][];
  undo: [number, number, number[]][];
  hints: number;
  done: boolean;
  selected: number;
  updated: string;
  started: string;
  completed?: string;
};
let library: Puzzle[],
  p: Puzzle,
  g: Game,
  db: IDBDatabase,
  layout: ReturnType<typeof inspect>,
  pending = 0;
function warning() {
  el("warning").textContent = "Kan ikke gemme lokalt. Ændringer kan gå tabt.";
}
function save() {
  g.updated = new Date().toISOString();
  try {
    const tx = db.transaction("game", "readwrite");
    tx.objectStore("game").put(state, 1);
    document.body.dataset.saved = "false";
    pending++;
    tx.oncomplete = () => {
      pending--;
      if (!pending) document.body.dataset.saved = "true";
      el("warning").textContent = "";
    };
    tx.onabort = () => {
      pending--;
      warning();
    };
    tx.commit?.();
  } catch {
    warning();
  }
}
function start(q: Puzzle, reset = false) {
  p = q;
  layout = inspect(p);
  state.current = p.id;
  if (reset || !state.games[p.id])
    state.games[p.id] = {
      values: p.givens.slice(),
      notes: p.givens.map(() => []),
      undo: [],
      hints: 0,
      done: false,
      selected: p.givens.indexOf(0),
      started: new Date().toISOString(),
      updated: "",
    };
  g = state.games[p.id];
  dialog.close();
  el("level").textContent = names[p.difficulty];
  el("code").textContent = "#" + p.id;
  const w = p.cols,
    r = p.regions;
  board.style.gridTemplateColumns = "repeat(" + w + ",1fr)";
  board.replaceChildren(
    ...r.map((x, i) => {
      const b = document.createElement("button");
      b.style.setProperty("--n", String(layout.colors[x]));
      const line = (j: number) =>
        r[j] === x ? "1px solid #878787" : "3px solid var(--ink)";
      if (i % w) b.style.borderLeft = line(i - 1);
      if (i >= w) b.style.borderTop = line(i - w);
      b.onclick = () => select(i);
      return b;
    }),
  );
  draw();
  save();
}
function select(i: number) {
  g.selected = i;
  draw();
  (board.children[i] as HTMLElement).focus();
  save();
}
function draw() {
  const i = g.selected,
    w = p.cols,
    n = layout.sizes[p.regions[i]],
    locked = g.done || !!p.givens[i];
  g.values.forEach((v, j) => {
    const b = board.children[j] as HTMLButtonElement;
    const bad = state.errors && conflict(p, g.values, j);
    b.className =
      "cell" +
      (p.givens[j] ? "" : " user") +
      (i === j ? " selected" : "") +
      (bad ? " bad" : "");
    b.tabIndex = i === j ? 0 : -1;
    b.textContent = v ? String(v) : "";
    if (!v && g.notes[j].length) {
      const t = document.createElement("div");
      t.className = "notes";
      for (let a = 1; a <= 5; a++) {
        const s = document.createElement("div");
        s.textContent = g.notes[j].includes(a) ? String(a) : "";
        t.append(s);
      }
      b.append(t);
    }
    b.ariaLabel =
      "Række " +
      (1 + Math.floor(j / w)) +
      " kolonne " +
      (1 + (j % w)) +
      ", " +
      (v || "tom") +
      ", " +
      (p.givens[j] ? "fast" : g.done ? "løst" : "redigerbar") +
      ", område " +
      (1 + p.regions[j]) +
      " med " +
      layout.sizes[p.regions[j]] +
      " felter" +
      (bad ? ", konflikt" : "") +
      (g.notes[j].length ? ", noter " + g.notes[j] : "");
  });
  Array.from(el("digits").children).forEach(
    (b, j) =>
      ((b as HTMLButtonElement).disabled =
        locked || j >= n || (state.note && !!g.values[i])),
  );
  el("erase").disabled = el("hint").disabled = locked;
  el("undo").disabled = g.done || !g.undo.length;
  el("reset").disabled = g.done;
  el("note").ariaPressed = String(state.note);
  msg(
    g.done
      ? "Godt klaret! Opgaven er løst."
      : p.givens[i]
        ? "Fast starttal"
        : (state.note ? "Noter · " : "") +
          "Område med " +
          n +
          " felt" +
          (n === 1 ? "" : "er") +
          " · Hint brugt " +
          g.hints,
  );
}
function input(v: number, hint = false) {
  if (!g || g.done) return;
  const i = g.selected,
    a = g.values,
    t = g.notes[i];
  if (p.givens[i] || v > layout.sizes[p.regions[i]]) return;
  const note = state.note && v && !hint;
  if (note ? a[i] : v === a[i] && !t.length) return;
  g.undo.push([i, a[i], t]);
  if (g.undo.length > 100) g.undo.shift();
  if (note)
    g.notes[i] = t.includes(v) ? t.filter((x) => x !== v) : [...t, v].sort();
  else {
    a[i] = v;
    g.notes[i] = [];
  }
  if (hint) g.hints++;
  g.done = a.every((v, j) => v === p.solution[j]);
  if (g.done) g.completed = new Date().toISOString();
  draw();
  save();
}
for (let v = 1; v <= 5; v++) {
  const b = document.createElement("button");
  b.textContent = String(v);
  b.onclick = () => input(v);
  el("digits").append(b);
}
const icons = [
  "M9 4L3 10L9 16M3 10H15A5 5 0 0 1 15 20H11",
  "M2 12L9 4H22V20H9ZM11 9L17 15M17 9L11 15",
  "M3 21L5 15L17 3L21 7L9 19ZM14 6L18 10",
  "M9 21H15M9 17C9 13 5 13 5 9A7 7 0 1 1 19 9C19 13 15 13 15 17Z",
  "M21 12A9 9 0 1 1 12 3M8 11L12 15L21 5",
];
Array.from(el("actions").children).forEach((b, j) =>
  b.insertAdjacentHTML(
    "afterbegin",
    '<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"><path d="' +
      icons[j] +
      '"/></svg>',
  ),
);
el("erase").onclick = () => input(0);
el("note").onclick = () => {
  state.note = !state.note;
  draw();
  save();
};
el("undo").onclick = () => {
  const [i, v, t] = g.undo.pop()!;
  g.values[i] = v;
  g.notes[i] = t;
  g.selected = i;
  draw();
  save();
};
el("hint").onclick = () => {
  const v = p.solution[g.selected];
  if (g.values[g.selected] === v) msg("Tallet er allerede korrekt.");
  else if (confirm("Afslør det rigtige tal og brug et hint?")) input(v, true);
};
el("check").onclick = () =>
  msg(
    g.values.some((v, i) => v && v !== p.solution[i])
      ? "Et eller flere tal er forkerte."
      : "Alle indtastede tal er korrekte.",
  );
el("reset").onclick = () => {
  if (confirm("Fjern dine tal, noter, historik og hint i denne opgave?"))
    start(p, true);
};
document.onkeydown = (e) => {
  if (!g || dialog.open || e.altKey || e.ctrlKey || e.metaKey) return;
  const i = g.selected,
    w = p.cols;
  const moves: Record<string, number> = {
    ArrowUp: -w,
    ArrowDown: w,
    ArrowLeft: i % w ? -1 : 0,
    ArrowRight: i % w === w - 1 ? 0 : 1,
  };
  if (e.key in moves) {
    const j = i + moves[e.key];
    if (j >= 0 && j < g.values.length) select(j);
  } else if (/^[1-5]$/.test(e.key)) input(+e.key);
  else if (["Delete", "Backspace"].includes(e.key)) input(0);
  else return;
  e.preventDefault();
};
function modal(html: string) {
  article.innerHTML = html;
  dialog.showModal();
}
function choice(text: string, fn: () => void) {
  const b = document.createElement("button");
  b.textContent = text;
  b.onclick = fn;
  article.append(b);
}
const pick = (l: Puzzle[]) => l[Math.floor(Math.random() * l.length)];
el("new").onclick = () => {
  modal("<h2>Nyt spil</h2>Vælg niveau · løste opgaver");
  const games = state.games;
  function change(q: Puzzle, reset = false) {
    if (
      g.done ||
      q === p ||
      confirm("Skift opgave? Du kan fortsætte den nuværende senere.")
    )
      start(q, reset);
  }
  for (const [k, name] of Object.entries(names)) {
    const all = library.filter((q) => q.difficulty === k);
    const open = all.filter((q) => !games[q.id]?.done),
      fresh = open.filter((q) => !games[q.id]);
    choice(
      name + " · " + (all.length - open.length) + " / " + all.length,
      () => {
        if (!open.length) {
          if (
            confirm(
              "Alle er løst. Genstart én tilfældig opgave og fjern dens løst-markering?",
            )
          )
            change(pick(all), true);
        } else change(pick(fresh.length ? fresh : open));
      },
    );
  }
  article.append("Fortsæt spil");
  for (const q of library
    .filter((q) => games[q.id] && !games[q.id].done)
    .sort((a, b) => games[b.id].updated.localeCompare(games[a.id].updated)))
    choice(names[q.difficulty] + " #" + q.id, () => change(q));
};
let install: any;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  install = e;
});
el("help").onclick = () => {
  modal(
    "<h2>Spilleregler</h2>Hvert område med tyk kant skal indeholde tallene fra 1 til antallet af felter præcis én gang.<p>Ens tal må aldrig røre hinanden, heller ikke diagonalt. De må gerne gentages i samme række eller kolonne med afstand.</p>Vælg et felt og tryk på et tal. Brug Noter til mulige tal. Tryk igen for at fjerne en note. Brug pilene, 1–5 og Delete på tastaturet.<h3>Installér</h3>iPhone og iPad · Safari → Del → Føj til hjemmeskærm.<p>Android · Chrome → ⋮ → Installér app eller Føj til startskærm.</p>Vent på »Offline klar« før du går offline. Spil gemmes kun i denne browser og kan gå tabt, hvis dens data ryddes.",
  );
  if (install) choice("Installér app", () => install.prompt());
};
el("settings").onclick = () => {
  modal(
    '<h2>Indstillinger</h2><label>Tema<select id="theme"><option>System</option><option>Lys</option><option>Mørk</option></select></label><label><input type="checkbox" id="errors"> Vis regelkonflikter</label>Du kan altid bruge Kontrollér til at sammenligne med facit.',
  );
  el("theme").value = state.theme;
  el("theme").onchange = () => {
    state.theme = el("theme").value;
    theme();
    save();
  };
  const c = document.querySelector<HTMLInputElement>("#errors")!;
  c.checked = state.errors;
  c.onchange = () => {
    state.errors = c.checked;
    draw();
    save();
  };
};
async function init() {
  const embedded = document.getElementById("library");
  const data = embedded
    ? JSON.parse(embedded.textContent!)
    : await (await fetch("./puzzles/library.json")).json();
  library = data.puzzles;
  if (
    data.schemaVersion !== 1 ||
    !/^([a-f0-9]{12})$/.test(data.libraryVersion) ||
    !Array.isArray(library) ||
    new Set(library.map((q) => q.id)).size !== library.length ||
    Object.keys(names).some((k) => !library.some((q) => q.difficulty === k))
  )
    throw Error();
  library.forEach(inspect);
  if (crypto.subtle)
    await Promise.all(
      library.map(async (q) => {
        const bytes = Uint8Array.of(q.rows, q.cols, ...q.regions, ...q.givens);
        const hash = new Uint8Array(
          await crypto.subtle.digest("SHA-256", bytes),
        );
        const id = Array.from(hash.slice(0, 6), (n) =>
          n.toString(16).padStart(2, "0"),
        ).join("");
        if (id !== q.id) throw Error("Forkert opgave-ID");
      }),
    );
  try {
    const stored = await new Promise<typeof state>((resolve, reject) => {
      const open = indexedDB.open("tectonic", 1);
      open.onupgradeneeded = () => open.result.createObjectStore("game");
      open.onerror = open.onblocked = reject;
      open.onsuccess = () => {
        db = open.result;
        const read = db.transaction("game").objectStore("game").get(1);
        read.onsuccess = () => resolve(read.result);
        read.onerror = reject;
      };
    });
    if (stored) state = stored;
  } catch {
    warning();
  }
  theme();
  document
    .querySelectorAll<HTMLButtonElement>("[data-loading]")
    .forEach((b) => (b.disabled = false));
  start(
    library.find((q) => q.id === state.current) ||
      pick(library.filter((q) => q.difficulty === "easy")),
  );
}
document
  .querySelectorAll<HTMLButtonElement>("main button:not(#update),#settings")
  .forEach((b) => {
    b.dataset.loading = "true";
    b.disabled = true;
  });
init().catch(() =>
  msg("Kan ikke åbne spillet. Kontrollér opgavepakken og genindlæs."),
);
async function cache() {
  const reg = await navigator.serviceWorker.register("./sw.js");
  function check() {
    el("update").hidden = !reg.active || !reg.waiting;
    if (reg.active && reg.waiting) {
      el("update").hidden = false;
      el("update").onclick = () => {
        if (pending || el("warning").textContent)
          return msg("Vent til spillet er gemt.");
        navigator.serviceWorker.oncontrollerchange = () => location.reload();
        reg.waiting?.postMessage("update");
      };
    }
    const installing = reg.installing;
    if (installing)
      installing.onstatechange = () => {
        if (installing.state === "redundant" && !reg.active) failed();
        check();
      };
  }
  check();
  reg.onupdatefound = check;
  const active = (await navigator.serviceWorker.ready).active!;
  if (!navigator.serviceWorker.controller) {
    await new Promise<void>((resolve) =>
      navigator.serviceWorker.addEventListener(
        "controllerchange",
        () => resolve(),
        { once: true },
      ),
    );
  }
  const channel = new MessageChannel();
  channel.port1.onmessage = (e) => {
    el("offline").textContent = e.data
      ? "✓ Offline klar"
      : "Offline ikke tilgængelig";
    channel.port1.close();
  };
  active.postMessage("ready", [channel.port2]);
}
function failed() {
  el("offline").textContent = "Offline ikke tilgængelig";
}
if (location.protocol === "file:")
  el("offline").textContent = "Lokal fil · offline";
else cache().catch(failed);
