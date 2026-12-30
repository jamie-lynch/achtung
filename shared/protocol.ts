/** Everything the browser and the server say to each other. */

/** Messages before a surprise, and messages a surprise lasts for. */
export const EIGHT = 8;
export const MAX_LENGTH = 500;
export const FRONT_ROOM = "front-room";
export const ROOM_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const isRoomName = (name: string) =>
  name.length <= 40 && ROOM_PATTERN.test(name);

export const countWords = (text: string) =>
  text.trim().split(/\s+/).filter(Boolean).length;

export type Person = { id: string; name: string };

export type ChatMessage = {
  kind: "message";
  id: string;
  author: Person;
  text: string;
  sentAt: number;
  /** Shown in place of the real time, when time has slipped. */
  shownAt?: string;
  /**
   * Set on whispers. `sent`: you whispered it, to `to` (missing if nobody was
   * there). `heard`: it was whispered to you. `hidden`: it wasn't, so `text`
   * is empty.
   */
  whisper?: { role: "sent" | "heard" | "hidden"; to?: string };
  /** Milliseconds until the browser should drop the message. */
  vanishesIn?: number;
};

export type Notice = { kind: "notice"; id: string; text: string; sentAt: number };
export type Entry = ChatMessage | Notice;

export type RoomState = {
  /** Messages counted towards the next surprise, 0 to 7. */
  count: number;
  effect: { id: string; name: string; rule: string; left: number } | null;
};

export type ClientEvent =
  | { type: "hello"; token?: string }
  | { type: "say"; text: string }
  | { type: "reroll" };

export type ServerEvent =
  | {
      type: "welcome";
      token: string;
      me: Person;
      entries: Entry[];
      people: Person[];
      state: RoomState;
    }
  | { type: "entry"; entry: Entry }
  | { type: "state"; state: RoomState }
  | { type: "people"; people: Person[] }
  | { type: "me"; me: Person }
  | { type: "refused"; text: string; reason: string };
