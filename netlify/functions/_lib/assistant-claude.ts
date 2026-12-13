// Typed Claude streaming client for the funding assistant.
// One model, adaptive thinking, low effort, a timeout under Netlify's 60 s, server-side
// fallbacks. SDK retries are limited to one so worst-case time stays near the limit.
// Sources: knowledge/api-integration-expert/docs/claude-api-errors-and-retries.md
import Anthropic from "@anthropic-ai/sdk";

export const MODEL = "claude-opus-5-5";
export const MAX_TOKENS = 2048;
export const REQUEST_TIMEOUT_MS = 45_000;
export const FALLBACK_BETA = "server-side-fallback-2026-07-01";

export type FinalInfo = {
  stopReason: string | null;
  usage: { inputTokens: number; outputTokens: number; cacheReadTokens: number; cacheWriteTokens: number };
  /** True if a fallback model served any part of the answer (priced higher). */
  fallbackUsed: boolean;
  requestId: string | null;
};

export interface ClaudeStream {
  /** Text deltas only. Thinking and other blocks are never forwarded. */
  text: AsyncIterable<string>;
  /** Call after `text` is exhausted. */
  final(): Promise<FinalInfo>;
  abort(): void;
  /** Token counts the stream has reported so far (for an aborted call). Fields are absent if not seen. */
  partialUsage?(): { inputTokens?: number; outputTokens?: number };
}

export interface ClaudeClient {
  stream(input: { system: string; user: string }, signal: AbortSignal): ClaudeStream;
}

export function createClaudeClient(opts: { apiKey: string; fetch?: typeof fetch }): ClaudeClient {
  const client = new Anthropic({
    apiKey: opts.apiKey,
    fetch: opts.fetch,
    timeout: REQUEST_TIMEOUT_MS,
    logLevel: "warn", // overrides ANTHROPIC_LOG: debug logging would write founders' questions to the logs
    maxRetries: 1,
  });
  return {
    stream({ system, user }, signal) {
      const s = client.beta.messages.stream(
        {
          model: MODEL,
          max_tokens: MAX_TOKENS,
          thinking: { type: "adaptive" },
          output_config: { effort: "low" },
          betas: [FALLBACK_BETA],
          fallbacks: "default",
          system,
          messages: [{ role: "user", content: user }],
        },
        { signal },
      );
      const partial: { inputTokens?: number; outputTokens?: number } = {};
      async function* text(): AsyncGenerator<string> {
        for await (const ev of s) {
          if (ev.type === "message_start") partial.inputTokens = ev.message.usage.input_tokens;
          if (ev.type === "message_delta" && typeof ev.usage.output_tokens === "number") partial.outputTokens = ev.usage.output_tokens;
          if (ev.type === "content_block_delta" && ev.delta.type === "text_delta") yield ev.delta.text;
        }
      }
      return {
        text: text(),
        async final() {
          const m = await s.finalMessage();
          return {
            stopReason: m.stop_reason,
            usage: {
              inputTokens: m.usage.input_tokens,
              outputTokens: m.usage.output_tokens,
              cacheReadTokens: m.usage.cache_read_input_tokens ?? 0,
              cacheWriteTokens: m.usage.cache_creation_input_tokens ?? 0,
            },
            fallbackUsed: m.model !== MODEL || (m.usage.iterations ?? []).some((e) => e.type === "fallback_message"),
            requestId: s.request_id ?? null,
          };
        },
        abort: () => s.abort(),
        partialUsage: () => ({ ...partial }),
      };
    },
  };
}
