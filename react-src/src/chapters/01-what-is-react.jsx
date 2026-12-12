import React, { useState } from "react";
import {
  Section,
  Callout,
  Summary,
  Figure,
  Btn,
  Segmented,
  Slider,
  Flash,
  Pill,
  CodeBlock,
  useStepper,
  StepControls,
  Diagram,
  Canvas,
  Box,
  Label,
  Arrow,
  Flow,
  Analogy,
  OneLine,
  Words,
} from "../kit";

/* ------------------------------------------------------------------ */
/* Diagram: a web page is made of pieces                               */
/* ------------------------------------------------------------------ */

function PagePiecesDiagram() {
  const [show, setShow] = useState(true);
  return (
    <Figure
      number="1.1"
      title="A web page is built from pieces"
      controls={<Segmented value={show} onChange={setShow} options={[{ value: false, label: "What you see" }, { value: true, label: "What React sees" }]} />}
      caption="Switch between the two views. You see one page. React sees separate pieces (called components) put together."
    >
      <Canvas width={560} height={330}>
        <rect x={10} y={10} width={540} height={310} rx={14} fill="var(--bg)" stroke="var(--border-strong)" strokeWidth="2" />
        <circle cx={30} cy={28} r={5} fill="var(--c-red)" />
        <circle cx={46} cy={28} r={5} fill="var(--c-orange)" />
        <circle cx={62} cy={28} r={5} fill="var(--c-green)" />
        {show ? (
          <>
            <Box x={26} y={46} w={508} h={46} tone="blue" title="Header" sub="logo + search" />
            <Box x={26} y={104} w={130} h={160} tone="green" title="Menu" sub="links" />
            <Box x={170} y={104} w={364} h={46} tone="purple" title="Post" sub="one post" />
            <Box x={170} y={161} w={364} h={46} tone="purple" title="Post" sub="same piece, used again" />
            <Box x={170} y={218} w={364} h={46} tone="purple" title="Post" sub="and again" />
            <Box x={26} y={276} w={508} h={34} tone="gray" title="Footer" />
          </>
        ) : (
          <>
            <Label x={40} y={76} anchor="start" size={20} weight={800}>🛍 MyShop</Label>
            <rect x={340} y={58} width={180} height={28} rx={8} fill="var(--bg-sunken)" stroke="var(--border)" />
            <Label x={352} y={77} anchor="start" size={12}>Search…</Label>
            <Label x={40} y={130} anchor="start" size={14}>🏠 Home</Label>
            <Label x={40} y={156} anchor="start" size={14}>⭐ Saved</Label>
            <Label x={40} y={182} anchor="start" size={14}>⚙️ Settings</Label>
            {["Ada: Hello world! 👋", "Linus: I love React", "Grace: Pieces are fun"].map((t, i) => (
              <g key={t}>
                <rect x={170} y={104 + i * 57} width={364} height={46} rx={10} fill="var(--bg-elev)" stroke="var(--border)" />
                <Label x={186} y={132 + i * 57} anchor="start" size={14}>{t}</Label>
              </g>
            ))}
            <Label x={280} y={298} size={12}>© 2026 MyShop</Label>
          </>
        )}
      </Canvas>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Diagram: old way vs React way                                       */
/* ------------------------------------------------------------------ */

function OldVsNewDiagram() {
  return (
    <Diagram
      number="1.2"
      title="Who updates the screen?"
      caption="The old way: you change every part of the screen yourself, one by one. The React way: you change the data, and React updates the screen for you."
    >
      <Canvas width={600} height={300}>
        <Label x={150} y={20} size={15} weight={800} tone="red">😓 The old way</Label>
        <Box x={60} y={36} w={180} h={44} tone="gray" icon="📩" title="New message!" />
        <Arrow from={[150, 80]} to={[150, 108]} tone="gray" />
        <Box x={20} y={110} w={260} h={40} tone="orange" title="You: change the number" />
        <Arrow from={[150, 150]} to={[150, 172]} tone="gray" />
        <Box x={20} y={174} w={260} h={40} tone="orange" title="You: add the new row" />
        <Arrow from={[150, 214]} to={[150, 236]} tone="gray" />
        <Box x={20} y={238} w={260} h={50} tone="red" title="You: update the title…" sub="oops, forgot this one ❌" dashed />

        <line x1={300} y1={20} x2={300} y2={290} stroke="var(--border)" strokeDasharray="4 6" />

        <Label x={450} y={20} size={15} weight={800} tone="green">😎 The React way</Label>
        <Box x={360} y={36} w={180} h={44} tone="gray" icon="📩" title="New message!" />
        <Arrow from={[450, 80]} to={[450, 108]} tone="gray" />
        <Box x={330} y={110} w={240} h={48} tone="blue" title="You: change the data" sub="one line of code" />
        <Arrow from={[450, 158]} to={[450, 196]} tone="green" animated />
        <Label x={462} y={182} anchor="start" size={12} weight={700} tone="green">React takes over</Label>
        <Box x={330} y={198} w={240} h={90} tone="green" title="React updates it all" sub="number ✓  row ✓  title ✓" />
      </Canvas>
    </Diagram>
  );
}

/* ------------------------------------------------------------------ */
/* Interactive: try both ways                                          */
/* ------------------------------------------------------------------ */

const SENDERS = ["Sam", "Priya", "Leo", "Mia", "Omar", "Yuki"];
let nextId = 3;
const initialMessages = () => [
  { id: 2, from: "Priya", read: false },
  { id: 1, from: "Sam", read: true },
];

function InboxDemo() {
  const [mode, setMode] = useState("old");
  const [messages, setMessages] = useState(initialMessages);
  const [titleCount, setTitleCount] = useState(1); // what the title shows; the "old way" forgets to update it
  const [steps, setSteps] = useState([]);

  const unread = messages.filter((m) => !m.read).length;
  const shownTitle = mode === "react" ? unread : titleCount;
  const broken = shownTitle !== unread;

  function addMessage() {
    const msg = { id: nextId++, from: SENDERS[nextId % SENDERS.length], read: false };
    setMessages([msg, ...messages]);
    if (mode === "old") {
      setSteps([
        { done: true, text: `Add a new row for ${msg.from}'s message` },
        { done: true, text: `Change the red badge to ${unread + 1}` },
        { done: false, text: `Change the title to "Inbox (${unread + 1})"` },
      ]);
    } else {
      setTitleCount(unread + 1);
      setSteps([
        { done: true, text: "You: add the message to the data" },
        { done: true, react: true, text: "React: updates the row, badge and title for you" },
      ]);
    }
  }

  function readAll() {
    setMessages(messages.map((m) => ({ ...m, read: true })));
    if (mode === "react") setTitleCount(0);
    setSteps(
      mode === "old"
        ? [
            { done: true, text: "Make every row look 'read'" },
            { done: true, text: "Hide the red badge" },
            { done: false, text: 'Change the title back to "Inbox"' },
          ]
        : [
            { done: true, text: "You: mark all messages as read in the data" },
            { done: true, react: true, text: "React: updates the rows, badge and title for you" },
          ]
    );
  }

  function reset(m = mode) {
    setMode(m);
    setMessages(initialMessages());
    setTitleCount(1);
    setSteps([]);
  }

  return (
    <Figure
      number="1.3"
      title="Try it: update an inbox both ways"
      onReset={() => reset()}
      controls={
        <Segmented
          value={mode}
          onChange={(m) => reset(m)}
          options={[
            { value: "old", label: "😓 Old way (by hand)" },
            { value: "react", label: "😎 React way" },
          ]}
        />
      }
      caption={
        mode === "old"
          ? "Click “New message”. In the old way you must remember every change. Here we 'forgot' to update the title, so the screen is now wrong."
          : "Now the React way. You only change the data, and React keeps every part of the screen correct."
      }
    >
      <div className="d-grid-2">
        <div className="d-col">
          <div className="d-row">
            <Btn small variant="primary" onClick={addMessage}>📩 New message</Btn>
            <Btn small onClick={readAll} disabled={!unread}>✓ Read all</Btn>
          </div>
          <div style={{ border: `2px solid ${broken ? "var(--c-red)" : "var(--border)"}`, borderRadius: 12, overflow: "hidden", transition: ".2s" }}>
            <div style={{ display: "flex", justifyContent: "space-between", padding: "10px 14px", background: "var(--bg-sunken)", borderBottom: "1px solid var(--border)" }}>
              <strong>Inbox{shownTitle ? ` (${shownTitle})` : ""}</strong>
              {unread > 0 && <Pill tone="red">{unread} new</Pill>}
            </div>
            {messages.map((m) => (
              <div key={m.id} className="fade-in" style={{ padding: "8px 14px", borderBottom: "1px solid var(--border)", fontSize: 14, fontWeight: m.read ? 400 : 700, color: m.read ? "var(--text-muted)" : "var(--text)" }}>
                {m.read ? "✉️" : "🔵"} Message from {m.from}
              </div>
            ))}
          </div>
          {broken && (
            <div className="fade-in" style={{ color: "var(--c-red)", fontWeight: 700, fontSize: 14.5 }}>
              ❌ The title says {shownTitle}, but there {unread === 1 ? "is" : "are"} {unread} new. The screen is wrong!
            </div>
          )}
        </div>
        <div className="d-col">
          <span className="d-label">{mode === "old" ? "Your to-do list for that click" : "What happened"}</span>
          <div className="d-col" style={{ gap: 8 }}>
            {steps.length === 0 && <span className="muted">Click a button on the left…</span>}
            {steps.map((s, i) => (
              <div
                key={`${s.text}-${i}`}
                className={`d-box fade-in tone-${s.react ? "green" : s.done ? "blue" : "red"}`}
                style={{ animationDelay: `${i * 120}ms`, animationFillMode: "backwards", fontSize: 14.5 }}
              >
                {s.done ? "✅" : "❌"} {s.text}
                {!s.done && <strong> (forgot!)</strong>}
              </div>
            ))}
          </div>
        </div>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Diagram + interactive: a component is a recipe                     */
/* ------------------------------------------------------------------ */

function RecipeDiagram() {
  return (
    <Diagram
      number="1.4"
      title="Data goes in, screen comes out"
      caption="A component is like a recipe. Give it the same ingredients (data) and you always get the same cake (screen)."
    >
      <Canvas width={600} height={150}>
        <Box x={10} y={40} w={150} h={70} tone="blue" icon="🧾" title="Data" sub="name, cart, likes…" />
        <Arrow from={[160, 75]} to={[220, 75]} tone="blue" animated />
        <Box x={224} y={30} w={150} h={90} tone="purple" icon="📜" title="Component" sub="the recipe" />
        <Arrow from={[374, 75]} to={[436, 75]} tone="purple" animated />
        <Box x={440} y={40} w={150} h={70} tone="green" icon="🖥️" title="Screen" sub="what people see" />
      </Canvas>
      <Analogy
        items={[
          { emoji: "🥚", real: "Ingredients", react: "Data" },
          { emoji: "📜", real: "Recipe", react: "Component" },
          { emoji: "🎂", real: "Cake", react: "What you see on screen" },
        ]}
      />
    </Diagram>
  );
}

function MiniShop({ state }) {
  const dark = state.theme === "dark";
  return (
    <div style={{ borderRadius: 12, padding: "12px 14px", background: dark ? "#1b1d23" : "#ffffff", color: dark ? "#eef0f4" : "#1f2328", border: `1px solid ${dark ? "#353946" : "#e3e0d8"}`, minWidth: 200, transition: "background .3s, color .3s" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <strong>🛍 Shop</strong>
        <span style={{ position: "relative", fontSize: 20 }}>
          🛒
          {state.cart > 0 && (
            <span style={{ position: "absolute", top: -6, right: -10, background: "#e5484d", color: "white", fontSize: 11, fontWeight: 700, borderRadius: 99, padding: "0 6px", lineHeight: "17px" }}>{state.cart}</span>
          )}
        </span>
      </div>
      <div style={{ marginTop: 10, fontSize: 14 }}>
        {state.user ? (
          <span>👋 Hi, <strong>{state.user}</strong>!</span>
        ) : (
          <span style={{ background: "#2f6fde", color: "white", padding: "4px 10px", borderRadius: 7, fontSize: 13 }}>Sign in</span>
        )}
      </div>
    </div>
  );
}

function RecipeDemo() {
  const initial = { user: null, cart: 0, theme: "light" };
  const [state, setState] = useState(initial);
  const set = (patch) => setState((s) => ({ ...s, ...patch }));
  const key = JSON.stringify(state);
  return (
    <Figure
      number="1.5"
      title="Try it: change the data, watch the screen"
      onReset={() => setState(initial)}
      caption="Change the data on the left. The recipe runs again and the screen on the right updates by itself. You never touch the screen directly."
    >
      <div className="ch01-recipe">
        <div className="d-col">
          <span className="d-label">🧾 Data</span>
          <Segmented label="user" value={state.user} onChange={(user) => set({ user })} options={[{ value: null, label: "nobody" }, { value: "Ada", label: "Ada" }]} />
          <Slider label="cart" min={0} max={5} value={state.cart} onChange={(cart) => set({ cart })} />
          <Segmented label="theme" value={state.theme} onChange={(theme) => set({ theme })} options={["light", "dark"]} />
        </div>
        <div className="ch01-arrow">→</div>
        <Flash trigger={key} color="purple" className="d-box tone-purple" style={{ textAlign: "center", padding: "14px 16px", borderRadius: 14 }}>
          <div style={{ fontSize: 26 }}>📜</div>
          <strong>Component</strong>
          <div className="muted" style={{ fontSize: 12.5 }}>runs again</div>
        </Flash>
        <div className="ch01-arrow">→</div>
        <div className="d-col">
          <span className="d-label">🖥️ Screen</span>
          <Flash trigger={key} color="green" style={{ borderRadius: 12 }}>
            <MiniShop state={state} />
          </Flash>
        </div>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Flow: what happens when you click                                   */
/* ------------------------------------------------------------------ */

const CLICK_STEPS = [
  { icon: "👆", title: "You click", text: "Someone clicks “Add to cart”.", tone: "blue" },
  { icon: "🧾", title: "Data changes", text: "Your code changes the data: cart goes from 2 to 3.", tone: "orange" },
  { icon: "📜", title: "Recipe runs again", text: "React runs your component again with the new data.", tone: "purple" },
  { icon: "🔍", title: "React compares", text: "React checks what is different. Only the number changed.", tone: "pink" },
  { icon: "🖥️", title: "Screen updates", text: "React changes just that number. Nothing else.", tone: "green" },
];

function ClickFlow() {
  const stepper = useStepper(CLICK_STEPS.length, { interval: 1400 });
  return (
    <Figure
      number="1.6"
      title="What happens when you click a button"
      onReset={stepper.reset}
      controls={<StepControls stepper={stepper} total={CLICK_STEPS.length} />}
      caption="Press Play, or click any step. You only write the code for step 2. React does steps 3, 4 and 5 for you."
    >
      <Flow steps={CLICK_STEPS} active={stepper.step} onStep={stepper.setStep} />
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Chapter                                                             */
/* ------------------------------------------------------------------ */

export const quiz = [
  {
    question: "What is React used for?",
    options: ["Storing data in a database", "Building the part of an app that people see and click", "Making computers faster", "Sending emails"],
    answer: 1,
    explain: "React builds the screens of an app: the buttons, text and pictures.",
  },
  {
    question: "With React, how do you change what's on the screen?",
    options: ["Change the screen by hand, piece by piece", "Change the data, and React updates the screen", "Reload the whole page", "Restart the app"],
    answer: 1,
    explain: "You change the data. React works out what on the screen needs to change.",
  },
  {
    question: "A component is most like…",
    options: ["A recipe: same ingredients in, same result out", "A database", "A web browser", "A picture file"],
    answer: 0,
    explain: "Give a component the same data and it always shows the same thing.",
  },
];

export default function WhatIsReact() {
  return (
    <>
      <p className="lead">
        React is a tool for building the part of an app that people <strong>see and click</strong>. You build the screen out of small
        pieces, like LEGO bricks. When your data changes, React updates the screen for you.
      </p>

      <Words
        items={[
          { word: "Component", means: "One piece of the screen, like a button, a menu, or a post." },
          { word: "Data", means: "The information your app shows, like a name or how many items are in a cart." },
          { word: "Render", means: "React drawing (or redrawing) a component on the screen." },
        ]}
      />

      <Section id="pieces" title="1. A page is made of pieces">
        <p>Look at any website. It looks like one big page, but you can split it into parts: a header at the top, a menu on the side, and some posts in the middle.</p>
        <p>
          In React, each part is called a <strong>component</strong>. You build each piece once, then put the pieces together. You can use the same
          piece many times, like the three posts below.
        </p>
        <PagePiecesDiagram />
        <Analogy
          items={[
            { emoji: "🧱", real: "LEGO bricks", react: "Components" },
            { emoji: "🏰", real: "The finished LEGO castle", react: "Your app" },
          ]}
        />
        <OneLine>A React app is a set of small pieces (components) put together.</OneLine>
      </Section>

      <Section id="why" title="2. Why use React?">
        <p>Apps change all the time. A new message arrives. Someone likes a post. An item goes in the cart. Every time, the screen has to show the change.</p>
        <p>
          <strong>Without React</strong>, you update the screen yourself. You find each spot that needs to change and fix it, one by one. Miss one
          spot, and the screen shows the wrong thing.
        </p>
        <p>
          <strong>With React</strong>, you just change the data. React finds every spot that needs to change and updates it for you.
        </p>
        <OldVsNewDiagram />
        <InboxDemo />
        <Callout type="analogy">
          The old way is like giving a taxi driver every turn: “left here, right there, straight on…”. The React way is just telling them the
          address. React knows the roads.
        </Callout>
        <OneLine>You change the data. React keeps the screen correct.</OneLine>
      </Section>

      <Section id="recipe" title="3. The big idea: a component is a recipe">
        <p>A component is a small function. It takes data in and gives back what the screen should look like. Same data in, same screen out, every time.</p>
        <RecipeDiagram />
        <RecipeDemo />
        <p>
          Here is a tiny component. Don't worry about the details yet. Just notice that it uses the data (<code className="inline">name</code>) to decide
          what to show:
        </p>
        <CodeBlock
          label="Greeting.jsx"
          highlight={[2]}
          code={`function Greeting({ name }) {
  return <h1>Hello, {name}!</h1>;
}

// <Greeting name="Ada" />   shows:  Hello, Ada!
// <Greeting name="Sam" />   shows:  Hello, Sam!`}
        />
        <OneLine>Same data in → same screen out.</OneLine>
      </Section>

      <Section id="click" title="4. What happens when you click">
        <p>Let's put it together. Here is everything that happens when someone clicks a button in a React app. Most of the work is done by React, not by you.</p>
        <ClickFlow />
        <Callout type="key">
          React only changes the parts of the screen that are different. If only one number changed, only that number is updated. That's why
          React apps feel fast.
        </Callout>
        <OneLine>Click → data changes → React redraws only what changed.</OneLine>
      </Section>

      <Summary
        title="Remember"
        items={[
          { term: "React", def: "A tool for building the screens of an app." },
          { term: "Component", def: "One piece of the screen. You build pieces and put them together." },
          { term: "Data", def: "The information your app shows. Change it, and the screen follows." },
          { term: "Render", def: "React drawing a component on the screen." },
          { term: "The big idea", def: "You change the data. React updates the screen for you." },
        ]}
      />
    </>
  );
}
