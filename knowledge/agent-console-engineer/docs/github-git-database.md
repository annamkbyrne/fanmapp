# GitHub REST: atomic multi-file commits (Git Database API)

Sources (retrieved 2026-12-12):
- https://docs.github.com/en/rest/git/refs?apiVersion=2022-11-28
- https://docs.github.com/en/rest/git/commits?apiVersion=2022-11-28
- https://docs.github.com/en/rest/git/trees?apiVersion=2022-11-28

## Steps
1. **Get the ref:** `GET /repos/{o}/{r}/git/ref/heads/main` → `object.sha` (the head commit).
2. **Stale check (ours):** if `head !== proposal.baseSha`, stop and mark the proposal `stale`.
3. **Get the commit:** `GET /repos/{o}/{r}/git/commits/{head}` → `tree.sha`.
4. **Create a tree:** `POST /repos/{o}/{r}/git/trees` with `{ base_tree, tree: [...] }`.
   - `base_tree`: "a new Git tree object will be created from entries in the Git tree object pointed to by `base_tree` and entries defined in the `tree` parameter."
   - Each entry: `{ path, mode, type, sha | content }`. Mode `100644` is a file (also `100755` executable, `040000` subdir, `160000` submodule, `120000` symlink). **FANM only allows `100644`.**
   - **`sha: null` deletes the file.** Use `sha` *or* `content`, not both.
5. **Create a commit:** `POST /repos/{o}/{r}/git/commits` with `{ message, tree, parents: [head] }`.
6. **Move the branch:** `PATCH /repos/{o}/{r}/git/refs/heads/main` with `{ sha, force: false }`.
   - The docs: `force` "Indicates whether to force the update or to make sure the update is a fast-forward update. Leaving this out or setting it to `false` will make sure you're not overwriting work." Default `false`.
   - If `main` moved between steps 1 and 6, GitHub rejects the non-fast-forward update (422), and the proposal becomes stale.

## Permissions
All of these endpoints accept fine-grained tokens with **Contents: write** (read for the GETs). Trees that touch workflow files also need **Workflows: write**, which FANM never grants.

## Limits
Reading a tree with `recursive` caps at 100,000 entries / 7 MB; check `truncated`.
