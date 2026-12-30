import { between, pick } from "../random.ts";
import type { Effect } from "./effect.ts";

export const echo: Effect = {
  id: "echo",
  name: "Echo",
  rule: "Old messages come back as if they were just sent.",
  followup({ rng, earlier }) {
    const again = pick(rng, earlier);
    return again && { after: between(rng, 600, 1800), ...again };
  },
};
