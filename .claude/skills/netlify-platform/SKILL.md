---
name: netlify-platform
description: "Configure and operate Netlify for this PWA: netlify.toml, builds, Functions config and limits, background/scheduled functions, env vars, Deploy Previews and rollbacks. Use for any Netlify setup or limit question."
when_to_use: "Led by netlify-engineer; shared with software-architect, agent-console-engineer, api-integration-expert, mobile-pwa-expert. Roster skill S5."
---

# Netlify platform

## Limits (Netlify docs, *Configuration for functions → Default values*)
| Setting | Value |
|---|---|
| Sync execution | 60 s |
| Streaming | 60 s and 20 MB response |
| Scheduled | 30 s |
| Background | 15 min; returns an immediate `202`; retried on error after 1 min, then after 2 more |
| Buffered payload | 6 MB (binary is base64-encoded, so about 4.5 MB effective) |
| Background payload | 256 KB |
| Memory | 1024 MB default (`memory` or `vcpu` configurable) |
| Default region | `cmh` |

## Function shape
```ts
import type { Config, Context } from "@netlify/functions";
export default async (req: Request, context: Context) => new Response("ok");
export const config: Config = { path: "/api/thing", method: "POST" };
// background: { background: true } · scheduled: { schedule: "@daily" } (schedule and path are mutually exclusive)
```

## Environment variables
- Read them with `process.env.NAME`. The scope must include **Functions**.
- **Variables in `netlify.toml` are NOT available to functions.** Set them in the UI or CLI.
- Values are fixed at deploy time, so **redeploy after changing one**.
- Read-only runtime variables: `URL`, `SITE_NAME`, `SITE_ID`.

## `netlify.toml` essentials
`[build] command/publish`; `[functions] directory, node_bundler = "esbuild", included_files = [".claude/agents/*.md"]`; `[[headers]]` for security headers, the manifest content type, `no-cache` on `/sw.js`, and `no-store` plus `noindex` on `/console/*`. See `docs/03-architecture-netlify.md` §4.

## Deploys
- The production branch is `main`. Every push deploys, so a console Approve triggers a redeploy.
- PRs get Deploy Previews. Run E2E tests against them.
- Rollback: "Publish deploy" on an earlier deploy (instant), then `git revert` to keep history honest.
- Check the deploy log's post-processing section for rate-limit rule validation.

## AI Gateway
On credit-based plans, Netlify sets `ANTHROPIC_API_KEY` and `ANTHROPIC_BASE_URL` automatically. Your own key overrides it. See `docs/06-secrets-and-setup.md`.
