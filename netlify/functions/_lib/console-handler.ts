// Core of /api/console/* (the Agent Console), with dependencies injected so tests run offline.
// DEMO ONLY until sign-in exists: replies are scripted samples, no Claude call, and Approve never commits.
// A live console needs sign-in first (docs/04-agent-console.md); there is deliberately no live path here.
import { CONSOLE_AGENTS, demoReply, type DemoProposal } from "./console-agents.ts";
import { checkPath, type PathCheck } from "./console-paths.ts";

export const CONSOLE_MAX_BODY_CHARS = 8_000;
export const CONSOLE_MAX_MESSAGE = 1_000;

export type ConsoleDeps = {
  getEnv: () => { disabled: string | undefined; allowedOrigins: string[] };
  /** Pause between demo chunks. Tests pass 0. */
  delayMs?: number;
};

const SSE_HEADERS = {
  "content-type": "text/event-stream; charset=utf-8",
  "cache-control": "no-store",
  "x-content-type-options": "nosniff",
  "x-accel-buffering": "no",
};
const JSON_HEADERS = { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" };

function json(status: number, body: unknown, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), { status, headers: { ...JSON_HEADERS, ...extra } });
}
const err = (status: number, code: string, message: string, extra?: Record<string, string>) => json(status, { error: { code, message } }, extra);

const norm = (o: string) => o.trim().replace(/\/+$/, "").toLowerCase();
function crossSiteOk(req: Request, allowed: string[]): boolean {
  const ct = (req.headers.get("content-type") ?? "").split(";")[0]!.trim().toLowerCase();
  if (ct !== "application/json") return false;
  const sfs = req.headers.get("sec-fetch-site");
  if (sfs !== null) return sfs === "same-origin";
  const origin = req.headers.get("origin");
  if (origin !== null) return allowed.map(norm).includes(norm(origin));
  return true;
}
const isOn = (v: string | undefined) => ["1", "true"].includes((v ?? "").trim().toLowerCase());

async function readJson(req: Request): Promise<unknown | Response> {
  const text = await req.text();
  if (text.length > CONSOLE_MAX_BODY_CHARS) return err(413, "too_large", "That request is too big.");
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return err(400, "bad_request", "That request isn't valid.");
  }
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const validAgent = (v: unknown): v is string => typeof v === "string" && Object.hasOwn(CONSOLE_AGENTS, v);

export async function handleConsole(req: Request, deps: ConsoleDeps): Promise<Response> {
  try {
    return await route(req, deps);
  } catch (e) {
    // Metadata only: never the member's message.
    console.error(JSON.stringify({ at: "console", error: e instanceof Error ? e.name : "unknown" }));
    return err(500, "unavailable", "Something went wrong. Try again.");
  }
}

async function route(req: Request, deps: ConsoleDeps): Promise<Response> {
  const env = deps.getEnv();
  const route = new URL(req.url).pathname.replace(/\/+$/, "");
  if (route !== "/api/console/chat" && route !== "/api/console/approve") return err(404, "not_found", "Not found.");
  if (req.method !== "POST") return err(405, "method_not_allowed", "Use POST.", { allow: "POST" });
  if (!crossSiteOk(req, env.allowedOrigins)) return err(403, "forbidden", "That request isn't allowed.");
  if (isOn(env.disabled)) return err(503, "disabled", "The Agent Console is resting right now. Try again later.");

  const body = await readJson(req);
  if (body instanceof Response) return body;
  if (!isRecord(body)) return err(400, "bad_request", "That request isn't valid.");

  return route === "/api/console/chat" ? chat(body, req.signal, deps.delayMs ?? 25) : approve(body);
}

function chat(body: Record<string, unknown>, signal: AbortSignal, delayMs: number): Response {
  const { agent, message } = body;
  if (typeof message !== "string" || message.trim() === "" || message.length > CONSOLE_MAX_MESSAGE) {
    return err(400, "bad_message", `Write a message of 1 to ${CONSOLE_MAX_MESSAGE} characters.`);
  }
  if (!validAgent(agent)) return err(404, "unknown_agent", "We couldn't find that agent.");
  const reply = demoReply(agent, message);
  const enc = new TextEncoder();
  const chunks = reply.text.match(/\S+\s*|\n/g) ?? [reply.text];
  let cancelled = false;
  const send = (c: ReadableStreamDefaultController<Uint8Array>, event: string, data: unknown) =>
    c.enqueue(enc.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));
  const stream = new ReadableStream<Uint8Array>({
    async start(c) {
      send(c, "meta", { mode: "demo", agent });
      for (let i = 0; i < chunks.length; i += 3) {
        if (cancelled || signal.aborted) return;
        send(c, "delta", { text: chunks.slice(i, i + 3).join("") });
        if (delayMs > 0) await new Promise((r) => setTimeout(r, delayMs));
      }
      if (cancelled || signal.aborted) return;
      if (reply.proposal) send(c, "proposal", withChecks(reply.proposal));
      send(c, "done", { mode: "demo" });
      c.close();
    },
    cancel() {
      cancelled = true;
    },
  });
  return new Response(stream, { status: 200, headers: SSE_HEADERS });
}

/** The proposal plus the server's path verdict for each file, so the UI shows blocked paths before Approve. */
function withChecks(p: DemoProposal) {
  return { ...p, checks: p.files.map((f) => checkPath(f.path)) };
}

function approve(body: Record<string, unknown>): Response {
  const { agent, paths } = body;
  if (!validAgent(agent)) return err(404, "unknown_agent", "We couldn't find that agent.");
  if (!Array.isArray(paths) || paths.length === 0 || paths.length > 20 || !paths.every((p) => typeof p === "string")) {
    return err(400, "bad_paths", "That proposal isn't valid.");
  }
  // Never trust the browser: re-check every path on the server.
  const checks: PathCheck[] = (paths as string[]).map(checkPath);
  const blocked = checks.filter((c) => !c.ok);
  if (blocked.length > 0) {
    return json(422, { mode: "demo", committed: false, checks, error: { code: "path_denied", message: "This change touches files agents may not edit, so Approve is turned off." } });
  }
  return json(200, { mode: "demo", committed: false, checks, message: "Demo approval. Nothing was committed, and the app did not change." });
}
