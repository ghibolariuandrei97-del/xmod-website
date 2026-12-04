// Pawn (AMX Mod X dialect) lexer. The escape character is ^ (AMXX default), as in "^n" and "^4".

export type TokType = "id" | "tag" | "num" | "str" | "chr" | "op" | "pp" | "eof";
export interface Tok { t: TokType; v: string; line: number; float?: boolean; pre?: string[]; ws?: boolean }

const OPS = [">>>=", "<<=", ">>=", ">>>", "...", "==", "!=", "<=", ">=", "&&", "||", "++", "--", "+=", "-=", "*=", "/=", "%=", "&=", "|=", "^=", "<<", ">>", "..",
  "+", "-", "*", "/", "%", "&", "|", "^", "~", "!", "=", "<", ">", "?", ":", ";", ",", ".", "(", ")", "[", "]", "{", "}"];

/** Decodes a Pawn string body (between quotes) into the real characters. */
function unescape(s: string): string {
  let out = "";
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (c !== "^" || i + 1 >= s.length) { out += c; continue; }
    const n = s[++i];
    if (n === "n") out += "\n";
    else if (n === "t") out += "\t";
    else if (n === "r") out += "\r";
    else if (n === "\"" || n === "'" || n === "^" || n === "\\") out += n;
    else if (n === "x") { const m = s.slice(i + 1).match(/^[0-9a-fA-F]{1,2}/); if (m) { out += String.fromCharCode(parseInt(m[0], 16)); i += m[0].length; } if (s[i + 1] === ";") i++; }
    else if (/\d/.test(n)) { const m = s.slice(i).match(/^\d{1,3}/)!; out += String.fromCharCode(parseInt(m[0], 10)); i += m[0].length - 1; if (s[i + 1] === ";") i++; }
    else out += n;
  }
  return out;
}

export function lex(src: string): Tok[] {
  const toks: Tok[] = [];
  let i = 0, line = 1, pre: string[] = [], ws = true, lineStart = true;
  const push = (t: TokType, v: string, extra: Partial<Tok> = {}) => { toks.push({ t, v, line, pre: pre.length ? pre : undefined, ws, ...extra }); pre = []; ws = false; lineStart = false; };
  while (i < src.length) {
    const c = src[i];
    if (c === "\n") { line++; i++; ws = true; lineStart = true; continue; }
    if (c === " " || c === "\t" || c === "\r" || c === "\f" || c === "\v" || c === "﻿") { i++; ws = true; continue; }
    if (c === "/" && src[i + 1] === "/") { const e = src.indexOf("\n", i); const txt = src.slice(i + 2, e < 0 ? src.length : e); pre.push(txt.trimEnd()); i = e < 0 ? src.length : e; continue; }
    if (c === "/" && src[i + 1] === "*") {
      const e = src.indexOf("*/", i + 2); const txt = src.slice(i + 2, e < 0 ? src.length : e);
      for (const ch of txt) if (ch === "\n") line++;
      pre.push(...txt.split("\n").map((l) => l.replace(/^\s*\*? ?/, "").trimEnd()).filter((l, k, a) => l || (k > 0 && k < a.length - 1)));
      i = e < 0 ? src.length : e + 2; ws = true; continue;
    }
    if (c === "#" && lineStart) {
      let e = i, txt = "";
      for (;;) {
        let nl = src.indexOf("\n", e); if (nl < 0) nl = src.length;
        const part = src.slice(e, nl);
        if (part.trimEnd().endsWith("\\")) { txt += part.trimEnd().slice(0, -1) + " "; e = nl + 1; line++; continue; }
        txt += part; e = nl; break;
      }
      // strip trailing comments from the directive
      const cm = txt.match(/^(.*?)(\/\/.*|\/\*.*?\*\/\s*)$/);
      if (cm && !/"[^"]*\/\/[^"]*"/.test(txt)) { txt = cm[1]; pre.push(cm[2].replace(/^\/\/|^\/\*|\*\/\s*$/g, "").trim()); }
      push("pp", txt.trim()); i = e; continue;
    }
    if (c === "\"" || (c === "!" && src[i + 1] === "\"")) {
      let j = c === "!" ? i + 2 : i + 1, body = "";
      while (j < src.length && src[j] !== "\"" && src[j] !== "\n") { if (src[j] === "^" && j + 1 < src.length) { body += src[j] + src[j + 1]; j += 2; continue; } body += src[j++]; }
      push("str", unescape(body)); i = j + 1;
      // adjacent literals: "a" "b" (and "a" ... "b") concatenate
      continue;
    }
    if (c === "'") {
      let j = i + 1, body = "";
      while (j < src.length && src[j] !== "'" && src[j] !== "\n") { if (src[j] === "^") { body += src[j] + src[j + 1]; j += 2; continue; } body += src[j++]; }
      push("chr", unescape(body)); i = j + 1; continue;
    }
    if (/[0-9]/.test(c) || (c === "." && /[0-9]/.test(src[i + 1] ?? ""))) {
      const m = src.slice(i).match(/^(0x[0-9a-fA-F_]+|0b[01_]+|[0-9][0-9_]*\.(?!\.)[0-9_]*(?:e[-+]?\d+)?|\.[0-9]+(?:e[-+]?\d+)?|[0-9][0-9_]*(?:e[-+]?\d+)?)/i)!;
      const raw = m[0].replace(/_/g, "");
      const isFloat = /^[0-9.]+(e[-+]?\d+)?$/i.test(raw) && /[.e]/i.test(raw) && !/^0x/i.test(raw);
      push("num", raw.endsWith(".") ? raw + "0" : raw.startsWith(".") ? "0" + raw : raw, { float: isFloat });
      i += m[0].length; continue;
    }
    if (/[A-Za-z_@]/.test(c)) {
      const m = src.slice(i).match(/^[A-Za-z_@][A-Za-z0-9_@]*/)!;
      i += m[0].length;
      if (src[i] === ":" && src[i + 1] !== ":") { push("tag", m[0]); i++; continue; }
      push("id", m[0]); continue;
    }
    const op = OPS.find((o) => src.startsWith(o, i));
    if (op) { push("op", op); i += op.length; continue; }
    push("op", c); i++;
  }
  toks.push({ t: "eof", v: "", line, pre: pre.length ? pre : undefined });
  // join adjacent string literals ("a" "b")
  const out: Tok[] = [];
  for (const t of toks) {
    const last = out[out.length - 1];
    if (t.t === "str" && last?.t === "str") { last.v += t.v; continue; }
    out.push(t);
  }
  return out;
}
