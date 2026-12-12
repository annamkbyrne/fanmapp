# Cucumber: Gherkin reference (for acceptance criteria)

Source: https://cucumber.io/docs/gherkin/reference/ (retrieved 2026-12-12)

## Structure
- Every non-blank line starts with a **keyword**: `Feature`, `Rule` (since Gherkin 6), `Example`/`Scenario`, `Given`, `When`, `Then`, `And`, `But`, `Background`, `Scenario Outline`/`Scenario Template`, `Examples`/`Scenarios`. The exceptions are free-form descriptions under Feature, Rule, Scenario, Background and Outline.
- **`Rule`** represents **one business rule** and groups the scenarios that illustrate it.
- **`Example`/`Scenario`:** a concrete example of a rule. **3–5 steps are recommended.** Too many steps lose expressive power. Each example is also a test.
- **`Background`:** `Given` steps shared by every scenario in the feature or rule (incidental context).
- **`Scenario Outline` + `Examples`:** one template run once per row of a table (`<placeholders>`).

## Steps
- **Given** puts the system in a **known state** (preconditions, usually in the past). **Avoid user interaction in Givens.**
- **When** is an event or action (a person or another system).
- **Then** is an **expected, observable outcome**, something that comes *out* of the system (the UI, a message, a report). Don't check a database record in a Then ("resist that temptation!").
- Use **And** and **But** for the 2nd and later steps of the same type.

## FANM practice
- Each story has a `Rule` per business rule from the PRD, with exact numbers (prices, quotas, caps).
- Thens describe what the founder sees or receives.
- `.feature` files are validated by `examples/validate-features.mts` (the official `@cucumber/gherkin` parser plus our lint rules).
