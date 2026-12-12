# Flow spec: first-run onboarding (Wren)

**Goal:** a new founder sees real, eligible matches in under 60 seconds.
**HIG basis:** onboarding (teach by doing, postpone setup), tab bars, accessibility. **WCAG:** 3.3.7, 3.3.8, 2.5.8.

| # | Screen | One primary action | Secondary | Back / exit | Notes |
|---|---|---|---|---|---|
| 1 | "Where is your business?" Three large choices: Miami-Dade, Broward, Palm Beach | Tap a county (it advances) | "Not in South Florida?" opens a plain explanation | Close (X) returns to the welcome screen | Choices are radio buttons styled as 44 px rows |
| 2 | "What stage are you at?" Idea · Started · Growing | Tap a stage | — | Back | Miami-Dade + Started or Growing triggers 2b |
| 2b | "Which commission district?" Choose from the list, or "I'm not sure" opens a district lookup link | Pick a district | "I'm not sure" | Back | Only shown when it matters: Mom & Pop grants vary by district |
| 3 | "What do you need most right now?" Money · People · Skills (choose any) | **See my matches** | — | Back | The button is enabled once 1 or more is chosen. The error text is announced by `role="status"`. |
| 4 | Matches (Funding tab) | Save to Shortlist | Filter | Tab bar | No account is needed yet. Sign-in is asked for on the first Save (magic link, paste allowed). |

## States
- **Empty (no matches):** "Nothing open right now for that mix. We check every week. Turn on the Monday email?" This is honest and offers one action.
- **Error (network):** "We couldn't load matches. Your answers are saved. Try again." The Try again button keeps the answers (3.3.7).
- **Loading:** a skeleton list with `aria-busy="true"` on the list; no spinner-only screens.

## Deferred, asked in context
| Ask | When |
|---|---|
| Push permission | The first tap on "Remind me" for a deadline, on an installed PWA only |
| Install the app | After the first Save |
| Full profile | When applying to something that needs it, then prefilled from then on |
