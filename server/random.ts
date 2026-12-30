import { createHash } from "node:crypto";

export type Rng = () => number;

/** The same parts always give the same sequence, so any surprise can be replayed. */
export const seeded = (...parts: (string | number)[]): Rng => {
  let a = createHash("sha256").update(parts.join("/")).digest().readUInt32LE(0);
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
};

export const pick = <T>(rng: Rng, items: readonly T[]): T | undefined =>
  items[Math.floor(rng() * items.length)];

export const between = (rng: Rng, min: number, max: number) =>
  min + Math.floor(rng() * (max - min + 1));

export const shuffle = <T>(rng: Rng, items: readonly T[]): T[] => {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
};
