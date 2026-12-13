// Server-sent events helpers.
import type { StreamErrorCode } from "./assistant-errors.ts";

export const SSE_HEADERS = {
  "content-type": "text/event-stream",
  "cache-control": "no-store",
  "x-accel-buffering": "no",
};

export type SseEvent =
  | { event: "delta"; data: { text: string } }
  | { event: "done"; data: { remaining: number } }
  | { event: "error"; data: { code: StreamErrorCode; message: string } };

export function encodeSse(e: SseEvent): string {
  return `event: ${e.event}\ndata: ${JSON.stringify(e.data)}\n\n`;
}
