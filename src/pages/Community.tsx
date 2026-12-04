import { Ext, Link } from "../router";
import { I } from "../components/Icons";
import { PageHead, Reveal } from "../components/Layout";
import { REPO, wiki } from "../data/site";

const FORUM = `${REPO}/discussions`;
const CATS = [
  { slug: "q-a", t: "Q&A", d: "Ask for help with a plugin, an error or the installation. Mark the answer that solved it.", ico: I.book },
  { slug: "show-and-tell", t: "Show and tell", d: "Share plugins, mods and servers built with xmod.", ico: I.sparkle },
  { slug: "ideas", t: "Ideas", d: "Suggest features for xmod, Nexus and the extensions.", ico: I.ai },
  { slug: "general", t: "General", d: "Everything else about xmod and GoldSrc servers.", ico: I.users },
  { slug: "announcements", t: "Announcements", d: "New versions and important news.", ico: I.bolt },
  { slug: "polls", t: "Polls", d: "Vote on what comes next.", ico: I.layers },
];

export default function Community() {
  return (
    <>
      <PageHead eyebrow="Community" title={<>The xmod <span className="grad">forum.</span></>}>
        <p className="lead">Questions, plugins, ideas and announcements live in GitHub Discussions on the xmod repository: free, searchable, with
          threads, answers and notifications. Reading needs no account; posting needs a free GitHub account.</p>
        <div className="btns" style={{ marginTop: 28 }}>
          <Ext href={FORUM} className="btn primary"><I.users width={18} /> Open the forum</Ext>
          <Ext href={`${FORUM}/new/choose`} className="btn">Start a discussion <I.ext width={16} /></Ext>
        </div>
      </PageHead>

      <section className="section" style={{ paddingTop: 64 }}>
        <div className="wrap">
          <Reveal className="head"><div className="eyebrow">Categories</div><h2>Where to post.</h2></Reveal>
          <div className="grid g3">
            {CATS.map((c, i) => (
              <Reveal key={c.slug} delay={i * 50}>
                <Ext href={`${FORUM}/categories/${c.slug}`} className="card hover" style={{ height: "100%" }}>
                  <div className="ico"><c.ico /></div><h3>{c.t}</h3><p>{c.d}</p><span className="more">Open <I.ext width={14} /></span>
                </Ext>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="section band">
        <div className="wrap split" style={{ alignItems: "start" }}>
          <Reveal>
            <div className="eyebrow">Asking for help</div>
            <h2>Get an answer faster.</h2>
            <ul className="checks">
              <li><b>Say what you run:</b> the output of <code>xmod version</code>, Windows or Linux, ReGameDLL or stock CS.</li>
              <li><b>Paste the full error report</b> from the server console — it names the file, the line and a hint.</li>
              <li><b>Show the code</b> in a code block (<code>```lua</code>), the shortest version that still fails.</li>
              <li><b>Search first:</b> the <Link to="/docs">documentation</Link> and the <Ext href={wiki("Troubleshooting")}>troubleshooting page</Ext> answer most questions.</li>
            </ul>
          </Reveal>
          <Reveal delay={100}>
            <div className="eyebrow">Other channels</div>
            <h2>Bugs and code.</h2>
            <ul className="checks">
              <li><b>Found a bug in xmod?</b> Open an <Ext href={`${REPO}/issues`}>issue</Ext> instead of a discussion, so it can be tracked and closed.</li>
              <li><b>Porting a plugin?</b> Try the <Link to="/converter">Pawn → Lua converter</Link>, then ask in Q&amp;A about what it marked TODO.</li>
              <li><b>Be kind.</b> Everyone here builds for the same old game in their free time.</li>
            </ul>
          </Reveal>
        </div>
      </section>
    </>
  );
}
