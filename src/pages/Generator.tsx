import { Ext, Link } from "../router";
import { I } from "../components/Icons";
import { Code } from "../components/Code";
import { PageHead, Reveal, Cta } from "../components/Layout";
import { OWNER } from "../data/site";

const GEN_REPO = `https://github.com/${OWNER}/xmod-generator`;
const GEN_ZIP = `${GEN_REPO}/raw/main/download/xmod-generator.zip`;
const RAW = `https://raw.githubusercontent.com/${OWNER}/xmod-generator/main/docs/images`;

const FEATURES = [
  { ico: I.cube, t: "Models (.mdl) from code", d: "Smooth meshes with bevels, booleans, sweeps and subdivision; 25 procedural materials (metal, damascus, wood, leather, glow…) baked into the texture with AO and edge wear; jointed hands with finger poses; spline animation; automatic 2048-vertex splitting." },
  { ico: I.map, t: "Maps (.bsp) with its own compiler", d: "Brushes, terrain with cliff texturing, rocks, bevels, 30+ entity helpers, texture lights, story triggers. The built-in compiler (xbsp) makes the .bsp — no VHLT needed — and fixes the lightmap and clipnode limits by itself." },
  { ico: I.bolt, t: "Sprites & skies", d: "Real .spr files (glow, muzzle flash, smoke, sparks, rings, painted frames or images) and 6-sided skyboxes generated from a description (sun, moon, clouds, stars, mountains) or a panorama." },
  { ico: I.code, t: "Writes xmod plugins", d: "A model with fx() / game_weapon() gets <model>_xmod.lua: it swaps the weapon's view model and plays its sprites. --install copies it into addons/xmod/plugins and plugins.ini." },
  { ico: I.shield, t: "Checked like the engine", d: "Every model is read back and validated like GoldSrc loads it; maps are checked for leaks, stuck spawns and engine limits before compiling. Previews (including the in-game view of v_ models) are rendered as PNG." },
  { ico: I.ai, t: "Made for AI", d: "skills.md is a complete reference an AI can use to write correct scripts: every function, the limits of the file formats, quality rules and full examples." },
];

const SNIPPET = `model("w_demo") {
    material("steel", "damascus", atlas: "blade")
    material("paint", "painted", color: [70, 90, 60])
    let body = geo.rounded_box([-8, -6, 0], [8, 6, 10], radius: 1.5)
    add((body - geo.cylinder([0, 0, -1], 3, 12)).material("paint"))   // boolean hole
    add(geo.cylinder([12, 0, 0], 2.5, 14, bevel: 0.5).material("steel"))
}

map("zm_demo") {
    sky("night", moon: [135, 28], moon_color: [235, 70, 50], stars: 0.6, clouds: 0.4)
    hollow([-1024, -1024, 0], [1024, 1024, 768], tex: "SKY", floor: "GROUND")
    terrain([-1000, -1000, 16], [2000, 2000], cells: [12, 12], noise: 60, base: -200, tex: "GROUND", cliff: "ROCK")
    detail() { rock([300, 200, 0], size: 120, seed: 3) }
    spawn_grid("ct", [0, 0, 120], count: 16)
}`;

const SHOTS = [
  { img: "v_runeblade_ingame.png", t: "v_runeblade — in-game view preview" },
  { img: "v_xrifle.png", t: "v_xrifle — booleans, materials, two hands" },
  { img: "zm_hollowmire.png", t: "zm_hollowmire — big Zombie Plague map" },
  { img: "de_xmod_valley.png", t: "de_xmod_valley — terrain, cliffs, rocks" },
  { img: "sky_xg_dusk.png", t: "Generated skybox (6 faces)" },
  { img: "sprites_fx.png", t: "Procedural sprites (.spr)" },
];

export default function Generator() {
  return (
    <>
      <PageHead eyebrow="Tool · xmod family" title={<>xmod <span className="grad">Generator.</span></>}>
        <p className="lead">Build Counter-Strike 1.6 models (<code>.mdl</code>), maps (<code>.bsp</code>), sprites and skyboxes from scripts written in
          its own language, <b>XGS</b>. One download, only Python needed — no Hammer, no Blender, no studiomdl, no VHLT.</p>
        <div className="hero-cta" style={{ marginTop: 24, display: "flex", gap: 12, flexWrap: "wrap" }}>
          <a className="btn primary" href={GEN_ZIP}><I.download width={18} /> Download xmod Generator</a>
          <Ext className="btn" href={GEN_REPO}><I.github width={18} /> Source on GitHub</Ext>
        </div>
      </PageHead>

      <section className="section">
        <div className="wrap">
          <div className="grid g3">
            {FEATURES.map((f, i) => (
              <Reveal key={f.t} delay={i * 50} className="card"><div className="ico"><f.ico /></div><h3>{f.t}</h3><p>{f.d}</p></Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section band">
        <div className="wrap split" style={{ alignItems: "start" }}>
          <Reveal>
            <div className="eyebrow">How it looks</div>
            <h2>A whole asset in a few lines.</h2>
            <p className="muted">Scripts are plain text. <code>START.bat</code> (Windows) has a menu: paste a script an AI wrote for you, build it,
              and the results are copied into your Counter-Strike folder. Or use the command line:
              <code> xmodgen build file.xgs --preview --install</code>.</p>
            <p className="muted">Models that need server logic get an <Link to="/ecosystem">xmod</Link> plugin generated next to them.</p>
          </Reveal>
          <Reveal delay={100}><Code code={SNIPPET} lang="text" title="demo.xgs" /></Reveal>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <Reveal className="head center">
            <div className="eyebrow">Made with it</div>
            <h2>Rendered by its own previewer.</h2>
          </Reveal>
          <div className="grid g3">
            {SHOTS.map((s, i) => (
              <Reveal key={s.img} delay={i * 40} className="card">
                <img src={`${RAW}/${s.img}`} alt={s.t} loading="lazy" style={{ width: "100%", borderRadius: 10, display: "block" }} />
                <p style={{ marginTop: 10 }}>{s.t}</p>
              </Reveal>
            ))}
          </div>
          <Reveal className="note blue" delay={60}>
            <span>Honest limits come from the GoldSrc formats: one bone per vertex, 8-bit textures (details are baked in), sprites cannot live inside a
              <code> .mdl</code>, 8192 leafs / 32767 clipnodes per map. The <Ext href={`${GEN_REPO}#honest-limits`}>README</Ext> explains each one and
              what the generator does about it.</span>
          </Reveal>
        </div>
      </section>
      <Cta />
    </>
  );
}
