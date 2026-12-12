# Software architect's examples

| File | What it shows |
|---|---|
| `adr-0003-blobs-vs-database.md` | A Nygard-format ADR: context, decision ("We will…"), status and every consequence |
| `rls-schema.sql` + `rls.test.mts` | Private-by-default profiles with owner-only writes, **proven against real Postgres** (PGlite in-process): another member can't read private rows or edit, anonymous visitors see nothing, and `with check` blocks inserting a row for someone else |
| `blobs-lease.mts` + test | Blobs conditional writes: `onlyIfNew` for idempotent enqueue, and `onlyIfMatch` compare-and-set so exactly one of 10 racing workers gets a lease |

Run: `cd knowledge && node --test "software-architect/examples/*.test.mts"`
