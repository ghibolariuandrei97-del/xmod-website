// Facts about the project, in one place. Everything here is taken from the xmod repository and its wiki.
// Versions below are only the fallback: the Downloads page reads the live list from xcmd.json in the repository.

export const OWNER = "ghibolariuandrei97-del";
export const REPO = `https://github.com/${OWNER}/xmod`;
export const WIKI = `${REPO}/wiki`;
export const RAW = `https://raw.githubusercontent.com/${OWNER}/xmod/main`;
export const SITE_REPO = `https://github.com/${OWNER}/xmod-website`;

/** Link to a GitHub Wiki page, optionally to a heading anchor. */
export const wiki = (page: string, anchor?: string) => `${WIKI}/${page}${anchor ? "#" + anchor : ""}`;
/** Direct download of a file in the repository root (release zips live there). */
export const file = (name: string) => `${REPO}/raw/main/${encodeURIComponent(name)}`;
export const blob = (path: string) => `${REPO}/blob/main/${path}`;

export interface Pkg { name: string; title?: string; version: string; file?: string; kind?: string; description?: string; requires?: string[] }

/** Snapshot of xcmd.json (repository root) at build time; replaced at runtime by the live file. */
export const PACKAGES_SNAPSHOT: Pkg[] = [
  { name: "xmod", title: "xmod core", version: "0.4.5", file: "xmod_0.4.5.zip" },
  { name: "codex", version: "1.1.0", file: "xmod_codex_1.1.0.zip" },
  { name: "xbot", title: "xbots", version: "1.0.3", file: "xmod_bots_1.0.3.zip" },
  { name: "modcreator", title: "ModCreator", version: "1.0.0", file: "modCreator.zip" },
  { name: "physics", title: "xmod_physics", kind: "extension", version: "1.0.0", file: "xmod_physics_1.0.0.zip", description: "Real rigid-body physics (Jolt): the map is solid, objects, joints, cars, water, gravity gun, breakables.", requires: ["xmod"] },
  { name: "war3", title: "Warcraft 3 FT", kind: "plugin", version: "1.0", file: "war3.lua", description: "Warcraft 3 races, skills and levels for CS 1.6 (single xmod plugin).", requires: ["xmod"] },
  { name: "xzombie", title: "XZombie", kind: "mod", version: "1.0.1", file: "xzombie_1.0.1.zip", description: "Zombie mod with Nexus HUD, Nemesis mode and effects.", requires: ["xmod"] },
  { name: "dronerush", title: "Drone Rush", kind: "mod", version: "1.0", file: "drone_rush_1.0.zip", description: "Drone waves built with ModCreator.", requires: ["xmod", "modcreator"] },
];

export const VERSION = { xmod: "0.4.5", nexus: "3.0", codex: "1.1.0", modcreator: "1.0.0", physics: "1.0.0", xbots: "1.0.3", xcmd: "1.1.0" };

export const NAV = [
  { to: "/features", label: "Features" },
  { to: "/docs", label: "Docs" },
  { to: "/nexus", label: "Nexus" },
  { to: "/physics", label: "Physics" },
  { to: "/ecosystem", label: "Ecosystem" },
  { to: "/developers", label: "Developers" },
  { to: "/converter", label: "Converter" },
  { to: "/community", label: "Forum" },
  { to: "/downloads", label: "Download" },
];
