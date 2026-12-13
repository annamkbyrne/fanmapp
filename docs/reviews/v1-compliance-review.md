# FANM v1 compliance review

**Reviewer:** Constance (compliance-guardian) · **Date:** 2026-12-13 · **Scope:** 6 guides, `content/microcopy.json`, `content/listings/listings.json`, `docs/v1-listings-research.md`, `netlify/functions/_lib/assistant-prompt.ts`, matcher reason strings, `docs/v1-flows.md` privacy wording, ADRs 0001 and 0002.

**Verdict: BLOCK for release.** There are 3 blockers, and each is a one-string fix. No design change is needed. Re-review is a quick diff check. Everything else is PASS WITH FIXES. Not legal advice. Open legal questions are listed under Escalations.

## How this was checked, and what I could not do
- **Lint not run.** I have no Bash, so I applied the rules in `knowledge/compliance-guardian/examples/policy-lint.mts` by reading the regexes against each file. Someone with Bash should re-run `node knowledge/compliance-guardian/examples/policy-lint.mts <file>` on each content file. I expect only false positives:
  - `no-promised-funding` ("you will get") on `spot-funding-scams.md` ("They promise you will get the money"), `read-a-grant-listing.md` and `grants-loans-competitions.md` ("does not mean you will get..."). These guides warn against the promise, so they are fine.
  - `never-pay-to-apply` on `spot-funding-scams.md` ("processing fee", "release fee"). It is the scam checklist naming the scam.
  - `never-pay-to-apply` on the `listing.fact.fee` label ("Application fee") and in listing `notes` ("No application fee is stated"). These are labels and notes.
  - No `no-guarantee`, `no-superlative-claim`, `not-tax-deductible`, `race-not-criteria`, `sba-startup-grant` or `sample-label` hits are expected. Nadi does not appear. The two sample blocks are labeled "Sample".
- **ftc.gov was not reachable.** `consumer.ftc.gov` and `www.fau.edu` failed DNS in this session. I could not verify either page live. Those domains need to be allowed in the session's network settings if a live check is wanted. I relied on `knowledge/compliance-guardian/docs/ftc-grant-scams.md` (retrieved 2026-12-12) and on the research notes.
- **ReportFraud.ftc.gov.** The knowledge note does not mention it. I'm confident it is the FTC's reporting site, but this is not verified here.
- **Anthropic data retention.** I did not verify Anthropic's current API retention and training terms. No copy below makes a claim about them.

## Answers to the seven questions

**1. "Saved only on this phone" vs the assistant.** Not honest as written, because of three gaps.
- `assistant.privacy` lists "county, stage and needs". The function sends the whole Profile. `ProfileSchema` and `buildUserMessage` also send district, for-profit, years in business and employees when set.
- It never says the data goes to Anthropic, a third party.
- "Saved only on this phone" sits in the footer of the listing screen, the same screen as the assistant. "Only" reads as "never leaves this phone", and the matcher is the only part that truly stays local.

The storage claim is true: Fanm stores no profile or shortlist server-side. The fix is to make the claim exact ("not on our servers") and to make the point-of-use note complete. See B2 and S1.

**2. Delete dialog.** It is truthful, but it is not yet clear or fair.
- "Device ID" is jargon, and it does not say what the ID is or that it has no name or contact info.
- It does not say the server keeps a scrambled copy of the ID and a monthly count, and she can't delete that.
- The ADR admits clearing browser storage resets the count anyway.

Recommended wording is in S2. Telling her she can also clear this site's data in her browser settings is the honest option, but it is a project-lead call because it weakens the quota.

**3. Scams guide, FTC and ReportFraud.ftc.gov.**
- Citing the FTC is fine. It is a factual pointer, not an endorsement, and implies no affiliation.
- "Report it at ReportFraud.ftc.gov" is OK, with the unverified caveat above.
- The consumer.ftc.gov mention is bare text, not a link, and has no page path. Make it findable (S6).
- A separate problem is that the guide overstates the "free to apply" rule for loans (S5).

**4. SBDC "free".**
- FAU: the page says consulting is "at no cost" (research notes, full page read). The listing and guides say "free" and "advice is free". That is acceptable for consulting. Add that workshops may carry a fee, since FAU's own page says some do.
- FIU: the evidence is a search excerpt only, because the full page read failed. The listing states "Advice costs nothing" as fact. Hedge it until staff confirm (S9).
- Guide wording "Advice there is free" is an unqualified claim about every SBDC. Hedge it (S7).

**5. "Free to apply" for the 3 "none stated" listings.** No. Use "No application fee listed". See B1.
- It is an affirmative claim we have not substantiated.
- It is worst for the SBA microloan. That listing's own notes say each lender "sets rates and any fees", so "Free to apply" can mislead.

**6. LISC, SFCDFI and shipped listings.**
- **LISC: agree with dropping it for v1.** Our rules allow showing a third-party listing that has demographic criteria, quoting its terms, since Fanm doesn't administer it. But the Matcher has no identity field by design, so it would show "Looks like a fit" to people the program excludes. Showing it only to some members would require a race input, which is banned. Dropping is the safe choice. Putting such listings on a "show to everyone, quote terms, no fit badge" policy is new, so it goes to a lawyer (Escalation L2).
- **SFCDFI: agree.** The criteria are mixed ("disadvantaged", "minority owned businesses" in housing lending) and the source is a 2019 PDF. If it comes back, quote its terms and send it here.
- **Shipped listings: none is ownership- or identity-based.**
  - FAU's request form asks race, ethnicity and sex "for SBA reporting". Research says eligibility is not based on them. Note: the research also says the service is "open to all legal residents and citizens". That is the program's own status condition, not a field we use or created. It is not in the listing JSON.
  - Palm Beach is for-profit with 2 or more years. Broward MSD is by location and employee count. SBA is for-profit and small. FIU has no gate.

**7. AI disclosure.** Yes, a disclosure is needed. The current copy never says "AI". See S3.
- Wording should say the answer is written by AI and can be wrong.
- It should say it is general information, not legal, tax or financial advice.
- It should say the answer is not reviewed by staff, and that the listing is unverified.
- It should show on every state that shows answer text: done, stopped and partial. `v1-flows.md` shows it only after the answer finishes.

## Findings

Owners: **writer** (guides, microcopy), **content-curator** (listings), **api-integration-expert** (prompt), **software-architect** (matcher reasons).

### Blockers

**B1. "Free to apply" is unsubstantiated (owner: software-architect, with writer for microcopy)**
- Where: `src/shared/matcher.ts` line 137, and `content/microcopy.json` key `listing.fee.none`.
- Rule: no unsubstantiated claims (FTC); never pay to apply.
- Why: `applicationFee: 0` means "none stated" for the SBA, Palm Beach and Broward MSD listings. The SBA loan's lenders set their own fees.
- Current matcher: `fits.push("Free to apply");`
- Replace with: `fits.push("No application fee listed");`
- Current microcopy: `"listing.fee.none": "None"`
- Replace with: `"listing.fee.none": "None listed. Ask the program."`
- Also: update `tests/unit/matcher.test.ts` line 126, which asserts the old string. The test's owner is software-architect (per `v1-plan.md`).
- Follow-up for content-curator and software-architect: the schema can't say "unknown". Consider `applicationFee: 0 | "unknown"` later. Once staff confirm a program has no fee, a confirmed-dated reason ("No application fee (confirmed {date})") is allowed.

**B2. `assistant.privacy` is incomplete and sits next to a contradicting footer (owner: writer)**
- Where: `assistant.privacy`, `privacy.savedOnPhone`, `me.data.body`.
- Rule: be accurate about data use (FTC Act section 5), and private by default.
- Current `assistant.privacy`: "We send your question, this listing, and your county, stage and needs to get an answer."
- Replace with: "To write an answer, we send your question, this listing and your business answers (county, district, stage, for-profit, needs, years and employees, if you set them) to Fanm's server and to Anthropic, the company behind the AI. We don't save them."
- Current `privacy.savedOnPhone`: "Saved only on this phone"
- Replace with: "Saved on this phone, not on our servers". Any test or doc that checks the exact string must change too. `v1-flows.md` says "Exactly".
- Current `me.data.body`: "Your answers and shortlist are saved only on this phone."
- Replace with: "Your answers and shortlist are saved on this phone, not on our servers. If you ask the assistant a question, we send your answers and question to get a reply. We don't save them."
- Condition: "We don't save them" must be confirmed by security-expert and api-integration-expert (no payload logging, including Netlify platform logs). `assistant-log.ts` has no field for them, which is good. I did not verify Netlify platform logs. See needs-from-others.

**B3. "You can apply any time" is not substantiated for assumed-rolling listings (owners: software-architect, writer)**
- Where: `src/shared/matcher.ts` line 73, and `listing.deadline.rolling`.
- Why: Palm Beach and Broward MSD have no stated deadline, and `rolling` is the curator's assumption. The Broward page was last changed in March 2023 and may be stale.
- Current matcher: `"No set deadline. You can apply any time"`
- Replace with: `"No deadline listed. Check the official page"`
- Current microcopy: `"listing.deadline.rolling": "No set deadline"`
- Replace with: `"listing.deadline.rolling": "No deadline listed"`
- Also: update `tests/unit/matcher.test.ts` line 113.

### Should-fix

**S1. Assistant privacy placement (owner: writer, then frontend-builder via the orchestrator)**
- The note must be visible before she presses Ask, linked by `aria-describedby`. Flows already do this.
- Do not rely on the footer line alone on the listing screen.
- A short plain-language privacy page is needed before public launch, linked from the Me "Your data" section. It should cover:
  - Fanm stores only a scrambled (hashed) device code with a monthly count.
  - Device counters are kept for about 2 months (ADR 2 follow-up, not yet built).
  - Processors: Netlify (hosting, and IP use for rate limiting) and Anthropic.
  - She can't delete the server counter from the app.
- That page is a lawyer-reviewed item (L1). Writer drafts, I review.

**S2. Delete dialog (owner: writer)**
- Current `me.delete.body`: "This removes your profile, your shortlist and your install reminder from this phone. You can't undo it. Your device ID stays, so your monthly free question count doesn't reset."
- Replace with: "This removes your answers, your shortlist and your install reminder from this phone. You can't undo it. We keep a random code on this phone. It has no name or contact details. It only counts your 3 free questions a month, so deleting your data won't reset the count."
- Optional, project-lead decision: add "To remove the code too, clear this site's data in your browser settings."
- Reason: honest, and it gives her the real control. It also lets her reset the count, which ADR 2 already accepts as best-effort.
- The `me.data.delete` button label stays.

**S3. AI disclosure (owners: writer, api-integration-expert, frontend via the orchestrator)**
- Current `assistant.disclaimer`: "Answers can be wrong. Check the official page. This is general information, not legal, tax or financial advice."
- Replace with: "This answer is written by AI and can be wrong. Fanm staff don't review it. It is general information, not legal, tax or financial advice. Check the official page before you apply."
- Current `assistant.title`: "Ask about this listing"
- Replace with: "Ask the AI helper about this listing"
- Placement: show the disclaimer whenever answer text is on screen (done, stopped, partial), not only after a finished answer. Put a short static line (for example "AI helper. Answers can be wrong.") under the textarea before she asks.
- Prompt: see P1.

**S4. Fit cards without an "unverified" signal (owner: writer)**
- Home and Funding cards show "Looks like a fit" for unverified listings. `listing.unverified` appears only on the detail screen.
- Current `fit.explainer`: "Fit comes from the facts you gave us. It is not a promise of funding."
- Replace with: "Fit comes from the facts you gave us and what we found in each listing. Fanm staff haven't verified listings yet. It is not a promise of funding."
- Current `me.help.fit.body`: "It means your answers match the listing's rules. It is not a promise of funding. Always check the official page."
- Replace with: "It means your answers match the rules we found in the listing. Staff haven't verified them yet. It is not a promise of funding. Always check the official page."

**S5. Scams guide overstates "free to apply" for loans (owner: writer)**
- Where: `spot-funding-scams.md`, summary line and the "rule to remember". Loans often have legitimate fees, and `v1-listings-research.md` says lenders "set ... any fees". The guide would also confuse readers who open the SBA loan listing.
- Current summary: "_Real funding is free to apply for. If someone asks you to pay, walk away._"
- Replace with: "_A real grant never costs money to apply for. If someone asks you to pay to get funding, walk away._"
- Current: "**Never pay to apply.** A real grant or loan program does not charge you to get the money. Be careful with any "processing fee," "tax fee" or "release fee.""
- Replace with: "**Never pay to apply.** A real grant program does not charge you to apply or to get the money. Be careful with any "processing fee," "tax fee" or "release fee." A real lender may charge fees that are written in the loan terms. Ask for the total cost in writing. Never pay someone up front to "guarantee" or "release" a loan or grant."
- `read-a-grant-listing.md`, "Fees" bullet: change "Applying should be free." to "Applying for a grant should be free."

**S6. FTC citations in the scams guide (owner: writer)**
- Current: "You can also read the FTC's page on government grant scams at consumer.ftc.gov. The FTC is the Federal Trade Commission."
- Replace with: "You can also read the Federal Trade Commission's (FTC) page on government grant scams: consumer.ftc.gov/articles/government-grant-scams."
- Keep: "Report it at ReportFraud.ftc.gov." Re-verify when ftc.gov is reachable.
- Optional: staff could add the Florida Attorney General's consumer line after verifying its current number. I did not verify it.

**S7. SBDC "free" in guides (owner: writer)**
- `read-a-grant-listing.md`: "An SBDC is a Small Business Development Center. Advice there is free."
- Replace with: "An SBDC is a Small Business Development Center. One-on-one advice is usually at no cost. Some workshops may charge a fee."
- Tax or legal questions: in `read-a-grant-listing.md`, `write-your-business-description.md`, `get-your-documents-ready.md` and `track-your-applications.md`, "talk to a CPA or SBDC advisor" for legal points should become "a CPA, a lawyer or an SBDC advisor". This is a note-level item.

**S8. Unsubstantiated copy (owner: writer)**
- Current `learn.intro`: "Short guides from founders who have been there. General information, not legal or tax advice."
- Replace with: "Short, plain guides to help you find and apply for funding. General information, not legal or tax advice."
- Reason: the guides are not signed by identified founders, so "from founders who have been there" is an authorship claim we can't substantiate. If real founder reviewers are named later, restore it.
- Current `home.empty.body`: "New listings come in often. You can change your answers to see more."
- Replace with: "We add listings as we find them. You can change your answers to see more."
- Current `funding.empty.body`: "No open listings match your answers. New ones come in often."
- Replace with: "No open listings match your answers. We add listings as we find them."
- Reason: only 5 listings ship, and every Mom and Pop window is closed.
- Optional `assistant.error.declined`: append "This one counts as one of your questions." ADR 2 says a declined answer counts. Say so, since `busy` and `unavailable` say "it didn't count".
- `assistant.limit.body`: "the 1st of next month" is UTC (ADR 2). Local time in Miami differs in the evening. Note-level: "at the start of next month".

**S9. Listing wording (owner: content-curator)**
- `florida-sbdc-fiu-miami-dade`
  - Current `summary`: "Free, private one-on-one advice for Miami-Dade business owners. ..."
  - Current `amount.text`: "No money awarded. Advice costs nothing."
  - Replace the summary opening with: "One-on-one advice for Miami-Dade business owners, listed as no cost. ..."
  - Replace the amount text with: "No money awarded. One-on-one advice is listed as no cost. Workshops may cost money."
  - Reason: evidence is a search excerpt only. If staff confirm the page, plain "free" is fine.
- `florida-sbdc-fau-broward-palm-beach`
  - Current `amount.text`: "No money awarded. Advice costs nothing."
  - Replace with: "No money awarded. Consulting is at no cost. Some workshops may charge a fee."
  - Current name: "...: free business advice"
  - Replace with: "...: free business consulting" (the page says "consulting")
  - Same for FIU's name.
- FAU: the form asks race, ethnicity and sex for SBA reporting. Check whether those fields are optional. If they are, add "The request form asks optional questions about race, ethnicity and sex for SBA reporting. Eligibility doesn't depend on them." to `summary` or the facts. Do this only if verified.
- `broward-msd-revolving-loan-fund`
  - Page last changed in March 2023 and the deadline is assumed. Keep `verified: false`, and the "Call to confirm it is still open" caveat should reach the member, not only `notes`. Consider holding the listing until staff call (research item 2).
  - `summary` says "Low-interest loans". I could not verify that from the page text. Confirm or soften to "Loans".

### Prompt (owner: api-integration-expert)

**P1. `assistant-prompt.ts`: four changes**
- (a) Women founders. The prompt describes Fanm as helping "women founders", then forbids using gender. The mission may say that, but the model could tell a man a listing is "for women".
  - Current: "an app that helps women founders in Miami-Dade, Broward and Palm Beach counties find and understand funding and support."
  - Replace with: "an app that helps founders in Miami-Dade, Broward and Palm Beach counties find and understand funding and support."
- (b) Fees. This ties to B1.
  - Add under "What you must never do": "If the listing's applicationFee is 0, say "no application fee is listed" and tell her to confirm with the program. Never say it is "free" or "free to apply". For loans, remind her to ask the lender about all fees and the total cost."
- (c) Deadlines. Add: "If the listing says deadline "rolling", say "no deadline is listed" and tell her to check the official page. Don't say she can apply any time."
- (d) AI and staff notes. Add to "How to answer": "If she asks, say you are an AI helper and Fanm staff don't review your answers." Also: "The listing's notes field is for Fanm staff. Don't quote it. Use it to avoid overclaiming."
- Note: the line "Say clearly that Fanm staff have not verified this listing yet" is fine for v1, since `verified` is always `false`. Make it conditional on `verified: false` if that ever changes.
- Note: the rule "Never use the words 'guaranteed', 'first' or 'only'" is scoped to funding and results. That is good. The AI quality evaluator must not flag eligibility phrases like "only for District 3".
- Note: "For legal, tax or accounting questions, suggest an SBDC advisor or a CPA." Add "a lawyer" for legal questions.

### Matcher reasons (owner: software-architect), note-level beyond B1 and B3
- "Open to businesses at the just started stage" reads badly because of `STAGE_LABEL.started = "just started"`. Suggest "Fits businesses that have just started" (plain-language item for writer).
- "For for-profit businesses, like yours" is awkward. Suggest "Made for for-profit businesses, like yours" or "Made for businesses that earn a profit, like yours".
- No reason mentions race or identity, and the matcher reads only the named business fields. Good.

### Notes
- **N1. Sample labels:** the two sample blocks are labeled "Sample" and say they are made up. Good. No Nadi.
- **N2. Guide disclaimers:** only `grants-loans-competitions.md` has the "not legal or tax advice" line on the page itself. Add a shared `learn.guide.disclaimer` ("General information, not legal or tax advice.") to every guide page (writer to add the key, frontend to render it).
- **N3. `listing.neverPay`:** "You should never have to pay to apply." is fine because matcher excludes non-zero fees. Consider adding "If anyone asks for a fee, stop." No change required.
- **N4. Guide "Do this this week:" endings** are present on all 6 guides. Plain-language and shape rules pass.
- **N5. Matcher exclusion of fee listings** hides legitimate loans with fees. That is acceptable for v1 (never pay to apply). Revisit with the curator once loans with disclosed fees are in scope.
- **N6. Passed:**
  - No race in Profile, schema, prompt, matcher, microcopy or flows.
  - No promised funding. The "fit is not a promise" lines are present.
  - No first, only or guaranteed funding claims.
  - No Fanm Fund, payment or tax-deductibility copy (out of scope for v1, and the flows ban placeholders).
  - Nothing in v1 collects email, so CAN-SPAM does not apply yet. It applies from the Monday email.
  - The scam checklist rules match the FTC note.

## Escalations

**To a Florida lawyer, through the project lead**
- **L1. Privacy:** a published privacy policy (none exists yet, and v1 sends data to Netlify and Anthropic). Confirm the point-of-use notice is enough, the hashed device counter and its retention, and Anthropic's retention and training terms for API data.
- **L2. Third-party listings with demographic eligibility** (the LISC-type case). Is "show to all, quote terms, no fit badge" acceptable, or should they be excluded? This is new eligibility policy. Also confirm how SFCDFI-type mixed criteria are handled.
- **L3. Name check.** `docs/01` lists a USPTO, fictitious-name and Sunbiz check for "FANM Collective". An established Little Haiti nonprofit already uses FANM. I found no record that the check is done. It is a launch gate. No imply-affiliation wording was found in the files I reviewed.

**To the project lead**
- Decide whether to add "clear this site's data to remove the code too" to the delete dialog (S2).
- Decide whether to hold the Broward MSD listing (stale page) and the FIU listing (search excerpt only) until staff re-check them, or ship them hedged.

## Re-review
When B1 to B3 are fixed, I'll re-check the diffs: `matcher.ts`, `tests/unit/matcher.test.ts`, and the changed keys in `microcopy.json`. Re-running the lint on all content files is also needed.

## Re-review result (2026-12-13, commits 41c67c1, 760b0ef, 53e5385, 0674346)

**Verdict: PASS WITH FIXES.** B1, B2 and B3 are closed. No blockers remain. The release can go ahead once the open items below are handled.

**Lint:** I have no Bash, so I did not run `policy-lint.mts`. I re-read the changed content against its rules and grepped for the old strings. No new lint hits are expected, and the only remaining matches are the earlier false positives. Someone with Bash should still run it on every content file.

**Closed**
- **B1:** `matcher.ts` now says "No application fee listed", and `listing.fee.none` is "None listed. Ask the program." The tests assert the new text.
- **B2:** `assistant.privacy` now lists every field sent (county, district, stage, for-profit, needs, years, employees) and names Anthropic. `privacy.savedOnPhone` is "Saved on this phone, not on our servers". `me.data.body` and `me.delete.body` match my wording.
- **B3:** `matcher.ts` says "No deadline listed. Check the official page", `listing.deadline.rolling` is "No deadline listed", and the prompt carries the rolling-deadline rule.
- **Also done:**
  - AI wording in `assistant.title` and `assistant.disclaimer` (S3).
  - `fit.explainer` and `me.help.fit.body` (S4).
  - Empty-state and `learn.intro` claims (S8).
  - Guides: FTC page path and the SBDC wording (S6, S7).
  - Listings: no "Advice costs nothing" or "Free, private" text remains (S9).
  - Prompt: the AI-helper rule and the fee rule (P1).
  - The new install copy (`me.install.ios.step1` and `.note`) is fine.

**One condition on B2:** "Fanm doesn't save your question or your business answers" is only true if security-expert confirms that no payload reaches Netlify platform logs. I haven't seen that confirmation. It must be in hand before release.

**Open items**
- **New copy, should-fix (writer).** `listing.fact.forProfit` is now "Who can apply" with values "For-profit businesses" and "For-profit businesses and nonprofits".
  - `forProfitOnly: false` only means no for-profit rule was found. It does not show that nonprofits are welcome, and the heading suggests the full eligibility list when county and stage have their own rows.
  - Replace the label with "Business type".
  - Replace `.forProfitOnly` with "For-profit businesses only".
  - Replace `.both` with "No for-profit rule listed".
- **Still open:** S5 (scams guide "free to apply" wording for loans), if not already changed. I did not re-verify it in this pass. Also P1(a) "women founders" (it no longer matches, so likely done), the other S-items I did not recheck, and the lawyer escalations L1 to L3 and the project-lead decisions in the first review.

**Wren's N14 question.** Yes, the privacy note's `aria-describedby` may move from the textarea to the Ask button, and S1 is still met if three things hold:
- the note stays visible text;
- it sits before the Ask button in reading order, so she reads it before she sends;
- it is programmatically tied to the Ask button, the action that sends the data.

I prefer the Ask button, since that is where the data is sent. Keeping it on the textarea as well is fine, but it makes the screen reader repeat a long note. Wren makes the final call on that trade-off.
