import { useState, type ReactNode } from "react";

// A tiny Lua / ini / shell highlighter: enough for the snippets on this site, no dependency.
const LUA_KW = new Set("and break do else elseif end false for function goto if in local nil not or repeat return then true until while".split(" "));
const LUA_BUILTIN = new Set("xmod x nx draw draw3d view ent input sound fx storage ui require print pairs ipairs type tostring tonumber math string table".split(" "));

type Tok = [string, string]; // [class, text]

function lexLua(src: string): Tok[] {
  const out: Tok[] = [];
  const re = /(--\[\[[\s\S]*?\]\]|--[^\n]*)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'|\[\[[\s\S]*?\]\])|(\b0x[0-9a-fA-F]+\b|\b\d+(?:\.\d+)?\b)|([A-Za-z_][A-Za-z0-9_]*)|(\s+)|([^\sA-Za-z0-9_"'\-]+|-)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(src))) {
    if (m[1]) out.push(["c", m[1]]);
    else if (m[2]) out.push(["s", m[2]]);
    else if (m[3]) out.push(["n", m[3]]);
    else if (m[4]) {
      const w = m[4];
      const next = src.slice(re.lastIndex).match(/^\s*\(/);
      if (LUA_KW.has(w)) out.push(["k", w]);
      else if (LUA_BUILTIN.has(w)) out.push(["g", w]);
      else if (next) out.push(["f", w]);
      else out.push(["", w]);
    } else if (m[5]) out.push(["", m[5]]);
    else out.push(["o", m[6]]);
  }
  return out;
}

function lexIni(src: string): Tok[] {
  return src.split(/(\n)/).flatMap((l): Tok[] => {
    if (l === "\n") return [["", l]];
    const c = l.match(/^(\s*)([;#].*)$/); if (c) return [["", c[1]], ["c", c[2]]];
    const h = l.match(/^(\s*)(\[.*\])(.*)$/); if (h) return [["", h[1]], ["k", h[2]], ["", h[3]]];
    const kv = l.match(/^([^=;]+)(=)(.*)$/); if (kv) return [["f", kv[1]], ["o", kv[2]], ["s", kv[3]]];
    const i = l.indexOf(" ;"); if (i > 0) return [["", l.slice(0, i)], ["c", l.slice(i)]];
    return [["", l]];
  });
}

function lexSh(src: string): Tok[] {
  return src.split(/(\n)/).flatMap((l): Tok[] => {
    if (l === "\n") return [["", l]];
    if (l.startsWith("#")) return [["c", l]];
    const p = l.match(/^(\$|>) (.*)$/); if (p) return [["b", p[1] + " "], ["", p[2]]];
    const a = l.match(/^(\S+)(\s+)(.*)$/); if (a) return [["f", a[1]], ["", a[2]], ["o", a[3]]];
    return [["", l]];
  });
}

export function highlight(code: string, lang: string): ReactNode[] {
  const toks = lang === "lua" ? lexLua(code) : lang === "ini" ? lexIni(code) : lang === "sh" ? lexSh(code) : [["", code] as Tok];
  return toks.map(([c, t], i) => (c ? <span key={i} className={"tk-" + c}>{t}</span> : t));
}

export function CopyButton({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(text); }
    catch {
      const ta = document.createElement("textarea"); ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); } catch { /* nothing else to try */ } ta.remove();
    }
    setDone(true); setTimeout(() => setDone(false), 1600);
  };
  return <button type="button" className={"copy" + (done ? " done" : "")} onClick={copy} aria-label="Copy code">{done ? "Copied" : "Copy"}</button>;
}

interface CodeProps { code: string; lang?: "lua" | "ini" | "sh" | "text"; title?: string; glow?: boolean; lines?: boolean; className?: string }

export function Code({ code, lang = "lua", title, glow, lines, className }: CodeProps) {
  const src = code.replace(/^\n+|\s+$/g, "");
  const body = highlight(src, lang);
  return (
    <div className={"window" + (glow ? " glow" : "") + (className ? " " + className : "")}>
      <div className="win-bar">
        <span className="dot" /><span className="dot" /><span className="dot" />
        {title && <span className="title">{title}</span>}
        <span className="sp" />
        <CopyButton text={src} />
      </div>
      <pre className="code" tabIndex={0}>
        {lines ? src.split("\n").map((l, i) => <div key={i}><span className="ln">{i + 1}</span>{highlight(l, lang)}</div>) : <code style={{ all: "unset" }}>{body}</code>}
      </pre>
    </div>
  );
}

/** Several snippets in one window, switched by tabs. */
export function CodeTabs({ tabs, glow }: { tabs: { label: string; code: string; lang?: "lua" | "ini" | "sh" | "text" }[]; glow?: boolean }) {
  const [i, setI] = useState(0);
  const t = tabs[i];
  const src = t.code.replace(/^\n+|\s+$/g, "");
  return (
    <div className={"window" + (glow ? " glow" : "")}>
      <div className="win-bar" style={{ paddingBottom: 0, borderBottom: 0 }}>
        <span className="dot" /><span className="dot" /><span className="dot" /><span className="sp" /><CopyButton text={src} />
      </div>
      <div className="tabs" role="tablist">
        {tabs.map((tb, k) => (
          <button key={tb.label} role="tab" aria-selected={k === i} onClick={() => setI(k)}>{tb.label}</button>
        ))}
      </div>
      <pre className="code" tabIndex={0} role="tabpanel"><code style={{ all: "unset" }}>{highlight(src, t.lang ?? "lua")}</code></pre>
    </div>
  );
}
