# GitHub fine-grained personal access tokens

Source: https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens (retrieved 2026-12-12)

## What the docs say
- A token "has the same capabilities to access resources… that the owner of the token has, and is further limited by any scopes or permissions granted to the token". It can't grant more than its owner has.
- Fine-grained token advantages:
  - **Limited to resources owned by a single user or organization.**
  - **Can be limited to specific repositories** ("Only select repositories").
  - Organization owners can require approval. Until approved, the token is `pending`.
- Pick an **expiration**. Organizations may enforce a maximum lifetime. GitHub removes tokens unused for a year and "highly recommend[s] adding an expiration."
- "You should choose the minimal permissions necessary."
- There's a limit of 50 fine-grained tokens per user. For automations at scale, GitHub suggests a **GitHub App**.
- Fine-grained tokens can't do everything a classic token can (see the limitations section on the page).

## Permissions for the Approve flow (from the REST endpoint docs)
| Endpoint | Permission |
|---|---|
| Get ref, get commit, get contents | Contents: **read** |
| Create tree, create commit, update ref, PUT contents | Contents: **write** |
| Anything touching `.github/workflows/**` | Contents: write **and Workflows: write**, which FANM never grants |

## FANM token recipe
Resource owner: the repo owner · Repository access: **only `annamkbyrne/fanmapp`** · Permissions: **Contents: Read and write** (Metadata read is added automatically) · Expiration: **90 days** · Stored only as the Netlify env var `GITHUB_TOKEN`, scoped to Functions · Rotated before expiry (see the `agent-console-ops` skill).
