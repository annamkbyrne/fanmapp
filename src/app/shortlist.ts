// Pure shortlist operations. Every function returns a new array and never mutates its input.
import type { ShortlistItem, ShortlistStage } from "../shared/types.ts";

export const STAGES: readonly ShortlistStage[] = ["saved", "applying", "submitted", "funded", "declined"];

export function isStage(v: unknown): v is ShortlistStage {
  return typeof v === "string" && (STAGES as readonly string[]).includes(v);
}

export function findItem(list: readonly ShortlistItem[], id: string): ShortlistItem | undefined {
  return list.find((i) => i.listingId === id);
}

/** Adds to the END as "saved". Saving twice changes nothing. */
export function addItem(list: readonly ShortlistItem[], listingId: string, nowIso: string): ShortlistItem[] {
  if (findItem(list, listingId)) return [...list];
  return [...list, { listingId, stage: "saved", updatedAt: nowIso }];
}

export function removeItem(
  list: readonly ShortlistItem[],
  id: string,
): { list: ShortlistItem[]; index: number; item: ShortlistItem } | null {
  const index = list.findIndex((i) => i.listingId === id);
  if (index === -1) return null;
  return { list: list.filter((_, n) => n !== index), index, item: list[index]! };
}

/** Puts an item back (Undo). The index is clamped, and an item already present is not duplicated. */
export function insertAt(list: readonly ShortlistItem[], item: ShortlistItem, index: number): ShortlistItem[] {
  if (findItem(list, item.listingId)) return [...list];
  const at = Math.max(0, Math.min(index, list.length));
  return [...list.slice(0, at), item, ...list.slice(at)];
}

/** Swaps with the neighbour. Null at either end (nothing to do). `to` is the new zero-based position. */
export function moveItem(
  list: readonly ShortlistItem[],
  id: string,
  direction: -1 | 1,
): { list: ShortlistItem[]; from: number; to: number } | null {
  const from = list.findIndex((i) => i.listingId === id);
  if (from === -1) return null;
  const to = from + direction;
  if (to < 0 || to >= list.length) return null;
  const next = [...list];
  [next[from], next[to]] = [next[to]!, next[from]!];
  return { list: next, from, to };
}

export function setStage(list: readonly ShortlistItem[], id: string, stage: ShortlistStage, nowIso: string): ShortlistItem[] {
  return list.map((i) => (i.listingId === id && i.stage !== stage ? { ...i, stage, updatedAt: nowIso } : i));
}
