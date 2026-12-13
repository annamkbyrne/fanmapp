// Client side of /api/console/* (Agent Console, demo). No DOM in this file.
// The console can't change itself: src/console/** is on the DENY list (netlify/functions/_lib/console-paths.ts).
import type { SSEEvent } from "../app/sse.ts";

export type AgentInfo = { id: string; name: string; model: string; job: string; skills: string[] };
export type ProposalFile = { path: string; before: string[]; after: string[] };
export type PathCheck = { path: string; ok: boolean; reason: string };
export type Proposal = { summary: string; files: ProposalFile[]; checks: PathCheck[] };

export type ConsoleEvent =
  | { type: "delta"; text: string }
  | { type: "proposal"; proposal: Proposal }
  | { type: "done" }
  | { type: "error"; code: string };

type FetchFn = (input: string, init: RequestInit) => Promise<Response>;

const isStr = (v: unknown): v is string => typeof v === "string";
const isStrArr = (v: unknown): v is string[] => Array.isArray(v) && v.every(isStr);
const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

/** Keeps only well-formed roster entries. The orchestrator goes first: it is where to start. */
export function parseAgents(raw: unknown): AgentInfo[] {
  if (!Array.isArray(raw)) throw new Error("agents must be an array");
  const out = raw
    .filter((a): a is Record<string, unknown> => isObj(a) && isStr(a["id"]) && isStr(a["name"]) && isStr(a["job"]))
    .map((a) => ({
      id: a["id"] as string,
      name: a["name"] as string,
      model: isStr(a["model"]) ? a["model"] : "",
      job: a["job"] as string,
      skills: isStrArr(a["skills"]) ? a["skills"] : [],
    }));
  return out.sort((x, y) => (x.id === "orchestrator" ? -1 : y.id === "orchestrator" ? 1 : x.name.localeCompare(y.name)));
}

let agentsP: Promise<AgentInfo[]> | null = null;
export function getAgents(): Promise<AgentInfo[]> {
  agentsP ??= fetch("/data/agents.json", { headers: { accept: "application/json" } })
    .then((r) => {
      if (!r.ok) throw new Error(`agents ${r.status}`);
      return r.json();
    })
    .then(parseAgents)
    .catch((e: unknown) => {
      agentsP = null;
      throw e;
    });
  return agentsP;
}

function safeJson(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function parseProposal(o: Record<string, unknown>): Proposal | null {
  const files = o["files"];
  const checks = o["checks"];
  if (!isStr(o["summary"]) || !Array.isArray(files) || !Array.isArray(checks)) return null;
  const f = files.filter((x): x is ProposalFile => isObj(x) && isStr(x["path"]) && isStrArr(x["before"]) && isStrArr(x["after"]));
  const c = checks.filter((x): x is PathCheck => isObj(x) && isStr(x["path"]) && typeof x["ok"] === "boolean" && isStr(x["reason"]));
  if (f.length === 0 || c.length !== f.length) return null;
  return { summary: o["summary"], files: f, checks: c };
}

/** One SSE frame to a typed event. Unknown or malformed frames give null (ignored). */
export function parseConsoleEvent(e: SSEEvent): ConsoleEvent | null {
  const body = safeJson(e.data);
  if (!isObj(body)) return null;
  if (e.event === "delta") return isStr(body["text"]) ? { type: "delta", text: body["text"] } : null;
  if (e.event === "proposal") {
    const p = parseProposal(body);
    return p ? { type: "proposal", proposal: p } : null;
  }
  if (e.event === "done") return { type: "done" };
  if (e.event === "error") return { type: "error", code: isStr(body["code"]) ? body["code"] : "unavailable" };
  return null;
}

async function errorCode(res: Response): Promise<string | null> {
  try {
    const b = (await res.json()) as { error?: { code?: unknown } };
    return isStr(b.error?.code) ? b.error.code : null;
  } catch {
    return null;
  }
}

export type StartResult = { ok: true; response: Response } | { ok: false; status: number; code: string | null };

export async function startChat(fetchFn: FetchFn, req: { agent: string; message: string }, signal?: AbortSignal): Promise<StartResult> {
  const res = await fetchFn("/api/console/chat", {
    method: "POST",
    headers: { "content-type": "application/json", accept: "text/event-stream" },
    body: JSON.stringify(req),
    signal,
  });
  if (res.ok && (res.headers.get("content-type") ?? "").includes("text/event-stream")) return { ok: true, response: res };
  if (res.ok) return { ok: false, status: 502, code: "unavailable" };
  return { ok: false, status: res.status, code: await errorCode(res) };
}

export type ApproveResult =
  | { ok: true; committed: boolean; checks: PathCheck[] }
  | { ok: false; status: number; code: string | null; checks: PathCheck[] };

export async function approveProposal(fetchFn: FetchFn, req: { agent: string; paths: string[] }): Promise<ApproveResult> {
  const res = await fetchFn("/api/console/approve", {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify(req),
  });
  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }
  const o = isObj(body) ? body : {};
  const checks = Array.isArray(o["checks"]) ? (o["checks"] as unknown[]).filter((x): x is PathCheck => isObj(x) && isStr(x["path"]) && typeof x["ok"] === "boolean" && isStr(x["reason"])) : [];
  if (res.ok) return { ok: true, committed: o["committed"] === true, checks };
  const err = isObj(o["error"]) ? o["error"] : {};
  return { ok: false, status: res.status, code: isStr(err["code"]) ? err["code"] : null, checks };
}
