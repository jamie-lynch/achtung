import { seeded, shuffle } from "../random.ts";
import { echo } from "./echo.ts";
import type { Effect } from "./effect.ts";
import { eightWords } from "./eightWords.ts";
import { gravity } from "./gravity.ts";
import { guest } from "./guest.ts";
import { rainbow } from "./rainbow.ts";
import { timeSlip } from "./timeSlip.ts";
import { upsideDown } from "./upsideDown.ts";
import { vanish } from "./vanish.ts";
import { vowelThief } from "./vowelThief.ts";
import { whisper } from "./whisper.ts";

export const effects: readonly Effect[] = [
  upsideDown,
  vowelThief,
  echo,
  whisper,
  vanish,
  gravity,
  eightWords,
  timeSlip,
  guest,
  rainbow,
];

/** Read a comma-separated list of effect ids, for forcing particular surprises. */
export const parseLineup = (ids: string): Effect[] =>
  ids
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean)
    .map((id) => {
      const effect = effects.find((e) => e.id === id);
      if (!effect)
        throw new Error(
          `Unknown effect "${id}". Choose from: ${effects.map((e) => e.id).join(", ")}`,
        );
      return effect;
    });

/**
 * The surprise for a given cycle. They are dealt like cards: a room sees all of
 * them before any comes round again, and never the same one twice running.
 */
export const effectFor = (seed: string, cycle: number, lineup: readonly Effect[] = []): Effect => {
  if (lineup.length) return lineup[cycle % lineup.length]!;
  const deal = (n: number) => shuffle(seeded(seed, "deal", n), effects);
  const round = Math.floor(cycle / effects.length);
  const hand = deal(round);
  if (round > 0 && hand[0] === deal(round - 1).at(-1)) 
    // Swapping the first two leaves the last alone, which the next round relies on.
    [hand[0], hand[1]] = [hand[1]!, hand[0]!];
  return hand[cycle % effects.length]!;
};
