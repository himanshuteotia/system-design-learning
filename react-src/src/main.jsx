import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./styles.css";

// No StrictMode: several diagrams log real effect runs, and double-invocation would confuse the lesson.
createRoot(document.getElementById("root")).render(<App />);
