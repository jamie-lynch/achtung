/** What a room needs from wherever its messages are kept. */

export type StoredMessage = {
  id: string;
  room: string;
  kind: "said" | "followup" | "notice";
  authorId: string;
  authorName: string;
  /** What was typed, whatever the room did to it. */
  original: string;
  text: string;
  sentAt: number;
  shownAt: string | null;
  /** 0 if everyone could see it. */
  whispered: number;
  heardById: string | null;
  heardByName: string | null;
  vanishesAt: number | null;
};

/** `step` runs from 0 to 15: eight calm messages, then eight under a surprise. */
export type StoredRoom = { name: string; seed: string; cycle: number; step: number };

export interface RoomStore {
  loadRoom(name: string): StoredRoom;
  /** Save messages, and the room's new position if it moved. */
  save(messages: StoredMessage[], room?: StoredRoom): void;
  /** The latest messages that haven't vanished, oldest first. */
  recent(room: string, now: number): StoredMessage[];
  rename(personId: string, name: string): void;
}
