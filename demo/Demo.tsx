import { useCallback, useEffect, useRef } from "react";
import type { ClientEvent } from "../shared/protocol.ts";
import { App } from "../web/src/App.tsx";
import { useView } from "../web/src/view.ts";
import { Cast } from "./cast.ts";

const REPO = "https://github.com/jamie-lynch/achtung";

export const Demo = () => {
  const { view, receive } = useView();
  const cast = useRef<Cast | null>(null);

  useEffect(() => {
    const room = new Cast(receive);
    cast.current = room;
    const look = () => (room.paused = document.hidden);
    document.addEventListener("visibilitychange", look);
    return () => {
      document.removeEventListener("visibilitychange", look);
      room.close();
    };
  }, [receive]);

  const send = useCallback((event: ClientEvent) => {
    if (event.type === "say") cast.current?.say(event.text);
    if (event.type === "reroll") cast.current?.reroll();
    return true;
  }, []);

  return (
    <App title="Acht" connection={{ ...view, send }}>
      <button onClick={() => cast.current?.skip()}>Next surprise</button>
      <p className="about">
        The others are scripted, and what you type stays in your browser.{" "}
        <a href={REPO}>Get the code</a> to chat with real people.
      </p>
    </App>
  );
};
