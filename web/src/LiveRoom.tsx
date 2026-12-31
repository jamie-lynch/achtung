import { useEffect, useState } from "react";
import { FRONT_ROOM } from "../../shared/protocol.ts";
import { App } from "./App.tsx";
import { useRoom } from "./useRoom.ts";

const newRoom = () => {
  const code = crypto.getRandomValues(new Uint32Array(1))[0]!.toString(36);
  location.assign(`/r/room-${code}`);
};

export const LiveRoom = ({ room }: { room: string }) => {
  const connection = useRoom(room);
  const [copied, setCopied] = useState("");
  const words = room.replaceAll("-", " ");
  const title = words[0]!.toUpperCase() + words.slice(1);

  useEffect(() => {
    document.title = `${title} · Acht`;
  }, [title]);

  const copyLink = async () => {
    const url = new URL(room === FRONT_ROOM ? "/" : `/r/${room}`, location.href).href;
    try {
      await navigator.clipboard.writeText(url);
      setCopied("Link copied");
    } catch {
      setCopied(url);
    }
  };

  return (
    <App title={title} connection={connection}>
      <button className="quiet" onClick={copyLink}>
        Copy room link
      </button>
      <button className="quiet" onClick={newRoom}>
        New room
      </button>
      <span role="status">{copied}</span>
    </App>
  );
};
