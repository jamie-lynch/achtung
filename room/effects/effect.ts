import type { Person } from "../../shared/protocol.ts";
import type { Rng } from "../random.ts";

/** A message on its way through the room, before it is saved. */
export type Draft = {
  text: string;
  shownAt?: string;
  /** Leave unset for everyone. `null` means nobody but the sender. */
  heardBy?: Person | null;
  /** Milliseconds until it vanishes. */
  lifetime?: number;
};

export type Followup = { after: number; author: Person; text: string };

export type Context = {
  rng: Rng;
  /** Which of the surprise's eight messages this is, from 0. */
  turn: number;
  author: Person;
  /** Everyone else in the room right now. */
  others: Person[];
  /** Earlier messages that everyone could see, oldest first. */
  earlier: { author: Person; text: string }[];
};

/**
 * One surprise. Each hook is optional: an effect with none is purely visual,
 * and the browser draws it (see web/src/effects.css and web/src/Pile.tsx).
 */
export type Effect = {
  id: string;
  name: string;
  /** One plain sentence, shown to the room when it starts. */
  rule: string;
  /** Say why a message can't be sent, or nothing if it can. */
  refuse?(text: string): string | undefined;
  /** Change what is sent, who gets it, or how long it lasts. */
  change?(draft: Draft, context: Context): Draft;
  /** Send something else shortly afterwards. */
  followup?(context: Context): Followup | undefined;
  /** Someone extra who is in the room while this lasts. */
  visitor?: Person;
};
