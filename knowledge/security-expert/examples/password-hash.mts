// _lib/password.ts: OWASP Password Storage Cheat Sheet, scrypt minimum N=2^17, r=8, p=1.
import { scrypt as _scrypt, randomBytes, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
const scrypt = promisify(_scrypt) as (pw: string | Buffer, salt: Buffer, keylen: number, opts: object) => Promise<Buffer>;

export const PARAMS = { N: 2 ** 17, r: 8, p: 1, keylen: 32 };
// 128 * N * r bytes = 128 MiB of work memory; Node's default maxmem (32 MiB) would reject it.
const maxmemFor = (N: number, r: number) => 128 * N * r * 2;

export async function hashPassword(password: string, params = PARAMS): Promise<string> {
  const salt = randomBytes(16);
  const key = await scrypt(password.normalize("NFKC"), salt, params.keylen, { N: params.N, r: params.r, p: params.p, maxmem: maxmemFor(params.N, params.r) });
  return `scrypt$${params.N}$${params.r}$${params.p}$${salt.toString("base64")}$${key.toString("base64")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;
  const [N, r, p] = parts.slice(1, 4).map(Number);
  if (N < 2 ** 17 || r < 8 || p < 1) return false;               // refuse weaker-than-policy hashes
  const salt = Buffer.from(parts[4], "base64"), expected = Buffer.from(parts[5], "base64");
  const key = await scrypt(password.normalize("NFKC"), salt, expected.length, { N, r, p, maxmem: maxmemFor(N, r) });
  return key.length === expected.length && timingSafeEqual(key, expected);
}

if (process.argv.includes("--print-hash")) {
  // Typed input is echoed: run this only in your own terminal, never in a shared session or chat.
  process.stdout.write("Password: ");
  process.stdin.once("data", async (d) => { console.log("\n" + await hashPassword(d.toString().trim())); process.exit(0); });
}
