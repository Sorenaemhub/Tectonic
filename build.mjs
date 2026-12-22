import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
const files = readdirSync("dist", { recursive: true, withFileTypes: true })
  .filter((x) => x.isFile())
  .map((x) => x.parentPath.slice(5) + "/" + x.name)
  .map((x) => "./" + x.replace(/^\//, ""))
  .sort();
const hash = createHash("sha256");
for (const x of files) hash.update(x).update(readFileSync("dist/" + x));
const sw = readFileSync("worker.js", "utf8");
writeFileSync(
  "dist/sw.js",
  "const files=" +
    JSON.stringify(files) +
    ',version="' +
    hash.update(sw).digest("hex") +
    '";\n' +
    sw,
);
// A file:// copy includes its own library and needs no server or service worker.
const read = (x) => readFileSync("dist/" + x, "utf8");
const standalone = read("index.html")
  .replace(/<link rel="manifest"[^>]+>/, "")
  .replaceAll(
    "./192.png",
    "data:image/png;base64," + readFileSync("dist/192.png").toString("base64"),
  )
  .replace(
    /<link rel="stylesheet"[^>]+href="([^"]+)">/,
    (_, x) => "<style>" + read(x) + "</style>",
  )
  .replace(
    /<script [^>]+src="([^"]+)"><\/script>/,
    (_, x) =>
      '<script id="library" type="application/json">' +
      read("puzzles/library.json").replaceAll("<", "\\u003c") +
      '</script><script type="module">' +
      read(x) +
      "</script>",
  );
writeFileSync("Tectonic.html", standalone);
