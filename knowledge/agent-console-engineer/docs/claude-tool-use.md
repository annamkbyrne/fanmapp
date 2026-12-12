# Claude tool use (for the console's propose_change flow)

Sources (retrieved 2026-12-12):
- https://platform.claude.com/docs/en/agents-and-tools/tool-use/overview
- https://platform.claude.com/docs/en/agents-and-tools/tool-use/implement-tool-use
- https://platform.claude.com/docs/en/build-with-claude/structured-outputs (strict tools)

## Defining a tool
```ts
{
  name: "propose_change",
  description: "Propose file edits for human review. Nothing is committed until a person clicks Approve.",
  strict: true,                       // input is guaranteed to match the schema
  input_schema: {
    type: "object",
    additionalProperties: false,
    required: ["summary", "edits"],
    properties: {
      summary: { type: "string" },
      edits: { type: "array", items: { type: "object", additionalProperties: false,
        required: ["path", "content"], properties: { path: { type: "string" }, content: { type: "string" } } } },
    },
  },
}
```

## The loop
1. Send `tools` and `messages`. If `stop_reason === "tool_use"`, read each `tool_use` block (`id`, `name`, `input`).
2. Run the tool **on the server**, then append the assistant message as-is, plus a user message with one `tool_result` per call: `{ type: "tool_result", tool_use_id, content, is_error? }`.
3. Repeat until `end_turn`. **Cap iterations** (FANM: 25). Report tool failures with `is_error: true`; never drop them.

## Rules that keep the console safe
- `tool_choice` stays `auto`. Forced choice returns 400 on Opus 5.5 and Sonnet 5.5, so steer from the system prompt.
- **Re-validate every input with zod on the server, even with `strict: true`.** Then apply the path allow-list. The model's input is untrusted data.
- Keep `tools` and `system` byte-stable across requests so prompt caching works.
- `propose_change` only *stores* a proposal. The commit happens in `console-approve`, which only a human click triggers.
