// netlify/functions/console-chat.mts (core). Auth, CSRF and rate limits run before this (see security-expert examples).
import Anthropic from "@anthropic-ai/sdk";

export const MODEL_IDS: Record<string, string> = {
  opus: "claude-opus-5-5", sonnet: "claude-sonnet-5-5", haiku: "claude-haiku-5-5", inherit: "claude-opus-5-5",
};

export function modelFromFrontmatter(md: string): string {
  const fm = md.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? "";
  const m = fm.match(/^model:\s*([\w.-]+)\s*$/m)?.[1] ?? "inherit";
  return MODEL_IDS[m] ?? (m.startsWith("claude-") ? m : MODEL_IDS.inherit);
}

export function systemFromAgentFile(md: string): string {
  return md.replace(/^---\n[\s\S]*?\n---\n?/, "").trim();
}

type Msg = { role: "user" | "assistant"; content: string };

export async function streamChat(client: Anthropic, agentMd: string, messages: Msg[], signal?: AbortSignal): Promise<Response> {
  const enc = new TextEncoder();
  const send = (c: ReadableStreamDefaultController, event: string, data: unknown) =>
    c.enqueue(enc.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));

  const body = new ReadableStream({
    async start(c) {
      try {
        const stream = client.beta.messages.stream({
          model: modelFromFrontmatter(agentMd),
          max_tokens: 4096,                      // keeps us well inside Netlify's 60 s streaming limit
          system: systemFromAgentFile(agentMd),
          messages,
          thinking: { type: "adaptive" },
          output_config: { effort: "low" },
          betas: ["server-side-fallback-2026-07-01"],
          fallbacks: "default",
        } as any, { signal });
        stream.on("text", (t: string) => send(c, "delta", { text: t }));
        const final = await stream.finalMessage();
        send(c, "done", { stop_reason: final.stop_reason, usage: final.usage });
      } catch (err) {
        // Never forward upstream error bodies to the browser.
        const code = err instanceof Anthropic.RateLimitError ? "busy" : "upstream_error";
        send(c, "error", { code, message: "The agent couldn't answer right now. Try again in a minute." });
      } finally {
        c.close();
      }
    },
  });
  return new Response(body, { headers: { "content-type": "text/event-stream", "cache-control": "no-store" } });
}
