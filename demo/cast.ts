import { randomName } from "../room/names.ts";
import { between, pick, shuffle } from "../room/random.ts";
import { Room, type Member } from "../room/room.ts";
import { FRONT_ROOM, type ServerEvent } from "../shared/protocol.ts";
import { openings, reactions, reliefs, replies, scenes } from "./lines.ts";
import { MemoryStore } from "./memoryStore.ts";

const CAST_SIZE = 4;
/** Messages the cast will send off their own bat before waiting for you. */
const CHATTINESS = 6;

/** Hands out every item before repeating any. */
const deck = <T>(items: readonly T[]) => {
  let left: T[] = [];
  return () => {
    if (!left.length) left = shuffle(Math.random, items);
    return left.pop()!;
  };
};

/** A room with a scripted cast in it, and a seat for one visitor. */
export class Cast {
  readonly #room = new Room(FRONT_ROOM, new MemoryStore());
  readonly #visitor: Member;
  readonly #cast: Member[] = [];
  readonly #scenes = deck(scenes);
  readonly #replies = deck(replies);
  readonly #reliefs = deck(reliefs);
  readonly #reactions = Object.fromEntries(
    Object.entries(reactions).map(([id, lines]) => [id, deck(lines)]),
  );

  /** Lines lined up to be said next. */
  #script: string[] = [];
  #lastSpeaker: Member | undefined;
  #energy = CHATTINESS;
  #paused = false;
  #next: ReturnType<typeof setTimeout> | undefined;

  constructor(receive: (event: ServerEvent) => void) {
    const taken = new Set<string>();
    const person = () => {
      const name = randomName(taken);
      taken.add(name);
      return { id: crypto.randomUUID(), name };
    };
    for (let i = 0; i < CAST_SIZE; i++) {
      const member = { person: person(), send: () => {} };
      this.#cast.push(member);
      this.#room.join(member, "");
    }
    for (const line of pick(Math.random, openings)!) this.#say(line);

    this.#visitor = { person: person(), send: receive };
    this.#room.join(this.#visitor, "");
    this.#wait(2_500, 4_000);
  }

  say(text: string) {
    const before = this.#position;
    this.#room.say(this.#visitor, text);
    if (this.#position === before) return; // The room turned it down.
    this.#lastSpeaker = this.#visitor;
    this.#energy = CHATTINESS;
    if (this.#noticeChange(before)) return;
    if (!this.#room.state.effect) this.#script = [this.#replies()];
    this.#wait(1_000, 2_200);
  }

  reroll() {
    this.#room.reroll(this.#visitor);
  }

  skip() {
    const before = this.#position;
    this.#room.skip();
    this.#energy = CHATTINESS;
    this.#noticeChange(before);
  }

  /** Stop talking while nobody is looking. */
  set paused(paused: boolean) {
    this.#paused = paused;
    if (paused) clearTimeout(this.#next);
    else this.#wait(1_000, 2_500);
  }

  close() {
    clearTimeout(this.#next);
    this.#room.close();
  }

  get #position() {
    const { count, effect } = this.#room.state;
    return effect ? `${effect.id} ${effect.left}` : `calm ${count}`;
  }

  /** Drop the conversation and react if a surprise has just started or ended. */
  #noticeChange(before: string) {
    const [was, now] = [before, this.#position].map((p) => p.split(" ")[0]);
    if (was === now) return false;
    this.#script = now === "calm" ? [this.#reliefs()] : [];
    this.#wait(1_400, 2_600);
    return true;
  }

  #wait(min: number, max: number) {
    clearTimeout(this.#next);
    if (this.#paused || this.#energy <= 0) return;
    this.#next = setTimeout(() => this.#speak(), between(Math.random, min, max));
  }

  #speak() {
    const before = this.#position;
    const effect = this.#room.state.effect;
    if (effect) this.#script = [this.#reactions[effect.id]!()];
    else if (!this.#script.length) this.#script = [...this.#scenes()];
    this.#say(this.#script.shift()!);
    this.#energy--;
    if (!this.#noticeChange(before)) this.#wait(2_200, 4_500);
  }

  #say(line: string) {
    const speaker = pick(
      Math.random,
      this.#cast.filter((m) => m !== this.#lastSpeaker),
    )!;
    this.#lastSpeaker = speaker;
    this.#room.say(speaker, line);
  }
}
