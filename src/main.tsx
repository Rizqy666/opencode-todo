import React from "react";
import ReactDOM from "react-dom/client";

import App from "./app/App";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);

requestAnimationFrame(() => {
  requestAnimationFrame(() => {
    const boot = document.getElementById("boot");
    if (!boot) return;
    window.setTimeout(() => {
      boot.classList.add("hide");
      window.setTimeout(() => boot.remove(), 260);
    }, 180);
  });
});
