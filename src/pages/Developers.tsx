import { Ext, Link } from "../router";
import { I } from "../components/Icons";
import { Code, CodeTabs } from "../components/Code";
import { PageHead, Reveal, Cta } from "../components/Layout";
import { REPO, WIKI, SITE_REPO, wiki } from "../data/site";
import * as S from "../data/snippets";

const LIFECYCLE = `
Metamod loads xmod
  └─ every plugin file runs top-to-bottom ONCE   (register events, commands, cvars — like plugin_init)
Per map:
  world spawn
  └─ precache                       (the ONLY place xmod.precache.* works)
  └─ ServerActivate → init(maxplayers)
  └─ after xmod.cfg was executed → config   (read cvars here — like plugin_cfg)
  └─ gameplay events …
  └─ map_end                        (ServerDeactivate)
xmod unloads → shutdown

xmod reload → new Lua state, every plugin file runs again, then init + config
`;

const WORKFLOW = [
  { n: "01", t: "Write", d: "A plugin is one .lua file in addons/xmod/plugins/. Register it in configs/plugins.ini." },
  { n: "02", t: "Check", d: "xmod check validates syntax and every xmod.* name without running anything." },
  { n: "03", t: "Reload", d: "xmod reload rebuilds the Lua state while the server keeps running. No map change, no restart." },
  { n: "04", t: "Debug", d: "Errors show the line, its neighbours and a hint. metalog writes Markdown logs with file:line." },
];

const ADV = [
  { ico: I.hook, t: "Hooks for everything", d: "Engine events, user messages, Ham virtual functions and ReGameDLL hookchains, all through xmod.on().", p: "Events" },
  { ico: I.cpu, t: "Native code with Codex", d: "When no hook exists: call, hook and patch native functions, read and write memory, with a fault guard.", p: "Codex" },
  { ico: I.cube, t: "Whole mods with ModCreator", d: "Entity classes, NPC AI, rounds, custom teams, objectives and weapons — in Lua.", p: "ModCreator" },
  { ico: I.monitor, t: "Client code with NexusScript", d: "Ship Lua to the player's PC: windows, HUDs, 3D drawing, in a sandbox.", p: "NexusScript" },
  { ico: I.db, t: "Async I/O", d: "SQL, HTTP and sockets without blocking a single frame.", p: "xmod-Query" },
  { ico: I.layers, t: "AddToFullPack", d: "Control per entity, per client, per frame what is sent — and profile it.", p: "API-Fullpack-Performance" },
];

export default function Developers() {
  return (
    <>
      <PageHead eyebrow="Developers" title={<>Build on xmod, <span className="grad">at every level.</span></>}>
        <p className="lead">Write plugins in Lua, reach native code from Lua, ship code to the client, or extend the platform in C++. All of it documented,
          all of it testable on a running server.</p>
        <nav className="anchor-nav" aria-label="On this page">
          <a href="#lua">Lua plugins</a><a href="#architecture">Plugin architecture</a><a href="#workflow">Workflow</a><a href="#advanced">Advanced</a>
          <a href="#extensions">C++ extensions</a><a href="#ai">AI-assisted</a><a href="#contribute">Contribute</a>
        </nav>
      </PageHead>

      <section className="section" id="lua">
        <div className="wrap split">
          <Reveal>
            <div className="eyebrow">Lua 5.4 development</div>
            <h2>A plugin is a text file.</h2>
            <p className="lead">The API is one table, <code>xmod</code>. Players and entities are plain integers. Vectors are three numbers.
              Handlers are functions. That's most of the mental model.</p>
            <ul className="checks">
              <li><b>Namespaces:</b> <code>player</code>, <code>ent</code>, <code>msg</code>, <code>cmd</code>, <code>cvar</code>, <code>timer</code>, <code>vault</code>, <code>kv</code>, <code>fs</code>, <code>sound</code>, <code>hook</code>…</li>
              <li><b>Libraries:</b> <code>require("menu")</code>, <code>require("vote")</code>, <code>require("json")</code>, <code>require("translator")</code>…</li>
              <li><b>Exports:</b> plugins can offer functions to each other.</li>
            </ul>
            <div className="btns" style={{ marginTop: 26 }}>
              <Ext href={wiki("Your-First-Plugin")} className="btn primary">Your first plugin <I.ext width={16} /></Ext>
              <Ext href={wiki("Function-Index")} className="btn">Function index <I.ext width={16} /></Ext>
            </div>
          </Reveal>
          <Reveal delay={100}>
            <CodeTabs tabs={[{ label: "welcome.lua", code: S.WELCOME }, { label: "vault", code: S.VAULT }, { label: "reapi", code: S.REAPI }]} />
          </Reveal>
        </div>
      </section>

      <section className="section band" id="architecture">
        <div className="wrap split rev">
          <Reveal>
            <div className="eyebrow">Plugin architecture</div>
            <h2>A predictable lifecycle.</h2>
            <p className="lead">Plugin files run once at load. Everything after that is an event. Each plugin has its own sandbox, its own errors and
              its own error counter.</p>
            <ul className="checks">
              <li><b>Watchdog:</b> any single script call longer than 100 ms is aborted (<code>xmod_script_timeout</code>).</li>
              <li><b>Memory:</b> 96 MB for the whole Lua state.</li>
              <li><b>Isolation:</b> a plugin with 25 errors is disabled; the others keep running. <code>xmod plugins</code> shows why.</li>
            </ul>
            <Ext href={wiki("Plugin-Lifecycle")} className="btn sm" style={{ marginTop: 22 }}>Plugin lifecycle in the wiki <I.ext width={14} /></Ext>
          </Reveal>
          <Reveal delay={100}><Code code={LIFECYCLE} lang="text" title="lifecycle" /></Reveal>
        </div>
      </section>

      <section className="section" id="workflow">
        <div className="wrap">
          <Reveal className="head center">
            <div className="eyebrow">Development workflow</div>
            <h2>Edit. Check. Reload. Repeat.</h2>
          </Reveal>
          <div className="grid g4">
            {WORKFLOW.map((w, i) => (
              <Reveal key={w.n} delay={i * 60} className="card">
                <div className="grad" style={{ fontFamily: "var(--mono)", fontWeight: 700, fontSize: "1.4rem", marginBottom: 10 }}>{w.n}</div>
                <h3>{w.t}</h3><p>{w.d}</p>
              </Reveal>
            ))}
          </div>
          <Reveal delay={80}><div style={{ marginTop: 22 }}><Code code={S.CONSOLE} lang="sh" title="server console" className="term" /></div></Reveal>
        </div>
      </section>

      <section className="section band" id="advanced">
        <div className="wrap">
          <Reveal className="head">
            <div className="eyebrow">For experienced developers</div>
            <h2>When plugins aren't enough.</h2>
          </Reveal>
          <div className="grid g3">
            {ADV.map((a, i) => (
              <Reveal key={a.t} delay={i * 50}>
                <Ext href={wiki(a.p)} className="card hover" style={{ height: "100%" }}><div className="ico"><a.ico /></div><h3>{a.t}</h3><p>{a.d}</p><span className="more">Docs <I.ext width={14} /></span></Ext>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section" id="extensions">
        <div className="wrap split">
          <Reveal>
            <div className="eyebrow">Extension development</div>
            <h2>Extend the platform in C++.</h2>
            <p className="lead">An extension is an ordinary Metamod plugin, loaded after xmod, that registers <code>xmod.&lt;namespace&gt;.*</code> functions.</p>
            <ul className="checks">
              <li><b>Sync functions</b> run on the game thread and must return fast.</li>
              <li><b>Async functions</b> run on worker threads, may block, and call a Lua callback on the game thread.</li>
              <li><b>Value trees</b> carry data across: nil, bool, 64-bit int, number, binary-safe string, array, map.</li>
              <li><b>Handles</b> are integers; jobs on the same handle run one at a time, in call order.</li>
              <li><b>Build:</b> every folder under <code>extensions/</code> with a <code>CMakeLists.txt</code> is built by the normal scripts.</li>
            </ul>
            <Ext href={wiki("Writing-Extensions")} className="btn sm" style={{ marginTop: 22 }}>Writing extensions <I.ext width={14} /></Ext>
          </Reveal>
          <Reveal delay={100}>
            <Code lang="text" title="extensions/xmod_demo/demo.cpp" code={`
#define XMOD_EXT_NAME    "xmod_demo"      // must be unique
#define XMOD_EXT_VERSION "1.0"
#include "xmod_ext_glue.h"                // Metamod entry points + the API

// sync:  xmod.demo.add(a, b) -> number
static void f_add(XmodCall *c, void *) {
    if (g_xmod->call_argc(c) < 2) { g_xmod->call_error(c, "usage: xmod.demo.add(a, b)"); return; }
    double a = g_xmod->val_get_num(g_xmod->call_arg(c, 0), 0);
    double b = g_xmod->val_get_num(g_xmod->call_arg(c, 1), 0);
    g_xmod->call_return(c, g_xmod->val_num(a + b));
}

static bool xext_init(const XmodApi *api, XmodExt *ext) {
    return api->register_func(ext, "demo", "add", f_add, nullptr);
}
static void xext_shutdown(void) {}
`} />
          </Reveal>
        </div>
      </section>

      <section className="section band" id="ai">
        <div className="wrap split rev">
          <Reveal>
            <div className="eyebrow">AI-assisted development</div>
            <h2>Documentation written for humans and for AI.</h2>
            <p className="lead">Every package ships a knowledge file with its complete API — the same facts as the wiki, in a form you can hand to an AI
              assistant so it writes correct xmod code instead of guessing.</p>
            <ul className="checks">
              <li><code>xmod_skills.md</code> — the core, libraries and Nexus</li>
              <li><code>codex_skills.md</code> — Codex</li>
              <li><code>modcreator_skills.md</code> — ModCreator</li>
              <li><code>physics_skills.md</code> — xmod_physics</li>
              <li><code>xmod_skills_bots.md</code> — xbots</li>
            </ul>
          </Reveal>
          <Reveal delay={100} className="card">
            <div className="ico"><I.ai /></div>
            <h3>How to use them</h3>
            <p>Attach the file to your conversation with an AI assistant and describe the plugin you want. Then run <code>xmod check</code> on what it
              wrote before <code>xmod reload</code> — it catches misspelled API names without running the code.</p>
          </Reveal>
        </div>
      </section>

      <section className="section" id="contribute">
        <div className="wrap">
          <Reveal className="head center">
            <div className="eyebrow">Contribution</div>
            <h2>xmod is open source.</h2>
            <p className="lead">The project lives on GitHub. Report problems, suggest features, share plugins.</p>
          </Reveal>
          <div className="grid g3">
            <Reveal className="card hover"><Ext href={`${REPO}/issues`} style={{ color: "inherit" }}><div className="ico"><I.shield /></div><h3>Report an issue</h3><p>Include the xmod version (<code>xmod version</code>), the platform, and the error report from the console.</p></Ext></Reveal>
            <Reveal className="card hover" delay={60}><Ext href={WIKI} style={{ color: "inherit" }}><div className="ico"><I.book /></div><h3>Improve the docs</h3><p>The wiki is written alongside the code. Corrections and new recipes are welcome.</p></Ext></Reveal>
            <Reveal className="card hover" delay={120}><Ext href={SITE_REPO} style={{ color: "inherit" }}><div className="ico"><I.code /></div><h3>This website</h3><p>The site is open source too: React, TypeScript and Vite, deployed to GitHub Pages.</p></Ext></Reveal>
          </div>
          <p className="muted center" style={{ marginTop: 28 }}>Porting an AMXX plugin? Start with <Ext href={wiki("Porting-from-AMXX")}>Coming from AMX Mod X</Ext> · or browse the <Link to="/docs">documentation portal</Link>.</p>
        </div>
      </section>
      <Cta />
    </>
  );
}
