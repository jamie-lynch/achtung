import { randomBytes, createHash, randomUUID } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import type { Person } from "../shared/protocol.ts";

export type Kind = "said" | "followup" | "notice";

export type StoredMessage = {
  id: string;
  room: string;
  kind: Kind;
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

const hash = (token: string) => createHash("sha256").update(token).digest("hex");

export class Store {
  readonly #db: DatabaseSync;

  constructor(path: string) {
    this.#db = new DatabaseSync(path);
    this.#db.exec(`
      PRAGMA journal_mode = WAL;
      CREATE TABLE IF NOT EXISTS people (
        id TEXT PRIMARY KEY,
        tokenHash TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS rooms (
        name TEXT PRIMARY KEY,
        seed TEXT NOT NULL,
        cycle INTEGER NOT NULL DEFAULT 0,
        step INTEGER NOT NULL DEFAULT 0
      );
      CREATE TABLE IF NOT EXISTS messages (
        seq INTEGER PRIMARY KEY AUTOINCREMENT,
        id TEXT NOT NULL UNIQUE,
        room TEXT NOT NULL,
        kind TEXT NOT NULL,
        authorId TEXT NOT NULL,
        authorName TEXT NOT NULL,
        original TEXT NOT NULL,
        text TEXT NOT NULL,
        sentAt INTEGER NOT NULL,
        shownAt TEXT,
        whispered INTEGER NOT NULL,
        heardById TEXT,
        heardByName TEXT,
        vanishesAt INTEGER
      );
      CREATE INDEX IF NOT EXISTS messagesByRoom ON messages (room, seq);
    `);
  }

  /** Tokens are secret; only their hashes are kept. Ids are safe to show others. */
  createPerson(name: string): { person: Person; token: string } {
    const token = randomBytes(24).toString("base64url");
    const person = { id: randomUUID(), name };
    this.#db
      .prepare("INSERT INTO people (id, tokenHash, name) VALUES (?, ?, ?)")
      .run(person.id, hash(token), name);
    return { person, token };
  }

  findPerson(token: string): Person | undefined {
    const row = this.#db
      .prepare("SELECT id, name FROM people WHERE tokenHash = ?")
      .get(hash(token));
    return row && { id: String(row.id), name: String(row.name) };
  }

  rename(id: string, name: string) {
    this.#db.prepare("UPDATE people SET name = ? WHERE id = ?").run(name, id);
  }

  /** Rooms are only written once somebody speaks, so visiting links leaves no trace. */
  loadRoom(name: string): StoredRoom {
    const row = this.#db.prepare("SELECT * FROM rooms WHERE name = ?").get(name);
    return row
      ? ({ ...row } as StoredRoom)
      : { name, seed: randomBytes(8).toString("hex"), cycle: 0, step: 0 };
  }

  save(messages: StoredMessage[], room?: StoredRoom) {
    this.#db.exec("BEGIN");
    try {
      const insert = this.#db.prepare(`
        INSERT INTO messages
          (id, room, kind, authorId, authorName, original, text, sentAt, shownAt,
           whispered, heardById, heardByName, vanishesAt)
        VALUES
          (:id, :room, :kind, :authorId, :authorName, :original, :text, :sentAt, :shownAt,
           :whispered, :heardById, :heardByName, :vanishesAt)`);
      for (const message of messages) insert.run(message);
      if (room)
        this.#db
          .prepare(
            `INSERT INTO rooms (name, seed, cycle, step) VALUES (:name, :seed, :cycle, :step)
             ON CONFLICT (name) DO UPDATE SET cycle = excluded.cycle, step = excluded.step`,
          )
          .run(room);
      this.#db.exec("COMMIT");
    } catch (error) {
      this.#db.exec("ROLLBACK");
      throw error;
    }
  }

  /** The latest messages that haven't vanished, oldest first. */
  recent(room: string, now: number, limit = 88): StoredMessage[] {
    return this.#db
      .prepare(
        `SELECT * FROM messages
         WHERE room = ? AND (vanishesAt IS NULL OR vanishesAt > ?)
         ORDER BY seq DESC LIMIT ?`,
      )
      .all(room, now, limit)
      .reverse() as unknown as StoredMessage[];
  }

  close() {
    this.#db.close();
  }
}
