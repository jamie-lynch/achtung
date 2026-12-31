import { useCallback, useEffect, useReducer, useRef } from "react";
import type { ClientEvent, Entry, Person, RoomState, ServerEvent } from "../../shared/protocol.ts";

export type View = {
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

/** Everything the page needs, wherever the room itself is running. */
export type Connection = View & { send: (event: ClientEvent) => boolean };

/** Follows a room's events, dropping messages when their time is up. */
export const useView = () => {
  const [view, dispatch] = useReducer(reduce, initial);
  const vanishing = useRef(new Map<string, ReturnType<typeof setTimeout>>());

  const receive = useCallback((event: ServerEvent | { type: "disconnected" }) => {
    const expire = (entry: Entry) => {
      if (entry.kind !== "message" || entry.vanishesIn === undefined) return;
      clearTimeout(vanishing.current.get(entry.id));
      vanishing.current.set(
        entry.id,
        setTimeout(() => dispatch({ type: "vanished", id: entry.id }), entry.vanishesIn),
      );
    };
    if (event.type === "welcome") event.entries.forEach(expire);
    if (event.type === "entry") expire(event.entry);
    dispatch(event);
  }, []);

  useEffect(() => () => vanishing.current.forEach((timer) => clearTimeout(timer)), []);

  return { view, receive };
};
