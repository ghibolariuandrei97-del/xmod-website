import { useState } from "react";
import { Ext } from "../router";
import { I } from "../components/Icons";
import { PageHead, Reveal, Cta } from "../components/Layout";
import { REPO, VERSION, file, wiki, blob, OWNER } from "../data/site";

type Cat = "Core" | "Extensions" | "Libraries" | "Client" | "Developer Tools" | "Mods & Plugins" | "Community";
interface Res { name: string; cat: Cat; desc: string; version?: string; ns?: string; docs?: string; download?: string; source?: string; info?: string }

// Only real, existing parts of xmod. Versions come from xcmd.json / the wiki; none is shown when it is not published.
const RES: Res[] = [
  { name: "xmod core", cat: "Core", version: VERSION.xmod, ns: "xmod.* · x.*", desc: "The Metamod plugin with the embedded Lua 5.4 VM: events, players, entities, messages, commands, cvars, timers, storage, Ham and ReAPI hooks, Nexus server.", docs: wiki("Core-Overview"), download: file(`xmod_${VERSION.xmod}.zip`) },
  { name: "Admin plugins", cat: "Core", ns: "plugins/admin*.lua", desc: "AMXX-compatible admin system as Lua plugins: users.ini, admin commands and chat, menus, votes, map manager, anti-flood, reserved slots. Ships with xmod.", docs: wiki("Admin-System") },
  { name: "xmod_query", cat: "Extensions", ns: "xmod.query.*", desc: "Asynchronous SQLite / MySQL, HTTP(S) and TCP / UDP sockets on worker threads. Ships with xmod.", docs: wiki("xmod-Query"), download: file(`xmod_${VERSION.xmod}.zip`) },
  { name: "Codex", cat: "Extensions", version: VERSION.codex, ns: "xmod.codex.* · require(\"codex\")", desc: "Call, hook and patch any native function of the game DLL, the engine or any module. Successor of Orpheu and Okapi.", docs: wiki("Codex"), download: file(`xmod_codex_${VERSION.codex}.zip`) },
  { name: "ModCreator", cat: "Extensions", version: VERSION.modcreator, ns: "xmod.mc.* · require(\"modcreator\")", desc: "Make whole mods in Lua: entity classes, HL-style NPCs with AI, rounds, custom teams and objectives, custom weapons.", docs: wiki("ModCreator"), download: file("modCreator.zip") },
  { name: "xmod_physics", cat: "Extensions", version: VERSION.physics, ns: "xmod.physics.* · require(\"physics\")", desc: "Real rigid-body physics with Jolt: the map becomes solid, objects fall, roll, float and break; joints, drivable cars, gravity gun, force fields. Bullets and grenades push everything.", docs: wiki("Physics"), download: file(`xmod_physics_${VERSION.physics}.zip`) },
  { name: "xbots", cat: "Extensions", version: VERSION.xbots, ns: "xmod.bot.* · xmod.call(\"xbots.*\")", desc: "Human-like bots: native aim and navigation every frame, a Lua brain for tactics, memory and chat, an in-game navigation editor.", docs: wiki("xbots"), download: file(`xmod_bots_${VERSION.xbots}.zip`) },
  { name: "xmod_hello", cat: "Extensions", ns: "extensions/xmod_hello/", desc: "The extension template: every feature of the extension API, tested. Start your own C++ extension from it.", docs: wiki("Writing-Extensions"), info: "In the xmod source package" },
  { name: "util · menu · vote · json", cat: "Libraries", ns: "require(\"util\") …", desc: "Helpers, menus, votes and JSON, shipped with the core in addons/xmod/lib/.", docs: wiki("Libraries") },
  { name: "metalog", cat: "Libraries", ns: "require(\"metalog\")", desc: "Logging and debugging: five levels, Markdown log files per day, caller file:line, a zero-cost master switch.", docs: wiki("Library-metalog") },
  { name: "translator", cat: "Libraries", ns: "require(\"translator\")", desc: "Multi-language texts with AMX Mod X dictionary files, per-player language, plural rules.", docs: wiki("Library-translator") },
  { name: "nexus", cat: "Libraries", ns: "require(\"nexus\")", desc: "The Lua side of Nexus: HUD elements, widgets, menus, effects and the N.lua.* NexusScript API.", docs: wiki("Nexus-API") },
  { name: "Nexus client", cat: "Client", version: VERSION.nexus, ns: "client.dll · client.so", desc: "The client half of xmod for players: HUDs, menus, camera, 3D, effects and the NexusScript sandbox. In the xmod package under client/.", docs: wiki("Nexus"), download: file(`xmod_${VERSION.xmod}.zip`) },
  { name: "ui (client library)", cat: "Client", ns: "N.lua.lib(\"ui\") · nx.require(\"ui\")", desc: "Windows, buttons, lists, sliders, text boxes, tabs, toasts and tweens for NexusScript, written in NexusScript itself.", docs: wiki("NexusScript", "the-ui-library") },
  { name: "xcmd", cat: "Developer Tools", version: VERSION.xcmd, desc: "Stand-alone app for Windows and Linux: FTP-ready install folders, package manager, live monitor, tactical map, server browser.", docs: wiki("xcmd"), download: file("xcmd.zip") },
  { name: "xmod Generator", cat: "Developer Tools", version: "2.1.0", ns: "xmodgen build file.xgs", desc: "Build CS 1.6 models (.mdl), maps (.bsp), sprites and skyboxes from scripts — own BSP compiler, procedural materials, hands, and generated xmod plugins for models. Only Python needed.", docs: "https://ghibolariuandrei97-del.github.io/xmod-website/generator", download: "https://github.com/ghibolariuandrei97-del/xmod-generator/raw/main/download/xmod-generator.zip", source: "https://github.com/ghibolariuandrei97-del/xmod-generator" },
  { name: "AI knowledge files", cat: "Developer Tools", ns: "xmod_skills.md …", desc: "The whole API in files made for AI assistants, shipped with each package: xmod_skills.md, codex_skills.md, modcreator_skills.md, physics_skills.md, xmod_skills_bots.md.", docs: wiki("Home", "links") },
  { name: "xmod check", cat: "Developer Tools", ns: "server console", desc: "Re-checks every plugin file — syntax and every xmod.* name — without running it.", docs: wiki("Installation", "server-console-commands") },
  { name: "Warcraft 3 FT", cat: "Mods & Plugins", version: "1.0", ns: "war3.lua", desc: "Warcraft 3 races, skills and levels for CS 1.6, as a single xmod plugin.", download: file("war3.lua"), source: blob("war3.lua") },
  { name: "XZombie", cat: "Mods & Plugins", version: "1.0.1", desc: "Zombie mod with Nexus HUD, Nemesis mode and effects.", info: "Listed in xcmd.json; the zip is not published in the repository yet" },
  { name: "Drone Rush", cat: "Mods & Plugins", version: "1.0", desc: "Drone waves built with ModCreator.", info: "Listed in xcmd.json; the zip is not published in the repository yet" },
  { name: "XMOD-Plugins", cat: "Community", desc: "A public repository for xmod plugins.", source: `https://github.com/${OWNER}/XMOD-Plugins`, info: "Repository created; no plugins published yet" },
];

const CATS: ("All" | Cat)[] = ["All", "Core", "Extensions", "Libraries", "Client", "Developer Tools", "Mods & Plugins", "Community"];
const TAG: Record<Cat, string> = { Core: "blue", Extensions: "violet", Libraries: "green", Client: "violet", "Developer Tools": "amber", "Mods & Plugins": "blue", Community: "" };

export default function Ecosystem() {
  const [cat, setCat] = useState<(typeof CATS)[number]>("All");
  const list = cat === "All" ? RES : RES.filter((r) => r.cat === cat);
  return (
    <>
      <PageHead eyebrow="Ecosystem" title={<>The xmod <span className="grad">ecosystem.</span></>}>
        <p className="lead">The core, its extensions, libraries, the Nexus client, tools and the packages built on xmod. Every entry is real;
          downloads point to the files in the <Ext href={REPO}>xmod repository</Ext>.</p>
      </PageHead>
      <section className="section" style={{ paddingTop: 56 }}>
        <div className="wrap">
          <div className="filters" role="group" aria-label="Filter by category">
            {CATS.map((c) => (
              <button key={c} aria-pressed={cat === c} onClick={() => setCat(c)}>
                {c} <span className="muted" style={{ fontSize: ".78rem" }}>{c === "All" ? RES.length : RES.filter((r) => r.cat === c).length}</span>
              </button>
            ))}
          </div>
          <div className="grid g3" aria-live="polite">
            {list.map((r) => (
              <div key={r.name} className="card hover res">
                <div className="top">
                  <div>
                    <h3>{r.name}</h3>
                    {r.version && <span className="ver">v{r.version}</span>}
                  </div>
                  <span className={"tag " + TAG[r.cat]}>{r.cat}</span>
                </div>
                <p>{r.desc}</p>
                {r.ns && <span className="ns">{r.ns}</span>}
                {r.info && <span className="ns" style={{ color: "var(--dim)" }}>ⓘ {r.info}</span>}
                <div className="links">
                  {r.docs && <Ext href={r.docs}><I.book width={14} style={{ verticalAlign: -2 }} /> Docs</Ext>}
                  {r.download && <a href={r.download}><I.download width={14} style={{ verticalAlign: -2 }} /> Download</a>}
                  {r.source && <Ext href={r.source}><I.github width={14} style={{ verticalAlign: -2 }} /> Source</Ext>}
                </div>
              </div>
            ))}
          </div>
          <Reveal className="note blue" delay={60}>
            <span>Built something on xmod? Plugins are single <code>.lua</code> files, and packages can ship their own <code>configs/plugins-&lt;name&gt;.ini</code>, so installing never means editing the server owner's files.</span>
          </Reveal>
        </div>
      </section>
      <Cta />
    </>
  );
}
