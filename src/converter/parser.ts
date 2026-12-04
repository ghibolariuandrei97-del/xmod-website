// Pawn parser: builds a small AST of the parts AMX Mod X plugins use.
import { lex, type Tok } from "./lexer";

export type Expr =
  | { k: "num"; v: string; float: boolean }
  | { k: "str"; v: string }
  | { k: "chr"; v: string }
  | { k: "id"; name: string; tag?: string }
  | { k: "bin"; op: string; l: Expr; r: Expr }
  | { k: "un"; op: string; e: Expr }
  | { k: "pre" | "post"; op: string; e: Expr }
  | { k: "assign"; op: string; l: Expr; r: Expr }
  | { k: "tern"; c: Expr; a: Expr; b: Expr }
  | { k: "call"; fn: string; args: (Expr | null)[]; line: number }
  | { k: "idx"; e: Expr; i: Expr }
  | { k: "sizeof"; e: Expr }
  | { k: "arr"; items: Expr[]; fill?: boolean }
  | { k: "tagged"; tag: string; e: Expr }
  | { k: "hole" }
  | { k: "named"; name: string; e: Expr };

export interface Decl { name: string; tag?: string; dims: (Expr | null)[]; init?: Expr; line: number }
export interface Param { name: string; tag?: string; ref: boolean; arr: number; def?: Expr; rest?: boolean; isConst?: boolean }

export type Stmt =
  | { k: "block"; body: Stmt[]; pre?: string[]; inline?: boolean }
  | { k: "var"; decls: Decl[]; storage: string; pre?: string[] }
  | { k: "if"; c: Expr; then: Stmt; else?: Stmt; pre?: string[] }
  | { k: "while"; c: Expr; body: Stmt; pre?: string[] }
  | { k: "do"; body: Stmt; c: Expr; pre?: string[] }
  | { k: "for"; init?: Stmt; c?: Expr; step: Expr[]; body: Stmt; pre?: string[] }
  | { k: "switch"; e: Expr; cases: { vals: (Expr | { lo: Expr; hi: Expr })[]; body: Stmt }[]; def?: Stmt; pre?: string[] }
  | { k: "return"; e?: Expr; pre?: string[]; line: number }
  | { k: "break" | "continue"; pre?: string[] }
  | { k: "expr"; e: Expr; pre?: string[]; line: number }
  | { k: "pp"; text: string; pre?: string[] }
  | { k: "empty"; pre?: string[] }
  | { k: "bad"; text: string; pre?: string[]; line: number };

export type Item =
  | { k: "pp"; text: string; pre?: string[]; line: number }
  | { k: "var"; decls: Decl[]; storage: string; pre?: string[] }
  | { k: "enum"; name?: string; incr?: { op: string; v: Expr }; items: { name: string; size?: Expr; v?: Expr; tag?: string }[]; pre?: string[] }
  | { k: "func"; name: string; tag?: string; params: Param[]; body: Stmt[]; kw: string[]; pre?: string[]; line: number }
  | { k: "skip"; text: string; pre?: string[]; line: number };

export class ParseError extends Error { constructor(msg: string, public line: number) { super(msg); } }

const ASSIGN = new Set(["=", "+=", "-=", "*=", "/=", "%=", "&=", "|=", "^=", "<<=", ">>=", ">>>="]);
const BIN: [string[], number][] = [
  [["||"], 1], [["&&"], 2], [["|"], 3], [["^"], 4], [["&"], 5], [["==", "!="], 6], [["<", "<=", ">", ">="], 7],
  [["<<", ">>", ">>>"], 8], [["+", "-"], 9], [["*", "/", "%"], 10],
];
const PREC = new Map<string, number>(); for (const [ops, p] of BIN) for (const o of ops) PREC.set(o, p);

export class Parser {
  toks: Tok[]; p = 0; ternary = 0;
  constructor(src: string) { this.toks = lex(src); }
  get cur() { return this.toks[this.p]; }
  peek(n = 1) { return this.toks[Math.min(this.p + n, this.toks.length - 1)]; }
  next() { return this.toks[this.p++]; }
  is(v: string, t?: string) { const c = this.cur; return c.v === v && (!t || c.t === t) && (c.t === "op" || c.t === "id"); }
  eat(v: string) { if (this.is(v)) { this.p++; return true; } return false; }
  expect(v: string) { if (!this.eat(v)) throw new ParseError(`expected "${v}" but found "${this.cur.v || this.cur.t}"`, this.cur.line); }
  takePre() { const t = this.cur; const pre = t.pre; t.pre = undefined; return pre; }

  // ---------- top level ----------
  program(): Item[] {
    const items: Item[] = [];
    while ((this.cur.t as string) !== "eof") {
      const start = this.p;
      try { const it = this.item(); if (it) items.push(it); }
      catch (e) {
        if (!(e instanceof ParseError)) throw e;
        // recover: skip to the next top-level ; or } and keep going
        this.p = start; const line = this.cur.line; let depth = 0; const parts: string[] = [];
        while ((this.cur.t as string) !== "eof") {
          const t = this.next(); parts.push(t.t === "str" ? JSON.stringify(t.v) : t.v);
          if (t.v === "{" && t.t === "op") depth++;
          if (t.v === "}" && t.t === "op") { depth--; if (depth <= 0) break; }
          if (t.v === ";" && t.t === "op" && depth === 0) break;
        }
        items.push({ k: "skip", text: `could not convert (${e.message}): ${parts.join(" ").slice(0, 160)}`, line });
      }
    }
    return items;
  }

  item(): Item | null {
    const pre = this.takePre();
    const t = this.cur;
    if (t.t === "pp") { this.p++; return { k: "pp", text: t.v, pre, line: t.line }; }
    if (this.is(";")) { this.p++; return null; }
    if (t.t === "id" && (t.v === "new" || t.v === "static" || t.v === "const") && !this.looksLikeFunc()) {
      this.p++; if (t.v === "static" && this.is("const")) this.p++;
      if (t.v === "new" && this.is("const")) this.p++;
      const decls = this.declList(); this.eat(";");
      return { k: "var", decls, storage: t.v, pre };
    }
    if (t.t === "id" && t.v === "enum") return this.enumDecl(pre);
    if (t.t === "id" && t.v === "public" && !this.looksLikeFunc()) {
      // public variables (xvars): public g_x; public Trie:g_y
      this.p++; const decls = this.declList(); this.eat(";");
      return { k: "var", decls, storage: "new", pre };
    }
    if (t.t === "id" && (t.v === "forward" || t.v === "native")) {
      const line = t.line; const parts: string[] = [];
      while (this.cur.t !== "eof" && !this.is(";")) parts.push(this.next().v);
      this.eat(";");
      return { k: "skip", text: parts.join(" "), pre, line };
    }
    return this.func(pre);
  }

  looksLikeFunc() {
    // static/new followed by name(...) {  → function (static functions)
    let i = this.p + 1;
    while (this.toks[i]?.t === "id" && ["const", "stock", "static"].includes(this.toks[i].v)) i++;
    if (this.toks[i]?.t === "tag") i++;
    return this.toks[i]?.t === "id" && this.toks[i + 1]?.v === "(";
  }

  enumDecl(pre?: string[]): Item {
    this.expect("enum");
    let name: string | undefined; let incr: { op: string; v: Expr } | undefined;
    if (this.cur.t === "tag") { name = this.next().v; }
    if (this.cur.t === "id" && this.cur.v !== "{") name = this.next().v;
    if (this.eat("(")) { const op = this.next().v; incr = { op, v: this.expr() }; this.expect(")"); }
    if (this.cur.t === "id" && !this.is("{")) name = this.next().v;
    this.expect("{");
    const items: { name: string; size?: Expr; v?: Expr; tag?: string }[] = [];
    while (!this.is("}")) {
      this.takePre();
      let tag: string | undefined; if (this.cur.t === "tag") tag = this.next().v;
      const n = this.next(); if (n.t !== "id") throw new ParseError("bad enum item", n.line);
      const it: { name: string; size?: Expr; v?: Expr; tag?: string } = { name: n.v, tag };
      if (this.eat("[")) { it.size = this.is("]") ? undefined : this.expr(); this.expect("]"); }
      if (this.eat("=")) it.v = this.cond();
      items.push(it);
      if (!this.eat(",")) break;
    }
    this.expect("}"); this.eat(";");
    return { k: "enum", name, incr, items, pre };
  }

  func(pre?: string[]): Item {
    const kw: string[] = [];
    while (this.cur.t === "id" && ["public", "stock", "static", "forward"].includes(this.cur.v)) kw.push(this.next().v);
    let tag: string | undefined; if (this.cur.t === "tag") tag = this.next().v;
    const nameTok = this.next();
    if (nameTok.t !== "id") throw new ParseError(`unexpected "${nameTok.v}"`, nameTok.line);
    this.expect("(");
    const params: Param[] = [];
    while (!this.is(")")) {
      if (this.eat("...")) { params.push({ name: "...", ref: false, arr: 0, rest: true }); break; }
      const prm: Param = { name: "", ref: false, arr: 0 };
      if (this.eat("const")) prm.isConst = true;
      if (this.cur.t === "tag") prm.tag = this.next().v;
      if (this.eat("&")) prm.ref = true;
      if (this.cur.t === "tag") prm.tag = this.next().v;
      if (this.eat("...")) { params.push({ ...prm, name: "...", rest: true }); break; }
      const n = this.next(); if (n.t !== "id") throw new ParseError(`bad parameter "${n.v}"`, n.line);
      prm.name = n.v;
      while (this.eat("[")) { while (!this.is("]")) this.next(); this.expect("]"); prm.arr++; }
      if (this.eat("=")) prm.def = this.cond();
      params.push(prm);
      if (!this.eat(",")) break;
    }
    this.expect(")");
    if (this.eat(";")) return { k: "skip", text: `${nameTok.v}(...) prototype`, pre, line: nameTok.line };
    const body = this.is("{") ? this.block().body : [this.stmt()];   // Pawn allows a single statement as the body
    return { k: "func", name: nameTok.v, tag, params, body, kw, pre, line: nameTok.line };
  }

  // ---------- declarations ----------
  declList(): Decl[] {
    const decls: Decl[] = [];
    do {
      const line = this.cur.line;
      let tag: string | undefined; if (this.cur.t === "tag") tag = this.next().v;
      const n = this.next(); if (n.t !== "id") throw new ParseError(`expected a variable name, found "${n.v}"`, n.line);
      const d: Decl = { name: n.v, tag, dims: [], line };
      while (this.eat("[")) { d.dims.push(this.is("]") ? null : this.expr()); this.eat("char"); this.expect("]"); }
      if (this.eat("=")) d.init = this.initializer();
      decls.push(d);
    } while (this.eat(","));
    return decls;
  }

  initializer(): Expr {
    if (this.eat("{")) {
      const items: Expr[] = [];
      let fill = false;
      while (!this.is("}")) {
        if (this.is("...")) { this.next(); fill = true; break; }
        items.push(this.initializer());
        if (!this.eat(",")) break;
      }
      this.expect("}");
      return { k: "arr", items, fill };
    }
    return this.assign();
  }

  // ---------- statements ----------
  block(): { k: "block"; body: Stmt[] } {
    this.expect("{");
    const body: Stmt[] = [];
    while (!this.is("}")) {
      if (this.cur.t === "eof") throw new ParseError("missing }", this.cur.line);
      const start = this.p;
      try { body.push(this.stmt()); }
      catch (e) {
        if (!(e instanceof ParseError)) throw e;
        // skip this statement: up to the next ; or the end of the line, keeping { } balanced
        this.p = start; const line = this.cur.line; const parts: string[] = []; let depth = 0;
        while ((this.cur.t as string) !== "eof") {
          if (depth === 0 && this.is("}")) break;
          const t = this.next(); parts.push(t.t === "str" ? JSON.stringify(t.v) : t.v);
          if (t.t === "op" && t.v === "{") depth++;
          if (t.t === "op" && t.v === "}") depth--;
          if (depth <= 0 && ((t.t === "op" && t.v === ";") || this.cur.line !== line)) break;
        }
        body.push({ k: "bad", text: `could not convert line ${line} (${e.message}): ${parts.join(" ").slice(0, 120)}`, line });
      }
    }
    const endPre = this.takePre(); this.expect("}");
    if (endPre) body.push({ k: "empty", pre: endPre });
    return { k: "block", body };
  }

  stmt(): Stmt {
    const pre = this.takePre();
    const t = this.cur, line = t.line;
    if (t.t === "pp") { this.p++; return { k: "pp", text: t.v, pre }; }
    if (t.t === "op" && t.v === "{") { const b = this.block(); return { ...b, pre }; }
    if (t.t === "op" && t.v === ";") { this.p++; return { k: "empty", pre }; }
    if (t.t === "id") {
      switch (t.v) {
        case "new": case "static": case "decl": {
          this.p++; if (this.is("const")) this.p++;
          const decls = this.declList(); this.eat(";"); return { k: "var", decls, storage: t.v, pre };
        }
        case "const": {
          if (this.peek().t === "id" || this.peek().t === "tag") { this.p++; const decls = this.declList(); this.eat(";"); return { k: "var", decls, storage: "const", pre }; }
          break;
        }
        case "if": {
          this.p++; this.expect("("); const c = this.expr(); this.expect(")");
          const then = this.stmt();
          const elsePre = this.cur.pre;
          if (this.is("else")) { this.p++; const el = this.stmt(); if (elsePre) (el as { pre?: string[] }).pre = [...elsePre, ...((el as { pre?: string[] }).pre ?? [])]; return { k: "if", c, then, else: el, pre }; }
          return { k: "if", c, then, pre };
        }
        case "while": { this.p++; this.expect("("); const c = this.expr(); this.expect(")"); return { k: "while", c, body: this.stmt(), pre }; }
        case "do": { this.p++; const body = this.stmt(); this.expect("while"); this.expect("("); const c = this.expr(); this.expect(")"); this.eat(";"); return { k: "do", body, c, pre }; }
        case "for": {
          this.p++; this.expect("(");
          let init: Stmt | undefined;
          if (this.is("new") || this.is("static")) { this.p++; init = { k: "var", decls: this.declList(), storage: "new" }; }
          else if (!this.is(";")) { const es = [this.expr()]; while (this.eat(",")) es.push(this.expr()); init = es.length === 1 ? { k: "expr", e: es[0], line } : { k: "block", body: es.map((e) => ({ k: "expr", e, line }) as Stmt) }; }
          this.expect(";");
          const c = this.is(";") ? undefined : this.expr(); this.expect(";");
          const step: Expr[] = []; if (!this.is(")")) { step.push(this.expr()); while (this.eat(",")) step.push(this.expr()); }
          this.expect(")");
          return { k: "for", init, c, step, body: this.stmt(), pre };
        }
        case "switch": {
          this.p++; this.expect("("); const e = this.expr(); this.expect(")"); this.expect("{");
          const cases: { vals: (Expr | { lo: Expr; hi: Expr })[]; body: Stmt }[] = []; let def: Stmt | undefined;
          while (!this.is("}")) {
            this.takePre();
            if (this.cur.t === "tag" && this.cur.v === "default") { this.p++; def = this.stmt(); continue; }
            if (this.is("default")) { this.p++; this.expect(":"); def = this.stmt(); continue; }
            this.expect("case");
            const vals: (Expr | { lo: Expr; hi: Expr })[] = [];
            for (;;) {
              if (this.cur.t === "tag") { vals.push({ k: "id", name: this.next().v }); break; } // `case NAME:`
              const lo = this.caseValue();
              if (this.eat("..")) {
                if ((this.cur.t as string) === "tag") { vals.push({ lo, hi: { k: "id", name: this.next().v } }); break; }
                vals.push({ lo, hi: this.caseValue() });
              } else vals.push(lo);
              if (this.eat(",")) continue;
              this.expect(":"); break;
            }
            cases.push({ vals, body: this.stmt() });
          }
          this.expect("}");
          return { k: "switch", e, cases, def, pre };
        }
        case "return": {
          this.p++; if (this.eat(";")) return { k: "return", pre, line };
          // without semicolons a newline ends the statement: `return` alone on its line
          if (this.cur.line !== line || this.is("}")) return { k: "return", pre, line };
          const e = this.expr(); this.eat(";"); return { k: "return", e, pre, line };
        }
        case "break": this.p++; this.eat(";"); return { k: "break", pre };
        case "continue": this.p++; this.eat(";"); return { k: "continue", pre };
      }
    }
    const e = this.expr();
    if (this.is(",")) {   // comma operator: a = 1, b = 2
      const body: Stmt[] = [{ k: "expr", e, line }];
      while (this.eat(",")) body.push({ k: "expr", e: this.expr(), line });
      this.eat(";");
      return { k: "block", body, pre, inline: true };
    }
    this.eat(";");
    return { k: "expr", e, pre, line };
  }

  caseValue(): Expr {
    // a case value stops before ":" ".." or ","
    return this.binary(6);
  }

  // ---------- expressions ----------
  expr(): Expr {
    const e = this.assign();
    if (this.is(",") && false) return e;
    return e;
  }

  assign(): Expr {
    const l = this.cond();
    const t = this.cur;
    if (t.t === "op" && ASSIGN.has(t.v)) { this.p++; const r = this.assign(); return { k: "assign", op: t.v, l, r }; }
    return l;
  }

  cond(): Expr {
    const c = this.binary(1);
    if (this.eat("?")) {
      this.ternary++;
      const a = this.assign();
      this.ternary--;
      this.expect(":");
      const b = this.assign();
      return { k: "tern", c, a, b };
    }
    return c;
  }

  binary(min: number): Expr {
    let l = this.unary();
    for (;;) {
      const t = this.cur;
      const p = t.t === "op" ? PREC.get(t.v) : undefined;
      if (p === undefined || p < min) return l;
      this.p++;
      const r = this.binary(p + 1);
      l = { k: "bin", op: t.v, l, r };
    }
  }

  unary(): Expr {
    const t = this.cur;
    if (t.t === "op" && ["!", "-", "~", "+"].includes(t.v)) { this.p++; const e = this.unary(); return t.v === "+" ? e : { k: "un", op: t.v, e }; }
    if (t.t === "op" && (t.v === "++" || t.v === "--")) { this.p++; return { k: "pre", op: t.v, e: this.unary() }; }
    if (t.t === "id" && t.v === "sizeof") { this.p++; const par = this.eat("("); const e = this.postfix(); while (this.eat("[")) this.expect("]"); if (par) this.expect(")"); return { k: "sizeof", e }; }
    if (t.t === "tag") {
      // `Float:x` (a tag) — or `cond ? a: b` written without a space before ":"
      if (this.ternary > 0 && !["Float", "bool", "_", "any"].includes(t.v) && !/^[A-Z][a-z]/.test(t.v)) {
        this.toks.splice(this.p, 1, { ...t, t: "id" }, { t: "op", v: ":", line: t.line });
        return this.postfix();
      }
      this.p++; return { k: "tagged", tag: t.v, e: this.unary() };
    }
    return this.postfix();
  }

  postfix(): Expr {
    let e = this.primary();
    for (;;) {
      if (this.is("{") && !this.cur.ws && (e.k === "id" || e.k === "idx")) { this.p++; const i = this.expr(); this.expect("}"); e = { k: "idx", e, i }; continue; }   // packed array x{i}
      if (this.is("[")) { this.p++; if (this.eat("]")) { e = { k: "idx", e, i: { k: "hole" } }; continue; } const i = this.expr(); this.expect("]"); e = { k: "idx", e, i }; continue; }
      if (this.is("(") && e.k === "id") {
        const line = this.cur.line; this.p++;
        const args: (Expr | null)[] = [];
        while (!this.is(")")) {
          if (this.is(",")) { args.push(null); this.p++; continue; }
          if (this.is(".") && this.peek().t === "id" && this.peek(2).v === "=") {
            this.p++; const name = this.next().v; this.p++;
            args.push({ k: "named", name, e: this.assign() });
          } else args.push(this.assign());
          if (!this.eat(",")) break;
          if (this.is(")")) args.push(null);
        }
        this.expect(")");
        e = { k: "call", fn: e.name, args, line }; continue;
      }
      if (this.cur.t === "op" && (this.cur.v === "++" || this.cur.v === "--")) { const op = this.next().v; e = { k: "post", op, e }; continue; }
      return e;
    }
  }

  primary(): Expr {
    const t = this.next();
    switch (t.t) {
      case "num": return { k: "num", v: t.v, float: !!t.float };
      case "str": return { k: "str", v: t.v };
      case "chr": return { k: "chr", v: t.v };
      case "id": return t.v === "_" ? { k: "hole" } : { k: "id", name: t.v };
      case "tag": return { k: "tagged", tag: t.v, e: this.unary() };
      case "op":
        if (t.v === "(") { const e = this.expr(); this.expect(")"); return e; }
        if (t.v === "{") { this.p--; return this.initializer(); }
    }
    throw new ParseError(`unexpected "${t.v || t.t}"`, t.line);
  }
}

export function parse(src: string): Item[] { return new Parser(src).program(); }
