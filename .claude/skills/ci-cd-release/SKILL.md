---
name: ci-cd-release
description: "Run CI/CD and releases for the Netlify PWA: GitHub Actions checks, Deploy Preview testing, merge gates, release checklist, real-device installs, rollback drills. Use when changing pipelines or shipping a release."
when_to_use: "Led by netlify-engineer; shared with qa-engineer, orchestrator, security-expert. Roster skill S24."
---

# CI/CD and release management

## Pipeline
1. **On every PR:** `npm ci` → lint → typecheck → unit tests → content-policy lint → build (generates `public/console/agents.json`).
2. Netlify builds the **Deploy Preview**.
3. A workflow waits for the preview URL, then runs Playwright + axe and Lighthouse CI against it.
4. Required checks gate the merge to `main`. Merging to `main` deploys to production.

`.github/workflows/**` is owned by humans and this pipeline. Agents can't edit it: it's on the DENY list, and the token has no Workflows permission.

## Release checklist
- [ ] All required checks green on the preview
- [ ] security-expert sign-off if `netlify/**`, auth, secrets or webhooks changed
- [ ] compliance-guardian sign-off if money, eligibility or claims changed
- [ ] ai-quality-evaluator pass if an in-app prompt or model changed
- [ ] Real iPhone: Add to Home Screen, launches standalone, push only after a tap
- [ ] Real Android: install prompt, app appears in the drawer
- [ ] Env vars present for the production context (redeploy after any change)
- [ ] Rate-limit rules accepted (deploy log, post-processing)
- [ ] Rollback target noted (the previous deploy ID)

## Rollback drill (quarterly)
Publish the previous deploy in Netlify, confirm the site works, `git revert` the bad commit on `main`, and confirm the next deploy is clean. Record the time it took.

## Agent Console commits
Direct commits to `main` skip PR checks, so allow them only for `content/**` and `docs/**`. Route `src/**` through a PR with a Deploy Preview.
