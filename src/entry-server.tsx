import { renderToString } from "react-dom/server";
import App from "./App";
import { ROUTES, NOT_FOUND, SITE_URL, SITE_NAME, findRoute } from "./routes";

export const paths = [...ROUTES.map((r) => r.path), NOT_FOUND.path];

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

/** Pre-renders one route to HTML (used by scripts/prerender.mjs at build time). */
export function render(path: string, base: string) {
  const route = findRoute(path);
  const html = renderToString(<App path={path} />);
  const url = SITE_URL + (path === "/" ? "/" : path + "/");
  const head = [
    `<title>${esc(route.title)}</title>`,
    `<meta name="description" content="${esc(route.description)}" />`,
    path === "/404" ? `<meta name="robots" content="noindex" />` : `<link rel="canonical" href="${url}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="${SITE_NAME}" />`,
    `<meta property="og:title" content="${esc(route.title)}" />`,
    `<meta property="og:description" content="${esc(route.description)}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${SITE_URL}/og.png" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    path === "/" ? `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@type": "SoftwareApplication", name: "xmod",
      applicationCategory: "DeveloperApplication", operatingSystem: "Windows, Linux", url: SITE_URL + "/", codeRepository: "https://github.com/ghibolariuandrei97-del/xmod",
      description: route.description, offers: { "@type": "Offer", price: "0", priceCurrency: "USD" } })}</script>` : "",
  ].filter(Boolean).join("\n    ");
  void base;
  return { html, head };
}
