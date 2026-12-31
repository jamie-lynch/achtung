import { existsSync } from "node:fs";
import fastifyStatic from "@fastify/static";
import fastifyWebsocket from "@fastify/websocket";
import fastify from "fastify";
import { isRoomName, type ClientEvent, type ServerEvent } from "../shared/protocol.ts";
import { randomName } from "../room/names.ts";
import { Room, type Member, type RoomOptions } from "../room/room.ts";
import type { Store } from "./store.ts";

type AppOptions = RoomOptions & { store: Store; webRoot?: string; logger?: boolean };

const parse = (data: string): ClientEvent | undefined => {
  try {
    const event = JSON.parse(data);
    switch (event?.type) {
      case "hello":
        return { type: "hello", ...(typeof event.token === "string" && { token: event.token }) };
      case "say":
        return typeof event.text === "string" ? { type: "say", text: event.text } : undefined;
      case "reroll":
        return { type: "reroll" };
    }
  } catch {
    // Not JSON, so not one of ours.
  }
};

export const buildApp = async ({ store, webRoot, logger = false, ...options }: AppOptions) => {
  const app = fastify({ logger });
  const rooms = new Map<string, Room>();

  await app.register(fastifyWebsocket, { options: { maxPayload: 8_192 } });

  app.get("/healthz", async () => ({ ok: true }));

  app.get<{ Querystring: { room?: string } }>("/ws", { websocket: true }, (socket, request) => {
    const name = request.query.room ?? "";
    if (!isRoomName(name)) return socket.close(1008, "No such room");

    let member: Member | undefined;
    let room: Room | undefined;
    let alive = true;
    const heartbeat = setInterval(() => {
      // Nobody said hello, or the last ping went unanswered.
      if (!alive || !member) return socket.terminate();
      alive = false;
      socket.ping();
    }, 30_000);

    socket.on("pong", () => (alive = true));
    socket.on("error", (error: Error) => request.log.warn(error));
    socket.on("message", (data: Buffer) => {
      const event = parse(data.toString());
      if (!event) return socket.close(1008, "Didn't understand that");
      if (event.type === "hello") {
        if (member) return;
        room = rooms.get(name) ?? new Room(name, store, options);
        rooms.set(name, room);
        const known = event.token ? store.findPerson(event.token) : undefined;
        const { person, token } = known
          ? { person: known, token: event.token! }
          : store.createPerson(randomName(new Set(room.people.map((p) => p.name))));
        member = {
          person,
          send: (e: ServerEvent) => {
            if (socket.readyState === socket.OPEN) socket.send(JSON.stringify(e));
          },
        };
        room.join(member, token);
      } else if (member && room) {
        if (event.type === "say") room.say(member, event.text);
        else room.reroll(member);
      }
    });
    socket.on("close", () => {
      clearInterval(heartbeat);
      if (!member || !room) return;
      room.leave(member);
      if (room.isEmpty) {
        room.close();
        rooms.delete(name);
      }
    });
  });

  if (webRoot && existsSync(webRoot)) {
    await app.register(fastifyStatic, { root: webRoot });
    app.get<{ Params: { room: string } }>("/r/:room", (request, reply) =>
      isRoomName(request.params.room) ? reply.sendFile("index.html") : reply.redirect("/"),
    );
  }

  app.addHook("onClose", async () => {
    rooms.forEach((room) => room.close());
    store.close();
  });

  return app;
};
