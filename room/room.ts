import {
  EIGHT,
  MAX_LENGTH,
  type Entry,
  type Person,
  type RoomState,
  type ServerEvent,
} from "../shared/protocol.ts";
import type { Context, Draft, Effect, Followup } from "./effects/effect.ts";
import { effectFor } from "./effects/index.ts";
import { randomName } from "./names.ts";
import { seeded } from "./random.ts";
import type { RoomStore, StoredMessage, StoredRoom } from "./store.ts";

export type Member = { person: Person; send(event: ServerEvent): void };

export type RoomOptions = {
  /** Force these surprises, in this order. */
  lineup?: readonly Effect[];
  /** How many messages one person may send in eight seconds. */
  rateLimit?: number;
};

const viewFor = (m: StoredMessage, viewer: Person, now: number): Entry => {
  if (m.kind === "notice")
    return { kind: "notice", id: m.id, text: m.text, sentAt: m.sentAt };
  const entry: Entry = {
    kind: "message",
    id: m.id,
    author: { id: m.authorId, name: m.authorName },
    text: m.text,
    sentAt: m.sentAt,
  };
  if (m.shownAt) entry.shownAt = m.shownAt;
  if (m.vanishesAt) entry.vanishesIn = Math.max(0, m.vanishesAt - now);
  if (m.whispered) {
    if (m.authorId === viewer.id)
      entry.whisper = { role: "sent", ...(m.heardByName && { to: m.heardByName }) };
    else if (m.heardById === viewer.id) entry.whisper = { role: "heard" };
    else {
      entry.whisper = { role: "hidden" };
      entry.text = "";
    }
  }
  return entry;
};

export class Room {
  readonly #members = new Set<Member>();
  readonly #sent = new Map<string, number[]>();
  readonly #timers = new Set<ReturnType<typeof setTimeout>>();
  readonly #store: RoomStore;
  readonly #options: RoomOptions;
  #room: StoredRoom;

  constructor(name: string, store: RoomStore, options: RoomOptions = {}) {
    this.#store = store;
    this.#options = options;
    this.#room = store.loadRoom(name);
  }

  get isEmpty() {
    return this.#members.size === 0;
  }

  get #effect(): Effect | null {
    const { seed, cycle, step } = this.#room;
    return step < EIGHT ? null : effectFor(seed, cycle, this.#options.lineup);
  }

  get state(): RoomState {
    const { step } = this.#room;
    const effect = this.#effect;
    if (!effect) return { count: step, effect: null };
    const { id, name, rule } = effect;
    return { count: 0, effect: { id, name, rule, left: 2 * EIGHT - step } };
  }

  /** One entry per person, however many tabs they have open. */
  get people(): Person[] {
    const people = new Map([...this.#members].map((m) => [m.person.id, m.person]));
    const visitor = this.#effect?.visitor;
    return [...people.values(), ...(visitor ? [visitor] : [])];
  }

  join(member: Member, token: string) {
    this.#members.add(member);
    const now = Date.now();
    member.send({
      type: "welcome",
      token,
      me: member.person,
      entries: this.#store
        .recent(this.#room.name, now)
        .map((m) => viewFor(m, member.person, now)),
      people: this.people,
      state: this.state,
    });
    this.#broadcastPeople();
  }

  leave(member: Member) {
    if (this.#members.delete(member)) this.#broadcastPeople();
  }

  reroll(member: Member) {
    if (!this.#allow(member.person.id)) return;
    const person = {
      id: member.person.id,
      name: randomName(new Set(this.people.map((p) => p.name))),
    };
    this.#store.rename(person.id, person.name);
    for (const m of this.#members)
      if (m.person.id === person.id) {
        m.person = person;
        m.send({ type: "me", me: person });
      }
    this.#broadcastPeople();
  }

  say(member: Member, typed: string) {
    const text = typed.trim();
    const effect = this.#effect;
    const reason = this.#refuse(member.person, text, effect);
    if (reason) return member.send({ type: "refused", text: typed, reason });

    const now = Date.now();
    const { name, seed, cycle, step } = this.#room;
    const author = member.person;
    const context: Context = {
      rng: seeded(seed, cycle, step),
      turn: step - EIGHT,
      author,
      others: this.people.filter((p) => p.id !== author.id),
      earlier: this.#store
        .recent(name, now)
        .filter((m) => m.kind === "said" && !m.whispered && !m.vanishesAt)
        .map((m) => ({ author: { id: m.authorId, name: m.authorName }, text: m.text })),
    };
    const draft: Draft = effect?.change?.({ text }, context) ?? { text };
    const messages = [this.#compose("said", author, text, draft, now)];

    // The eighth message starts a surprise, and the sixteenth ends it.
    if (step + 1 === 2 * EIGHT) this.#moveTo(cycle + 1, 0, messages);
    else this.#moveTo(cycle, step + 1, messages);

    const followup = this.#effect && effect?.followup?.(context);
    if (followup) this.#schedule(followup, cycle);
  }

  /** Go straight to the next surprise. Only the demo offers this. */
  skip() {
    const { cycle } = this.#room;
    this.#moveTo(this.#effect ? cycle + 1 : cycle, EIGHT);
  }

  close() {
    this.#timers.forEach((timer) => clearTimeout(timer));
  }

  #moveTo(cycle: number, step: number, messages: StoredMessage[] = []) {
    const visitor = this.#effect?.visitor;
    this.#room = { ...this.#room, cycle, step };
    const effect = this.#effect;
    const now = Date.now();
    if (step === EIGHT && effect)
      messages.push(this.#notice(`Acht! ${effect.name}. ${effect.rule}`, now));
    if (step === 0) messages.push(this.#notice("Back to normal.", now));

    this.#store.save(messages, this.#room);
    messages.forEach((m) => this.#deliver(m));
    this.#broadcast({ type: "state", state: this.state });
    if (effect?.visitor !== visitor) this.#broadcastPeople();
  }

  #refuse(person: Person, text: string, effect: Effect | null): string | undefined {
    if (!text) return "There's nothing in that message.";
    if (text.length > MAX_LENGTH) return `Messages can be up to ${MAX_LENGTH} characters.`;
    const reason = effect?.refuse?.(text);
    if (reason) return reason;
    if (!this.#allow(person.id)) return "That's a lot of messages. Give it a few seconds.";
  }

  #allow(id: string) {
    const now = Date.now();
    const recent = (this.#sent.get(id) ?? []).filter((t) => t > now - 8_000);
    const allowed = recent.length < (this.#options.rateLimit ?? 8);
    if (allowed) recent.push(now);
    this.#sent.set(id, recent);
    return allowed;
  }

  #compose(
    kind: StoredMessage["kind"],
    author: Person,
    original: string,
    draft: Draft,
    now: number,
  ): StoredMessage {
    return {
      id: crypto.randomUUID(),
      room: this.#room.name,
      kind,
      authorId: author.id,
      authorName: author.name,
      original,
      text: draft.text,
      sentAt: now,
      shownAt: draft.shownAt ?? null,
      whispered: draft.heardBy === undefined ? 0 : 1,
      heardById: draft.heardBy?.id ?? null,
      heardByName: draft.heardBy?.name ?? null,
      vanishesAt: draft.lifetime === undefined ? null : now + draft.lifetime,
    };
  }

  #notice(text: string, now: number) {
    return this.#compose("notice", { id: "room", name: "Acht" }, text, { text }, now);
  }

  #schedule({ after, author, text }: Followup, cycle: number) {
    const timer = setTimeout(() => {
      this.#timers.delete(timer);
      // The surprise may have ended while this was waiting.
      if (this.#room.cycle !== cycle) return;
      const message = this.#compose("followup", author, text, { text }, Date.now());
      this.#store.save([message]);
      this.#deliver(message);
    }, after);
    this.#timers.add(timer);
  }

  #deliver(message: StoredMessage) {
    const now = Date.now();
    for (const m of this.#members)
      m.send({ type: "entry", entry: viewFor(message, m.person, now) });
  }

  #broadcast(event: ServerEvent) {
    for (const m of this.#members) m.send(event);
  }

  #broadcastPeople() {
    this.#broadcast({ type: "people", people: this.people });
  }
}
