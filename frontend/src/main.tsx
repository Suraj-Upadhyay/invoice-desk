import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { AiConnect } from "@tensorpass/aiconnect";
import { AiConnectProvider } from "@tensorpass/aiconnect-react";
import "./global.css";
import "@tensorpass/aiconnect-react/styles.css";
import { App } from "@/App";

const client = new AiConnect({ siteKey: import.meta.env.VITE_TENSORPASS_SITE_KEY });

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AiConnectProvider client={client} locale="en">
      <App />
    </AiConnectProvider>
  </StrictMode>,
);
