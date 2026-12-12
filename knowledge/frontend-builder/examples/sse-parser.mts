// Incremental text/event-stream parser for fetch() bodies (WHATWG HTML §9.2.6).
// Handles arbitrary chunk boundaries (bytes and lines), CRLF/LF/CR, comments, multi-line data.
export type SSEEvent = { event: string; data: string; id?: string };

export function createSSEParser(onEvent: (e: SSEEvent) => void) {
  const decoder = new TextDecoder();
  let buf = "", data: string[] = [], event = "", id: string | undefined, pendingCR = false;
  const dispatch = () => {
    if (data.length) onEvent({ event: event || "message", data: data.join("\n"), ...(id !== undefined ? { id } : {}) });
    data = []; event = "";
  };
  const line = (l: string) => {
    if (l === "") return dispatch();
    if (l.startsWith(":")) return; // comment / keep-alive
    const i = l.indexOf(":");
    const field = i === -1 ? l : l.slice(0, i);
    let value = i === -1 ? "" : l.slice(i + 1);
    if (value.startsWith(" ")) value = value.slice(1);
    if (field === "data") data.push(value);
    else if (field === "event") event = value;
    else if (field === "id" && !value.includes("\0")) id = value;
  };
  return {
    push(chunk: Uint8Array | string) {
      buf += typeof chunk === "string" ? chunk : decoder.decode(chunk, { stream: true });
      if (pendingCR && buf.startsWith("\n")) buf = buf.slice(1); // CRLF split across chunks
      pendingCR = false;
      let m: RegExpExecArray | null;
      const re = /\r\n|\r|\n/g;
      let start = 0;
      while ((m = re.exec(buf))) {
        if (m[0] === "\r" && m.index === buf.length - 1) { pendingCR = true; }
        line(buf.slice(start, m.index));
        start = m.index + m[0].length;
      }
      buf = buf.slice(start);
    },
    end() { buf = ""; data = []; event = ""; }, // incomplete trailing event is discarded (spec)
  };
}

/** Reads a fetch Response body as SSE. */
export async function readSSE(res: Response, onEvent: (e: SSEEvent) => void, signal?: AbortSignal) {
  const reader = res.body!.getReader();
  const p = createSSEParser(onEvent);
  signal?.addEventListener("abort", () => reader.cancel(), { once: true });
  for (;;) {
    const { done, value } = await reader.read();
    if (done) return p.end();
    p.push(value);
  }
}
