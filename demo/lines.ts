/**
 * The cast's script. They can't understand anyone, so every line has to make
 * sense whatever was said before it. A `scene` is said in order, by turns.
 */
export type Scene = readonly string[];

/** What they're in the middle of when you arrive. Five lines, so three to go. */
export const openings: readonly Scene[] = [
  [
    "is it me or is it cold in here",
    "it's always cold in here",
    "someone took the good biscuits",
    "not me",
    "that's exactly what someone with biscuits would say",
  ],
  [
    "morning all",
    "it's nearly midnight",
    "it's morning somewhere",
    "name one place",
    "I'd rather not say",
  ],
  [
    "does anyone know what the big 8 is for",
    "decoration I think",
    "it's filling up",
    "decoration doesn't fill up",
    "I'm sure it's fine",
  ],
];

export const scenes: readonly Scene[] = [
  ["I've started a sourdough", "nobody asked", "it's called Kevin", "ok I'm interested"],
  ["what's everyone having for tea", "toast", "just toast?", "two toast"],
  ["my neighbour has bought a trumpet", "oh no", "it's worse, he's bought two"],
  ["quick question", "go on", "never mind, it's fixed itself"],
  ["I can hear the sea", "you live in Coventry", "that's what worries me"],
  ["does anyone want a chair", "what's wrong with it", "nothing you could prove"],
  ["I've been told I'm a good listener", "sorry, what?"],
  ["has anyone seen my other shoe", "which one", "the other one"],
  ["I went for a run", "from what", "I didn't stop to check"],
  ["the bins go out tonight", "blue or green", "I was hoping you knew"],
  ["I've alphabetised my spices", "how was it", "there are two of them"],
  ["a pigeon looked at me today", "in what way", "like it knew"],
];

/** Said after you've spoken. */
export const replies: readonly string[] = [
  "strong words",
  "I was just about to say that",
  "can we get that in writing",
  "you always say that",
  "finally, some sense",
  "I'll have to think about that one",
  "my nan used to say the same thing",
  "bold",
  "I'm choosing to take that as a compliment",
  "agreed, mostly",
  "that's going on a mug",
  "hang on, let me find my glasses",
];

/** Said while a surprise is running, by the surprise's id. */
export const reactions: Record<string, readonly string[]> = {
  "upside-down": [
    "who turned the room over",
    "I've turned my screen round and now I can't reach the keys",
    "all the blood is going to my head",
    "this is how bats read",
    "I think I prefer it",
    "nobody move, things will fall out of your pockets",
  ],
  "vowel-thief": [
    "is something wrong with my keyboard",
    "somebody is stealing the letters",
    "I would like to buy a vowel",
    "this is what Wales must feel like",
    "please give them back, I was using those",
    "aeiou",
  ],
  echo: [
    "did someone already say that",
    "I'm getting déjà vu",
    "stop repeating yourselves",
    "I definitely only said that once",
    "is there an echo in here",
    "that wasn't me. I mean, it was, but earlier",
  ],
  whisper: [
    "don't tell the others I said this",
    "can everybody hear me",
    "I never liked that lamp",
    "it was me who took the biscuits",
    "why has it gone quiet",
    "pass it on",
  ],
  vanish: [
    "quick, say something you'll regret",
    "where do they go",
    "I had a really good point just now",
    "nothing I say can be used against me",
    "I took the biscuits",
    "did you see that? no? exactly",
  ],
  gravity: [
    "aaaaaaaa",
    "mind your heads",
    "something just landed on my foot",
    "who was holding the messages up before",
    "I'm underneath the big one, send help",
    "nobody say anything heavy",
  ],
  // Every one of these has to be exactly eight words, or it won't be let in.
  "eight-words": [
    "is this right or have I miscounted again",
    "I have never been so careful with words",
    "help I only have a few words left",
    "counting on my fingers and running out fast",
    "this is fine and I am very calm",
    "nobody told me there would be maths today",
    "one two three four five six seven biscuits",
    "please can we go back to normal now",
    "I had a longer sentence but it was",
    "short messages are for people without any discipline",
  ],
  "time-slip": [
    "what year is it",
    "has anyone else got a horse outside",
    "good news, I've not been born yet",
    "I'm going to be so late for work",
    "tell my past self to buy a coat",
    "does this mean the biscuits aren't out of date",
  ],
  guest: [
    "who let him in",
    "does anyone know this man",
    "just act normal",
    "I think he's looking at me",
    "is he with you",
    "he seems nice, I don't like it",
  ],
  rainbow: [
    "ooh",
    "I've gone a funny colour",
    "am I green? be honest",
    "this one's my favourite",
    "it's like being inside a sweet shop",
    "can we keep it like this",
  ],
};

/** Said once things are back to normal. */
export const reliefs: readonly string[] = [
  "well that was something",
  "are we not going to talk about that",
  "I'm sure it won't happen again",
  "back to normal then",
  "right, where were we",
  "I'd like to speak to whoever runs this place",
];
