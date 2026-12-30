import { pick } from "../random.ts";
import type { Effect } from "./effect.ts";

export const whisper: Effect = {
  id: "whisper",
  name: "Whisper",
  rule: "Each message reaches one person, chosen at random.",
  change: (draft, { rng, others }) => ({
    ...draft,
    heardBy: pick(rng, others) ?? null,
  }),
};
