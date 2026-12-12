// A small, typed Claude wrapper for Netlify Functions.
// - One place for model, timeouts and retries.
// - Maps upstream failures to four app codes; never leaks upstream bodies or keys.
// Sources: knowledge/api-integration-expert/docs/claude-api-errors-and-retries.md
import Anthropic from "@anthropic-ai/sdk";

export type AppErrorCode = "busy" | "bad_input" | "unavailable" | "declined";
export type AskResult =
  | { ok: true; text: string; requestId: string | null }
  | { ok: false; code: AppErrorCode; requestId: string | null };

export function makeClient(opts: { apiKey: string; fetch?: typeof fetch; maxRetries?: number }) {
  return new Anthropic({
    apiKey: opts.apiKey,
    fetch: opts.fetch,
    maxRetries: opts.maxRetries ?? 2, // SDK retries 408/409/429/5xx; no extra loop of our own
    timeout: 50_000, // below Netlify's 60 s sync limit so we can still answer cleanly
  });
}

export function codeForStatus(status: number | undefined): AppErrorCode {
  if (status === 400 || status === 413) return "bad_input";
  if (status === 401 || status === 402 || status === 403 || status === 404) return "unavailable";
  return "busy"; // 429, 5xx, 529, timeouts, connection errors
}

export async function ask(client: Anthropic, system: string, question: string, log = console): Promise<AskResult> {
  try {
    const msg = await client.messages.create({
      model: "claude-opus-5-5",
      max_tokens: 1024,
      thinking: { type: "adaptive" },
      output_config: { effort: "low" },
      system,
      messages: [{ role: "user", content: question }],
    } as Anthropic.MessageCreateParamsNonStreaming);
    const requestId = (msg as { _request_id?: string | null })._request_id ?? null;
    if (msg.stop_reason === "refusal") return { ok: false, code: "declined", requestId };
    const text = msg.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("");
    return { ok: true, text, requestId };
  } catch (err) {
    if (err instanceof Anthropic.APIError) {
      const code = codeForStatus(err.status);
      // Log status, type and request id only: never the prompt, member data or key.
      log.error(JSON.stringify({ at: "claude", status: err.status ?? null, code, requestId: err.requestID ?? null }));
      if (code === "unavailable") log.error(JSON.stringify({ alert: "claude-config" }));
      return { ok: false, code, requestId: err.requestID ?? null };
    }
    throw err; // programming error: let it surface
  }
}
