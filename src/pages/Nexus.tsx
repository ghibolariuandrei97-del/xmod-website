import { Ext, Link } from "../router";
import { I } from "../components/Icons";
import { Code, CodeTabs } from "../components/Code";
import { PageHead, Reveal, Cta } from "../components/Layout";
import { VERSION, wiki } from "../data/site";
import * as S from "../data/snippets";

const CLASSIC = [
  { ico: I.monitor, t: "Real HUDs", d: "Text in any size and UTF-8, boxes, bars, PNG / TGA / JPG images, anchored to screen corners." },
  { ico: I.users, t: "Labels in the world", d: "Names and texts glued to players and places, floating damage numbers." },
  { ico: I.cursor, t: "Mouse & keys", d: "A cursor with clickable menus, keys without bind, radial menus." },
  { ico: I.map, t: "Camera & view", d: "FOV, shake, sway, punch, third-person and fixed cameras, screen tints." },
  { ico: I.cube, t: "3D & effects", d: "Lines, boxes and zones in the world, dynamic lights, particles, positional sounds, per-player MP3 music." },
  { ico: I.sparkle, t: "Per-viewer looks", d: "Hide, glow or colour an entity for one player only." },
];

const SCRIPT_API = [
  ["nx", "events, timers, messages to and from the server, require between scripts"],
  ["draw", "rects, gradients, rounded boxes, circles, lines, polygons, text, images, clipping"],
  ["draw3d", "lines, boxes, circles and polygons in the world"],
  ["view", "world-to-screen, zoom, shake, punch, sway, third-person camera"],
  ["ent", "the entities and players the client already knows"],
  ["input", "keys, mouse cursor, text input, blocking buttons"],
  ["sound · fx", "2D / 3D sounds, music, particles, dynamic lights"],
  ["storage", "64 KB per server, saved on the player's PC"],
];

const LIMITS = [
  ["Files, commands, cvars, network", "not reachable from a script"],
  ["Bytecode, debug, io, package", "not available"],
  ["Memory (all scripts of a server)", "48 MB default — a script that hits it is switched off at once"],
  ["Time per call", "10 ms default (300 ms at start), also inside string patterns and coroutines"],
  ["Errors", "25 per script, then it is switched off"],
  ["Client → server messages", "20 per second, 4 KB per second, 2 KB each"],
  ["ESC and the console key", "can never be taken by a script"],
  ["The player decides", "nexus_lua 0 refuses every server script"],
];

export default function Nexus() {
  return (
    <>
      <PageHead eyebrow={`Nexus ${VERSION.nexus}`} title={<>The client half <span className="grad">of xmod.</span></>}>
        <p className="lead">Nexus lets xmod plugins work on the player's PC. Its server side is built into the xmod core — nothing to install on
          the server. Players add the Nexus <code>client.dll</code>; players without it play normally and simply don't see the extras.</p>
        <div className="btns" style={{ marginTop: 28 }}>
          <Ext href={wiki("NexusScript")} className="btn primary"><I.book width={18} /> NexusScript docs</Ext>
          <Ext href={wiki("Nexus")} className="btn">Nexus in the wiki <I.ext width={16} /></Ext>
        </div>
      </PageHead>

      <section className="section">
        <div className="wrap">
          <Reveal className="head">
            <div className="eyebrow">Two ways to use it</div>
            <h2>Classic elements or scripts on the client.</h2>
          </Reveal>
          <Reveal className="tbl-wrap">
            <table className="tbl">
              <thead><tr><th></th><th>Classic Nexus — <code>N.text</code>, <code>N.menu</code>…</th><th>NexusScript — <code>N.lua.*</code></th></tr></thead>
              <tbody>
                <tr><td>Where the logic runs</td><td>server; the client keeps the elements you created</td><td>client: your Lua runs every frame on the player's PC</td></tr>
                <tr><td>Network</td><td>one message per change</td><td>the script once (compressed, cached), then only your own messages</td></tr>
                <tr><td>Best for</td><td>HUD lines, toasts, menus, labels, effects</td><td>windows, inventories, radars, animated HUDs, cooldowns</td></tr>
                <tr><td>Works with <code>nexus_lua 0</code></td><td className="yes">yes</td><td className="no">no — the player refused scripts</td></tr>
              </tbody>
            </table>
          </Reveal>
        </div>
      </section>

      <section className="section band">
        <div className="wrap">
          <Reveal className="head center">
            <div className="eyebrow">Classic Nexus</div>
            <h2>The player's screen, from a server plugin.</h2>
          </Reveal>
          <div className="grid g3">
            {CLASSIC.map((c, i) => (
              <Reveal key={c.t} delay={i * 50} className="card hover"><div className="ico"><c.ico /></div><h3>{c.t}</h3><p>{c.d}</p></Reveal>
            ))}
          </div>
          <Reveal delay={80}>
            <div style={{ marginTop: 28 }}><Code code={S.NEXUS_CLASSIC} title="plugins/myhud.lua" /></div>
          </Reveal>
        </div>
      </section>

      <section className="section">
        <div className="wrap split">
          <Reveal>
            <div className="eyebrow">New in {VERSION.nexus}</div>
            <h2><span className="grad">NexusScript:</span> Lua on the player's PC.</h2>
            <p className="lead">The server sends Lua scripts that run on the player's PC every frame, in a strict sandbox. They draw, animate and
              react instantly. The server keeps every decision.</p>
            <div className="grid" style={{ gap: 10, marginTop: 26 }}>
              {SCRIPT_API.map(([n, d]) => (
                <div key={n} style={{ display: "grid", gridTemplateColumns: "96px 1fr", gap: 14, fontSize: ".93rem" }}>
                  <code style={{ justifySelf: "start", color: "var(--cyan)" }}>{n}</code><span className="muted">{d}</span>
                </div>
              ))}
            </div>
          </Reveal>
          <Reveal delay={100}>
            <CodeTabs glow tabs={[{ label: "client/hello.lua", code: S.NEXUS_CLIENT }, { label: "plugins/hello.lua", code: S.NEXUS_SERVER }, { label: "ui window", code: S.NEXUS_UI }]} />
          </Reveal>
        </div>
      </section>

      <section className="section band">
        <div className="wrap split rev">
          <Reveal>
            <div className="eyebrow">Safety</div>
            <h2>Sandboxed by design.</h2>
            <p className="lead">Running code a server sent on a player's PC needs hard rules. NexusScript has them, and the player always has the last word.</p>
            <ul className="checks">
              <li><b>Downloads are hash-checked</b>; a damaged or incomplete script never runs.</li>
              <li><b>Tested with hostile scripts:</b> pattern bombs, endless loops in coroutines, memory bombs, 20 000 random protocol messages.</li>
              <li><b>Never trust the client:</b> client messages are requests; the server validates money, team and cooldowns.</li>
            </ul>
          </Reveal>
          <Reveal delay={100} className="tbl-wrap">
            <table className="tbl">
              <thead><tr><th>Limit</th><th>Rule</th></tr></thead>
              <tbody>{LIMITS.map(([a, b]) => <tr key={a}><td>{a}</td><td>{b}</td></tr>)}</tbody>
            </table>
          </Reveal>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <Reveal className="head">
            <div className="eyebrow">Get started</div>
            <h2>Install in a minute.</h2>
          </Reveal>
          <div className="grid g3">
            <Reveal className="card"><div className="ico"><I.layers /></div><h3>1 · Server</h3><p>Nothing extra: Nexus is in xmod {VERSION.xmod}. Copy <code>addons/xmod/</code> including the <code>client/</code> folder (client scripts and the <code>ui</code> library live there).</p></Reveal>
            <Reveal className="card" delay={60}><div className="ico"><I.download /></div><h3>2 · Players</h3><p>Rename the game's <code>cl_dlls/client.dll</code> to <code>client_orig.dll</code> and copy the Nexus <code>client.dll</code> from the xmod package next to it.</p></Reveal>
            <Reveal className="card" delay={120}><div className="ico"><I.terminal /></div><h3>3 · Check</h3><p>In the game console: <code>nexus_info</code>. Try the demo: uncomment <code>nexus/nexus_lua_demo.lua</code> — HUD on F6, shop window on F7.</p></Reveal>
          </div>
          <div style={{ marginTop: 24 }} /><Reveal className="note" delay={80}>
            <span>Nexus 3 is new: it is covered by automated tests, but the Windows client has not yet been run in a real game client. Please report anything that behaves differently. As with every replaced <code>client.dll</code>, VAC behaviour is unknown.</span>
          </Reveal>
          <p className="muted" style={{ marginTop: 24 }}>More: <Ext href={wiki("Nexus-API")}>Nexus API reference</Ext> · <Ext href={wiki("Nexus-Examples")}>examples</Ext> · <Link to="/downloads">download xmod</Link></p>
        </div>
      </section>
      <Cta />
    </>
  );
}
