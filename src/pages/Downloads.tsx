import { useEffect, useState } from "react";
import { Ext, Link } from "../router";
import { I } from "../components/Icons";
import { Code } from "../components/Code";
import { PageHead, Reveal, Cta } from "../components/Layout";
import { OWNER, REPO, RAW, PACKAGES_SNAPSHOT, file, wiki, type Pkg } from "../data/site";
import * as S from "../data/snippets";

interface Commit { sha: string; message: string; date: string; url: string }
interface Release { tag: string; name: string; url: string; date: string }

// Live data from GitHub (public, no key). The page works with the snapshot when GitHub is unreachable or rate-limited.
function useLive() {
  const [pkgs, setPkgs] = useState<Pkg[]>(PACKAGES_SNAPSHOT);
  const [live, setLive] = useState<"snapshot" | "live">("snapshot");
  const [commits, setCommits] = useState<Commit[] | null>(null);
  const [release, setRelease] = useState<Release | null | undefined>(undefined);
  const [files, setFiles] = useState<Set<string>>(FILES_SNAPSHOT);
  useEffect(() => {
    const ctl = new AbortController();
    fetch(`${RAW}/xcmd.json`, { signal: ctl.signal, cache: "no-cache" })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((j) => { if (Array.isArray(j?.packages) && j.packages.length) { setPkgs(j.packages); setLive("live"); } })
      .catch(() => {});
    fetch(`https://api.github.com/repos/${OWNER}/xmod/commits?per_page=6`, { signal: ctl.signal, headers: { Accept: "application/vnd.github+json" } })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((j) => setCommits(j.map((c: { sha: string; html_url: string; commit: { message: string; author: { date: string } } }) => ({
        sha: c.sha.slice(0, 7), message: c.commit.message.split("\n")[0], date: c.commit.author.date, url: c.html_url }))))
      .catch(() => setCommits([]));
    fetch(`https://api.github.com/repos/${OWNER}/xmod/releases?per_page=1`, { signal: ctl.signal, headers: { Accept: "application/vnd.github+json" } })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((a) => a[0] ?? null)
      .then((j) => setRelease(j ? { tag: j.tag_name, name: j.name || j.tag_name, url: j.html_url, date: j.published_at } : null))
      .catch(() => setRelease(null));
    fetch(`https://api.github.com/repos/${OWNER}/xmod/contents/`, { signal: ctl.signal, headers: { Accept: "application/vnd.github+json" } })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((j) => Array.isArray(j) && setFiles(new Set(j.map((f: { name: string }) => f.name))))
      .catch(() => {});
    return () => ctl.abort();
  }, []);
  return { pkgs, live, commits, release, files };
}

// Files in the repository root at the last site build (refreshed live from the GitHub API).
const FILES_SNAPSHOT = new Set(["xmod_0.4.5.zip", "xmod_codex_1.1.0.zip", "xmod_bots_1.0.3.zip", "modCreator.zip", "war3.lua", "xcmd.zip"]);

const CHANGELOG = [
  { v: "0.4.5", t: "Nexus 3: NexusScript", items: [
    "The server can send Lua scripts that run on the player's PC every frame, in a strict sandbox (N.lua.* on the server; nx, draw, draw3d, view, ent, input, sound, fx, storage on the client).",
    "The ui client library: windows, buttons, lists, sliders, text boxes, tabs, toasts, tweens.",
    "Memory and time limits, rate-limited messages, hash-checked and cached downloads; players can refuse scripts with nexus_lua 0.",
    "Demo plugin nexus/nexus_lua_demo.lua with an animated HUD, a team radar and a shop window. Players need the new Nexus client.",
  ] },
  { v: "0.4.4", t: "Faster precache", items: ["Precache no longer reads whole files: no more script timeouts with many precaches."] },
  { v: "0.4.3", t: "Player models", items: ["xmod.player.strip_weapons(id) and the viewmodel / weaponmodel fields (zombie claws, custom knives)."] },
  { v: "0.4.2", t: "Package-friendly configs", items: [
    "configs/plugins-*.ini and configs/extensions-*.ini are read after plugins.ini / extensions.ini: packages bring their own file.",
    "Time spent in an extension's native code no longer counts toward xmod_script_timeout.",
  ] },
  { v: "0.4.1", t: "metalog and translator", items: ["lib/metalog.lua: logging with Markdown files. lib/translator.lua: multi-language texts in the AMXX format."] },
];

const fmt = (d: string) => new Date(d).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

export default function Downloads() {
  const { pkgs, live, commits, release, files } = useLive();
  const core = pkgs.find((p) => p.name === "xmod") ?? PACKAGES_SNAPSHOT[0];
  const others = pkgs.filter((p) => p.name !== "xmod");
  return (
    <>
      <PageHead eyebrow="Download" title={<>Get <span className="grad">xmod {core.version}</span></>}>
        <p className="lead">One zip for the server: the core, its plugins and libraries, xmod_query, Nexus and the Nexus client for players.
          Windows and Linux binaries are both inside.</p>
        <div className="btns" style={{ marginTop: 28 }}>
          <a href={file(core.file ?? `xmod_${core.version}.zip`)} className="btn primary"><I.download width={18} /> Download xmod_{core.version}.zip</a>
          <Ext href={wiki("Installation")} className="btn"><I.book width={18} /> Installation guide</Ext>
        </div>
        <p className="muted" style={{ marginTop: 18, fontSize: ".86rem" }}>
          <span style={{ color: live === "live" ? "var(--green)" : "var(--dim)" }}>●</span>{" "}
          {live === "live" ? "Versions read live from xcmd.json in the repository." : "Versions from the last site build; checking GitHub…"}
        </p>
      </PageHead>

      <section className="section" style={{ paddingTop: 64 }}>
        <div className="wrap">
          <Reveal className="head"><div className="eyebrow">Packages</div><h2>Everything published.</h2>
            <p className="lead">Release files live in the root of the <Ext href={REPO}>xmod repository</Ext>. Extensions install on top of the core.</p>
          </Reveal>
          <div className="tbl-wrap">
            <table className="tbl">
              <thead><tr><th>Package</th><th>Version</th><th>Kind</th><th>File</th></tr></thead>
              <tbody>
                {[core, ...others].map((p) => (
                  <tr key={p.name}>
                    <td>{p.title ?? p.name}{p.description && <div className="muted" style={{ fontWeight: 400, fontSize: ".84rem" }}>{p.description}</div>}</td>
                    <td><code>{p.version}</code></td>
                    <td>{p.kind ?? (p.name === "xmod" ? "core" : "extension")}</td>
                    <td>{p.file && files.has(p.file) ? <a href={file(p.file)}><I.download width={14} style={{ verticalAlign: -2 }} /> {p.file}</a>
                      : <span className="no" title="Listed in xcmd.json but not in the repository yet">not published yet</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="muted" style={{ marginTop: 14, fontSize: ".88rem" }}>
            Prefer a tool? <Ext href={wiki("xcmd")}>xcmd</Ext> downloads the packages from GitHub and builds a folder ready to upload by FTP.
          </p>
        </div>
      </section>

      <section className="section band">
        <div className="wrap split">
          <Reveal>
            <div className="eyebrow">Install</div>
            <h2>Three steps.</h2>
            <ol className="checks" style={{ listStyle: "none" }}>
              <li><b>Copy</b> the <code>addons/</code> folder from the zip into <code>cstrike/</code> (keep your own <code>configs/users.ini</code>, <code>plugins.ini</code> and <code>data/</code> when updating).</li>
              <li><b>Tell Metamod</b> to load xmod in <code>addons/metamod/plugins.ini</code>.</li>
              <li><b>Restart</b> and type <code>xmod version</code> in the server console.</li>
            </ol>
            <p className="muted" style={{ marginTop: 18 }}>Players who want Nexus features copy <code>client/cstrike/cl_dlls/client.dll</code> from the zip — see <Link to="/nexus">Nexus</Link>.</p>
          </Reveal>
          <Reveal delay={100}>
            <div style={{ display: "grid", gap: 14 }}>
              <Code code={S.METAMOD_INI} lang="ini" title="addons/metamod/plugins.ini" />
              <Code code={S.PLUGINS_INI} lang="ini" title="addons/xmod/configs/plugins.ini" />
            </div>
          </Reveal>
        </div>
      </section>

      <section className="section">
        <div className="wrap split" style={{ alignItems: "start" }}>
          <Reveal>
            <div className="eyebrow">Changelog</div>
            <h2>What's new.</h2>
            <div className="timeline" style={{ marginTop: 28 }}>
              {CHANGELOG.map((c) => (
                <div key={c.v} className="tl">
                  <h3><span>v{c.v}</span>{c.t}</h3>
                  <ul>{c.items.map((x) => <li key={x}>{x}</li>)}</ul>
                </div>
              ))}
            </div>
          </Reveal>
          <Reveal delay={100}>
            <div className="card" style={{ marginBottom: 18 }}>
              <h3>GitHub Releases</h3>
              {release === undefined && <p>Checking…</p>}
              {release === null && <p>No GitHub Release is published yet: the release zips are files in the repository root, linked above.</p>}
              {release && <p><Ext href={release.url}>{release.name}</Ext> · {fmt(release.date)}</p>}
              <div className="links" style={{ display: "flex", gap: 16, marginTop: 14, fontSize: ".88rem", flexWrap: "wrap" }}>
                <Ext href={`${REPO}/releases`}>Releases ↗</Ext>
                <Ext href={REPO}>Source code ↗</Ext>
                <Ext href={`${REPO}/commits/main`}>All commits ↗</Ext>
              </div>
            </div>
            <div className="card">
              <h3>Latest repository activity</h3>
              {commits === null && <p>Loading from GitHub…</p>}
              {commits && commits.length === 0 && <p>Could not reach GitHub right now. <Ext href={`${REPO}/commits/main`}>See the commits on GitHub ↗</Ext></p>}
              {commits && commits.length > 0 && (
                <ul style={{ listStyle: "none", padding: 0, margin: "8px 0 0", display: "grid", gap: 10 }}>
                  {commits.map((c) => (
                    <li key={c.sha} style={{ fontSize: ".9rem" }}>
                      <Ext href={c.url}><code>{c.sha}</code></Ext> <span style={{ color: "var(--text)" }}>{c.message}</span>
                      <div className="muted" style={{ fontSize: ".8rem" }}>{fmt(c.date)}</div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </Reveal>
        </div>
      </section>
      <Cta />
    </>
  );
}
