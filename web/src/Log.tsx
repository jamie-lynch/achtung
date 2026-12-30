import { useLayoutEffect, useRef, useState } from "react";
import type { Entry } from "../../shared/protocol.ts";
import { Bubble } from "./Bubble.tsx";

type LogProps = { entries: Entry[]; meId: string | undefined };

export const Log = ({ entries, meId }: LogProps) => {
  const box = useRef<HTMLDivElement>(null);
  const [following, setFollowing] = useState(true);
  const lastId = entries.at(-1)?.id;

  const toEnd = () => box.current?.scrollTo({ top: box.current.scrollHeight });

  useLayoutEffect(() => {
    if (following) toEnd();
  }, [lastId, following]);

  return (
    <div className="logwrap">
      <div
        className="log"
        ref={box}
        tabIndex={0}
        role="log"
        aria-label="Messages"
        onScroll={({ currentTarget: el }) =>
          setFollowing(el.scrollHeight - el.scrollTop - el.clientHeight < 80)
        }
      >
        {entries.length === 0 && (
          <p className="empty">Nobody has said anything yet. It has to start somewhere.</p>
        )}
        {entries.map((entry) =>
          entry.kind === "notice" ? (
            <p className="notice" key={entry.id}>
              {entry.text}
            </p>
          ) : (
            <Bubble key={entry.id} message={entry} mine={entry.author.id === meId} />
          ),
        )}
      </div>
      {!following && (
        <button className="latest" onClick={toEnd}>
          Latest messages
        </button>
      )}
    </div>
  );
};
