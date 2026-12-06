// The documentation portal: the GitHub Wiki pages, grouped. Descriptions summarise each page.
export interface DocLink { page: string; title: string; desc: string }
export interface DocGroup { id: string; title: string; icon: string; links: DocLink[] }

export const DOC_GROUPS: DocGroup[] = [
  { id: "introduction", title: "Introduction", icon: "book", links: [
    { page: "Home", title: "Wiki home", desc: "What xmod is, the ecosystem at a glance, xmod in 20 lines." },
    { page: "Core-Overview", title: "Core overview", desc: "Every namespace of the core, conventions, vectors and constants." },
  ] },
  { id: "installation", title: "Installation", icon: "download", links: [
    { page: "Installation", title: "Installation", desc: "Files, the Metamod line, first start, checking that it works, updating." },
    { page: "xcmd", title: "xcmd", desc: "Build ready-to-upload folders for FTP servers, manage packages, monitor a server." },
  ] },
  { id: "getting-started", title: "Getting Started", icon: "bolt", links: [
    { page: "Your-First-Plugin", title: "Your first plugin", desc: "A complete kill-reward plugin, step by step: cvar, chat command, events." },
    { page: "Cookbook", title: "Cookbook", desc: "Copy-paste recipes: complete plugins and blocks to drop into one." },
  ] },
  { id: "configuration", title: "Configuration", icon: "log", links: [
    { page: "Configuration-Files", title: "Configuration files", desc: "xmod.cfg, plugins.ini, extensions.ini, users.ini and the plugins-*.ini files packages bring." },
  ] },
  { id: "architecture", title: "Core Architecture", icon: "layers", links: [
    { page: "Plugin-Lifecycle", title: "Plugin lifecycle & sandbox", desc: "When your code runs, what a plugin may do, limits, hot reload." },
    { page: "Events", title: "Events", desc: "The event bus and every built-in event." },
    { page: "API-Fullpack-Performance", title: "Fullpack & performance", desc: "AddToFullPack control and profiling with xmod.stats." },
  ] },
  { id: "lua-api", title: "Lua API", icon: "lua", links: [
    { page: "API-Core", title: "Core", desc: "register, events, exports, time, exec, log, map, constants." },
    { page: "API-Player", title: "Players", desc: "Name, team, health, money, origin, access, items…" },
    { page: "API-Entity", title: "Entities & traces", desc: "Create, find, read and write entities; private data; traces." },
    { page: "API-Messages", title: "Messages", desc: "Chat, HUD, center, fade, shake, menus, raw and blocked messages." },
    { page: "API-Commands", title: "Commands", desc: "Client, chat and server commands." },
    { page: "API-Cvars", title: "Cvars", desc: "Create, read, write and watch cvars; query client cvars." },
    { page: "API-Timers", title: "Timers", desc: "after, every, times, cancel." },
    { page: "API-Storage", title: "Storage", desc: "Key-value stores, files and typed vaults." },
    { page: "API-Sound-Precache", title: "Sound & precache", desc: "Emitting sounds and precaching resources safely." },
    { page: "Libraries", title: "Libraries", desc: "util, menu, vote, json and how require works." },
    { page: "Function-Index", title: "Function index", desc: "Every name that exists in xmod, in one list." },
  ] },
  { id: "plugin-development", title: "Plugin Development", icon: "code", links: [
    { page: "Porting-from-AMXX", title: "Coming from AMX Mod X", desc: "Pawn → Lua cheat sheet and a full port." },
    { page: "Writing-Extensions", title: "Writing extensions (C++)", desc: "Add your own xmod.<namespace> functions in a separate Metamod plugin." },
  ] },
  { id: "hooks", title: "Hooks and Events", icon: "hook", links: [
    { page: "Hooks-Ham", title: "Ham hooks", desc: "Virtual functions of game entities, like Hamsandwich. Work on stock CS." },
    { page: "Hooks-Messages", title: "User messages", desc: "Observe, change or block every network user message." },
  ] },
  { id: "reapi", title: "ReAPI Integration", icon: "chip", links: [
    { page: "Hooks-ReAPI", title: "ReAPI hooks", desc: "ReGameDLL hookchains as reapi:<Hook> events, with the full hook table." },
  ] },
  { id: "query", title: "xmod Query", icon: "db", links: [
    { page: "xmod-Query", title: "xmod_query", desc: "Async SQLite / MySQL, HTTP(S), TCP / UDP sockets." },
  ] },
  { id: "nexus", title: "Nexus", icon: "monitor", links: [
    { page: "Nexus", title: "Nexus", desc: "Concepts, install, rules for client-side features." },
    { page: "Nexus-API", title: "Nexus API reference", desc: "Every classic N.* function: elements, animation, widgets, input, camera, effects." },
    { page: "NexusScript", title: "NexusScript", desc: "Nexus 3.0: server-sent Lua that runs on the player's PC, the ui library, safety." },
    { page: "Nexus-Examples", title: "Nexus examples", desc: "Complete Nexus plugins." },
  ] },
  { id: "xbots", title: "xbots", icon: "bot", links: [
    { page: "xbots", title: "xbots", desc: "Human-like bots: native body, Lua brain, navigation graph and editor." },
  ] },
  { id: "codex", title: "Codex", icon: "cpu", links: [
    { page: "Codex", title: "Codex", desc: "Call, hook and patch any native function." },
    { page: "Codex-Functions-Types", title: "Functions & types", desc: "Describing native functions and their types." },
    { page: "Codex-Hooks", title: "Hooks", desc: "Pre / post hooks on native functions." },
    { page: "Codex-Finding-Code", title: "Finding code", desc: "Signatures, symbols, call graphs." },
    { page: "Codex-Memory-Patches", title: "Memory & patches", desc: "Typed memory access and code patches." },
    { page: "Codex-Library-Console", title: "Library & console", desc: "require(\"codex\") and the codex console commands." },
    { page: "Codex-Recipes", title: "Recipes & porting", desc: "Recipes and porting from Orpheu / Okapi." },
  ] },
  { id: "modcreator", title: "ModCreator", icon: "cube", links: [
    { page: "ModCreator", title: "ModCreator", desc: "Make whole mods with Lua: entities, NPCs, rounds, teams, weapons." },
    { page: "ModCreator-Entities-NPCs", title: "Entities & NPCs", desc: "Entity classes, NPC AI, studio models." },
    { page: "ModCreator-Rounds-Teams-Objectives", title: "Rounds, teams, objectives", desc: "Round control, custom teams and objectives." },
    { page: "ModCreator-Weapons", title: "Weapons", desc: "Custom weapons on a base CS weapon." },
    { page: "ModCreator-Native-API", title: "Tools & native API", desc: "Named private data, effects, helpers." },
  ] },
  { id: "physics", title: "Physics", icon: "atom", links: [
    { page: "Physics", title: "xmod_physics", desc: "Real physics with Jolt: install, what it does, cvars, limits." },
    { page: "Physics-API", title: "Physics API", desc: "Objects, joints, vehicles, queries, fields, gravity gun, breakables, events." },
  ] },
  { id: "metalog", title: "Metalog", icon: "log", links: [
    { page: "Library-metalog", title: "metalog", desc: "Logging and debugging: levels, Markdown files, master switch." },
  ] },
  { id: "translator", title: "Translator", icon: "globe", links: [
    { page: "Library-translator", title: "translator", desc: "Multi-language texts in the AMX Mod X dictionary format." },
  ] },
  { id: "administration", title: "Administration", icon: "users", links: [
    { page: "Admin-System", title: "Admin system", desc: "users.ini, access flags, admin commands, menus, votes, map manager." },
  ] },
  { id: "troubleshooting", title: "Troubleshooting", icon: "shield", links: [
    { page: "Troubleshooting", title: "Troubleshooting & FAQ", desc: "Reading error reports, common problems and answers." },
  ] },
];
