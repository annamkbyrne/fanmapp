# Orchestrator's examples

| File | What it shows |
|---|---|
| `waves.mts` + test | Plans parallel waves from a dependency graph. Ready tasks run together, file and glob write conflicts are pushed to the next wave, cycles and unknown dependencies are refused, and review gates are collected. |
| `brief-and-handoff.md` | A complete brief (goal, why, allowed files, docs to read, acceptance, gates) and the matching HANDOFF block |

Run: `cd knowledge && node --test orchestrator/examples/waves.test.mts`
