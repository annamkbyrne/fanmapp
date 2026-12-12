# Netlify environment variables

Source: https://docs.netlify.com/build/environment-variables/overview/ (retrieved 2026-12-12)

## Where to set them
| | UI, CLI or API | `netlify.toml` |
|---|---|---|
| Stored on Netlify (not in the repo) | ✓ | |
| Per-scope values | ✓ | |
| **Available to Functions** | ✓ | **✗** |
| Changes in the team audit log | ✓ | |

- Netlify recommends the UI, CLI or API "to avoid storing sensitive values in your repository."
- **Variables in `netlify.toml` are not available to Functions.** Every secret FANM uses goes in the UI or CLI.
- A value in `netlify.toml` *overrides* the same key set in the UI for builds. Never declare a secret's key in both places.

## Deploy contexts
A variable can hold one value for all contexts, or a separate value for each of: Production, Deploy Previews, Branch deploys (with per-branch overrides such as `release/*`), Preview server, and Local development.
- Use this to give Deploy Previews a *non-production* `GITHUB_TOKEN` or a lower `CONSOLE_DAILY_BUDGET_USD`.

## Scopes (Pro and Enterprise only)
Builds · **Functions** · Runtime · Post processing. Limit secrets to **Functions** so build plugins and snippet injection never see them. On Free and Personal plans, variables apply to all scopes.

## Limits
- Keys: letters, digits and underscores, starting with a letter, ≤255 characters.
- Values: ≤5,000 characters. Values used by functions must fit within AWS's environment-size limit.
- Read-only names (`URL`, `SITE_ID` and so on) are reserved.
- Only Team Owners can read or edit *shared* (team-level) values.

## Operational rules
- Functions read values with `process.env.NAME` (or `Netlify.env.get("NAME")`).
- Values are fixed at deploy time, so **redeploy after any change**.
- For public repos, review the *untrusted deploys* policy so a fork's PR can't read secrets.
