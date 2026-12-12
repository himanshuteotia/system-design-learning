import React, { createContext, useContext, useState } from "react";
import {
  Section,
  Callout,
  Summary,
  Figure,
  Segmented,
  Switch,
  Pill,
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
/* The component tree used by Fig 10.1 and Fig 10.3                    */
/* ------------------------------------------------------------------ */

const PATH = ["app", "page", "header", "avatar", "sidebar", "menu", "button"];
const MIDDLE = ["page", "header", "sidebar", "menu"];
const USERS = ["avatar", "button"];

function makeTree(mode, themeIcon = "") {
  const mid = (id, label) => ({
    id,
    label,
    tone: "gray",
    dashed: true,
    sub: mode === "props" ? "just passing it on" : "not involved",
  });
  const user = (id, label) => ({
    id,
    label,
    tone: "green",
    icon: mode === "context" ? "📻" : undefined,
    sub: `uses theme ${themeIcon}`.trim(),
  });
  return {
    id: "app",
    label: "App",
    tone: "blue",
    icon: mode === "context" ? "📡" : undefined,
    sub: mode === "context" ? `provides theme ${themeIcon}`.trim() : `has the theme ${themeIcon}`.trim(),
    children: [
      {
        ...mid("page", "Page"),
        children: [
          { ...mid("header", "Header"), children: [{ id: "logo", label: "Logo", tone: "purple", sub: "doesn't need it" }, user("avatar", "Avatar")] },
          { ...mid("sidebar", "Sidebar"), children: [{ ...mid("menu", "Menu"), children: [user("button", "Button")] }] },
        ],
      },
    ],
  };
}

const DRILL_FLOWS = [
  { from: "app", to: "page", tone: "blue" },
  { from: "page", to: "header", tone: "blue" },
  { from: "header", to: "avatar", tone: "blue" },
  { from: "page", to: "sidebar", tone: "blue" },
  { from: "sidebar", to: "menu", tone: "blue" },
  { from: "menu", to: "button", tone: "blue" },
];

const CONTEXT_FLOWS = [
  { from: "app", to: "avatar", tone: "blue", curve: 60 },
  { from: "app", to: "button", tone: "blue", curve: 30 },
];

/* ------------------------------------------------------------------ */
/* Fig 10.1: prop drilling                                              */
/* ------------------------------------------------------------------ */

function DrillingDiagram() {
  return (
    <Diagram
      number="10.1"
      title="Prop drilling: every level passes it on"
      caption="Only Avatar and Button need the theme. But Page, Header, Sidebar and Menu must take it and pass it down, even though they never use it."
    >
      <Tree data={makeTree("props")} flows={DRILL_FLOWS} nodeW={140} nodeH={50} gapX={20} gapY={40} />
    </Diagram>
  );
}

/* ------------------------------------------------------------------ */
/* Fig 10.2: context is a radio tower                                   */
/* ------------------------------------------------------------------ */

const RADIO_ROW = [
  { name: "Page" },
  { name: "Header" },
  { name: "Avatar", listens: true },
  { name: "Sidebar" },
  { name: "Menu" },
  { name: "Button", listens: true },
];

function RadioDiagram() {
  return (
    <Diagram
      number="10.2"
      title="Context is like a radio tower"
      caption="The Provider sends the value out, like a radio tower. Any component that tunes in gets it straight away. The others don't have to do anything."
    >
      <Canvas width={620} height={292}>
        <Box x={200} y={10} w={220} h={60} tone="blue" icon="📡" title="Theme Provider" sub="sending: dark 🌙" />
        {[34, 62, 90].map((r, i) => (
          <path
            key={r}
            d={`M ${310 - r} 78 A ${r} ${r * 0.55} 0 0 0 ${310 + r} 78`}
            fill="none"
            stroke="var(--c-blue)"
            strokeWidth="2.5"
            strokeLinecap="round"
            className="ch10-wave"
            style={{ animationDelay: `${i * 0.35}s` }}
          />
        ))}
        <rect x={4} y={180} width={612} height={84} rx={12} fill="none" stroke="var(--c-blue)" strokeWidth="1.5" strokeDasharray="5 5" opacity="0.6" />
        <Label x={14} y={195} anchor="start" size={11} weight={700} tone="blue">
          everything inside the Provider
        </Label>
        {RADIO_ROW.map((c, i) => {
          const x = 10 + i * 102;
          return (
            <Box
              key={c.name}
              x={x}
              y={200}
              w={92}
              h={54}
              tone={c.listens ? "green" : "gray"}
              dashed={!c.listens}
              icon={c.listens ? "📻" : undefined}
              title={c.name}
              sub={c.listens ? "tuned in ✓" : "not tuned in"}
            />
          );
        })}
        <Arrow from={[280, 128]} to={[256, 196]} tone="blue" animated />
        <Arrow from={[350, 128]} to={[556, 196]} tone="blue" animated curve={-20} />
        <Label x={310} y={284} size={13} weight={700} tone="green">
          Only the components that tune in get the value.
        </Label>
      </Canvas>
      <Analogy
        items={[
          { emoji: "📡", real: "Radio tower", react: "Provider: sends the value" },
          { emoji: "📻", real: "A radio tuned in", react: "useContext: reads the value" },
        ]}
      />
    </Diagram>
  );
}

/* ------------------------------------------------------------------ */
/* Fig 10.3: try it: props vs context, with a theme switch              */
/* ------------------------------------------------------------------ */

const ThemeContext = createContext("light");

function themeStyle(theme) {
  const dark = theme === "dark";
  return {
    background: dark ? "#1b1d23" : "#ffffff",
    color: dark ? "#eef0f4" : "#1f2328",
    borderColor: dark ? "#353946" : "#e3e0d8",
  };
}

function AvatarView({ theme }) {
  return <span className="ch10-avatar" style={themeStyle(theme)}>{theme === "dark" ? "🌙" : "☀️"} Ada</span>;
}
function ButtonView({ theme }) {
  return <span className="ch10-btn" style={themeStyle(theme)}>Save</span>;
}

/* Prop drilling version: every level takes `theme` and passes it on. */
function DrillPage({ theme }) {
  return (
    <div className="ch10-mini">
      <DrillHeader theme={theme} />
      <DrillSidebar theme={theme} />
    </div>
  );
}
function DrillHeader({ theme }) {
  return <div className="ch10-mini-row">🛍 Logo <AvatarView theme={theme} /></div>;
}
function DrillSidebar({ theme }) {
  return <DrillMenu theme={theme} />;
}
function DrillMenu({ theme }) {
  return <div className="ch10-mini-row">☰ Menu <ButtonView theme={theme} /></div>;
}

/* Context version: middle components know nothing about the theme. */
function CtxPage() {
  return (
    <div className="ch10-mini">
      <CtxHeader />
      <CtxSidebar />
    </div>
  );
}
function CtxHeader() {
  return <div className="ch10-mini-row">🛍 Logo <CtxAvatar /></div>;
}
function CtxSidebar() {
  return <CtxMenu />;
}
function CtxMenu() {
  return <div className="ch10-mini-row">☰ Menu <CtxButton /></div>;
}
function CtxAvatar() {
  return <AvatarView theme={useContext(ThemeContext)} />;
}
function CtxButton() {
  return <ButtonView theme={useContext(ThemeContext)} />;
}

function PropsVsContextDemo() {
  const [mode, setMode] = useState("props");
  const [dark, setDark] = useState(true);
  const theme = dark ? "dark" : "light";
  const icon = dark ? "🌙" : "☀️";
  const touched = mode === "props" ? PATH : ["app", ...USERS];

  return (
    <Figure
      number="10.3"
      title="Try it: passing props vs context"
      onReset={() => {
        setMode("props");
        setDark(true);
      }}
      controls={
        <>
          <Segmented
            value={mode}
            onChange={setMode}
            options={[
              { value: "props", label: "🔽 Pass as props" },
              { value: "context", label: "📡 Use context" },
            ]}
          />
          <Switch checked={dark} onChange={setDark} label="🌙 Dark theme" />
        </>
      }
      caption="Flip the theme in both modes. The little app looks the same. With props, seven components have to handle the theme. With context, only three do."
    >
      <div className="d-col" style={{ alignItems: "center" }}>
        <Tree
          data={makeTree(mode, icon)}
          flows={mode === "props" ? DRILL_FLOWS : CONTEXT_FLOWS}
          highlight={touched}
          dim={mode === "context" ? MIDDLE : []}
          nodeW={140}
          nodeH={50}
          gapX={20}
          gapY={40}
        />
        <div className="d-row" style={{ justifyContent: "center" }}>
          <Pill tone={mode === "props" ? "red" : "green"}>
            {touched.length} components handle the theme
          </Pill>
        </div>
        <div className="ch10-preview">
          <span className="d-label">🖥️ The little app</span>
          {mode === "props" ? (
            <DrillPage theme={theme} />
          ) : (
            <ThemeContext.Provider value={theme}>
              <CtxPage />
            </ThemeContext.Provider>
          )}
        </div>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Fig 10.4: create → provide → use                                     */
/* ------------------------------------------------------------------ */

const STEPS = [
  { icon: "🏗️", title: "1. Create", text: "Make a context. Think of it as a new radio channel.", tone: "purple" },
  { icon: "📡", title: "2. Provide", text: "Wrap part of your app in a Provider and give it a value.", tone: "blue" },
  { icon: "📻", title: "3. Use", text: "Any component inside calls useContext to read the value.", tone: "green" },
];
const STEP_LINES = [[1], [3, 4, 5], [7]];

function ThreeStepsFlow() {
  const stepper = useStepper(STEPS.length, { interval: 1600 });
  return (
    <Figure
      number="10.4"
      title="Three steps: create → provide → use"
      onReset={stepper.reset}
      controls={<StepControls stepper={stepper} total={STEPS.length} />}
      caption="Press Play, or click a step. The matching line of code lights up below."
    >
      <div className="d-col">
        <Flow steps={STEPS} active={stepper.step} onStep={stepper.setStep} />
        <CodeBlock
          label="Theme.jsx"
          highlight={STEP_LINES[stepper.step]}
          code={`const ThemeContext = createContext("light");

<ThemeContext.Provider value="dark">
  <Page />
</ThemeContext.Provider>

const theme = useContext(ThemeContext); // "dark"`}
        />
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Fig 10.5: the nearest provider wins                                  */
/* ------------------------------------------------------------------ */

const SPOTS = {
  outside: { x: 26, gets: "light ☀️", from: "default", tone: "gray" },
  dark: { x: 196, gets: "dark 🌙", from: "dark", tone: "blue" },
  light: { x: 420, gets: "light ☀️", from: "light", tone: "orange" },
};

function NearestDemo() {
  const [spot, setSpot] = useState("light");
  const s = SPOTS[spot];
  const bx = s.x;
  const cx = bx + 65;
  return (
    <Figure
      number="10.5"
      title="The nearest provider wins"
      onReset={() => setSpot("light")}
      controls={
        <Segmented
          label="Put the button"
          value={spot}
          onChange={setSpot}
          options={[
            { value: "outside", label: "Outside" },
            { value: "dark", label: "In the dark zone" },
            { value: "light", label: "In the light zone" },
          ]}
        />
      }
      caption="Move the button around. It always listens to the closest Provider above it. With no Provider at all, it gets the default from createContext."
    >
      <Canvas width={620} height={270}>
        <rect x={10} y={10} width={600} height={250} rx={14} fill="none" stroke="var(--border-strong)" strokeWidth="2" strokeDasharray="6 5" />
        <Label x={24} y={34} anchor="start" size={13} weight={700}>App</Label>

        <rect x={176} y={44} width={424} height={204} rx={14} fill="var(--c-blue-soft)" stroke="var(--c-blue)" strokeWidth="2" />
        <Label x={192} y={68} anchor="start" size={13} weight={800} tone="blue">📡 Provider: dark 🌙</Label>

        <rect x={396} y={84} width={192} height={152} rx={12} fill="var(--c-orange-soft)" stroke="var(--c-orange)" strokeWidth="2" />
        <Label x={410} y={108} anchor="start" size={13} weight={800} tone="orange">📡 Provider: light ☀️</Label>

        <Box x={bx} y={166} w={130} h={54} tone={s.tone} icon="🔘" title="Button" sub={`gets: ${s.gets}`} active />
        {spot === "outside" ? (
          <Label x={cx} y={150} size={12} weight={700}>no Provider above</Label>
        ) : (
          <>
            <Arrow from={[cx, 164]} to={[cx, spot === "dark" ? 76 : 116]} tone={s.tone} animated />
            <Label x={cx + 10} y={spot === "dark" ? 126 : 146} anchor="start" size={12} weight={700} tone={s.tone}>
              nearest
            </Label>
          </>
        )}
        {spot === "outside" && <Label x={cx} y={238} size={12} weight={700}>uses the default</Label>}
      </Canvas>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Chapter                                                             */
/* ------------------------------------------------------------------ */

export const quiz = [
  {
    question: "What is prop drilling?",
    options: [
      "Passing a prop through components that don't use it, just to reach a deep child",
      "Deleting props you don't need",
      "Making a prop change every second",
      "Using too many CSS classes",
    ],
    answer: 0,
    explain: "The middle components are only there to pass the value on. Context lets you skip them.",
  },
  {
    question: "What are the three steps to use context?",
    options: ["Create → provide → use", "Fetch → save → show", "Render → effect → clean up", "Import → export → delete"],
    answer: 0,
    explain: "Create the context, wrap the app in a Provider with a value, then read it with useContext.",
  },
  {
    question: "A button sits inside two Providers: dark outside, light inside. What does it get?",
    options: ["dark", "light", "Both at once", "Nothing"],
    answer: 1,
    explain: "The nearest Provider above the button wins. Here that's the light one.",
  },
];

export default function ContextChapter() {
  return (
    <>
      <p className="lead">
        Some values are needed all over your app, like the colour theme or who is logged in. Passing them down through every component gets
        tiring fast. <strong>Context</strong> lets you send a value straight to the components that need it.
      </p>

      <Words
        items={[
          { word: "Prop drilling", means: "Passing a prop down through many components that don't use it, just to reach one deep down." },
          { word: "Context", means: "A way to share a value with many components without passing it through each one." },
          { word: "Provider", means: "The component that sends the value out to everything inside it." },
          { word: "useContext", means: "The tool a component uses to read the value from the nearest Provider." },
        ]}
      />

      <Section id="problem" title="1. The problem: passing it down and down">
        <p>You learned that data goes down the tree as props. A parent gives a value to its child, and so on.</p>
        <p>
          That works well for one or two levels. But what if a button deep in your app needs the theme? Every component on the way must take
          the theme and hand it down. Most of them don't even use it.
        </p>
        <DrillingDiagram />
        <Callout type="analogy">
          It's like passing a note to a friend at the back of the class. Every person in between has to take it and pass it on. They don't
          care what's in it. They're just in the way.
        </Callout>
        <OneLine>Prop drilling means the middle components only carry the value along.</OneLine>
      </Section>

      <Section id="radio" title="2. The fix: a radio tower 📡">
        <p>
          Context works like a radio. One component puts up a <strong>tower</strong> (the Provider) and sends out a value. Any component
          below it can <strong>tune in</strong> and get the value directly.
        </p>
        <p>The components in the middle don't have to do anything. They don't even know the value exists.</p>
        <RadioDiagram />
        <PropsVsContextDemo />
        <Callout type="tip">
          Context is great for things the whole app needs: the theme, the logged-in user, the language. For one or two levels, plain props
          are simpler and easier to follow.
        </Callout>
        <OneLine>Context sends a value straight to the components that ask for it.</OneLine>
      </Section>

      <Section id="steps" title="3. Three steps: create → provide → use">
        <p>Using context always takes the same three steps. First you make the channel. Then you broadcast on it. Then components tune in.</p>
        <ThreeStepsFlow />
        <p>
          In a real app, the value usually comes from state, like <code className="inline">{"value={theme}"}</code>. When the state
          changes, every component that reads the context redraws with the new value.
        </p>
        <Callout type="info">
          Every component that reads a context redraws when its value changes. This works even if a component in the middle skipped its own
          redraw. That's fine for values that change rarely, like a theme.
        </Callout>
        <OneLine>Create the context, wrap with a Provider, read with useContext.</OneLine>
      </Section>

      <Section id="nearest" title="4. The nearest provider wins">
        <p>You can put one Provider inside another. For example, the whole app is dark, but one panel is light.</p>
        <p>
          When a component reads the context, React looks <strong>up</strong> the tree and uses the <strong>closest</strong> Provider it
          finds. If there is no Provider at all, it gets the default value you gave to <code className="inline">createContext</code>.
        </p>
        <NearestDemo />
        <OneLine>A component listens to the closest Provider above it.</OneLine>
      </Section>

      <Summary
        title="Remember"
        items={[
          { term: "Prop drilling", def: "Passing a value through many components that don't need it." },
          { term: "Context", def: "Sends a value to any component below, without passing it by hand." },
          { term: "Three steps", def: "createContext → wrap with a Provider → read with useContext." },
          { term: "Nearest wins", def: "A component gets the value from the closest Provider above it." },
          { term: "When to use", def: "For app-wide things like theme, user or language. Otherwise, props are fine." },
        ]}
      />
    </>
  );
}
