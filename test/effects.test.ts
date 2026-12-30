import { describe, expect, it } from "vitest";
import type { Context } from "../server/effects/effect.ts";
import { eightWords } from "../server/effects/eightWords.ts";
import { guest } from "../server/effects/guest.ts";
import { effectFor, effects, parseLineup } from "../server/effects/index.ts";
import { timeSlip } from "../server/effects/timeSlip.ts";
import { vowelThief } from "../server/effects/vowelThief.ts";
import { seeded } from "../server/random.ts";

const context = (over: Partial<Context> = {}): Context => ({
  rng: seeded("test"),
  turn: 0,
  author: { id: "a", name: "A" },
  others: [],
  earlier: [],
  ...over,
});

describe("dealing effects", () => {
  it("shows a room all ten before repeating, and never one twice running", () => {
    for (let room = 0; room < 200; room++) {
      const dealt = Array.from({ length: 50 }, (_, cycle) => effectFor(`room-${room}`, cycle).id);
      for (let i = 0; i < 50; i += 10)
        expect(new Set(dealt.slice(i, i + 10)).size).toBe(effects.length);
      dealt.slice(1).forEach((id, i) => expect(id).not.toBe(dealt[i]));
    }
  });

  it("is the same every time for the same room", () => {
    expect(effectFor("seed", 3)).toBe(effectFor("seed", 3));
  });

  it("can be forced, and names the choices when one is wrong", () => {
    const lineup = parseLineup("rainbow, echo");
    expect([0, 1, 2].map((c) => effectFor("x", c, lineup).id)).toEqual(["rainbow", "echo", "rainbow"]);
    expect(() => parseLineup("rainbo")).toThrow(/rainbow/);
  });
});

describe("individual effects", () => {
  it.each([
    ["Hello there, Otter", "Hll thr, ttr"],
    ["café ÉTÉ", "cf T"],
    ["I owe you a sandwich", "w y sndwch"],
    ["aeiou", "…"],
  ])("vowel thief turns %j into %j", (text, expected) => {
    expect(vowelThief.change!({ text }, context()).text).toBe(expected);
  });

  it("eight words counts words, not spaces", () => {
    expect(eightWords.refuse!("one two  three four\nfive six seven eight")).toBeUndefined();
    expect(eightWords.refuse!("hello")).toMatch(/1 word\./);
    expect(eightWords.refuse!("a b c d e f g h i")).toMatch(/9 words/);
  });

  it("time slip never lands in the present day", () => {
    for (let i = 0; i < 500; i++) {
      const { shownAt } = timeSlip.change!({ text: "" }, context({ rng: seeded(i) }));
      const year = Number(shownAt!.match(/(\d+),/)![1]);
      expect(year < 1900 || year > 2100).toBe(true);
    }
  });

  it("the guest never repeats himself in a visit", () => {
    for (let seed = 0; seed < 50; seed++) {
      const said = Array.from(
        { length: 8 },
        (_, turn) => guest.followup!(context({ turn, rng: seeded(seed, turn) }))!.text,
      );
      expect(new Set(said).size).toBe(8);
      expect(said).not.toContain(undefined);
    }
  });
});
