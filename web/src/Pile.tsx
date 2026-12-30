import Matter from "matter-js";
import { useEffect, useLayoutEffect, useRef } from "react";
import type { ChatMessage, Entry } from "../../shared/protocol.ts";
import { Bubble } from "./Bubble.tsx";

const { Bodies, Body, Composite, Engine } = Matter;
const STEP = 1000 / 60;
const PILE_SIZE = 12;

type PileProps = { entries: Entry[]; meId: string | undefined };

/** The message log while gravity is on: real boxes, really falling. */
export const Pile = ({ entries, meId }: PileProps) => {
  const box = useRef<HTMLDivElement>(null);
  const world = useRef<{ engine: Matter.Engine; bodies: Map<string, Matter.Body> } | null>(null);
  const messages = entries
    .filter((e): e is ChatMessage => e.kind === "message" && e.whisper?.role !== "hidden")
    .slice(-PILE_SIZE);
  const ids = messages.map((m) => m.id).join();

  // Before the effect below, so there is a floor by the time anything falls.
  useLayoutEffect(() => {
    const el = box.current!;
    const engine = Engine.create({ enableSleeping: true });
    const bodies = new Map<string, Matter.Body>();
    world.current = { engine, bodies };

    let edges: Matter.Body[] = [];
    const enclose = () => {
      const { clientWidth: w, clientHeight: h } = el;
      Composite.remove(engine.world, edges);
      const fixed = { isStatic: true };
      edges = [
        Bodies.rectangle(w / 2, h + 50, w + 400, 100, fixed),
        Bodies.rectangle(-50, h / 2, 100, h * 10, fixed),
        Bodies.rectangle(w + 50, h / 2, 100, h * 10, fixed),
      ];
      Composite.add(engine.world, edges);
      for (const body of bodies.values()) {
        Body.setPosition(body, {
          x: Math.min(Math.max(body.position.x, 40), w - 40),
          y: Math.min(body.position.y, h - 40),
        });
        Matter.Sleeping.set(body, false);
      }
    };
    enclose();
    const resized = new ResizeObserver(enclose);
    resized.observe(el);

    const place = () => {
      for (const child of el.children) {
        const body = bodies.get((child as HTMLElement).dataset.id!);
        if (body)
          (child as HTMLElement).style.transform =
            `translate(${body.position.x}px, ${body.position.y}px) rotate(${body.angle}rad) translate(-50%, -50%)`;
      }
    };

    // Fixed steps, so it falls at the same speed on any screen.
    let frame = 0;
    let last = performance.now();
    let owed = 0;
    const tick = (now: number) => {
      owed = Math.min(owed + now - last, 100);
      last = now;
      for (; owed >= STEP; owed -= STEP) Engine.update(engine, STEP);
      place();
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      resized.disconnect();
      Engine.clear(engine);
      world.current = null;
    };
  }, []);

  useEffect(() => {
    const { engine, bodies } = world.current!;
    const el = box.current!;
    const children = [...el.children] as HTMLElement[];
    const present = new Set(children.map((c) => c.dataset.id!));
    for (const [id, body] of bodies)
      if (!present.has(id)) {
        Composite.remove(engine.world, body);
        bodies.delete(id);
      }

    const firstDrop = bodies.size === 0;
    let y = el.clientHeight;
    for (const child of children.reverse()) {
      const id = child.dataset.id!;
      if (bodies.has(id)) continue;
      const { offsetWidth: w, offsetHeight: h } = child;
      y -= h + 8;
      const mine = child.dataset.mine === "true";
      const body = Bodies.rectangle(
        mine ? el.clientWidth - w / 2 - 4 : w / 2 + 4,
        // The first lot fall from where they were; later ones drop in from above.
        firstDrop ? y - h / 2 : -h,
        w,
        h,
        { restitution: 0.25, friction: 0.4, chamfer: { radius: 12 } },
      );
      Body.setAngularVelocity(body, (Math.random() - 0.5) * 0.12);
      Body.setVelocity(body, { x: (Math.random() - 0.5) * 6, y: 0 });
      bodies.set(id, body);
      Composite.add(engine.world, body);
    }
    for (const body of bodies.values()) Matter.Sleeping.set(body, false);

    if (matchMedia("(prefers-reduced-motion: reduce)").matches)
      for (let i = 0; i < 400; i++) Engine.update(engine, STEP);
  }, [ids]);

  return (
    <div className="logwrap">
      <div className="pile" ref={box} role="log" aria-label="Messages">
        {messages.map((m) => (
          <div key={m.id} data-id={m.id} data-mine={m.author.id === meId}>
            <Bubble message={m} mine={m.author.id === meId} />
          </div>
        ))}
      </div>
    </div>
  );
};
