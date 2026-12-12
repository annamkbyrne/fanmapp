# AI quality evaluator's examples

| File | What it shows |
|---|---|
| `matcher-golden.json` | A small golden set: real-shaped listings, cases including edge cases (out-of-area, nonprofit), and counterfactual term pairs |
| `eval-harness.mts` + test | A code-graded eval (precision and recall per case), a **counterfactual fairness check** (swap only identity words; matches must not change), gates (95% precision, 85% recall, 0 fairness differences) and **no regression against the baseline** |

Run: `cd knowledge && node --test ai-quality-evaluator/examples/eval-harness.test.mts`

The tests show that the harness **catches** a biased matcher and a sloppy one, not only that it passes a good one. CI never calls real Claude; the Matcher's model calls are mocked with recorded outputs.
