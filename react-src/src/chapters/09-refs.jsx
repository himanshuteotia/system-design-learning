import React, { useEffect, useRef, useState } from "react";
import {
  Section,
  Callout,
  Summary,
  Figure,
  Btn,
  Flash,
  CodeBlock,
  useRenderCount,
  Diagram,
  Canvas,
  Box,
  Label,
  Arrow,
  Analogy,
  OneLine,
  Words,
} from "../kit";

/* ------------------------------------------------------------------ */
/* Fig 9.1: notebook (state) vs pocket box (ref)                       */
/* ------------------------------------------------------------------ */

function NotebookVsBox() {
  return (
    <Diagram
      number="9.1"
      title="State is a notebook. A ref is a box in your pocket."
      caption="Writing in the notebook (state) makes React redraw the screen. Putting something in the box (ref) just saves it. Nothing on the screen changes."
    >
      <Canvas width={620} height={250}>
        <Label x={150} y={22} size={15} weight={800} tone="blue">📒 useState</Label>
        <Box x={50} y={40} w={200} h={56} tone="blue" icon="📒" title="A notebook" sub="you write a new value" />
        <Arrow from={[150, 96]} to={[150, 158]} tone="green" animated />
        <Label x={162} y={132} anchor="start" size={12} weight={700} tone="green">React notices</Label>
        <Box x={50} y={160} w={200} h={56} tone="green" icon="🔄" title="Screen redraws" sub="shows the new value" />

        <line x1={310} y1={14} x2={310} y2={240} stroke="var(--border)" strokeDasharray="4 6" />

        <Label x={470} y={22} size={15} weight={800} tone="pink">📦 useRef</Label>
        <Box x={370} y={40} w={200} h={56} tone="pink" icon="📦" title="A box" sub="you put a value inside" />
        <Arrow from={[470, 96]} to={[470, 158]} tone="gray" dashed />
        <Label x={482} y={132} anchor="start" size={12} weight={700}>nobody notices</Label>
        <Box x={370} y={160} w={200} h={56} tone="gray" dashed icon="😶" title="No redraw" sub="value is saved quietly" />
      </Canvas>
      <Analogy
        items={[
          { emoji: "📒", real: "A notebook everyone watches", react: "State: change it and the screen redraws" },
          { emoji: "📦", real: "A box in your pocket", react: "Ref: keeps a value, no redraw" },
        ]}
      />
    </Diagram>
  );
}

/* ------------------------------------------------------------------ */
/* Fig 9.2: try it: state counter vs ref counter                       */
/* ------------------------------------------------------------------ */

function TwoCounters() {
  const [stateCount, setStateCount] = useState(0);
  const refCount = useRef(0);
  const insideBox = useRef(null);
  const draws = useRenderCount();

  // After every redraw, show what is really in the box.
  useEffect(() => {
    if (insideBox.current) insideBox.current.textContent = refCount.current;
  });

  function addToRef() {
    refCount.current += 1;
    // Peek inside the box without redrawing (just for this demo).
    if (insideBox.current) insideBox.current.textContent = refCount.current;
  }

  return (
    <div className="d-col">
      <div className="d-grid-2">
        <div className="d-box tone-blue d-col" style={{ gap: 8 }}>
          <strong>📒 State counter</strong>
          <Btn small variant="primary" onClick={() => setStateCount(stateCount + 1)}>
            State + 1
          </Btn>
          <div>
            On screen: <strong className="ch09-big">{stateCount}</strong>
          </div>
        </div>
        <div className="d-box tone-pink d-col" style={{ gap: 8 }}>
          <strong>📦 Ref counter</strong>
          <Btn small onClick={addToRef}>Ref + 1</Btn>
          <div>
            On screen: <strong className="ch09-big">{refCount.current}</strong>
          </div>
          <div className="muted" style={{ fontSize: 13.5 }}>
            Really in the box: <strong ref={insideBox} style={{ color: "var(--c-pink)" }} />
          </div>
        </div>
      </div>
      <Flash trigger={draws} color="green" className="d-box tone-green" style={{ textAlign: "center" }}>
        🔄 The screen has redrawn <strong>{draws}</strong> {draws === 1 ? "time" : "times"}
      </Flash>
    </div>
  );
}

function StateVsRefDemo() {
  const [key, setKey] = useState(0);
  return (
    <Figure
      number="9.2"
      title="Try it: state vs ref"
      onReset={() => setKey((k) => k + 1)}
      caption="Click “Ref + 1” a few times. The box fills up, but the screen does not redraw. Then click “State + 1”. The screen redraws, and now it shows the ref's new number too. (Showing a ref on screen is only for this demo. In real code, don't.)"
    >
      <TwoCounters key={key} />
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Fig 9.3: normal variable forgets, ref remembers                     */
/* ------------------------------------------------------------------ */

function ForgetVsRemember() {
  const cols = [300, 420, 540];
  return (
    <Diagram
      number="9.3"
      title="A normal variable forgets. A ref remembers."
      caption="Between clicks the screen redraws, and each redraw runs your component again from the top. A normal variable starts from 0 again, so it never gets past 1. A ref keeps its value from last time."
    >
      <Canvas width={620} height={210}>
        <Label x={115} y={22} size={12} weight={700}>Each click adds 1 to n</Label>
        {["Click 1", "Click 2", "Click 3"].map((t, i) => (
          <Label key={t} x={cols[i]} y={22} size={13} weight={700}>
            {t}
          </Label>
        ))}

        <Box x={10} y={44} w={210} h={54} tone="red" mono title="let n = 0" sub="normal variable" />
        {cols.map((x, i) => (
          <Box key={x} x={x - 45} y={48} w={90} h={46} tone="red" title="n = 1" sub={i === 0 ? "from 0" : "from 0 again"} />
        ))}
        <Arrow from={[348, 71]} to={[372, 71]} tone="gray" dashed />
        <Arrow from={[468, 71]} to={[492, 71]} tone="gray" dashed />
        <Label x={420} y={116} size={12} weight={700} tone="red">❌ forgotten every redraw</Label>

        <Box x={10} y={134} w={210} h={54} tone="green" mono title="useRef(0)" sub="a ref" />
        {cols.map((x, i) => (
          <Box key={x} x={x - 45} y={138} w={90} h={46} tone="green" title={`n = ${i + 1}`} sub={`from ${i}`} />
        ))}
        <Arrow from={[348, 161]} to={[372, 161]} tone="green" animated />
        <Arrow from={[468, 161]} to={[492, 161]} tone="green" animated />
        <Label x={420} y={206} size={12} weight={700} tone="green">✅ kept between redraws</Label>
      </Canvas>
    </Diagram>
  );
}

/* ------------------------------------------------------------------ */
/* Fig 9.4: a ref pointing at an input box                             */
/* ------------------------------------------------------------------ */

function PointerDiagram() {
  return (
    <Diagram
      number="9.4"
      title="A ref can point at something on the screen"
      caption="Give an input box a ref. React puts the real input box inside it. Now your code can reach it, for example to put the cursor in it."
    >
      <Canvas width={620} height={200}>
        <Box x={20} y={64} w={180} h={64} tone="pink" icon="📦" title="inputRef" sub="the box" mono />
        <Label x={110} y={154} size={12} weight={700} tone="pink">inputRef.current</Label>
        <Label x={110} y={172} size={12}>= the real input box</Label>

        <rect x={300} y={14} width={300} height={170} rx={14} fill="var(--bg)" stroke="var(--border-strong)" strokeWidth="2" />
        <Label x={318} y={40} anchor="start" size={13} weight={700}>🖥️ Screen</Label>
        <rect x={330} y={74} width={240} height={44} rx={10} fill="var(--bg-elev)" stroke="var(--c-pink)" strokeWidth="2.5" />
        <Label x={354} y={102} anchor="start" size={14}>Type your name…</Label>
        <line x1={346} y1={84} x2={346} y2={108} stroke="var(--c-pink)" strokeWidth="2" className="ch09-caret" />
        <rect x={330} y={132} width={110} height={34} rx={8} fill="var(--c-blue-soft)" stroke="var(--c-blue)" strokeWidth="1.5" />
        <Label x={385} y={154} size={13} weight={700}>Send</Label>
        <Arrow from={[202, 96]} to={[326, 96]} tone="pink" animated label="points at" />
      </Canvas>
    </Diagram>
  );
}

/* ------------------------------------------------------------------ */
/* Fig 9.5: try it: focus the input                                    */
/* ------------------------------------------------------------------ */

function FocusDemo() {
  const inputRef = useRef(null);
  const [pulse, setPulse] = useState(0);
  const [text, setText] = useState("");

  function act(fn) {
    setPulse((p) => p + 1);
    fn(inputRef.current);
  }

  return (
    <Figure
      number="9.5"
      title="Try it: use the ref to reach the input"
      onReset={() => setText("")}
      controls={
        <>
          <Btn small variant="primary" onClick={() => act((el) => el.focus())}>
            🎯 Focus it
          </Btn>
          <Btn
            small
            onClick={() =>
              act((el) => {
                setText("");
                el.focus();
              })
            }
          >
            🧹 Clear and focus
          </Btn>
        </>
      }
      caption="Click somewhere else on the page, then press “Focus it”. The button uses the ref to put the cursor in the input box."
    >
      <div className="ch09-pointer">
        <Flash trigger={pulse} color="pink" className="ch09-refchip">
          📦 <code>inputRef</code>
        </Flash>
        <span className={`ch09-arrow ${pulse ? "go" : ""}`} key={pulse} aria-hidden="true">
          ⟶
        </span>
        <input ref={inputRef} className="ch09-input" placeholder="Type your name…" value={text} onChange={(e) => setText(e.target.value)} />
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Fig 9.6: which one should I use?                                    */
/* ------------------------------------------------------------------ */

function ChooseDiagram() {
  return (
    <Diagram
      number="9.6"
      title="State or ref? Ask one question."
      caption="If the screen should show the change, use state. If you just need to remember something, use a ref."
    >
      <Canvas width={620} height={200}>
        <Box x={100} y={10} w={420} h={54} tone="orange" icon="🤔" title="Should the screen change too?" sub="when this value changes" />
        <Arrow from={[230, 64]} to={[160, 124]} tone="blue" label="Yes" />
        <Arrow from={[390, 64]} to={[460, 124]} tone="pink" label="No" />
        <Box x={40} y={126} w={240} h={60} tone="blue" icon="📒" title="useState" sub="the screen redraws" />
        <Box x={340} y={126} w={240} h={60} tone="pink" icon="📦" title="useRef" sub="just remember it" />
      </Canvas>
    </Diagram>
  );
}

const WHEN_ROWS = [
  { thing: "A number you show, like likes or a score", use: "state" },
  { thing: "Text the user types that you show back", use: "state" },
  { thing: "A timer's id (its ticket number), so you can stop it later", use: "ref" },
  { thing: "An input box you want to focus", use: "ref" },
  { thing: "How many times something happened (not shown)", use: "ref" },
];

function WhenTable() {
  return (
    <table className="ch09-table">
      <thead>
        <tr>
          <th>You want to keep…</th>
          <th>Use</th>
        </tr>
      </thead>
      <tbody>
        {WHEN_ROWS.map((r) => (
          <tr key={r.thing}>
            <td>{r.thing}</td>
            <td>
              <span className={`pill tone-${r.use === "state" ? "blue" : "pink"}`}>{r.use === "state" ? "📒 state" : "📦 ref"}</span>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

/* ------------------------------------------------------------------ */
/* Chapter                                                             */
/* ------------------------------------------------------------------ */

export const quiz = [
  {
    question: "You change a ref's value. What happens to the screen?",
    options: ["It redraws right away", "Nothing. The value is saved, but the screen does not redraw", "The page reloads", "React shows an error"],
    answer: 1,
    explain: "A ref is a quiet box. Changing it never makes the screen redraw.",
  },
  {
    question: "Where is the value of a ref kept?",
    options: ["In ref.value", "In ref.current", "In ref.state", "In ref()"],
    answer: 1,
    explain: "A ref is a box with one slot called current.",
  },
  {
    question: "You want a button that puts the cursor in an input box. What do you use?",
    options: ["A ref on the input box", "A new state variable", "An effect with no watch list", "Nothing, it can't be done"],
    answer: 0,
    explain: "Give the input a ref. Then call inputRef.current.focus() when the button is clicked.",
  },
];

export default function Refs() {
  return (
    <>
      <p className="lead">
        Sometimes a component needs to <strong>remember</strong> something without changing the screen. For that, React gives you{" "}
        <code className="inline">useRef</code>: a little box that keeps a value between redraws, quietly.
      </p>

      <Words
        items={[
          { word: "Ref", means: "A small box that keeps one value. Changing it does not redraw the screen." },
          { word: ".current", means: "The one slot inside the box. You read and write ref.current." },
          { word: "Redraw", means: "React running your component again and updating the screen. Also called a re-render." },
          { word: "Element", means: "One real thing on the page, like an input box or a button." },
        ]}
      />

      <Section id="box" title="1. A box that remembers quietly">
        <p>You already know state. When you change state, React redraws the screen to show the new value.</p>
        <p>
          A <strong>ref</strong> also keeps a value. But when you change it, React does not redraw anything. The value just sits in the box,
          ready for when you need it.
        </p>
        <NotebookVsBox />
        <StateVsRefDemo />
        <p>
          You make a ref with <code className="inline">useRef</code>. The value lives in <code className="inline">.current</code>. You
          usually change it inside an event handler (like a click) or an effect:
        </p>
        <CodeBlock
          label="Counter.jsx"
          highlight={[1, 4]}
          code={`const clicks = useRef(0);

function handleClick() {
  clicks.current = clicks.current + 1; // no redraw
}`}
        />
        <Callout type="gotcha" title="Not while drawing">
          Don't read or change <code className="inline">ref.current</code> in the main body of your component (the part that works out what
          to show). Use it in event handlers and effects. React can't keep the screen correct if the drawing depends on a ref.
        </Callout>
        <OneLine>A ref keeps a value. Changing it does not redraw the screen.</OneLine>
      </Section>

      <Section id="why-not-variable" title="2. Why not just a normal variable?">
        <p>Good question! Each time React redraws, it runs your component function again from the top.</p>
        <p>
          So a normal <code className="inline">let</code> variable starts fresh every time. Anything you saved in it is forgotten. A ref is
          different: React keeps the same box for you, redraw after redraw.
        </p>
        <ForgetVsRemember />
        <Callout type="analogy">
          A normal variable is like writing on a whiteboard that gets wiped every time the teacher starts a new lesson. A ref is a note in
          your pocket. It is still there next lesson.
        </Callout>
        <OneLine>Normal variables are wiped on every redraw. Refs are kept.</OneLine>
      </Section>

      <Section id="pointing" title="3. Pointing at things on the screen">
        <p>Refs have a second job. They can hold a real <strong>element</strong> from the page, like an input box.</p>
        <p>
          Why would you want that? Some things can only be done by touching the element itself: putting the cursor in a box, scrolling to a
          spot, or playing a video.
        </p>
        <PointerDiagram />
        <FocusDemo />
        <p>
          Pass the ref to the element with <code className="inline">ref=</code>. When React puts the element on the page, it also puts it
          in <code className="inline">.current</code>. (Before that, and after the element goes away, it is <code className="inline">null</code>.)
        </p>
        <CodeBlock
          label="NameForm.jsx"
          highlight={[2, 5]}
          code={`const inputRef = useRef(null);
<input ref={inputRef} />

function handleClick() {
  inputRef.current.focus(); // cursor goes in the box
}`}
        />
        <OneLine>Put a ref on an element, then use ref.current to reach it.</OneLine>
      </Section>

      <Section id="which" title="4. State or ref: which one?">
        <p>Here is the simple rule. Ask yourself: should the screen change when this value changes?</p>
        <ChooseDiagram />
        <WhenTable />
        <Callout type="gotcha">
          Don't show a ref's value on the screen and expect it to update. Changing a ref never makes the screen redraw. If people need to
          see it, use state.
        </Callout>
        <OneLine>Seen on screen → state. Just remembered → ref.</OneLine>
      </Section>

      <Summary
        title="Remember"
        items={[
          { term: "useRef", def: "Makes a little box that keeps one value between redraws." },
          { term: ".current", def: "Where the value lives. Read and change it in event handlers and effects, not while drawing." },
          { term: "No redraw", def: "Changing a ref never makes the screen redraw. Changing state does." },
          { term: "Pointing", def: "Put ref={myRef} on an element to reach it, for example to focus it." },
          { term: "The rule", def: "Shown on screen → state. Only remembered → ref." },
        ]}
      />
    </>
  );
}
