import { between, pick } from "../random.ts";
import type { Effect } from "./effect.ts";

const months =
  "January February March April May June July August September October November December".split(
    " ",
  );
const two = (n: number) => String(n).padStart(2, "0");

export const timeSlip: Effect = {
  id: "time-slip",
  name: "Time slip",
  rule: "New messages arrive from other centuries.",
  change(draft, { rng }) {
    const year = rng() < 0.6 ? between(rng, 800, 1899) : between(rng, 2101, 2999);
    const day = `${between(rng, 1, 28)} ${pick(rng, months)} ${year}`;
    const time = `${two(between(rng, 0, 23))}:${two(between(rng, 0, 59))}`;
    return { ...draft, shownAt: `${day}, ${time}` };
  },
};
