import type { Effect } from "./effect.ts";

export const vanish: Effect = {
  id: "vanish",
  name: "Vanish",
  rule: "New messages disappear after eight seconds.",
  change: (draft) => ({ ...draft, lifetime: 8_000 }),
};
