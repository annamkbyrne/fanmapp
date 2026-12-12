# 06 — API keys, secrets and one-time setup

> **Is an API key needed? Yes, for Claude, unless you use Netlify's AI Gateway.** A GitHub token is needed for the Agent Console's Approve button. **No key is stored in this repository,** and none ever should be. Every secret goes into Netlify environment variables, which only the server-side functions can read.

## 1. The Claude key: two options

| | **A. Netlify AI Gateway** | **B. Your own Anthropic API key** |
|---|---|---|
| Setup | None on credit-based Netlify plans: Netlify auto-sets `ANTHROPIC_API_KEY` and `ANTHROPIC_BASE_URL` for functions, and `new Anthropic()` just works | Create a key in the Claude Console (https://platform.claude.com) → set `ANTHROPIC_API_KEY` in Netlify |
| Billing | Netlify credits ($1 of model usage = 180 credits) | Anthropic invoice; set a spend limit in the Claude Console |
| Limits | Netlify team-wide per-minute rate limit, varies by plan | Anthropic rate limits for your org tier |
| Model availability | Whatever the gateway supports (check the newest models are listed) | Every model as soon as it's released |
| Data path | Requests pass through Netlify's gateway (Netlify states zero data retention) | Directly to Anthropic |
| Override | Setting your own `ANTHROPIC_API_KEY` turns the gateway off for Anthropic (Netlify won't override your key) | — |

**Recommendation:** use **B (your own key)** for production so billing, model access and limits are under Fanm's control and visible in one place. Use A for quick prototypes. Either way, the code is the same (`new Anthropic()` reads the env vars).

> I can't create the Anthropic key for you; it's tied to your account and billing. Follow §3 step 2 below. **Never paste the key into chat, a commit or a GitHub issue.**

## 2. All environment variables

Set these in **Netlify → Project configuration → Environment variables**. Give each one the **Functions** scope (on Pro and above you can restrict scopes; leave Builds unchecked for secrets). Mark them as secret values where the UI offers it.

Remember that values are applied **at deploy time,** so redeploy after changing one. Variables in `netlify.toml` are **not** visible to functions.

| Variable | Secret? | Used by | Notes |
|---|---|---|---|
| `ANTHROPIC_API_KEY` | **Yes** | All Claude calls | Option B only. Omit to use the AI Gateway. |
| `GITHUB_TOKEN` | **Yes** | `console-approve` | Fine-grained PAT: **only `annamkbyrne/fanmapp`**, **Contents: Read and write**, nothing else, 90-day expiry ([04](04-agent-console.md) §3.2) |
| `CONSOLE_PASSWORD_HASH` | **Yes** | Console login | scrypt or argon2id hash; generate locally (§4); never store the plain password |
| `CONSOLE_SESSION_SECRET` | **Yes** | Session cookie HMAC | 32+ random bytes, base64 |
| `CONSOLE_INTERNAL_KEY` | **Yes** | Job dispatcher → background worker | 32+ random bytes; blocks outside calls to the worker |
| `CONSOLE_TOTP_SECRET` | **Yes** | Optional 2FA | Base32 |
| `CONSOLE_DAILY_BUDGET_USD` | No | Spend cap | For example, `5` |
| `GITHUB_OWNER`, `GITHUB_REPO`, `GITHUB_BRANCH` | No | `console-approve` | `annamkbyrne`, `fanmapp`, `main` |
| Future: email provider key, Stripe secret key + webhook secret, database service key | **Yes** | Members' app | Same rules |

Read-only variables Netlify provides to functions: `URL`, `SITE_NAME`, `SITE_ID`. Use `URL` for the console's `Origin` check.

## 3. One-time setup checklist (for the human owner)

1. **Netlify site:** Add new project → Import from Git → `annamkbyrne/fanmapp`, production branch `main`, build command `npm run build`, publish directory `public` (once the app exists).
2. **Claude key (option B):** Claude Console → API keys → create a key named `fanm-netlify-prod` → paste it only into the Netlify `ANTHROPIC_API_KEY` field → set a monthly spend limit in the Console.
3. **GitHub token:** GitHub → Settings → Developer settings → Personal access tokens → **Fine-grained tokens** → Generate:
   - Resource owner `annamkbyrne`
   - **Only select repositories: `fanmapp`**
   - Repository permissions: **Contents: Read and write**
   - Expiration: 90 days

   Paste it only into the Netlify `GITHUB_TOKEN` field.
4. **Console password:** generate the hash locally (§4) and paste the hash into `CONSOLE_PASSWORD_HASH`. Generate `CONSOLE_SESSION_SECRET` and `CONSOLE_INTERNAL_KEY`:

   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
   ```

5. **Redeploy** so the functions pick up the variables.
6. **Calendar reminders:** rotate `GITHUB_TOKEN` before it expires; review Anthropic spend monthly.

## 4. Generating the console password hash (local, never in chat)

```bash
node -e "const c=require('crypto');const s=c.randomBytes(16);const h=c.scryptSync(process.argv[1],s,64,{N:16384,r:8,p:1});console.log('scrypt$16384$8$1$'+s.toString('base64')+'$'+h.toString('base64'))" 'your-long-passphrase'
```

Then clear your shell history entry, or run it in a shell that doesn't record history. The Builder agent should implement `verifyPassword()` to parse this exact format.

## 5. If a secret leaks

| Secret | What to do |
|---|---|
| `ANTHROPIC_API_KEY` | Revoke it in the Claude Console → create a new key → update Netlify → redeploy |
| `GITHUB_TOKEN` | GitHub → Fine-grained tokens → Revoke → create a new one → update Netlify → redeploy. Review recent commits on `main` |
| Console secrets | Rotate `CONSOLE_SESSION_SECRET` (logs everyone out) and the password hash → redeploy |
