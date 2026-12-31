import type { Effect } from "./effect.ts";

const steal = (text: string) =>
  text
    // Split accents off their letters, so é goes the same way as e.
    .normalize("NFD")
    .replace(/[aeiou]\p{M}*/giu, "")
    .normalize("NFC")
    .replace(/[^\S\n]+/g, " ")
    .trim();

export const vowelThief: Effect = {
  id: "vowel-thief",
  name: "Vowel thief",
  rule: "New messages arrive without their vowels.",
  change: (draft) => ({ ...draft, text: steal(draft.text) || "…" }),
};
