---
name: github-commits
description: "Commit approved file changes to annamkbyrne/fanmapp from a Netlify Function with a fine-grained token: Contents API, atomic multi-file commits via the Git Database API, stale-base checks. Use for the Approve flow."
when_to_use: "Led by agent-console-engineer; shared with api-integration-expert, security-expert, netlify-engineer. Roster skill S10."
---

# GitHub commits from Functions

## Token
A fine-grained PAT. **Only select repositories: `annamkbyrne/fanmapp`.** Permissions: **Contents: Read and write** (Metadata read is automatic). **No Workflows**, so agents can't touch `.github/workflows`. 90-day expiry. Stored as `GITHUB_TOKEN` (Functions scope). A GitHub App installation token is the better long-term option.

## Single file
`PUT /repos/{owner}/{repo}/contents/{path}` with `{ message, content: base64, sha (required when updating), branch, committer? }`. Don't run it in parallel with *Delete a file*; call them one at a time.

## Multi-file atomic commit (default)
1. `GET /repos/{o}/{r}/git/ref/heads/main` → `head`.
2. **If `head !== proposal.baseSha`, stop and mark the proposal `stale`.** Never commit over unreviewed changes.
3. `GET /repos/{o}/{r}/git/commits/{head}` → `tree.sha`.
4. `POST /repos/{o}/{r}/git/trees` with `{ base_tree, tree: [{ path, mode: "100644", type: "blob", content }] }`. For a deletion, set `sha: null`.
5. `POST /repos/{o}/{r}/git/commits` with `{ message, tree, parents: [head] }`.
6. `PATCH /repos/{o}/{r}/git/refs/heads/main` with `{ sha, force: false }`. **Never force.**

Headers: `Authorization: Bearer $GITHUB_TOKEN`, `Accept: application/vnd.github+json`, `X-GitHub-Api-Version: 2022-11-28`.

## Commit message
```
<agent>: <summary>

Proposal: p_<id>
Approved-by: <session user>
Agent-model: <model id>
```

## PR flow (for `src/**` changes, or when `main` is protected)
Create branch `agent/p_<id>` from `head`, commit to it, then `POST /repos/{o}/{r}/pulls`. This needs Pull requests: write as well. The Netlify Deploy Preview appears on the PR.

## Tests
Mock `fetch`. With a stale base there must be **zero** write calls. Every ref update must send `force: false`.
