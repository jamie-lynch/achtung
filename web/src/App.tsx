import type { ReactNode } from "react";
import { EIGHT } from "../../shared/protocol.ts";
import { Composer } from "./Composer.tsx";
import { Eight } from "./Eight.tsx";
import { Log } from "./Log.tsx";
import { Pile } from "./Pile.tsx";
import type { Connection } from "./view.ts";

type AppProps = {
  title: string;
  connection: Connection;
  /** The bottom of the side panel. */
  children: ReactNode;
};

export const App = ({ title, connection, children }: AppProps) => {
  const { connected, me, people, entries, state, refused, send } = connection;
  const { count, effect } = state;
  const Entries = effect?.id === "gravity" ? Pile : Log;

  return (
    <div className="app" data-effect={effect?.id}>
      <aside>
        <Eight state={state} />
        <div className="status" aria-live="polite">
          <h1>{effect ? effect.name : title}</h1>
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
        <div className="rooms">{children}</div>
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
