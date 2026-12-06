import { Ext, Link } from "../router";
import { I } from "../components/Icons";
import { CodeTabs } from "../components/Code";
import { PageHead, Reveal, Cta } from "../components/Layout";
import { VERSION, wiki, file } from "../data/site";
import * as S from "../data/snippets";

const FEATURES = [
  { ico: I.map, t: "The map is solid", d: "On every map change the BSP becomes the physics world. Doors, lifts, trains and walls become bodies that follow their entities: a crate rides an elevator." },
  { ico: I.cube, t: "Any object", d: "Boxes, spheres, capsules, cylinders, convex hulls, compounds, a box fitted to any .mdl — or a brush entity of the map itself, with exact collision." },
  { ico: I.users, t: "Players feel it", d: "They push crates by walking into them (heavy ones don't move), tilt seesaws, kick debris, get hit by flying objects. Never stuck inside one." },
  { ico: I.bolt, t: "Guns and grenades", d: "Every bullet pushes what it hits — an AWP more than a Glock. HE grenades and the C4 throw everything around. Nothing to configure." },
  { ico: I.layers, t: "Joints", d: "Weld, ball, hinge with motors and limits, slider, rope, spring, cone — and joints that snap under load." },
  { ico: I.cursor, t: "Drivable cars", d: "Engine, gears, suspension, differential, handbrake. Look at the car, press +use, drive with W/A/S/D; a speedometer shows." },
  { ico: I.sparkle, t: "Gravity gun & fields", d: "Grab and throw objects with the knife. Wind, magnets, vortexes and zero-g zones — for objects and players." },
  { ico: I.globe, t: "Water & breakables", d: "Objects float or sink by their density, with drag. Breakables take bullets, grenades and impacts and burst into gibs." },
];

const HOW = [
  ["Map → world", "the BSP's faces become a triangle mesh; each brush entity an exact set of convex pieces from its own BSP tree"],
  ["60 Hz fixed step", "Jolt runs at a steady rate; entities are moved every server frame with interpolation, so motion is smooth"],
  ["Game → physics", "players, doors and platforms are fed in each frame; the game's fire events and explosions become impulses"],
  ["Physics → Lua", "contacts, hits, triggers, broken joints and water come back as events one frame later"],
];

const PERF = [
  ["100 objects falling and colliding", "0.04 ms / step"],
  ["300 objects", "0.14 ms / step"],
  ["600 objects in one pile", "≈ 1 ms / step (one worker thread)"],
  ["A sleeping object", "≈ free"],
];

const DEMO = [
  ["/pcrate · /pstack", "a crate, a pyramid of crates"],
  ["/pball · /pchain · /pseesaw", "a bouncy ball, a hanging chain, a seesaw"],
  ["/pcar", "a car — +use to get in"],
  ["/pboom · /pmagnet", "an explosion, a magnet"],
  ["/pwind · /pzerog", "wind around you, a zero-g zone"],
  ["knife", "right click grab / drop, left click throw"],
];

export default function Physics() {
  return (
    <>
      <PageHead eyebrow={`xmod_physics ${VERSION.physics} · new`} title={<>Real physics. <span className="grad">In CS 1.6.</span></>}>
        <p className="lead">xmod_physics puts <Ext href="https://github.com/jrouwe/JoltPhysics">Jolt Physics</Ext>, a modern physics engine, inside the
          Counter-Strike 1.6 server and lets Lua scripts drive it. Things fall, roll, float, swing and break. Players install nothing: they just see
          the world move.</p>
        <div className="btns" style={{ marginTop: 28 }}>
          <a href={file(`xmod_physics_${VERSION.physics}.zip`)} className="btn primary"><I.download width={18} /> Download {VERSION.physics}</a>
          <Ext href={wiki("Physics")} className="btn"><I.book width={18} /> Docs</Ext>
          <Ext href={wiki("Physics-API")} className="btn">API reference <I.ext width={16} /></Ext>
        </div>
      </PageHead>

      <section className="section">
        <div className="wrap">
          <Reveal className="head center">
            <div className="eyebrow">What it does</div>
            <h2>The whole world becomes physical.</h2>
          </Reveal>
          <div className="grid g4">
            {FEATURES.map((c, i) => (
              <Reveal key={c.t} delay={i * 40} className="card hover"><div className="ico"><c.ico /></div><h3>{c.t}</h3><p>{c.d}</p></Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section band">
        <div className="wrap split">
          <Reveal>
            <div className="eyebrow">Scripting</div>
            <h2>A few lines of <span className="grad">Lua.</span></h2>
            <p className="lead">The <code>physics</code> library gives you objects with methods, joints, cars, queries and events. Everything is in
              game units, kilograms and degrees — no physics knowledge needed to start.</p>
            <ul className="checks">
              <li><b>Objects:</b> <code>P.box</code>, <code>P.sphere</code>, <code>P.prop(model)</code>, <code>P.from_entity(ent)</code> — then <code>:push</code>, <code>:impulse</code>, <code>:hold</code>, <code>:on_contact</code>…</li>
              <li><b>Queries:</b> ray casts, sphere sweeps and overlaps against the real geometry.</li>
              <li><b>Events:</b> contact, player_hit, trigger, shot, explosion, joint_break, water, vehicle.</li>
            </ul>
          </Reveal>
          <Reveal delay={100}>
            <CodeTabs glow tabs={[{ label: "plugins/bag.lua", code: S.PHYS_FIRST }, { label: "joints", code: S.PHYS_JOINTS }, { label: "cars & fields", code: S.PHYS_CAR }]} />
          </Reveal>
        </div>
      </section>

      <section className="section">
        <div className="wrap split rev">
          <Reveal>
            <div className="eyebrow">How it works</div>
            <h2>Inside the server, every frame.</h2>
            <div className="grid" style={{ gap: 12, marginTop: 22 }}>
              {HOW.map(([n, d]) => (
                <div key={n} style={{ display: "grid", gridTemplateColumns: "150px 1fr", gap: 14, fontSize: ".93rem" }}>
                  <b style={{ color: "var(--cyan)" }}>{n}</b><span className="muted">{d}</span>
                </div>
              ))}
            </div>
          </Reveal>
          <Reveal delay={100}>
            <div className="tbl-wrap"><table className="tbl">
              <thead><tr><th>Load (32-bit, one core)</th><th>Cost</th></tr></thead>
              <tbody>{PERF.map(([a, b]) => <tr key={a}><td>{a}</td><td>{b}</td></tr>)}</tbody>
            </table></div>
            <p className="muted" style={{ marginTop: 12, fontSize: ".88rem" }}>A CS server frame has 1–10 ms. The real limit is the network: keep it to
              ~100–200 objects moving at the same time.</p>
          </Reveal>
        </div>
      </section>

      <section className="section band">
        <div className="wrap split">
          <Reveal>
            <div className="eyebrow">Try it</div>
            <h2>A playground in the package.</h2>
            <p className="lead">Turn on <code>physics_demo.lua</code> in <code>configs/plugins-physics.ini</code>, change the map and say <code>/phys</code>.
              Small crates of the map become physics objects by themselves.</p>
            <p className="muted">Examples ship too: gravity gun, seesaw · sign · spring, a trigger zone, a cannon.</p>
          </Reveal>
          <Reveal delay={100} className="tbl-wrap">
            <table className="tbl">
              <thead><tr><th>Say</th><th>You get</th></tr></thead>
              <tbody>{DEMO.map(([a, b]) => <tr key={a}><td><code>{a}</code></td><td>{b}</td></tr>)}</tbody>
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
            <Reveal className="card"><div className="ico"><I.download /></div><h3>1 · Copy</h3><p>Unzip <code>xmod_physics_{VERSION.physics}.zip</code> and copy <code>addons/</code> over <code>cstrike/addons/</code>. Needs xmod 0.4.0 or newer.</p></Reveal>
            <Reveal className="card" delay={60}><div className="ico"><I.layers /></div><h3>2 · Metamod</h3><p>In <code>addons/metamod/plugins.ini</code>, after the xmod line: <code>win32 addons/xmod/dlls/xmod_physics_mm.dll</code> or <code>linux addons/xmod/dlls/xmod_physics_mm_i386.so</code>.</p></Reveal>
            <Reveal className="card" delay={120}><div className="ico"><I.terminal /></div><h3>3 · Check</h3><p>Restart. The console shows <code>[physics] … ready</code> and on every map the triangles it loaded. Type <code>phys</code> for the status.</p></Reveal>
          </div>
          <div style={{ marginTop: 24 }} /><Reveal className="note" delay={80}>
            <span>xmod_physics is new. It passes 63 automated checks running the real ReGameDLL with xmod on a test map, and the demo runs without errors —
              but it has not yet run on a live server with players, and the Windows DLL is cross-compiled and untested on Windows. Player ragdolls are not
              possible server-side, and invisible CLIP brushes don't block objects. Please report what you see.</span>
          </Reveal>
          <p className="muted" style={{ marginTop: 24 }}>More: <Ext href={wiki("Physics")}>xmod_physics in the wiki</Ext> · <Ext href={wiki("Physics-API")}>API reference</Ext> · <Link to="/ecosystem">ecosystem</Link> · <Link to="/downloads">downloads</Link></p>
        </div>
      </section>
      <Cta />
    </>
  );
}
