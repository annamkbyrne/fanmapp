# Writer's examples

| File | What it shows |
|---|---|
| `microcopy.md` | Before and after for buttons, errors, empty states, a guide ending and a labeled sample, each tied to a rule |
| `readability.mts` + test | A runnable Flesch-Kincaid grade check (and a CLI that fails above grade 8). The tests use digital.gov's own active and passive examples. |

Run: `cd knowledge && node --test writer/examples/readability.test.mts` · Check a file: `node writer/examples/readability.mts path/to/guide.md`

**Lesson found while testing:** Flesch-Kincaid scores digital.gov's active and passive examples the same (11.5), because it measures length, not voice. Use the grade as a gate. Check voice, hidden verbs and tone by reading. The syllable counter is a heuristic.
