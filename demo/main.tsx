import "@fontsource-variable/rubik";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "../web/src/styles.css";
import "../web/src/effects.css";
import { Demo } from "./Demo.tsx";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Demo />
  </StrictMode>,
);
