import { useMemo, useState } from "react";
import { Ext, Link } from "../router";
import { I } from "../components/Icons";
import { PageHead } from "../components/Layout";
import { REPO, wiki } from "../data/site";
import { GUIDES } from "../data/guides";
import { useForum, ago, CAT_STYLE, type Topic } from "../forum";

const FORUM = `${REPO}/discussions`;
type Sort = "latest" | "new" | "top" | "unanswered";

export default function Community() {
  const st = useForum();
  const [sort, setSort] = useState<Sort>("latest");
  const [cat, setCat] = useState<string>("all");
  const [q, setQ] = useState("");
  const data = st.status === "ready" ? st.data : null;
  const cats = st.status === "ready" ? st.categories : [];
  const topics = data?.topics ?? [];
  const ready = st.status === "ready" && !!st.repoId;

  const list = useMemo(() => {
    let t: Topic[] = topics.filter((x) => (cat === "all" || x.category === cat) && (!q || (x.title + " " + x.excerpt + " " + (x.author?.login ?? "")).toLowerCase().includes(q.toLowerCase())));
    if (sort === "new") t = [...t].sort((a, b) => b.created.localeCompare(a.created));
    else if (sort === "top") t = [...t].sort((a, b) => b.votes + b.replies - (a.votes + a.replies));
    else if (sort === "unanswered") t = t.filter((x) => x.replies === 0 || (x.category === "q-a" && !x.answered));
    return t;
  }, [topics, cat, q, sort]);
  const guides = GUIDES.filter((g) => (cat === "all" || cats.find((c) => c.slug === cat)?.name === g.category) && (!q || (g.title + g.summary).toLowerCase().includes(q.toLowerCase())));
  const count = (slug: string) => topics.filter((t) => t.category === slug).length;

  return (
    <>
      <PageHead eyebrow="Community" title={<>The xmod <span className="grad">forum.</span></>}>
        <p className="lead">Questions, plugins, ideas and news. Read freely; post and reply with your GitHub account, right here on the site.</p>
        <div className="btns" style={{ marginTop: 26 }}>
          <Link to="/community/new" className="btn primary"><I.code width={18} /> New topic</Link>
          <Ext href={FORUM} className="btn"><I.github width={18} /> Open on GitHub</Ext>
        </div>
      </PageHead>

      <section className="section" style={{ paddingTop: 44 }}>
        <div className="wrap forum-layout">
          <div>
            <div className="forum-tools">
              <div className="filters" role="group" aria-label="Sort topics" style={{ margin: 0 }}>
                {(["latest", "new", "top", "unanswered"] as Sort[]).map((s) => (
                  <button key={s} aria-pressed={sort === s} onClick={() => setSort(s)}>{s[0].toUpperCase() + s.slice(1)}</button>
                ))}
              </div>
              <input className="forum-search" type="search" placeholder="Search topics…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search topics" />
            </div>

            <div className="topics" role="list">
              {guides.map((g) => (
                <Link key={g.slug} to={`/community/guide/${g.slug}`} className="topic pinned" role="listitem">
                  <span className="avatar team" aria-hidden="true"><I.sparkle width={18} /></span>
                  <span className="t-main">
                    <span className="t-title"><span className="tag amber">Pinned</span> {g.title}</span>
                    <span className="t-meta">{g.summary}</span>
                  </span>
                  <span className="t-side"><span className={"tag " + (CAT_STYLE[g.category.toLowerCase().replace(/[^a-z]+/g, "-")] ?? "")}>{g.category}</span><small>xmod team</small></span>
                </Link>
              ))}

              {st.status === "loading" && <div className="topic empty">Loading topics…</div>}
              {st.status === "ready" && list.map((t) => (
                <Link key={t.n} to={`/community/topic?n=${t.n}`} className="topic" role="listitem">
                  {t.author ? <img className="avatar" src={t.author.avatar + "&s=64"} alt="" width={36} height={36} loading="lazy" /> : <span className="avatar" />}
                  <span className="t-main">
                    <span className="t-title">{t.answered && <span className="tag green">Answered</span>} {t.locked && <span className="tag">Locked</span>} {t.title}</span>
                    <span className="t-meta">{t.author?.login ?? "ghost"} · {ago(t.created)}{t.last ? ` · last reply ${ago(t.last.at)}${t.last.by ? " by " + t.last.by : ""}` : ""}</span>
                  </span>
                  <span className="t-side">
                    {t.category && <span className={"tag " + (CAT_STYLE[t.category] ?? "")}>{cats.find((c) => c.slug === t.category)?.name ?? t.category}</span>}
                    <small>{t.replies} {t.replies === 1 ? "reply" : "replies"}{t.votes ? ` · ▲ ${t.votes}` : ""}</small>
                  </span>
                </Link>
              ))}
              {st.status === "ready" && !list.length && (
                <div className="topic empty">
                  {topics.length ? "No topic matches." : ready ? <>No topics yet — <Link to="/community/new">start the first one</Link>.</> : <>The forum is being set up. Meanwhile, the pinned topics above are open.</>}
                </div>
              )}
            </div>
          </div>

          <aside className="forum-side">
            <div className="card">
              <h3>Categories</h3>
              <ul className="cat-list">
                <li><button aria-pressed={cat === "all"} onClick={() => setCat("all")}>All topics <span>{topics.length + GUIDES.length}</span></button></li>
                {cats.filter((c) => c.slug !== "polls").map((c) => (
                  <li key={c.id}><button aria-pressed={cat === c.slug} onClick={() => setCat(c.slug)}>{c.name} <span>{count(c.slug) + GUIDES.filter((g) => g.category === c.name).length}</span></button></li>
                ))}
              </ul>
            </div>
            <div className="card">
              <h3>How it works</h3>
              <p>Topics are stored in <Ext href={FORUM}>GitHub Discussions</Ext> of the xmod repository. Sign in with GitHub to post — free, and no spam bots.
                New topics appear in this list within about 15 minutes; they are visible on their own page right away.</p>
              {data?.updated && data.ok && <p style={{ marginTop: 10, fontSize: ".82rem" }} className="muted">List updated {ago(data.updated)}.</p>}
            </div>
            <div className="card">
              <h3>Before you ask</h3>
              <p>Check the <Link to="/docs">documentation</Link> and the <Ext href={wiki("Troubleshooting")}>troubleshooting page</Ext>. Bugs in xmod go to <Ext href={`${REPO}/issues`}>Issues</Ext>.</p>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}
