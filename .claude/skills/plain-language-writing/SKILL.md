---
name: plain-language-writing
description: "Write FANM copy in plain, warm language: grade 6-8 reading level, one action per screen, 'do this this week' guide endings, honest errors and empty states, labeled samples, no promises, translation-ready (Spanish, Haitian Creole later). Use for any user-facing text."
when_to_use: "Led by writer; shared with ux-designer-apple-hig, content-curator, compliance-guardian. Roster skill S22."
---

# Plain-language writing and microcopy

## Voice
Warm, direct, a peer who has been there. Each one teach one. Never salesy, never shaming. Tagline: *"Nobody handed you the map. We're handing it down."*

## Rules
- **Grade 6–8 reading level.** Short sentences (aim for ≤20 words). Everyday words ("money you don't pay back", not "non-dilutive capital", or define the term once).
- **One action per screen.** Buttons are verbs that say what happens ("Save to Shortlist", not "Submit").
- **Guides** follow this shape: what it is → why it matters → steps → **"Do this this week:"** with one concrete task.
- **Errors** say what happened, why if useful, and how to fix it. No blame, no codes.
- **Empty states** teach the next step ("No matches yet. Finish your profile to see grants in Broward.").
- **Numbers and claims:** no "guaranteed", "first", "only" or "#1"; no implied funding. Label samples "Sample". Fanm Fund copy includes "not tax-deductible".
- **Inclusive:** address the reader as "you", avoid idioms that don't translate, and spell out acronyms (CDFI = community lender) on first use.

## Translation-ready
Keep all strings in message files (`src/i18n/en.json`). Don't build sentences by concatenation; use ICU plurals. Leave about 30% room for longer translations. Spanish and Haitian Creole come later, once decided, and Wren checks the translated layouts.

## Templates
- **Monday Matches subject:** "Your Monday Matches: 3 new ways to fund {business}". It must be accurate; no clickbait.
- **Scorecard result:** "You scored {score}/100. You're at the {stage} stage. Fix these 3 things first: …"
