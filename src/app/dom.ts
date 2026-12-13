// Small DOM helpers. Everything is built with createElement and textContent, never innerHTML.
export type Child = Node | string | number | null | undefined | false;
export type AttrValue = string | number | boolean | null | undefined | ((e: Event) => void);
export type Attrs = Record<string, AttrValue>;

export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs?: Attrs | null,
  ...children: (Child | Child[])[]
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs ?? {})) {
    if (v === null || v === undefined || v === false) continue;
    if (typeof v === "function") {
      if (k.startsWith("on")) el.addEventListener(k.slice(2).toLowerCase(), v); // addEventListener, never inline handlers
    } else if (k === "class") el.className = String(v);
    else el.setAttribute(k, v === true ? "" : String(v));
  }
  append(el, children);
  return el;
}

export function append(parent: Node, children: (Child | Child[])[]): void {
  for (const c of children.flat()) {
    if (c === null || c === undefined || c === false) continue;
    parent.appendChild(typeof c === "object" ? c : document.createTextNode(String(c)));
  }
}

export function clear(el: Element): void {
  el.replaceChildren();
}

let uid = 0;
export function nextId(prefix: string): string {
  uid += 1;
  return `${prefix}-${uid}`;
}

// ---- icons: open outline paths (24px grid, 1.75 stroke), drawn with SVG DOM calls ----
const ICONS: Record<string, string[]> = {
  home: ["M3 10.5 12 3l9 7.5V21H3z", "M9 21v-6h6v6"],
  funding: ["M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18z", "M14.5 9.5c-.5-1-1.5-1.5-2.5-1.5-1.4 0-2.5.8-2.5 2s1 1.7 2.5 2 2.5.8 2.5 2-1.1 2-2.5 2c-1 0-2-.5-2.5-1.5", "M12 6v2", "M12 16v2"],
  plans: ["M3 12V3h9l9 9-9 9z", "M7.5 7.5h.01"],
  learn: ["M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2z", "M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z"],
  me: ["M20 21v-1a5 5 0 0 0-5-5H9a5 5 0 0 0-5 5v1", "M12 3a4 4 0 1 0 0 8 4 4 0 1 0 0-8z"],
  agents: ["M4 9h16v11H4z", "M12 9V5", "M12 3h.01", "M9 14h.01", "M15 14h.01", "M9.5 17.5h5", "M2 13v3", "M22 13v3"],
  "check-circle": ["M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18z", "m8.5 12.5 2.5 2.5 4.5-5"],
  info: ["M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18z", "M12 11v5", "M12 8h.01"],
  clock: ["M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18z", "M12 7v5l3 2"],
  "chevron-left": ["m15 5-7 7 7 7"],
  "chevron-right": ["m9 5 7 7-7 7"],
  "chevron-down": ["m6 9 6 6 6-6"],
  "arrow-up": ["M12 19V5", "m5 12 7-7 7 7"],
  "arrow-down": ["M12 5v14", "m19 12-7 7-7-7"],
  trash: ["M4 7h16", "M10 11v6", "M14 11v6", "m6 7 1 13h10l1-13", "M9 7V4h6v3"],
  lock: ["M5 11h14v10H5z", "M8 11V7a4 4 0 0 1 8 0v4"],
  share: ["M12 15V3", "m8 7 4-4 4 4", "M6 11H5v10h14V11h-1"],
  external: ["M14 4h6v6", "M10 14 20 4", "M18 14v6H4V6h6"],
  check: ["m5 12 5 5 9-10"],
  bookmark: ["M6 3h12v18l-6-4-6 4z"],
  edit: ["M4 20h4L19 9l-4-4L4 16z"],
  send: ["m3 11 18-8-8 18-2-8z"],
  "x-circle": ["M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18z", "m9 9 6 6", "m15 9-6 6"],
};

const SVG_NS = "http://www.w3.org/2000/svg";

/** A decorative icon by default (aria-hidden). Pass a label to make it an image with a name. */
export function icon(name: keyof typeof ICONS | string, label?: string): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("class", "icon");
  svg.setAttribute("fill", "none");
  svg.setAttribute("stroke", "currentColor");
  svg.setAttribute("stroke-width", "1.75");
  svg.setAttribute("stroke-linecap", "round");
  svg.setAttribute("stroke-linejoin", "round");
  svg.setAttribute("focusable", "false");
  if (label) {
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", label);
  } else svg.setAttribute("aria-hidden", "true");
  for (const d of ICONS[name] ?? []) {
    const p = document.createElementNS(SVG_NS, "path");
    p.setAttribute("d", d);
    svg.appendChild(p);
  }
  return svg;
}
