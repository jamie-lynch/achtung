import "@fontsource-variable/rubik";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { FRONT_ROOM } from "../../shared/protocol.ts";
import { App } from "./App.tsx";
import "./styles.css";
import "./effects.css";

const room = location.pathname.match(/^\/r\/([^/]+)/)?.[1] ?? FRONT_ROOM;

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App room={room} />
  </StrictMode>,
);
