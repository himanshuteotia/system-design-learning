import WhatIsReact, { quiz as q1 } from "./01-what-is-react";
import Components, { quiz as q2 } from "./02-components";
import Jsx, { quiz as q3 } from "./03-jsx";
import Props, { quiz as q4 } from "./04-props";
import State, { quiz as q5 } from "./05-state";
import ListsKeys, { quiz as q6 } from "./06-lists-keys";
import LiftingState, { quiz as q7 } from "./07-lifting-state";
import Effects, { quiz as q8 } from "./08-effects";
import Refs, { quiz as q9 } from "./09-refs";
import Context, { quiz as q10 } from "./10-context";
import HooksRules, { quiz as q11 } from "./11-hooks-rules";
import Performance, { quiz as q12 } from "./12-performance";
import Rendering, { quiz as q13 } from "./13-rendering";
import MemoHooks, { quiz as q14 } from "./14-memo-hooks";

export const PARTS = [
  {
    title: "The basics",
    chapters: [
      { id: "what-is-react", emoji: "⚛️", title: "What is React?", blurb: "What React is, and why it makes building screens easier.", minutes: 6, Component: WhatIsReact, quiz: q1 },
      { id: "components", emoji: "🧩", title: "Components: the building blocks", blurb: "Build the screen from small pieces, like LEGO bricks.", minutes: 7, Component: Components, quiz: q2 },
      { id: "jsx", emoji: "🔤", title: "JSX: HTML inside JavaScript", blurb: "The HTML-like code you write in React, and its simple rules.", minutes: 7, Component: Jsx, quiz: q3 },
    ],
  },
  {
    title: "Making things change",
    chapters: [
      { id: "props", emoji: "📦", title: "Props: data flows down", blurb: "Pass information from a parent piece to a child piece.", minutes: 6, Component: Props, quiz: q4 },
      { id: "state", emoji: "🔁", title: "State: a component's memory", blurb: "Give a component a memory so the screen can change.", minutes: 8, Component: State, quiz: q5 },
      { id: "lists-keys", emoji: "🗂️", title: "Lists & keys", blurb: "Show a list of things, and why each one needs a name tag.", minutes: 7, Component: ListsKeys, quiz: q6 },
      { id: "lifting-state", emoji: "⬆️", title: "Sharing state between pieces", blurb: "Let two pieces use the same information.", minutes: 7, Component: LiftingState, quiz: q7 },
    ],
  },
  {
    title: "More hooks",
    chapters: [
      { id: "effects", emoji: "⚡", title: "useEffect: do things after drawing", blurb: "Run code after the screen is drawn, and clean up after.", minutes: 8, Component: Effects, quiz: q8 },
      { id: "refs", emoji: "📌", title: "useRef: a hidden pocket", blurb: "Remember things without redrawing the screen.", minutes: 6, Component: Refs, quiz: q9 },
      { id: "context", emoji: "📡", title: "Context: share with everyone", blurb: "Share information with many pieces at once.", minutes: 7, Component: Context, quiz: q10 },
      { id: "hooks-rules", emoji: "📏", title: "Rules of Hooks", blurb: "Two simple rules for using hooks, and why.", minutes: 6, Component: HooksRules, quiz: q11 },
      { id: "memo-hooks", emoji: "🧠", title: "useMemo & useCallback", blurb: "Remember a slow answer, or keep the same function between redraws.", minutes: 9, Component: MemoHooks, quiz: q14 },
    ],
  },
  {
    title: "Under the hood",
    chapters: [
      { id: "rendering", emoji: "🎬", title: "How React renders, step by step", blurb: "The full journey from a click to pixels on the screen.", minutes: 12, Component: Rendering, quiz: q13 },
    ],
  },
  {
    title: "Speed",
    chapters: [
      { id: "performance", emoji: "🚀", title: "Redrawing & skipping work", blurb: "When React redraws, and how to skip extra work.", minutes: 8, Component: Performance, quiz: q12 },
    ],
  },
];

export const CHAPTERS = PARTS.flatMap((p, pi) => p.chapters.map((c) => ({ ...c, part: p.title, partIndex: pi })));
