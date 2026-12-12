// _lib/github.ts (core). Atomic multi-file commit with a stale-base check. Never forces.
export type Edit = { path: string; content: string | null }; // null = delete
export type CommitResult = { status: "committed"; commitSha: string } | { status: "stale"; head: string };

export async function commitProposal(opts: {
  owner: string; repo: string; branch: string; token: string; baseSha: string;
  edits: Edit[]; message: string; fetch?: typeof fetch;
}): Promise<CommitResult> {
  const f = opts.fetch ?? fetch;
  const api = `https://api.github.com/repos/${opts.owner}/${opts.repo}`;
  const headers = {
    Authorization: `Bearer ${opts.token}`,
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "Content-Type": "application/json",
  };
  const call = async (method: string, path: string, body?: unknown) => {
    const res = await f(`${api}${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
    if (!res.ok) throw new Error(`GitHub ${method} ${path} failed: ${res.status}`);
    return res.json() as Promise<any>;
  };

  const ref = await call("GET", `/git/ref/heads/${opts.branch}`);
  const head: string = ref.object.sha;
  if (head !== opts.baseSha) return { status: "stale", head };         // someone else changed main: re-review

  const headCommit = await call("GET", `/git/commits/${head}`);
  const tree = await call("POST", "/git/trees", {
    base_tree: headCommit.tree.sha,
    tree: opts.edits.map((e) => e.content === null
      ? { path: e.path, mode: "100644", type: "blob", sha: null }      // sha:null deletes
      : { path: e.path, mode: "100644", type: "blob", content: e.content }),
  });
  const commit = await call("POST", "/git/commits", { message: opts.message, tree: tree.sha, parents: [head] });
  await call("PATCH", `/git/refs/heads/${opts.branch}`, { sha: commit.sha, force: false });
  return { status: "committed", commitSha: commit.sha };
}
