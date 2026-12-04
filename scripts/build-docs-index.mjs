// Builds src/data/docs-index.json from a clone of the GitHub Wiki, for the Docs page search.
//   git clone https://github.com/ghibolariuandrei97-del/xmod.wiki.git ../xmod.wiki
//   WIKI_DIR=../xmod.wiki npm run docs-index
// The index holds page titles, a one-line summary and the headings (with GitHub's anchors), never whole pages.
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const dir = process.env.WIKI_DIR ?? "../xmod.wiki";
const out = new URL("../src/data/docs-index.json", import.meta.url);

// GitHub's heading anchors: lower case, drop punctuation except - and _, spaces -> -, repeated names get -1, -2 ...
function anchor(text, seen) {
  let a = text.toLowerCase().replace(/<[^>]+>/g, "").replace(/[^\p{L}\p{N}\s_-]/gu, "").trim().replace(/\s/g, "-");
  const n = seen.get(a) ?? 0; seen.set(a, n + 1);
  return n ? `${a}-${n}` : a;
}
const plain = (s) => s.replace(/\[\[([^\]|]+)\|?([^\]]*)\]\]/g, (_, a, b) => b || a).replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
  .replace(/\*\*|__|`|^>/g, "").replace(/\s+/g, " ").trim();

const pages = [];
for (const f of readdirSync(dir).filter((f) => f.endsWith(".md") && !f.startsWith("_")).sort()) {
  const md = readFileSync(join(dir, f), "utf8");
  const page = f.replace(/\.md$/, "");
  const lines = md.split("\n");
  let title = page.replace(/-/g, " ");
  const headings = []; const seen = new Map(); let inCode = false; let summary = ""; let sawH2 = false;
  for (const l of lines) {
    if (l.startsWith("```")) { inCode = !inCode; continue; }
    if (inCode) continue;
    const h = l.match(/^(#{1,3})\s+(.*)$/);
    if (h) {
      const text = plain(h[2]);
      if (h[1] === "#") { title = text; anchor(h[2].replace(/`/g, ""), seen); continue; }
      sawH2 = true; headings.push({ text, anchor: anchor(h[2].replace(/`/g, ""), seen), level: h[1].length });
      continue;
    }
    if (!summary && !sawH2 && l.trim() && !l.startsWith("|") && !l.startsWith("-") && !l.startsWith(">") && !l.startsWith("Pages:")) summary = plain(l);
  }
  if (summary.length > 220) summary = summary.slice(0, 217).replace(/\s\S*$/, "") + "…";
  // identifiers in inline code (function names, events, hook names, cvars): searchable keywords for this page
  const kw = new Set();
  for (const m of md.matchAll(/`([^`\n]{3,60})`/g)) {
    const id = m[1].match(/^[A-Za-z_][\w.:]*[\w]/);
    if (id && id[0].length >= 3) kw.add(id[0]);
  }
  pages.push({ page, title, summary, headings: headings.slice(0, 60), keywords: [...kw].slice(0, 400) });
}
writeFileSync(out, JSON.stringify(pages, null, 0) + "\n");
console.log(`docs index: ${pages.length} pages, ${pages.reduce((n, p) => n + p.headings.length, 0)} headings`);
