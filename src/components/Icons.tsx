import type { SVGProps } from "react";

// Hand-drawn 24px line icons (stroke = currentColor). No icon dependency.
const P = (d: string) => (p: SVGProps<SVGSVGElement>) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...p}>
    <path d={d} />
  </svg>
);

export const I = {
  lua: P("M12 3a9 9 0 1 0 9 9M16.5 5.5h.01M12 8v8h4"),
  layers: P("M12 3 2.5 8 12 13l9.5-5L12 3ZM2.5 12 12 17l9.5-5M2.5 16 12 21l9.5-5"),
  hook: P("M7 3v9a5 5 0 0 0 10 0V9M17 9l-2.5 2.5M17 9l2.5 2.5"),
  reload: P("M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"),
  db: P("M4 6c0-1.7 3.6-3 8-3s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3Zm0 0v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"),
  monitor: P("M3 5h18v11H3zM8 20h8M12 16v4M7 9h4M7 12h7"),
  bot: P("M12 3v3M7 8h10a3 3 0 0 1 3 3v5a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3v-5a3 3 0 0 1 3-3ZM9 13h.01M15 13h.01M2 13v2M22 13v2"),
  chip: P("M8 8h8v8H8zM5 5h14v14H5zM9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3"),
  log: P("M5 4h14v16H5zM8 8h8M8 12h8M8 16h5"),
  globe: P("M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3Z"),
  shield: P("M12 3 4 6v6c0 4.4 3.4 8.3 8 9 4.6-.7 8-4.6 8-9V6l-8-3ZM9 12l2 2 4-4"),
  puzzle: P("M10 4a2 2 0 1 1 4 0v2h4v4h-2a2 2 0 1 0 0 4h2v4h-4v-2a2 2 0 1 0-4 0v2H6v-4h2a2 2 0 1 0 0-4H6V6h4V4Z"),
  terminal: P("M4 5h16v14H4zM8 10l2.5 2L8 14M13 15h3"),
  book: P("M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5ZM4 19a2 2 0 0 1 2-2h13"),
  code: P("M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"),
  bolt: P("M13 2 4 14h7l-1 8 9-12h-7l1-8Z"),
  box: P("M12 3 3 7.5v9L12 21l9-4.5v-9L12 3ZM3 7.5 12 12l9-4.5M12 12v9"),
  github: P("M9 19c-4.3 1.4-4.3-2.5-6-3m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12.3 12.3 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21"),
  arrow: P("M5 12h14M13 6l6 6-6 6"),
  ext: P("M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"),
  download: P("M12 4v11M7 10l5 5 5-5M4 20h16"),
  search: P("M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14ZM20 20l-4-4"),
  menu: P("M4 7h16M4 12h16M4 17h16"),
  close: P("M6 6l12 12M18 6 6 18"),
  users: P("M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM2 21a7 7 0 0 1 14 0M16 3.5a4 4 0 0 1 0 7.5M22 21a7 7 0 0 0-4-6.3"),
  cursor: P("M5 3l14 7-6 2-2 6L5 3Z"),
  atom: P("M12 10.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3ZM3 12c0-2.2 4-4 9-4s9 1.8 9 4-4 4-9 4-9-1.8-9-4ZM7.5 4.2c1.9-1.1 5.4 1.4 7.9 5.7s2.8 8.6.9 9.7-5.4-1.4-7.9-5.7-2.8-8.6-.9-9.7Z"),
  cube: P("M12 2 3 7v10l9 5 9-5V7l-9-5ZM12 12 3 7M12 12l9-5M12 12v10"),
  ai: P("M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8L12 3ZM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z"),
  cpu: P("M12 2v3M12 19v3M5 12H2M22 12h-3M7 7h10v10H7zM10 10h4v4h-4z"),
  lock: P("M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0v4"),
  sparkle: P("M12 4v4M12 16v4M4 12h4M16 12h4M6.3 6.3l2.8 2.8M14.9 14.9l2.8 2.8M6.3 17.7l2.8-2.8M14.9 9.1l2.8-2.8"),
  map: P("M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2ZM9 4v14M15 6v14"),
  check: P("M4 12.5 9 17.5 20 6.5"),
};

export function Logo({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#3B82F6" /><stop offset="1" stopColor="#8B5CF6" /></linearGradient>
      </defs>
      <rect width="64" height="64" rx="15" fill="#0D1320" stroke="#202D42" />
      <path d="M19 19l26 26M45 19L19 45" stroke="url(#lg)" strokeWidth="7" strokeLinecap="round" />
      <circle cx="32" cy="32" r="5" fill="#F1F5FC" />
    </svg>
  );
}
