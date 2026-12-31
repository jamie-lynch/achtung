import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Cast } from "../demo/cast.ts";
import { openings, reactions, reliefs, replies, scenes } from "../demo/lines.ts";
import { effects } from "../room/effects/index.ts";
import { countWords, EIGHT, type Entry, type ServerEvent } from "../shared/protocol.ts";

let cast: Cast;
let events: ServerEvent[];
const entries = (): Entry[] =>
  events.flatMap((e) => (e.type === "welcome" ? e.entries : e.type === "entry" ? [e.entry] : []));
const state = () => events.findLast((e) => e.type === "state" || e.type === "welcome")!.state;

beforeEach(() => {
  vi.useFakeTimers();
  events = [];
  cast = new Cast((e) => events.push(e));
});
afterEach(() => {
  cast.close();
  vi.useRealTimers();
});

describe("the script", () => {
  it("has reactions for every surprise, and nothing for ones that don't exist", () => {
    expect(Object.keys(reactions).sort()).toEqual(effects.map((e) => e.id).sort());
  });

  it("keeps to eight words when it has to, with enough lines to last", () => {
    const lines = reactions["eight-words"]!;
    expect(lines.filter((l) => countWords(l) !== EIGHT)).toEqual([]);
    expect(lines.length).toBeGreaterThanOrEqual(EIGHT);
  });

  it("opens on message five", () => {
    for (const opening of openings) expect(opening).toHaveLength(5);
    expect(state().count).toBe(5);
    expect(entries()).toHaveLength(5);
  });

  it("never says the same thing twice in the script", () => {
    const all = [...openings.flat(), ...scenes.flat(), ...replies, ...reliefs];
    expect(new Set(all).size).toBe(all.length);
  });
});

describe("the cast", () => {
  it("sets off a surprise by itself within twenty seconds", () => {
    vi.advanceTimersByTime(20_000);
    expect(state().effect).not.toBeNull();
  });

  it("goes quiet if you do, and starts again when you speak", () => {
    vi.advanceTimersByTime(120_000);
    const quiet = entries().length;
    vi.advanceTimersByTime(600_000);
    expect(entries()).toHaveLength(quiet);
    cast.say("this one has exactly eight words in it");
    vi.advanceTimersByTime(10_000);
    expect(entries().length).toBeGreaterThan(quiet + 1);
  });

  it("says nothing while the tab is hidden", () => {
    cast.paused = true;
    vi.advanceTimersByTime(60_000);
    expect(entries()).toHaveLength(5);
    cast.paused = false;
    vi.advanceTimersByTime(5_000);
    expect(entries().length).toBeGreaterThan(5);
  });

  it("nobody speaks twice in a row", () => {
    vi.advanceTimersByTime(12_000);
    const authors = entries().flatMap((e) => (e.kind === "message" ? [e.author] : []));
    const said = authors.filter((a) => a.id !== "guest").slice(0, 8);
    said.slice(1).forEach((a, i) => expect(a.id).not.toBe(said[i]!.id));
  });
});

describe("skipping", () => {
  it("shows all ten surprises in ten presses", () => {
    const seen = new Set<string>();
    for (let i = 0; i < 10; i++) {
      cast.skip();
      expect(state().effect?.left).toBe(8);
      seen.add(state().effect!.id);
    }
    expect(seen.size).toBe(10);
  });

  it("the cast can get through every surprise without being turned away", () => {
    for (let i = 0; i < 10; i++) {
      cast.skip();
      const { id } = state().effect!;
      vi.advanceTimersByTime(12_000);
      expect(state().effect!.left, id).toBeLessThan(8);
    }
  });

  it("mentions the guest only while he's here", () => {
    const here = () =>
      events.findLast((e) => e.type === "people")!.people.some((p) => p.name === "Mr Acht");
    for (let i = 0; i < 11; i++) {
      cast.skip();
      expect(here()).toBe(state().effect!.id === "guest");
    }
  });
});
