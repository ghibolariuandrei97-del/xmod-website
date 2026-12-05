// Runs in GitHub Actions after the build: reads the xmod GitHub Discussions (the forum) and writes dist/forum.json,
// which the Forum page loads in the browser. No token ever reaches the browser.
//   FORUM_TOKEN (optional repository secret) or GITHUB_TOKEN (default in Actions) is used for the GitHub GraphQL API.
import { writeFileSync, mkdirSync } from "node:fs";

const OWNER = "ghibolariuandrei97-del", REPO = "xmod";
const token = process.env.FORUM_TOKEN || process.env.GITHUB_TOKEN;
const out = new URL("../dist/forum.json", import.meta.url);
mkdirSync(new URL("../dist/", import.meta.url), { recursive: true });

const query = `query($owner: String!, $name: String!) {
  repository(owner: $owner, name: $name) {
    id
    hasDiscussionsEnabled
    discussionCategories(first: 25) { nodes { id name slug description isAnswerable } }
    discussions(first: 100, orderBy: { field: UPDATED_AT, direction: DESC }) {
      totalCount
      nodes {
        number title url createdAt updatedAt upvoteCount isAnswered locked bodyText bodyHTML
        author { login avatarUrl }
        category { name slug }
        comments(last: 1) { totalCount nodes { createdAt author { login } } }
      }
    }
  }
}`;

async function main() {
  if (!token) throw new Error("no token (run in GitHub Actions or set FORUM_TOKEN)");
  const r = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { Authorization: `bearer ${token}`, "Content-Type": "application/json", "User-Agent": "xmod-website" },
    body: JSON.stringify({ query, variables: { owner: OWNER, name: REPO } }),
  });
  const j = await r.json();
  if (!r.ok || j.errors) throw new Error(JSON.stringify(j.errors ?? j).slice(0, 400));
  const repo = j.data.repository;
  const data = {
    ok: true,
    updated: new Date().toISOString(),
    enabled: repo.hasDiscussionsEnabled,
    repoId: repo.id,
    categories: repo.discussionCategories.nodes,
    total: repo.discussions.totalCount,
    topics: repo.discussions.nodes.map((d) => ({
      n: d.number, title: d.title, url: d.url, created: d.createdAt, updated: d.updatedAt,
      votes: d.upvoteCount, answered: d.isAnswered, locked: d.locked,
      excerpt: (d.bodyText || "").replace(/\s+/g, " ").slice(0, 220),
      html: (d.bodyHTML || "").length < 60000 ? d.bodyHTML : "",   // rendered and sanitised by GitHub
      author: d.author ? { login: d.author.login, avatar: d.author.avatarUrl } : null,
      category: d.category?.slug, replies: d.comments.totalCount,
      last: d.comments.nodes[0] ? { at: d.comments.nodes[0].createdAt, by: d.comments.nodes[0].author?.login ?? null } : null,
    })),
  };
  writeFileSync(out, JSON.stringify(data));
  console.log(`forum.json: ${data.topics.length} topics, ${data.categories.length} categories, discussions ${data.enabled ? "on" : "OFF"}`);
}

main().catch((e) => {
  // the site still deploys; the Forum page explains what is missing
  writeFileSync(out, JSON.stringify({ ok: false, updated: new Date().toISOString(), error: String(e.message || e).slice(0, 300) }));
  console.log("forum.json: could not read the discussions —", e.message);
});
