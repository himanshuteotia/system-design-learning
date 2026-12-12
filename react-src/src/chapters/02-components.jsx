import React, { useState } from "react";
import {
  Section,
  Callout,
  Summary,
  Figure,
  Btn,
  Pill,
  CodeBlock,
  Diagram,
  Canvas,
  Box,
  Label,
  Arrow,
  Tree,
  Analogy,
  OneLine,
  Words,
} from "../kit";

/* ------------------------------------------------------------------ */
/* Diagram 2.1: a component is a function that returns what to show   */
/* ------------------------------------------------------------------ */

function FunctionDiagram() {
  return (
    <Diagram
      number="2.1"
      title="A component is a function that returns what to show"
      caption="You write a function. It gives back (returns) a description of what to show. React puts that on the screen."
    >
      <Canvas width={600} height={150}>
        <Box x={10} y={40} w={160} h={70} tone="purple" icon="📜" title="Greeting()" sub="your function" mono />
        <Arrow from={[170, 75]} to={[236, 75]} tone="purple" label="returns" animated />
        <Box x={240} y={40} w={160} h={70} tone="blue" title="<h1>Hello!</h1>" sub="what to show" mono />
        <Arrow from={[400, 75]} to={[466, 75]} tone="green" label="React" animated />
        <rect x={470} y={30} width={120} height={90} rx={12} fill="var(--bg-elev)" stroke="var(--c-green)" strokeWidth="2" />
        <circle cx={484} cy={44} r={4} fill="var(--c-red)" />
        <circle cx={496} cy={44} r={4} fill="var(--c-orange)" />
        <circle cx={508} cy={44} r={4} fill="var(--c-green)" />
        <Label x={530} y={92} size={24} weight={800}>Hello!</Label>
      </Canvas>
    </Diagram>
  );
}

/* ------------------------------------------------------------------ */
/* Diagram 2.2: capital letters                                        */
/* ------------------------------------------------------------------ */

function CapitalDiagram() {
  return (
    <Diagram
      number="2.2"
      title="Names start with a capital letter"
      caption="A capital letter tells React “this is my component”. A small letter makes React think it is a normal HTML tag, like <div>."
    >
      <Canvas width={600} height={180}>
        <Label x={100} y={18} size={13} weight={700}>You write</Label>
        <Label x={430} y={18} size={13} weight={700}>React thinks</Label>

        <Box x={20} y={30} w={160} h={56} tone="green" title="<Card />" sub="capital C" mono />
        <Arrow from={[180, 58]} to={[276, 58]} tone="green" animated />
        <Box x={280} y={30} w={300} h={56} tone="purple" icon="✅" title="Your Card component" sub="run the Card function" />

        <Box x={20} y={110} w={160} h={56} tone="red" title="<card />" sub="small c" mono />
        <Arrow from={[180, 138]} to={[276, 138]} tone="red" animated />
        <Box x={280} y={110} w={300} h={56} tone="red" icon="❌" title="An HTML tag called card" sub="your Card function never runs" dashed />
      </Canvas>
    </Diagram>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 2.3: screen split into boxes + matching tree                 */
/* ------------------------------------------------------------------ */

const PARTS = {
  app: { label: "App", tone: "purple", x: 5, y: 5, w: 330, h: 316 },
  header: { label: "Header", tone: "blue", x: 20, y: 32, w: 300, h: 86 },
  logo: { label: "Logo", tone: "blue", x: 32, y: 56, w: 108, h: 52, leaf: "🛍 MyShop" },
  search: { label: "SearchBar", tone: "blue", x: 152, y: 56, w: 156, h: 52, leaf: "🔍 Search…" },
  feed: { label: "Feed", tone: "green", x: 20, y: 128, w: 300, h: 184 },
  post1: { label: "Post", tone: "orange", x: 32, y: 152, w: 276, h: 72, leaf: "Ada: Hello! 👋" },
  post2: { label: "Post", tone: "orange", x: 32, y: 232, w: 276, h: 72, leaf: "Sam: I like React" },
};

const SCREEN_TREE = {
  id: "app",
  label: "App",
  tone: "purple",
  children: [
    {
      id: "header",
      label: "Header",
      tone: "blue",
      children: [
        { id: "logo", label: "Logo", tone: "blue" },
        { id: "search", label: "SearchBar", tone: "blue" },
      ],
    },
    {
      id: "feed",
      label: "Feed",
      tone: "green",
      children: [
        { id: "post1", label: "Post", tone: "orange" },
        { id: "post2", label: "Post", tone: "orange" },
      ],
    },
  ],
};

function ScreenPart({ id, part, on, onPick }) {
  const tone = `var(--c-${part.tone})`;
  return (
    <g onClick={(e) => { e.stopPropagation(); onPick(id); }} style={{ cursor: "pointer" }}>
      <rect
        x={part.x}
        y={part.y}
        width={part.w}
        height={part.h}
        rx={10}
        fill={on ? `var(--c-${part.tone}-soft)` : part.leaf ? "var(--bg-elev)" : "transparent"}
        stroke={on ? tone : "var(--border-strong)"}
        strokeWidth={on ? 3.5 : 1.5}
        strokeDasharray={on ? undefined : "5 4"}
        style={{ transition: "0.25s" }}
      />
      {part.leaf ? (
        <text x={part.x + 12} y={part.y + part.h / 2 + 10} fontSize={14} style={{ fill: "var(--text)" }}>
          {part.leaf}
        </text>
      ) : null}
      {(on || !part.leaf) && (
        <text
          x={part.x + part.w - 8}
          y={part.y + 16}
          textAnchor="end"
          fontSize={12}
          fontWeight={800}
          style={{ fill: on ? tone : "var(--text-muted)" }}
        >
          {part.label}
        </text>
      )}
    </g>
  );
}

function ScreenTreeDemo() {
  const [picked, setPicked] = useState("header");
  const order = ["app", "header", "feed", "logo", "search", "post1", "post2"];
  return (
    <Figure
      number="2.3"
      title="The screen and its tree"
      onReset={() => setPicked("header")}
      caption="Click a box in the tree (or a part of the screen). The matching part lights up on the other side. Boxes inside boxes on the screen = branches in the tree."
    >
      <div className="ch02-split">
        <div className="d-col">
          <span className="d-label">🖥️ The screen</span>
          <Canvas width={340} height={326}>
            {order.map((id) => (
              <ScreenPart key={id} id={id} part={PARTS[id]} on={picked === id} onPick={setPicked} />
            ))}
          </Canvas>
        </div>
        <div className="d-col">
          <span className="d-label">🌳 The component tree</span>
          <Tree data={SCREEN_TREE} highlight={[picked]} onSelect={setPicked} nodeW={84} nodeH={44} gapX={8} gapY={46} />
          <div className="ch02-picked">
            You picked <Pill tone={PARTS[picked].tone}>{PARTS[picked].label}</Pill>
          </div>
        </div>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Diagram 2.4: family tree                                            */
/* ------------------------------------------------------------------ */

function FamilyDiagram() {
  const line = (x1, y1, x2, y2) => {
    const my = (y1 + y2) / 2;
    return <path d={`M${x1},${y1} C${x1},${my} ${x2},${my} ${x2},${y2}`} fill="none" stroke="var(--border-strong)" strokeWidth="2" />;
  };
  return (
    <Diagram
      number="2.4"
      title="Parents, children and siblings"
      caption="Look at Feed. App is above it, so App is Feed's parent. The Posts are below it, so they are Feed's children. Header and Feed share a parent, so they are siblings. So are the three Posts."
    >
      <Canvas width={640} height={300}>
        {line(320, 56, 160, 110)}
        {line(320, 56, 484, 110)}
        {line(484, 162, 378, 210)}
        {line(484, 162, 484, 210)}
        {line(484, 162, 590, 210)}

        <Box x={250} y={6} w={140} h={50} tone="gray" icon="🧓" title="App" sub="Feed's parent" />
        <Box x={90} y={110} w={140} h={52} tone="pink" icon="🧑" title="Header" sub="Feed's sibling" />
        <Box x={414} y={110} w={140} h={52} tone="purple" icon="👩" title="Feed" sub="parent of the Posts" active />
        <Box x={330} y={210} w={96} h={50} tone="green" icon="🧒" title="Post" sub="Feed's child" />
        <Box x={436} y={210} w={96} h={50} tone="green" icon="🧒" title="Post" sub="Feed's child" />
        <Box x={542} y={210} w={96} h={50} tone="green" icon="🧒" title="Post" sub="Feed's child" />

        <path d="M334,270 L334,280 L636,280 L636,270" fill="none" stroke="var(--c-green)" strokeWidth="2" />
        <Label x={485} y={296} size={13} weight={700} tone="green">siblings: they share one parent</Label>
        <path d="M232,136 L410,136" fill="none" stroke="var(--c-pink)" strokeWidth="2" strokeDasharray="5 5" />
        <Label x={321} y={128} size={12} weight={700} tone="pink">siblings</Label>
      </Canvas>
      <Analogy
        items={[
          { emoji: "👪", real: "A family tree", react: "The component tree" },
          { emoji: "👩", real: "A parent", react: "The component that uses (contains) another" },
          { emoji: "🧒", real: "A child", react: "The component used inside it" },
        ]}
      />
    </Diagram>
  );
}

/* ------------------------------------------------------------------ */
/* Diagram 2.5 + Figure 2.6: cookie cutter → cookies                   */
/* ------------------------------------------------------------------ */

function CookieDiagram() {
  const cookies = [
    { y: 14, name: "#1" },
    { y: 84, name: "#2" },
    { y: 154, name: "#3" },
  ];
  return (
    <Diagram
      number="2.5"
      title="One cookie cutter, many cookies"
      caption="You write the Card component once (the cutter). Each time you use <Card />, you get a new copy on the screen (a cookie). Each copy is called an instance."
    >
      <Canvas width={600} height={224}>
        <Label x={110} y={58} size={13} weight={700} tone="purple">Made once</Label>
        <Box x={20} y={72} w={180} h={80} tone="purple" icon="🍪" title="Card" sub="the component" dashed />
        {cookies.map((c) => (
          <Arrow key={c.y} from={[200, 112]} to={[376, c.y + 26]} tone="purple" animated curve={c.y === 84 ? 0 : c.y < 84 ? -12 : 12} />
        ))}
        <Label x={260} y={210} size={12} weight={700} tone="purple">{"each <Card /> stamps one"}</Label>
        {cookies.map((c) => (
          <Box key={c.name} x={380} y={c.y} w={200} h={54} rx={27} tone="green" icon="🍪" title={`Card ${c.name}`} sub="an instance (a copy)" />
        ))}
      </Canvas>
      <Analogy
        items={[
          { emoji: "🔪", real: "Cookie cutter", react: "Component (written once)" },
          { emoji: "🍪", real: "Each cookie", react: "Instance (one copy on screen)" },
        ]}
      />
    </Diagram>
  );
}

function StampDemo() {
  const [count, setCount] = useState(2);
  return (
    <Figure
      number="2.6"
      title="Try it: stamp out cards"
      onReset={() => setCount(2)}
      controls={
        <>
          <Btn small variant="primary" onClick={() => setCount((c) => Math.min(6, c + 1))} disabled={count >= 6}>
            🍪 Add a &lt;Card /&gt;
          </Btn>
          <Btn small onClick={() => setCount((c) => Math.max(0, c - 1))} disabled={count === 0}>
            Remove one
          </Btn>
        </>
      }
      caption="Each click adds one more <Card /> to the code. One component, written once, makes as many copies as you like."
    >
      <div className="d-grid-2">
        <div className="d-col">
          <span className="d-label">📜 Your code</span>
          <pre className="ch02-code">
            {"<div>\n"}
            {Array.from({ length: count }, (_, i) => (
              <span key={i} className="ch02-code-line fade-in">{"  <Card />\n"}</span>
            ))}
            {"</div>"}
          </pre>
        </div>
        <div className="d-col">
          <span className="d-label">🖥️ The screen</span>
          <div className="ch02-cookies">
            {count === 0 && <span className="muted">No cards yet. Click “Add”.</span>}
            {Array.from({ length: count }, (_, i) => (
              <div key={i} className="ch02-cookie fade-in">
                <span>🍪</span>
                <strong>Card</strong>
                <span className="muted">#{i + 1}</span>
              </div>
            ))}
          </div>
          <div className="d-row">
            <Pill tone="purple">1 component</Pill>
            <Pill tone="green">{count} {count === 1 ? "instance" : "instances"}</Pill>
          </div>
        </div>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Chapter                                                             */
/* ------------------------------------------------------------------ */

export const quiz = [
  {
    question: "What does a component give back (return)?",
    options: ["A number", "A description of what to show on the screen", "A web address", "Nothing"],
    answer: 1,
    explain: "A component is a function that returns what to show, written in an HTML-like way.",
  },
  {
    question: "Which of these names works for a component?",
    options: ["card", "Card", "myCard", "card-box"],
    answer: 1,
    explain: "Component names start with a capital letter. With a small letter, React thinks it is an HTML tag.",
  },
  {
    question: "You write <Card /> three times on a page. How many instances are on the screen?",
    options: ["1", "3", "0", "It depends on the browser"],
    answer: 1,
    explain: "One component (the cookie cutter) can make many instances (cookies). Three uses = three instances.",
  },
];

export default function Components() {
  return (
    <>
      <p className="lead">
        In chapter 1 you saw that a React app is made of pieces called components. Now let's see what a component really is, and how
        components fit together, like <strong>boxes inside boxes</strong>.
      </p>

      <Words
        items={[
          { word: "Function", means: "A small piece of code that does a job and can give something back." },
          { word: "Instance", means: "One copy of a component on the screen." },
          { word: "Nesting", means: "Putting one thing inside another, like boxes inside boxes." },
          { word: "Tree", means: "A picture of which component is inside which. It looks like a family tree." },
        ]}
      />

      <Section id="function" title="1. A component is a function">
        <p>A component is just a JavaScript function. It has one job: give back (return) what should appear on the screen.</p>
        <p>React calls your function, takes what it returns, and shows it. That's all a component is.</p>
        <FunctionDiagram />
        <CodeBlock
          label="Greeting.jsx"
          highlight={[2]}
          code={`function Greeting() {
  return <h1>Hello!</h1>;
}`}
        />
        <p>
          One rule matters a lot: the name must start with a <strong>capital letter</strong>. Write <code className="inline">Greeting</code>, not{" "}
          <code className="inline">greeting</code>.
        </p>
        <CapitalDiagram />
        <OneLine>A component is a function with a Capital name that returns what to show.</OneLine>
      </Section>

      <Section id="nesting" title="2. Boxes inside boxes">
        <p>Big components are made of smaller ones. An App holds a Header and a Feed. The Header holds a Logo and a SearchBar. The Feed holds some Posts.</p>
        <p>
          If you draw this as a picture, you get a <strong>tree</strong>. The App is at the top. Each box points down to the boxes inside it.
        </p>
        <ScreenTreeDemo />
        <p>To put a component inside another one, you use it like a tag. Here the App uses Header and Feed:</p>
        <CodeBlock
          label="App.jsx"
          highlight={[4, 5]}
          code={`function App() {
  return (
    <div>
      <Header />
      <Feed />
    </div>
  );
}`}
        />
        <OneLine>You nest components like boxes. React sees them as a tree.</OneLine>
      </Section>

      <Section id="family" title="3. Parents, children and siblings">
        <p>We use family words to talk about the tree. They make it easy to say where a component sits.</p>
        <p>
          A <strong>parent</strong> is a component that has others inside it. Those inside are its <strong>children</strong>. Children of the same parent
          are <strong>siblings</strong>.
        </p>
        <FamilyDiagram />
        <Callout type="tip">
          These words matter later. In chapter 4, a parent will pass information down to its children. It always flows from the top of the
          tree downwards.
        </Callout>
        <OneLine>Parent = the box outside. Child = the box inside. Siblings = boxes side by side.</OneLine>
      </Section>

      <Section id="reuse" title="4. Make it once, use it many times">
        <p>
          The best part of components: you write one once and use it as many times as you want. Think of a cookie cutter. You make the cutter one
          time, then stamp out lots of cookies.
        </p>
        <p>
          The component is the cutter. Each copy on the screen is an <strong>instance</strong>.
        </p>
        <CookieDiagram />
        <StampDemo />
        <CodeBlock
          label="App.jsx"
          highlight={[4, 5, 6]}
          code={`function App() {
  return (
    <div>
      <Card />
      <Card />
      <Card />
    </div>
  );
}`}
        />
        <Callout type="key">
          Right now every Card looks the same. In chapter 4 you'll learn to give each one different words, like a name. That's called props.
        </Callout>
        <OneLine>One component, many instances. Write it once, use it everywhere.</OneLine>
      </Section>

      <Summary
        title="Remember"
        items={[
          { term: "Component", def: "A function that returns what to show on the screen." },
          { term: "Capital letter", def: "Component names start with one: Card, not card." },
          { term: "Nesting", def: "Components go inside other components, like boxes inside boxes." },
          { term: "Tree", def: "The picture of which component is inside which. App is at the top." },
          { term: "Parent / child", def: "The parent holds the child. Siblings share the same parent." },
          { term: "Instance", def: "One copy of a component on the screen. One component can make many." },
        ]}
      />
    </>
  );
}
