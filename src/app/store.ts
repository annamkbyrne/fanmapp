// Device-only data (ADR 1). All reads are validated, so corrupt or hand-edited JSON can never crash the app.
// If storage throws (private mode, full, blocked), the value is kept in memory for this session.
import { DEVICE_ID_KEY, INSTALL_DISMISSED_AT_KEY, PROFILE_KEY, SCORECARD_KEY, SHORTLIST_KEY, VILLAGE_KEY } from "../shared/types.ts";
import { parseVillage } from "./village.ts";
import type { VillageState } from "./village.ts";
import { parseScorecard } from "./scorecard.ts";
import type { SavedScorecard } from "./scorecard.ts";
import type { County, Need, Profile, ShortlistItem, Stage } from "../shared/types.ts";
import { isStage } from "./shortlist.ts";

export type KV = { getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void };

const COUNTIES: readonly County[] = ["miami-dade", "broward", "palm-beach"];
const STAGES_OF_BIZ: readonly Stage[] = ["idea", "started", "growing"];
const NEEDS: readonly Need[] = ["money", "people", "skills"];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function optionalCount(v: unknown): number | undefined {
  return typeof v === "number" && Number.isFinite(v) && v >= 0 ? v : undefined;
}

/** Keeps only the known business fields. Anything else is dropped, so no stray field is ever stored or sent. */
export function parseProfile(raw: unknown): Profile | null {
  if (typeof raw !== "object" || raw === null) return null;
  const o = raw as Record<string, unknown>;
  const county = COUNTIES.find((c) => c === o["county"]);
  const stage = STAGES_OF_BIZ.find((s) => s === o["stage"]);
  if (!county || !stage) return null;
  const profile: Profile = {
    county,
    stage,
    forProfit: typeof o["forProfit"] === "boolean" ? o["forProfit"] : true,
    needs: Array.isArray(o["needs"]) ? NEEDS.filter((n) => (o["needs"] as unknown[]).includes(n)) : [],
  };
  const d = o["district"];
  if (county === "miami-dade" && typeof d === "number" && Number.isInteger(d) && d >= 1 && d <= 13) profile.district = d;
  const years = optionalCount(o["yearsInBusiness"]);
  if (years !== undefined) profile.yearsInBusiness = years;
  const employees = optionalCount(o["employees"]);
  if (employees !== undefined) profile.employees = employees;
  return profile;
}

export function parseShortlist(raw: unknown): ShortlistItem[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: ShortlistItem[] = [];
  for (const x of raw) {
    if (typeof x !== "object" || x === null) continue;
    const o = x as Record<string, unknown>;
    const id = o["listingId"];
    if (typeof id !== "string" || id === "" || seen.has(id) || !isStage(o["stage"])) continue;
    seen.add(id);
    out.push({
      listingId: id,
      stage: o["stage"],
      updatedAt: typeof o["updatedAt"] === "string" ? o["updatedAt"] : new Date(0).toISOString(),
    });
  }
  return out;
}

export type Store = ReturnType<typeof createStore>;

export function createStore(storage: KV | null, uuid: () => string) {
  const memory = new Map<string, unknown>(); // only holds values that could not be written to storage
  const listeners = new Set<() => void>();
  const emit = () => listeners.forEach((cb) => cb());

  function read(key: string): unknown {
    if (memory.has(key)) return memory.get(key);
    try {
      const raw = storage?.getItem(key);
      return raw == null ? undefined : JSON.parse(raw);
    } catch {
      return undefined; // missing, blocked or corrupt: treat as not there
    }
  }
  /** True when the value reached storage. */
  function write(key: string, value: unknown): boolean {
    try {
      if (!storage) throw new Error("no storage");
      storage.setItem(key, JSON.stringify(value));
      memory.delete(key);
      return true;
    } catch {
      memory.set(key, value);
      return false;
    }
  }
  function remove(key: string): void {
    memory.delete(key);
    try {
      storage?.removeItem(key);
    } catch {
      // nothing more we can do
    }
  }

  return {
    readProfile(): Profile | null {
      return parseProfile(read(PROFILE_KEY));
    },
    writeProfile(p: Profile): boolean {
      const clean = parseProfile(p);
      if (!clean) return false;
      const ok = write(PROFILE_KEY, clean);
      emit();
      return ok;
    },
    readShortlist(): ShortlistItem[] {
      return parseShortlist(read(SHORTLIST_KEY));
    },
    writeShortlist(items: ShortlistItem[]): boolean {
      const ok = write(SHORTLIST_KEY, parseShortlist(items));
      emit();
      return ok;
    },
    /** Created on first use. Used only for the assistant's monthly count. */
    getDeviceId(): string {
      const existing = read(DEVICE_ID_KEY);
      if (typeof existing === "string" && UUID.test(existing)) return existing;
      const id = uuid();
      write(DEVICE_ID_KEY, id);
      return id;
    },
    readScorecard(): SavedScorecard | null {
      return parseScorecard(read(SCORECARD_KEY));
    },
    writeScorecard(sc: SavedScorecard): boolean {
      const clean = parseScorecard(sc);
      if (!clean) return false;
      const ok = write(SCORECARD_KEY, clean);
      if (ok) emit();
      return ok;
    },
    readVillage(): VillageState {
      return parseVillage(read(VILLAGE_KEY));
    },
    writeVillage(v: VillageState): boolean {
      const ok = write(VILLAGE_KEY, parseVillage(v));
      emit();
      return ok;
    },
    hasAnyData(): boolean {
      return this.readProfile() !== null || this.readShortlist().length > 0 || this.readScorecard() !== null || this.readVillage().intros.length > 0 || this.readVillage().pods.length > 0;
    },
    /** "Delete my data on this phone". The device ID stays so the free monthly count can't be reset (OQ5). */
    clearMyData(): void {
      remove(PROFILE_KEY);
      remove(SHORTLIST_KEY);
      remove(SCORECARD_KEY);
      remove(VILLAGE_KEY);
      remove(INSTALL_DISMISSED_AT_KEY);
      emit();
    },
    onChange(cb: () => void): () => void {
      listeners.add(cb);
      return () => {
        listeners.delete(cb);
      };
    },
  };
}
