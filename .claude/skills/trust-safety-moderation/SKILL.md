---
name: trust-safety-moderation
description: "Design and run FANM community safety: member vetting, moderation queue, report and block, no pitching without permission, private-by-default profiles, messages only after a Giver accepts, moderator tools and playbooks. Use for any community feature."
when_to_use: "Led by trust-and-safety; shared with ux-designer-apple-hig, compliance-guardian, security-expert, frontend-builder, writer. Roster skill S26."
---

# Trust & safety and community moderation

The PRD's promise: vetted members, named moderators, private by default, report and block, no pitching without permission. The community exists so women share instead of compete, and safety is what makes that possible.

## Vetting
- New members confirm their email, county and business basics. Givers also confirm the threshold (3+ years in business or $250K+ revenue) by self-attestation, with a moderator spot-check.
- Profiles are **private by default**. Directory visibility is opt-in, field by field.

## Interaction rules (enforced in code)
- **Ask & Give:** a Builder posts a specific ask, a Giver *claims* it, the Builder *accepts*, and **only then** does a private message thread open.
- **No pitching without permission:** first messages can't contain sales links. A "pitch" requires the other member to opt in.
- Report and block are available on every profile, post and message, one tap away. A block hides both members from each other everywhere.
- Rate-limit new accounts (posts and messages per day) to blunt spam.

## Moderation queue
- Inputs: user reports, automated flags (links, repeated messages, banned terms, scam patterns such as "pay to apply"), and new-member posts during a probation period.
- Each item shows the content, context, reporter, prior history and suggested action.
- Actions: dismiss · warn · remove content · mute 7 days · suspend · ban. Every action records the moderator and a reason in the audit log.
- Named human moderators make the final calls. Automation only flags and never bans.
- SLA: urgent reports (harassment, threats, scams) within 24 hours.

## Policies to write (with writer and compliance-guardian)
Community guidelines in plain language · a reporting how-to · an enforcement ladder · an appeal path · moderator playbooks (harassment, scams, unsolicited pitching, privacy violations).

## Privacy in moderation
Moderators see only what the report needs. Message content is visible to moderators only when it has been reported.
