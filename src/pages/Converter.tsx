import { useEffect, useRef, useState } from "react";
import { Ext } from "../router";
import { I } from "../components/Icons";
import { CopyButton, highlight } from "../components/Code";
import { PageHead, Reveal } from "../components/Layout";
import { wiki } from "../data/site";
import { EXAMPLES } from "../converter/examples";
import type { Result } from "../converter/emit";

type ConvertFn = (src: string) => Result;

export default function Converter() {
  const names = Object.keys(EXAMPLES);
  const [src, setSrc] = useState(EXAMPLES[names[0]]);
  const [res, setRes] = useState<Result | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [fname, setFname] = useState("plugin");
  const conv = useRef<ConvertFn | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  // the converter is loaded only on this page, and only in the browser
  useEffect(() => {
    let alive = true;
    import("../converter/emit").then((m) => { if (!alive) return; conv.current = m.convert; run(src); });
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { const t = setTimeout(() => run(src), 250); return () => clearTimeout(t); }, [src]);

  function run(code: string) {
    if (!conv.current) return;
    try { setRes(conv.current(code)); setErr(null); }
    catch (e) { setErr(e instanceof Error ? e.message : String(e)); }
  }

  function openFile(f: File | undefined) {
    if (!f) return;
    const r = new FileReader();
    r.onload = () => { setSrc(String(r.result)); setFname(f.name.replace(/\.(sma|inc|txt)$/i, "")); };
    r.readAsText(f, "windows-1252");
  }

  function download() {
    if (!res) return;
    const url = URL.createObjectURL(new Blob([res.lua], { type: "text/plain" }));
    const a = document.createElement("a"); a.href = url; a.download = fname + ".lua"; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  const todos = res?.notes.filter((n) => n.level === "todo") ?? [];
  const infos = res?.notes.filter((n) => n.level === "info") ?? [];

  return (
    <>
      <PageHead eyebrow="Tool" title={<>Pawn <span className="grad">→</span> Lua converter</>}>
        <p className="lead">Paste an AMX Mod X plugin (<code>.sma</code>) and get a starting point in xmod Lua. It runs entirely in your browser —
          nothing is uploaded. The API mapping follows the wiki's <Ext href={wiki("Porting-from-AMXX")}>porting guide</Ext>.</p>
      </PageHead>

      <section className="section" style={{ paddingTop: 40 }}>
        <div className="wrap">
          <div className="conv-bar">
            <label className="conv-select">
              <span className="muted">Example</span>
              <select onChange={(e) => { if (e.target.value) { setSrc(EXAMPLES[e.target.value]); setFname(e.target.value.toLowerCase().replace(/\W+/g, "_")); } }} defaultValue={names[0]}>
                {names.map((n) => <option key={n}>{n}</option>)}
              </select>
            </label>
            <button className="btn sm" onClick={() => fileInput.current?.click()}><I.box width={15} /> Open .sma</button>
            <input ref={fileInput} type="file" accept=".sma,.inc,.txt" hidden onChange={(e) => openFile(e.target.files?.[0])} />
            <button className="btn sm" onClick={() => setSrc("")}>Clear</button>
            <span className="sp" />
            {res && <span className="conv-stats"><b>{res.stats.functions}</b> functions · <b>{res.stats.mapped}</b> API calls mapped · <b className={todos.length ? "warn" : "ok"}>{todos.length}</b> to review</span>}
          </div>

          <div className="conv-grid">
            <div className="window">
              <div className="win-bar"><span className="dot" /><span className="dot" /><span className="dot" /><span className="title">{fname}.sma — Pawn</span></div>
              <textarea className="conv-in" value={src} onChange={(e) => setSrc(e.target.value)} spellCheck={false} aria-label="Pawn source code"
                placeholder="Paste your AMX Mod X plugin here…" />
            </div>
            <div className="window glow">
              <div className="win-bar">
                <span className="dot" /><span className="dot" /><span className="dot" /><span className="title">{fname}.lua — xmod</span><span className="sp" />
                {res && <CopyButton text={res.lua} />}
                <button className="copy" onClick={download} disabled={!res}>Download</button>
              </div>
              <pre className="code conv-out" tabIndex={0} aria-label="Converted Lua code" aria-live="polite">
                {err ? <span className="tk-b">Converter error: {err}</span> : res ? <code style={{ all: "unset" }}>{highlight(res.lua, "lua")}</code> : <span className="muted">Loading the converter…</span>}
              </pre>
            </div>
          </div>

          {res && (todos.length > 0 || infos.length > 0) && (
            <div className="conv-notes">
              {todos.length > 0 && <h3><span className="tag amber">Review</span> {todos.length} place{todos.length > 1 ? "s" : ""} to check by hand</h3>}
              <ul>
                {todos.map((n, i) => <li key={"t" + i}><code>line {n.line}</code> {n.text}</li>)}
                {infos.map((n, i) => <li key={"i" + i} className="muted"><code>line {n.line}</code> {n.text}</li>)}
              </ul>
            </div>
          )}

          <div className="grid g3" style={{ marginTop: 48 }}>
            <Reveal className="card"><div className="ico"><I.check /></div><h3>What it converts</h3>
              <p>The language (variables, arrays from 0, loops, switch, strings, booleans, macros) and the common AMXX API: commands, cvars, events,
                Ham and ReAPI hooks, tasks, messages, HUD, players, nVault, files, <code>%L</code> texts.</p></Reveal>
            <Reveal className="card" delay={60}><div className="ico"><I.shield /></div><h3>What it can't</h3>
              <p>Menus, <code>&amp;</code> parameters, <code>#include</code> files, natives between plugins and anything without an xmod equivalent are marked
                <code>TODO</code> instead of guessed. Read every TODO.</p></Reveal>
            <Reveal className="card" delay={120}><div className="ico"><I.terminal /></div><h3>Then test it</h3>
              <p>Put the file in <code>addons/xmod/plugins/</code>, run <code>xmod check</code>, then <code>xmod reload</code>. Tested on all 26 official AMX Mod X
                plugins: every one converts to valid Lua 5.4.</p></Reveal>
          </div>
        </div>
      </section>
    </>
  );
}
