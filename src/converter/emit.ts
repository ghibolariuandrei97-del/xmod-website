// Pawn AST → xmod Lua. The API mappings follow the wiki page "Coming from AMX Mod X" (Porting-from-AMXX).
import type { Expr, Stmt, Item, Decl, Param } from "./parser";
import { parse, Parser } from "./parser";

export interface Note { line: number; level: "todo" | "info"; text: string }
export interface Result { lua: string; notes: Note[]; stats: { functions: number; mapped: number; todos: number } }

type Kind = "b" | "n" | "f" | "s" | "a" | "as" | "?";
type Role = "cmd" | "say" | "chat" | "srv" | "msg" | "task" | "ham" | "reapi" | "fwd" | "event" | "think" | "touch" | "menu" | null;

const LUA_KW = new Set("and break do else elseif end false for function goto if in local nil not or repeat return then true until while".split(" "));
const safe = (n: string) => (LUA_KW.has(n) ? n + "_" : n.replace(/@/g, "_"));

// AMXX forwards (public functions called by name) → xmod events
const FORWARDS: Record<string, string> = {
  plugin_precache: "precache", plugin_cfg: "config", plugin_end: "shutdown",
  client_connect: "client_connect", client_putinserver: "client_putinserver", client_disconnect: "client_disconnect",
  client_disconnected: "client_disconnect", client_infochanged: "client_infochanged", client_command: "client_command",
  client_PreThink: "prethink", server_frame: "frame",
};
const FWD_TODO: Record<string, string> = {
  client_PostThink: "client_PostThink has no direct xmod event (prethink exists); consider a Ham hook (ham:player_postthink:player)",
  client_authorized: "client_authorized: no xmod event — use client_connect or client_putinserver (xmod.player.steamid is valid there)",
  plugin_natives: "plugin_natives: use xmod.export / xmod.call to share functions between plugins",
  plugin_modules: "plugin_modules is not needed in xmod",
};
const FM_EVENTS: Record<string, string> = {
  FM_Touch: "touch", FM_Think: "think", FM_EmitSound: "emit_sound", FM_CmdStart: "cmd_start", FM_AddToFullPack: "add_to_full_pack",
  FM_PlayerPreThink: "prethink", FM_Spawn: "spawn", FM_ClientCommand: "client_command", FM_ClientPutInServer: "client_putinserver",
  FM_ClientDisconnect: "client_disconnect", FM_ClientUserInfoChanged: "client_infochanged", FM_StartFrame: "frame",
};
const ADMIN: Record<string, string> = {
  ADMIN_ALL: "", ADMIN_IMMUNITY: "a", ADMIN_RESERVATION: "b", ADMIN_KICK: "c", ADMIN_BAN: "d", ADMIN_SLAY: "e", ADMIN_MAP: "f", ADMIN_CVAR: "g",
  ADMIN_CFG: "h", ADMIN_CHAT: "i", ADMIN_VOTE: "j", ADMIN_PASSWORD: "k", ADMIN_RCON: "l", ADMIN_LEVEL_A: "m", ADMIN_LEVEL_B: "n", ADMIN_LEVEL_C: "o",
  ADMIN_LEVEL_D: "p", ADMIN_LEVEL_E: "q", ADMIN_LEVEL_F: "r", ADMIN_LEVEL_G: "s", ADMIN_LEVEL_H: "t", ADMIN_MENU: "u", ADMIN_ADMIN: "y", ADMIN_USER: "z",
};
const flagMask = (letters: string) => [...letters].reduce((m, c) => m | (1 << (c.charCodeAt(0) - 97)), 0);
const CONSTS: Record<string, [string, Kind]> = {
  true: ["true", "b"], false: ["false", "b"], EOS: ["0", "n"], MAX_PLAYERS: ["32", "n"], MAX_NAME_LENGTH: ["32", "n"], MAX_AUTHID_LENGTH: ["64", "n"],
  MAX_IP_LENGTH: ["16", "n"], MAX_IP_WITH_PORT_LENGTH: ["22", "n"], MAX_MAPNAME_LENGTH: ["64", "n"], MAX_FMT_LENGTH: ["192", "n"],
  PLUGIN_CONTINUE: ["0", "n"], PLUGIN_HANDLED: ["1", "n"], PLUGIN_HANDLED_MAIN: ["2", "n"],
  HAM_IGNORED: ["1", "n"], HAM_HANDLED: ["2", "n"], HAM_OVERRIDE: ["3", "n"], HAM_SUPERCEDE: ["xmod.HC_SUPERCEDE", "n"],
  HC_CONTINUE: ["0", "n"], HC_SUPERCEDE: ["xmod.HC_SUPERCEDE", "n"], HC_BREAK: ["xmod.HC_SUPERCEDE", "n"],
  FMRES_IGNORED: ["1", "n"], FMRES_HANDLED: ["2", "n"], FMRES_SUPERCEDE: ["4", "n"],
  CS_TEAM_UNASSIGNED: ["0", "n"], CS_TEAM_T: ["1", "n"], CS_TEAM_CT: ["2", "n"], CS_TEAM_SPECTATOR: ["3", "n"],
  TEAM_UNASSIGNED: ["0", "n"], TEAM_TERRORIST: ["1", "n"], TEAM_CT: ["2", "n"], TEAM_SPECTATOR: ["3", "n"],
  CHAN_AUTO: ["xmod.sound.CHAN_AUTO", "n"], CHAN_WEAPON: ["xmod.sound.CHAN_WEAPON", "n"], CHAN_VOICE: ["xmod.sound.CHAN_VOICE", "n"],
  CHAN_ITEM: ["xmod.sound.CHAN_ITEM", "n"], CHAN_BODY: ["xmod.sound.CHAN_BODY", "n"], CHAN_STREAM: ["xmod.sound.CHAN_STREAM", "n"], CHAN_STATIC: ["xmod.sound.CHAN_STATIC", "n"],
  VOL_NORM: ["1.0", "f"], ATTN_NORM: ["0.8", "f"], ATTN_NONE: ["0", "f"], ATTN_IDLE: ["2.0", "f"], ATTN_STATIC: ["1.25", "f"], PITCH_NORM: ["100", "n"],
  print_chat: ['"chat"', "s"], print_center: ['"center"', "s"], print_console: ['"console"', "s"], print_notify: ['"console"', "s"],
  floatround_round: ['"round"', "s"], floatround_floor: ['"floor"', "s"], floatround_ceil: ['"ceil"', "s"], floatround_tozero: ['"tozero"', "s"],
  INVALID_HANDLE: ["nil", "?"], LANG_SERVER: ["0", "n"], LANG_PLAYER: ["0", "n"], AMXX_VERSION_STR: ["xmod.version", "s"], AMXX_VERSION_NUM: ["190", "n"], MENU_EXIT: ["-3", "n"], MENU_BACK: ["-2", "n"], MENU_MORE: ["-1", "n"], Invalid_Array: ["nil", "?"],
  DMG_GENERIC: ["0", "n"], DMG_BULLET: ["2", "n"], DMG_SLASH: ["4", "n"], DMG_BURN: ["8", "n"], DMG_FALL: ["32", "n"], DMG_BLAST: ["64", "n"], DMG_GRENADE: ["16777216", "n"],
};
for (const [k, v] of Object.entries(ADMIN)) CONSTS[k] = [String(flagMask(v)), "n"];

interface Sym { kind: Kind; elem?: Kind }
interface FnInfo { name: string; params: Param[]; role: Role; ret: Kind; roleData?: { msgId?: boolean } }

export function convert(src: string): Result {
  const items = parse(src);
  return new Emitter(items).run();
}

class Emitter {
  out: string[] = [];
  notes: Note[] = [];
  noteSet = new Set<string>();
  ind = 0;
  scopes: Map<string, Sym>[] = [new Map()];
  fns = new Map<string, FnInfo>();
  strScalars = new Set<string>();
  strArrays = new Set<string>();
  helpers = new Set<string>();
  needUtil = false;
  mapped = 0;
  cur: FnInfo | null = null;
  line = 0;
  localCount = 0;
  registerLine: string | null = null;
  loopDepth: { cont: boolean }[] = [];
  enumSizes = new Map<string, string>();

  constructor(public items: Item[]) {}

  note(text: string, level: "todo" | "info" = "todo", line = this.line) {
    const key = level + text;
    if (this.noteSet.has(key)) return;
    this.noteSet.add(key); this.notes.push({ line, level, text });
  }
  todo(text: string) { this.note(text); return `--[[ TODO: ${text.replace(/\]\]/g, "] ]")} ]]`; }
  w(s: string) { for (const l of s.split("\n")) this.out.push(l ? "  ".repeat(this.ind) + l : ""); }
  comments(pre?: string[]) { if (pre) for (const c of pre) this.w(c ? "-- " + c.replace(/^\s+/, "") : "--"); }
  lookup(n: string): Sym | undefined { for (let i = this.scopes.length - 1; i >= 0; i--) { const s = this.scopes[i].get(n); if (s) return s; } }
  declare(n: string, s: Sym) { this.scopes[this.scopes.length - 1].set(n, s); }

  // ================= pre-pass =================
  prepass() {
    const visitE = (e: Expr | null | undefined, f: (e: Expr) => void): void => {
      if (!e) return; f(e);
      switch (e.k) {
        case "bin": case "assign": visitE(e.l, f); visitE(e.r, f); break;
        case "un": case "pre": case "post": case "sizeof": case "tagged": visitE(e.e, f); break;
        case "tern": visitE(e.c, f); visitE(e.a, f); visitE(e.b, f); break;
        case "call": e.args.forEach((a) => visitE(a, f)); break;
        case "idx": visitE(e.e, f); visitE(e.i, f); break;
        case "arr": e.items.forEach((a) => visitE(a, f)); break;
      }
    };
    const visitS = (s: Stmt | undefined, f: (e: Expr) => void): void => {
      if (!s) return;
      switch (s.k) {
        case "block": s.body.forEach((x) => visitS(x, f)); break;
        case "var": s.decls.forEach((d) => visitE(d.init, f)); break;
        case "if": visitE(s.c, f); visitS(s.then, f); visitS(s.else, f); break;
        case "while": case "do": visitE(s.c, f); visitS(s.body, f); break;
        case "for": visitS(s.init, f); visitE(s.c, f); s.step.forEach((x) => visitE(x, f)); visitS(s.body, f); break;
        case "switch": visitE(s.e, f); s.cases.forEach((c) => visitS(c.body, f)); visitS(s.def, f); break;
        case "return": visitE(s.e, f); break;
        case "expr": visitE(s.e, f); break;
      }
    };
    const all = (f: (e: Expr) => void) => { for (const it of this.items) { if (it.k === "func") it.body.forEach((s) => visitS(s, f)); if (it.k === "var") it.decls.forEach((d) => visitE(d.init, f)); } };
    for (const it of this.items) if (it.k === "func") this.fns.set(it.name, { name: it.name, params: it.params, role: FORWARDS[it.name] ? "fwd" : null, ret: "?" });
    const strName = (e: Expr | null | undefined): string | undefined => (e?.k === "str" ? e.v : undefined);
    const setRole = (n: string | undefined, r: Role) => { const f = n && this.fns.get(n); if (f && !f.role) f.role = r; };
    // string out-parameters: which arg is the destination buffer
    const OUT: Record<string, number> = {
      get_user_name: 1, get_user_authid: 1, get_user_ip: 1, get_mapname: 0, read_argv: 1, read_args: 0, format: 0, formatex: 0, copy: 0, add: 0,
      get_pcvar_string: 1, get_cvar_string: 1, num_to_str: 1, get_user_info: 2, read_data: 1, nvault_get: 2, get_user_team: 1, get_plugin: 2, get_cvarptr_string: 1,
      strtolower: 0, strtoupper: 0, trim: 0, replace_all: 0, replace: 0, float_to_str: 1, get_time: 1, format_time: 0, get_localinfo: 1, parse: -1, strtok: -1, argbreak: -1,
    };
    all((e) => {
      if (e.k !== "call") return;
      const a = e.args;
      switch (e.fn) {
        case "register_clcmd": case "register_concmd": {
          const cmd = strName(a[0]) ?? ""; setRole(strName(a[1]), /^say(_team)?$/.test(cmd) ? "chat" : /^say(_team)? /.test(cmd) ? "say" : "cmd"); break;
        }
        case "register_srvcmd": setRole(strName(a[1]), "srv"); break;
        case "register_event": setRole(strName(a[1]), "msg"); break;
        case "register_message": setRole(strName(a[1]), "msg"); break;
        case "set_task": setRole(strName(a[1]), "task"); break;
        case "RegisterHam": case "RegisterHamPlayer": setRole(strName(a[e.fn === "RegisterHamPlayer" ? 1 : 2]), "ham"); break;
        case "RegisterHookChain": setRole(strName(a[1]), "reapi"); break;
        case "register_forward": setRole(strName(a[1]), "event"); break;
        case "register_think": setRole(strName(a[1]), "think"); break;
        case "register_touch": setRole(strName(a[2]), "touch"); break;
        case "menu_create": setRole(strName(a[1]), "menu"); break;
      }
      const oi = OUT[e.fn];
      if (oi !== undefined && oi >= 0 && a[oi]) {
        const t = a[oi]!;
        if (t.k === "id" && e.fn !== "read_data" && e.fn !== "nvault_get") this.strScalars.add(t.name);
        if ((e.fn === "read_data" || e.fn === "nvault_get") && t.k === "id" && a.length > oi + 1) this.strScalars.add(t.name);
        if (t.k === "idx" && t.e.k === "id") this.strArrays.add(t.e.name);
      }
      if ((e.fn === "parse" || e.fn === "strtok" || e.fn === "argbreak")) {
        for (let i = 1; i < a.length; i += 2) { const t = a[i]; if (t?.k === "id") this.strScalars.add(t.name); if (t?.k === "idx" && t.e.k === "id") this.strArrays.add(t.e.name); }
      }
    });
    // return kinds of user functions (bool if every return is a boolean expression)
    for (const it of this.items) if (it.k === "func") {
      const rets: Expr[] = []; it.body.forEach(function walk(s: Stmt): void {
        if (s.k === "return" && s.e) rets.push(s.e);
        if (s.k === "block") s.body.forEach(walk); if (s.k === "if") { walk(s.then); if (s.else) walk(s.else); }
        if (s.k === "while" || s.k === "do" || s.k === "for") walk(s.body); if (s.k === "switch") { s.cases.forEach((c) => walk(c.body)); if (s.def) walk(s.def); }
      });
      const f = this.fns.get(it.name)!;
      if (it.tag === "bool") f.ret = "b";
      else if (it.tag === "Float") f.ret = "f";
      else if (rets.length && rets.every((r) => (r.k === "id" && (r.name === "true" || r.name === "false")) || (r.k === "bin" && ["==", "!=", "<", ">", "<=", ">=", "&&", "||"].includes(r.op)) || (r.k === "un" && r.op === "!"))) f.ret = "b";
      else f.ret = "n";
    }
  }

  // ================= kinds =================
  kindOf(e: Expr | null | undefined): Kind {
    if (!e) return "?";
    switch (e.k) {
      case "num": return e.float ? "f" : "n";
      case "str": return "s";
      case "chr": return "n";
      case "id": { if (CONSTS[e.name]) return CONSTS[e.name][1]; const s = this.lookup(e.name); return s ? s.kind : "n"; }
      case "tagged": return e.tag === "Float" ? "f" : e.tag === "bool" ? "b" : this.kindOf(e.e);
      case "bin": return ["==", "!=", "<", ">", "<=", ">=", "&&", "||"].includes(e.op) ? "b" : (this.kindOf(e.l) === "f" || this.kindOf(e.r) === "f" ? "f" : "n");
      case "un": return e.op === "!" ? "b" : this.kindOf(e.e);
      case "tern": return this.kindOf(e.a);
      case "idx": {
        const k = this.kindOf(e.e); if (k === "as") return "s"; if (k === "s") return "n";
        const sym = this.lookup(baseName(e) ?? ""); if (sym?.kind === "as") return "s";
        return sym?.elem ?? "n";
      }
      case "call": { const m = CALLS[e.fn]; if (m) return m.ret ?? "n"; const f = this.fns.get(e.fn); return f ? f.ret : "n"; }
      case "assign": return this.kindOf(e.l);
      case "sizeof": return "n";
      case "arr": return "a";
      default: return "?";
    }
  }

  // ================= expressions =================
  cond(e: Expr): string {
    const k = this.kindOf(e);
    if (e.k === "bin" && (e.op === "&&" || e.op === "||")) return `${this.cond(e.l)} ${e.op === "&&" ? "and" : "or"} ${this.cond(e.r)}`;
    if (e.k === "un" && e.op === "!") return this.not(e.e);
    if (k === "b") return this.ex(e);
    if (k === "s") return `${this.ex(e, 7)} ~= ""`;
    if (e.k === "id" && e.name === "true") return "true";
    return `${this.ex(e, 7)} ~= 0`;
  }
  not(e: Expr): string {
    const k = this.kindOf(e);
    if (k === "b") return `not ${this.ex(e, 11)}`;
    if (k === "s") return `${this.ex(e, 7)} == ""`;
    if (e.k === "idx" && this.kindOf(e.e) === "s") return `${this.ex(e.e)} == ""`;
    return `${this.ex(e, 7)} == 0`;
  }
  num(e: Expr, prec = 0): string { return this.kindOf(e) === "b" ? `(${this.ex(e, 3)} and 1 or 0)` : this.ex(e, prec); }

  // Lua precedence: or 1, and 2, compare 3, | 4, ~ 5, & 6, shift 7, .. 8, +- 9, */ //% 10, unary 11, ^ 12
  ex(e: Expr | null, ctx = 0): string {
    if (!e) return "nil";
    const wrap = (s: string, p: number) => (p < ctx ? `(${s})` : s);
    switch (e.k) {
      case "num": return /^0b/i.test(e.v) ? String(parseInt(e.v.slice(2), 2)) : e.v;
      case "str": return ctx >= 12 ? `(${luaStr(e.v)})` : luaStr(e.v);   // ("x"):method()
      case "chr": return e.v.length === 1 && e.v >= " " && e.v <= "~" ? `string.byte(${luaStr(e.v)})` : String(e.v.charCodeAt(0) || 0);
      case "hole": return "nil";
      case "named": return this.ex(e.e, ctx);
      case "tagged": return this.ex(e.e, ctx);
      case "id": {
        if (CONSTS[e.name]) return CONSTS[e.name][0];
        if (!this.lookup(e.name) && !this.fns.has(e.name) && /^[A-Z][A-Z0-9_]+$/.test(e.name) && !this.knownGlobals.has(e.name)) {
          if (/^(Ham_|RG_|FM_|EV_|pev_|var_)/.test(e.name)) this.note(`constant ${e.name} has no direct xmod equivalent here`);
        }
        return safe(e.name);
      }
      case "sizeof": { const n = baseName(e.e); const dim = n && this.arrayDims.get(n); return dim ?? `#${this.ex(e.e, 11)}`; }
      case "arr": return this.tableLit(e.items);
      case "tern": {
        if (this.kindOf(e.a) === "b") this.note("a ? b : c with a boolean b — Lua's `a and b or c` gives c when b is false; check this line", "info");
        return wrap(`${this.cond(e.c)} and ${this.ex(e.a, 3)} or ${this.ex(e.b, 2)}`, 1);
      }
      case "un": {
        if (e.op === "!") return wrap(this.not(e.e), 3);
        if (e.op === "-") return wrap(`-${this.num(e.e, 11)}`, 11);
        return wrap(`~${this.num(e.e, 11)}`, 11);
      }
      case "pre": case "post": {
        this.note(`"${e.op}" used inside an expression — check the converted line (Lua has no ${e.op} operator)`);
        return wrap(`${this.ex(e.e, 9)} ${e.op === "++" ? "+" : "-"} 1`, 9);
      }
      case "assign": return `(${this.todo("assignment inside an expression — move it to its own line")} ${this.ex(e.r)})`;
      case "idx": {
        const bk = this.kindOf(e.e);
        if (bk === "s") {
          // a character of a string buffer
          if (e.i.k === "num" && e.i.v === "0") return wrap(`(${this.ex(e.e, 12)}:byte(1) or 0)`, 12);
          return wrap(`(${this.ex(e.e, 12)}:byte(${this.ex(e.i, 9)} + 1) or 0)`, 12);
        }
        return `${this.ex(e.e, 12)}[${this.ex(e.i)}]`;
      }
      case "bin": {
        const op = e.op;
        if (op === "&&" || op === "||") return wrap(this.cond(e), op === "&&" ? 2 : 1);
        if (op === "==" || op === "!=") {
          // booleans compared with 0 / 1 / true / false
          for (const [a, b] of [[e.l, e.r], [e.r, e.l]] as [Expr, Expr][]) {
            if (this.kindOf(a) === "b" && b.k === "num" && (b.v === "0" || b.v === "1")) return wrap((op === "==") === (b.v === "1") ? this.ex(a, 3) : `not ${this.ex(a, 11)}`, 3);
            if (b.k === "id" && (b.name === "true" || b.name === "false")) return wrap((op === "==") === (b.name === "true") ? this.cond(a) : this.not(a), 3);
          }
          // contain(a, b) != -1  →  a:find(b, 1, true) ~= nil
          for (const [a, b] of [[e.l, e.r], [e.r, e.l]] as [Expr, Expr][]) {
            if (a.k === "call" && (a.fn === "contain" || a.fn === "containi") && b.k === "un" && b.op === "-" && b.e.k === "num" && b.e.v === "1") {
              const [h, n] = [this.ex(a.args[0] ?? null, 12), this.ex(a.args[1] ?? null, 12)];
              const f = a.fn === "contain" ? `${h}:find(${n}, 1, true)` : `${h}:lower():find(${n}:lower(), 1, true)`;
              this.mapped++; return wrap(`${f} ${op === "==" ? "==" : "~="} nil`, 3);
            }
          }
          // a string buffer compared with EOS / 0 (str[0] == EOS)
          for (const [a, b] of [[e.l, e.r], [e.r, e.l]] as [Expr, Expr][]) {
            if (a.k === "idx" && this.kindOf(a.e) === "s" && a.i.k === "num" && a.i.v === "0" && ((b.k === "id" && b.name === "EOS") || (b.k === "num" && b.v === "0")))
              return wrap(`${this.ex(a.e, 4)} ${op === "==" ? "==" : "~="} ""`, 3);
          }
          return wrap(`${this.num(e.l, 4)} ${op === "==" ? "==" : "~="} ${this.num(e.r, 4)}`, 3);
        }
        if (["<", ">", "<=", ">="].includes(op)) {
          // Pawn chains relational operators: a <= b <= c means a <= b and b <= c
          if (e.l.k === "bin" && ["<", ">", "<=", ">="].includes(e.l.op)) return wrap(`${this.ex(e.l, 2)} and ${this.num(e.l.r, 4)} ${op} ${this.num(e.r, 4)}`, 2);
          return wrap(`${this.num(e.l, 4)} ${op} ${this.num(e.r, 4)}`, 3);
        }
        const LP: Record<string, [string, number]> = { "|": ["|", 4], "^": ["~", 5], "&": ["&", 6], "<<": ["<<", 7], ">>": [">>", 7], ">>>": [">>", 7], "+": ["+", 9], "-": ["-", 9], "*": ["*", 10], "%": ["%", 10] };
        if (op === "/") {
          const intDiv = this.kindOf(e.l) !== "f" && this.kindOf(e.r) !== "f";
          return wrap(`${this.num(e.l, 10)} ${intDiv ? "//" : "/"} ${this.num(e.r, 11)}`, 10);
        }
        const [lop, p] = LP[op] ?? [op, 9];
        return wrap(`${this.num(e.l, p)} ${lop} ${this.num(e.r, p + 1)}`, p);
      }
      case "call": return this.call(e, ctx);
    }
  }

  tableLit(items: Expr[]): string {
    if (!items.length) return "{}";
    const parts = items.map((x) => this.ex(x));
    return `{ [0] = ${parts[0]}${parts.length > 1 ? ", " + parts.slice(1).join(", ") : ""} }`;
  }

  knownGlobals = new Set<string>();
  arrayDims = new Map<string, string>();
  arrayDims2 = new Map<string, string>();
  deferred: string[] = [];
  hasDict = false;

  call(e: Extract<Expr, { k: "call" }>, ctx: number): string {
    this.line = e.line;
    e = this.positional(e);
    const m = CALLS[e.fn];
    if (m) {
      const r = m.ex?.(e.args, this);
      if (r !== undefined) { this.mapped++; if (m.util) this.needUtil = true; return ctx > 9 && /\s(or|and|\.\.|[-+*/])\s/.test(r) && !/^\(.*\)$/.test(r) ? `(${r})` : r; }
      if (m.st) return `(${this.todo(`${e.fn}(...) is used inside an expression — write it as its own line`)} nil)`;
    }
    if (this.fns.has(e.fn)) return `${safe(e.fn)}(${e.args.map((a) => this.ex(a)).join(", ")})`;
    this.note(`unknown function ${e.fn}() — no xmod equivalent in the converter; kept as a call`, "todo", e.line);
    return `${safe(e.fn)}(${e.args.map((a) => this.ex(a)).join(", ")})`;
  }

  /** Pawn named arguments (.name = value): placed by parameter name for functions of this file, dropped otherwise. */
  positional(e: Extract<Expr, { k: "call" }>): Extract<Expr, { k: "call" }> {
    if (!e.args.some((a) => a?.k === "named")) return e;
    const f = this.fns.get(e.fn);
    const args = e.args.filter((a) => a?.k !== "named");
    for (const a of e.args) {
      if (a?.k !== "named") continue;
      const i = f ? f.params.findIndex((p) => p.name === a.name) : -1;
      if (i >= 0) { while (args.length < i) args.push(null); args[i] = a.e as (typeof args)[number]; }
      else this.note(`named argument .${a.name} of ${e.fn}() was dropped`, "info");
    }
    return { ...e, args };
  }

  // ================= statements =================
  block(body: Stmt[]) { this.scopes.push(new Map()); this.ind++; for (const s of body) this.stmt(s); this.ind--; this.scopes.pop(); }
  body(s: Stmt) { if (s.k === "block") { this.comments(s.pre); this.block(s.body); } else this.block([s]); }

  stmt(s: Stmt): void {
    if ("line" in s && s.line) this.line = s.line;
    this.comments(s.pre);
    switch (s.k) {
      case "empty": return;
      case "bad": this.w(this.todo(s.text)); return;
      case "pp": this.w(`-- ${s.text}`); if (/^#(if|else|endif|elseif)/.test(s.text)) this.note(`preprocessor "${s.text}" was turned into a comment`, "info"); return;
      case "block": if (s.inline) { for (const x of s.body) this.stmt(x); return; } this.w("do"); this.block(s.body); this.w("end"); return;
      case "var": for (const d of s.decls) this.localVar(d, s.storage); return;
      case "expr": this.exprStmt(s.e); return;
      case "return": this.ret(s.e); return;
      case "break": this.w("break"); return;
      case "continue": {
        const l = this.loopDepth[this.loopDepth.length - 1]; if (l) l.cont = true;
        this.w("goto continue"); return;
      }
      case "if": {
        const c0 = this.cond(s.c);
        if (c0 === "not true" && !s.else) { this.w("-- (access check removed: xmod.cmd checks the flags)"); return; }
        this.w(`if ${c0} then`); this.body(s.then);
        let el = s.else;
        while (el && el.k === "if" && !el.pre) { this.w(`elseif ${this.cond(el.c)} then`); this.body(el.then); el = el.else; }
        if (el) { this.w("else"); this.body(el); }
        this.w("end"); return;
      }
      case "while": this.loop(`while ${this.cond(s.c)} do`, s.body, "end"); return;
      case "do": this.loop("repeat", s.body, `until not (${this.cond(s.c)})`); return;
      case "for": this.forStmt(s); return;
      case "switch": {
        const sw = this.ex(s.e); const simple = /^[\w.[\]]+$/.test(sw); const v = simple ? sw : "__sw";
        if (!simple) { this.w("do"); this.ind++; this.w(`local __sw = ${sw}`); }
        let first = true;
        for (const c of s.cases) {
          const conds = c.vals.map((x) => ("lo" in x ? `(${v} >= ${this.ex(x.lo)} and ${v} <= ${this.ex(x.hi)})` : `${v} == ${this.ex(x, 4)}`));
          this.w(`${first ? "if" : "elseif"} ${conds.join(" or ")} then`); this.body(c.body); first = false;
        }
        if (s.def) { if (first) this.w("do"); else this.w("else"); this.body(s.def); }
        if (!first || s.def) this.w("end");
        if (!simple) { this.ind--; this.w("end"); }
        return;
      }
    }
  }

  loop(head: string, body: Stmt, tail: string, prelude?: () => void, step?: () => void) {
    this.w(head); this.ind++; prelude?.();
    this.loopDepth.push({ cont: false });
    this.scopes.push(new Map());
    const start = this.out.length;
    if (body.k === "block") { this.comments(body.pre); for (const x of body.body) this.stmt(x); } else this.stmt(body);
    const ctx = this.loopDepth.pop()!;
    this.scopes.pop();
    if (ctx.cont) {
      // goto continue needs the label at the end of the loop body; wrap the body in do ... end so locals do not cross the label
      const bodyLines = this.out.splice(start);
      this.w("do"); for (const l of bodyLines) this.out.push("  " + l); this.w("end");
      this.w("::continue::");
    }
    step?.();
    this.ind--; this.w(tail);
  }

  forStmt(s: Extract<Stmt, { k: "for" }>) {
    // numeric for: for (new i = A; i < B; i++)  /  i <= B  /  i-- with > >=
    const init = s.init;
    let v: string | undefined, from: Expr | undefined;
    if (init?.k === "var" && init.decls.length === 1 && init.decls[0].init && !init.decls[0].dims.length) { v = init.decls[0].name; from = init.decls[0].init; }
    else if (init?.k === "expr" && init.e.k === "assign" && init.e.op === "=" && init.e.l.k === "id") { v = init.e.l.name; from = init.e.r; }
    else if (init?.k === "var" && init.decls.length === 1 && !init.decls[0].init && !init.decls[0].dims.length) { v = init.decls[0].name; from = { k: "num", v: "0", float: false }; }
    const c = s.c, st = s.step.length === 1 ? s.step[0] : undefined;
    const isInc = st && ((st.k === "post" || st.k === "pre") && st.e.k === "id" && st.e.name === v) ? st.op : st && st.k === "assign" && (st.op === "+=" || st.op === "-=") && st.l.k === "id" && st.l.name === v && st.r.k === "num" ? (st.op === "+=" ? "+" + st.r.v : "-" + st.r.v) : undefined;
    const modifiesVar = (b: Stmt): boolean => JSON.stringify(b).includes(`"k":"assign","op":"=","l":{"k":"id","name":"${v}"}`) || JSON.stringify(b).includes(`"e":{"k":"id","name":"${v}"}}`);
    if (v && from && c && c.k === "bin" && c.l.k === "id" && c.l.name === v && isInc && !modifiesVar(s.body)) {
      const up = isInc === "++" || isInc.startsWith("+");
      const stepN = isInc === "++" ? 1 : isInc === "--" ? -1 : Number(isInc);
      let limit: string | undefined;
      if (up && c.op === "<") limit = this.lessOne(c.r);
      else if (up && c.op === "<=") limit = this.ex(c.r);
      else if (!up && c.op === ">") limit = `${this.ex(c.r, 9)} + 1`;
      else if (!up && c.op === ">=") limit = this.ex(c.r);
      if (limit !== undefined) {
        const declaredOutside = init?.k === "expr";
        const lv = safe(v);
        this.loop(`for ${lv} = ${this.num(from)}, ${limit}${stepN !== 1 ? ", " + stepN : ""} do`, s.body, "end", () => this.declare(v!, { kind: "n" }));
        if (declaredOutside) this.note(`loop variable ${v} is declared outside the for loop; in Lua the loop has its own copy`, "info");
        return;
      }
    }
    // general for → while
    this.w("do"); this.ind++;
    this.scopes.push(new Map());
    if (init) this.stmt(init);
    this.loop(`while ${c ? this.cond(c) : "true"} do`, s.body, "end", undefined, () => { for (const x of s.step) this.exprStmt(x); });
    this.scopes.pop();
    this.ind--; this.w("end");
  }

  lessOne(e: Expr): string {
    if (e.k === "num" && !e.float) return String(Number(e.v) - 1);
    if (e.k === "bin" && e.op === "+" && e.r.k === "num" && e.r.v === "1") return this.ex(e.l);
    return `${this.ex(e, 9)} - 1`;
  }

  ret(e?: Expr) {
    const role = this.cur?.role;
    if (!e) { this.w("return"); return; }
    if (e.k === "id") {
      const n = e.name;
      if (role === "say" || role === "cmd" || role === "srv") {
        if (n === "PLUGIN_HANDLED" || n === "PLUGIN_HANDLED_MAIN") { this.w("return"); return; }
        if (n === "PLUGIN_CONTINUE") { this.w("return false"); return; }
      }
      if (n === "PLUGIN_HANDLED" || n === "PLUGIN_HANDLED_MAIN") { this.w("return true"); return; }
      if (["PLUGIN_CONTINUE", "HAM_IGNORED", "HAM_HANDLED", "HC_CONTINUE", "FMRES_IGNORED", "FMRES_HANDLED"].includes(n)) { this.w("return"); return; }
      if (["HAM_SUPERCEDE", "HC_SUPERCEDE", "HC_BREAK"].includes(n)) { this.w("return xmod.HC_SUPERCEDE"); return; }
      if (n === "FMRES_SUPERCEDE") { this.w("return true"); return; }
      if (n === "HAM_OVERRIDE") { this.w(`return ${this.todo("HAM_OVERRIDE: return xmod.HC_SUPERCEDE, value with the value you set")}`); return; }
    }
    if (this.cur && this.cur.ret === "b" && this.kindOf(e) !== "b") { this.w(`return ${this.cond(e)}`); return; }
    this.w(`return ${this.ex(e)}`);
  }

  lhs(e: Expr): string {
    if (e.k === "idx" && this.kindOf(e.e) === "s") return this.todo(`writing one character of the string ${this.ex(e.e)} — rebuild the string instead`) + " " + this.ex(e.e) + "__char";
    return this.ex(e);
  }

  exprStmt(e: Expr) {
    if (e.k === "post" || e.k === "pre") { const t = this.lhs(e.e); this.w(`${t} = ${t} ${e.op === "++" ? "+" : "-"} 1`); return; }
    if (e.k === "assign") {
      // str[0] = EOS / 0 → str = ""
      if (e.l.k === "idx" && this.kindOf(e.l.e) === "s" && e.l.i.k === "num" && e.l.i.v === "0" && ((e.r.k === "id" && e.r.name === "EOS") || (e.r.k === "num" && e.r.v === "0"))) { this.w(`${this.ex(e.l.e)} = ""`); return; }
      if (e.l.k === "id" && this.lookup(e.l.name)?.kind === "a" && e.r.k === "arr") { this.w(`${this.ex(e.l)} = ${this.ex(e.r)}`); return; }
      if (e.r.k === "assign") { // a = b = c
        let x: Expr = e; const targets: Expr[] = [];
        while (x.k === "assign" && x.op === "=") { targets.push(x.l); x = x.r; }
        const v = this.ex(x); for (const t of targets.reverse()) this.w(`${this.lhs(t)} = ${v}`); return;
      }
      const t = this.lhs(e.l);
      if (e.op === "=") {
        const lk = this.kindOf(e.l), rk = this.kindOf(e.r);
        this.w(`${t} = ${lk === "n" || lk === "f" ? (rk === "b" && e.l.k === "idx" ? this.num(e.r) : this.ex(e.r)) : this.ex(e.r)}`);
        if (e.l.k === "id" && rk === "b") { const s = this.lookup(e.l.name); if (s && s.kind === "n") s.kind = "b"; }
        return;
      }
      const bop = e.op.slice(0, -1);
      this.w(`${t} = ${this.ex({ k: "bin", op: bop, l: e.l, r: e.r })}`);
      return;
    }
    if (e.k === "call") {
      this.line = e.line;
      e = this.positional(e);
      const m = CALLS[e.fn];
      if (m?.st) { const r = m.st(e.args, this); if (r !== undefined) { this.mapped++; if (m.util) this.needUtil = true; if (r) this.w(r); return; } }
      if (m?.ex) { const r = m.ex(e.args, this); if (r !== undefined) { this.mapped++; if (m.util) this.needUtil = true; if (r) this.w(asStatement(r)); return; } }
      this.w(asStatement(this.call(e, 0))); return;
    }
    if (e.k === "bin" && (e.op === "&&" || e.op === "||")) { this.w(`if ${e.op === "&&" ? this.cond(e.l) : this.not(e.l)} then ${this.exStmtInline(e.r)} end`); return; }
    this.w(`local _ = ${this.ex(e)} ${this.todo("expression without effect")}`);
  }
  exStmtInline(e: Expr): string { const save = this.out; this.out = []; const ind = this.ind; this.ind = 0; this.exprStmt(e); const r = this.out.join(" "); this.out = save; this.ind = ind; return r; }

  // ================= declarations =================
  declValue(d: Decl, global: boolean): [string, Kind] {
    const isStrScalar = this.strScalars.has(d.name), isStrArr = this.strArrays.has(d.name);
    if (d.init) {
      if (d.init.k === "str") return [this.ex(d.init), d.dims.length ? "s" : "s"];
      if (d.init.k === "arr") {
        const allStr = d.init.items.every((x) => x.k === "str");
        if (d.init.fill && d.dims[0] && d.dims.length === 1 && d.init.items.length === 1) { this.helpers.add("array"); return [`amxx_array(${this.ex(d.dims[0])}, nil, ${this.ex(d.init.items[0])})`, "a"]; }
        if (d.init.fill) this.note(`array ${d.name}: "..." (fill the rest) — only the listed values were converted`);
        if (d.dims.length && allStr) return [this.tableLit(d.init.items), "as"];
        return [this.tableLit(d.init.items), "a"];
      }
      if (d.dims.length) return [this.ex(d.init), "a"];
      const k = d.tag === "bool" ? "b" : d.tag === "Float" ? "f" : this.kindOf(d.init);
      return [this.ex(d.init), k === "?" ? "n" : k];
    }
    if (d.dims.length === 0) return [d.tag === "bool" ? "false" : d.tag === "Float" ? "0.0" : isStrScalar ? '""' : "0", d.tag === "bool" ? "b" : d.tag === "Float" ? "f" : isStrScalar ? "s" : "n"];
    if (d.dims.length === 1 && isStrScalar && !isStrArr) return ['""', "s"];
    if (isStrArr) return ["{}", "as"];
    // numeric arrays: Pawn zero-fills, so do we (indices start at 0 like in Pawn)
    if (d.dims.some((x) => !x)) return ["{}", "a"];
    this.helpers.add("array");
    const dims = d.dims.map((x) => this.ex(x));
    void global;
    if (d.tag === "bool") return [`amxx_array(${dims[0]}, ${dims[1] ?? "nil"}, false)`, "a"];
    if (d.tag === "Float") return [`amxx_array(${dims.join(", ")}${dims.length === 1 ? ", nil" : ""}, 0.0)`, "a"];
    return [`amxx_array(${dims.join(", ")})`, "a"];
  }

  localVar(d: Decl, storage: string, global = false) {
    if (d.init?.k === "assign") { this.exprStmt(d.init); d = { ...d, init: d.init.l }; }   // new x = y = value
    const [v, kind] = this.declValue(d, global);
    if (d.dims[0]) this.arrayDims.set(d.name, this.ex(d.dims[0]));
    if (d.dims[1]) this.arrayDims2.set(d.name, this.ex(d.dims[1]));
    if (storage === "static" && !global) this.note(`static local ${d.name}: Pawn keeps its value between calls — in Lua it is reset every call; move it outside the function if that matters`, "todo", d.line);
    this.declare(d.name, { kind, elem: d.dims.length ? (d.tag === "bool" ? "b" : d.tag === "Float" ? "f" : undefined) : undefined });
    if (d.init?.k === "arr") this.arrayDims.set(d.name, String(d.init.items.length));
    if (global) { this.knownGlobals.add(d.name); if (this.localCount++ >= 150) { this.w(`${safe(d.name)} = ${v}`); return; } }
    this.w(`local ${safe(d.name)} = ${v}`);
  }

  // ================= top level =================
  run(): Result {
    this.prepass();
    const head: string[] = [];
    const glob: string[] = [];
    const fnsOut: string[] = [];
    const initOut: string[] = [];
    const regs: string[] = [];

    // globals, defines, enums
    this.out = glob;
    for (const it of this.items) {
      if (it.k === "pp") { this.line = it.line; this.comments(it.pre); this.pp(it.text); }
      else if (it.k === "var") { this.comments(it.pre); for (const d of it.decls) { this.line = d.line; this.localVar(d, it.storage, true); } }
      else if (it.k === "enum") { this.comments(it.pre); this.enumItem(it); }
      else if (it.k === "skip") { this.comments(it.pre); this.w(`-- ${it.text.split("\n")[0]}`); if (it.text.startsWith("could not convert")) this.note(it.text, "todo", it.line); }
    }

    if (this.deferred.length) { this.w(""); this.w("-- macros"); for (const l of this.deferred) this.w(l); }

    // functions
    let funcs = 0;
    for (const it of this.items) {
      if (it.k !== "func") continue;
      funcs++;
      const f = this.fns.get(it.name)!;
      this.cur = f; this.line = it.line;
      if (it.name === "plugin_init") {
        this.out = initOut;
        this.comments(it.pre);
        this.w("-- plugin_init: runs once when the plugin loads");
        this.scopes.push(new Map());
        for (const s of it.body) this.stmt(s);
        this.scopes.pop();
        continue;
      }
      this.out = fnsOut;
      this.comments(it.pre);
      if (FWD_TODO[it.name]) this.note(FWD_TODO[it.name], "todo", it.line);
      const params = this.params(it.params, f);
      this.w(`function ${safe(it.name)}(${params.join(", ")})`);
      this.scopes.push(new Map());
      this.ind++;
      for (const p of it.params) if (p.def && !p.rest) this.w(`if ${safe(p.name)} == nil then ${safe(p.name)} = ${this.ex(p.def)} end`);
      for (const p of it.params) {
        if (p.rest) continue;
        const k: Kind = p.tag === "Float" ? "f" : p.tag === "bool" ? "b" : p.arr === 1 && (this.strScalars.has(p.name) || /name|str|text|msg|buf|arg|cmd|key|auth|ip|map|file|path|model|sound|class|title|info/i.test(p.name)) ? "s" : p.arr ? "a" : "n";
        this.declare(p.name, { kind: k });
        if (p.ref) this.note(`parameter ${p.name} of ${it.name}() is passed by reference (&) in Pawn — Lua cannot do that; return the new value instead`, "todo", it.line);
      }
      if (f.role === "say" || f.role === "cmd") { this.declare("args", { kind: "a" }); }
      for (const s of it.body) this.stmt(s);
      this.ind--;
      this.scopes.pop();
      this.w("end"); this.w("");
      if (FORWARDS[it.name]) regs.push(`xmod.on("${FORWARDS[it.name]}", ${safe(it.name)})`);
    }
    this.cur = null;

    // header
    this.out = head;
    this.w("-- Converted from Pawn (AMX Mod X) to xmod Lua by the xmod Pawn → Lua converter.");
    this.w("-- Review every TODO, then run `xmod check` before `xmod reload`. API: https://github.com/ghibolariuandrei97-del/xmod/wiki/Porting-from-AMXX");
    this.w("");
    if (this.needUtil) this.w(`local U = require("util")`);
    if (this.helpers.size) {
      this.w("-- helpers for Pawn behaviour");
      if (this.helpers.has("tr") && !this.hasDict) this.note("%L texts were converted to tr(id, \"KEY\") but the plugin has no register_dictionary — set the dictionary name at the top", "todo", 1);
      if (this.helpers.has("array")) this.w(`-- Pawn arrays start at 0 and are filled with zeros
local function amxx_array(n, m, fill)
  local t = {}
  if fill == nil then fill = 0 end
  for i = 0, n - 1 do
    if m then t[i] = amxx_array(m, nil, fill) else t[i] = fill end
  end
  return t
end`);
      if (this.helpers.has("cvar")) this.w(`-- register_cvar: xmod cvars are used by name
local function amxx_cvar(name, default)
  xmod.cvar.create(name, default)
  return name
end`);
      if (this.helpers.has("players")) this.w(`-- get_players(players, num, flags, team): a 0-based list like in Pawn
local function amxx_get_players(flags, team)
  flags = flags or ""
  local list, n = {}, 0
  for _, id in ipairs(xmod.player.all()) do
    local ok = true
    if flags:find("a", 1, true) and not xmod.player.alive(id) then ok = false end
    if flags:find("b", 1, true) and xmod.player.alive(id) then ok = false end
    if flags:find("c", 1, true) and xmod.player.is_bot(id) then ok = false end
    if flags:find("d", 1, true) and not xmod.player.is_bot(id) then ok = false end
    if flags:find("e", 1, true) and team then
      local t = xmod.player.team(id)
      if (team == "TERRORIST" and t ~= 1) or (team == "CT" and t ~= 2) or (team == "SPECTATOR" and t ~= 3) then ok = false end
    end
    if ok then list[n] = id; n = n + 1 end
  end
  return list, n
end`);
      if (this.helpers.has("replace")) this.w(`local function amxx_replace(s, what, with)
  local r = s:gsub(what:gsub("%p", "%%%0"), (with:gsub("%%", "%%%%")))
  return r
end`);
      if (this.helpers.has("parse")) this.w(`-- parse(text, a, len, b, len, ...): words, "quoted words" stay together
local function amxx_parse(text)
  local out, i, s = {}, 1, tostring(text)
  while i <= #s do
    local a, b = s:find("^%s+", i); if a then i = b + 1 end
    if i > #s then break end
    if s:sub(i, i) == '"' then
      local e = s:find('"', i + 1, true) or (#s + 1)
      out[#out + 1] = s:sub(i + 1, e - 1); i = e + 1
    else
      local e = s:find("%s", i) or (#s + 1)
      out[#out + 1] = s:sub(i, e - 1); i = e
    end
  end
  return table.unpack(out)
end`);
      if (this.helpers.has("hud")) this.w(`local amxx_hud = {}   -- set by set_hudmessage, used by show_hudmessage`);
      if (this.helpers.has("tr")) this.w(this.hasDict ? `local tr   -- the translator, loaded where the plugin called register_dictionary` : `local tr = require("translator").load(${luaStr("TODO_dictionary_name")})   -- ${"TODO"}: %L texts need a dictionary`);
      this.w("");
    }

    const parts = [head.join("\n"), glob.join("\n"), this.registerLine ?? "", fnsOut.join("\n"), initOut.join("\n"), regs.length ? "-- AMXX forwards → xmod events\n" + regs.join("\n") : ""];
    const lua = parts.filter((p) => p.trim()).join("\n\n").replace(/\n{3,}/g, "\n\n").trimEnd() + "\n";
    this.notes.sort((a, b) => a.line - b.line);
    return { lua, notes: this.notes, stats: { functions: funcs, mapped: this.mapped, todos: this.notes.filter((n) => n.level === "todo").length } };
  }

  params(ps: Param[], f: FnInfo): string[] {
    const names = ps.map((p) => (p.rest ? "..." : safe(p.name)));
    switch (f.role) {
      case "say": case "cmd": return [names[0] ?? "id", "args"];
      case "srv": return ["args"];
      case "chat": return [names[0] ?? "id", "chat_text", "team_only"];
      case "msg": return ps.length >= 3 ? [names[0], names[1], names[2], "msg_args"] : ["_", "_", names[0] ?? "_", "msg_args"];
      case "menu": return [names[0] ?? "id", names[1] ?? "menu", names[2] ?? "item"];
      default: return names;
    }
  }

  pp(text: string) {
    const m = text.match(/^#\s*(\w+)\s*(.*)$/); if (!m) { this.w(`-- ${text}`); return; }
    const [, dir, rest] = m;
    if (dir === "include" || dir === "tryinclude") {
      const inc = rest.replace(/[<>"]/g, "").trim();
      const libs: Record<string, string> = { amxmodx: "", amxmisc: "", fun: "", cstrike: "", hamsandwich: "", fakemeta: "", engine: "", reapi: "", nvault: "", sqlx: "", fakemeta_util: "", hamsandwich_util: "", xs: "", csx: "", dhudmessage: "", colorchat: "" };
      if (inc in libs) { this.w(`-- #include <${inc}>: built into xmod`); return; }
      this.w(`-- #include <${inc}>`); this.note(`#include <${inc}>: include files are not converted — convert that file too and load it with require()`, "todo"); return;
    }
    if (dir === "define") {
      const dm = rest.match(/^(\w+)(\([^)]*\))?\s*(.*)$/);
      if (!dm) return;
      const [, name, params, val] = dm;
      if (params) {
        // function-like macro whose body is one expression → a Lua function
        const ps = params.slice(1, -1).split(",").map((x) => x.trim());
        if (ps.every((x) => /^%\d$/.test(x)) && val.trim()) {
          try {
            const body = val.replace(/%(\d)/g, "p$1");
            const e = new Parser(body).cond();
            const pn = ps.map((x) => "p" + x.slice(1));
            this.scopes.push(new Map(pn.map((n) => [n, { kind: "n" as Kind }])));
            const k = this.kindOf(e); const code = k === "b" ? this.ex(e) : this.ex(e);
            this.scopes.pop();
            this.fns.set(name, { name, params: pn.map((n) => ({ name: n, ref: false, arr: 0 })), role: null, ret: k === "?" ? "n" : k });
            this.deferred.push(`-- #define ${name}${params} ${val.trim()}`, `function ${safe(name)}(${pn.join(", ")}) return ${code} end`);
            return;
          } catch { /* fall through */ }
        }
        this.w(`-- #define ${name}${params} ${val}`); this.note(`macro ${name}${params} is not converted — write it as a Lua function`); return;
      }
      if (!val.trim()) { this.w(`-- #define ${name}`); return; }
      try {
        const p = new Parser(val); const e = p.cond();
        const k = this.kindOf(e);
        this.declare(name, { kind: k === "?" ? "n" : k }); this.knownGlobals.add(name);
        this.w(`local ${safe(name)} = ${this.ex(e)}`); this.localCount++;
      } catch { this.w(`-- #define ${name} ${val}`); this.note(`#define ${name} could not be converted`); }
      return;
    }
    if (dir === "pragma" || dir === "if" || dir === "endif" || dir === "else" || dir === "elseif" || dir === "undef" || dir === "assert" || dir === "emit") { this.w(`-- ${text}`); return; }
    this.w(`-- ${text}`);
  }

  enumItem(it: Extract<Item, { k: "enum" }>) {
    let val = 0; let explicit: string | null = null; const lines: string[] = [];
    const incOp = it.incr?.op ?? "+=";
    const incV = it.incr ? Number(this.ex(it.incr.v)) || 1 : 1;
    for (const x of it.items) {
      let expr: string;
      if (x.v) { expr = this.ex(x.v); const n = Number(expr); if (Number.isFinite(n)) { val = n; explicit = null; } else { explicit = expr; } }
      expr = explicit ?? String(val);
      lines.push(`local ${safe(x.name)} = ${expr}`); this.localCount++;
      this.declare(x.name, { kind: "n" }); this.knownGlobals.add(x.name);
      const size = x.size ? Number(this.ex(x.size)) || 1 : 1;
      if (explicit) { explicit = `${explicit} + ${size}`; continue; }
      if (incOp === "<<=") val = val << incV; else if (incOp === "*=") val = val * incV; else val += x.size ? size : incV;
    }
    if (it.name && it.name !== "_") { lines.push(`local ${safe(it.name)} = ${explicit ?? val}   -- size of enum ${it.name}`); this.declare(it.name, { kind: "n" }); this.knownGlobals.add(it.name); }
    for (const l of lines) this.w(l);
  }
}

// a mapped expression used as a statement must be a call in Lua
function asStatement(r: string): string {
  const todo = r.match(/^(--\[\[[\s\S]*\]\]) nil$/); if (todo) return todo[1];
  if (/^[\w.:]+\(.*\)$/s.test(r) && !/^\(/.test(r)) return r;
  return `local _ = ${r}`;
}
const baseName = (e: Expr): string | undefined => (e.k === "id" ? e.name : e.k === "idx" ? baseName(e.e) : undefined);

export function luaStr(s: string): string {
  let o = "\"";
  for (const ch of s) {
    const c = ch.charCodeAt(0);
    if (ch === "\\") o += "\\\\"; else if (ch === "\"") o += "\\\""; else if (ch === "\n") o += "\\n"; else if (ch === "\t") o += "\\t"; else if (ch === "\r") o += "\\r";
    else if (c === 1 || c === 3 || c === 4) o += "^" + c;   // AMXX colour codes: xmod reads ^1 ^3 ^4 as text
    else if (c === 2) o += "^3";
    else if (c < 32) o += "\\" + c;
    else o += ch;
  }
  return o + "\"";
}

// ================= API table =================
type A = (Expr | null)[];
interface Map_ { ex?: (a: A, E: Emitter) => string | undefined; st?: (a: A, E: Emitter) => string | undefined; ret?: Kind; util?: boolean }
const X = (E: Emitter, e: Expr | null | undefined) => E.ex(e ?? null);
const fmt = (E: Emitter, a: A, from: number) => {
  const f = a[from]; let rest = a.slice(from + 1);
  if (!f) return '""';
  let fs = f.k === "str" ? f.v : null;
  const args: string[] = [];
  if (fs !== null && /%L/.test(fs)) {
    // %L takes two arguments (language id, key) → tr(id, key) from the translator library
    E.helpers.add("tr");
    let out = "", k = 0;
    for (let i = 0; i < fs.length; i++) {
      if (fs[i] !== "%") { out += fs[i]; continue; }
      const m = fs.slice(i).match(/^%[-+ #0]*\d*(?:\.\d+)?([a-zA-Z%])/);
      if (!m) { out += "%%"; continue; }
      if (m[1] === "%") { out += "%%"; i += 1; continue; }
      if (m[1] === "L") { args.push(`tr(${E.ex(rest[k] ?? null)}, ${E.ex(rest[k + 1] ?? null)})`); k += 2; out += "%s"; }
      else { args.push(E.ex(rest[k] ?? null)); k += 1; out += m[0].replace(/i$/, "d"); }
      i += m[0].length - 1;
    }
    args.push(...rest.slice(k).map((x) => E.ex(x)));
    fs = out; rest = [];
    return args.length ? `string.format(${luaStr(fs)}, ${args.join(", ")})` : luaStr(fs.replace(/%%/g, "%"));
  }
  if (!rest.length) return E.ex(f);
  return `string.format(${[f, ...rest].map((x) => E.ex(x)).join(", ")})`;
};
const fnRef = (E: Emitter, e: Expr | null | undefined) => {
  if (e?.k === "str") { if (!E.fns.has(e.v)) E.note(`callback "${e.v}" is not defined in this file`); return safe(e.v); }
  return E.ex(e ?? null);
};
const letters = (E: Emitter, e: Expr | null | undefined): string => {
  if (!e) return '""';
  if (e.k === "id" && e.name in ADMIN) return `"${ADMIN[e.name]}"`;
  if (e.k === "bin" && e.op === "|") return `"${(letters(E, e.l) + letters(E, e.r)).replace(/"/g, "")}"`;
  if (e.k === "num" && (e.v === "-1" || e.v === "0")) return '""';
  return `"${E.ex(e)}"`;
};
const vecOut = (E: Emitter, outs: A) => {
  if (outs.length === 1 && outs[0]?.k === "id" && E.lookup(outs[0].name)?.kind === "a") { const v = X(E, outs[0]); return `${v}[0], ${v}[1], ${v}[2]`; }
  return outs.map((x) => X(E, x)).join(", ");
};
const assignOut = (target: Expr | null | undefined, E: Emitter, value: string) => (target ? `${E.ex(target)} = ${value}` : value);
const P = (fn: string, ret: Kind = "n"): Map_ => ({ ex: (a, E) => `xmod.player.${fn}(${a.map((x) => X(E, x)).join(", ")})`, ret });

const CALLS: Record<string, Map_> = {
  // ---- plugin & commands
  register_plugin: { st: (a, E) => { E.registerLine = `xmod.register(${a.map((x) => X(E, x)).join(", ")})`; return ""; } },
  register_clcmd: { st: (a, E) => {
    const cmd = a[0]?.k === "str" ? a[0].v : null;
    if (cmd === "say") return `xmod.on("chat", ${fnRef(E, a[1])})`;
    if (cmd === "say_team") { E.note('register_clcmd("say_team", …): the xmod "chat" event covers say and say_team (3rd argument team_only)', "info"); return `-- (say_team: covered by the "chat" event)`; }
    const sm = cmd?.match(/^say(_team)? (.+)$/);
    if (sm) { if (sm[1]) E.note(`"say_team ${sm[2]}" — xmod.cmd.say covers say and say_team; the say_team registration was merged`, "info"); return sm[1] ? `-- (say_team ${sm[2]}: covered by xmod.cmd.say)` : `xmod.cmd.say(${luaStr(sm[2])}, ${letters(E, a[2])}, ${fnRef(E, a[1])})`; }
    return `xmod.cmd.client(${X(E, a[0])}, ${letters(E, a[2])}, ${fnRef(E, a[1])}${a[3] ? ", " + X(E, a[3]) : ""})`;
  } },
  register_concmd: { util: true, st: (a, E) => `U.cmd(${X(E, a[0])}, ${letters(E, a[2])}, ${fnRef(E, a[1])}${a[3] ? ", " + X(E, a[3]) : ""})` },
  register_srvcmd: { st: (a, E) => `xmod.cmd.server(${X(E, a[0])}, ${fnRef(E, a[1])}${a[2] ? ", " + X(E, a[2]) : ""})` },
  cmd_access: { ex: (_a, E) => { E.note("cmd_access(): xmod.cmd checks the access flags itself — check args.n for the argument count", "info"); return "true"; }, ret: "b" },
  read_argv: { st: (a, E) => (E.cur?.role === "chat" ? `${X(E, a[1])} = ${X(E, a[0])} == 1 and chat_text or ""` : `${X(E, a[1])} = args[${X(E, a[0])}] or ""`), ex: (a, E) => (a.length <= 1 ? `(tonumber(args[${X(E, a[0])}]) or 0)` : undefined) },
  read_argv_int: { ex: (a, E) => `(tonumber(args[${X(E, a[0])}]) or 0)` },
  read_argv_float: { ex: (a, E) => `(tonumber(args[${X(E, a[0])}]) or 0.0)`, ret: "f" },
  read_args: { st: (a, E) => (E.cur?.role === "chat" ? `${X(E, a[0])} = chat_text` : `${X(E, a[0])} = args.text or ""`) },
  read_argc: { ex: () => "(args.n + 1)" },
  remove_quotes: { st: (a, E) => (a[0]?.k === "idx" && E.kindOf(a[0].e) === "s" ? E.todo(`remove_quotes on a part of ${X(E, a[0].e)} — use string functions on the whole string`) : `${X(E, a[0])} = ${X(E, a[0])}:gsub('^"(.*)"$', "%1")`) },
  // ---- events & hooks
  register_event: { st: (a, E) => {
    if (a.length > 3) E.note(`register_event("${a[0]?.k === "str" ? a[0].v : "?"}", …) conditions ("1=0", …) are not converted — check msg_args in the handler`);
    return `xmod.on("message:" .. ${X(E, a[0])}, ${fnRef(E, a[1])})`.replace(/"message:" \.\. "([^"]+)"/, '"message:$1"');
  } },
  register_message: { st: (a, E) => `xmod.on("message:" .. ${X(E, a[0])}, ${fnRef(E, a[1])})`.replace(/"message:" \.\. "([^"]+)"/, '"message:$1"').replace(/"message:" \.\. get_user_msgid\("([^"]+)"\)/, '"message:$1"') },
  get_user_msgid: { ex: (a, E) => X(E, a[0]), ret: "s" },
  read_data: { st: (a, E) => (a.length > 1 ? `${X(E, a[1])} = msg_args[${X(E, a[0])}] or ""` : undefined), ex: (a, E) => `msg_args[${X(E, a[0])}]` },
  read_datanum: { ex: () => "#msg_args" },
  register_logevent: { st: (a, E) => E.todo(`register_logevent(${a[2] ? X(E, a[2]) : X(E, a[1])}, …): use reapi:CSGameRules_OnRoundFreezeEnd (round start), reapi:RoundEnd, or ModCreator MC.round.on() — handler ${fnRef(E, a[0])}`) },
  RegisterHam: { st: (a, E) => {
    const h = a[0]?.k === "id" ? a[0].name.replace(/^Ham_/, "").toLowerCase() : "?";
    const cls = a[1]?.k === "str" ? a[1].v : null;
    const post = a[3] && !(a[3].k === "num" && a[3].v === "0") && !(a[3].k === "id" && a[3].name === "false");
    if (!cls) return `xmod.on("ham:${h}:" .. ${X(E, a[1])}${post ? ' .. ":post"' : ""}, ${fnRef(E, a[2])})`;
    return `xmod.on("ham:${h}:${cls}${post ? ":post" : ""}", ${fnRef(E, a[2])})`;
  } },
  RegisterHamPlayer: { st: (a, E) => {
    const h = a[0]?.k === "id" ? a[0].name.replace(/^Ham_/, "").toLowerCase() : "?";
    const post = a[2] && !(a[2].k === "num" && a[2].v === "0");
    return `xmod.on("ham:${h}:player${post ? ":post" : ""}", ${fnRef(E, a[1])})`;
  } },
  DisableHamForward: { st: (_a, E) => E.todo("DisableHamForward: keep a flag and return early in the handler, or use xmod.off") },
  EnableHamForward: { st: (_a, E) => E.todo("EnableHamForward: see DisableHamForward") },
  SetHamParamFloat: { st: (a, E) => `xmod.hook.set_arg(${X(E, a[0])} - 1, ${X(E, a[1])})`.replace(/(\d+) - 1,/, (_, n) => `${Number(n) - 1},`) },
  SetHamParamInteger: { st: (a, E) => `xmod.hook.set_arg(${X(E, a[0])} - 1, ${X(E, a[1])})`.replace(/(\d+) - 1,/, (_, n) => `${Number(n) - 1},`) },
  SetHamParamEntity: { st: (a, E) => `xmod.hook.set_arg(${X(E, a[0])} - 1, ${X(E, a[1])})`.replace(/(\d+) - 1,/, (_, n) => `${Number(n) - 1},`) },
  SetHamParamVector: { st: (a, E) => `xmod.hook.set_arg(${X(E, a[0])} - 1, ${X(E, a[1])})`.replace(/(\d+) - 1,/, (_, n) => `${Number(n) - 1},`) },
  RegisterHookChain: { st: (a, E) => {
    const h = a[0]?.k === "id" ? a[0].name.replace(/^RG_/, "") : "?";
    const post = a[2] && !(a[2].k === "num" && a[2].v === "0") && !(a[2].k === "id" && a[2].name === "false");
    return `xmod.on("reapi:${h}${post ? ":post" : ""}", ${fnRef(E, a[1])})`;
  } },
  SetHookChainArg: { st: (a, E) => `xmod.hook.set_arg(${X(E, a[0])} - 1, ${X(E, a[2])})`.replace(/(\d+) - 1,/, (_, n) => `${Number(n) - 1},`) },
  SetHookChainReturn: { st: (a, E) => E.todo(`SetHookChainReturn: return xmod.HC_SUPERCEDE, ${X(E, a[1])} from the handler`) },
  register_forward: { st: (a, E) => {
    const n = a[0]?.k === "id" ? a[0].name : "?";
    if (FM_EVENTS[n]) return `xmod.on("${FM_EVENTS[n]}", ${fnRef(E, a[1])})`;
    return E.todo(`register_forward(${n}, …) has no direct xmod event — see the Events page or use Codex`);
  } },
  register_think: { st: (a, E) => `xmod.on("think:" .. ${X(E, a[0])}, ${fnRef(E, a[1])})`.replace(/"think:" \.\. "([^"]+)"/, '"think:$1"') },
  register_touch: { st: (a, E) => `xmod.on("touch:" .. ${X(E, a[0])}, ${fnRef(E, a[2])})`.replace(/"touch:" \.\. "([^"]+)"/, '"touch:$1"') },
  // ---- tasks
  set_task: { st: (a, E) => {
    const flags = a[5]?.k === "str" ? a[5].v : "";
    const id = a[2] ? X(E, a[2]) : null;
    const hasData = a[3] && a[3].k !== "hole" && !(a[3].k === "str" && a[3].v === "");
    const extra = hasData ? [X(E, a[3]), id ?? "0"] : id && a[2]?.k !== "hole" ? [id] : [];
    const tail = extra.length ? ", " + extra.join(", ") : "";
    if (flags.includes("b")) return `xmod.timer.every(${X(E, a[0])}, ${fnRef(E, a[1])}${tail})`;
    if (flags.includes("a")) return `xmod.timer.times(${X(E, a[6])}, ${X(E, a[0])}, ${fnRef(E, a[1])}${tail})`;
    if (flags.includes("c") || flags.includes("d")) E.note('set_task flags "c"/"d" (before map end) are not converted');
    return `xmod.timer.after(${X(E, a[0])}, ${fnRef(E, a[1])}${tail})`;
  } },
  remove_task: { st: (a, E) => E.todo(`remove_task(${X(E, a[0])}): keep the id returned by xmod.timer.after/every and call xmod.timer.cancel(id)`) },
  change_task: { st: (_a, E) => E.todo("change_task: cancel the timer and start a new one") },
  task_exists: { ex: (a, E) => `(${E.todo(`task_exists(${X(E, a[0])}): keep the timer id and test it yourself`)} false)`, ret: "b" },
  // ---- players
  get_user_name: { st: (a, E) => assignOut(a[1], E, `xmod.player.name(${X(E, a[0])})`) },
  get_user_authid: { st: (a, E) => assignOut(a[1], E, `xmod.player.steamid(${X(E, a[0])})`) },
  get_user_ip: { st: (a, E) => assignOut(a[1], E, a[3] && !(a[3].k === "num" && a[3].v === "0") ? `xmod.player.ip(${X(E, a[0])}):match("^[^:]+")` : `xmod.player.ip(${X(E, a[0])})`) },
  get_user_userid: P("userid"),
  is_user_connected: P("connected", "b"), is_user_alive: P("alive", "b"), is_user_bot: P("is_bot", "b"),
  is_user_connecting: { ex: (a, E) => `(xmod.player.connected(${X(E, a[0])}) and not xmod.player.ingame(${X(E, a[0])}))`, ret: "b" },
  is_user_hltv: { ex: () => "false", ret: "b" },
  is_user_admin: { ex: (a, E) => `(xmod.player.access(${X(E, a[0])}) & ~${flagMask("z")}) ~= 0`, ret: "b" },
  get_user_health: P("health"), set_user_health: P("set_health"), get_user_armor: P("armor"), set_user_armor: P("set_armor"),
  get_user_frags: P("frags"), set_user_frags: P("set_frags"),
  cs_get_user_money: P("money"), cs_set_user_money: P("set_money"),
  cs_get_user_team: P("team"), cs_set_user_team: { ex: (a, E) => `xmod.player.set_team(${X(E, a[0])}, ${X(E, a[1])})` },
  get_user_team: { st: (a, E) => (a.length > 1 ? `${X(E, a[1])} = xmod.player.team_name(xmod.player.team(${X(E, a[0])}))` : undefined), ex: (a, E) => `xmod.player.team(${X(E, a[0])})` },
  user_kill: { ex: (a, E) => `xmod.player.kill(${X(E, a[0])})` },
  user_silentkill: { ex: (a, E) => `xmod.player.kill(${X(E, a[0])})` },
  give_item: P("give_item"), fm_give_item: P("give_item"), ham_give_weapon: P("give_item"), rg_give_item: { ex: (a, E) => `xmod.player.give_item(${X(E, a[0])}, ${X(E, a[1])})` },
  strip_user_weapons: P("strip_weapons"), fm_strip_user_weapons: P("strip_weapons"), rg_remove_all_items: P("strip_weapons"),
  get_user_flags: { ex: (a, E) => `xmod.player.access(${X(E, a[0])})` },
  set_user_flags: { ex: (a, E) => `xmod.player.set_access(${X(E, a[0])}, xmod.player.access(${X(E, a[0])}) | ${X(E, a[1])})` },
  remove_user_flags: { ex: (a, E) => `xmod.player.set_access(${X(E, a[0])}, xmod.player.access(${X(E, a[0])}) & ~${X(E, a[1])})` },
  access: { ex: (a, E) => `xmod.player.has_access(${X(E, a[0])}, ${letters(E, a[1]) !== '""' && a[1]?.k === "id" && a[1].name in ADMIN ? letters(E, a[1]) : X(E, a[1])})`, ret: "b" },
  get_user_origin: { st: (a, E) => `${X(E, a[1])}[0], ${X(E, a[1])}[1], ${X(E, a[1])}[2] = xmod.player.origin(${X(E, a[0])})` },
  get_user_info: { st: (a, E) => `${X(E, a[2])} = xmod.player.infokey(${X(E, a[0])}, ${X(E, a[1])})` },
  set_user_info: { ex: (a, E) => `xmod.player.set_infokey(${X(E, a[0])}, ${X(E, a[1])}, ${X(E, a[2])})` },
  get_user_ping: { st: (a, E) => `${X(E, a[1])}, ${X(E, a[2])} = xmod.player.ping(${X(E, a[0])})` },
  get_maxplayers: { ex: () => "xmod.maxplayers()" },
  get_playersnum: { ex: () => "#xmod.player.all()" },
  get_players: { st: (a, E) => { E.helpers.add("players"); return `${X(E, a[0])}, ${X(E, a[1])} = amxx_get_players(${a[2] ? X(E, a[2]) : '""'}${a[3] ? ", " + X(E, a[3]) : ""})`; } },
  cmd_target: { util: true, ex: (a, E) => { if (a[2]) E.note("cmd_target() flags (immunity, alive, no bots…) are not converted — check them after U.target1()", "info"); return `(U.target1(${X(E, a[0])}, ${X(E, a[1])}) or 0)`; } },
  find_player: { ex: (a, E) => `(xmod.player.find(${X(E, a[1])}) or 0)` },
  // ---- messages
  client_print: { ex: (a, E) => {
    const where = a[1]?.k === "id" ? a[1].name : "print_chat";
    const text = fmt(E, a, 2);
    if (where === "print_chat") return `xmod.msg.chat(${X(E, a[0])}, ${text})`;
    return `xmod.msg.print(${X(E, a[0])}, ${CONSTS[where]?.[0] ?? '"console"'}, ${text})`;
  } },
  client_print_color: { ex: (a, E) => `xmod.msg.chat(${X(E, a[0])}, ${fmt(E, a, 2)})` },
  ColorChat: { ex: (a, E) => `xmod.msg.chat(${X(E, a[0])}, "^4" .. ${fmt(E, a, 2)})` },
  console_print: { ex: (a, E) => `xmod.msg.print(${X(E, a[0])}, "console", ${fmt(E, a, 1)})` },
  server_print: { ex: (a, E) => `xmod.server_print(${fmt(E, a, 0)})` },
  set_hudmessage: { st: (a, E) => {
    E.helpers.add("hud");
    const f: string[] = [];
    const names: [number, string][] = [[0, "r"], [1, "g"], [2, "b"], [3, "x"], [4, "y"], [7, "hold"], [10, "channel"]];
    for (const [i, n] of names) if (a[i] && !(n === "channel" && a[i]!.k === "un" && a[i]!.op === "-")) f.push(`${n} = ${X(E, a[i])}`);
    return `amxx_hud = { ${f.join(", ")} }`;
  } },
  set_dhudmessage: { st: (a, E) => { E.helpers.add("hud"); const f: string[] = []; for (const [i, n] of [[0, "r"], [1, "g"], [2, "b"], [3, "x"], [4, "y"], [7, "hold"]] as [number, string][]) if (a[i]) f.push(`${n} = ${X(E, a[i])}`); return `amxx_hud = { ${f.join(", ")} }`; } },
  show_hudmessage: { ex: (a, E) => { E.helpers.add("hud"); return `xmod.msg.hud(${X(E, a[0])}, ${fmt(E, a, 1)}, amxx_hud)`; } },
  show_dhudmessage: { ex: (a, E) => { E.helpers.add("hud"); return `xmod.msg.hud(${X(E, a[0])}, ${fmt(E, a, 1)}, amxx_hud)`; } },
  ShowSyncHudMsg: { ex: (a, E) => { E.helpers.add("hud"); return `xmod.msg.hud(${X(E, a[0])}, ${fmt(E, a, 2)}, amxx_hud)`; } },
  CreateHudSyncObj: { ex: () => "0" },
  ClearSyncHud: { st: (_a, E) => E.todo("ClearSyncHud: send an empty xmod.msg.hud on the same channel") },
  // ---- server, cvars, misc
  server_cmd: { ex: (a, E) => `xmod.exec(${fmt(E, a, 0)})` },
  server_exec: { st: () => "" },
  client_cmd: { ex: (_a, E) => `${E.todo("client_cmd: clients cannot be forced to run commands; use xmod.msg / Nexus, or xmod.exec for server commands")} nil` },
  log_amx: { ex: (a, E) => `xmod.log(${fmt(E, a, 0)})` },
  log_message: { ex: (a, E) => `xmod.log(${fmt(E, a, 0)})` },
  log_to_file: { util: true, ex: (a, E) => `U.log(${X(E, a[0])}, ${fmt(E, a, 1)})` },
  get_mapname: { st: (a, E) => assignOut(a[0], E, "xmod.map()") },
  get_gametime: { ex: () => "xmod.time()", ret: "f" },
  get_systime: { ex: () => "os.time()" },
  get_timeleft: { util: true, ex: () => "U.timeleft()" },
  register_cvar: { ex: (a, E) => { E.helpers.add("cvar"); return `amxx_cvar(${X(E, a[0])}, ${X(E, a[1])})`; }, ret: "s" },
  create_cvar: { ex: (a, E) => { E.helpers.add("cvar"); return `amxx_cvar(${X(E, a[0])}, ${X(E, a[1])})`; }, ret: "s" },
  get_cvar_pointer: { ex: (a, E) => X(E, a[0]), ret: "s" },
  get_pcvar_num: { ex: (a, E) => `xmod.cvar.int(${X(E, a[0])})` },
  get_cvar_num: { ex: (a, E) => `xmod.cvar.int(${X(E, a[0])})` },
  get_pcvar_float: { ex: (a, E) => `xmod.cvar.num(${X(E, a[0])})`, ret: "f" },
  get_cvar_float: { ex: (a, E) => `xmod.cvar.num(${X(E, a[0])})`, ret: "f" },
  get_pcvar_bool: { ex: (a, E) => `(xmod.cvar.int(${X(E, a[0])}) ~= 0)`, ret: "b" },
  get_pcvar_string: { st: (a, E) => `${X(E, a[1])} = xmod.cvar.get(${X(E, a[0])})` },
  get_cvar_string: { st: (a, E) => `${X(E, a[1])} = xmod.cvar.get(${X(E, a[0])})` },
  set_pcvar_num: { ex: (a, E) => `xmod.cvar.set(${X(E, a[0])}, ${X(E, a[1])})` },
  set_pcvar_float: { ex: (a, E) => `xmod.cvar.set(${X(E, a[0])}, ${X(E, a[1])})` },
  set_pcvar_string: { ex: (a, E) => `xmod.cvar.set(${X(E, a[0])}, ${X(E, a[1])})` },
  set_cvar_num: { ex: (a, E) => `xmod.cvar.set(${X(E, a[0])}, ${X(E, a[1])})` },
  set_cvar_float: { ex: (a, E) => `xmod.cvar.set(${X(E, a[0])}, ${X(E, a[1])})` },
  set_cvar_string: { ex: (a, E) => `xmod.cvar.set(${X(E, a[0])}, ${X(E, a[1])})` },
  hook_cvar_change: { ex: (a, E) => `xmod.cvar.watch(${X(E, a[0])}, ${fnRef(E, a[1])})` },
  bind_pcvar_num: { st: (a, E) => E.todo(`bind_pcvar_num: read xmod.cvar.int(${X(E, a[0])}) where ${X(E, a[1])} is used, or update it with xmod.cvar.watch`) },
  precache_model: { ex: (a, E) => `xmod.precache.model(${X(E, a[0])})` },
  precache_sound: { ex: (a, E) => `xmod.precache.sound(${X(E, a[0])})` },
  precache_generic: { ex: (a, E) => `xmod.precache.generic(${X(E, a[0])})` },
  emit_sound: { ex: (a, E) => `xmod.sound.emit(${a.map((x) => X(E, x)).join(", ")})` },
  // ---- entities (scalar fields only)
  pev: { st: (a, E) => (a.length > 2 ? `${vecOut(E, a.slice(2))} = xmod.ent.get(${X(E, a[0])}, "${a[1]?.k === "id" ? a[1].name.replace(/^pev_/, "") : "?"}")` : undefined),
    ex: (a, E) => `xmod.ent.get(${X(E, a[0])}, "${a[1]?.k === "id" ? a[1].name.replace(/^pev_/, "") : "?"}")` },
  set_pev: { ex: (a, E) => `xmod.ent.set(${X(E, a[0])}, "${a[1]?.k === "id" ? a[1].name.replace(/^pev_/, "") : "?"}", ${a.slice(2).map((x) => X(E, x)).join(", ")})` },
  entity_get_float: { ex: (a, E) => `xmod.ent.get(${X(E, a[0])}, "${a[1]?.k === "id" ? a[1].name.replace(/^EV_FL_/, "") : "?"}")`, ret: "f" },
  entity_set_float: { ex: (a, E) => `xmod.ent.set(${X(E, a[0])}, "${a[1]?.k === "id" ? a[1].name.replace(/^EV_FL_/, "") : "?"}", ${X(E, a[2])})` },
  entity_get_int: { ex: (a, E) => `xmod.ent.get(${X(E, a[0])}, "${a[1]?.k === "id" ? a[1].name.replace(/^EV_INT_/, "") : "?"}")` },
  entity_set_int: { ex: (a, E) => `xmod.ent.set(${X(E, a[0])}, "${a[1]?.k === "id" ? a[1].name.replace(/^EV_INT_/, "") : "?"}", ${X(E, a[2])})` },
  entity_get_vector: { st: (a, E) => `${vecOut(E, [a[2] ?? null])} = xmod.ent.get(${X(E, a[0])}, "${a[1]?.k === "id" ? a[1].name.replace(/^EV_VEC_/, "") : "?"}")` },
  entity_set_vector: { ex: (a, E) => `xmod.ent.set(${X(E, a[0])}, "${a[1]?.k === "id" ? a[1].name.replace(/^EV_VEC_/, "") : "?"}", ${X(E, a[2])}[0], ${X(E, a[2])}[1], ${X(E, a[2])}[2])` },
  get_msg_arg_int: { ex: (a, E) => `msg_args[${X(E, a[0])}]` }, get_msg_arg_float: { ex: (a, E) => `msg_args[${X(E, a[0])}]`, ret: "f" },
  get_msg_arg_string: { st: (a, E) => `${X(E, a[1])} = msg_args[${X(E, a[0])}]` },
  set_msg_arg_int: { st: (a, E) => E.todo(`set_msg_arg_int(${X(E, a[0])}, …): changing message arguments — see Hooks-Messages`) },
  set_msg_arg_string: { st: (a, E) => E.todo(`set_msg_arg_string(${X(E, a[0])}, …): changing message arguments — see Hooks-Messages`) },
  pev_valid: { ex: (a, E) => `xmod.ent.valid(${X(E, a[0])})`, ret: "b" },
  is_valid_ent: { ex: (a, E) => `xmod.ent.valid(${X(E, a[0])})`, ret: "b" },
  create_entity: { ex: (a, E) => `xmod.ent.create(${X(E, a[0])})` },
  remove_entity: { ex: (a, E) => `xmod.ent.remove(${X(E, a[0])})` },
  // ---- files (xmod.fs: paths relative to addons/xmod/, writes only under data/ and configs/)
  file_exists: { ex: (a, E) => { E.note("file_exists → xmod.fs.exists: paths are relative to addons/xmod/ (xmod.fs.exists_game for the mod folder)", "info"); return `xmod.fs.exists(${X(E, a[0])})`; }, ret: "b" },
  dir_exists: { ex: (a, E) => `xmod.fs.exists(${X(E, a[0])})`, ret: "b" },
  get_configsdir: { st: (a, E) => `${X(E, a[0])} = "configs"`, ex: () => '"configs"' },
  get_datadir: { st: (a, E) => `${X(E, a[0])} = "data"`, ex: () => '"data"' },
  get_localinfo: { st: (a, E) => E.todo(`get_localinfo(${X(E, a[0])}): xmod paths are relative to addons/xmod/ (configs/, data/)`) },
  write_file: { ex: (a, E) => { E.note("write_file(file, text, line): converted to an append with xmod.fs.write — line numbers are not supported", "todo"); return `xmod.fs.write(${X(E, a[0])}, ${X(E, a[1])} .. "\\n", true)`; } },
  read_file: { ex: (_a, E) => `${E.todo("read_file(line by line): read the whole file once with xmod.fs.read(path) and split it into lines")} nil` },
  fopen: { ex: (a, E) => `${E.todo(`fopen(${X(E, a[0])}): use xmod.fs.read / xmod.fs.write (whole files)`)} nil` },
  fgets: { ex: (_a, E) => `${E.todo("fgets: iterate over lines of xmod.fs.read(path) with :gmatch(\"[^\\n]+\")")} nil` },
  fputs: { ex: (_a, E) => `${E.todo("fputs: use xmod.fs.write(path, text, true)")} nil` },
  fprintf: { ex: (_a, E) => `${E.todo("fprintf: use xmod.fs.write(path, string.format(...), true)")} nil` },
  feof: { ex: () => "true", ret: "b" }, fclose: { st: () => "" },
  // ---- strings
  fmt: { ex: (a, E) => fmt(E, a, 0), ret: "s" },
  format: { st: (a, E) => `${X(E, a[0])} = ${fmt(E, a, 2)}` },
  formatex: { st: (a, E) => `${X(E, a[0])} = ${fmt(E, a, 2)}` },
  copy: { st: (a, E) => `${X(E, a[0])} = ${X(E, a[2])}` },
  add: { st: (a, E) => `${X(E, a[0])} = ${X(E, a[0])} .. ${X(E, a[2])}` },
  strlen: { ex: (a, E) => `#${E.ex(a[0] ?? null, 11)}` },
  equal: { ex: (a, E) => (a[2] ? `${E.ex(a[0] ?? null, 12)}:sub(1, ${X(E, a[2])}) == ${E.ex(a[1] ?? null, 12)}:sub(1, ${X(E, a[2])})` : `${E.ex(a[0] ?? null, 4)} == ${E.ex(a[1] ?? null, 4)}`), ret: "b" },
  equali: { ex: (a, E) => `${E.ex(a[0] ?? null, 12)}:lower() == ${E.ex(a[1] ?? null, 12)}:lower()`.replace(/^\("([^"]*)"\):lower\(\)/, (_, s) => `"${s.toLowerCase()}"`).replace(/== \("([^"]*)"\):lower\(\)$/, (_, s) => `== "${s.toLowerCase()}"`), ret: "b" },
  contain: { ex: (a, E) => `(${E.ex(a[0] ?? null, 12)}:find(${X(E, a[1])}, 1, true) or 0) - 1` },
  containi: { ex: (a, E) => `(${E.ex(a[0] ?? null, 12)}:lower():find(${E.ex(a[1] ?? null, 12)}:lower(), 1, true) or 0) - 1` },
  str_to_num: { ex: (a, E) => `(math.tointeger(tonumber(${X(E, a[0])})) or 0)` },
  str_to_float: { ex: (a, E) => `(tonumber(${X(E, a[0])}) or 0.0)`, ret: "f" },
  num_to_str: { st: (a, E) => `${X(E, a[1])} = tostring(${X(E, a[0])})` },
  float_to_str: { st: (a, E) => `${X(E, a[1])} = tostring(${X(E, a[0])})` },
  is_str_num: { ex: (a, E) => `${E.ex(a[0] ?? null, 12)}:match("^%d+$") ~= nil`, ret: "b" },
  strtolower: { st: (a, E) => `${X(E, a[0])} = ${E.ex(a[0] ?? null, 12)}:lower()` },
  strtoupper: { st: (a, E) => `${X(E, a[0])} = ${E.ex(a[0] ?? null, 12)}:upper()` },
  trim: { st: (a, E) => `${X(E, a[0])} = ${E.ex(a[0] ?? null, 12)}:match("^%s*(.-)%s*$")` },
  replace_all: { st: (a, E) => { E.helpers.add("replace"); return `${X(E, a[0])} = amxx_replace(${X(E, a[0])}, ${X(E, a[2])}, ${X(E, a[3])})`; } },
  replace_string: { st: (a, E) => { E.helpers.add("replace"); return `${X(E, a[0])} = amxx_replace(${X(E, a[0])}, ${X(E, a[2])}, ${X(E, a[3])})`; } },
  parse: { st: (a, E) => { E.helpers.add("parse"); const outs: string[] = []; for (let i = 1; i < a.length; i += 2) outs.push(X(E, a[i])); return `${outs.join(", ")} = amxx_parse(${X(E, a[0])})`; } },
  // ---- math
  random_num: { ex: (a, E) => `math.random(${X(E, a[0])}, ${X(E, a[1])})` },
  random: { ex: (a, E) => `math.random(0, ${E.ex(a[0] ?? null, 9)} - 1)` },
  random_float: { ex: (a, E) => `(${X(E, a[0])} + math.random() * (${X(E, a[1])} - ${X(E, a[0])}))`, ret: "f" },
  float: { ex: (a, E) => `(${X(E, a[0])} + 0.0)`, ret: "f" },
  floatround: { ex: (a, E) => {
    const m = a[1]?.k === "id" ? a[1].name : "floatround_round";
    if (m === "floatround_floor") return `math.floor(${X(E, a[0])})`;
    if (m === "floatround_ceil") return `math.ceil(${X(E, a[0])})`;
    if (m === "floatround_tozero") return `math.tointeger((math.modf(${X(E, a[0])})))`;
    return `math.floor(${E.ex(a[0] ?? null, 9)} + 0.5)`;
  } },
  floatabs: { ex: (a, E) => `math.abs(${X(E, a[0])})`, ret: "f" }, abs: { ex: (a, E) => `math.abs(${X(E, a[0])})` },
  floatsqroot: { ex: (a, E) => `math.sqrt(${X(E, a[0])})`, ret: "f" },
  floatpower: { ex: (a, E) => `(${X(E, a[0])} ^ ${X(E, a[1])})`, ret: "f" },
  floatmin: { ex: (a, E) => `math.min(${X(E, a[0])}, ${X(E, a[1])})`, ret: "f" }, floatmax: { ex: (a, E) => `math.max(${X(E, a[0])}, ${X(E, a[1])})`, ret: "f" },
  min: { ex: (a, E) => `math.min(${X(E, a[0])}, ${X(E, a[1])})` }, max: { ex: (a, E) => `math.max(${X(E, a[0])}, ${X(E, a[1])})` },
  clamp: { ex: (a, E) => `math.min(math.max(${X(E, a[0])}, ${a[1] ? X(E, a[1]) : "math.mininteger"}), ${a[2] ? X(E, a[2]) : "math.maxinteger"})` },
  charsmax: { ex: (a, E) => {
    const n = a[0] && baseName(a[0]); const inner = a[0]?.k === "idx";
    const d = n && (inner ? E.arrayDims2.get(n) : E.arrayDims.get(n));
    return d ? `${d} - 1` : `#${E.ex(a[0] ?? null, 11)}`;
  } },
  // ---- storage
  nvault_open: { ex: (a, E) => `xmod.vault.open(${X(E, a[0])})` },
  nvault_close: { st: () => "-- (nvault_close: not needed in xmod)" },
  nvault_get: { st: (a, E) => (a.length > 2 ? `${X(E, a[2])} = tostring(${E.ex(a[0] ?? null, 12)}:get(${X(E, a[1])}, ""))` : undefined), ex: (a, E) => `(tonumber(${E.ex(a[0] ?? null, 12)}:get(${X(E, a[1])}, 0)) or 0)` },
  nvault_set: { ex: (a, E) => `${E.ex(a[0] ?? null, 12)}:set(${X(E, a[1])}, ${X(E, a[2])})` },
  nvault_pset: { ex: (a, E) => `${E.ex(a[0] ?? null, 12)}:set(${X(E, a[1])}, ${X(E, a[2])})` },
  nvault_touch: { ex: (a, E) => `${E.ex(a[0] ?? null, 12)}:touch(${X(E, a[1])})` },
  nvault_remove: { st: (a, E) => E.todo(`nvault_remove(${X(E, a[1])}): see xmod.vault in API-Storage`) },
  nvault_prune: { st: (a, E) => E.todo(`nvault_prune: see v:prune in API-Storage (${X(E, a[0])})`) },
  // ---- menus
  menu_create: { ex: (a, E) => `${E.todo(`menu_create("${a[0]?.k === "str" ? a[0].v : "…"}"): rebuild the menu with require("menu").show(id, { title = …, items = { … }, on_select = … })`)} nil` },
  menu_additem: { st: (_a, E) => E.todo("menu_additem: add the item to the items table of require(\"menu\").show") },
  menu_display: { st: (_a, E) => E.todo("menu_display: call require(\"menu\").show(id, {…})") },
  menu_destroy: { st: () => "" },
  menu_item_getinfo: { st: (_a, E) => E.todo("menu_item_getinfo: on_select(id, label, value) gives the selected item") },
  menu_setprop: { st: () => "" },
  show_menu: { st: (_a, E) => E.todo("show_menu + register_menucmd: use require(\"menu\")") },
  register_menucmd: { st: (_a, E) => E.todo("register_menucmd: use require(\"menu\")") },
  register_menuid: { ex: () => "0" },
  // ---- dictionary
  register_dictionary: { st: (a, E) => { E.helpers.add("tr"); E.hasDict = true; E.note('register_dictionary: copy the AMXX file from data/lang/ to addons/xmod/lang/ — %L texts now use tr(id, "KEY")', "info"); return `tr = require("translator").load(${E.ex(a[0] ?? null).replace(/\.txt"$/, '"')})`; } },
};
