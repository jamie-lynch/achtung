import { EIGHT, type RoomState } from "../../shared/protocol.ts";

/** Fills a segment per message, then drains again while a surprise is running. */
export const Eight = ({ state: { count, effect } }: { state: RoomState }) => {
  const lit = effect ? effect.left : count;
  const label = effect
    ? `${effect.name}: ${effect.left} of ${EIGHT} messages left`
    : `${count} of ${EIGHT} messages until something happens`;
  return (
    <svg className="eight" viewBox="4 2 112 208" role="img" aria-label={label}>
      {Array.from({ length: EIGHT }, (_, i) => {
        const top = i < 4;
        return (
          <circle
            key={i}
            cx="60"
            cy={top ? 56 : 150}
            r={top ? 42 : 48}
            pathLength="4"
            strokeDasharray=".9 3.1"
            strokeDashoffset={-(i % 4)}
            className={i < lit ? (effect ? "hot" : "lit") : undefined}
          />
        );
      })}
    </svg>
  );
};
