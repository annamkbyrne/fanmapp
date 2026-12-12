# GitHub REST: repository contents

Source: https://docs.github.com/en/rest/repos/contents?apiVersion=2022-11-28 (retrieved 2026-12-12)

## Get repository content
`GET /repos/{owner}/{repo}/contents/{path}?ref=main` returns `{ type, path, sha, content (base64), encoding }` for a file.
- Files **≤1 MB** support all features. **1–100 MB** support only the `raw` or `object` media types (and `content` is empty with `object`). **>100 MB** isn't supported.
- Fine-grained token permission: **Contents: read**.

## Create or update file contents
`PUT /repos/{owner}/{repo}/contents/{path}` with this body:
| Field | Notes |
|---|---|
| `message` | Required commit message |
| `content` | Required, **base64** |
| `sha` | **Required when updating**: the blob SHA of the file being replaced |
| `branch` | Defaults to the default branch |
| `committer` / `author` | Optional. If given, **both `name` and `email` are required** (otherwise 422). |

- Fine-grained token permission: **Contents: write**. Writing under `.github/workflows` also needs **Workflows: write**, which FANM never grants.
- **Running this in parallel with "Delete a file" causes conflicts.** Run them one after another.
- Status codes: `200` updated, `201` created, `404`, **`409` conflict** (stale SHA), `422` validation.

Headers on every call: `Authorization: Bearer <token>`, `Accept: application/vnd.github+json`, `X-GitHub-Api-Version: 2022-11-28`.

**Use this for single-file edits only.** Proposals that touch several files use the Git Database flow (see `github-git-database.md`) so the commit is atomic.
