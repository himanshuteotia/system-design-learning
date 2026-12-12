import React, { useState } from "react";
import {
  Diagram,
  Canvas,
  Box,
  Arrow,
  Label,
  Flow,
  Tree,
  Analogy,
  Figure,
  useStepper,
  StepControls,
  Segmented,
  Switch,
  Pill,
  Callout,
  Compare,
} from "../../kit";

/** A small plain-text panel shown under a picture. */
function Note({ tone = "gray", children }) {
  return (
    <div
      style={{
        padding: "10px 14px",
        borderRadius: 10,
        border: `1.5px solid var(--c-${tone})`,
        background: `var(--c-${tone}-soft)`,
        fontSize: 15,
        lineHeight: 1.55,
        color: "var(--text)",
      }}
    >
      {children}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Q: How does React rendering work?                                   */
/* ------------------------------------------------------------------ */

const RENDER_STEPS = [
  { icon: "👆", title: "1. Trigger", text: "Something asks for an update: a state change, or the first load.", tone: "orange" },
  { icon: "📜", title: "2. Render", text: "React calls your components to get a new description of the screen.", tone: "purple" },
  { icon: "🔍", title: "3. Compare", text: "React compares the new description with the old one.", tone: "pink" },
  { icon: "🖌️", title: "4. Commit", text: "React changes only the real page parts that are different.", tone: "green" },
  { icon: "⚡", title: "5. Effects", text: "After the page is updated (usually after the browser paints it), React runs your useEffect code.", tone: "blue" },
];

function RenderingPicture() {
  const stepper = useStepper(RENDER_STEPS.length, { interval: 1500 });
  return (
    <Figure
      title="From a click to the screen"
      onReset={stepper.reset}
      controls={<StepControls stepper={stepper} total={RENDER_STEPS.length} />}
      caption="Press Play. Steps 2 and 3 happen in memory and are cheap. Only step 4 touches the real page."
    >
      <Flow steps={RENDER_STEPS} active={stepper.step} onStep={stepper.setStep} />
    </Figure>
  );
}

function RenderingDetails() {
  return (
    <>
      <p>
        <strong>Render does not mean “change the screen”.</strong> When React “renders” a component, it just runs your function to find out
        what the screen <em>should</em> look like. The result is a light description made of plain JavaScript objects (often called the
        virtual DOM).
      </p>
      <Diagram title="Two phases: think, then act" caption="The render phase is React thinking (in memory). The commit phase is React acting (on the real page).">
        <Canvas width={600} height={170}>
          <rect x={10} y={10} width={330} height={150} rx={14} fill="var(--c-purple-soft)" stroke="var(--c-purple)" strokeDasharray="6 5" />
          <Label x={175} y={34} size={14} weight={800} tone="purple">🧠 Render phase (in memory)</Label>
          <Box x={26} y={56} w={140} h={84} tone="purple" title="Run components" sub="get new description" />
          <Arrow from={[166, 98]} to={[196, 98]} tone="purple" />
          <Box x={200} y={56} w={124} h={84} tone="pink" title="Compare" sub="old vs new" />
          <Arrow from={[340, 98]} to={[396, 98]} tone="green" animated />
          <Label x={370} y={122} size={11.5} weight={700} tone="green">only</Label>
          <Label x={370} y={137} size={11.5} weight={700} tone="green">changes</Label>
          <rect x={400} y={10} width={190} height={150} rx={14} fill="var(--c-green-soft)" stroke="var(--c-green)" />
          <Label x={495} y={34} size={14} weight={800} tone="green">✋ Commit phase</Label>
          <Box x={416} y={56} w={158} h={84} tone="green" title="Update the page" sub="only what changed" />
        </Canvas>
      </Diagram>
      <p>
        <strong>What starts a render?</strong> The first load, a state change (<code className="inline">setCount</code>), a parent re-rendering, or a
        context value changing. A component re-renders together with all the components inside it.
      </p>
      <p>
        <strong>Why is this fast?</strong> Running functions and comparing objects in memory is cheap. Touching the real page is slow. So
        React does the cheap work first and keeps the slow work as small as possible.
      </p>
      <Callout type="tip">
        In an interview, say “render” and “commit” as two separate steps. It shows you really understand how React works.
      </Callout>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q: What causes a component to re-render?                            */
/* ------------------------------------------------------------------ */

const TRIGGERS = [
  {
    id: "mount", icon: "🌱", title: "First mount", sub: "it appears for the first time",
    x: 15, y: 15, from: [150, 71], to: [250, 116],
    text: "The first time a component shows up, React must run it to know what to draw. This first render is called the “mount”.",
  },
  {
    id: "state", icon: "✏️", title: "Its own state", sub: "setCount(5), dispatch(…)",
    x: 415, y: 15, from: [470, 71], to: [370, 116],
    text: "Calling a state setter (from useState or useReducer) tells React “my data changed”. React queues a re-render of that component.",
  },
  {
    id: "parent", icon: "👪", title: "Parent re-renders", sub: "children re-render too",
    x: 15, y: 229, from: [150, 229], to: [250, 184],
    text: "When a parent re-renders, React re-renders all of its children by default — whether their props changed or not.",
  },
  {
    id: "context", icon: "📡", title: "Context changes", sub: "a useContext value it reads",
    x: 415, y: 229, from: [470, 229], to: [370, 184],
    text: "A component that reads a context (useContext) re-renders when the Provider's value changes, even if its parent did not re-render.",
  },
];

const PROPS_NOTE =
  "Props can only change because the parent re-rendered and passed new ones. So the real trigger is the parent's re-render. In fact a child re-renders even when its props are exactly the same (unless it is wrapped in memo).";

function TriggersPicture() {
  const [picked, setPicked] = useState("state");
  const current = TRIGGERS.find((t) => t.id === picked);
  return (
    <Figure
      title="The 4 things that make a component render"
      onReset={() => setPicked("state")}
      caption="Click a trigger (or the red box) to read what it means. Everything else — a normal variable, a ref — never causes a render."
    >
      <Canvas width={620} height={300}>
        {TRIGGERS.map((t) => (
          <Arrow
            key={t.id}
            from={t.from}
            to={t.to}
            tone={picked === t.id ? "orange" : "gray"}
            width={picked === t.id ? 3 : 2}
            animated={picked === t.id}
            dashed={picked !== t.id}
          />
        ))}
        <Box x={225} y={118} w={170} h={64} tone="purple" icon="⚛️" title="Component" sub="React calls it again" active />
        {TRIGGERS.map((t) => (
          <Box
            key={t.id}
            x={t.x}
            y={t.y}
            w={190}
            h={56}
            tone="orange"
            icon={t.icon}
            title={t.title}
            sub={t.sub}
            active={picked === t.id}
            onClick={() => setPicked(t.id)}
          />
        ))}
        <Box
          x={215}
          y={236}
          w={190}
          h={50}
          tone="red"
          dashed
          title="“Props changed”"
          sub="not a trigger on its own"
          active={picked === "props"}
          onClick={() => setPicked("props")}
        />
      </Canvas>
      <Note tone={picked === "props" ? "red" : "orange"}>
        {picked === "props" ? (
          <>
            <strong>Why isn't “props changed” on the list?</strong> {PROPS_NOTE}
          </>
        ) : (
          <>
            <strong>
              {current.icon} {current.title}:
            </strong>{" "}
            {current.text}
          </>
        )}
      </Note>
    </Figure>
  );
}

function TriggersDetails() {
  return (
    <>
      <p>
        A <strong>re-render</strong> means React calls your component function again to get fresh JSX. Only four things start one: the
        first mount, the component's <strong>own state</strong> changing, its <strong>parent</strong> re-rendering, or a{" "}
        <strong>context</strong> it reads changing.
      </p>
      <p>
        People often say “a component re-renders when its props change”. That is only half true. Props are given by the parent, so they can
        only change when the parent re-renders — and when that happens the child re-renders anyway, same props or not.
      </p>
      <Compare
        leftTitle="✅ Causes a render"
        leftTone="good"
        left={
          <ul>
            <li>setState / dispatch with a new value</li>
            <li>The parent re-rendering</li>
            <li>A context value it reads changing</li>
            <li>The first mount (and a new key = a fresh mount)</li>
          </ul>
        }
        rightTitle="❌ Does NOT cause a render"
        rightTone="bad"
        right={
          <ul>
            <li>Changing a normal variable (let x = …)</li>
            <li>Changing ref.current</li>
            <li>Mutating state in place (obj.name = "x")</li>
            <li>setState with the exact same value</li>
          </ul>
        }
      />
      <Callout type="tip">
        Store libraries like Redux or Zustand also work through these rules: they subscribe your component and trigger a state-like update when
        the data you selected changes.
      </Callout>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q: What is reconciliation?                                          */
/* ------------------------------------------------------------------ */

function TreeLine({ x1, y1, x2, y2 }) {
  return <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="var(--border-strong)" strokeWidth="2" />;
}

const DIFF_CASES = {
  same: {
    verdict: "Same type in the same place → React keeps the element and just updates what changed. State survives.",
    tone: "green",
  },
  diff: {
    verdict: "Different type → React throws the whole old branch away and builds a new one. State inside is lost.",
    tone: "red",
  },
  nokeys: {
    verdict: "No keys (or index keys, which is the same thing) → React matches by position. Ann is added at the top, so every row looks “changed”: 3 DOM updates, and row state can stick to the wrong item.",
    tone: "red",
  },
  keys: {
    verdict: "With keys → React matches rows by key. It sees Bob and Cara are the same rows and only inserts Ann: 1 DOM update.",
    tone: "green",
  },
};

function DiffPicture() {
  const [mode, setMode] = useState("same");
  const c = DIFF_CASES[mode];
  return (
    <Figure
      title="How React compares the old tree with the new one"
      controls={
        <Segmented
          value={mode}
          onChange={setMode}
          options={[
            { value: "same", label: "Same type" },
            { value: "diff", label: "Different type" },
            { value: "nokeys", label: "List: no keys" },
            { value: "keys", label: "List: with keys" },
          ]}
        />
      }
      caption="React walks both trees level by level and compares what sits in each spot. Pick a case to see what React does."
    >
      <Canvas width={620} height={220}>
        <Label x={90} y={20} size={13} weight={800} tone="gray">Before</Label>
        <Label x={325} y={20} size={13} weight={800} tone="purple">After</Label>
        <Label x={525} y={20} size={13} weight={800} tone="green">React does</Label>

        {mode === "same" && (
          <>
            <TreeLine x1={90} y1={78} x2={97} y2={110} />
            <TreeLine x1={325} y1={78} x2={332} y2={110} />
            <Box x={15} y={34} w={150} h={44} tone="gray" mono title={'<div class="a">'} />
            <Box x={30} y={110} w={135} h={50} tone="gray" mono title="<Counter />" sub="count: 3" />
            <Box x={250} y={34} w={150} h={44} tone="purple" mono title={'<div class="b">'} />
            <Box x={265} y={110} w={135} h={50} tone="purple" mono title="<Counter />" sub="count: 3 (kept)" />
            <Arrow from={[167, 56]} to={[246, 56]} tone="pink" label="same type" />
            <Arrow from={[167, 135]} to={[261, 135]} tone="pink" label="same type" />
            <Box x={440} y={34} w={170} h={44} tone="green" title="Keep the div" sub="only change class" />
            <Box x={440} y={110} w={170} h={50} tone="green" title="Keep Counter" sub="new props, same state" />
          </>
        )}

        {mode === "diff" && (
          <>
            <TreeLine x1={90} y1={78} x2={97} y2={110} />
            <TreeLine x1={325} y1={78} x2={332} y2={110} />
            <Box x={15} y={34} w={150} h={44} tone="gray" mono title="<div>" />
            <Box x={30} y={110} w={135} h={50} tone="gray" mono title="<Counter />" sub="count: 3" />
            <Box x={250} y={34} w={150} h={44} tone="red" mono title="<section>" active />
            <Box x={265} y={110} w={135} h={50} tone="purple" mono title="<Counter />" sub="count: 0 (new!)" />
            <Arrow from={[167, 56]} to={[246, 56]} tone="red" label="new type" />
            <Box x={440} y={34} w={170} h={50} tone="red" icon="🗑️" title="Destroy old" sub="div + Counter + state" />
            <Box x={440} y={110} w={170} h={50} tone="green" icon="🆕" title="Build new" sub="section + new Counter" />
          </>
        )}

        {(mode === "nokeys" || mode === "keys") && (
          <>
            <Box x={30} y={34} w={140} h={40} tone="gray" title="Bob" sub={mode === "keys" ? "key = b" : undefined} />
            <Box x={30} y={84} w={140} h={40} tone="gray" title="Cara" sub={mode === "keys" ? "key = c" : undefined} />
            <Box x={250} y={34} w={140} h={40} tone={mode === "keys" ? "green" : "purple"} title="Ann" sub={mode === "keys" ? "key = a (new)" : undefined} active={mode === "keys"} />
            <Box x={250} y={84} w={140} h={40} tone="purple" title="Bob" sub={mode === "keys" ? "key = b" : undefined} />
            <Box x={250} y={134} w={140} h={40} tone={mode === "keys" ? "purple" : "orange"} title="Cara" sub={mode === "keys" ? "key = c" : "new at the end"} />
            {mode === "nokeys" ? (
              <>
                <Arrow from={[172, 54]} to={[246, 54]} tone="orange" label="Bob→Ann" />
                <Arrow from={[172, 104]} to={[246, 104]} tone="orange" label="Cara→Bob" />
                <Box x={440} y={34} w={170} h={50} tone="orange" title="Edit 2 rows" sub="change their text" />
                <Box x={440} y={96} w={170} h={50} tone="orange" title="Add 1 row" sub="“Cara” at the end" />
                <Label x={525} y={172} size={13} weight={800} tone="red">= 3 DOM changes</Label>
              </>
            ) : (
              <>
                <Arrow from={[172, 54]} to={[246, 104]} tone="green" label="same key" />
                <Arrow from={[172, 104]} to={[246, 154]} tone="green" />
                <Box x={440} y={34} w={170} h={50} tone="green" title="Insert Ann" sub="at the top" />
                <Box x={440} y={96} w={170} h={50} tone="green" title="Keep Bob, Cara" sub="untouched, state kept" />
                <Label x={525} y={172} size={13} weight={800} tone="green">= 1 DOM change</Label>
              </>
            )}
          </>
        )}
        <Label x={310} y={208} size={12.5} tone="gray" italic>
          {mode === "same" || mode === "diff" ? "React compares the element type at each spot in the tree" : "A list of <li> rows: Ann is added at the top"}
        </Label>
      </Canvas>
      <Note tone={c.tone}>{c.verdict}</Note>
    </Figure>
  );
}

function DiffDetails() {
  return (
    <>
      <p>
        <strong>Reconciliation</strong> is React's word for “work out what changed”. After a render, React has the old tree of elements and
        the new one. It compares them (this is the <strong>diffing</strong>) and makes a short list of real page changes.
      </p>
      <p>
        Comparing two trees perfectly is very slow (about n³ steps for n elements). React makes it fast — about <strong>n steps</strong> — by
        using two simple assumptions:
      </p>
      <ol>
        <li>
          <strong>Different type = different tree.</strong> If a <code className="inline">{"<div>"}</code> becomes a{" "}
          <code className="inline">{"<section>"}</code>, or <code className="inline">{"<Login>"}</code> becomes{" "}
          <code className="inline">{"<Signup>"}</code>, React doesn't look inside. It destroys the old branch and builds a new one.
        </li>
        <li>
          <strong>Keys say which child is which.</strong> In a list, React matches children by their <code className="inline">key</code>,
          so it can see that a row moved instead of thinking every row changed.
        </li>
      </ol>
      <p>
        React also only compares things at the <strong>same level</strong> of the tree. It never tries to notice that a component moved to a
        different parent — in that case it simply unmounts and mounts it again.
      </p>
      <Callout type="key">
        Same type at the same spot → update (state kept). Different type, or a different key → replace (state reset).
      </Callout>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q: What is React Fiber?                                             */
/* ------------------------------------------------------------------ */

const FIBER_UNITS = [20, 82, 268, 330, 392, 454, 516];

function FiberPicture() {
  const [mode, setMode] = useState("fiber");
  const fiber = mode === "fiber";
  return (
    <Figure
      title="One big job vs. many small units"
      controls={
        <Segmented
          value={mode}
          onChange={setMode}
          options={[
            { value: "old", label: "Before Fiber (one big job)" },
            { value: "fiber", label: "With Fiber (small units)" },
          ]}
        />
      }
      caption="The user clicks while React is busy rendering a big tree. Switch between the two views to see who has to wait."
    >
      <Canvas width={620} height={220}>
        <Label x={120} y={24} size={13.5} weight={800} tone="orange">👆 User clicks</Label>
        <Arrow from={[120, 32]} to={[120, 66]} tone="orange" width={2.5} />
        {fiber ? (
          <>
            {FIBER_UNITS.map((x, i) => (
              <Box key={x} x={x} y={70} w={58} h={60} tone="purple" title="unit" sub={`#${i + 1}`} rx={8} />
            ))}
            <Box x={146} y={70} w={118} h={60} tone="orange" title="Handle click" sub="right away 🙂" active />
            <Label x={310} y={160} size={13.5} weight={700} tone="green">
              React pauses between units, handles the click, then continues (or restarts)
            </Label>
          </>
        ) : (
          <>
            <Box x={20} y={70} w={440} h={60} tone="purple" title="Render the whole tree" sub="one big job — it can't stop half way" />
            <Box x={466} y={70} w={134} h={60} tone="orange" title="Handle click" sub="finally… 😩" active />
            <line x1={120} y1={142} x2={466} y2={142} stroke="var(--c-red)" strokeWidth="2" strokeDasharray="6 5" />
            <Label x={293} y={160} size={13.5} weight={700} tone="red">
              The click waits — the page feels frozen
            </Label>
          </>
        )}
        <line x1={20} y1={190} x2={600} y2={190} stroke="var(--border-strong)" strokeWidth="2" markerEnd="url(#arrow-gray)" />
        <Label x={598} y={210} anchor="end" size={12}>time →</Label>
      </Canvas>
    </Figure>
  );
}

function FiberDetails() {
  return (
    <>
      <p>
        <strong>Fiber</strong> is the engine inside React (since React 16) that does the rendering work. Before Fiber, React rendered the
        whole tree in one go, using normal function calls. Once it started, it could not stop — so a big update could freeze the page.
      </p>
      <p>
        With Fiber, every component (and every DOM element like a <code className="inline">{"<div>"}</code>) in the tree gets a small
        object called a <strong>fiber</strong>. Each fiber is one <strong>unit of work</strong>. Because the work is split into units, React
        can:
      </p>
      <ul>
        <li><strong>pause</strong> after any unit and give the browser a chance to handle clicks and typing,</li>
        <li><strong>resume</strong> later from where it stopped,</li>
        <li><strong>prioritise</strong> — urgent work (typing) jumps ahead of less urgent work (a big list),</li>
        <li><strong>throw away</strong> unfinished work if newer data arrives, and start again with the fresh data.</li>
      </ul>
      <Analogy
        items={[
          { emoji: "👩‍🍳", real: "A chef who cooks one dish at a time and checks the door between dishes", react: "Fiber: small units, check for urgent work in between" },
          { emoji: "🚪", real: "A guest rings the doorbell", react: "A click or keypress (high priority)" },
        ]}
      />
      <Callout type="gotcha">
        Only the <strong>render</strong> phase can be paused. The <strong>commit</strong> phase (changing the real page) always runs in one go,
        so the user never sees a half-updated screen. And pausing only happens for concurrent updates, like those inside{" "}
        <code className="inline">startTransition</code>.
      </Callout>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q: Render phase vs commit phase                                     */
/* ------------------------------------------------------------------ */

const PHASE_STEPS = [
  {
    title: "Render", sub: "call components", tone: "purple",
    what: "React calls your component functions and gets JSX back. Then it compares the result with last time to find the changes.",
    rule: "Must be pure: same props and state → same JSX. No fetching, no timers, no changing the DOM, no changing outside variables. React may run this twice, pause it, or throw it away.",
  },
  {
    title: "Update DOM", sub: "the commit", tone: "green",
    what: "React applies its list of changes to the real page — all in one go. This part can never be paused.",
    rule: "You don't write code for this step. React does it for you.",
  },
  {
    title: "Layout", sub: "useLayoutEffect", tone: "blue",
    what: "React attaches refs (ref.current now points at the DOM node), then runs useLayoutEffect. The page is updated but not yet drawn.",
    rule: "Use it only to measure the page (e.g. a tooltip's size) before the user sees it. It blocks drawing, so keep it short.",
  },
  {
    title: "Paint", sub: "browser draws", tone: "gray",
    what: "The browser draws the new pixels. Now the user sees the change.",
    rule: "This is the browser's job, not React's.",
  },
  {
    title: "useEffect", sub: "usually after paint", tone: "orange",
    what: "React runs your useEffect code: fetching data, subscriptions, timers, logging.",
    rule: "This is the right home for side effects. The cleanup runs before the next effect and when the component is removed.",
  },
];

function PhasesPicture() {
  const stepper = useStepper(PHASE_STEPS.length, { interval: 1800 });
  const s = PHASE_STEPS[stepper.step];
  const xs = [12, 134, 256, 378, 500];
  return (
    <Figure
      title="What happens in each phase"
      onReset={stepper.reset}
      controls={<StepControls stepper={stepper} total={PHASE_STEPS.length} labels={PHASE_STEPS.map((p) => p.title)} />}
      caption="Press Play or click a box. The render phase only thinks. Everything that touches the outside world happens after the commit."
    >
      <Canvas width={620} height={150}>
        <rect x={4} y={36} width={120} height={100} rx={14} fill="var(--c-purple-soft)" stroke="var(--c-purple)" strokeDasharray="6 5" opacity="0.7" />
        <Label x={64} y={24} size={13} weight={800} tone="purple">Render phase</Label>
        <rect x={126} y={36} width={242} height={100} rx={14} fill="var(--c-green-soft)" stroke="var(--c-green)" strokeDasharray="6 5" opacity="0.7" />
        <Label x={247} y={24} size={13} weight={800} tone="green">Commit phase</Label>
        <Label x={552} y={24} size={13} weight={800} tone="orange">After commit</Label>
        {xs.slice(0, -1).map((x, i) => (
          <Arrow key={x} from={[x + 104, 86]} to={[xs[i + 1] - 2, 86]} tone={i < stepper.step ? "green" : "gray"} />
        ))}
        {PHASE_STEPS.map((p, i) => (
          <Box
            key={p.title}
            x={xs[i]}
            y={56}
            w={104}
            h={60}
            tone={p.tone}
            title={p.title}
            sub={p.sub}
            active={stepper.step === i}
            onClick={() => stepper.setStep(i)}
          />
        ))}
      </Canvas>
      <Note tone={s.tone}>
        <strong>What happens:</strong> {s.what}
        <br />
        <strong>Rule:</strong> {s.rule}
      </Note>
    </Figure>
  );
}

function PhasesDetails() {
  return (
    <>
      <p>
        <strong>Render phase = thinking.</strong> React runs your components to find out what the screen should look like. Nothing on the
        page changes yet. Because React may run this phase more than once, pause it, or throw the result away (in concurrent rendering or
        StrictMode), your component code here must be <strong>pure</strong> — like a maths formula, it just returns a result.
      </p>
      <p>
        <strong>Commit phase = acting.</strong> React applies the changes to the real DOM in one go, sets refs and runs layout effects. Then
        the browser paints, and React runs your <code className="inline">useEffect</code> code.
      </p>
      <Compare
        leftTitle="❌ Never do this in render"
        left={
          <ul>
            <li>fetch() or other API calls</li>
            <li>setTimeout / setInterval</li>
            <li>document.title = … or other DOM changes</li>
            <li>Changing props or outside variables</li>
          </ul>
        }
        rightTitle="✅ Do it here instead"
        right={
          <ul>
            <li>In useEffect (runs after commit)</li>
            <li>In event handlers (onClick, onSubmit)</li>
            <li>useLayoutEffect only for measuring</li>
          </ul>
        }
      />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q: What is batching?                                                */
/* ------------------------------------------------------------------ */

const SETS = ["setCount(1)", "setFlag(true)", "setName('Ann')"];

function BatchingPicture() {
  const [version, setVersion] = useState("18");
  const [place, setPlace] = useState("timeout");
  const batched = version === "18" || place === "click";
  const ys = [20, 93, 166];
  return (
    <Figure
      title="Three state updates — how many renders?"
      controls={
        <>
          <Segmented label="Version" value={version} onChange={setVersion} options={[{ value: "17", label: "React 17" }, { value: "18", label: "React 18" }]} />
          <Segmented
            label="Inside"
            value={place}
            onChange={setPlace}
            options={[
              { value: "click", label: "onClick handler" },
              { value: "timeout", label: "setTimeout / promise" },
            ]}
          />
        </>
      }
      caption="Try React 17 + setTimeout: that's the old case where batching did not happen. In React 18 every combination gives one render."
    >
      <Canvas width={620} height={230}>
        {SETS.map((s, i) => (
          <Box key={s} x={20} y={ys[i]} w={150} h={44} tone="orange" mono title={s} />
        ))}
        {batched ? (
          <>
            <rect x={230} y={10} width={130} height={210} rx={14} fill="var(--c-orange-soft)" stroke="var(--c-orange)" strokeDasharray="6 5" />
            <Label x={295} y={110} size={26}>🧺</Label>
            <Label x={295} y={138} size={13} weight={800} tone="orange">one batch</Label>
            {ys.map((y) => (
              <Arrow key={y} from={[172, y + 22]} to={[228, y + 22]} tone="orange" />
            ))}
            <Arrow from={[362, 115]} to={[418, 115]} tone="green" animated width={3} />
            <Box x={420} y={80} w={185} h={70} tone="green" icon="✅" title="1 render" sub="sees all 3 new values" active />
          </>
        ) : (
          <>
            {ys.map((y, i) => (
              <React.Fragment key={y}>
                <Arrow from={[172, y + 22]} to={[418, y + 22]} tone="red" animated label="render now" />
                <Box x={420} y={y} w={185} h={44} tone="red" title={`Render #${i + 1}`} sub="extra work" />
              </React.Fragment>
            ))}
          </>
        )}
      </Canvas>
      <Note tone={batched ? "green" : "red"}>
        {batched
          ? version === "18"
            ? "React 18 batches automatically everywhere: event handlers, setTimeout, promises, native events."
            : "React 17 did batch inside React event handlers like onClick."
          : "React 17 did NOT batch inside setTimeout or after await — each setState caused its own render."}
      </Note>
    </Figure>
  );
}

function BatchingDetails() {
  return (
    <>
      <p>
        <strong>Batching</strong> means React collects several state updates and does <strong>one</strong> re-render for all of them,
        instead of one render per update. It saves work and stops the user seeing “half-updated” screens.
      </p>
      <Analogy
        items={[
          { emoji: "🧑‍🍳", real: "A waiter takes the whole table's order, then goes to the kitchen once", react: "React collects all setState calls, then renders once" },
        ]}
      />
      <p>
        <strong>What changed in React 18:</strong> in React 17, batching only happened inside React event handlers. Updates inside{" "}
        <code className="inline">setTimeout</code>, promises (<code className="inline">.then</code>, after <code className="inline">await</code>)
        or native event listeners each caused a separate render. React 18 added <strong>automatic batching</strong>: updates are batched
        everywhere — as long as you use the new <code className="inline">createRoot</code> API.
      </p>
      <Callout type="tip">
        Need the DOM updated right now (rare)? Wrap the update in <code className="inline">flushSync</code> from react-dom to skip batching for
        that one update.
      </Callout>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q: Why doesn't state update immediately?                            */
/* ------------------------------------------------------------------ */

const SNAP_STEPS = [
  "Render 1: count is 0. This value is “frozen” for the whole render, like a photo.",
  "Line 1 asks React: “next time, make count 0 + 1”. It does not change count now.",
  "Line 2 still reads this render's photo: it prints 0.",
  "Line 3 asks again: “make count 0 + 1”. Still 0 + 1 — not 1 + 1!",
  "The handler is done. React re-renders: render 2 gets a new photo where count is 1.",
];

const SNAP_LINES = [
  { code: "setCount(count + 1);", note: "→ asks for 0 + 1 = 1" },
  { code: "console.log(count);", note: "→ prints 0 (the old photo)" },
  { code: "setCount(count + 1);", note: "→ asks for 0 + 1 = 1 again" },
];

function SnapshotPicture() {
  const stepper = useStepper(SNAP_STEPS.length, { interval: 1800 });
  const step = stepper.step;
  return (
    <Figure
      title="Each render has its own snapshot of state"
      onReset={stepper.reset}
      controls={<StepControls stepper={stepper} total={SNAP_STEPS.length} />}
      caption="Press Play. Inside one render, count never changes. The new value only appears in the next render."
    >
      <Canvas width={620} height={240}>
        <Box x={10} y={40} w={170} h={70} tone="purple" icon="📸" title="Render 1" sub="count = 0" active={step === 0} />
        <rect x={208} y={14} width={226} height={212} rx={14} fill="var(--c-orange-soft)" stroke="var(--c-orange)" strokeWidth="2" />
        <Label x={321} y={36} size={13} weight={800} tone="orange">👆 onClick runs</Label>
        {SNAP_LINES.map((l, i) => {
          const y = 52 + i * 58;
          const on = step === i + 1;
          return (
            <g key={i} opacity={step === 0 || step > i ? 1 : 0.35}>
              {on && <rect x={216} y={y} width={210} height={50} rx={8} fill="var(--bg-elev)" stroke="var(--c-orange)" strokeWidth="2" />}
              <text x={226} y={y + 20} fontSize={13} fontFamily="var(--mono)" style={{ fill: "var(--text)" }}>
                {l.code}
              </text>
              <Label x={226} y={y + 39} anchor="start" size={12} weight={700} tone={i === 1 ? "red" : "blue"}>
                {l.note}
              </Label>
            </g>
          );
        })}
        <Arrow from={[182, 75]} to={[206, 75]} tone="purple" />
        <Arrow from={[436, 120]} to={[458, 120]} tone="green" animated={step === 4} />
        <Box x={460} y={85} w={150} h={70} tone="green" icon="📸" title="Render 2" sub="count = 1 (not 2!)" active={step === 4} dim={step < 4} />
      </Canvas>
      <Note tone={step === 4 ? "green" : step === 2 ? "red" : "orange"}>{SNAP_STEPS[step]}</Note>
    </Figure>
  );
}

function SnapshotDetails() {
  return (
    <>
      <p>
        In a function component, <code className="inline">count</code> is just a normal constant for that render. React gives each render its
        own copy — a <strong>snapshot</strong>. Calling <code className="inline">setCount</code> does not change that constant; it asks React to{" "}
        <strong>render again later</strong> with a new value.
      </p>
      <p>
        Even if React re-rendered at once, your running handler would still see the old value: it is a <code className="inline">const</code>{" "}
        from the render that created the handler. On top of that, React waits until the handler finishes (batching) so it can render once
        for all the updates.
      </p>
      <p>How to work with this:</p>
      <ul>
        <li>
          Need the new value right now? Calculate it into a variable first: <code className="inline">const next = count + 1; setCount(next);</code>
        </li>
        <li>
          Updating several times from the old value? Use the <strong>updater function</strong>:{" "}
          <code className="inline">{"setCount(c => c + 1)"}</code> — React passes the latest queued value.
        </li>
        <li>Need to do something with the new value? Usually do it right in the handler, using the <code className="inline">next</code> variable.</li>
      </ul>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q: Do children re-render when the parent re-renders?               */
/* ------------------------------------------------------------------ */

const FAMILY = {
  id: "App",
  children: [
    { id: "Header", children: [{ id: "Logo" }] },
    {
      id: "Page",
      children: [
        { id: "Sidebar", children: [{ id: "Links" }] },
        { id: "Feed", children: [{ id: "Post" }] },
      ],
    },
    { id: "Footer" },
  ],
};

function findIn(node, id) {
  if (node.id === id) return node;
  for (const k of node.children ?? []) {
    const f = findIn(k, id);
    if (f) return f;
  }
  return null;
}

function allIds(node) {
  return [node.id, ...(node.children ?? []).flatMap(allIds)];
}

function FamilyPicture() {
  const [picked, setPicked] = useState("Page");
  const [memoOn, setMemoOn] = useState(false);
  const rendered = [];
  const skipped = [];
  (function walk(n, isStart) {
    if (!isStart && memoOn && n.id === "Sidebar") {
      skipped.push(...allIds(n));
      return;
    }
    rendered.push(n.id);
    (n.children ?? []).forEach((k) => walk(k, false));
  })(findIn(FAMILY, picked), true);

  const decorate = (n) => ({
    id: n.id,
    label: n.id === "Sidebar" && memoOn ? "memo(Sidebar)" : n.id,
    tone: rendered.includes(n.id) ? "orange" : skipped.includes(n.id) ? "green" : "purple",
    sub: n.id === picked ? "state changed" : rendered.includes(n.id) ? "re-renders" : skipped.includes(n.id) ? "skipped ✓" : undefined,
    children: n.children?.map(decorate),
  });
  const calm = allIds(FAMILY).filter((id) => !rendered.includes(id) && !skipped.includes(id));

  return (
    <Figure
      title="Click a component to change its state"
      controls={<Switch checked={memoOn} onChange={setMemoOn} label="Wrap Sidebar in React.memo" />}
      onReset={() => {
        setPicked("Page");
        setMemoOn(false);
      }}
      caption="The component whose state changed re-renders, and so does everything below it. Parents and neighbours are not touched."
    >
      <Tree data={decorate(FAMILY)} highlight={rendered} dim={calm} onSelect={setPicked} nodeW={124} nodeH={50} gapY={44} />
      <Note tone="orange">
        <strong>{picked}</strong> changed → re-render:{" "}
        {rendered.map((id) => (
          <Pill key={id} tone="orange">
            {id}
          </Pill>
        ))}
        {skipped.length > 0 && (
          <>
            {" "}
            · skipped by memo: <Pill tone="green">Sidebar + Links</Pill>
          </>
        )}
      </Note>
    </Figure>
  );
}

function FamilyDetails() {
  return (
    <>
      <p>
        <strong>Yes, by default.</strong> When a component re-renders, React re-renders <em>all</em> the components it renders, all the way
        down — even if their props did not change. React does not check props by default, because checking also costs time and most
        renders are cheap.
      </p>
      <p>
        That is usually fine: a re-render is just a function call, and if the result is the same, the real page is not touched. It only
        matters when a child is slow (a big list, a chart).
      </p>
      <p>Two ways to stop a child re-rendering:</p>
      <ul>
        <li>
          <strong>React.memo</strong> — wrap the child. React then skips it when all its props are the same as last time.
        </li>
        <li>
          <strong>Pass it as children</strong> — if the parent with the state receives the child as{" "}
          <code className="inline">children</code>, the child was created by the component above, so it doesn't re-render when that state
          changes.
        </li>
      </ul>
      <Callout type="gotcha">
        Context is different: a component that reads a changed context re-renders even inside a memo-wrapped parent.
      </Callout>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q: Concurrent rendering, useTransition, useDeferredValue            */
/* ------------------------------------------------------------------ */

const KEY_X = [100, 180, 260];
const KEYS = ["R", "e", "a"];

function ConcurrentPicture() {
  const [mode, setMode] = useState("transition");
  const t = mode === "transition";
  // Where each key actually gets shown on screen.
  const shownAt = t ? KEY_X : [100, 284, 468];
  const listBlocks = t
    ? [
        { x: 136, w: 42, dropped: true },
        { x: 216, w: 42, dropped: true },
        { x: 296, w: 160, label: "list for “Rea” ✓" },
      ]
    : [
        { x: 136, w: 146, label: "list for “R”" },
        { x: 320, w: 146, label: "list for “Re”" },
        { x: 504, w: 106, label: "list “Rea”…" },
      ];
  return (
    <Figure
      title="Typing into a search box that filters 10,000 rows"
      controls={
        <Segmented
          value={mode}
          onChange={setMode}
          options={[
            { value: "plain", label: "Normal update" },
            { value: "transition", label: "With useTransition" },
          ]}
        />
      }
      caption="Orange = typing (urgent). Purple = filtering the big list (can wait). Compare where the letters appear in each view."
    >
      <Canvas width={620} height={230}>
        {KEYS.map((k, i) => (
          <React.Fragment key={k}>
            <Label x={KEY_X[i] + 17} y={20} size={13} weight={800} tone="orange">key “{k}”</Label>
            <Arrow
              from={[KEY_X[i] + 17, 28]}
              to={[shownAt[i] + 17, 84]}
              tone={shownAt[i] === KEY_X[i] ? "orange" : "red"}
              dashed={shownAt[i] !== KEY_X[i]}
            />
          </React.Fragment>
        ))}
        {KEYS.map((k, i) => (
          <Box key={k} x={shownAt[i]} y={88} w={34} h={50} tone="orange" title={k} rx={8} />
        ))}
        {listBlocks.map((b, i) => (
          <g key={i} opacity={b.dropped ? 0.6 : 1}>
            <Box x={b.x} y={88} w={b.w} h={50} tone={b.label?.includes("✓") ? "green" : "purple"} dashed={b.dropped} title={b.dropped ? "✂" : b.label} rx={8} />
          </g>
        ))}
        <Label x={20} y={118} anchor="start" size={12} weight={700}>work</Label>
        <line x1={20} y1={160} x2={610} y2={160} stroke="var(--border-strong)" strokeWidth="2" markerEnd="url(#arrow-gray)" />
        <Label x={608} y={176} anchor="end" size={12}>time →</Label>
        {t ? (
          <Label x={310} y={208} size={13.5} weight={700} tone="green">
            Letters appear at once. Old list work (✂) is thrown away when a new key arrives.
          </Label>
        ) : (
          <Label x={310} y={208} size={13.5} weight={700} tone="red">
            Each letter waits for the slow list to finish. Typing feels stuck.
          </Label>
        )}
      </Canvas>
    </Figure>
  );
}

function ConcurrentDetails() {
  return (
    <>
      <p>
        <strong>Concurrent rendering</strong> means React can work on an update in the background and <strong>interrupt</strong> it if
        something more urgent comes in. It is still one thread — React just stops every few milliseconds to check for urgent work. It is
        not on all the time: in React 18 it is used only for updates you mark as non-urgent.
      </p>
      <p>You mark updates as non-urgent with two hooks:</p>
      <Compare
        leftTone="good"
        leftTitle="useTransition"
        left={
          <p style={{ margin: 0 }}>
            Use it when <strong>you</strong> call the setter. Wrap the slow update: <code className="inline">{"startTransition(() => setQuery(v))"}</code>.
            You also get <code className="inline">isPending</code> to show a spinner.
          </p>
        }
        rightTitle="useDeferredValue"
        right={
          <p style={{ margin: 0 }}>
            Use it when you only <strong>receive</strong> a value (e.g. a prop). <code className="inline">useDeferredValue(query)</code> gives a
            copy that “lags behind” while React is busy.
          </p>
        }
      />
      <p>
        Both say the same thing to React: “keep the input fast; this other part can wait, and you may throw away old work”. They are not
        debouncing — there is no fixed delay. On a fast device the list updates almost at once.
      </p>
      <Callout type="gotcha">
        useDeferredValue only helps if the slow component can skip work, so wrap it in <code className="inline">memo</code>. And you can't use
        a transition for a controlled input's own value — the input must update urgently.
      </Callout>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q: What does StrictMode do?                                         */
/* ------------------------------------------------------------------ */

const STRICT_STEPS = [
  { title: "Render", sub: "call component", tone: "purple", devOnly: false },
  { title: "Render again", sub: "result ignored", tone: "purple", devOnly: true },
  { title: "Setup", sub: "connect()", tone: "orange", devOnly: false },
  { title: "Cleanup", sub: "disconnect()", tone: "red", devOnly: true },
  { title: "Setup again", sub: "connect()", tone: "orange", devOnly: true },
];

function StrictPicture() {
  const [env, setEnv] = useState("dev");
  const dev = env === "dev";
  const xs = [11, 133, 255, 377, 499];
  return (
    <Figure
      title="What happens when a component mounts"
      controls={
        <Segmented
          value={env}
          onChange={setEnv}
          options={[
            { value: "dev", label: "Development + StrictMode" },
            { value: "prod", label: "Production" },
          ]}
        />
      }
      caption="StrictMode adds the dashed steps, in development only. If your effect has a correct cleanup, the user can't tell the difference."
    >
      <Canvas width={620} height={190}>
        {xs.slice(0, -1).map((x, i) => (
          <Arrow key={x} from={[x + 110, 76]} to={[xs[i + 1] - 2, 76]} tone="gray" dashed={!dev} />
        ))}
        {STRICT_STEPS.map((s, i) => (
          <React.Fragment key={s.title}>
            <Box x={xs[i]} y={46} w={110} h={60} tone={s.tone} title={s.title} sub={s.sub} dim={!dev && s.devOnly} dashed={s.devOnly} />
            {s.devOnly && (
              <Label x={xs[i] + 55} y={30} size={11.5} weight={700} tone={dev ? "pink" : "gray"}>
                {dev ? "extra check" : "skipped"}
              </Label>
            )}
          </React.Fragment>
        ))}
        <Label x={20} y={140} anchor="start" size={13} weight={800}>Console:</Label>
        <Label x={100} y={140} anchor="start" size={13} weight={600} tone={dev ? "orange" : "green"}>
          {dev ? "connected → disconnected → connected" : "connected"}
        </Label>
        <Label x={20} y={172} anchor="start" size={13} weight={700} tone={dev ? "pink" : "green"}>
          {dev
            ? "A missing cleanup would show up here as two open connections 🐞"
            : "In production nothing runs twice."}
        </Label>
      </Canvas>
    </Figure>
  );
}

function StrictDetails() {
  return (
    <>
      <p>
        <code className="inline">{"<StrictMode>"}</code> is a wrapper with no UI. It <strong>only does something in development</strong>. It
        helps you find bugs early by doing extra checks:
      </p>
      <ul>
        <li>
          <strong>Renders components twice</strong> — if your render is not pure (e.g. it changes an outside variable), the double run makes
          the bug visible.
        </li>
        <li>
          <strong>Runs effects twice</strong> on mount: setup → cleanup → setup. This pretends the component was removed and added back,
          which really happens in real apps (e.g. the user leaves a screen and comes back). If your effect forgot its cleanup, you'll notice
          now. (React 19 does the same for ref callbacks.)
        </li>
        <li>
          <strong>Warns about old APIs</strong> that will break in future React versions.
        </li>
      </ul>
      <Callout type="gotcha" title="Don't “fix” it the wrong way">
        Don't remove StrictMode or add a ref flag to stop the second run. Fix the effect: add a cleanup (disconnect, clearInterval,
        removeEventListener, or ignore the stale fetch result).
      </Callout>
    </>
  );
}

/* ------------------------------------------------------------------ */

const questions = [
  {
    id: "how-rendering-works",
    topic: "rendering",
    level: "medium",
    q: "How does React rendering work?",
    short:
      "When state changes, React runs the affected components again to get a new description of the UI. It compares that with the previous description, then updates only the parts of the real page that changed. So it is: trigger → render → compare → commit → effects.",
    Picture: RenderingPicture,
    Details: RenderingDetails,
    code: `function Counter() {
  const [count, setCount] = useState(0);   // 1. trigger: setCount
  console.log("render", count);           // 2. render: this runs again
  return <p>{count}</p>;                   // 3–4. compare + commit: only the text changes
}`,
    codeLabel: "Counter.jsx",
    codeHighlight: [3],
    mistakes: [
      "“React re-renders the whole page every time.” It only re-runs the components that need it, and changes only what is different.",
      "“Render means the DOM was updated.” Render is just running your function. Updating the page is the commit step.",
    ],
    followUps: [
      { q: "Does a re-render always change the DOM?", a: "No. If the new description is the same as the old one, React changes nothing on the page. The render still cost a little time, though." },
      { q: "Is setState synchronous?", a: "No. setState asks React for an update. React batches updates together and re-renders afterwards, so the variable keeps its old value until the next render." },
      { q: "What is the virtual DOM?", a: "The lightweight description of the UI made of plain JavaScript objects. React compares two of them to find what changed." },
    ],
    related: ["rendering", "state", "performance"],
  },
  {
    id: "what-causes-rerender",
    topic: "rendering",
    level: "easy",
    q: "What causes a component to re-render?",
    short:
      "Four things: the first mount, the component's own state changing, its parent re-rendering, or a context value it reads changing. “Props changed” is not really a trigger on its own — props only change because the parent re-rendered, and the child re-renders then anyway.",
    Picture: TriggersPicture,
    Details: TriggersDetails,
    code: `function Parent() {
  const [n, setN] = useState(0);
  return (
    <>
      <button onClick={() => setN(n + 1)}>+1</button>
      <Child />   {/* no props, but it still re-renders on every click */}
    </>
  );
}`,
    codeLabel: "Parent.jsx",
    codeHighlight: [6],
    mistakes: [
      "“A component only re-renders when its props change.” Wrong: a child re-renders whenever its parent does, even with the same props (unless it uses memo).",
      "“Changing a ref or a variable re-renders.” No. Only state, parent renders and context cause a render.",
    ],
    followUps: [
      { q: "Does setting state to the same value re-render?", a: "Usually not. React compares with Object.is and bails out if the value is the same. (It may call the component once more before bailing out, but it won't touch children or the page.)" },
      { q: "How do you stop a child from re-rendering with its parent?", a: "Wrap it in React.memo, or restructure: move the state down, or pass the child in as children." },
      { q: "Does changing the key re-render?", a: "Changing a key is stronger than a re-render: React unmounts the old component and mounts a fresh one, so its state resets." },
    ],
    related: ["rendering", "state", "context"],
  },
  {
    id: "reconciliation-diffing",
    topic: "rendering",
    level: "medium",
    q: "What is reconciliation? How does React's diffing algorithm work?",
    short:
      "Reconciliation is how React compares the new tree of elements with the old one to find the smallest set of page changes. It's fast because of two assumptions: elements of a different type produce a different tree, so React replaces them; and keys tell React which list item is which. Same type in the same spot is updated in place and keeps its state.",
    Picture: DiffPicture,
    Details: DiffDetails,
    code: `// Same type in the same spot → updated, state is kept
{isAdmin ? <Panel role="admin" /> : <Panel role="user" />}

// Different type → destroyed and rebuilt, state is lost
{isAdmin ? <AdminPanel /> : <UserPanel />}

// New key → React treats it as a new component (a handy reset)
<ProfileForm key={userId} />`,
    codeLabel: "examples.jsx",
    codeHighlight: [2, 5, 8],
    mistakes: [
      "“React compares every node with every other node.” No — it only compares elements in the same position at the same level, which keeps it about O(n).",
      "“Using the array index as key is always fine.” It breaks when items are added, removed or reordered: React matches the wrong rows.",
    ],
    followUps: [
      { q: "Why not use the index as a key?", a: "If you insert or reorder items, indexes shift. React then matches the wrong items, which causes extra DOM work and state (like typed input) showing on the wrong row." },
      { q: "How can you reset a component's state on purpose?", a: "Give it a different key. React sees a new key as a new component and mounts it fresh." },
      { q: "Is reconciliation the same as Fiber?", a: "No. Reconciliation is the comparing idea. Fiber is the engine (since React 16) that performs it in small, pausable units." },
    ],
    related: ["rendering", "lists-keys"],
  },
  {
    id: "react-fiber",
    topic: "rendering",
    level: "hard",
    q: "What is React Fiber?",
    short:
      "Fiber is React's internal rendering engine, introduced in React 16. It splits rendering into small units of work — one “fiber” for each component or element in the tree — so React can pause, resume, prioritise or throw away work. That lets urgent things like typing and clicks jump ahead of big, slow updates, and it powers features like useTransition and Suspense.",
    Picture: FiberPicture,
    Details: FiberDetails,
    code: `// Roughly what one fiber (one unit of work) holds
{
  type: Counter,              // which component
  pendingProps: { start: 0 }, // its new props
  memoizedState: { … },       // its hooks and state
  child, sibling, return,     // links to walk the tree
  lanes,                      // how urgent this work is
}`,
    codeLabel: "a fiber (simplified)",
    codeHighlight: [7],
    mistakes: [
      "“Fiber makes React multi-threaded.” No. It's still one thread — React just splits work into small pieces and checks for urgent work in between.",
      "“Fiber is something you use in your code.” It's internal. You use it indirectly through features like startTransition and Suspense.",
    ],
    followUps: [
      { q: "Can the commit phase be interrupted?", a: "No. Only the render phase can pause. The commit always runs in one go so the screen is never half-updated." },
      { q: "What did Fiber make possible?", a: "Concurrent features: transitions (useTransition, useDeferredValue), Suspense for data, and better error handling with error boundaries." },
    ],
    related: ["rendering", "performance"],
  },
  {
    id: "render-vs-commit-phase",
    topic: "rendering",
    level: "medium",
    q: "What is the difference between the render phase and the commit phase?",
    short:
      "In the render phase React calls your components and works out what changed — nothing on the page changes, so this code must be pure. In the commit phase React applies the changes to the real DOM, sets refs and runs layout effects. Side effects like fetching go in useEffect, which runs after the commit.",
    Picture: PhasesPicture,
    Details: PhasesDetails,
    code: `function Profile({ user }) {
  document.title = user.name;      // ❌ side effect during render
  useEffect(() => {
    document.title = user.name;    // ✅ runs after the commit
  }, [user.name]);
  return <h1>{user.name}</h1>;     // ✅ render just returns JSX
}`,
    codeLabel: "Profile.jsx",
    codeHighlight: [2, 4],
    mistakes: [
      "“The render phase updates the DOM.” No — render only calculates. The DOM changes in the commit phase.",
      "“useEffect runs before the screen updates.” It runs after the commit, usually after the browser paints. useLayoutEffect is the one that runs before paint.",
    ],
    followUps: [
      { q: "Why must render be pure?", a: "React may call it many times, pause it or throw it away (StrictMode, concurrent rendering). Side effects there would run an unpredictable number of times." },
      { q: "useEffect vs useLayoutEffect?", a: "Both run after the DOM is updated. useLayoutEffect runs before the browser paints (good for measuring); useEffect usually runs after paint and doesn't block it." },
    ],
    related: ["rendering", "effects", "refs"],
  },
  {
    id: "batching-react-18",
    topic: "rendering",
    level: "medium",
    q: "What is batching in React? What changed in React 18?",
    short:
      "Batching means React groups several state updates into one re-render instead of rendering after each one. Before React 18 this only happened inside React event handlers. React 18, with createRoot, batches automatically everywhere — in setTimeout, promises and native event handlers too.",
    Picture: BatchingPicture,
    Details: BatchingDetails,
    code: `setTimeout(() => {
  setCount((c) => c + 1);
  setFlag((f) => !f);
  // React 17: 2 renders · React 18: 1 render
}, 1000);

import { flushSync } from "react-dom";
flushSync(() => setCount(1)); // opt out: render right now`,
    codeLabel: "batching.js",
    codeHighlight: [4],
    mistakes: [
      "“Each setState causes its own render.” Not in React 18: updates in the same event or tick are batched into one render.",
      "“Batching makes setState synchronous.” It's the opposite — batching is why the state variable doesn't change until the next render.",
    ],
    followUps: [
      { q: "How do you turn batching off?", a: "Wrap the update in flushSync from react-dom. React renders that update immediately. Use it rarely." },
      { q: "Does automatic batching work with ReactDOM.render?", a: "No. You get it only with the React 18 createRoot API. The old render API keeps the old behaviour (and React 19 removed ReactDOM.render completely)." },
    ],
    related: ["rendering", "state"],
  },
  {
    id: "state-not-immediate",
    topic: "rendering",
    level: "easy",
    q: "Why doesn't my state update immediately after I call setState?",
    short:
      "Because state is a snapshot. Each render gets its own fixed value, and setState doesn't change it — it asks React to render again with the new value. React waits until your event handler is done (batching), then re-renders. So reading the variable right after setState still gives the old value.",
    Picture: SnapshotPicture,
    Details: SnapshotDetails,
    code: `const [count, setCount] = useState(0);

function handleClick() {
  setCount(count + 1);
  setCount(count + 1);
  console.log(count);          // 0 — this render's value
}                              // next render: count is 1, not 2

// To add 2: setCount(c => c + 1); setCount(c => c + 1);`,
    codeLabel: "Counter.jsx",
    codeHighlight: [6, 9],
    mistakes: [
      "“setState is async, so I can await it.” setState returns nothing to await. The new value simply arrives in the next render.",
      "“Calling setCount(count + 1) twice adds 2.” Both calls read the same snapshot, so it adds 1. Use the updater form to add 2.",
    ],
    followUps: [
      { q: "How do I run code after the state has updated?", a: "Usually you don't need to wait: work out the next value in a variable and use it straight away in the handler. If something outside React must stay in sync with that state, use useEffect with the state in the dependency array." },
      { q: "When should I use the updater function?", a: "When the new state depends on the old one, especially if you update it several times in a row or inside a timeout." },
    ],
    related: ["state", "rendering"],
  },
  {
    id: "parent-rerender-children",
    topic: "rendering",
    level: "medium",
    q: "When a parent component re-renders, do its children re-render too?",
    short:
      "Yes. By default, when a component re-renders, React re-renders all of its children and their children, even if their props didn't change. That's usually cheap because the DOM only changes if the output differs. If a child is slow, you can skip it with React.memo, or pass it in as children so it isn't re-created.",
    Picture: FamilyPicture,
    Details: FamilyDetails,
    code: `function Page() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(!open)}>Menu</button>
      <Sidebar />   {/* re-renders on every click */}
      <Feed />      {/* so does this */}
    </>
  );
}`,
    codeLabel: "Page.jsx",
    codeHighlight: [6, 7],
    mistakes: [
      "“Children only re-render if their props change.” By default they re-render whenever the parent does. Props are only compared when you use memo.",
      "“Every re-render changes the DOM.” No — if the output is the same, React doesn't touch the page.",
    ],
    followUps: [
      { q: "Does a parent re-render when a child's state changes?", a: "No. Updates only flow down. The child and its own children re-render; the parent doesn't." },
      { q: "Should I wrap everything in memo then?", a: "No. Memo has a cost too (comparing props). Use it for slow components that often get the same props." },
    ],
    related: ["rendering", "performance", "props"],
  },
  {
    id: "concurrent-rendering",
    topic: "rendering",
    level: "hard",
    q: "What is concurrent rendering? What do useTransition and useDeferredValue do?",
    short:
      "Concurrent rendering lets React prepare an update in the background and interrupt it when something more urgent happens, like typing. useTransition lets you mark a state update as non-urgent with startTransition and gives you isPending. useDeferredValue gives you a copy of a value that can lag behind. Both keep the input fast while the slow part catches up.",
    Picture: ConcurrentPicture,
    Details: ConcurrentDetails,
    code: `const [text, setText] = useState("");
const [query, setQuery] = useState("");
const [isPending, startTransition] = useTransition();

function onChange(e) {
  setText(e.target.value);                            // urgent: input
  startTransition(() => setQuery(e.target.value));    // can wait: list
}
// Or, from a value you receive: const deferred = useDeferredValue(text);`,
    codeLabel: "Search.jsx",
    codeHighlight: [6, 7],
    mistakes: [
      "“Concurrent means React uses several threads.” It is still one thread. React just works in small pieces and can switch to urgent work.",
      "“useTransition is the same as debounce.” There is no fixed delay. On a fast device the update happens almost at once; on a slow one it waits.",
    ],
    followUps: [
      { q: "When would you pick useDeferredValue over useTransition?", a: "When you don't own the state setter — for example the value comes in as a prop or from a library." },
      { q: "What is isPending for?", a: "It's true while the transition is still rendering, so you can show a spinner or fade the old results." },
      { q: "Is concurrent rendering always on in React 18?", a: "No. It's used only for updates you mark (transitions, deferred values, Suspense). Normal updates stay urgent and synchronous." },
    ],
    related: ["rendering", "performance"],
  },
  {
    id: "strict-mode-double",
    topic: "rendering",
    level: "medium",
    q: "What does StrictMode do? Why do my effects run twice in development?",
    short:
      "StrictMode is a development-only helper with no UI. It renders components twice to catch impure render code, and runs effects setup → cleanup → setup to check that every effect cleans up properly. It does nothing in production. If an effect breaks when run twice, the fix is to add a proper cleanup, not to remove StrictMode.",
    Picture: StrictPicture,
    Details: StrictDetails,
    code: `useEffect(() => {
  const conn = createConnection(roomId);
  conn.connect();
  return () => conn.disconnect();  // ✅ makes the double run harmless
}, [roomId]);`,
    codeLabel: "ChatRoom.jsx",
    codeHighlight: [4],
    mistakes: [
      "“My effect runs twice, so there's a bug in React.” It's on purpose, in development only, to show missing cleanups.",
      "“Use a ref to make the effect run only once.” That hides the bug. Write a cleanup that undoes the setup.",
    ],
    followUps: [
      { q: "Does StrictMode affect production?", a: "No. All the double calls and warnings happen only in development builds." },
      { q: "How do you handle a fetch that runs twice?", a: "Use an ignore flag or AbortController in the cleanup so the first, cancelled request's result is ignored." },
    ],
    related: ["effects", "rendering"],
  },
];

export default questions;
