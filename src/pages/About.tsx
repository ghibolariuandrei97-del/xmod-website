import { Ext, Link } from "../router";
import { I } from "../components/Icons";
import { ArchDiagram } from "../components/Arch";
import { PageHead, Reveal, Cta } from "../components/Layout";
import { REPO, wiki } from "../data/site";

const PRINCIPLES = [
  { ico: I.bolt, t: "Fast iteration", d: "Text files and hot reload. The time between an idea and seeing it on a running server should be seconds." },
  { ico: I.shield, t: "The server comes first", d: "Sandboxes, a watchdog, memory caps and automatic disabling: one broken script must never take a server down." },
  { ico: I.layers, t: "A small, stable core", d: "The core owns the game and the Lua VM. Everything else — databases, native code, bots, mods — is an extension or a library." },
  { ico: I.users, t: "Respect what exists", d: "users.ini, access flags, AMXX dictionaries, ReGameDLL hookchains and Ham hooks keep working the way server owners know them." },
  { ico: I.book, t: "Documentation is part of the product", d: "Every feature ships with its wiki page and its knowledge-file entry, written together with the code." },
  { ico: I.lock, t: "Honest about limits", d: "What is tested, what is not, and what a feature cannot do is written down — in the docs and on this site." },
];

export default function About() {
  return (
    <>
      <PageHead eyebrow="About" title={<>Why xmod <span className="grad">exists.</span></>}>
        <p className="lead">xmod is an independent, open-source scripting platform for Counter-Strike 1.6 and GoldSrc servers — a modern alternative to
          building servers on AMX Mod X and Pawn.</p>
      </PageHead>

      <section className="section">
        <div className="wrap split" style={{ alignItems: "start" }}>
          <Reveal>
            <div className="eyebrow">What it is</div>
            <h2>A Metamod plugin with a Lua 5.4 heart.</h2>
            <p className="lead" style={{ fontSize: "1.05rem" }}>xmod replaces the AMX Mod X Pawn virtual machine with Lua 5.4. Plugins are plain <code>.lua</code> text
              files, there is nothing to compile, and <code>xmod reload</code> reloads every script while the server keeps running.</p>
            <p className="muted">Around the core grew an ecosystem: <Ext href={wiki("xmod-Query")}>xmod_query</Ext> for async SQL, HTTP and sockets;
              <Ext href={wiki("Codex")}> Codex</Ext> for native code; <Ext href={wiki("ModCreator")}>ModCreator</Ext> for whole mods;
              <Ext href={wiki("xbots")}> xbots</Ext> for human-like bots; <Link to="/nexus">Nexus</Link> for the player's screen;
              and <Ext href={wiki("xcmd")}>xcmd</Ext> for everything around a server.</p>
          </Reveal>
          <Reveal delay={100}>
            <div className="eyebrow">Why it was created</div>
            <h2>Pawn was designed for a different era.</h2>
            <p className="muted">AMX Mod X carried Counter-Strike servers for two decades, and it still works. But its language has fixed-size buffers, no real data
              structures and a compile step for every change; it was not designed for async I/O, for drawing on the client, or for protecting a
              server from its own scripts.</p>
            <p className="muted">xmod keeps what server owners rely on — Metamod, the admin format, ReGameDLL, Ham — and replaces the language and the runtime with
              something a developer today would choose: a real language, real data types, isolation, and an API designed in one piece.</p>
          </Reveal>
        </div>
      </section>

      <section className="section band">
        <div className="wrap">
          <Reveal className="head center">
            <div className="eyebrow">Philosophy</div>
            <h2>What guides the design.</h2>
          </Reveal>
          <div className="grid g3">
            {PRINCIPLES.map((p, i) => (
              <Reveal key={p.t} delay={i * 50} className="card"><div className="ico"><p.ico /></div><h3>{p.t}</h3><p>{p.d}</p></Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap split rev">
          <Reveal>
            <div className="eyebrow">Architecture</div>
            <h2>Where xmod sits.</h2>
            <p className="lead" style={{ fontSize: "1.05rem" }}>xmod runs inside the server like any Metamod plugin, next to — or instead of — AMX Mod X. It talks to the engine and
              the game DLL (stock CS 1.6 or ReGameDLL) through Metamod, and to players' PCs through Nexus.</p>
            <ul className="checks">
              <li><b>Goal:</b> the most productive way to script a GoldSrc server.</li>
              <li><b>Goal:</b> a server that survives its plugins.</li>
              <li><b>Goal:</b> reach every layer — game, engine, native code, client — from one language.</li>
            </ul>
          </Reveal>
          <Reveal delay={100} className="window arch-wrap compact"><ArchDiagram /></Reveal>
        </div>
      </section>

      <section className="section band">
        <div className="wrap">
          <Reveal className="head">
            <div className="eyebrow">The GoldSrc ecosystem</div>
            <h2>Built on the shoulders of the community.</h2>
            <p className="lead">xmod builds on the projects that keep Counter-Strike 1.6 alive, and does not try to replace them.</p>
          </Reveal>
          <div className="grid g3">
            <Reveal className="card"><h3>Metamod</h3><p>xmod and every xmod extension are Metamod plugins and load like any other.</p></Reveal>
            <Reveal className="card" delay={50}><h3>ReGameDLL_CS</h3><p>When it is installed, its hookchains become <code>reapi:*</code> events. Without it, Ham hooks and engine events still work.</p></Reveal>
            <Reveal className="card" delay={100}><h3>AMX Mod X</h3><p>Its admin format and dictionary files are read as they are, and the <Ext href={wiki("Porting-from-AMXX")}>porting guide</Ext> maps its API to xmod.</p></Reveal>
          </div>
          <p className="muted" style={{ marginTop: 28 }}>
            xmod is developed independently by Andrew (<Ext href="https://github.com/ghibolariuandrei97-del">ghibolariuandrei97-del</Ext>) and is not affiliated with Valve, AlliedModders or the ReHLDS / ReGameDLL projects.
            Source: <Ext href={REPO}>github.com/ghibolariuandrei97-del/xmod</Ext>.
          </p>
        </div>
      </section>
      <Cta />
    </>
  );
}
