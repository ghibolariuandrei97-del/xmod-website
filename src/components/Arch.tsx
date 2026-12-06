// The real xmod architecture, as described in the wiki (Core Overview, Writing Extensions, Nexus).
export function ArchDiagram() {
  const box = (x: number, y: number, w: number, h: number, title: string, sub: string, cls = "box", mono?: string) => (
    <g>
      <rect className={cls} x={x} y={y} width={w} height={h} rx={12} />
      <text x={x + 16} y={y + 26} fontSize={14} fontWeight={600}>{title}</text>
      <text className="sub" x={x + 16} y={y + 44}>{sub}</text>
      {mono && <text className="sub mono" x={x + 16} y={y + h - 14} fontSize={10.5} style={{ fill: "#67e8f9" }}>{mono}</text>}
    </g>
  );
  return (
    <svg className="arch" viewBox="0 0 760 540" role="img" aria-labelledby="arch-t arch-d">
      <title id="arch-t">xmod architecture</title>
      <desc id="arch-d">Lua plugins and libraries run on the xmod core, a Metamod plugin with an embedded Lua 5.4 VM. C++ extensions (xmod_query, Codex, ModCreator, xmod_physics, xbots) add namespaces through the extension API. Metamod connects xmod to the HLDS engine and the game DLL. Nexus, built into the core, talks to the Nexus client on the players' PCs.</desc>
      <defs>
        <linearGradient id="coreg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#14284a" /><stop offset="1" stopColor="#21184a" /></linearGradient>
        <linearGradient id="flowg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#60a5fa" /><stop offset="1" stopColor="#a78bfa" /></linearGradient>
        <marker id="ah" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0 10 5 0 10z" fill="#60a5fa" /></marker>
      </defs>

      {/* Lua layer */}
      <text className="sub mono" x={20} y={22} fontSize={10.5} letterSpacing="1.5">LUA 5.4 · YOUR CODE</text>
      {box(20, 34, 250, 74, "Plugins", "addons/xmod/plugins/*.lua", "box", "xmod.on(…) · xmod.cmd.say(…)")}
      {box(286, 34, 214, 74, "Libraries", "require(\"name\")", "box", "menu · vote · json · metalog …")}

      {/* core */}
      <text className="sub mono" x={20} y={150} fontSize={10.5} letterSpacing="1.5">XMOD CORE · METAMOD PLUGIN (C++17)</text>
      <rect className="box core" x={20} y={162} width={480} height={156} rx={14} />
      <text x={38} y={192} fontSize={17} fontWeight={700}>xmod core</text>
      <text className="sub" x={38} y={212}>Lua 5.4 VM · per-plugin sandbox · watchdog · hot reload</text>
      {[["events", 38], ["player · ent", 118], ["msg · cmd", 220], ["cvar · timer", 312], ["vault · kv", 410]].map(([t, x]) => (
        <g key={t as string}><rect x={x as number} y={228} width={(t as string).length * 7 + 18} height={24} rx={7} fill="rgba(8,11,18,.5)" stroke="#2b3b56" /><text className="mono" x={(x as number) + 9} y={244} fontSize={11} style={{ fill: "#cbd5e1" }}>{t}</text></g>
      ))}
      {[["ham:*", 38], ["reapi:*", 102], ["fullpack", 178], ["ext API", 258]].map(([t, x]) => (
        <g key={t as string}><rect x={x as number} y={262} width={(t as string).length * 7 + 18} height={24} rx={7} fill="rgba(8,11,18,.5)" stroke="#2b3b56" /><text className="mono" x={(x as number) + 9} y={278} fontSize={11} style={{ fill: "#cbd5e1" }}>{t}</text></g>
      ))}
      <rect x={344} y={262} width={140} height={44} rx={9} fill="rgba(139,92,246,.16)" stroke="rgba(167,139,250,.55)" />
      <text x={356} y={281} fontSize={12.5} fontWeight={600}>Nexus server</text>
      <text className="sub" x={356} y={297} fontSize={10}>built into the core</text>

      {/* extensions */}
      <text className="sub mono" x={530} y={22} fontSize={10.5} letterSpacing="1.5">C++ EXTENSIONS</text>
      {[["xmod_query", "SQL · HTTP · sockets", 32], ["Codex", "native call · hook · patch", 88], ["ModCreator", "NPCs · rounds · weapons", 144], ["xmod_physics", "Jolt physics · joints · cars", 200], ["xbots", "human-like bots", 256]].map(([t, s, y]) => (
        <g key={t as string}>
          <rect className="box" x={530} y={y as number} width={210} height={46} rx={11} />
          <text x={546} y={(y as number) + 20} fontSize={13.5} fontWeight={600}>{t}</text>
          <text className="sub" x={546} y={(y as number) + 35} fontSize={10.5}>{s}</text>
        </g>
      ))}
      <path d="M530 150 C 515 150, 515 200, 500 200" stroke="url(#flowg)" strokeWidth={1.6} fill="none" className="flow" markerEnd="url(#ah)" />

      {/* arrows Lua -> core */}
      <path d="M145 108 V160" stroke="#60a5fa" strokeWidth={1.6} className="flow" markerEnd="url(#ah)" />
      <path d="M393 108 V160" stroke="#60a5fa" strokeWidth={1.6} className="flow" markerEnd="url(#ah)" />

      {/* engine */}
      <path d="M260 318 V352" stroke="#60a5fa" strokeWidth={1.6} className="flow" markerEnd="url(#ah)" />
      {box(20, 356, 480, 54, "Metamod", "loads xmod and its extensions into the server")}
      <path d="M260 410 V444" stroke="#60a5fa" strokeWidth={1.6} className="flow" markerEnd="url(#ah)" />
      {box(20, 448, 230, 72, "HLDS engine", "Windows · Linux · listen servers")}
      {box(270, 448, 230, 72, "Game DLL", "CS 1.6 stock or ReGameDLL")}

      {/* clients */}
      <text className="sub mono" x={530} y={330} fontSize={10.5} letterSpacing="1.5">PLAYERS' PCS</text>
      <rect x={530} y={342} width={210} height={178} rx={12} fill="rgba(139,92,246,.08)" stroke="rgba(167,139,250,.4)" />
      <text x={546} y={368} fontSize={14} fontWeight={600}>Nexus client</text>
      <text className="sub" x={546} y={386}>client.dll · client.so</text>
      {["HUDs · windows · 3D", "camera · input · sounds", "NexusScript sandbox", "(Lua on the client)"].map((t, i) => (
        <text key={t} className="sub" x={546} y={414 + i * 22} fontSize={11.5} style={i === 2 ? { fill: "#c4b5fd" } : undefined}>{i < 3 ? "▸ " : "  "}{t}</text>
      ))}
      <path d="M484 290 C 515 290, 505 400, 528 400" stroke="#a78bfa" strokeWidth={1.6} fill="none" className="flow" markerEnd="url(#ah)" />
    </svg>
  );
}
