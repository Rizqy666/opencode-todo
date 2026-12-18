import React from "react";
import ReactDOM from "react-dom/client";

import App from "./app/App";
import { hideBootSplash } from "./lib/boot";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);

window.setTimeout(() => hideBootSplash(), 45000);
