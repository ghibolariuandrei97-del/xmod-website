// Pre-renders every route to dist/<route>/index.html so each page is real HTML: fast first paint, SEO, no JS needed to read it.
// dist/404.html is what GitHub Pages serves for unknown paths.
import { readFileSync, writeFileSync, mkdirSync, rmSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const ssr = join(root, "dist-ssr", "entry-server.js");
const { render, paths } = await import(pathToFileURL(ssr).href);
const template = readFileSync(join(dist, "index.html"), "utf8");
const base = process.env.SITE_BASE ?? "/xmod-website/";

const urls = [];
for (const p of paths) {
  const { html, head } = render(p, base);
  const page = template
    .replace("<!--head-->", head)
    .replace('<div id="root"><!--app--></div>', `<div id="root" data-route="${p}">${html}</div>`);
  if (p === "/404") { writeFileSync(join(dist, "404.html"), page.replace(`data-route="/404"`, `data-route="/404-static"`)); continue; }
  const out = p === "/" ? join(dist, "index.html") : join(dist, p.slice(1), "index.html");
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, page);
  urls.push(p);
}

const site = "https://ghibolariuandrei97-del.github.io" + base.replace(/\/$/, "");
writeFileSync(join(dist, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  urls.map((u) => `  <url><loc>${site}${u === "/" ? "/" : u + "/"}</loc></url>`).join("\n") + "\n</urlset>\n");
writeFileSync(join(dist, "robots.txt"), `User-agent: *\nAllow: /\nSitemap: ${site}/sitemap.xml\n`);
writeFileSync(join(dist, ".nojekyll"), "");
if (existsSync(join(root, "dist-ssr"))) rmSync(join(root, "dist-ssr"), { recursive: true });
console.log(`prerendered ${urls.length} pages + 404.html, sitemap.xml, robots.txt`);
