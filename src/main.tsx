import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./styles.css";

// When the site is shown inside the laptop screen on the intro, hide its scrollbar
if (window.self !== window.top) document.documentElement.classList.add("embedded");

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
