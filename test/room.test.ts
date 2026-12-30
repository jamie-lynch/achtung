import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { parseLineup } from "../server/effects/index.ts";
import { Room, type Member } from "../server/room.ts";
import { Store } from "../server/store.ts";
import type { ChatMessage, Entry, ServerEvent } from "../shared/protocol.ts";

type Fake = Member & { events: ServerEvent[]; entries: Entry[]; texts: string[] };

let store: Store;
beforeEach(() => {
  vi.useFakeTimers();
  store = new Store(":memory:");
});
afterEach(() => {
  vi.useRealTimers();
  store.close();
});

const roomWith = (lineup: string) =>
  new Room("test", store, { lineup: parseLineup(lineup), rateLimit: 1000 });

const join = (room: Room, name: string): Fake => {
  const { person, token } = store.createPerson(name);
  const events: ServerEvent[] = [];
  const member: Fake = {
    person,
    events,
    send: (e) => events.push(e),
    get entries() {
      return events.flatMap((e) =>
        e.type === "welcome" ? e.entries : e.type === "entry" ? [e.entry] : [],
      );
    },
    get texts() {
      return this.entries.map((e) => e.text);
    },
  };
  room.join(member, token);
  return member;
};

const sayMany = (room: Room, member: Member, count: number, text = "hello") => {
  for (let i = 0; i < count; i++) room.say(member, text);
};

describe("the count", () => {
  it("starts a surprise on the eighth message and ends it eight later", () => {
    const room = roomWith("rainbow,echo");
    const a = join(room, "A");
    sayMany(room, a, 7);
    expect(room.state).toEqual({ count: 7, effect: null });
    sayMany(room, a, 1);
    expect(room.state.effect).toMatchObject({ id: "rainbow", left: 8 });
    sayMany(room, a, 7);
    expect(room.state.effect?.left).toBe(1);
    sayMany(room, a, 1);
    expect(room.state).toEqual({ count: 0, effect: null });
    expect(a.texts.at(-1)).toBe("Back to normal.");
    sayMany(room, a, 8);
    expect(room.state.effect?.id).toBe("echo");
  });

  it("survives a restart, along with the messages", () => {
    const room = roomWith("");
    sayMany(room, join(room, "A"), 11, "remember me");
    const again = roomWith("");
    expect(again.state).toEqual(room.state);
    expect(again.state.effect?.left).toBe(5);
    expect(join(again, "B").texts.filter((t) => t === "remember me").length).toBeGreaterThan(7);
  });
});

describe("surprises", () => {
  it("whispers reach one other person, and the rest never receive the text", () => {
    const room = roomWith("whisper");
    const people = ["A", "B", "C", "D"].map((n) => join(room, n));
    sayMany(room, people[0]!, 8);
    for (let i = 0; i < 7; i++) room.say(people[0]!, `secret ${i}`);

    const late = join(room, "E");
    for (let i = 0; i < 7; i++) {
      const got = (p: Fake) => p.texts.includes(`secret ${i}`);
      expect(got(people[0]!)).toBe(true);
      expect(people.slice(1).filter(got)).toHaveLength(1);
    }
    expect(JSON.stringify(late.events)).not.toContain("secret");
  });

  it("tells you when nobody was there to hear a whisper", () => {
    const room = roomWith("whisper");
    const a = join(room, "A");
    sayMany(room, a, 9);
    expect((a.entries.at(-1) as ChatMessage).whisper).toEqual({ role: "sent" });
  });

  it("vanishing messages are gone from history after eight seconds", () => {
    const room = roomWith("vanish");
    const a = join(room, "A");
    sayMany(room, a, 8);
    room.say(a, "blink");
    expect(a.entries.at(-1)).toMatchObject({ text: "blink", vanishesIn: 8000 });
    vi.advanceTimersByTime(5_000);
    expect(join(room, "B").entries.at(-1)).toMatchObject({ text: "blink", vanishesIn: 3000 });
    vi.advanceTimersByTime(3_000);
    expect(join(room, "C").texts).not.toContain("blink");
  });

  it("eight words hands back anything else without counting it", () => {
    const room = roomWith("eight-words");
    const a = join(room, "A");
    sayMany(room, a, 8);
    room.say(a, "too short");
    expect(a.events.at(-1)).toMatchObject({ type: "refused", text: "too short" });
    expect(room.state.effect?.left).toBe(8);
    room.say(a, "this one has exactly eight words in it");
    expect(room.state.effect?.left).toBe(7);
  });

  it("echo repeats something old under its original author", () => {
    const room = roomWith("echo");
    const [a, b] = [join(room, "A"), join(room, "B")];
    sayMany(room, a, 8, "old news");
    room.say(b, "fresh");
    vi.advanceTimersByTime(2_000);
    expect(b.entries.at(-1)).toMatchObject({ text: "old news", author: { name: "A" } });
    expect(room.state.effect?.left).toBe(7);
  });

  it("the guest is listed while he is here, and says nothing once he has left", () => {
    const room = roomWith("guest");
    const a = join(room, "A");
    sayMany(room, a, 8);
    expect(room.people.map((p) => p.name)).toContain("Mr Acht");
    sayMany(room, a, 8);
    expect(room.people).toHaveLength(1);
    const before = a.entries.length;
    vi.advanceTimersByTime(5_000);
    expect(a.entries).toHaveLength(before);
  });
});

describe("manners", () => {
  it("limits how fast one person can talk", () => {
    const room = new Room("test", store, { rateLimit: 3 });
    const a = join(room, "A");
    sayMany(room, a, 4);
    expect(a.events.at(-1)?.type).toBe("refused");
    vi.advanceTimersByTime(8_001);
    sayMany(room, a, 1);
    expect(room.state.count).toBe(4);
  });

  it("refuses blank and oversized messages", () => {
    const room = roomWith("");
    const a = join(room, "A");
    room.say(a, "  \n ");
    room.say(a, "x".repeat(501));
    expect(a.events.filter((e) => e.type === "refused")).toHaveLength(2);
    expect(room.state.count).toBe(0);
  });

  it("lists someone with two tabs open once", () => {
    const room = roomWith("");
    const a = join(room, "A");
    room.join({ ...a, send: () => {} }, "");
    expect(room.people).toHaveLength(1);
  });
});
