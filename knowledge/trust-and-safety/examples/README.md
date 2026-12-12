# Trust and safety examples

| File | What it shows |
|---|---|
| `moderation.mts` + test | A DM gate (only after a Giver accepts; blocks win silently; pending members can't message) and a moderation case state machine that enforces the Santa Clara Principles: automation may only open cases, actions cite a specific rule, notices say how the item was detected and how to appeal, appeals are reviewed by a **different** human with reasoning, and reporters see outcomes |

Run: `cd knowledge && node --test trust-and-safety/examples/moderation.test.mts`
