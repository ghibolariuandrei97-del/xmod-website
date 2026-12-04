import { createContext, useContext, useEffect, useState, type AnchorHTMLAttributes, type MouseEvent, type ReactNode } from "react";

/** Site base path, e.g. "/xmod-website/" (from vite.config.ts). Always ends with "/". */
export const BASE = import.meta.env.BASE_URL.endsWith("/") ? import.meta.env.BASE_URL : import.meta.env.BASE_URL + "/";

/** "/features" -> "/xmod-website/features/". Hashes and query strings are kept. */
export function href(path: string): string {
  const m = path.match(/^([^#?]*)(.*)$/)!;
  let p = m[1].replace(/^\/+/, "");
  if (p && !p.endsWith("/")) p += "/";
  return BASE + p + m[2];
}

/** "/xmod-website/features/" -> "/features" */
export function routeOf(pathname: string): string {
  let p = pathname.startsWith(BASE) ? pathname.slice(BASE.length) : pathname.replace(/^\/+/, "");
  p = p.replace(/\/+$/, "").replace(/index\.html$/, "");
  return "/" + p;
}

const RouteCtx = createContext<{ path: string; go: (to: string) => void }>({ path: "/", go: () => {} });

export function RouterProvider({ initial, children }: { initial: string; children: ReactNode }) {
  const [path, setPath] = useState(initial);
  useEffect(() => {
    const onPop = () => setPath(routeOf(location.pathname));
    addEventListener("popstate", onPop);
    return () => removeEventListener("popstate", onPop);
  }, []);
  const go = (to: string) => {
    const url = href(to);
    const [, hash = ""] = url.split("#");
    history.pushState(null, "", url);
    setPath(routeOf(url.split(/[?#]/)[0]));
    requestAnimationFrame(() => {
      const el = hash ? document.getElementById(decodeURIComponent(hash)) : null;
      if (el) el.scrollIntoView();
      else scrollTo({ top: 0 });
    });
  };
  return <RouteCtx.Provider value={{ path, go }}>{children}</RouteCtx.Provider>;
}

export const useRoute = () => useContext(RouteCtx);

type LinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & { to: string };

/** Internal link: a normal <a href> (works without JS and for crawlers), navigates without reloading when JS runs. */
export function Link({ to, onClick, children, ...rest }: LinkProps) {
  const { go } = useRoute();
  const handle = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    go(to);
  };
  return <a href={href(to)} onClick={handle} {...rest}>{children}</a>;
}

/** External link (new tab, safe rel). */
export function Ext({ children, ...rest }: AnchorHTMLAttributes<HTMLAnchorElement>) {
  return <a target="_blank" rel="noopener noreferrer" {...rest}>{children}</a>;
}
