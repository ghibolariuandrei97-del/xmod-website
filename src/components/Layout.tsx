import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, Ext, useRoute } from "../router";
import { I, Logo } from "./Icons";
import { NAV, REPO, WIKI, SITE_REPO, VERSION, wiki } from "../data/site";

export function Nav() {
  const { path } = useRoute();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(scrollY > 8);
    on(); addEventListener("scroll", on, { passive: true });
    return () => removeEventListener("scroll", on);
  }, []);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, [open]);
  const active = (to: string) => path === to || path.startsWith(to + "/");
  return (
    <>
    <header className={"nav" + (scrolled ? " scrolled" : "") + (open ? " open" : "")}>
      <div className="wrap">
        <Link to="/" className="brand" aria-label="xmod home"><Logo /> xmod <span className="ver">v{VERSION.xmod}</span></Link>
        <nav className="nav-links" aria-label="Main">
          {NAV.map((n) => <Link key={n.to} to={n.to} className={active(n.to) ? "active" : ""} aria-current={active(n.to) ? "page" : undefined}>{n.label}</Link>)}
        </nav>
        <div className="nav-cta">
          <Ext className="btn sm" href={REPO}><I.github width={16} height={16} /> GitHub</Ext>
        </div>
        <button className="burger" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="mobile-menu" onClick={() => setOpen(!open)}>
          {open ? <I.close width={20} height={20} /> : <I.menu width={20} height={20} />}
        </button>
      </div>
    </header>
        <div className={"mobile-menu" + (open ? " open" : "")} id="mobile-menu" aria-hidden={!open}>
          <Link to="/" className={"ml" + (path === "/" ? " active" : "")}>Home <I.arrow width={18} /></Link>
          {NAV.map((n) => <Link key={n.to} to={n.to} className={"ml" + (active(n.to) ? " active" : "")}>{n.label} <I.arrow width={18} /></Link>)}
          <Link to="/about" className={"ml" + (active("/about") ? " active" : "")}>About <I.arrow width={18} /></Link>
          <div className="btns">
            <Ext className="btn primary" href={WIKI}><I.book width={18} /> Wiki</Ext>
            <Ext className="btn" href={REPO}><I.github width={18} /> GitHub</Ext>
          </div>
        </div>
    </>
  );
}

export function Footer() {
  return (
    <footer className="footer">
      <div className="wrap">
        <div className="foot-grid">
          <div>
            <Link to="/" className="brand"><Logo /> xmod</Link>
            <p className="muted" style={{ marginTop: 16, maxWidth: 340, fontSize: ".92rem" }}>
              A Lua 5.4 scripting platform for Counter-Strike 1.6 / GoldSrc servers. Metamod plugin, open source, Windows and Linux.
            </p>
          </div>
          <div>
            <h4>Project</h4>
            <ul>
              <li><Link to="/features">Features</Link></li>
              <li><Link to="/nexus">Nexus</Link></li>
              <li><Link to="/physics">Physics</Link></li>
              <li><Link to="/ecosystem">Ecosystem</Link></li>
              <li><Link to="/community">Forum</Link></li>
              <li><Link to="/about">About</Link></li>
            </ul>
          </div>
          <div>
            <h4>Build</h4>
            <ul>
              <li><Link to="/docs">Documentation</Link></li>
              <li><Link to="/developers">Developers</Link></li>
              <li><Ext href={wiki("Your-First-Plugin")}>First plugin</Ext></li>
              <li><Link to="/converter">Pawn → Lua converter</Link></li>
              <li><Link to="/generator">xmod Generator</Link></li>
              <li><Ext href={wiki("Function-Index")}>Function index</Ext></li>
            </ul>
          </div>
          <div>
            <h4>Get it</h4>
            <ul>
              <li><Link to="/downloads">Download</Link></li>
              <li><Ext href={REPO}>GitHub repository</Ext></li>
              <li><Ext href={WIKI}>GitHub Wiki</Ext></li>
              <li><Ext href={SITE_REPO}>Website source</Ext></li>
            </ul>
          </div>
        </div>
        <div className="foot-bottom">
          <span>xmod {VERSION.xmod} · Nexus {VERSION.nexus} · Codex {VERSION.codex} · ModCreator {VERSION.modcreator} · Physics {VERSION.physics} · xbots {VERSION.xbots}</span>
          <span>Counter-Strike and GoldSrc are trademarks of Valve Corporation. xmod is an independent project.</span>
        </div>
      </div>
    </footer>
  );
}

/** Fades children in when they scroll into view (content is visible without JS and with reduced motion). */
export function Reveal({ children, className = "", delay = 0, as: Tag = "div" }: { children: ReactNode; className?: string; delay?: number; as?: "div" | "section" }) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"ssr" | "hidden" | "in">("ssr");
  useEffect(() => {
    const el = ref.current;
    if (!el || !("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const r = el.getBoundingClientRect();
    if (r.top < innerHeight) return; // already visible: leave it
    setState("hidden");
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setState("in"); io.disconnect(); } }, { rootMargin: "0px 0px -8% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const cls = state === "ssr" ? "" : state === "hidden" ? "reveal" : "reveal in";
  return <Tag ref={ref} className={(cls + " " + className).trim()} style={delay ? { transitionDelay: delay + "ms" } : undefined}>{children}</Tag>;
}

export function PageHead({ eyebrow, title, children }: { eyebrow: string; title: ReactNode; children?: ReactNode }) {
  return (
    <section className="page-head">
      <div className="hero-bg" aria-hidden="true"><div className="orb o1" /><div className="orb o2" /></div>
      <div className="grid-bg" aria-hidden="true" />
      <div className="wrap">
        <div className="eyebrow">{eyebrow}</div>
        <h1>{title}</h1>
        {children}
      </div>
    </section>
  );
}

export function Cta() {
  return (
    <section className="section tight">
      <div className="wrap">
        <Reveal className="cta">
          <div className="grid-bg" aria-hidden="true" />
          <div style={{ position: "relative" }}>
            <div className="eyebrow">Open source · Windows and Linux</div>
            <h2>Write your next server plugin in Lua.</h2>
            <p className="lead">Drop a <code>.lua</code> file in <code>addons/xmod/plugins/</code>, type <code>xmod reload</code>, and it runs. No compiler, no restart.</p>
            <div className="btns">
              <Link to="/downloads" className="btn primary"><I.download width={18} /> Download xmod {VERSION.xmod}</Link>
              <Ext href={REPO} className="btn"><I.github width={18} /> Star on GitHub</Ext>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
