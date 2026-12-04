import { useEffect, useRef } from "react";

// Embeds a GitHub Discussions thread with giscus (https://giscus.app). Posting needs a GitHub login; reading does not.
export interface GiscusProps {
  repoId: string;
  categoryId?: string;
  category?: string;
  mapping: "number" | "specific";
  term: string;
  inputTop?: boolean;
}

export const GISCUS_REPO = "ghibolariuandrei97-del/xmod";

export function Giscus({ repoId, categoryId, category, mapping, term, inputTop }: GiscusProps) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    el.innerHTML = "";
    const s = document.createElement("script");
    s.src = "https://giscus.app/client.js";
    s.async = true;
    s.crossOrigin = "anonymous";
    const attrs: Record<string, string> = {
      "data-repo": GISCUS_REPO,
      "data-repo-id": repoId,
      "data-mapping": mapping,
      "data-term": term,
      "data-strict": "1",
      "data-reactions-enabled": "1",
      "data-emit-metadata": "0",
      "data-input-position": inputTop ? "top" : "bottom",
      "data-theme": "transparent_dark",
      "data-lang": "en",
      "data-loading": "lazy",
    };
    if (categoryId) attrs["data-category-id"] = categoryId;
    if (category) attrs["data-category"] = category;
    for (const [k, v] of Object.entries(attrs)) s.setAttribute(k, v);
    el.appendChild(s);
    return () => { el.innerHTML = ""; };
  }, [repoId, categoryId, category, mapping, term, inputTop]);
  return <div ref={box} className="giscus-box" />;
}
