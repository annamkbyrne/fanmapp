// FANM build: bundle the app, validate listings, build guides, copy data.
// Missing inputs warn and skip; invalid listings JSON fails the build.
import { build } from "esbuild";
import { marked } from "marked";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readFile, readdir, writeFile, copyFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = process.env.FANM_BUILD_ROOT ? resolve(process.env.FANM_BUILD_ROOT) : resolve(dirname(fileURLToPath(import.meta.url)), "..");
const p = (...s) => join(root, ...s);
const warn = (m) => console.warn(`[build] WARN: ${m}`);
const log = (m) => console.log(`[build] ${m}`);

async function bundleApp() {
  await mkdir(p("public/app"), { recursive: true });
  if (existsSync(p("src/app/main.ts"))) {
    await build({
      entryPoints: [p("src/app/main.ts")],
      outfile: p("public/app/main.js"),
      bundle: true, format: "esm", minify: true, sourcemap: true, target: "es2020",
    });
    log("bundled public/app/main.js");
  } else warn("src/app/main.ts not found; skipping JS bundle");
  if (existsSync(p("src/styles/app.css"))) {
    await build({
      entryPoints: [p("src/styles/app.css")],
      outfile: p("public/app/app.css"),
      bundle: true, minify: true, sourcemap: true,
      external: ["/fonts/*"], // self-hosted fonts are served as-is from public/fonts
    });
    log("bundled public/app/app.css");
  } else warn("src/styles/app.css not found; skipping CSS bundle");
}

// Bundle the schema to a temp file so it works on any Node version and resolves zod.
async function loadSchemaModule() {
  const src = p("src/shared/listing-schema.ts");
  if (!existsSync(src)) return null;
  const dir = await mkdtemp(join(tmpdir(), "fanm-schema-"));
  const out = join(dir, "schema.mjs");
  try {
    await build({
      entryPoints: [src], outfile: out, bundle: true, format: "esm",
      platform: "node", target: "node20", logLevel: "silent",
      absWorkingDir: root, // resolves node_modules from the repo
    });
    return await import(pathToFileURL(out).href);
  } finally {
    // module is loaded into memory; safe to remove
    await rm(dir, { recursive: true, force: true });
  }
}

function runValidator(mod, data) {
  // Accepts any of the exports the content-curator may provide.
  const fnNames = ["validateListings", "parseListings", "validateListing"];
  for (const n of fnNames) {
    if (typeof mod[n] === "function") {
      const items = n === "validateListing" ? data : data;
      const res = n === "validateListing" ? items.map((x) => mod[n](x)) : mod[n](items);
      return normalize(res);
    }
  }
  for (const n of ["listingsSchema", "ListingsSchema", "listingSchema", "ListingSchema"]) {
    const s = mod[n];
    if (s && typeof s.safeParse === "function") {
      const target = n.toLowerCase().startsWith("listings") ? data : null;
      if (target) return normalize(s.safeParse(target));
      const errs = [];
      data.forEach((x, i) => {
        const r = s.safeParse(x);
        if (!r.success) errs.push(`[${i}] ${r.error.issues.map((z) => `${z.path.join(".")}: ${z.message}`).join("; ")}`);
      });
      return errs;
    }
  }
  return undefined;
}
function normalize(res) {
  if (Array.isArray(res)) {
    if (res.length === 0) return [];
    // array of per-item results or error strings
    return res.flatMap((r) => (typeof r === "string" ? [r] : r && r.success === false ? [String(r.error?.message ?? "invalid")] : r && Array.isArray(r.errors) ? r.errors : []));
  }
  if (res && typeof res === "object") {
    if (res.success === false) return [res.error?.issues ? res.error.issues.map((z) => `${z.path.join(".")}: ${z.message}`).join("; ") : String(res.error?.message ?? "invalid")];
    if (res.ok === false || res.valid === false) return (res.errors ?? ["invalid"]).map(String);
    return [];
  }
  return [];
}

async function listings() {
  const srcPath = p("content/listings/listings.json");
  if (!existsSync(srcPath)) return warn("content/listings/listings.json not found; skipping listings");
  const raw = await readFile(srcPath, "utf8");
  let data;
  try { data = JSON.parse(raw); } catch (e) { throw new Error(`listings.json is not valid JSON: ${e.message}`); }
  if (!Array.isArray(data)) throw new Error("listings.json must be a JSON array");
  const mod = await loadSchemaModule();
  if (!mod) warn("src/shared/listing-schema.ts not found; listings checked as an array only");
  else {
    const errors = runValidator(mod, data);
    if (errors === undefined) throw new Error("listing-schema.ts exports no recognized validator (validateListings, parseListings, validateListing, listingsSchema, listingSchema)");
    if (errors.length) throw new Error(`listings.json failed validation:\n  ${errors.join("\n  ")}`);
  }
  await mkdir(p("public/data"), { recursive: true });
  await copyFile(srcPath, p("public/data/listings.json"));
  log(`validated and copied ${data.length} listings`);
}

// Security: no raw HTML, and links/images must be https: or relative paths.
function checkGuide(file, body) {
  const bad = [];
  const okUrl = (u) => {
    const t = (u ?? "").trim();
    if (/^https:\/\//i.test(t)) return true;
    if (t.startsWith("//") || t.startsWith("\\")) return false;
    return !/^[a-z][a-z0-9+.-]*:/i.test(t.replace(/[\u0000-\u0020]/g, "")); // relative: no scheme
  };
  marked.walkTokens(marked.lexer(body), (tok) => {
    if (tok.type === "html") bad.push(`raw HTML: ${tok.raw.trim().slice(0, 40)}`);
    if ((tok.type === "link" || tok.type === "image") && !okUrl(tok.href)) bad.push(`disallowed URL: ${tok.href}`);
  });
  if (bad.length) throw new Error(`${file}: ${bad.join("; ")}`);
}

// Resource topics, in the order the filter chips show them. Labels live in content/microcopy.json (learn.topic.<id>).
const GUIDE_TOPICS = ["funding", "money", "marketing", "legal", "brand", "taxes", "team"];

async function guides() {
  const dir = p("content/guides");
  if (!existsSync(dir)) return warn("content/guides not found; skipping guides");
  const files = (await readdir(dir)).filter((f) => f.endsWith(".md")).sort();
  const out = [];
  for (const f of files) {
    let lines = (await readFile(join(dir, f), "utf8")).replace(/\r\n/g, "\n").split("\n");
    // Optional front matter: --- / topic: <id> / ---
    const meta = {};
    if (lines[0]?.trim() === "---") {
      const close = lines.indexOf("---", 1);
      if (close < 0) throw new Error(`${f}: front matter is not closed with ---`);
      for (const l of lines.slice(1, close)) {
        const mm = /^([a-zA-Z]+):\s*(.+)$/.exec(l.trim());
        if (mm) meta[mm[1]] = mm[2].trim();
      }
      lines = lines.slice(close + 1);
    }
    const topic = meta.topic ?? "funding";
    if (!GUIDE_TOPICS.includes(topic)) throw new Error(`${f}: unknown topic "${topic}" (use one of ${GUIDE_TOPICS.join(", ")})`);
    const first = lines.findIndex((l) => l.startsWith("# "));
    if (first < 0) throw new Error(`${f}: missing "# Title" line`);
    const title = lines[first].slice(2).trim();
    let i = first + 1;
    while (i < lines.length && lines[i].trim() === "") i++;
    const m = /^_(.+)_$/.exec((lines[i] ?? "").trim());
    let summary = "";
    if (m) { summary = m[1].trim(); i++; } else warn(`${f}: no _summary_ line after the title`);
    const body = lines.slice(i).join("\n").trim();
    checkGuide(f, body);
    const words = body.split(/\s+/).filter(Boolean).length;
    const minutes = Math.max(1, Math.round(words / 200));
    out.push({ slug: f.replace(/\.md$/, ""), title, summary, topic, minutes, html: await marked.parse(body) });
  }
  out.sort((a, b) => (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0));
  await mkdir(p("public/data"), { recursive: true });
  await writeFile(p("public/data/guides.json"), JSON.stringify(out));
  log(`built ${out.length} guides`);
}

// Agent Console roster: public facts from .claude/agents/*.md front matter (name, model, job, skills).
// Only these fields are copied; the agents' instructions (the body) never leave the repo.
async function agents() {
  const dir = p(".claude/agents");
  if (!existsSync(dir)) return warn(".claude/agents not found; skipping the agent roster");
  const files = (await readdir(dir)).filter((f) => f.endsWith(".md")).sort();
  const out = [];
  for (const f of files) {
    const text = (await readFile(join(dir, f), "utf8")).replace(/\r\n/g, "\n");
    const m = /^---\n([\s\S]*?)\n---/.exec(text);
    if (!m) throw new Error(`.claude/agents/${f}: missing front matter`);
    const fm = m[1];
    const field = (k) => {
      const r = new RegExp(`^${k}:\\s*(.+)$`, "m").exec(fm);
      return r ? r[1].trim().replace(/^"(.*)"$/, "$1") : "";
    };
    const id = field("name");
    const desc = field("description");
    const colon = desc.indexOf(":");
    if (!id || colon < 1) throw new Error(`.claude/agents/${f}: needs name and a "Name: ..." description`);
    const job = desc.slice(colon + 1).trim().replace(/\s*Use (proactively |when |for |to |before |on )[\s\S]*$/, "").trim();
    const skillsBlock = /^skills:\s*\n((?:[ \t]+-[^\n]*\n?)*)/m.exec(fm)?.[1] ?? "";
    const skills = [...skillsBlock.matchAll(/^\s+-\s+([a-z0-9-]+)\s*$/gm)].map((x) => x[1]);
    out.push({ id, name: desc.slice(0, colon).trim(), model: field("model") || "inherit", job, skills });
  }
  await mkdir(p("public/data"), { recursive: true });
  await writeFile(p("public/data/agents.json"), JSON.stringify(out));
  log(`built roster of ${out.length} agents`);
}

async function microcopy() {
  const src = p("content/microcopy.json");
  if (!existsSync(src)) return warn("content/microcopy.json not found; skipping");
  JSON.parse(await readFile(src, "utf8"));
  await mkdir(p("public/data"), { recursive: true });
  await copyFile(src, p("public/data/microcopy.json"));
  log("copied microcopy.json");
}

// Stamp the service worker VERSION per deploy (only on Netlify or when FANM_STAMP_SW=1).
async function stampSw() {
  if (process.env.NETLIFY !== "true" && process.env.FANM_STAMP_SW !== "1") return;
  const f = p("public/sw.js");
  if (!existsSync(f)) throw new Error("SW stamping requested but public/sw.js not found");
  const src = await readFile(f, "utf8");
  const placeholder = '"__BUILD_ID__"';
  if (!src.includes(placeholder)) throw new Error('SW stamping requested but the placeholder "__BUILD_ID__" was not found in public/sw.js');
  const id = process.env.COMMIT_REF?.slice(0, 12) ?? Date.now().toString(36);
  await writeFile(f, src.split(placeholder).join(JSON.stringify(id)));
  log(`stamped public/sw.js VERSION = ${id}`);
}

try {
  await bundleApp();
  await listings();
  await guides();
  await agents();
  await microcopy();
  await stampSw();
} catch (e) {
  console.error(`[build] FAILED: ${e.message}`);
  process.exit(1);
}
