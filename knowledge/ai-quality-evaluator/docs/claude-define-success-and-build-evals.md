# Claude docs: define success criteria and build evaluations

Source: https://platform.claude.com/docs/en/test-and-evaluate/develop-tests (retrieved 2026-12-12)

## Success criteria
Good criteria are **Specific** ("accurate sentiment classification", not "good performance"), **Measurable** (quantitative metrics, or well-defined qualitative scales applied consistently), **Achievable** and **Relevant**.
- Example of a good criterion: "F1 of at least 0.85 on a held-out test set of 10,000 diverse posts, a 5% improvement over the current baseline."
- Common dimensions: task fidelity (including edge cases), consistency, relevance and coherence, tone and style, **privacy preservation**, context use, latency and price.

## Eval design principles
1. **Be task-specific.** Mirror the real distribution of tasks, and **include edge cases**: irrelevant or nonexistent input, overly long input, poor or harmful user input, and ambiguous cases where even humans would disagree.
2. **Automate when possible:** multiple choice, string match, code-graded or LLM-graded.
3. **Prioritize volume over quality:** "More questions with slightly lower signal automated grading is better than fewer questions with high-quality human hand-graded evals."

## Grading methods (choose the fastest, most reliable and most scalable)
1. **Code-based:** exact match or string match. It's the fastest, most reliable and most scalable, but lacks nuance.
2. **Human:** the most flexible, but slow and expensive. Avoid it if possible.
3. **LLM-based:** fast, flexible and scalable for complex judgment. **Test its reliability first, then scale.**

## Tips for LLM graders
- Give **detailed, clear rubrics** (for example "must mention X in the first sentence, otherwise incorrect").
- Make the output **empirical or specific**: only "correct" or "incorrect", or a 1–5 score.
- **Encourage reasoning:** use a grader with **thinking on** so it reasons before it scores.

## Example metrics from the page
Exact-match accuracy, F1, cosine similarity of embeddings (consistency), ROUGE-L (summaries), and the percentage of edge cases handled.
