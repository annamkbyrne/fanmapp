// Structured logs. The entry type has no field for the question, profile, device ID,
// its hash, or the key, so they can't be logged by accident.

export type LogEntry = {
  evt: "assistant";
  id: string; // our own random per-request ID
  listingId?: string; // only after it matched the bundled listings
  outcome: string; // e.g. ok, declined, busy, bad_input, unavailable, quota_exceeded
  upstreamRequestId?: string | null;
  upstreamStatus?: number | null;
  alert?: boolean;
  refunded?: boolean;
  budgetPct?: 80 | 100;
  usage?: { inputTokens: number; outputTokens: number };
};

export type Logger = (entry: LogEntry) => void;

export const consoleLogger: Logger = (entry) => {
  const line = JSON.stringify(entry);
  if (entry.alert) console.error(line);
  else console.log(line);
};
