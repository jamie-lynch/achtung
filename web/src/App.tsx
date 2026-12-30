import { useEffect, useState } from "react";
import { EIGHT, FRONT_ROOM } from "../../shared/protocol.ts";
import { Composer } from "./Composer.tsx";
import { Eight } from "./Eight.tsx";
import { Log } from "./Log.tsx";
import { Pile } from "./Pile.tsx";
import { useRoom } from "./useRoom.ts";

const title = (room: string) => {
  const words = room.replaceAll("-", " ");
  return words[0]!.toUpperCase() + words.slice(1);
};

const newRoom = () => {
  const code = crypto.getRandomValues(new Uint32Array(1))[0]!.toString(36);
  location.assign(`/r/room-${code}`);
};

export const App = ({ room }: { room: string }) => {
  const { connected, me, people, entries, state, refused, send } = useRoom(room);
  const [copied, setCopied] = useState("");
  const { count, effect } = state;

  useEffect(() => {
    document.title = `${title(room)} · Acht`;
  }, [room]);

  const copyLink = async () => {
    const url = new URL(room === FRONT_ROOM ? "/" : `/r/${room}`, location.href).href;
    try {
      await navigator.clipboard.writeText(url);
      setCopied("Link copied");
    } catch {
      setCopied(url);
    }
  };

  const Entries = effect?.id === "gravity" ? Pile : Log;

  return (
    <div className="app" data-effect={effect?.id}>
      <aside>
        <Eight state={state} />
        <div className="status" aria-live="polite">
          <h1>{effect ? effect.name : title(room)}</h1>
          <p>
            {effect
              ? `${effect.rule} ${effect.left} to go.`
              : `${EIGHT - count} ${EIGHT - count === 1 ? "message" : "messages"} until something happens.`}
          </p>
        </div>
        <div className="people">
          <h2>Here now</h2>
          <ul>
            {[...people].sort((a, b) => Number(b.id === me?.id) - Number(a.id === me?.id)).map((person) => (
              <li key={person.id}>
                {person.name}
                {person.id === me?.id && (
                  <>
                    {" (you)"}
                    <button className="quiet" onClick={() => send({ type: "reroll" })}>
                      New name
                    </button>
                  </>
                )}
              </li>
            ))}
          </ul>
        </div>
        <div className="rooms">
          <button className="quiet" onClick={copyLink}>
            Copy room link
          </button>
          <button className="quiet" onClick={newRoom}>
            New room
          </button>
          <span role="status">{copied}</span>
        </div>
      </aside>
      <main>
        <Entries entries={entries} meId={me?.id} />
        <Composer
          connected={connected}
          counting={effect?.id === "eight-words"}
          refused={refused}
          onSend={(text) => send({ type: "say", text })}
        />
      </main>
    </div>
  );
};
