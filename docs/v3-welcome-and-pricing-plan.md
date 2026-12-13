# v3 plan: the welcome screen, free vs. paid, and the roadmap

> Research and recommendation for the project lead, 2026-12-13.
> **Status:** the lead said yes to all four decisions in §7. Phase A is built. After compliance review ([docs/reviews/v3-welcome-plan-compliance-review.md](reviews/v3-welcome-plan-compliance-review.md)), the headline is **"Get funding-ready. *period.*"**, the button is **"Find my funding"**, and the Founding price-lock sentence waits until the terms are confirmed.
> Question: should the app open on a branded welcome screen, and should new founders see paid plans right away or start free and be nudged later?

## 1. The short answer

1. **Open on a branded welcome screen, not on onboarding.** The cocoa background from the website, the FANM wordmark, "THE COLLECTIVE", one short line, a two-line blurb, and **one button: Get funded**. Everything fits on one phone screen with no scrolling.
2. **Don't put the three pricing cards on the welcome screen.** That screen has one job: get her to tap the button. A small line under the button, "Free to start · No credit card", answers the money question without asking her to decide anything yet.
3. **Everyone can start free. Show the paid offer once, right after onboarding, picked for her answers.** We recommend one plan based on her stage, with a clear **"Start free"** button beside it. This is a "soft paywall": the offer comes at the moment she has just told us about her business, but she is never blocked.
4. **After that, nudge from inside the app at moments that matter.** For example, when she uses her 3rd free assistant question or when a deadline is close. We don't nag on a timer.
5. **Real payments wait for sign-in (Supabase) and Stripe.** Until then, the paid buttons should say "Save my spot" and use the same "no payment today" waitlist the website uses. That keeps the demo honest.

## 2. What the research says

| Finding | Source | What it means for FANM |
|---|---|---|
| Apps that require payment before use ("hard paywall") convert about 5× more downloads to paid than freemium apps: a median of 10.7–12.1% vs about 2.1–2.2% by day 35. | [RevenueCat State of Subscription Apps 2025](https://www.revenuecat.com/state-of-subscription-apps-2025) and [2026](https://www.revenuecat.com/state-of-subscription-apps) | Asking early does work. But see the next rows. |
| Those hard-paywall numbers partly reflect who stays: most people who don't pay never come back. Refunds are also higher: 5.8% vs 3.4%. | [Airbridge analysis of the RevenueCat data](https://www.airbridge.io/en/blog/hard-paywall-vs-freemium-2026) | A hard paywall shrinks the free community. FANM needs a big free community for Givers, sponsors and the Fanm Fund waitlist. |
| More than 60% of paid conversions happen within 7 days. Freemium apps have a long tail: 23% convert after 6+ weeks. | RevenueCat 2026 | Showing the offer in the first session matters. So do patient, well-timed reminders later. |
| The best-performing onboarding offers come right after personal questions, framed as "your plan", with a respectful "Maybe later / Continue with limited access" exit. | [Onboarding-to-paywall breakdown](https://dev.to/paywallpro/complete-onboarding-breakdown-9-steps-from-first-screen-to-paywall-2j7) | Our 4 onboarding questions already give us her county, stage and needs, so we can recommend her plan. |
| Apple: *"Prefer letting people experience your app before prompting them for ratings or purchases"*; onboarding should be *"fast, fun, and optional"*; *"Postpone nonessential setup."* | [Apple HIG: Onboarding](https://developer.apple.com/design/human-interface-guidelines/onboarding) | One button on the welcome screen, short onboarding, and an offer she can skip. |
| A "reverse trial" gives full access for a set time, then drops people to free. It mixes freemium reach with trial urgency. | [Setgreet summary of RevenueCat 2026](https://www.setgreet.com/blog/free-trial-vs-hard-paywall) | Worth testing later. It's not right for launch (§5). |

### Why FANM is different from the apps in those numbers

- **Trust is the product.** Our founder has been burned by a $2,500 "grant-ready" course. The FTC and Grants.gov tell her never to pay up front for grant lists ([FTC](https://consumer.ftc.gov/articles/government-grant-scams)). A money screen before she has seen one match looks like the scams we warn her about.
- **The website already promised "Free to start · No credit card · Join free."** The app has to keep that promise, or she feels tricked when she taps "Join free" and lands on a paywall.
- **The paid value is people, not software:** the clinic, her pod, Givers and package reviews. She can't feel that value in the first minute, so a hard paywall would ask her to pay for something she can't try yet.
- **The community needs free members.** Builders become Givers, sponsors pay for reach, and Fanm Fund seats go to the waiting list. All three depend on a big free base.

So we take the useful part of the data, **show the offer early and personalized**, without the part that hurts us: **blocking free use**.

## 3. The welcome screen (the app's front door)

Background: cocoa `#4A2C22`, the website hero color. Text: bone/paper. Accent: blush italic.

```
┌───────────────────────────────┐
│                               │
│            FANM               │  ← Bodoni Moda, large (the website wordmark)
│       T H E  C O L L E C T I V E  ← Jost, small, wide letter-spacing
│            ────               │  ← thin rule
│                               │
│        GET FUNDED.            │  ← Jost caps, paper color
│          period.              │  ← Playfair italic, blush
│                               │
│  South Florida's funding and  │  ← Jost, 2–3 lines max
│  growth hub for Black women   │
│  founders. Grants, loans and  │
│  mentors, matched every Monday│
│                               │
│  ┌─────────────────────────┐  │
│  │      Get funded  →      │  │  ← one button, terracotta
│  └─────────────────────────┘  │
│  Free to start · No credit card│  ← small mono line
│                               │
│   Just looking? Browse free guides  ← small text link to Resources
└───────────────────────────────┘
```

- **Wording.** "Get funded. *period.*" keeps the website's voice at a third of the length. The blurb is cut from 45 words to about 20.
- **"Get funded" as the button** opens the 4-question onboarding.
- **"Just looking?"** is optional. It lets a curious visitor read the guides before giving any answers, which suits a cold lead. If you want only one action on the screen, drop it.
- **Who sees it:** only people without a profile. Returning founders go straight to "This week". It can also be reached later from Me → "About FANM".
- **Compliance check needed.** "Get funded. period." is a brand line, not a promise. Still, "period" adds certainty. We'll have Constance (compliance) review it. If it's flagged, a safe swap is "Get funding-ready. *period.*". The FAQ line "No one honest can guarantee funding" stays one tap away.

**Why not put the 3 pricing cards here?** Three plans, each with a price and a feature list, would add about a screen and a half of reading. They also force a choice before she has seen any value, and push the button below the fold. One screen, one button converts better and matches Apple's guidance.

## 4. After onboarding: "Your plan" (the one-time offer)

After the 4 questions, before the first "This week" screen, show one screen titled **"Here's your plan."** It recommends a plan based on her answers:

| Her answers | We recommend | Why |
|---|---|---|
| Idea stage, or "just exploring" | **Free**, plus "Take the Scorecard" | She isn't ready to pay, and saying so builds trust. |
| Already selling, still building (Launch) | **Member: $29/mo or $249/yr** | Full matches first, a clinic and a pod. |
| Selling, with books and an EIN (Loan-ready signals), or she needs money soon | **Founding Member: $149/yr** (Funding-Ready in 90 Days) | This is where the conditional 90-day promise fits. Show the condition. |
| Asks for a mentor or mastermind | Member now, plus "Ask about a Circle" | Circles are by application. Never put a $149/mo plan behind a single tap. |

Layout: one recommended card with 3 short benefits. Then two buttons of equal size: **[Save my spot]** and **[Start free]**. Under them, a link to "Compare all plans".

- **Until Stripe is live:** "Save my spot" opens the website's reservation form ("No payment today"), so the demo never takes money.
- **Wording rules:**
  - Don't use "first 100". Our microcopy tests ban the word "first". Use "Founding rate, 100 spots".
  - Show the 90-day condition ("if you finish your checklist steps").
  - Never imply that paying gets her funded.

## 5. What a free member can use

**Keep free everything that builds trust and habit:**
- Top 3 matches every week.
- Her shortlist and deadline alerts for the deadlines she saved.
- The Scorecard.
- All the Resources articles. They're our best proof that we're honest.
- 3 assistant questions a month.

**Reserve for paid members the things that cost people or time:**

| Paid feature | Plan |
|---|---|
| Full feed early (members see new listings 7 days sooner) | Member |
| Unlimited assistant | Member |
| Live monthly clinic | Member |
| Accountability pod | Member |
| Ask board and Givers | Member |
| Grant writing (needs a Scorecard of 50+) | Member rate |
| Circle | By application |

These match the website's Free column, so the app and the site say the same thing.

**Gentle nudges inside the app.** Each one appears at most once a week, and each has "Maybe later":
1. Her 3rd assistant question: "That's your 3 free questions this month. Members ask as many as they need."
2. A locked listing in her feed: "Members saw this 7 days ago."
3. Her Scorecard result: "Your plan: Founding Member" when she scores Loan-ready.
4. Her 3rd Monday: a "This week" card about the monthly clinic.
5. A deadline in 7 days or less: "Want a Giver to look at your package?"

**Reverse trial (later, as a test):** 14 days of Member access, then back to Free. We'd skip it at launch for three reasons:
- It needs accounts and billing first.
- An expiring perk can feel like a trick to someone who has been burned before.
- Clinics and pods take weeks to show their value, not 14 days.

## 6. Roadmap

| Phase | What | Needs | Who |
|---|---|---|---|
| **A. Now (demo-safe)** | Welcome screen. "Here's your plan" screen ("Save my spot" goes to the website form). Locked-feature labels. "Just looking?" path. Compliance check on "Get funded. period." | Front end only | Wren (UX), Sable (visual), Lena (words), Felix (build), Constance (compliance), Quinn (tests) |
| **B. Sign-in** | Supabase accounts with magic link. Profile and shortlist sync across devices. The Agent Console goes behind sign-in. | Supabase project and keys in Netlify | Ines, Ravi, Vera |
| **C. Payments** | Stripe Checkout: Member, Founding (100-seat counter) and Fanm Fund seats. Free and paid limits enforced on the server, including the assistant quota. | Stripe account, sign-in | Imani, Vera, Constance |
| **D. Measure, then tune** | Track welcome→onboarding, onboarding→plan screen, free→paid at day 7 and day 35, and refunds. A/B test the reverse trial and the order of nudges. | Analytics that respect privacy | Eli, Nell, Marisol |

**What to measure in Phase A** (even in the demo): how many people tap "Get funded", finish onboarding, and choose "Save my spot" vs "Start free".

## 7. Decisions for the project lead

1. Headline: **"Get funded. period."** (recommended, pending compliance) or **"Get funding-ready. period."** (the safer version).
2. Keep the small **"Just looking? Browse free guides"** link on the welcome screen? Recommended: yes.
3. Show "Here's your plan" to **every** new founder, or skip it for Idea-stage founders? Recommended: show it to everyone. Idea-stage founders get "Free" as their recommendation.
4. Until Stripe is live, should "Save my spot" send people to the website's form? Recommended: yes.
