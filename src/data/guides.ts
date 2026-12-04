// Pinned starter topics of the forum, written by the xmod team. Each one has its own discussion thread for replies.
export type Block = { h: string } | { p: string } | { ul: string[] } | { code: string; lang?: "lua" | "ini" | "sh" | "text" };
export interface Guide { slug: string; title: string; category: string; summary: string; body: Block[] }

export const GUIDES: Guide[] = [
  {
    slug: "welcome", title: "Welcome to the xmod forum — read this first", category: "General",
    summary: "What goes where, how to ask so you get an answer, and the few rules.",
    body: [
      { p: "This is the place for everything around xmod: questions, plugins you made, ideas, and news. Everyone can read. To post or reply you sign in with a free GitHub account — that keeps spam out without us running our own login system." },
      { h: "Where to post" },
      { ul: [
        "Q&A — help with a plugin, an error or the installation. When an answer solves it, mark it as the answer.",
        "xmod Plugins .Lua — plugins and mods you wrote, or are writing, in Lua.",
        "xmod Extensions (.dll/.so) — C++ extensions: Codex, ModCreator, xbots, xmod_query, or your own.",
        "Bugs/Requests — something broken in xmod, or a feature you'd like.",
        "General — everything else. News — announcements from the maintainers.",
      ] },
      { h: "Asking for help" },
      { ul: [
        "Write what you run: the output of `xmod version`, Windows or Linux, ReGameDLL or stock CS.",
        "Paste the complete error report from the server console. It names the file, the line and usually a hint.",
        "Show the shortest code that still fails, inside a code block (```lua).",
        "Search the documentation first — most questions are already answered there.",
      ] },
      { h: "Rules" },
      { ul: ["Be kind. Everyone here builds for the same old game in their free time.", "No advertising of paid services, no cheats.", "One problem per topic, with a title that says what it is."] },
    ],
  },
  {
    slug: "xmod-and-amxx", title: "FAQ: xmod and AMX Mod X", category: "Q&A",
    summary: "Can they run together? Do AMXX plugins work? What about admins and dictionaries?",
    body: [
      { h: "Can xmod run together with AMX Mod X?" },
      { p: "Yes. Both are Metamod plugins, so both can be loaded on the same server. Avoid hooking the same things twice (for example two plugins that both change the damage). Usually you move a server to xmod step by step and then remove AMXX." },
      { h: "Do my .amxx plugins run on xmod?" },
      { p: "No — xmod runs Lua, not compiled Pawn. Plugins have to be ported. The Pawn → Lua converter on this site does most of the mechanical work and marks the places that need a human as TODO." },
      { h: "Do I lose my admins?" },
      { p: "No. xmod's admin plugin reads configs/users.ini in the AMX Mod X format, with the same access flags." },
      { h: "And my translations (data/lang/*.txt)?" },
      { p: "The translator library reads AMX Mod X dictionary files unchanged. Players pick their language with say /lang." },
      { h: "Do I need ReGameDLL?" },
      { p: "No. Engine events and Ham hooks work on stock CS 1.6. With ReGameDLL installed you also get the reapi:<Hook> events." },
    ],
  },
  {
    slug: "porting-first-plugin", title: "Porting your first AMXX plugin, step by step", category: "xmod Plugins .Lua",
    summary: "From a .sma file to a running xmod plugin with the converter, xmod check and xmod reload.",
    body: [
      { h: "1. Convert" },
      { p: "Open the Pawn → Lua converter, paste the .sma (or open the file) and download the .lua. Read the list under the code: every TODO is something the converter would rather not guess — menus, & parameters, #include files." },
      { h: "2. Install" },
      { code: "; addons/xmod/configs/plugins.ini\nmyplugin.lua", lang: "ini" },
      { p: "Copy the file to addons/xmod/plugins/ and add it to plugins.ini." },
      { h: "3. Check, then reload" },
      { code: "> xmod check      # syntax and every xmod.* name, without running anything\n> xmod reload     # runs every plugin again, the server keeps running\n> xmod plugins    # shows why a plugin is DISABLED", lang: "sh" },
      { h: "4. Fix what's left" },
      { p: "Most remaining work is the TODO lines. The wiki page \"Coming from AMX Mod X\" lists the xmod equivalent of every common AMXX function. Stuck? Post the TODO line and the original Pawn in Q&A." },
    ],
  },
  {
    slug: "release-0-4-5", title: "xmod 0.4.5 and Nexus 3 (NexusScript) — feedback thread", category: "General",
    summary: "What's new, what's tested, and where to report what you find.",
    body: [
      { p: "xmod 0.4.5 brings Nexus 3.0: the server can send Lua scripts that run on the player's PC every frame, in a strict sandbox — HUDs, real windows with the ui library, radars, 3D drawing, camera, sounds and per-server storage." },
      { h: "What is tested" },
      { ul: [
        "Automated tests for the server side and for the client sandbox, including hostile scripts (pattern bombs, endless loops, memory bombs) and 20 000 random protocol messages.",
        "The Windows client.dll was compile-checked but has not yet run in a real game client.",
      ] },
      { h: "Please report" },
      { ul: ["Your platform (Windows / Linux), xmod version and whether the client is Steam or another build.", "What you expected and what happened; for script errors, the output of nexus_lua_list in the game console."] },
      { p: "Replies below. A bug with steps to reproduce deserves its own topic in Bugs/Requests." },
    ],
  },
  {
    slug: "show-your-server", title: "Show your server and your plugins", category: "xmod Plugins .Lua",
    summary: "Running xmod somewhere? Tell everyone what you built.",
    body: [
      { p: "Running xmod on a server, or wrote a plugin worth sharing? Reply here with:" },
      { ul: ["the server name and address (if it's public),", "the mod or plugins you run on xmod,", "a screenshot or a link to the code, if you want to share it."] },
      { p: "Larger projects deserve their own topic in xmod Plugins .Lua." },
    ],
  },
];
