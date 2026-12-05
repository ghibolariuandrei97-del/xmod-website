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

/** New topic: the first message creates the discussion (through giscus). */
export function NewTopic() {
  const st = useForum();
  const cats = st.status === "ready" ? st.categories.filter((c) => !["Announcements", "Polls", "News"].includes(c.name)) : [];
  const [catId, setCatId] = useState("");
  const [title, setTitle] = useState("");
  const [go, setGo] = useState(false);
  const cat = cats.find((c) => c.id === catId) ?? cats.find((c) => c.name === "Q&A") ?? cats[0];
  const ok = title.trim().length >= 8;
  return (
    <section className="section forum-topic">
      <div className="wrap narrow">
        <Back />
        <h1 className="topic-h">New topic</h1>
        {st.status === "ready" && !st.repoId && <NotReady />}
        {st.status === "ready" && st.repoId && !go && (
          <form className="card new-topic" onSubmit={(e) => { e.preventDefault(); if (ok) setGo(true); }}>
            <label>Category
              <select value={cat?.id ?? ""} onChange={(e) => setCatId(e.target.value)}>
                {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </label>
            <label>Title
              <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} placeholder="e.g. Ham hook on weapon_knife does not fire" required />
            </label>
            <small className="muted">A clear title gets faster answers. Next you sign in with GitHub and write the first message.</small>
            <div className="btns" style={{ marginTop: 6 }}><button className="btn primary" type="submit" disabled={!ok}>Continue</button></div>
          </form>
        )}
        {go && st.status === "ready" && st.repoId && cat && (
          <>
            <div className="card post">
              <div className="t-meta" style={{ marginBottom: 6 }}><span className={"tag " + (CAT_STYLE[cat.slug] ?? "")}>{cat.name}</span></div>
              <h2 style={{ margin: 0 }}>{title.trim()}</h2>
              <p className="muted" style={{ marginTop: 10 }}>Write your message below. The topic is created when you post it, and it shows up in the list within about 15 minutes.</p>
              <button className="btn sm" style={{ marginTop: 6 }} onClick={() => setGo(false)}>Change title or category</button>
            </div>
            <Giscus repoId={st.repoId} categoryId={cat.id} category={cat.name} mapping="specific" term={title.trim()} inputTop />
          </>
        )}
      </div>
    </section>
  );
}
