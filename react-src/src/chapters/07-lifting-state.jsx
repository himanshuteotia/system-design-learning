import React, { useState } from "react";
import {
  Section,
  Callout,
  Summary,
  Figure,
  Segmented,
  CodeBlock,
  useStepper,
  StepControls,
  Diagram,
  Canvas,
  Box,
  Label,
  Arrow,
  Tree,
  Flow,
  Analogy,
  OneLine,
  Words,
} from "../kit";

/* ------------------------------------------------------------------ */
/* Fig 7.1 — siblings can't talk to each other                         */
/* ------------------------------------------------------------------ */

function SiblingsDiagram() {
  return (
    <Diagram
      number="7.1"
      title="Two siblings, no line between them"
      caption="SearchBar keeps the typed text in its own notebook. Results needs that text too, but there is no line from one sibling to the other."
    >
      <Canvas width={600} height={250}>
        <path d="M300,74 C300,120 140,110 140,158" fill="none" stroke="var(--border-strong)" strokeWidth="2" />
        <path d="M300,74 C300,120 460,110 460,158" fill="none" stroke="var(--border-strong)" strokeWidth="2" />
        <Box x={220} y={20} w={160} h={54} tone="purple" title="App" sub="the parent" />
        <Box x={40} y={160} w={200} h={64} tone="purple" title="🔎 SearchBar" sub={'📒 text: "app"'} />
        <Box x={360} y={160} w={200} h={64} tone="purple" title="📋 Results" sub="what was typed? 🤷" />

        <line x1={244} y1={192} x2={356} y2={192} stroke="var(--c-red)" strokeWidth="2.5" strokeDasharray="6 5" />
        <circle cx={300} cy={192} r={15} fill="var(--c-red-soft)" stroke="var(--c-red)" strokeWidth="2" />
        <Label x={300} y={198} size={17} weight={800} tone="red">
          ✕
        </Label>
        <Label x={300} y={240} size={12.5} weight={700} tone="red">
          siblings can't pass data to each other
        </Label>
      </Canvas>
    </Diagram>
  );
}

/* ------------------------------------------------------------------ */
/* Fig 7.2 — state moved up to the parent                              */
/* ------------------------------------------------------------------ */

function LiftedDiagram() {
  return (
    <Diagram
      number="7.2"
      title="Move the notebook up to the parent"
      caption="Now App owns the text. It sends the text down to both children (blue). When you type, SearchBar tells App (orange). App saves it, and both children get the new text."
    >
      <Canvas width={600} height={250}>
        <Box x={215} y={16} w={170} h={60} tone="purple" title="App" sub={'📒 text: "app"'} active />
        <Box x={30} y={172} w={190} h={60} tone="purple" title="🔎 SearchBar" sub="no notebook" />
        <Box x={380} y={172} w={190} h={60} tone="purple" title="📋 Results" sub="no notebook" />

        <Arrow from={[232, 78]} to={[104, 168]} tone="blue" animated />
        <Label x={140} y={112} anchor="end" size={12.5} weight={700} tone="blue">text ⬇</Label>

        <Arrow from={[166, 170]} to={[294, 80]} tone="orange" animated />
        <Label x={246} y={140} anchor="start" size={12.5} weight={700} tone="orange">tell parent ⬆</Label>

        <Arrow from={[368, 78]} to={[476, 168]} tone="blue" animated />
        <Label x={436} y={112} anchor="start" size={12.5} weight={700} tone="blue">text ⬇</Label>
      </Canvas>
      <Analogy
        items={[
          { emoji: "👪", real: "Two kids who need the same TV remote", react: "Two components that need the same state" },
          { emoji: "🧑", real: "A parent holds the remote", react: "The parent keeps the state" },
          { emoji: "🗣️", real: "“Mum, change the channel!”", react: "The child calls a function from the parent" },
        ]}
      />
    </Diagram>
  );
}

/* ------------------------------------------------------------------ */
/* Fig 7.3 — data down, events up (stepper)                            */
/* ------------------------------------------------------------------ */

const ROUND_TRIP = [
  { icon: "⌨️", title: "You type “a”", text: "You type into the SearchBar box.", tone: "orange" },
  { icon: "📣", title: "Tell the parent", text: 'SearchBar calls onChange("a"), a function App gave it.', tone: "orange" },
  { icon: "📒", title: "App saves it", text: 'App calls setText("a") on its own state.', tone: "purple" },
  { icon: "⬇️", title: "Pass it down", text: 'App redraws and sends text="a" to both children.', tone: "blue" },
  { icon: "🖥️", title: "Both update", text: "The box and the results both show “a”.", tone: "green" },
];

function RoundTripFlow() {
  const stepper = useStepper(ROUND_TRIP.length, { interval: 1300 });
  return (
    <Figure
      number="7.3"
      title="One trip up, one trip down"
      onReset={stepper.reset}
      controls={<StepControls stepper={stepper} total={ROUND_TRIP.length} />}
      caption="Press Play. The event goes up to the parent (orange). The new data comes back down to every child (blue)."
    >
      <Flow steps={ROUND_TRIP} active={stepper.step} onStep={stepper.setStep} />
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Fig 7.4 — two boxes that must stay in sync                          */
/* ------------------------------------------------------------------ */

const short = (s) => (s === "" ? "📒 (empty)" : `📒 "${s.length > 9 ? `${s.slice(0, 8)}…` : s}"`);

function SyncDemo() {
  const [mode, setMode] = useState("child");
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const [shared, setShared] = useState("");
  const [last, setLast] = useState(null);

  const lifted = mode === "parent";
  const valueA = lifted ? shared : a;
  const valueB = lifted ? shared : b;
  const touched = valueA !== "" || valueB !== "";
  const same = valueA === valueB;

  function type(which, v) {
    setLast(which);
    if (lifted) setShared(v);
    else if (which === "a") setA(v);
    else setB(v);
  }

  function reset(m = mode) {
    setMode(m);
    setA("");
    setB("");
    setShared("");
    setLast(null);
  }

  const tree = {
    id: "form",
    label: "Form",
    sub: lifted ? short(shared) : "no notebook",
    tone: "purple",
    children: [
      { id: "a", label: "Box A", sub: lifted ? "reads from parent" : short(a), tone: lifted ? "blue" : "orange" },
      { id: "b", label: "Box B", sub: lifted ? "reads from parent" : short(b), tone: lifted ? "blue" : "orange" },
    ],
  };

  const flows = lifted
    ? [
        { from: "form", to: "a", tone: "blue", offset: -30 },
        { from: "form", to: "b", tone: "blue", offset: 30 },
        ...(last ? [{ from: last, to: "form", tone: "orange", offset: last === "a" ? 30 : -30 }] : []),
      ]
    : [];

  return (
    <Figure
      number="7.4"
      title="Try it: two boxes, one text"
      onReset={() => reset()}
      controls={
        <Segmented
          label="Where is the state?"
          value={mode}
          onChange={(m) => reset(m)}
          options={[
            { value: "child", label: "In each box" },
            { value: "parent", label: "In the parent" },
          ]}
        />
      }
      caption={
        lifted
          ? "Type in either box. Both boxes read the same notebook in the parent, so they always match."
          : "Type in Box A. Box B doesn't change, because each box has its own notebook. Now switch to “In the parent”."
      }
    >
      <div className="ch07-stack">
        <Tree
          data={tree}
          highlight={lifted ? ["form"] : last ? [last] : []}
          flows={flows}
          nodeW={160}
          nodeH={54}
          gapX={70}
          gapY={90}
          maxWidth={440}
        />
        <div className="d-grid-2 ch07-boxes">
          {["a", "b"].map((w) => (
            <label key={w} className="d-col" style={{ gap: 4 }}>
              <span className="d-label">Box {w.toUpperCase()}</span>
              <input
                className="ch07-text"
                value={w === "a" ? valueA : valueB}
                onChange={(e) => type(w, e.target.value)}
                placeholder="type your name…"
              />
            </label>
          ))}
        </div>
        <div className="ch07-verdict" style={{ color: !touched ? "var(--text-muted)" : same ? "var(--c-green)" : "var(--c-red)" }}>
          {!touched ? "Type something…" : same ? "✅ Both boxes show the same text." : "❌ The boxes don't match."}
        </div>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Fig 7.5 / 7.6 — find the closest shared parent                      */
/* ------------------------------------------------------------------ */

const FIND_STEPS = [
  { icon: "🔍", title: "Who needs it?", text: "Find every component that uses this data.", tone: "orange" },
  { icon: "⬆️", title: "Walk up", text: "Go up the tree from each one.", tone: "purple" },
  { icon: "📒", title: "First shared parent", text: "The first parent they all share gets the state.", tone: "green" },
];

const SHOP = {
  id: "app",
  label: "App",
  children: [
    {
      id: "header",
      label: "Header",
      children: [
        { id: "logo", label: "Logo" },
        { id: "cartIcon", label: "🛒 CartIcon" },
      ],
    },
    {
      id: "main",
      label: "Main",
      children: [
        { id: "product", label: "ProductCard" },
        { id: "cartPanel", label: "CartPanel" },
      ],
    },
  ],
};

const SCENARIOS = {
  cart: {
    users: ["cartIcon", "cartPanel"],
    home: "app",
    text: "CartIcon and CartPanel both show the cart. They only meet at App, so the cart state lives in App. App passes it down through Header and Main.",
  },
  pick: {
    users: ["product", "cartPanel"],
    home: "main",
    text: "ProductCard and CartPanel both use it. Their first shared parent is Main, so the state lives in Main.",
  },
  logo: { users: ["logo"], home: "logo", text: "Only Logo uses it. No sharing needed, so the state stays inside Logo." },
};

function paint(node, sc) {
  const isUser = sc.users.includes(node.id);
  const isHome = node.id === sc.home;
  return {
    ...node,
    tone: isHome ? "green" : isUser ? "orange" : "gray",
    sub: isHome ? "📒 state here" : isUser ? "needs it" : undefined,
    children: node.children?.map((c) => paint(c, sc)),
  };
}

function WhereDemo() {
  const [pick, setPick] = useState("cart");
  const sc = SCENARIOS[pick];
  const onPath = new Set([sc.home, ...sc.users]);
  // Also keep the nodes between the users and the home bright.
  if (pick === "cart") ["header", "main"].forEach((id) => onPath.add(id));
  const all = ["app", "header", "main", "logo", "cartIcon", "product", "cartPanel"];
  return (
    <Figure
      number="7.6"
      title="Try it: where should the state live?"
      controls={
        <Segmented
          label="Who needs the data?"
          value={pick}
          onChange={setPick}
          options={[
            { value: "cart", label: "CartIcon + CartPanel" },
            { value: "pick", label: "ProductCard + CartPanel" },
            { value: "logo", label: "Only Logo" },
          ]}
        />
      }
      caption="Pick who needs the data. Orange boxes need it. The green box is the closest parent they share. That's where the state goes."
    >
      <div className="ch07-stack">
        <Tree
          data={paint(SHOP, sc)}
          highlight={[sc.home]}
          dim={all.filter((id) => !onPath.has(id))}
          nodeW={124}
          nodeH={52}
          gapX={16}
          gapY={46}
        />
        <p className="ch07-explain">{sc.text}</p>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Chapter                                                             */
/* ------------------------------------------------------------------ */

export const quiz = [
  {
    question: "Two sibling components need the same state. What do you do?",
    options: [
      "Copy the state into both",
      "Move the state up to their closest shared parent",
      "Send it from one sibling straight to the other",
      "Store it in a normal variable",
    ],
    answer: 1,
    explain: "Siblings can't pass data to each other. Put the state in their shared parent and pass it down to both.",
  },
  {
    question: "How does a child tell its parent that something changed?",
    options: [
      "It changes the parent's state directly",
      "It calls a function the parent gave it as a prop",
      "It reloads the page",
      "It can't",
    ],
    answer: 1,
    explain: "The parent passes a function down (like onChange). The child calls it. That's the “tell parent” trip up.",
  },
  {
    question: "In React, data goes ___ and events go ___.",
    options: ["up · down", "down · up", "sideways · down", "nowhere · everywhere"],
    answer: 1,
    explain: "Data travels down as props. Events travel up by calling functions from the parent.",
  },
];

export default function LiftingStateChapter() {
  return (
    <>
      <p className="lead">
        Sometimes two components need the <strong>same</strong> information. A search box and a results list both need the typed text. In
        this chapter you'll learn the simple fix: move the state up to their parent, and share it from there.
      </p>

      <Words
        items={[
          { word: "Parent / child", means: "A component inside another is its child. The outer one is the parent." },
          { word: "Siblings", means: "Two children of the same parent, side by side." },
          { word: "Lifting state up", means: "Moving state from a child up to its parent, so more than one child can use it." },
          { word: "Tell-parent function", means: "A function the parent passes down as a prop, so the child can say “something changed”. Often called a callback." },
        ]}
      />

      <Section id="problem" title="1. The problem: siblings can't talk">
        <p>
          Picture a page with a search box and a results list. You type in <strong>SearchBar</strong>. <strong>Results</strong> needs to
          know what you typed, so it can show matching items.
        </p>
        <p>
          If SearchBar keeps the text in its own state, Results can't see it. In React, data only travels <strong>down</strong>, from a
          parent to its children. There is no line between siblings.
        </p>
        <SiblingsDiagram />
        <OneLine>State inside one child is private. Its siblings can't read it.</OneLine>
      </Section>

      <Section id="lift" title="2. The fix: move the state up">
        <p>
          The fix is simple. Take the state out of SearchBar and put it in the parent, <strong>App</strong>. This is called{" "}
          <strong>lifting state up</strong>.
        </p>
        <p>
          Now App owns the text. It passes the text down to both children as props. It also passes down a function, so SearchBar can tell
          App when you type.
        </p>
        <LiftedDiagram />
        <CodeBlock
          label="App.jsx"
          highlight={[2]}
          code={`function App() {
  const [text, setText] = useState("");
  return (
    <>
      <SearchBar text={text} onChange={setText} />
      <Results text={text} />
    </>
  );
}`}
        />
        <OneLine>Put shared state in the parent. Pass it down to every child that needs it.</OneLine>
      </Section>

      <Section id="down-up" title="3. Data goes down, events go up">
        <p>Here is the full trip when you type one letter. It goes up once, then down once.</p>
        <RoundTripFlow />
        <p>
          The child doesn't own the text anymore. It just shows what the parent gives it, and calls <code className="inline">onChange</code>{" "}
          when you type:
        </p>
        <CodeBlock
          label="SearchBar.jsx"
          highlight={[3]}
          code={`function SearchBar({ text, onChange }) {
  return (
    <input value={text} onChange={(e) => onChange(e.target.value)} />
  );
}`}
        />
        <Callout type="info" title="A word you may hear: “controlled”">
          When a component gets its value from props (like SearchBar here), people call it <em>controlled</em>. It just means: the parent
          is in charge of the value. The child only shows it and reports changes.
        </Callout>
        <SyncDemo />
        <OneLine>Data flows down as props. Events flow up by calling the parent's function.</OneLine>
      </Section>

      <Section id="where" title="4. Where should the state live?">
        <p>
          In a big app, how do you pick the right parent? Don't just put everything in App. Put the state in the <strong>closest</strong>{" "}
          parent that all the users share.
        </p>
        <Diagram
          number="7.5"
          title="Three steps to find the spot"
          caption="Find who needs the data, walk up the tree, and stop at the first parent they all share."
        >
          <Flow steps={FIND_STEPS} />
        </Diagram>
        <WhereDemo />
        <Callout type="tip">Keep state as low in the tree as you can. Only move it up when another component needs it too.</Callout>
        <OneLine>State lives in the closest parent shared by everyone who needs it.</OneLine>
      </Section>

      <Summary
        title="Remember"
        items={[
          { term: "Siblings", def: "Can't pass data to each other directly." },
          { term: "Lifting state up", def: "Move shared state to the parent, then pass it down." },
          { term: "Data down", def: "The parent sends values to children as props." },
          { term: "Events up", def: "Children call a function from the parent to say “something changed”." },
          { term: "Where to put it", def: "In the closest parent that every user of the data shares." },
        ]}
      />
    </>
  );
}
