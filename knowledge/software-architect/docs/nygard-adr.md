# Architecture Decision Records (Michael Nygard, 2011)

Source: https://www.cognitect.com/blog/2011/11/15/documenting-architecture-decisions (retrieved 2026-12-12)

## Format
Keep it short: **one or two pages**, written "as if it is a conversation with a future developer".
- **Title:** a short noun phrase, numbered ("ADR 1: Deployment on Ruby on Rails 3.0.10").
- **Context:** the forces at play (technical, political, social, project-local), often in tension. Value-neutral facts.
- **Decision:** our response, in full sentences and active voice: "We will …"
- **Status:** "proposed" until stakeholders agree, then "accepted". Later it can become "deprecated" or "superseded" (with a link to its replacement).
- **Consequences:** the resulting context after the decision, listing **all** consequences (positive, negative and neutral).

## Practices
- Number ADRs sequentially and monotonically. **Numbers are never reused.**
- When a decision is reversed, **keep the old ADR** and mark it superseded. It still matters that it *was* the decision.
- The consequences of one ADR often become the context for later ones.

## FANM practice
ADRs live in `docs/adr/NNNN-title.md`. software-architect writes them, and the project lead accepts them. See `examples/adr-0003-blobs-vs-database.md`.
