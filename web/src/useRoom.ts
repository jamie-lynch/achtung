import { useCallback, useEffect, useReducer, useRef } from "react";
import type {
  ClientEvent,
  Entry,
  Person,
  RoomState,
  ServerEvent,
} from "../../shared/protocol.ts";

type View = {
  connected: boolean;
  me: Person | null;
  people: Person[];
  entries: Entry[];
  state: RoomState;
  /** The last message the room turned down. */
  refused: { text: string; reason: string } | null;
};

type Action = ServerEvent | { type: "disconnected" } | { type: "vanished"; id: string };

const initial: View = {
  connected: false,
  me: null,
  people: [],
  entries: [],
  state: { count: 0, effect: null },
  refused: null,
};

const reduce = (view: View, action: Action): View => {
  switch (action.type) {
    case "welcome": {
      const { me, people, entries, state } = action;
      return { ...view, connected: true, me, people, entries, state };
    }
    case "entry":
      return { ...view, entries: [...view.entries, action.entry].slice(-200) };
    case "vanished":
      return { ...view, entries: view.entries.filter((e) => e.id !== action.id) };
    case "state":
      return { ...view, state: action.state, refused: null };
    case "people":
      return { ...view, people: action.people };
    case "me":
      return { ...view, me: action.me };
    case "refused":
      return { ...view, refused: { text: action.text, reason: action.reason } };
    case "disconnected":
      return { ...view, connected: false };
  }
};

const TOKEN = "achtung.token";
const remembered = () => {
  try {
    return localStorage.getItem(TOKEN) ?? undefined;
  } catch {
    return undefined;
  }
};
const remember = (token: string) => {
  try {
    localStorage.setItem(TOKEN, token);
  } catch {
    // Private browsing: you'll get a new name next time.
  }
};

export const useRoom = (room: string) => {
  const [view, dispatch] = useReducer(reduce, initial);
  const socket = useRef<WebSocket | null>(null);

  useEffect(() => {
    let attempts = 0;
    let closed = false;
    let retry: ReturnType<typeof setTimeout>;
    const vanishing = new Map<string, ReturnType<typeof setTimeout>>();

    const expire = (entry: Entry) => {
      if (entry.kind !== "message" || entry.vanishesIn === undefined) return;
      clearTimeout(vanishing.get(entry.id));
      vanishing.set(
        entry.id,
        setTimeout(() => dispatch({ type: "vanished", id: entry.id }), entry.vanishesIn),
      );
    };

    const connect = () => {
      const url = new URL(`/ws?room=${encodeURIComponent(room)}`, location.href);
      url.protocol = url.protocol.replace("http", "ws");
      const ws = new WebSocket(url);
      socket.current = ws;
      ws.onopen = () => ws.send(JSON.stringify({ type: "hello", token: remembered() }));
      ws.onmessage = ({ data }) => {
        if (closed) return;
        const event = JSON.parse(data) as ServerEvent;
        if (event.type === "welcome") {
          attempts = 0;
          remember(event.token);
          event.entries.forEach(expire);
        }
        if (event.type === "entry") expire(event.entry);
        dispatch(event);
      };
      ws.onclose = () => {
        if (closed) return;
        dispatch({ type: "disconnected" });
        retry = setTimeout(connect, Math.min(8_000, 500 * 2 ** attempts++));
      };
    };
    // Deferred so StrictMode's trial run in development never opens a socket.
    retry = setTimeout(connect);

    return () => {
      closed = true;
      clearTimeout(retry);
      vanishing.forEach(clearTimeout);
      socket.current?.close();
    };
  }, [room]);

  const send = useCallback((event: ClientEvent) => {
    if (socket.current?.readyState !== WebSocket.OPEN) return false;
    socket.current.send(JSON.stringify(event));
    return true;
  }, []);

  return { ...view, send };
};
