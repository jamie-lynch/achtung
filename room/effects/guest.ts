import { between } from "../random.ts";
import type { Effect } from "./effect.ts";

const visitor = { id: "guest", name: "Mr Acht" };

const lines = [
  "Good evening. Is this the queue?",
  "I was told there would be soup.",
  "Please carry on. I am only here to count you.",
  "One of you is sitting in my chair.",
  "I agree with the previous message, but not the one before it.",
  "Does anybody else hear the piano?",
  "I have left my umbrella here. I will leave it here again tomorrow.",
  "That is what the last room said.",
  "I have met you before, though you were taller.",
  "Eight is a perfectly ordinary number.",
  "Could somebody hold this for a moment? Thank you. Do not open it.",
  "My train leaves in 1974.",
  "I would like to make a complaint about the ceiling.",
  "You are all doing very well.",
  "Nobody mention the geese.",
  "I brought enough for seven.",
];

export const guest: Effect = {
  id: "guest",
  name: "The guest",
  rule: "Somebody has joined the room.",
  visitor,
  followup: ({ rng, turn }) => ({
    after: between(rng, 900, 2200),
    author: visitor,
    // Two lines to choose from each turn, so he never repeats himself.
    text: lines[turn * 2 + between(rng, 0, 1)]!,
  }),
};
