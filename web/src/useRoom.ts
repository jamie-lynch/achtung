import { useCallback, useEffect, useRef } from "react";
import type { ClientEvent, ServerEvent } from "../../shared/protocol.ts";
import { useView, type Connection } from "./view.ts";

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

export const useRoom = (room: string): Connection => {
  const { view, receive } = useView();
  const socket = useRef<WebSocket | null>(null);

  useEffect(() => {
    let attempts = 0;
    let closed = false;
    let retry: ReturnType<typeof setTimeout>;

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
        }
        receive(event);
      };
      ws.onclose = () => {
        if (closed) return;
        receive({ type: "disconnected" });
        retry = setTimeout(connect, Math.min(8_000, 500 * 2 ** attempts++));
      };
    };
    // Deferred so StrictMode's trial run in development never opens a socket.
    retry = setTimeout(connect);

    return () => {
      closed = true;
      clearTimeout(retry);
      socket.current?.close();
    };
  }, [room, receive]);

  const send = useCallback((event: ClientEvent) => {
    if (socket.current?.readyState !== WebSocket.OPEN) return false;
    socket.current.send(JSON.stringify(event));
    return true;
  }, []);

  return { ...view, send };
};
