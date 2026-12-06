import { Link, Ext, BASE } from "../router";
import { I } from "../components/Icons";
import { Code, CodeTabs } from "../components/Code";
import { ArchDiagram } from "../components/Arch";
import { Reveal, Cta } from "../components/Layout";
import { REPO, WIKI, VERSION, wiki } from "../data/site";
import * as S from "../data/snippets";
import docs from "../data/docs-index.json";

const WHY = [
  { ico: I.bolt, t: "No compiler", d: "Plugins are plain .lua text files. Edit, type xmod reload, test. Errors show the exact line, its neighbours, a plain-language hint and \"did you mean …?\" for typos." },
  { ico: I.shield, t: "Safe by design", d: "Every plugin runs in its own sandbox. A watchdog aborts any call longer than 100 ms, memory is capped at 96 MB, and a plugin with 25 errors is disabled on its own. The server keeps running." },
  { ico: I.hook, t: "Everything is an event", d: "Engine events, user messages, Ham virtual hooks and ReGameDLL hookchains all use one function: xmod.on(…)." },
  { ico: I.db, t: "Real data types", d: "xmod.vault stores numbers, strings, booleans and nested tables: an nVault replacement with backups and checksums." },
  { ico: I.globe, t: "Async I/O", d: "SQLite, MySQL, HTTP(S) and TCP / UDP sockets run on worker threads with xmod_query. Nothing blocks the server." },
  { ico: I.monitor, t: "The client side", d: "Nexus draws real HUDs, windows, mouse menus and 3D shapes on players' screens, and can run sandboxed Lua on their PCs." },
];

const TOOLS = [
  { ico: I.terminal, t: "xcmd", d: "One stand-alone program: builds FTP-ready install folders, manages packages, live server monitor, tactical map and a world server browser.", to: wiki("xcmd") },
  { ico: I.ai, t: "AI knowledge files", d: "xmod_skills.md and its siblings ship with the packages: the whole API in a form you can give to an AI assistant to write plugins with you.", to: wiki("Home", "links") },
  { ico: I.log, t: "metalog", d: "Five log levels, Markdown log files per day, caller file:line on every line, and a master switch that turns all logging into empty functions.", to: wiki("Library-metalog") },
  { ico: I.code, t: "Pawn → Lua converter", d: "Paste an AMX Mod X plugin and get xmod Lua back, with every place that needs a human marked TODO. Runs in your browser.", to: "/converter" },
];

const DOC_PREVIEW = ["Your-First-Plugin", "Events", "API-Player", "Hooks-ReAPI", "NexusScript", "Porting-from-AMXX"];

export default function Home() {
  const preview = DOC_PREVIEW.map((p) => docs.find((d) => d.page === p)!).filter(Boolean);
  return (
    <>
      {/* 1. HERO */}
      <section className="hero">
        <div className="hero-bg" aria-hidden="true"><div className="orb o1" /><div className="orb o2" /><div className="orb o3" /></div>
        <div className="grid-bg" aria-hidden="true" />
        <div className="wrap hero-grid">
          <div>
            <Link to="/nexus" className="pill"><b>New</b> Nexus {VERSION.nexus}: Lua that runs on the player's PC <I.arrow width={14} /></Link>
            <h1>The next generation <span className="l2">of <span className="grad">GoldSrc modding.</span></span></h1>
            <p className="lead">
              A modern Lua 5.4 framework designed to redefine Counter-Strike 1.6 server development. xmod is a Metamod plugin that
              replaces the AMX Mod X Pawn virtual machine with Lua: plain text plugins, hot reload, sandboxing, async I/O and an
              extensible C++ architecture.
            </p>
            <div className="btns">
              <Link to="/docs" className="btn primary"><I.book width={18} /> Explore Documentation</Link>
              <Ext href={REPO} className="btn"><I.github width={18} /> View on GitHub</Ext>
            </div>
            <div className="hero-facts"><span>Lua 5.4</span><span>Windows + Linux</span><span>Stock CS or ReGameDLL</span><span>Hot reload</span></div>
          </div>
          <div style={{ display: "grid", gap: 14, minWidth: 0 }}>
            <Code code={S.WELCOME} title="addons/xmod/plugins/welcome.lua" glow />
            <Code code={S.CONSOLE} lang="sh" title="server console" className="term hide-sm" />
          </div>
        </div>
      </section>

      {/* stats */}
      <section className="section tight" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <Reveal className="stats">
            <div><b className="grad">Lua 5.4</b><span>embedded in a C++17 Metamod plugin</span></div>
            <div><b>5</b><span>C++ extensions: query, Codex, ModCreator, physics, xbots</span></div>
            <div><b>{docs.length}</b><span>wiki pages of documentation</span></div>
            <div><b>2</b><span>platforms: Windows and Linux, listen and dedicated</span></div>
          </Reveal>
        </div>
      </section>

      {/* video */}
      <section className="section tight" style={{ paddingTop: 0 }}>
        <div className="wrap">
          <Reveal className="head center">
            <div className="eyebrow">Watch</div>
            <h2>xmod in <span className="grad">90 seconds.</span></h2>
          </Reveal>
          <Reveal className="video-frame">
            <video controls preload="none" playsInline poster={`${BASE}media/xmod-presentation.jpg`} aria-label="xmod presentation video">
              <source src={`${BASE}media/xmod-presentation.mp4`} type="video/mp4" />
            </video>
          </Reveal>
        </div>
      </section>

      {/* 2. INTRO */}
      <section className="section">
        <div className="wrap split">
          <Reveal>
            <div className="eyebrow">What is xmod</div>
            <h2>A scripting platform for the servers we still love.</h2>
            <p className="lead">
              Counter-Strike 1.6 servers have been scripted in Pawn for two decades. xmod keeps everything server owners know —
              Metamod, admins in <code>users.ini</code>, ReGameDLL hookchains, AMXX dictionaries — and replaces the language and
              the runtime underneath.
            </p>
            <ul className="checks">
              <li><b>One Metamod plugin</b> (<code>xmod_mm_i386.so</code> / <code>xmod_mm.dll</code>) with an embedded Lua 5.4 VM.</li>
              <li><b>Plugins are text files</b> in <code>addons/xmod/plugins/</code>, listed in <code>plugins.ini</code>, just like AMXX.</li>
              <li><b>An AMXX-compatible admin system</b> ships as ordinary Lua plugins.</li>
              <li><b>Extensions in C++</b> add new namespaces without touching the core.</li>
            </ul>
          </Reveal>
          <Reveal delay={120}>
            <CodeTabs tabs={[{ label: "hp_for_kills.lua", code: S.LUA_HPK }, { label: "hp_for_kills.sma (AMXX)", code: S.PAWN_HPK, lang: "text" }]} />
          </Reveal>
        </div>
      </section>

      {/* 3. WHY */}
      <section className="section band">
        <div className="wrap">
          <Reveal className="head center">
            <div className="eyebrow">Why xmod</div>
            <h2>Built for the way you actually work.</h2>
            <p className="lead">Fast iteration, a server that does not crash because of one script, and the tools a modern developer expects.</p>
          </Reveal>
          <div className="grid g3">
            {WHY.map((w, i) => (
              <Reveal key={w.t} delay={i * 60} className="card hover">
                <div className="ico"><w.ico /></div>
                <h3>{w.t}</h3>
                <p>{w.d}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 4. ARCHITECTURE */}
      <section className="section">
        <div className="wrap">
          <div className="split" style={{ alignItems: "end", marginBottom: 40 }}>
            <Reveal>
              <div className="eyebrow">Core architecture</div>
              <h2>A small core. Everything else plugs in.</h2>
              <p className="lead">The core owns the Lua VM and the game: events, players, entities, messages, commands, cvars, timers, storage and native hooks.
                Everything else is a library, an extension or a client.</p>
            </Reveal>
            <Reveal delay={80}>
              <ul className="checks" style={{ marginTop: 0 }}>
                <li><b>Lua layer</b> — your plugins and libraries, each plugin in its own sandbox.</li>
                <li><b>xmod core</b> — the API under <code>xmod.*</code> (alias <code>x</code>), Ham and ReAPI hooks, AddToFullPack control.</li>
                <li><b>Extensions</b> — separate Metamod plugins that register <code>xmod.&lt;namespace&gt;.*</code> functions.</li>
                <li><b>Nexus</b> — built into the core; talks to the Nexus client on players' PCs.</li>
              </ul>
            </Reveal>
          </div>
          <Reveal className="window arch-wrap"><ArchDiagram /></Reveal>
          <div className="btns" style={{ marginTop: 24 }}>
            <Ext href={wiki("Core-Overview")} className="btn">Core overview <I.ext width={16} /></Ext>
          </div>
        </div>
      </section>

      {/* 5. LUA */}
      <section className="section band">
        <div className="wrap">
          <Reveal className="head">
            <div className="eyebrow">Lua 5.4 development</div>
            <h2>Real language. Real data structures.</h2>
            <p className="lead">Tables that grow, strings that are values, closures, coroutines. No buffers, no tags, no fixed-size arrays, no compile step.</p>
          </Reveal>
          <div className="grid g3">
            {[
              ["Strings are values", "local name = xmod.player.name(id)", "No new name[32]; get_user_name(id, name, 31)."],
              ["Tables grow", "local arr = {}", "No new arr[33]. Nested tables, arrays and maps in one type."],
              ["Timers take functions", "xmod.timer.after(2.0, fn, id)", "No set_task with a function name string."],
            ].map(([t, c, d], i) => (
              <Reveal key={t} delay={i * 60} className="card">
                <h3>{t}</h3>
                <p style={{ marginBottom: 14 }}>{d}</p>
                <code style={{ display: "block", padding: "10px 12px", whiteSpace: "pre-wrap" }}>{c}</code>
              </Reveal>
            ))}
          </div>
          <Reveal className="note blue" delay={100}>
            <span style={{ display: "block", marginTop: 0 }}>Coming from AMX Mod X? The <Ext href={wiki("Porting-from-AMXX")}>porting guide</Ext> maps every common Pawn function, forward and hook to its xmod equivalent.</span>
          </Reveal>
        </div>
      </section>

      {/* 6. NEXUS */}
      <section className="section">
        <div className="wrap split">
          <Reveal>
            <div className="eyebrow">Nexus {VERSION.nexus}</div>
            <h2>Your plugin, <span className="grad">on the player's screen.</span></h2>
            <p className="lead">Nexus is the client half of xmod. Its server side is built into the core; players install the Nexus <code>client.dll</code>.
              Players without it play normally.</p>
            <ul className="checks">
              <li><b>Classic Nexus:</b> real HUDs (any size, UTF-8, images), labels on players, mouse menus, keys without <code>bind</code>, camera, 3D shapes, lights, particles.</li>
              <li><b>NexusScript:</b> the server sends Lua that runs on the player's PC every frame, in a strict sandbox: windows, animated HUDs, radars.</li>
              <li><b>Safe:</b> no files, no commands, memory and time limits, and <code>nexus_lua 0</code> lets any player refuse scripts.</li>
            </ul>
            <div className="btns" style={{ marginTop: 28 }}>
              <Link to="/nexus" className="btn primary">Discover Nexus <I.arrow width={16} /></Link>
            </div>
          </Reveal>
          <Reveal delay={120}>
            <CodeTabs glow tabs={[{ label: "client/hello.lua", code: S.NEXUS_CLIENT }, { label: "plugins/hello.lua", code: S.NEXUS_SERVER }, { label: "classic HUD", code: S.NEXUS_CLASSIC }]} />
          </Reveal>
        </div>
      </section>

      {/* 7. DEV TOOLS */}
      <section className="section band">
        <div className="wrap">
          <Reveal className="head center">
            <div className="eyebrow">Developer tools</div>
            <h2>The tooling around the code.</h2>
          </Reveal>
          <div className="grid g4">
            {TOOLS.map((t, i) => (
              <Reveal key={t.t} delay={i * 60}>
                {t.to.startsWith("/") ? (
                  <Link to={t.to} className="card hover" style={{ height: "100%" }}>
                    <div className="ico"><t.ico /></div><h3>{t.t}</h3><p>{t.d}</p><span className="more">Open the converter <I.arrow width={14} /></span>
                  </Link>
                ) : (
                  <Ext href={t.to} className="card hover" style={{ height: "100%" }}>
                    <div className="ico"><t.ico /></div><h3>{t.t}</h3><p>{t.d}</p><span className="more">Read more <I.ext width={14} /></span>
                  </Ext>
                )}
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 8. CODE EXAMPLES */}
      <section className="section">
        <div className="wrap">
          <Reveal className="head">
            <div className="eyebrow">Code examples</div>
            <h2>What everyday code looks like.</h2>
            <p className="lead">Every snippet below comes from the xmod wiki.</p>
          </Reveal>
          <Reveal>
            <CodeTabs tabs={[
              { label: "ReAPI hooks", code: S.REAPI },
              { label: "SQL (xmod_query)", code: S.QUERY },
              { label: "Typed vault", code: S.VAULT },
              { label: "Translator", code: S.TRANSLATOR },
              { label: "metalog", code: S.METALOG },
            ]} />
          </Reveal>
        </div>
      </section>

      {/* 9. DOCS PREVIEW */}
      <section className="section band">
        <div className="wrap">
          <Reveal className="head" >
            <div className="eyebrow">Documentation</div>
            <h2>{docs.length} pages, from the first plugin to native hooks.</h2>
            <p className="lead">The documentation lives in the GitHub Wiki. Start anywhere:</p>
          </Reveal>
          <div className="grid g3">
            {preview.map((d, i) => (
              <Reveal key={d.page} delay={i * 50}>
                <Ext href={wiki(d.page)} className="card hover" style={{ height: "100%" }}>
                  <h3>{d.title}</h3>
                  <p>{d.summary}</p>
                  <span className="more">Open in the wiki <I.ext width={14} /></span>
                </Ext>
              </Reveal>
            ))}
          </div>
          <div className="btns" style={{ marginTop: 32 }}>
            <Link to="/docs" className="btn primary">Documentation portal <I.arrow width={16} /></Link>
            <Ext href={WIKI} className="btn">Open the wiki <I.ext width={16} /></Ext>
          </div>
        </div>
      </section>

      {/* 10. CTA */}
      <Cta />
    </>
  );
}
