import type { ReactNode } from "react";
import { Ext, Link } from "../router";
import { I } from "../components/Icons";
import { Code } from "../components/Code";
import { ArchDiagram } from "../components/Arch";
import { PageHead, Reveal, Cta } from "../components/Layout";
import { wiki } from "../data/site";
import * as S from "../data/snippets";

interface Feature { id: string; tag: string; title: string; short: string; tech: ReactNode; points?: ReactNode[]; code?: string; lang?: "lua" | "ini" | "sh" | "text"; file?: string; visual?: ReactNode; link: [string, string] }

const ADMIN_INI = `
; addons/xmod/configs/users.ini — the AMX Mod X format
"STEAM_0:1:12345678"  ""         "abcdefghijklmnopqrstu"  "ce"
"192.168.1.50"        ""         "abcdefghijklmnopqrstu"  "de"
"Andrew"              "secret"   "abcdefghijklmnopqrstu"  "a"
`;

const EXT_CPP = `
// sync:  xmod.demo.add(a, b) -> number   (game thread, must be fast)
static void f_add(XmodCall *c, void *) {
    double a = g_xmod->val_get_num(g_xmod->call_arg(c, 0), 0);
    double b = g_xmod->val_get_num(g_xmod->call_arg(c, 1), 0);
    g_xmod->call_return(c, g_xmod->val_num(a + b));
}

static bool xext_init(const XmodApi *api, XmodExt *ext) {
    return api->register_func(ext, "demo", "add", f_add, nullptr)
        && api->register_async(ext, "demo", "slow_upper", j_slow_upper, nullptr, 0);
}
`;

const CODEX = `
local cx = require("codex")
cx.ready(function(C)                 -- when Codex is attached
  cx.define(GAMEDATA)                -- describe native functions (signatures or symbols)
  cx.hook("SomeFunction")
end)
xmod.on("codex:SomeFunction", handler)   -- hooks are ordinary xmod events
`;

const XBOTS = `
-- bodyguard bots for VIP players (flag t)
xmod.on("xbots_target", function(bot, enemy)
  if xmod.player.has_access(enemy, "t") then return true end
end)

xmod.cmd.say("/guard", "t", function(id)
  local b = xmod.call("xbots.add", "Bodyguard", xmod.player.team(id) == 1 and "t" or "ct", 90, "careful")
  if b then xmod.timer.after(3, function() xmod.call("xbots.order", b, "follow", id, nil, nil, 600) end) end
end)
`;

const RELOAD = `
> xmod check      # syntax + every xmod.* name, without running anything
> xmod reload     # new Lua state, every plugin runs again, "init" and "config" fire
> xmod plugins    # what is loaded, and why a plugin is DISABLED
`;

const FEATURES: Feature[] = [
  { id: "lua", tag: "Language", title: "Modern Lua 5.4 scripting", short: "Plugins are plain .lua files: no compiler, no includes, no buffers.",
    tech: <>xmod embeds Lua 5.4 in a C++17 Metamod plugin. Everything the core offers lives in the global table <code>xmod</code> (alias <code>x</code>);
      libraries load with <code>require("name")</code>. Error reports show the failing line, its neighbours, a hint, the call chain and
      “did you mean …?” suggestions for misspelled API names.</>,
    code: S.WELCOME, file: "plugins/welcome.lua", link: ["Your-First-Plugin", "Your first plugin"] },
  { id: "metamod", tag: "Architecture", title: "Metamod framework architecture", short: "One Metamod plugin, loaded like any other, on Windows and Linux.",
    tech: <>xmod is <code>xmod_mm_i386.so</code> / <code>xmod_mm.dll</code>. It runs on dedicated and listen servers, with the stock CS 1.6 game
      DLL or ReGameDLL. Each plugin runs in its own sandbox; a watchdog aborts a script call that runs longer than 100 ms
      (<code>xmod_script_timeout</code>), the Lua state is capped at 96 MB, and a plugin that raises 25 errors is disabled while the others keep running.</>,
    visual: <div className="window arch-wrap compact"><ArchDiagram /></div>, link: ["Plugin-Lifecycle", "Plugin lifecycle & sandbox"] },
  { id: "reapi", tag: "Hooks", title: "Integrated ReAPI", short: "ReGameDLL hookchains as ordinary events — no separate module.",
    tech: <>With ReGameDLL_CS installed, every supported hookchain is available as <code>reapi:&lt;Hook&gt;</code> (pre) and
      <code> reapi:&lt;Hook&gt;:post</code>. They are maintained by the game DLL itself: no gamedata, no offsets. Change arguments with
      <code> xmod.hook.set_arg</code>, supercede with <code>return xmod.HC_SUPERCEDE, value</code>. Ham hooks (<code>ham:*</code>) work on stock CS too.</>,
    code: S.REAPI, file: "plugins/damage.lua", link: ["Hooks-ReAPI", "ReAPI hooks"] },
  { id: "reload", tag: "Workflow", title: "Hot Reload", short: "Change a file, type one command, test. The server keeps running.",
    tech: <><code>xmod reload</code> re-creates the Lua state, re-runs every plugin file, then fires <code>init</code> and <code>config</code>
      (not <code>precache</code>, which the engine only allows at map start). <code>xmod check</code> validates every plugin without running it.</>,
    code: RELOAD, lang: "sh", file: "server console", link: ["Plugin-Lifecycle", "Plugin lifecycle"] },
  { id: "query", tag: "Extension", title: "xmod Query", short: "Asynchronous SQLite, MySQL, HTTP(S) and TCP / UDP sockets.",
    tech: <><code>xmod_query</code> ships with xmod. Work runs on worker threads; your callback runs later on the game thread, so nothing blocks
      the server. Connection settings, credentials and allow-lists live in <code>configs/query.ini</code>: scripts ask for a profile by name
      and never see passwords.</>,
    code: S.QUERY, file: "plugins/points.lua", link: ["xmod-Query", "xmod_query"] },
  { id: "nexus", tag: "Client", title: "Nexus", short: "Real HUDs, windows and effects on players' screens — and Lua on their PCs.",
    tech: <>The server side is built into the core; players install the Nexus <code>client.dll</code>. Classic Nexus gives HUD elements, labels,
      animations, mouse menus, keys, camera, 3D shapes, lights and particles. Nexus 3.0 adds NexusScript: server-sent Lua running every frame on the
      player's PC in a strict sandbox. Players without the client play normally.</>,
    code: S.NEXUS_CLIENT, file: "client/hello/hello.lua", link: ["NexusScript", "NexusScript"] },
  { id: "xbots", tag: "Extension", title: "XBOTS", short: "Human-like bots: a native body and a Lua brain.",
    tech: <>The C++ body creates fake clients and runs every server frame: human-like aim, walking a navigation graph (A*, automatic map analyzer,
      learning from players), strafing, stuck recovery, vision traces. The Lua brain decides about ten times a second per bot: team plans,
      objectives, combat tactics, buying, hearing, orders, long-term memory and chat. An in-game editor draws the navigation graph.</>,
    code: XBOTS, file: "plugins/bodyguard.lua", link: ["xbots", "xbots"] },
  { id: "codex", tag: "Extension", title: "Codex", short: "Call, hook and patch any native function — the successor of Orpheu and Okapi.",
    tech: <>Codex reaches non-virtual functions, engine internals, functions without hookchains, hard-coded limits and raw memory, in the game DLL,
      the engine or any loaded module. It has automatic signatures, a resolution cache and a fault guard: a wrong definition does not crash the
      server. Use xmod's own events first; use Codex for everything they don't cover.</>,
    code: CODEX, file: "plugins/native.lua", link: ["Codex", "Codex"] },
  { id: "metalog", tag: "Library", title: "Metalog", short: "Logging and debugging that costs nothing when it is off.",
    tech: <>Five levels (<code>trace debug info warn error</code>) to the console and to Markdown files per logger and day in <code>data/logs/</code>,
      with the caller's <code>file.lua:line</code> on every line. The master switch turns every method into an empty function — and code wrapped
      with <code>log:fn()</code> never runs.</>,
    code: S.METALOG, file: "plugins/myplugin.lua", link: ["Library-metalog", "metalog"] },
  { id: "translator", tag: "Library", title: "Translator", short: "Every player reads texts in his own language.",
    tech: <>Dictionaries use the AMX Mod X format, so AMXX <code>data/lang/*.txt</code> files work unchanged. Players choose with
      <code> say /lang</code>; plurals follow each language's rule; <code>tr:chat(0, …)</code> sends every player the text in his language.</>,
    code: S.TRANSLATOR, file: "plugins/shop.lua", link: ["Library-translator", "translator"] },
  { id: "admin", tag: "Plugins", title: "Administration system", short: "AMXX-compatible admins, as ordinary Lua plugins you can read and change.",
    tech: <><code>admin.lua</code> reads <code>configs/users.ini</code> in the AMX Mod X format with the same access flags. Around it: admin commands
      (kick, ban, slay, map, cvar, rcon…), admin chat and gag, the <code>/admin</code> menu, votes, map manager, anti-flood, reserved slots.</>,
    code: ADMIN_INI, lang: "ini", file: "configs/users.ini", link: ["Admin-System", "Admin system"] },
  { id: "extensions", tag: "C++", title: "Extension ecosystem", short: "Add your own xmod.<namespace> functions in C++, without touching the core.",
    tech: <>An extension is an ordinary Metamod plugin loaded after xmod. Sync functions run on the game thread; async functions run on worker threads
      and call a Lua callback later. Data crosses as value trees; handles are integers, and jobs on the same handle run in order.
      xmod_query, Codex, ModCreator, xmod_physics and xbots are all built this way. Template: <code>extensions/xmod_hello/</code>.</>,
    code: EXT_CPP, lang: "text", file: "extensions/xmod_demo/demo.cpp", link: ["Writing-Extensions", "Writing extensions"] },
];

export default function Features() {
  return (
    <>
      <PageHead eyebrow="Features" title={<>Everything xmod does, <span className="grad">and how.</span></>}>
        <p className="lead">Each feature below is part of the current release and documented in the wiki. No roadmap items, no promises.</p>
        <nav className="anchor-nav" aria-label="Features on this page">
          {FEATURES.map((f) => <a key={f.id} href={"#" + f.id}>{f.title.replace("Modern ", "").replace(" architecture", "")}</a>)}
        </nav>
      </PageHead>
      <div className="wrap">
        {FEATURES.map((f, i) => (
          <section key={f.id} id={f.id} className="feature-block">
            <div className={f.visual ? "stack" : "split" + (i % 2 ? " rev" : "")}>
              <Reveal>
                <div className="tags" style={{ marginBottom: 16 }}><span className={"tag " + (i % 2 ? "violet" : "blue")}>{f.tag}</span></div>
                <h2>{f.title}</h2>
                <p className="lead" style={{ fontSize: "1.08rem" }}>{f.short}</p>
                <p className="tech">{f.tech}</p>
                <Ext href={wiki(f.link[0])} className="btn sm" style={{ marginTop: 10 }}>{f.link[1]} in the wiki <I.ext width={14} /></Ext>
              </Reveal>
              <Reveal delay={100}>{f.visual ?? <Code code={f.code!} lang={f.lang} title={f.file} />}</Reveal>
            </div>
          </section>
        ))}
        <section className="feature-block" id="more">
          <Reveal className="head"><h2>Also in the box</h2></Reveal>
          <div className="grid g3">
            {[
              ["xmod_physics", "Real physics with Jolt: the map is solid, objects roll, float and break, joints, drivable cars, a gravity gun — bullets and grenades push everything.", "Physics"],
              ["ModCreator", "Make whole mods in Lua: entity classes, NPC AI, rounds, custom teams and objectives, custom weapons.", "ModCreator"],
              ["Typed storage", "xmod.vault, xmod.kv and xmod.fs: typed vaults with backups and checksums, key-value stores, files.", "API-Storage"],
              ["Libraries", "util, menu, vote and json ship with the core, ready for require().", "Libraries"],
              ["AddToFullPack control", "Decide per entity, per client, per frame what is sent — and profile with xmod.stats.", "API-Fullpack-Performance"],
              ["User messages", "Observe, change or block DeathMsg, TextMsg, Money and every other user message.", "Hooks-Messages"],
              ["xcmd", "A stand-alone program to build install folders, manage packages and monitor a live server.", "xcmd"],
            ].map(([t, d, p], k) => (
              <Reveal key={t} delay={k * 50}>
                <Ext href={wiki(p)} className="card hover" style={{ height: "100%" }}><h3>{t}</h3><p>{d}</p><span className="more">Read more <I.ext width={14} /></span></Ext>
              </Reveal>
            ))}
          </div>
          <p className="muted" style={{ marginTop: 28 }}>Looking for packages? See the <Link to="/ecosystem">ecosystem catalog</Link>.</p>
        </section>
      </div>
      <Cta />
    </>
  );
}
