import type { AddressInfo } from "node:net";
import { afterEach, beforeEach, expect, it } from "vitest";
import WebSocket from "ws";
import { buildApp } from "../server/app.ts";
import { Store } from "../server/store.ts";
import type { ClientEvent, ServerEvent } from "../shared/protocol.ts";

let app: Awaited<ReturnType<typeof buildApp>>;
let port: number;
beforeEach(async () => {
  app = await buildApp({ store: new Store(":memory:") });
  await app.listen({ port: 0, host: "127.0.0.1" });
  port = (app.server.address() as AddressInfo).port;
});
afterEach(() => app.close());

const connect = (room = "test") => {
  const ws = new WebSocket(`ws://127.0.0.1:${port}/ws?room=${room}`);
  const seen: ServerEvent[] = [];
  ws.on("message", (data) => seen.push(JSON.parse(data.toString())));
  const closed = new Promise<number>((resolve) => ws.on("close", resolve));
  const open = new Promise((resolve) => ws.on("open", resolve));
  const send = async (event: ClientEvent) => {
    await open;
    ws.send(JSON.stringify(event));
  };
  const until = async <T extends ServerEvent["type"]>(
    type: T,
    test: (e: Extract<ServerEvent, { type: T }>) => boolean = () => true,
  ) => {
    for (;;) {
      const found = seen.find((e) => e.type === type && test(e as never));
      if (found) return found as Extract<ServerEvent, { type: T }>;
      await new Promise((resolve) => setTimeout(resolve, 5));
    }
  };
  return { ws, send, until, closed, seen };
};

it("carries a message between two people in the same room only", async () => {
  const [a, b, elsewhere] = [connect(), connect(), connect("other")];
  for (const c of [a, b, elsewhere]) {
    await c.send({ type: "hello" });
    await c.until("welcome");
  }
  await a.send({ type: "say", text: "hi" });
  const { entry } = await b.until("entry");
  expect(entry.text).toBe("hi");
  expect(elsewhere.seen.some((e) => e.type === "entry")).toBe(false);
});

it("remembers you by your token, and never shows it to anyone else", async () => {
  const a = connect();
  await a.send({ type: "hello" });
  const first = await a.until("welcome");
  a.ws.close();
  await a.closed;

  const watcher = connect();
  await watcher.send({ type: "hello" });
  await watcher.until("welcome");
  const back = connect();
  await back.send({ type: "hello", token: first.token });
  expect((await back.until("welcome")).me).toEqual(first.me);
  await back.send({ type: "reroll" });
  const { me } = await back.until("me");
  expect(me.id).toBe(first.me.id);
  await watcher.until("people", (e) => e.people.some((p) => p.name === me.name));
  expect(JSON.stringify(watcher.seen)).not.toContain(first.token);
});

it("turns away bad room names and nonsense", async () => {
  expect(await connect("Not%20A%20Room").closed).toBe(1008);
  const a = connect();
  await new Promise((resolve) => a.ws.on("open", resolve));
  a.ws.send("nonsense");
  expect(await a.closed).toBe(1008);
});
