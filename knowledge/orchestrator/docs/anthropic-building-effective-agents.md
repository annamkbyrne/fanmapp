# Anthropic: building effective agents (Schluntz & Zhang, Dec 2024)

Source: https://www.anthropic.com/engineering/building-effective-agents (retrieved 2026-12-12)

## Core advice
- **Find the simplest solution possible, and add complexity only when needed.** Agentic systems trade latency and cost for better task performance.
- **Workflows** (predefined code paths) give predictability for well-defined tasks. **Agents** (the model directs its own process) fit when flexibility and model-driven decisions are needed.

## Patterns
| Pattern | What | When to use |
|---|---|---|
| Prompt chaining | Fixed sequence of steps, with optional checks ("gates") between them | The task splits cleanly into fixed subtasks, trading latency for accuracy |
| Routing | Classify the input, then send it to a specialized handler | Distinct categories that are better handled separately, where classification is accurate |
| Parallelization | **Sectioning** (independent subtasks run in parallel) or **voting** (the same task run several times) | Speed, or several perspectives for higher confidence |
| **Orchestrator-workers** | "A central LLM dynamically breaks down tasks, delegates them to worker LLMs, and synthesizes their results." | Complex tasks where **you can't predict the subtasks** ahead of time (for example, which files need changing) |
| Evaluator-optimizer | One model generates, another evaluates and gives feedback, in a loop | Clear evaluation criteria, where iterating adds measurable value |
| Agents | The model plans and acts in a loop with tools and environment feedback | Open-ended problems with an unpredictable number of steps. Needs guardrails, a sandbox and stopping conditions. |

## Three principles
1. Keep the design **simple**.
2. Be **transparent**: show the planning steps explicitly.
3. Carefully craft the **agent-computer interface** (tool documentation and testing). Invest as much in tools as in human interfaces, and "poka-yoke" tools so mistakes are hard to make.

## FANM mapping
The orchestrator **is** orchestrator-workers plus sectioning. Review gates (security, compliance, AI quality, accessibility, QA) are an evaluator-optimizer loop with humans as the final gate.
