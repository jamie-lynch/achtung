import { newId } from "../room/random.ts";
import type { RoomStore, StoredMessage, StoredRoom } from "../room/store.ts";

/** Keeps one room in memory, so closing the tab forgets it. */
export class MemoryStore implements RoomStore {
  #messages: StoredMessage[] = [];

  loadRoom(name: string): StoredRoom {
    return { name, seed: newId(), cycle: 0, step: 0 };
  }

  save(messages: StoredMessage[]) {
    this.#messages = [...this.#messages, ...messages].slice(-200);
  }

  recent(_room: string, now: number) {
    return this.#messages.filter((m) => m.vanishesAt === null || m.vanishesAt > now).slice(-88);
  }

  rename() {}
}
