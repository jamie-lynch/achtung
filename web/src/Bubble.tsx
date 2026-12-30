import type { ChatMessage } from "../../shared/protocol.ts";

const clock = (ms: number) =>
  new Date(ms).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });

const whisperNote = ({ whisper, author }: ChatMessage) => {
  switch (whisper?.role) {
    case "sent":
      return whisper.to ? `Only ${whisper.to} heard this` : "Nobody was there to hear this";
    case "heard":
      return "Only you heard this";
    case "hidden":
      return `${author.name} whispered something to someone else`;
  }
};

export const Bubble = ({ message, mine }: { message: ChatMessage; mine: boolean }) => {
  const note = whisperNote(message);
  if (message.whisper?.role === "hidden") return <p className="notice">{note}</p>;
  return (
    <div
      className={`bubble${mine ? " mine" : ""}${message.vanishesIn === undefined ? "" : " vanishing"}`}
      style={
        message.vanishesIn === undefined
          ? undefined
          : { animationDuration: `${message.vanishesIn}ms` }
      }
    >
      <b>{message.author.name}</b>
      <p>{message.text}</p>
      <footer>
        {note && <span>{note}</span>}
        <time dateTime={new Date(message.sentAt).toISOString()}>
          {message.shownAt ?? clock(message.sentAt)}
        </time>
      </footer>
    </div>
  );
};
