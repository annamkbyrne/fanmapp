// Tiny message formatter for content/microcopy.json.
// Supports exactly two things: {name} placeholders and the ICU plural form
//   {count, plural, one {# thing} other {# things}}   (also =0 style exact matches)
// Nothing else from ICU is supported on purpose. Output is plain text, never HTML.

export type Params = Record<string, string | number>;
export type Messages = Record<string, string>;

const pluralRules = new Intl.PluralRules("en");

/** Index of the "}" that closes the "{" at `open`, or -1 when unbalanced. */
function findClose(s: string, open: number): number {
  let depth = 0;
  for (let i = open; i < s.length; i++) {
    if (s[i] === "{") depth++;
    else if (s[i] === "}") {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

/** Parses `one {# x} other {# y}` into a selector -> body map. */
function parsePluralOptions(src: string): Map<string, string> {
  const options = new Map<string, string>();
  let i = 0;
  while (i < src.length) {
    while (i < src.length && /\s/.test(src[i]!)) i++;
    if (i >= src.length) break;
    const start = i;
    while (i < src.length && !/[\s{]/.test(src[i]!)) i++;
    const selector = src.slice(start, i);
    while (i < src.length && /\s/.test(src[i]!)) i++;
    if (src[i] !== "{") break;
    const close = findClose(src, i);
    if (close === -1) break;
    options.set(selector, src.slice(i + 1, close));
    i = close + 1;
  }
  return options;
}

function formatPlaceholder(inner: string, params: Params): string {
  const comma = inner.indexOf(",");
  if (comma === -1) {
    const name = inner.trim();
    return Object.prototype.hasOwnProperty.call(params, name) ? String(params[name]) : `{${name}}`;
  }
  const name = inner.slice(0, comma).trim();
  const rest = /^\s*plural\s*,([\s\S]*)$/.exec(inner.slice(comma + 1));
  if (!rest) return `{${inner}}`; // an ICU feature we don't support: leave it visible
  const options = parsePluralOptions(rest[1] ?? "");
  const n = Number(params[name]);
  const exact = Number.isFinite(n) ? options.get(`=${n}`) : undefined;
  const category = Number.isFinite(n) ? pluralRules.select(n) : "other";
  const body = exact ?? options.get(category) ?? options.get("other") ?? "";
  return formatMessage(body.split("#").join(String(Number.isFinite(n) ? n : "")), params);
}

export function formatMessage(template: string, params: Params = {}): string {
  let out = "";
  let i = 0;
  while (i < template.length) {
    const ch = template[i]!;
    if (ch !== "{") {
      out += ch;
      i++;
      continue;
    }
    const close = findClose(template, i);
    if (close === -1) {
      out += template.slice(i);
      break;
    }
    out += formatPlaceholder(template.slice(i + 1, close), params);
    i = close + 1;
  }
  return out;
}

export type Translate = (key: string, params?: Params) => string;

/** A translate function over a flat key map. A missing key returns the key itself, so gaps are easy to spot. */
export function createT(messages: Messages): Translate {
  return (key, params) => {
    const template = Object.prototype.hasOwnProperty.call(messages, key) ? messages[key]! : undefined;
    return template === undefined ? key : formatMessage(template, params ?? {});
  };
}

// ---- app-wide instance (set once at startup) ----
let current: Translate = (key) => key;
let currentMessages: Messages = {};

export function setMessages(messages: Messages): void {
  currentMessages = messages;
  current = createT(messages);
}

export function hasKey(key: string): boolean {
  return Object.prototype.hasOwnProperty.call(currentMessages, key);
}

export const t: Translate = (key, params) => current(key, params);
