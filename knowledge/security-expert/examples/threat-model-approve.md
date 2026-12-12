# Threat model: Agent Console Approve → GitHub commit → Netlify redeploy

Method: STRIDE per data-flow step. Status: **example of a good review**. Each threat names a control and the test that proves it.

**Flow:** browser (console UI) → `POST /api/console/approve {proposalId}` → function loads the proposal from Blobs → re-validates it → GitHub Git Database API → `main` moves → Netlify builds and deploys.

| # | STRIDE | Threat | Control | Proof |
|---|---|---|---|---|
| 1 | Spoofing | Someone without the password approves | scrypt-hashed password, `__Host-` session, re-confirm if >10 min since last confirm | `session-and-csrf.test.mts` |
| 2 | Tampering | Cross-site page triggers Approve | `Sec-Fetch-Site`/`Origin` check, `X-Console-Request` header, `SameSite=Strict` | CSRF tests |
| 3 | Tampering | Proposal edited in Blobs between review and Approve | Re-validate allow-list, size and secrets **inside Approve**; commit exactly the reviewed diff hash | `propose-change.test.mts` |
| 4 | Tampering | Agent writes to `netlify/**` or `.github/**` (prompt injection) | DENY list wins; token lacks Workflows permission | path tests; token recipe |
| 5 | Tampering | Commit overwrites someone else's change | Base-SHA stale check; `force:false` | `github-commit.test.mts` |
| 6 | Repudiation | "I didn't approve that" | Append-only audit record: who, when, proposal ID, commit SHA | audit unit test |
| 7 | Information disclosure | Token or key leaks to the browser or logs | Keys only in Functions env vars; responses never echo `process.env`; secret scan on diffs | grep CI check; review |
| 8 | Denial of service | Approve spam or runaway agent spend | Netlify `rateLimit` on approve; daily budget stop | rate-limit config test |
| 9 | Elevation of privilege | A background worker commits without a human | Workers only write proposals; commit code is only reachable from the human-triggered sync function | code review + test that the worker has no GitHub client |

**Residual risk:** a malicious change inside `src/**` that looks harmless in the diff. Mitigation: label auth and payment paths "high risk" and route all `src/**` changes through the PR flow with a Deploy Preview.

**Sign-off:** security-expert ✅ (blocking items: none).
