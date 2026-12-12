# HTML Standard: the `text/event-stream` format (server-sent events)

Source: https://html.spec.whatwg.org/multipage/server-sent-events.html#event-stream-interpretation (retrieved 2026-12-12)

- The stream is UTF-8 text. Lines end with CRLF, LF or CR.
- **A blank line dispatches the event.**
- A line that **starts with `:`** is a comment and is ignored (servers use `: ping` as a keep-alive).
- Each other line is `field: value`, and **one leading space after the colon is removed**. A line without a colon is a field name with an empty value.
  - `event` sets the event type. The default is `message`.
  - `data` appends to the data buffer. **Several `data:` lines are joined with `\n`.**
  - `id` sets the last event ID (it's ignored if it contains NULL).
  - `retry` sets the reconnection time (an integer in ms).
  - Unknown fields are ignored.
- If the data buffer is empty when a blank line arrives, nothing is dispatched.
- At the end of the stream, an incomplete event (no final blank line) is **discarded**.
