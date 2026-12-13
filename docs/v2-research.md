# v2 research: brand match, website features, and apps to learn from

Date: 2026-12-13. Researched for the project lead's v2 goal: *"a standalone app that mimics the branding of the website but does its own thing; if someone wants to learn more, they can visit the website."*

## 1. The website's brand

The source is `https://fanmco.netlify.app/assets/css/main.css`. Its header says: *"Square corners, 1px rules, no shadows."*

| Token | Value | Use on the site |
|---|---|---|
| `--paper` | `#F4EEE4` | page background |
| `--ink` | `#161412` | text, rules, dark bars |
| `--terracotta` | `#B5552F` | primary buttons, focus ring, links |
| `--forest` | `#1E3A2B` | selected state, "me" chat bubble, bottom bar |
| `--cocoa` | `#4A2C22` | hero background, `theme-color` |
| `--bone` | `#E8DFD0` | soft fills, chat footer |
| `--blush` | `#E9C6B1` | soft accent, error fill |
| `--oxblood` | `#7A2E2A` | error text and borders |
| `--taupe` | `#5E574F` | secondary text |
| `--ochre` | `#C8913A` | small dots and highlights |

- **Type:**
  - Bodoni Moda (display serif, the FANM wordmark).
  - Jost (body text, and uppercase headings with tight tracking).
  - Playfair Display *italic* (the lowercase italic accent inside headings, e.g. "EVERYTHING YOU NEED TO GET FUNDED. *in one place. period.*").
  - DM Mono (uppercase labels and kickers with wide letter-spacing).
- **Shape:**
  - Square corners everywhere, and thin 1px ink rules instead of cards with shadows.
  - Buttons are 54px tall, uppercase, with 0.14em letter-spacing.
- **Logo mark:** a circle with a triangle inside (favicon). The wordmark is "FANM" set in Bodoni with "THE COLLECTIVE" in spaced caps under it.
- **Gap with the app:** the v1 app uses a plum-and-gold "Liquid Glass" look (translucent, rounded, blurred). To match the website, v2 should move to paper, ink and terracotta, square, flat and editorial. The app can keep its own native-app layout.

**For the build:** the fonts are open-licensed Google Fonts. We'll **self-host** them in `public/fonts/`, so the app's strict CSP (`'self'` only) stays as it is and the fonts work offline.

## 2. Website features worth bringing into the app

| Website feature | In the app | Notes |
|---|---|---|
| **Monday Matches** ("Good morning, Nadi. Here's your week.") | Make Home a dated **"This week"** view: top 3 matches, the closest deadline, and *one* next step | The app does this on the device; no email needed |
| **Funding-Ready Scorecard** (8 questions to a 0–100 score, your stage, 3 things to fix) | A native **Scorecard**, saved on the phone and retakable | Modeled on Nav and Credit Karma (section 3) |
| **The Fanm Path** (Idea, Launch, Loan-ready, Funded, Scale, each with a checklist) | A **Path** tab: your stage, and one checklist step at a time that you can tick off | Modeled on Duolingo's "one step at a time" (section 3) |
| **Ask Fanm** (floating chat) | Keep the per-listing helper and add a general "Ask Fanm" entry | Demo mode already works |
| **Funding clinic** ("Next funding clinic Thu, Jan 8") | An **Events** card on Home, with Add to calendar | Must be labeled *sample* until real dates exist |
| Builder / Giver / Sponsor, pricing, partners, investor section | **Not in the app.** A "Learn more about Fanm" link goes to the website | This is the "mini website" problem the project lead wants to avoid |

**Copy to bring over carefully (compliance):** some website lines break the app's guardrails, so the app shouldn't copy them as written.
- **"Every listing verified" / "Fanm Verified":** v1 listings are not yet verified by staff.
- **"Founding rate: first 100 only":** this conflicts with the no-"first"/"only" rule.
- **"Free to join":** this is fine for membership, but never "free to apply".

Compliance (Constance) should review the shared copy.

## 3. Real apps to learn from

The ratings below are from the US App Store, read on 2026-12-13 with the iTunes Search API.

| App | Rating | Why it's relevant | What to borrow |
|---|---|---|---|
| **Nav Business Funding Roadmap** | 4.9 (22,568 ratings) | The closest match to Fanm: "Learn how lenders evaluate your business… a funding readiness assessment to learn what matters most… before you apply" | A **readiness score with the factors behind it** and **prioritized next steps**. Reviewers praise "a single, clear dashboard". The critical reviews are about paid tiers that didn't lead to funding, so Fanm's no-promises, never-pay rules are a strength. |
| **Intuit Credit Karma** | 4.8 (7.8M ratings) | The best-known "score, then what's affecting it" pattern | Show the score big, list the **factors** with plain-language impact, and give one action per factor. |
| **Duolingo** | 4.7 (5.7M ratings) | A path of small steps | **One step at a time**, a visible path, and gentle progress cues. Skip streak pressure, since the audience is busy founders. |
| **Found** and **Novo** (business banking) | 4.8 (36K) and 4.8 (20K) | Calm, plain finance apps for solo owners | Plain money language and a "Get set up" checklist (bank account, bookkeeping), which matches Path stage I–II items. |
| **Peanut** | 4.4 (11.8K ratings) | A community for women at the same life stage | **Stage-matched groups**, verified profiles, an "Incognito" ask, and safety first. This is for a later community phase (pods, Ask & Give), not v2. |
| **Mighty Networks** and **Heylo** | 4.8 (76K) and 4.9 (6.9K) | Community apps that hosts run | Groups, events and member intros. A later phase, again. |
| **findhelp** (Aunt Bertha) | 4.2 (18 ratings) | A resource directory by ZIP code | The directory model (category, location, filter) fits a **Resources** page. Its top critical review is our warning: *"This is basically a mini version of the website. I wish they would develop this app more."* |
| **Instrumentl** (grant tracker, web) | n/a | Tracks grant pipelines | **Tracker plus calendar view of deadlines**, and calendar sync. For Fanm: an **Add to calendar (.ics)** button on saved listings, with no server needed. |

The PWA case studies (Pinterest, Starbucks, Twitter Lite, Ola; mobiloud.com, monterail.com and Adobe's lists) all point the same way:
- They're **light**: Starbucks' PWA is 233 KB and Pinterest's core is about 150 KB.
- They **work on a weak signal**, and **install drives return visits**.

v1 already does this (20 KB of gzipped JS), so v2 should keep the bundle small.

## 4. Proposed v2

### Navigation

There are 5 tabs, the HIG maximum:

| Tab | What it holds |
|---|---|
| **This week** | Home |
| **Funding** | The listings |
| **Path** | Scorecard and stages |
| **Resources** | The directory |
| **Me** | Profile and saved items |

Learn guides sit inside Path steps and Resources.

### Features, in priority order

1. **Rebrand** to the website's tokens and type (section 1): square, flat, editorial, with self-hosted fonts and dark mode derived from cocoa and ink.
2. **This week:** a dated weekly digest, with the top 3 matches, the closest deadline, one next step and the next clinic (sample).
3. **Scorecard:** 8 questions give a 0–100 score, a Fanm Path stage and the 3 things to fix first, with Nav- and Credit-Karma-style factors. It's on the device only, can be retaken, and is business facts only.
4. **Path:** the 5 stages with checklists, one step at a time. Ticks are saved on the phone, and each step links to a guide or resource.
5. **Resources:** a findhelp-style directory of *non-funding* help, such as free advisors (SBDC, SCORE), CDFI lenders, county business offices, banking, legal and tax clinics, and workspaces. You can filter by county. This is the page the project lead liked in the earlier build. Esmé researches and sources every entry.
6. **Tracker upgrade:** an agenda of upcoming deadlines, plus **Add to calendar** (.ics download) on saved listings.
7. **"Learn more about Fanm"** in Me links to the website. That is the only route to membership, pricing and Givers.

### Not in v2

- **Accounts and payments:** a later phase.
- **Community (pods, Ask & Give, Circles):** a later phase that needs accounts and moderation first (Peanut lesson).
- **Website marketing sections.**

### Open item

`https://tfc-app.netlify.app/resources` is behind Netlify password protection, so it couldn't be viewed. A screenshot, or a short note on what the project lead liked about it, will shape item 5.
