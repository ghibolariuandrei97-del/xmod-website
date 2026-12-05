import { useEffect, useState } from "react";
import { Ext, Link } from "../router";
import { I } from "../components/Icons";
import { Code } from "../components/Code";
import { Giscus } from "../components/Giscus";
import { GUIDES, type Block } from "../data/guides";
import { useForum, ago, CAT_STYLE, slugOf } from "../forum";
import { REPO } from "../data/site";

function NotReady() {
  return <div className="note" style={{ marginTop: 24 }}>Replies open as soon as the forum is connected to GitHub. Meanwhile you can read and post on <Ext href={`${REPO}/discussions`}>GitHub Discussions</Ext>.</div>;
}

function Back() { return <Link to="/community" className="back"><I.arrow width={15} style={{ transform: "scaleX(-1)" }} /> All topics</Link>; }

/** A topic from GitHub Discussions: /community/topic?n=12 */
export function Topic() {
  const st = useForum();
  const [n, setN] = useState<number | null>(null);
  useEffect(() => { const v = Number(new URLSearchParams(location.search).get("n")); setN(Number.isFinite(v) && v > 0 ? v : 0); }, []);
  const t = st.status === "ready" ? st.data.topics?.find((x) => x.n === n) : undefined;
  const cats = st.status === "ready" ? st.categories : [];
  useEffect(() => { if (t) document.title = `${t.title} — xmod forum`; }, [t]);
  return (
    <section className="section forum-topic">
      <div className="wrap narrow">
        <Back />
        {n === 0 && <h1 className="topic-h">Topic not found</h1>}
        {n !== null && n > 0 && (
          <>
            <h1 className="topic-h">{t ? t.title : `Topic #${n}`}</h1>
            {t && (
              <div className="topic-meta">
                {t.author && <img className="avatar" src={t.author.avatar + "&s=64"} alt="" width={28} height={28} />}
                <span>{t.author?.login ?? "ghost"} · {ago(t.created)}</span>
                {t.category && <span className={"tag " + (CAT_STYLE[t.category] ?? "")}>{cats.find((c) => c.slug === t.category)?.name ?? t.category}</span>}
                {t.answered && <span className="tag green">Answered</span>}
                <Ext href={t.url} className="muted" style={{ marginLeft: "auto", fontSize: ".85rem" }}>View on GitHub ↗</Ext>
              </div>
            )}
            {t?.html && <article className="card post"><div className="post-body gh" dangerouslySetInnerHTML={{ __html: t.html }} /></article>}
            {t?.html && <h2 className="replies-h">Replies</h2>}
            {st.status === "loading" && <p className="muted">Loading…</p>}
            {st.status === "ready" && (st.repoId ? <Giscus repoId={st.repoId} mapping="number" term={String(n)} /> : <NotReady />)}
          </>
        )}
      </div>
    </section>
  );
}

function Body({ blocks }: { blocks: Block[] }) {
  return (
    <div className="post-body">
      {blocks.map((b, i) => {
        if ("h" in b) return <h2 key={i}>{b.h}</h2>;
        if ("p" in b) return <p key={i}>{inline(b.p)}</p>;
        if ("ul" in b) return <ul key={i}>{b.ul.map((x, k) => <li key={k}>{inline(x)}</li>)}</ul>;
        return <Code key={i} code={b.code} lang={b.lang} />;
      })}
    </div>
  );
}
// `code` spans inside the guides' text
const inline = (s: string) => s.split(/(`[^`]+`)/).map((p, i) => (p.startsWith("`") ? <code key={i}>{p.slice(1, -1)}</code> : p));

/** A pinned topic written by the xmod team, with its own discussion thread for replies. */
export function GuideTopic({ slug }: { slug: string }) {
  const g = GUIDES.find((x) => x.slug === slug)!;
  const st = useForum();
  const cat = st.status === "ready" ? (st.categories.find((c) => c.name === g.category) ?? st.categories.find((c) => c.name === "General")) : undefined;
  return (
    <section className="section forum-topic">
      <div className="wrap narrow">
        <Back />
        <h1 className="topic-h">{g.title}</h1>
        <div className="topic-meta">
          <span className="avatar team" aria-hidden="true"><I.sparkle width={16} /></span>
          <span>xmod team · pinned</span>
          <span className={"tag " + (CAT_STYLE[slugOf(g.category)] ?? "")}>{g.category}</span>
        </div>
        <article className="card post"><Body blocks={g.body} /></article>
        <h2 className="replies-h">Replies</h2>
        {st.status === "loading" && <p className="muted">Loading…</p>}
        {st.status === "ready" && (st.repoId && cat ? <Giscus repoId={st.repoId} categoryId={cat.id} category={cat.name} mapping="specific" term={g.title} /> : <NotReady />)}
      </div>
    </section>
  );
}

/** New topic: title, category and body here; GitHub receives them pre-filled and the author confirms with one click. */
export function NewTopic() {
  const st = useForum();
  const cats = st.status === "ready" ? st.categories.filter((c) => !["Announcements", "Polls", "News"].includes(c.name)) : [];
  const [catId, setCatId] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [tab, setTab] = useState<"write" | "preview">("write");
  const [sent, setSent] = useState(false);
  const cat = cats.find((c) => c.id === catId) ?? cats.find((c) => c.name === "Q&A") ?? cats[0];
  const ok = title.trim().length >= 8 && body.trim().length >= 10 && !!cat;
  const url = cat ? `${REPO}/discussions/new?category=${encodeURIComponent(cat.slug)}&title=${encodeURIComponent(title.trim())}&body=${encodeURIComponent(body)}` : "";
  const tooLong = url.length > 7800;   // browsers and GitHub cut very long addresses

  async function post(e: React.FormEvent) {
    e.preventDefault();
    if (!ok) return;
    if (tooLong) {
      try { await navigator.clipboard.writeText(body); } catch { /* the user can still copy it */ }
      window.open(`${REPO}/discussions/new?category=${encodeURIComponent(cat!.slug)}&title=${encodeURIComponent(title.trim())}`, "_blank", "noopener");
    } else window.open(url, "_blank", "noopener");
    setSent(true);
  }

  return (
    <section className="section forum-topic">
      <div className="wrap narrow">
        <Back />
        <h1 className="topic-h">New topic</h1>
        {st.status === "loading" && <p className="muted">Loading…</p>}
        {st.status === "ready" && !cats.length && <NotReady />}
        {cats.length > 0 && !sent && (
          <form className="card new-topic" onSubmit={post}>
            <label>Category
              <select value={cat?.id ?? ""} onChange={(e) => setCatId(e.target.value)}>
                {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </label>
            <label>Title
              <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} placeholder="e.g. Ham hook on weapon_knife does not fire" required />
            </label>
            <div className="nt-body">
              <div className="nt-tabs" role="tablist">
                <button type="button" role="tab" aria-selected={tab === "write"} onClick={() => setTab("write")}>Write</button>
                <button type="button" role="tab" aria-selected={tab === "preview"} onClick={() => setTab("preview")}>Preview</button>
                <span className="muted">Markdown: **bold**, `code`, ```lua blocks```, - lists</span>
              </div>
              {tab === "write"
                ? <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={12} placeholder={"What do you want to share or ask?\n\nFor help: your xmod version, Windows/Linux, the full error from the console, and the code (in ```lua … ```)."} aria-label="Message" />
                : <div className="post-body nt-preview">{body.trim() ? <MiniMarkdown text={body} /> : <p className="muted">Nothing to preview yet.</p>}</div>}
            </div>
            {tooLong && <small className="note">Long message: the title and category go to GitHub pre-filled, and the message is copied — paste it there with Ctrl+V.</small>}
            <div className="btns" style={{ alignItems: "center" }}>
              <button className="btn primary" type="submit" disabled={!ok}><I.github width={17} /> Post</button>
              <small className="muted">Opens GitHub with everything filled in — click <b>Start discussion</b> there to publish. You need a free GitHub account.</small>
            </div>
          </form>
        )}
        {sent && (
          <div className="card post">
            <h2 style={{ marginTop: 0 }}>Almost done</h2>
            <p>GitHub opened in a new tab with your topic filled in. Click <b>Start discussion</b> there to publish it.</p>
            <p className="muted">It appears in the forum list within about 15 minutes. Replies can be written right here on the site.</p>
            <div className="btns" style={{ marginTop: 10 }}>
              <a className="btn" href={tooLong ? `${REPO}/discussions/new?category=${encodeURIComponent(cat!.slug)}&title=${encodeURIComponent(title.trim())}` : url} target="_blank" rel="noopener noreferrer">Open GitHub again <I.ext width={15} /></a>
              <button className="btn" onClick={() => setSent(false)}>Edit the topic</button>
              <Link to="/community" className="btn">Back to the forum</Link>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

/** A small, safe Markdown preview (headings, bold, italic, code, code blocks, lists, links as text). */
function MiniMarkdown({ text }: { text: string }) {
  const blocks: JSX.Element[] = [];
  const lines = text.replace(/\r/g, "").split("\n");
  let i = 0, k = 0;
  const inl = (s: string) => s.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/).map((p, j) =>
    p.startsWith("`") ? <code key={j}>{p.slice(1, -1)}</code> : p.startsWith("**") ? <b key={j}>{p.slice(2, -2)}</b> : p.startsWith("*") && p.length > 2 ? <i key={j}>{p.slice(1, -1)}</i> : p);
  while (i < lines.length) {
    const l = lines[i];
    if (l.startsWith("```")) {
      const lang = l.slice(3).trim(); const code: string[] = []; i++;
      while (i < lines.length && !lines[i].startsWith("```")) code.push(lines[i++]);
      i++; blocks.push(<Code key={k++} code={code.join("\n")} lang={lang === "lua" ? "lua" : lang === "ini" ? "ini" : "text"} />); continue;
    }
    if (/^#{1,3} /.test(l)) { blocks.push(<h2 key={k++}>{inl(l.replace(/^#+ /, ""))}</h2>); i++; continue; }
    if (/^\s*[-*] /.test(l)) {
      const items: string[] = []; while (i < lines.length && /^\s*[-*] /.test(lines[i])) items.push(lines[i++].replace(/^\s*[-*] /, ""));
      blocks.push(<ul key={k++}>{items.map((x, j) => <li key={j}>{inl(x)}</li>)}</ul>); continue;
    }
    if (!l.trim()) { i++; continue; }
    const para: string[] = []; while (i < lines.length && lines[i].trim() && !lines[i].startsWith("```") && !/^#{1,3} /.test(lines[i]) && !/^\s*[-*] /.test(lines[i])) para.push(lines[i++]);
    blocks.push(<p key={k++}>{inl(para.join(" "))}</p>);
  }
  return <>{blocks}</>;
}
