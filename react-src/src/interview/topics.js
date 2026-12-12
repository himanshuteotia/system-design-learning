// Interview topics, in the order they appear on the page.
export const TOPICS = [
  { id: "basics", emoji: "🧱", title: "Basics", blurb: "JSX, components, props, state, keys." },
  { id: "rendering", emoji: "🖼️", title: "How rendering works", blurb: "Render, commit, the virtual DOM, batching." },
  { id: "hooks", emoji: "🪝", title: "Hooks", blurb: "useState, useEffect, useRef, useMemo and friends." },
  { id: "performance", emoji: "🚀", title: "Performance", blurb: "Making React apps fast, and measuring first." },
  { id: "state", emoji: "🗃️", title: "State management", blurb: "Lifting state, context, Redux, server data." },
  { id: "advanced", emoji: "🧠", title: "Advanced", blurb: "Error boundaries, portals, Suspense, SSR, React 18/19." },
  { id: "ecosystem", emoji: "🧰", title: "Ecosystem & tooling", blurb: "Testing, TypeScript, routing, styling, security." },
  { id: "coding", emoji: "💻", title: "Coding questions", blurb: "Small tasks interviewers ask you to build or fix." },
];

export const LEVELS = {
  easy: { label: "Easy", tone: "green" },
  medium: { label: "Medium", tone: "orange" },
  hard: { label: "Hard", tone: "red" },
};
