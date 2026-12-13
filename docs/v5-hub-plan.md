# v5 plan: the Hub (find mentors, join a small peer group)

> Written by Wren (UX). Plan only. Nothing is built yet.
> Inputs: `docs/01-use-case-fanm-collective.md` (PRD), `docs/v2-research.md`, `docs/v3-welcome-and-pricing-plan.md`, the trust-safety, legal and Apple HIG skills, and `src/app/` (router, `view-programs.ts`).
> Anything marked **Proposed** is my idea, not in the PRD. The PRD only fixes what section 1 quotes.

## 1. What the PRD already says

| PRD section | What it says | What it means for the Hub |
|---|---|---|
| §1 The product in one paragraph | *Each one teach one*: **Givers** pass down money, knowledge and introductions to **Builders**, who become Givers. | Mentors are Givers. Founders looking for help are Builders. |
| §2 Users and jobs to be done | A Giver is 3+ years in business or $250K+ revenue. She wants "low-effort, well-scoped ways to help (office hours, a template, a package review, an intro, a micro-grant), with boundaries and no cold pitching." A Builder wants "peers who share instead of compete." | A mentor card shows what she offers and her limits. It is not an open inbox. |
| §3.4 Founders build alone | "The Ask & Give board, **pods (4-6)**, **Circles (6-month masterminds)**, and the 'a private message opens only after a Giver accepts' rule." These are "the main **safety** surface." | Names already taken: **pod** (4-6 people), **Circle** (paid 6-month cohort), **Ask & Give** (the board). |
| §5 Feature map | "Ask & Give, pods, Circles, directory, events" use community data and need "Named moderators." | No community feature ships without moderators. |
| §5 Pricing | Member $29/mo or $249/yr. Circle $149/mo for a 6-month cohort. | Circle is paid and by application. |
| §6 Guardrails 1, 3, 7 | No fake proof (samples labeled). Business criteria only, never race. Privacy by default: vetted members, private profiles, report and block, no pitching without permission, DMs only after a Giver accepts. | These are the hard rules for the Hub. |
| §7 Open questions | Which login and data store is not decided. | The real build is blocked on this (section 7). |

Also relevant:
- **Trust-and-safety skill:** vetting, "no pitching without permission", report and block on every profile, new-account rate limits, a moderation queue with named humans. The skill says Ask & Give is "claim, then accept, then a private thread opens."
- **v2-research:** the community is "a later phase that needs accounts and moderation first (Peanut lesson)." A demo is fine now. A live Hub is not.
- **v3 plan:** "Accountability pod" and "Ask board and Givers" are Member features. Circle is by application.
- **Tab-bar note:** `knowledge/.../apple-hig-tab-bars.md` says four tabs ("Home, Funding, People, Me"). The app has five. Both are fine (iOS allows five). It does mean the Hub cannot be a sixth tab. Flag for meta-agent: update that note to match the real five tabs.

## 2. Name and information architecture

### Name
**Recommend: "Village."** Short, warm, plain. It is already in our own words: "Raise from your village", the manifest description ("a village of founders"), and the HIG skill's tab example. Subtitle on the screen: **"Mentors and small groups."**

Why not the others:
- **Circle / Sister circle:** "Circle" is already the paid 6-month cohort. Two meanings would confuse people and could look like we sell something free. "Sister circle" also implies who may join. Mission and marketing can center Black women. A feature name must not suggest others are excluded.
- **Tribe:** many people find it a loaded word. Skip it.
- **Hub:** clear but cold. Keep "Hub" as the internal and file name (`view-hub.ts`, `#/hub`) if the lead likes it.
- **"Find mentors":** good as a **button and screen title**, not the section name.

Call the small groups **pods** (PRD word). Call mentors **Givers** only where the idea is explained. In screens say **"mentor"**, because she will search for it.

### Where it sits
- **Now:** one row in the **Menu sheet**: "Village: mentors and small groups." No new tab.
- **Later:** a tab, only if we swap one out (iOS shows five). Likely swap is Learn into the Menu, or Agents if it becomes admin-only. Decide after we see demo use.
- The tab bar **stays visible** on every Village screen. While Village is menu-only, no tab is "current" (`tabFor` returns `null`), so the bar shows no false highlight.

### Screens and routes (hash router, like the rest of the app)

| Route | Screen | Notes |
|---|---|---|
| `#/village` | Village home | Two big choices: **Find a mentor** and **Join a pod**. A "My requests and pods" strip appears once she has any. |
| `#/village/mentors` | Mentor directory | Filters, count, cards. Same pattern as `view-programs.ts`. |
| `#/village/mentors/:id` | Mentor profile | Push navigation. One primary button: **Ask for an intro.** |
| (sheet) | Ask for an intro | Short guided form in a sheet. Not a route. |
| `#/village/pods` | Pod list | Filters, count, cards. |
| `#/village/pods/:id` | Pod detail | Theme, rhythm, ground rules, **Request a seat.** |
| `#/village/mine` | My requests and pods | Status of intros and pod requests. Also the place for Report and Block. |

Router changes later (for Felix, not now): add the route names to `Route`, `parseHash`, `routeHash`, `backLabelKey`, and return `null` from `tabFor`. If `Route` allows an optional `:id`, keep the two-segment limit that `parseHash` has today (it returns `unknown` for extra parts).

### Flow in one line
Menu, Village, Find a mentor (filters pre-set from her onboarding goal), a profile, Ask for an intro (sheet, 3 short fields), "Sent. She'll answer in about a week." Messages open only after the mentor accepts.

### Interaction rules for every Village screen
- One primary action per screen. Back always shows the previous title.
- Filters are native `<select>` controls with visible labels (as in `view-programs.ts`). No chips-only filters, no drag, no swipe.
- Her onboarding answers pre-fill the filters. She never retypes county, stage or goal (WCAG 3.3.7). A "Clear filters" button is always visible.
- Empty states teach the next step. Example: "No mentors match yet. Try all counties, or ask about a pod."
- Report and Block: a "More" button on every profile, pod and message, one tap, in a sheet. Block asks for confirmation with a red label.
- Targets 44 px, focus never hidden under the tab bar, 320 px reflow, sample label never color-only.

## 3. Mentor directory

### Card fields (what she sees in the list)
Business facts only. **No race, gender, age, religion or photo-of-face field exists.**

| Field | Example | Why |
|---|---|---|
| Initials avatar + display name | "TM" / "Tasha M." (first name and last initial) | Private by default. Full name only after accept. |
| Business type, years in business | "Catering, 6 years" | Shows the Giver threshold in plain words. |
| County | Broward | Local help. |
| Can help with (up to 3) | Money, Marketing, Legal basics | The main filter. |
| Helps founders at stage | Idea, Started, Growing | Matches onboarding stages. |
| What she offers | "30-minute call", "Review your one-page plan" | PRD: well-scoped help. |
| Availability | "Takes 2 new founders a month" / "Full until January" | Her boundaries. Full mentors stay visible but the button is off, with the reason in text. |
| Short note (max 160 chars) | "I can show you how I got my first loan-ready books." | Human voice. No links shown. |
| Vetted mark | "Fanm checked" (see below) | Only staff set it. Same rule as "Fanm Verified." |
| **Sample** tag (demo) | "Sample" | Required. See section 5. |

Profile page adds: longer note (max 600 chars), the exact offers, her ground rules ("No pitches, no cold sales"), response time, and **Ask for an intro**, **Save**, **More** (report, block).

"Fanm checked" means: email confirmed, county, business basics, and the Giver threshold self-attested with a staff spot-check (trust-safety skill). Do not say "verified business" or "fully vetted." Say what was checked, in one line on the profile.

### Filters (native selects, like programs)
1. **I need help with** (the business need): Money and funding, Marketing and sales, Legal and contracts, Bookkeeping and taxes, Operations and hiring, Pricing and getting paid, Getting loan-ready. **Proposed list.** Keep it to 7-8, matching Fanm Path and the Library topics.
2. **County:** Miami-Dade, Broward, Palm Beach, Any.
3. **My stage:** Idea, Started, Growing (same as onboarding).
4. **Business type / industry:** a short list (food, beauty and wellness, retail, services, creative, tech, other). **Proposed.**
5. **Availability:** "Taking new founders" (default on) or "Show all."

Rules: results sort by fit to her **need, stage and county** and by who is taking new founders. Never sort or filter by race, gender or identity, and never infer them. Interest is a free-text tag only on the demo; in the real build, use the fixed lists so we can test fairness.

"Her needs" shortcut: a row of the 4-5 most common needs at the top ("Money", "Marketing", "Legal"...) as a **segmented control or links** that set the first filter. It is a shortcut, not a second system.

### Request-an-intro flow and safety steps
1. **Profile, "Ask for an intro."** Sheet opens. (Locked for Free: see section 6.)
2. **Three fields:** (a) What do you need? Pick one from the list, prefilled from her goal. (b) One specific ask, max 280 characters, with a hint ("Example: Can you look at my pricing for 20 minutes?"). (c) What she is sharing: first name, business type, county, stage. Shown as read-only text she can see. She edits her profile, not this form.
3. **Safety checks before send (server, in the real build):**
   - No links, emails, phone numbers or "pay/invest/buy" wording in the ask. Say why in plain text and how to fix it.
   - Max 3 open requests at once. Lower caps for new accounts.
   - One request per mentor until answered.
   - A "no pitching" line she agrees to: "I'm asking for help. I'm not selling anything." One checkbox, not pre-checked.
4. **Confirm:** the sheet restates what will be sent. **Send request** and **Cancel** both visible. Discard-confirmation if she closes a filled sheet.
5. **Mentor side:** she sees need, stage, county, the ask. She chooses **Accept**, **Not now** (kind template, no reason required) or **Report**. No reply means the request expires in 14 days. **Proposed.**
6. **Only after Accept** does a private thread open (PRD rule). The first messages still block sales links until both sides have replied. **Pitching needs the other person to opt in.**
7. Report and Block on the profile, the request and every message. Block hides both people from each other everywhere. Moderators see message text only if it was reported.
8. **Status messages** use `role="status"`: "Request sent", "Maya accepted. You can message her now."

No mentor sees a founder's revenue, package or Scorecard unless the founder chooses to share it later.

## 4. Pods

### What a pod is
**Proposed** (the PRD fixes only "pods (4-6)"):
- **Size:** 4 to 6 founders. Closed once full, so trust can build.
- **Rhythm:** a short, set routine. Suggest **every 2 weeks, 45 minutes, for 8 weeks**, then renew or regroup. Each meeting: one win, one ask, one next step. The pod, not Fanm, chooses the time.
- **Grouped by need and stage, never by who she is.** Themes: "Get loan-ready," "Find your first customers," "Price and get paid," "Legal basics," "Marketing on a small budget," "Keep the books clean," "Apply for grants together."
- **Fanm's part:** a named host or a trained Giver starts it, sets ground rules, and a moderator can step in. The host is not a boss and is not a seller.
- **Ground rules (shown before joining):** share, don't compete; no pitching; what's said stays in the pod; report anything that feels wrong.
- **Not a Circle.** A pod is part of Member. A Circle is the paid, by-application 6-month cohort. Pod pages never use the word "Circle", except one line: "Want more? Ask about a Circle."

### Card fields
Pod name (theme) · **Need** · **Stage** · **County or "Online"** · Rhythm ("Every 2 weeks, 45 min") · **Seats left** ("2 of 6 open") · Start date · Host (initials avatar + first name + "Giver") · **Status** ("Open", "Full", "Starting soon") in text, not color · **Sample** tag (demo).

Detail page adds: what we'll work on in 8 weeks (3 bullets), ground rules, who is already in (**initials only, no names**, until she joins), and **Request a seat.**

### Filters
Need (same list as mentors) · Stage · County (with "Online") · Seats: "Open now" default · Day type: weekday evening, weekend (optional, **proposed**). No identity or interest-by-heritage filters. "Interest" in the lead's idea is covered by **Need + industry**.

### Join flow
1. Pod detail, **Request a seat.** Free members see a plain upgrade note (section 6).
2. Short sheet: **Why this pod?** (one line, max 200 chars), **I agree to the ground rules** (checkbox), and the same "no pitching" line. Her profile basics are shown, not re-asked.
3. Host reviews and accepts, or suggests a better-fit pod. This is a **business-criteria fit check** (need, stage, county), not a judgment of her.
4. When accepted she sees the pod page, the schedule, and a **members-only** message thread. Nothing opens before accept.
5. She can **Leave pod** any time (button, confirmation, no guilt text). Report and Block are one tap.
6. If no pod fits: "No pod matches yet. Join the waitlist for {need} in {county}." This is the honest empty state, and it tells us what to start next.

## 5. Demo data spec

**Goal:** show the vision, with nothing that looks real. Follows the same `sample: true` pattern as `Listing` in `src/shared/types.ts`.

| Item | Spec |
|---|---|
| Mentors | **12** sample Givers. At least 3 per county. Cover all 7 needs. 2 are "Full until..." to show the unavailable state. 1 has a very long note to test layout. |
| Pods | **8** sample pods. 5 open, 2 full, 1 "starting soon." Cover most needs and all three counties plus 2 online. Seats from 2 to 6. |
| Requests | 3 pre-made states in "My requests": sent, accepted (shows a sample thread of 3 messages), declined (kind template). |
| Mentor fields | `id, displayName, initials, businessType, yearsInBusiness, county, needs[] (max 3), stages[], offers[], availability, note, checkedMark (bool), sample: true` |
| Pod fields | `id, name, need, stage, county (or "online"), rhythm, startDate, seatsTotal, seatsOpen, status, hostName, hostInitials, aims[3], sample: true` |
| Where | `content/` JSON or `src/shared/` data file. Never real names, real businesses, real phone numbers or emails. |

### Labeling (every one required)
- A **"Sample" tag on every card and profile** (text plus icon, not color alone). Reuse `ptag--sample` style.
- A **page banner** on every Village screen: "Sample people and groups, so you can see how this will work. No real person will be contacted."
- Sample names: obviously invented, mixed, and not tied to real businesses (for example "Sample Cafe Co."). Avoid names that look like real public figures or local firms.
- Buttons work, but results are fake: **Send request** shows "Sample only: nobody was contacted," and nothing leaves the device. No email, no real messages.
- No stats like "2,400 members" or "92% get a reply." No quotes presented as real testimonials.
- No funding claims on any card ("she raised $50K") unless in plain "Sample" text and clearly invented. Recommend leaving amounts out.

### Photos
**Recommend initials avatars by default.** Reasons:
- Stock or AI faces look like real people, which breaks "no fake proof."
- Faces invite judgment based on looks, which cuts against business-criteria-only matching.
- Initials are fast, private by default, and have no image licenses or alt text to manage.

If the lead supplies images: use only images she owns or has written permission to use, and always label "Sample." Give each a short alt text ("Sample photo") and let the member hide photos. In the real build, photos are **opt-in by the mentor**, and shown only after accept. Photos never become a filter or a sort.

Avatar colors must not be the only identifier. Use initials in text with 4.5:1 contrast on every tint.

## 6. Which plan unlocks what

Based on `docs/v3-welcome-and-pricing-plan.md` §5 and the PRD ("Free: ... directory"; "Member: ... a pod, Ask board").

| Feature | Free | Member | Circle |
|---|---|---|---|
| See the Village screens, browse mentor cards (limited fields) | Yes | Yes | Yes |
| Full mentor profiles and filters | Yes (**recommended**) | Yes | Yes |
| Ask for an intro | See open decision 2 | Yes, up to 3 open at a time | Yes |
| Browse pods | Yes | Yes | Yes |
| Join a pod (one at a time) | No. Shows what it is and a note about Member | Yes, **1 pod** | Yes, plus her Circle cohort |
| Ask & Give board | No | Yes | Yes |
| Report and Block | Yes, always | Yes | Yes |
| Circle | Apply | Apply | Included |

Rules:
- **Safety is never paywalled.** Report, Block and community rules are free for everyone.
- Gate the **action** (intro, join), not the **look**. Free founders can see the Village and feel the value. This follows v3: "the paid value is people."
- A locked button is never hidden or greyed out with no reason. It stays visible and says: "Pods are part of Member. See plans." Link to `#/plan`.
- **Fanm Fund seats** (gifted $249 Member seats) get the same access as any Member.
- Plan is checked on the server in the real build. The demo only simulates it.
- Money and perks stay open to every eligible member. No benefit in the Village depends on race or identity.

## 7. What the demo fakes vs what the real build needs

| Area | Demo (fake) | Real build needs |
|---|---|---|
| People and groups | Static sample JSON, `sample: true` | Real member and Giver records in a database |
| Sign-in | None, or the existing local profile | Magic-link auth, user store (PRD §7 open question) |
| Vetting | A "Fanm checked" mark on samples | Email confirm, county and business basics, Giver self-attestation, moderator spot-check, a staff-only "checked" flag |
| Request an intro | Saves a fake "sent" state in memory | `POST /api/village/requests` Function, validation, rate limits, 14-day expiry, notifications |
| Messages | 3 canned sample messages | Private threads that open only after accept, link blocking in early messages, retention limits |
| Pods | Static pod pages, a fake seat count | Seat logic, host tools, waitlists, leave and rebalance |
| Plans | A toggle or none | Server-side checks with Stripe plan state (Imani) |
| Safety | Buttons that open a "Sample" confirmation | Report and block stored server-side, a **moderation queue**, audit log, named human moderators, an urgent-report 24-hour SLA |
| Matching and sorting | Simple filter in the browser (like `filterPrograms`) | A ranker that uses only business fields. Test sets and fairness checks by Eli. No race, gender or identity features. |
| AI (optional, later) | None | Claude suggests "3 mentors for your need" via a Netlify Function. Mentors still decide. Suggestions only. |
| Privacy | n/a | Private by default, opt-in fields, data deletion, a plain-language policy |
| Content | Invented | Community guidelines, reporting how-to, appeal path, moderator playbooks (Faye with Lena and Constance) |

**Build order (proposed):**
1. **Demo (Felix + Sable):** list screens, cards, filters, profile, request sheet, My requests. Sample banner everywhere. Needs: route changes, i18n strings, a test for the filter functions, an axe pass at 320 px.
2. **Review gates before any real build:** Faye (rules and moderation design), Constance (copy and the no-race check), Vera (auth and data), Ines (data model, privacy), Eli (matching tests), Quinn (tests).
3. **Real v1:** auth, DB, vetting, requests, moderation queue, mentors only. **Pods second**, because a pod is a long-lived group that is harder to moderate.

**Netlify fit:** all reads and writes go through `/api/*` Functions, 60-second sync limit is plenty. A relational store is likely better than Blobs here (many lookups, blocks, statuses). That is Ines's call.

## 8. Open decisions for the lead (5)

1. **Name.** Village, Hub, or something else?
   *Recommend:* **Village**, with "Mentors and small groups" under it. Avoid Circle and Tribe. Keep "Hub" as the code name.
2. **Can Free members ask a mentor for an intro?**
   *Recommend:* **Yes, one request a month**, so a new founder feels the value, and the rest is for Members. The PRD lists "directory" as Free and "Ask board and Givers" as Member, so the one-request taste is a change to v3. If you'd rather follow v3 exactly, Free members browse only.
3. **How big is the first real launch?**
   *Recommend:* mentors first, with 10 to 15 hand-picked, staff-checked Givers, then pods once a named moderator and a host are in place. Do not open pods to the public until the moderation queue exists.
4. **Photos.**
   *Recommend:* **initials avatars** in the demo and the first release. Photos later, opt-in by the mentor, shown only after accept. If you give us images, we label them "Sample" in the demo.
5. **Pod rhythm and who hosts.**
   *Recommend:* 4-6 founders, every 2 weeks, 45 minutes, 8 weeks, with a trained Giver or staff host. This is my proposal, not the PRD. Please confirm or give your own.

---

HANDOFF
task: v5-hub-plan | status: done
changed: /home/user/fanmapp/docs/v5-hub-plan.md
decisions:
- Name: "Village" (Hub stays the code name). Avoid "Circle" because the PRD uses it for the paid 6-month cohort.
- Reached from the Menu sheet at `#/village`; no new tab (iOS shows five). `tabFor` returns null for Village routes until a tab is swapped in.
- Mentors and pods grouped only by need, stage, county and industry. No race, gender or identity fields exist anywhere.
- Intro flow: guided sheet, link and pitch blocking, 3 open requests max, 14-day expiry, messages only after accept.
- Demo: 12 sample mentors, 8 sample pods, a "Sample" tag on every card plus a banner, initials avatars, nothing leaves the device.
- Tiers: browse is free; intro and pod join are gated actions; Report and Block are never paywalled.
- Pod size 4-6 is from the PRD. Cadence (every 2 weeks, 45 min, 8 weeks), the need list and the 14-day expiry are my proposals, labeled as such.
needs-from-others:
meta-agent: knowledge/ux-designer-apple-hig/docs/apple-hig-tab-bars.md says "Four tabs: Home, Funding, People, Me" but the app ships five (Home, Funding, Learn, Agents, Me). Please reconcile the note with the real tab bar. Source: https://developer.apple.com/design/human-interface-guidelines/tab-bars
product-lead: Marisol: decide whether Free gets one intro request a month (decision 2); the PRD and v3 list "Ask board and Givers" as Member.
compliance-guardian: Constance: review the section 3 and 4 copy, the "Fanm checked" wording and the filter lists for the business-criteria rule before any build.
trust-and-safety: Faye: review the intro and pod-join safety steps, the 14-day expiry, and the pod ground rules.
software-architect: Ines: choose the data store and the model for requests, pods, blocks and reports (PRD §7 is still open).
risks:
- Cadence, caps, expiry and the need list are untested proposals. Confirm with the lead and a few Givers.
- A live community without a named moderator breaks the PRD's own safety promise. Do not ship the real version before the moderation queue exists.
- "Fanm checked" can read as "safe." Keep the wording to what was actually checked.
- A "need" filter must stay a business need. Do not add interest or heritage filters that could proxy for identity.
- Sample pods and mentors could be mistaken for real if the banner or tag is missing. Add a test that fails if any Village card lacks the Sample label.
