import { test } from "node:test";
import assert from "node:assert/strict";
import { commitProposal } from "./github-commit.mts";

function fakeGitHub(headSha: string) {
  const calls: { method: string; url: string; body?: any; auth?: string }[] = [];
  const fetch = (async (url: string, init: RequestInit) => {
    const method = init.method ?? "GET";
    const body = init.body ? JSON.parse(init.body as string) : undefined;
    calls.push({ method, url, body, auth: (init.headers as any).Authorization });
    const json = (o: unknown) => new Response(JSON.stringify(o), { status: 200 });
    if (method === "GET" && url.endsWith("/git/ref/heads/main")) return json({ object: { sha: headSha } });
    if (method === "GET" && url.includes("/git/commits/")) return json({ tree: { sha: "tree-base" } });
    if (method === "POST" && url.endsWith("/git/trees")) return json({ sha: "tree-new" });
    if (method === "POST" && url.endsWith("/git/commits")) return json({ sha: "commit-new" });
    if (method === "PATCH") return json({ object: { sha: body.sha } });
    return new Response("not found", { status: 404 });
  }) as any;
  return { calls, fetch };
}

const base = { owner: "annamkbyrne", repo: "fanmapp", branch: "main", token: "test-token-not-real",
  message: "writer: update guide\n\nProposal: p_123", edits: [
    { path: "content/guides/loan-ready.md", content: "# Loan-ready\n" },
    { path: "content/guides/old.md", content: null },
  ] };

test("fresh base: one atomic commit, fast-forward only", async () => {
  const gh = fakeGitHub("abc123");
  const r = await commitProposal({ ...base, baseSha: "abc123", fetch: gh.fetch });
  assert.deepEqual(r, { status: "committed", commitSha: "commit-new" });
  assert.deepEqual(gh.calls.map((c) => c.method), ["GET", "GET", "POST", "POST", "PATCH"]);
  const tree = gh.calls[2].body;
  assert.equal(tree.base_tree, "tree-base");
  assert.deepEqual(tree.tree[1], { path: "content/guides/old.md", mode: "100644", type: "blob", sha: null });
  assert.deepEqual(gh.calls[3].body.parents, ["abc123"]);
  assert.deepEqual(gh.calls[4].body, { sha: "commit-new", force: false });
  assert.ok(gh.calls.every((c) => c.auth === "Bearer test-token-not-real"));
});

test("stale base: returns stale and makes zero write calls", async () => {
  const gh = fakeGitHub("def456");
  const r = await commitProposal({ ...base, baseSha: "abc123", fetch: gh.fetch });
  assert.deepEqual(r, { status: "stale", head: "def456" });
  assert.equal(gh.calls.filter((c) => c.method !== "GET").length, 0);
});
