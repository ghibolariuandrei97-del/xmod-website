import { useEffect, useState } from "react";
import { BASE } from "./router";
import { GISCUS_REPO } from "./components/Giscus";

export interface Topic {
  n: number; title: string; url: string; created: string; updated: string; votes: number; answered: boolean; locked: boolean;
  excerpt: string; html?: string; author: { login: string; avatar: string } | null; category?: string; replies: number; last: { at: string; by: string | null } | null;
}
export interface Category { id: string; name: string; slug: string; description: string; isAnswerable: boolean }
export interface ForumData { ok: boolean; updated: string; enabled?: boolean; repoId?: string; categories?: Category[]; total?: number; topics?: Topic[]; error?: string }

export type ForumState = { status: "loading" } | { status: "ready"; data: ForumData; repoId?: string; categories: Category[] };

/** forum.json is written by the deploy workflow; giscus' public API is the fallback for the ids the widget needs. */
export function useForum(): ForumState {
  const [st, setSt] = useState<ForumState>({ status: "loading" });
  useEffect(() => {
    let alive = true;
    (async () => {
      let data: ForumData = { ok: false, updated: "", error: "not loaded" };
      try { const r = await fetch(`${BASE}forum.json`, { cache: "no-cache" }); if (r.ok) data = await r.json(); } catch { /* offline or dev */ }
      let repoId = data.repoId; let cats = data.categories ?? [];
      if (!repoId) {
        try {
          const r = await fetch(`https://giscus.app/api/discussions/categories?repo=${GISCUS_REPO}`);
          if (r.ok) { const j = await r.json(); repoId = j.repositoryId; cats = (j.categories ?? []).map((c: { id: string; name: string }) => ({ id: c.id, name: c.name, slug: c.name.toLowerCase().replace(/[^a-z0-9]+/g, "-"), description: "", isAnswerable: false })); }
        } catch { /* giscus not installed yet */ }
      }
      if (alive) setSt({ status: "ready", data, repoId, categories: cats });
    })();
    return () => { alive = false; };
  }, []);
  return st;
}

export function ago(iso: string): string {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return "just now";
  const u: [number, string][] = [[60, "minute"], [3600, "hour"], [86400, "day"], [2592000, "month"], [31536000, "year"]];
  let r = "";
  for (let i = u.length - 1; i >= 0; i--) if (s >= u[i][0]) { const n = Math.floor(s / u[i][0]); r = `${n} ${u[i][1]}${n > 1 ? "s" : ""} ago`; break; }
  return r;
}

export const CAT_STYLE: Record<string, string> = { "q-a": "green", general: "blue", "bugs-requests": "amber", "xmod-plugins-lua": "violet", "xmod-extensions-dll-so": "violet", news: "", ideas: "amber", "show-and-tell": "violet" };
/** slug the way GitHub makes it from a category name */
export const slugOf = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
