# Compliance review: Village demo (mentors, pods, funding clinic)

**Reviewer:** Constance (compliance-guardian) · **Date:** 2026-12-13 · **Verdict: PASS WITH FIXES.** All required fixes are applied, so it can go to the class demo. Four items need a human lawyer or the lead before a real launch.

Reviewed: `src/app/village.ts`, `src/app/view-village.ts`, the `village.*` and `menu.village` keys in `content/microcopy.json`, and `docs/v5-hub-plan.md`.

## What passed
- **Business criteria only (rule 1).** Filters are need, county, stage and availability. Mentor and pod data have no race, gender or identity field, and nothing is inferred. The matching functions use business facts only.
- **Samples labeled (rule 6).** Every mentor and pod card and profile has the Sample tag. Every Village screen has the sample banner. Mentor `about` text starts "Sample profile." There are no stats, quotes presented as real, logos or funding amounts. Names are a first name plus a last initial.
- **Initials, no photos.** Matches the lead's decision.
- **No pitching.** The ask is blocked if it has links, contacts or sales words, and the member must tick "I'm not selling anything."
- **Privacy.** State stays on the phone. Mentor-side copy shares only county and stage. Report and Block are not paywalled.
- **Plan gating.** "Pods are part of Member. In this demo you can try the request for free." is accurate and not misleading. The Free limit of 1 intro a month matches the lead's decision and the code. Pods meet twice a month for 1 hour, as decided.
- **No "Fanm checked" or "verified" mark appears.** No "guaranteed", "only", "#1" or "approved" appears in Village copy or data.

## Required fixes (all applied)
| # | Where | Problem | Fix applied | Rule |
|---|---|---|---|---|
| 1 | Mentor copy: "she/her" in 9 `village.*` keys (mentors.intro, profile.offers, profile.rules, ask.shares, shares.none, ask.already, error.short, error.contact) and Carmen's `about` | The gendered pronoun on a benefit-bearing screen can read as a sex-based eligibility limit for who may mentor or be mentored. Mission copy may center Black women. Feature eligibility may not exclude anyone. | Changed to "the mentor", "they" or "Mentor ground rules". Carmen's text no longer has "she". | 1, name check |
| 2 | Sample data: "first hire" (Sophie's offer and note), pod "Find your first customers", pod "Ready for your first hire", aim "Make your first 10 sales" | "First" is on the banned-word list. The "first 10 sales" aim also implies an outcome. | "Talk through hiring", "Hiring changes everything...", "Find your customers", "Ready to hire", "Reach out to 10 possible customers". Pod ids still contain "first". They are internal and never shown. | 2, plain-language |
| 3 | Jasmine's note and `about`: "opened my studio with a pitch competition prize" | A funding-outcome story in a sample voice. It reads as a testimonial of winning money. | "I planned my launch for months before I opened my studio. Happy to share my checklist." and "...planning a launch and finding funding options." Yolanda's "been through two SBA loans" became "applied for two SBA loans". | 2, 6 |
| 4 | `village.clinic.*` | The clinic is real, but it sits under a banner that says "nothing leaves this phone", and "Save my seat" opens an outside form. A member could think it is a sample, or that a seat is reserved or paid. | Body now says "This one is real, not a sample... It's free to save a seat, and we can't promise any funding." | 2, 6 |
| 5 | `village.safety.demo`: "this goes to a Fanm moderator" | Claims a moderator exists. The plan says no community feature ships without named moderators. | "This is a demo, so nothing was sent. In the real app, reports will go to a named Fanm moderator." | 6, trust and safety |
| 6 | `village.rules.3`: "What's said in the pod stays in the pod." | A confidentiality promise Fanm can't enforce. | "Keep what members share in the pod private." | 2, 8 |
| 7 | `village.ask.freeNote`: "Members can have up to 3 open at a time." | The 3-open cap is only a proposal in the plan. The lead has not confirmed it. | "Members can ask for more." | plan accuracy |

## Advisory (not blocking the demo)
- **Clinic access.** The PRD lists "live clinic" under Member. The lead says clinics are open through a no-payment form. Marisol should confirm the clinic is open to Free, and Lena should say so on the page. The card also gives no time, place or format. Add them before real sign-ups.
- **"Save my seat" form.** The join form lives on a separate site. Check that it has a link to the privacy policy and a clear opt-in, and that any clinic reminder emails follow CAN-SPAM (postal address, working unsubscribe).
- **Real-build promises.** "Never your name or contact details until the mentor says yes", "the mentor has 14 days", and "the host checks the fit" are demo promises. The real build must enforce them (Vera and Ines).
- **Past start dates.** Two full pods show "Starts" dates that have passed. Make them read "Started" if a real clock is used.
- **"Giver" label on hosts.** Pod hosts are labeled "a Giver". In the real app this must match the self-attested 3+ years or $250K+ threshold with a moderator spot-check.
- **Sample names.** They are common first names with last initials. Keep them invented, and never tie them to real businesses.
- The Free and Member numbers (3 open requests, 14-day expiry) stay "proposed" in the plan until the lead confirms them.

## Lawyer items (escalate through the project lead)
1. Whether a women-founder focus in the mentor and pod copy ("she") is acceptable for a service open to the public, or whether neutral wording is always needed. Neutral wording is used for now. Mission and marketing copy is separate.
2. Whether Fanm needs any terms or release for the free clinic sign-up (data use, recording, no-reliance on funding advice).
3. Mentor liability and disclaimers: advice is not legal, tax or lending advice, and a mentor offering to "review a grant answer" or "a loan checklist" makes no promise of an award.
4. Real-launch moderation and retention rules for intro requests and pod threads, including the 14-day expiry.

HANDOFF
task: village-demo-compliance-review | status: done
changed: /home/user/fanmapp/content/microcopy.json, /home/user/fanmapp/src/app/village.ts, /home/user/fanmapp/docs/reviews/village-demo-compliance-review.md
decisions:
- Verdict PASS WITH FIXES. All 7 required fixes applied (keys and ICU placeholders unchanged; only string literals in MENTORS/PODS changed; ids, types, numbers and logic untouched).
- "she/her" was judged to imply a sex-based eligibility limit, so mentor copy is now neutral.
- "first hire / first customers / first 10 sales" were reworded to avoid the banned word, and the first-10-sales aim implied an outcome.
- The clinic is stated as real, free to save a seat, with no funding promise. Pod and intro rules are accurate for the demo, and the unconfirmed "3 open" number was removed.
needs-from-others:
product-lead: Marisol: confirm whether the monthly clinic is open to Free members (the PRD lists "live clinic" under Member) and confirm the 3-open-request cap for Members.
writer: Lena: add clinic time, place and format to the clinic card before real sign-ups.
qa-engineer: Quinn: re-run the village tests and the microcopy key-parity check, since pod names, aims and mentor strings changed. I did not run tests (no shell).
security-expert: Vera: for a real build, enforce "name and contact hidden until accept" and the request expiry on the server.
risks:
- I did not run the test suite. If a test asserts on a pod name such as "Find your first customers", it will need updating. A grep found no such assertion.
- The clinic link goes to a separate site that I could not review.
- "Giver" and "named Fanm moderator" are future claims and must not ship in a real build before the moderators exist.
- Open lawyer items above.
