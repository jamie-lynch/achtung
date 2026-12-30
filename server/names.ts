import { pick } from "./random.ts";

const moods =
  "Reluctant Punctual Suspicious Drowsy Earnest Velvet Overdue Gallant Baffled Discreet Lopsided Thrifty Solemn Breezy Wistful Stubborn Polite Nocturnal Borrowed Cautious Damp Eager Formal Glum Hasty Idle Jaunty Mild Nervous Patient Quiet Rustic Smug Tidy Unlikely Vague Wobbly Brisk Candid Dapper".split(
    " ",
  );
const creatures =
  "Otter Heron Pigeon Badger Newt Walrus Moth Ferret Magpie Tortoise Lobster Hedgehog Puffin Weasel Llama Beetle Stoat Pelican Gecko Mole Yak Osprey Shrew Trout Quail Marmot Ibis Vole Lynx Carp Wombat Toad Finch Mussel Tapir Crane Hare Gull Bison Eel".split(
    " ",
  );

export const randomName = (taken: ReadonlySet<string> = new Set()) => {
  let name = "";
  for (let tries = 0; tries < 20; tries++) {
    name = `${pick(Math.random, moods)} ${pick(Math.random, creatures)}`;
    if (!taken.has(name)) break;
  }
  return name;
};
