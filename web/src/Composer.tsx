import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { countWords, EIGHT, MAX_LENGTH } from "../../shared/protocol.ts";

type ComposerProps = {
  connected: boolean;
  counting: boolean;
  refused: { text: string; reason: string } | null;
  onSend: (text: string) => boolean;
};

export const Composer = ({ connected, counting, refused, onSend }: ComposerProps) => {
  const [text, setText] = useState("");
  const field = useRef<HTMLTextAreaElement>(null);
  const words = countWords(text);

  // Give a refused message back, unless something new has been started since.
  useEffect(() => {
    if (refused) setText((current) => current || refused.text);
  }, [refused]);

  const send = () => {
    if (text.trim() && onSend(text)) setText("");
    field.current?.focus();
  };

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      send();
    }
  };

  return (
    <form
      className="composer"
      onSubmit={(event) => {
        event.preventDefault();
        send();
      }}
    >
      <p className="hint" role="status">
        {!connected
          ? "Connecting…"
          : (refused?.reason ?? (counting ? `${words} of ${EIGHT} words` : ""))}
      </p>
      <textarea
        ref={field}
        aria-label="Message"
        placeholder="Say something"
        rows={1}
        maxLength={MAX_LENGTH}
        value={text}
        onChange={(event) => setText(event.target.value)}
        onKeyDown={onKeyDown}
        autoFocus
      />
      <button disabled={!connected || !text.trim()}>Send</button>
    </form>
  );
};
