import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Ext } from "../router";
import { I } from "../components/Icons";
import { PageHead, Reveal } from "../components/Layout";
import { DOC_GROUPS } from "../data/docs";
import { WIKI, wiki } from "../data/site";
import index from "../data/docs-index.json";

interface Hit { page: string; title: string; heading?: string; anchor?: string; code?: boolean; score: number }

function search(q: string): Hit[] {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const hits: Hit[] = [];
  const score = (text: string) => {
    const t = text.toLowerCase(); let s = 0;
    for (const w of words) { const i = t.indexOf(w); if (i < 0) return 0; s += i === 0 ? 3 : /\W/.test(t[i - 1]) ? 2 : 1; }
    return s;
  };
  for (const p of index) {
    const ts = score(p.title + " " + p.page);
    if (ts) hits.push({ page: p.page, title: p.title, score: ts * 3 + 2 });
    else { const ss = score(p.summary); if (ss) hits.push({ page: p.page, title: p.title, score: ss }); }
    for (const h of p.headings) { const hs = score(h.text); if (hs) hits.push({ page: p.page, title: p.title, heading: h.text, anchor: h.anchor, score: hs * 2 }); }
    let k = 0;
    for (const kw of p.keywords) {
      const ks = score(kw);
      if (ks && k++ < 3) hits.push({ page: p.page, title: p.title, heading: kw, code: true, score: ks + (kw.toLowerCase() === q.toLowerCase().trim() ? 4 : 0) });
    }
  }
  return hits.sort((a, b) => b.score - a.score).slice(0, 12);
}

function mark(text: string, q: string): ReactNode {
  const words = q.trim().split(/\s+/).filter(Boolean).map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!words.length) return text;
  const parts = text.split(new RegExp(`(${words.join("|")})`, "gi"));
  return parts.map((p, i) => (i % 2 ? <mark key={i}>{p}</mark> : p));
}

export default function Docs() {
  const [q, setQ] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const hits = useMemo(() => search(q), [q]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "/" && document.activeElement?.tagName !== "INPUT") { e.preventDefault(); input.current?.focus(); }
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, []);
  const ico = (n: string) => { const C = (I as Record<string, typeof I.book>)[n] ?? I.book; return <C width={22} height={22} />; };

  return (
    <>
      <PageHead eyebrow="Documentation" title={<>Everything about xmod, <span className="grad">in one place.</span></>}>
        <p className="lead">The documentation is the <Ext href={WIKI}>xmod GitHub Wiki</Ext>: {index.length} pages written with the code. This portal
          organises it and searches every page title, section heading and API name.</p>
        <div className="search" role="search" style={{ marginTop: 30 }}>
          <I.search />
          <input ref={input} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search: timer, vault, TakeDamage…"
            aria-label="Search the documentation" aria-controls="doc-results" autoComplete="off" />
          {!q && <kbd className="hide-sm">/</kbd>}
          {q && (
            <div className="results" id="doc-results" role="list">
              {hits.length ? hits.map((h, i) => (
                <Ext key={i} role="listitem" href={wiki(h.page, h.anchor)}>
                  {h.code ? <code>{mark(h.heading!, q)}</code> : h.heading ? mark(h.heading, q) : mark(h.title, q)}
                  <small>{h.heading ? <>{h.code ? "mentioned in" : "in"} {h.title}</> : "page"} · wiki/{h.page}{h.anchor ? "#" + h.anchor : ""}</small>
                </Ext>
              )) : <div style={{ padding: "14px 18px" }} className="muted">No match. Try a shorter word, or browse the sections below.</div>}
            </div>
          )}
        </div>
      </PageHead>

      <section className="section" style={{ paddingTop: 64 }}>
        <div className="wrap docs-layout">
          <nav className="docs-side" aria-label="Documentation sections">
            <div className="lbl" style={{ marginTop: 0 }}>Sections</div>
            {DOC_GROUPS.map((g) => <a key={g.id} href={"#" + g.id}>{g.title}</a>)}
            <div className="lbl">Elsewhere</div>
            <Ext href={WIKI}>GitHub Wiki ↗</Ext>
            <Ext href={wiki("Function-Index")}>Function index ↗</Ext>
          </nav>
          <div>
            <div className="note blue" style={{ marginBottom: 44 }}>
              Links open the wiki on GitHub. AI assistants work best with the knowledge files shipped in every package:
              <code>xmod_skills.md</code>, <code>codex_skills.md</code>, <code>modcreator_skills.md</code>, <code>physics_skills.md</code>, <code>xmod_skills_bots.md</code>.
            </div>
            {DOC_GROUPS.map((g) => (
              <Reveal key={g.id} className="doc-group">
                <h2 id={g.id}><span className="ico" style={{ color: "var(--blue2)", display: "inline-flex" }}>{ico(g.icon)}</span>{g.title}</h2>
                <div className="doc-links">
                  {g.links.map((l) => (
                    <Ext key={l.page} className="doc-link" href={wiki(l.page)}>
                      <b>{l.title}<span>↗</span></b>
                      <small>{l.desc}</small>
                    </Ext>
                  ))}
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
