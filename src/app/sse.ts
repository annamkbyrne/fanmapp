// Incremental text/event-stream parser for fetch() bodies (WHATWG HTML section 9.2.6).
// Handles chunks that split anywhere (bytes, lines, CRLF), LF/CRLF/CR, comments and multi-line data.
// Pattern from knowledge/frontend-builder/examples/sse-parser.mts.

export type SSEEvent = { event: string; data: string };

export type SSEParser = {
  push(chunk: Uint8Array | string): void;
  end(): void;
};

export function createSSEParser(onEvent: (e: SSEEvent) => void): SSEParser {
  const decoder = new TextDecoder();
  let buf = "";
  let data: string[] = [];
  let event = "";

  const dispatch = () => {
    if (data.length) onEvent({ event: event || "message", data: data.join("\n") });
    data = [];
    event = "";
  };

  const line = (l: string) => {
    if (l === "") return dispatch();
    if (l.startsWith(":")) return; // comment or keep-alive
    const i = l.indexOf(":");
    const field = i === -1 ? l : l.slice(0, i);
    let value = i === -1 ? "" : l.slice(i + 1);
    if (value.startsWith(" ")) value = value.slice(1);
    if (field === "data") data.push(value);
    else if (field === "event") event = value;
  };

  return {
    push(chunk) {
      buf += typeof chunk === "string" ? chunk : decoder.decode(chunk, { stream: true });
      const re = /\r\n|\r|\n/g;
      let start = 0;
      let m: RegExpExecArray | null;
      while ((m = re.exec(buf))) {
        // A "\r" at the very end might be the first half of "\r\n". Wait for more bytes.
        if (m[0] === "\r" && m.index === buf.length - 1) break;
        line(buf.slice(start, m.index));
        start = m.index + m[0].length;
      }
      buf = buf.slice(start);
    },
    end() {
      // A final lone "\r" is a real line end. Anything else incomplete is discarded (per the spec).
      if (buf.endsWith("\r")) line(buf.slice(0, -1));
      buf = "";
      data = [];
      event = "";
    },
  };
}

/** Reads a fetch Response body as SSE until it closes or `signal` aborts. */
export async function readSSE(res: Response, onEvent: (e: SSEEvent) => void, signal?: AbortSignal): Promise<void> {
  if (!res.body) return;
  const reader = res.body.getReader();
  const parser = createSSEParser(onEvent);
  const onAbort = () => {
    reader.cancel().catch(() => {});
  };
  signal?.addEventListener("abort", onAbort, { once: true });
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      parser.push(value);
    }
    parser.end();
  } finally {
    signal?.removeEventListener("abort", onAbort);
  }
}
