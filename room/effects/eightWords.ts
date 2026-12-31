import { countWords, EIGHT } from "../../shared/protocol.ts";
import type { Effect } from "./effect.ts";

export const eightWords: Effect = {
  id: "eight-words",
  name: "Eight words",
  rule: "Only messages of exactly eight words get through.",
  refuse(text) {
    const words = countWords(text);
    if (words !== EIGHT)
      return `That was ${words} ${words === 1 ? "word" : "words"}. It has to be exactly eight.`;
  },
};
