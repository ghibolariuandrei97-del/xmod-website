import type { ComponentType } from "react";
import Home from "./pages/Home";
import Features from "./pages/Features";
import Docs from "./pages/Docs";
import Nexus from "./pages/Nexus";
import Ecosystem from "./pages/Ecosystem";
import Developers from "./pages/Developers";
import Downloads from "./pages/Downloads";
import About from "./pages/About";
import NotFound from "./pages/NotFound";
import Converter from "./pages/Converter";
import Community from "./pages/Community";
import Generator from "./pages/Generator";
import Physics from "./pages/Physics";
import { Topic, NewTopic, GuideTopic } from "./pages/ForumTopic";
import { GUIDES } from "./data/guides";

export interface Route { path: string; title: string; description: string; Component: ComponentType }

export const SITE_NAME = "xmod";
export const SITE_URL = "https://ghibolariuandrei97-del.github.io/xmod-website";

export const ROUTES: Route[] = [
  { path: "/", Component: Home, title: "xmod — The next generation of GoldSrc modding",
    description: "xmod is a Lua 5.4 scripting platform for Counter-Strike 1.6 / GoldSrc servers: a Metamod plugin with hot reload, sandboxing, async I/O, ReAPI hooks and Nexus client features." },
  { path: "/features", Component: Features, title: "Features — xmod",
    description: "Lua 5.4 scripting, Metamod architecture, integrated ReAPI, hot reload, xmod_query, Nexus, xbots, Codex, metalog, translator, admin system and C++ extensions." },
  { path: "/docs", Component: Docs, title: "Documentation — xmod",
    description: "The xmod documentation portal: search and browse every page of the xmod GitHub Wiki, from installation to native hooks." },
  { path: "/nexus", Component: Nexus, title: "Nexus — the client half of xmod",
    description: "Nexus brings real HUDs, windows, 3D effects and NexusScript — sandboxed Lua that runs on the player's PC — to Counter-Strike 1.6 servers." },
  { path: "/physics", Component: Physics, title: "xmod_physics — real physics for Counter-Strike 1.6",
    description: "xmod_physics puts Jolt Physics inside the CS 1.6 server: the map is solid, objects fall, roll, float and break, joints, drivable cars, gravity gun, force fields — all scriptable in Lua." },
  { path: "/ecosystem", Component: Ecosystem, title: "Ecosystem — xmod",
    description: "The xmod ecosystem: core, extensions (xmod_query, Codex, ModCreator, xmod_physics, xbots), libraries, the Nexus client, developer tools and packages." },
  { path: "/developers", Component: Developers, title: "Developers — xmod",
    description: "Build on xmod: Lua plugins, plugin lifecycle, development workflow, Codex, NexusScript and C++ extensions." },
  { path: "/downloads", Component: Downloads, title: "Download xmod",
    description: "Download the latest xmod release, extensions and tools. Changelog and installation steps." },
  { path: "/converter", Component: Converter, title: "Pawn → Lua converter — xmod",
    description: "Convert AMX Mod X Pawn plugins (.sma) to xmod Lua in your browser. Maps commands, cvars, events, Ham and ReAPI hooks, tasks, HUD, nVault and more." },
  { path: "/community", Component: Community, title: "Forum — xmod",
    description: "The xmod forum: questions and answers, plugins, ideas and announcements. Read freely, post with your GitHub account." },
  { path: "/community/topic", Component: Topic, title: "Topic — xmod forum", description: "A discussion on the xmod forum." },
  { path: "/community/new", Component: NewTopic, title: "New topic — xmod forum", description: "Start a new topic on the xmod forum." },
  ...GUIDES.map((g) => ({ path: `/community/guide/${g.slug}`, Component: () => <GuideTopic slug={g.slug} />, title: `${g.title} — xmod forum`, description: g.summary })),
  { path: "/generator", Component: Generator, title: "xmod Generator — CS 1.6 models and maps from scripts",
    description: "xmod Generator builds Counter-Strike 1.6 models (.mdl), maps (.bsp), sprites and skyboxes from XGS scripts, with its own BSP compiler, procedural materials and generated xmod plugins." },
  { path: "/about", Component: About, title: "About — xmod",
    description: "Why xmod exists, its goals, architecture and philosophy, and its place in the GoldSrc ecosystem." },
];

export const NOT_FOUND: Route = { path: "/404", Component: NotFound, title: "Page not found — xmod", description: "This page does not exist." };

export const findRoute = (path: string) => ROUTES.find((r) => r.path === path) ?? NOT_FOUND;
