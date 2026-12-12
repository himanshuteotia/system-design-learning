import React, { useState } from "react";
import {
  Section,
  Callout,
  Summary,
  Figure,
  Btn,
  Segmented,
  Flash,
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
/* Fig 5.1 — State is a notebook attached to the component             */
/* ------------------------------------------------------------------ */

function NotebookDiagram() {
  return (
    <Diagram
      number="5.1"
      title="Every component can keep a notebook"
      caption="The component reads its number from React's notebook. A click writes a new number in the notebook. React keeps the notebook safe, even when the component is drawn again."
    >
      <Canvas width={600} height={250}>
        {/* the component */}
        <rect x={20} y={20} width={270} height={210} rx={14} fill="var(--c-purple-soft)" stroke="var(--c-purple)" strokeWidth="2" />
        <Label x={155} y={46} size={15} weight={800} tone="purple">
          🧩 Counter component
        </Label>
        <Box x={45} y={64} w={220} h={60} tone="gray" title="Count: 3" sub="what you see" />
        <Box x={85} y={152} w={140} h={54} tone="orange" title="＋1 button" sub="click me" />

        {/* the notebook */}
        <rect x={372} y={30} width={208} height={190} rx={10} fill="var(--c-blue-soft)" stroke="var(--c-blue)" strokeWidth="2" />
        {[52, 82, 112, 142, 172, 202].map((y) => (
          <circle key={y} cx={372} cy={y} r={6} fill="var(--bg-elev)" stroke="var(--c-blue)" strokeWidth="2" />
        ))}
        <Label x={480} y={62} size={15} weight={800} tone="blue">
          📒 React's notebook
        </Label>
        <line x1={392} y1={78} x2={566} y2={78} stroke="var(--c-blue)" strokeOpacity="0.35" />
        <Label x={480} y={128} size={26} weight={800}>
          count: 3
        </Label>
        <line x1={392} y1={144} x2={566} y2={144} stroke="var(--c-blue)" strokeOpacity="0.35" />
        <Label x={480} y={176} size={12}>
          kept safe between
        </Label>
        <Label x={480} y={194} size={12}>
          redraws
        </Label>

        <Arrow from={[360, 94]} to={[268, 94]} tone="blue" animated label="reads" />
        <Arrow from={[228, 179]} to={[360, 179]} tone="orange" animated label="writes" />
      </Canvas>
      <Analogy
        items={[
          { emoji: "📒", real: "A notebook", react: "State" },
          {
            emoji: "👀",
            real: "Reading the page",
            react: "The component using the value",
          },
          {
            emoji: "✏️",
            real: "Writing a new number",
            react: "Calling the set function",
          },
        ]}
      />
    </Diagram>
  );
}

/* ------------------------------------------------------------------ */
/* Fig 5.2 — click → setCount → redraw → new screen (with a live button) */
/* ------------------------------------------------------------------ */

const CYCLE_STEPS = [
  {
    icon: "👆",
    title: "You click",
    text: "Someone clicks the button.",
    tone: "orange",
  },
  {
    icon: "✏️",
    title: "setCount runs",
    text: "It gives React the new number to save.",
    tone: "blue",
  },
  {
    icon: "🔁",
    title: "React redraws",
    text: "React runs Counter again with the new number.",
    tone: "purple",
  },
  {
    icon: "🖥️",
    title: "New screen",
    text: "The button now shows the new number.",
    tone: "green",
  },
];

function CycleDemo() {
  const stepper = useStepper(CYCLE_STEPS.length, { interval: 1100 });
  const [values, setValues] = useState({ before: 0, after: 0 });
  const { step } = stepper;
  const inNotebook = step >= 1 ? values.after : values.before;
  const onScreen = step >= 3 ? values.after : values.before;

  function click() {
    setValues({ before: onScreen, after: values.after + 1 });
    stepper.setStep(0);
    stepper.play();
  }

  function reset() {
    stepper.reset();
    setValues({ before: 0, after: 0 });
  }

  return (
    <Figure
      number="5.2"
      title="What happens after a click"
      onReset={reset}
      controls={<StepControls stepper={stepper} total={CYCLE_STEPS.length} />}
      caption="Click the big button below. Watch the steps light up. The notebook changes first. The screen only changes when React redraws."
    >
      <Flow steps={CYCLE_STEPS} active={step} onStep={stepper.setStep} />
      <div className="ch05-live">
        <div className="d-col" style={{ alignItems: "center", gap: 6 }}>
          <span className="d-label">🖥️ Screen (click it!)</span>
          <Flash trigger={onScreen} color="green" style={{ borderRadius: 12 }}>
            <button className="ch05-bigbtn" onClick={click}>
              Count: {onScreen}
            </button>
          </Flash>
        </div>
        <div className="d-col" style={{ alignItems: "center", gap: 6 }}>
          <span className="d-label">📒 Notebook</span>
          <Flash trigger={inNotebook} color="blue" className="d-box tone-blue ch05-note">
            count: {inNotebook}
          </Flash>
        </div>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Fig 5.3 — a normal variable is wiped clean, state is kept           */
/* ------------------------------------------------------------------ */

function WipedVsKeptDiagram() {
  return (
    <Diagram
      number="5.3"
      title="Wiped clean vs kept safe"
      caption="Each redraw runs your component from the top. A normal variable starts again at 0. State is read from React's notebook, so it keeps its value."
    >
      <Canvas width={600} height={290}>
        <Label x={150} y={22} size={15} weight={800} tone="red">
          ❌ Normal variable
        </Label>
        <Box x={45} y={38} w={210} h={52} tone="gray" title="Redraw 1" sub="let count = 0" />
        <Arrow from={[150, 90]} to={[150, 120]} tone="orange" />
        <Box x={45} y={122} w={210} h={52} tone="orange" title="Click: count = 1" sub="nothing redraws 😶" />
        <Arrow from={[150, 174]} to={[150, 204]} tone="red" />
        <Box x={45} y={206} w={210} h={52} tone="red" title="Redraw 2" sub="let count = 0 again 🧽" />

        <line x1={300} y1={14} x2={300} y2={280} stroke="var(--border)" strokeDasharray="4 6" />

        <Label x={450} y={22} size={15} weight={800} tone="green">
          ✅ State
        </Label>
        <Box x={345} y={38} w={210} h={52} tone="blue" title="Redraw 1" sub="reads 0 from notebook" />
        <Arrow from={[450, 90]} to={[450, 120]} tone="orange" />
        <Box x={345} y={122} w={210} h={52} tone="orange" title="Click: setCount(1)" sub="writes 1 in notebook" />
        <Arrow from={[450, 174]} to={[450, 204]} tone="green" animated />
        <Box x={345} y={206} w={210} h={52} tone="green" title="Redraw 2" sub="reads 1 ✓" />
      </Canvas>
    </Diagram>
  );
}

/* ------------------------------------------------------------------ */
/* Fig 5.4 — two counters side by side                                 */
/* ------------------------------------------------------------------ */

function VarVsStateDemo() {
  const [varValue, setVarValue] = useState(0); // pretend "let count" (shown so you can peek at it)
  const [count, setCount] = useState(0);
  const [redraws, setRedraws] = useState(0);
  const [msg, setMsg] = useState(null);

  function clickLeft() {
    setVarValue(varValue + 1);
    setMsg({
      tone: "red",
      text: `Left: the variable is now ${varValue + 1}, but React was not told. The screen still says 0.`,
    });
  }
  function clickRight() {
    setCount(count + 1);
    setMsg({
      tone: "green",
      text: `Right: setCount wrote ${count + 1} in the notebook, and React redrew the screen.`,
    });
  }
  function redrawBoth() {
    setVarValue(0);
    setRedraws((r) => r + 1);
    setMsg({
      tone: "blue",
      text: "Both redrew. The normal variable started again at 0. State kept its number.",
    });
  }
  function reset() {
    setVarValue(0);
    setCount(0);
    setRedraws(0);
    setMsg(null);
  }

  return (
    <Figure
      number="5.4"
      title="Try it: normal variable vs state"
      onReset={reset}
      controls={
        <Btn small onClick={redrawBoth}>
          🔁 Make React redraw both
        </Btn>
      }
      caption="Click +1 on both sides a few times. The left number never changes on screen. Then press “Make React redraw both”: the left variable is wiped back to 0, but state keeps its number."
    >
      <div className="d-grid-2">
        <div className="d-col">
          <strong>❌ Normal variable</strong>
          <Flash trigger={redraws} color="orange" className="d-box ch05-screen">
            <span className="d-label">On screen</span>
            <div className="ch05-num">0</div>
            <Btn small variant="primary" onClick={clickLeft}>
              ＋1
            </Btn>
          </Flash>
          <div className="d-box tone-orange">
            The variable right now: <strong className="d-mono">{varValue}</strong>
          </div>
        </div>
        <div className="d-col">
          <strong>✅ State</strong>
          <Flash trigger={`${count}-${redraws}`} color="green" className="d-box ch05-screen">
            <span className="d-label">On screen</span>
            <div className="ch05-num">{count}</div>
            <Btn small variant="primary" onClick={clickRight}>
              ＋1
            </Btn>
          </Flash>
          <div className="d-box tone-blue">
            📒 Notebook: <strong className="d-mono">count = {count}</strong>
          </div>
        </div>
      </div>
      <div className="ch05-msg" style={{ color: msg ? `var(--c-${msg.tone})` : undefined }}>
        {msg ? msg.text : <span className="muted">Click a +1 button…</span>}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Fig 5.5 — each redraw is a photo                                    */
/* ------------------------------------------------------------------ */

function SnapshotDiagram() {
  const photos = [0, 1, 2];
  return (
    <Diagram
      number="5.5"
      title="Each redraw is a photo"
      caption="Each redraw is like a photo with its own number inside. Code in that photo always sees that number. A new number means a new photo."
    >
      <Canvas width={600} height={220}>
        {photos.map((n, i) => {
          const x = 20 + i * 200;
          return (
            <g key={n}>
              <rect x={x} y={14} width={160} height={190} rx={8} fill="var(--bg-elev)" stroke="var(--border-strong)" strokeWidth="2" />
              <rect x={x + 12} y={26} width={136} height={104} rx={4} fill="var(--c-blue-soft)" stroke="var(--c-blue)" strokeWidth="1.5" />
              <Label x={x + 80} y={50} size={12} tone="blue" weight={700}>
                count
              </Label>
              <Label x={x + 80} y={104} size={44} weight={800}>
                {n}
              </Label>
              <Label x={x + 80} y={156} size={14} weight={800}>
                📷 Redraw #{i + 1}
              </Label>
              <Label x={x + 80} y={182} size={12}>
                a click here sees {n}
              </Label>
            </g>
          );
        })}
        <Arrow from={[182, 78]} to={[218, 78]} tone="orange" label="click" />
        <Arrow from={[382, 78]} to={[418, 78]} tone="orange" label="click" />
      </Canvas>
    </Diagram>
  );
}

/* ------------------------------------------------------------------ */
/* Fig 5.6 — a queue of notes: count + 1 vs c => c + 1                 */
/* ------------------------------------------------------------------ */

const QUEUE_LABELS = ["Start: count is 0", "Read note 1", "Read note 2", "Read note 3", "Redraw with the result"];

function QueueDemo() {
  const [mode, setMode] = useState("plain");
  const stepper = useStepper(5, { interval: 1000 });
  const { step } = stepper;
  const plain = mode === "plain";
  const after = plain ? [1, 1, 1] : [1, 2, 3];
  const noteTitle = plain ? "Make it 1" : "Add 1";
  const result = after[2];

  function switchMode(m) {
    setMode(m);
    stepper.reset();
  }

  return (
    <Figure
      number="5.6"
      title="Three notes in a queue"
      onReset={stepper.reset}
      controls={
        <>
          <Segmented
            value={mode}
            onChange={switchMode}
            options={[
              { value: "plain", label: "count + 1 (×3)" },
              { value: "updater", label: "c => c + 1 (×3)" },
            ]}
          />
          <StepControls stepper={stepper} total={5} labels={QUEUE_LABELS} />
        </>
      }
      caption={
        plain
          ? "Press Play. In this photo count is 0, so every note says “make it 1”. Three notes, but the result is only 1."
          : "Press Play. Each note says “add 1 to whatever it is now”. React goes 0 → 1 → 2 → 3. The result is 3."
      }
    >
      <div className="ch05-stack">
        <div className="ch05-queue-scroll">
          <Canvas width={640} height={170}>
            <Label x={325} y={22} size={13} weight={700}>
              React's queue of notes (read left to right)
            </Label>
            <Box x={10} y={56} w={92} h={64} tone="blue" title="count" sub="starts at 0" active={step === 0} />
            {[0, 1, 2].map((i) => {
              const x = 130 + i * 130;
              const done = step >= i + 1;
              return (
                <g key={i}>
                  <Arrow from={[x - 26, 88]} to={[x - 2, 88]} tone="gray" />
                  <Box
                    x={x}
                    y={56}
                    w={102}
                    h={64}
                    tone="orange"
                    title={`📝 ${noteTitle}`}
                    sub={done ? `count → ${after[i]}` : "waiting…"}
                    active={step === i + 1}
                    dim={!done && step > 0}
                  />
                </g>
              );
            })}
            <Arrow from={[494, 88]} to={[518, 88]} tone={step >= 4 ? "green" : "gray"} animated={step >= 4} />
            <Box
              x={520}
              y={56}
              w={110}
              h={64}
              tone={step >= 4 ? (plain ? "red" : "green") : "gray"}
              title={step >= 4 ? `Result: ${result}` : "Result: ?"}
              sub={step >= 4 ? (plain ? "not 3 😕" : "yes, 3 🎉") : "after the queue"}
              active={step >= 4}
            />
            <Label x={325} y={152} size={12}>
              React reads all the notes first, then redraws once.
            </Label>
          </Canvas>
        </div>
        <CodeBlock
          highlight={[2, 3, 4]}
          code={
            plain
              ? `// in this photo, count is 0
setCount(count + 1); // note: "make it 1"
setCount(count + 1); // note: "make it 1"
setCount(count + 1); // note: "make it 1"`
              : `// c is "whatever the number is now"
setCount(c => c + 1); // note: "add 1"
setCount(c => c + 1); // note: "add 1"
setCount(c => c + 1); // note: "add 1"`
          }
        />
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Chapter                                                             */
/* ------------------------------------------------------------------ */

export const quiz = [
  {
    question: "What is state?",
    options: [
      "A CSS file",
      "A component's memory that React keeps between redraws",
      "A list of all components",
      "The browser's address bar",
    ],
    answer: 1,
    explain: "State is like a notebook. React keeps it safe, and the component reads it every time it is drawn.",
  },
  {
    question: "Why doesn't a normal `let count = 0` work as a counter?",
    options: [
      "Variables can't hold numbers",
      "Changing it doesn't tell React to redraw, and every redraw sets it back to 0",
      "It makes the app slow",
      "It only works in old browsers",
    ],
    answer: 1,
    explain: "The set function from useState saves the value and asks React to redraw. A normal variable does neither.",
  },
  {
    question: "count is 0. You call setCount(count + 1) three times in one click. What does the screen show?",
    options: ["0", "1", "3", "An error"],
    answer: 1,
    explain: "In this redraw count is 0, so each note says “make it 1”. Use setCount(c => c + 1) to really add three.",
  },
];

export default function StateChapter() {
  return (
    <>
      <p className="lead">
        So far, our components just showed data that was handed to them. Now they get a <strong>memory</strong>. When that memory changes,
        React redraws the screen for you. This is how buttons, forms and counters come to life.
      </p>

      <Words
        items={[
          {
            word: "State",
            means: "A component's memory. Values it keeps between redraws, like a count or some typed text.",
          },
          {
            word: "useState",
            means: "The React tool that gives a component a piece of state.",
          },
          {
            word: "Set function",
            means: "The function you call to change state, like setCount. It also tells React to redraw.",
          },
          {
            word: "Redraw (render)",
            means: "React running your component again to draw a fresh screen.",
          },
          {
            word: "Snapshot",
            means: "One redraw, frozen like a photo. Its values don't change inside it.",
          },
        ]}
      />

      <Section id="memory" title="1. State is a component's memory">
        <p>
          A component is a function. Every time React draws it, the function runs from the top. So how can it remember anything, like how
          many times a button was clicked?
        </p>
        <p>
          The answer is <strong>state</strong>. Think of it as a small notebook that React keeps for your component. The component reads
          from the notebook. A click writes a new value in it.
        </p>
        <NotebookDiagram />
        <p>
          You get a notebook page with <code className="inline">useState</code>. It gives you two things: the value now (
          <code className="inline">count</code>) and a pencil to change it (<code className="inline">setCount</code>).
        </p>
        <CodeBlock
          label="Counter.jsx"
          highlight={[2]}
          code={`function Counter() {
  const [count, setCount] = useState(0);
  return (
    <button onClick={() => setCount(count + 1)}>
      Count: {count}
    </button>
  );
}`}
        />
        <p>Each copy (instance) of Counter gets its own notebook. Put two Counters on a page and each one counts on its own.</p>
        <OneLine>State is a notebook React keeps for your component. useState gives you a page in it.</OneLine>
      </Section>

      <Section id="cycle" title="2. Click → change state → React redraws">
        <p>
          When you call <code className="inline">setCount</code>, you hand React a new number. React saves it in the notebook and redraws
          the component. This time <code className="inline">useState</code> gives back the new number, so the screen shows it.
        </p>
        <p>You never change the screen yourself. You only change the state.</p>
        <CycleDemo />
        <Callout type="gotcha" title="Make a new copy, don't change the old one">
          If your state is an object or a list, don't edit it in place. Make a new copy with the change, like{" "}
          <code className="inline">{'setUser({ ...user, name: "Ada" })'}</code>. React compares the old and new value. If it is the same
          object, React thinks nothing changed and may not redraw.
        </Callout>
        <OneLine>Click → setCount writes the new value → React redraws → new screen.</OneLine>
      </Section>

      <Section id="variable" title="3. Why a normal variable doesn't work">
        <p>
          Why not just use <code className="inline">let count = 0</code>? There are two problems.
        </p>
        <p>
          First, changing a normal variable doesn't tell React anything. So React never redraws. Second, every redraw runs your function
          from the top again. So <code className="inline">let count = 0</code> runs again, and the number is wiped back to 0.
        </p>
        <WipedVsKeptDiagram />
        <VarVsStateDemo />
        <Callout type="analogy">
          A normal variable is like writing on a whiteboard that gets wiped every time the room is used. State is like writing in a notebook
          that React keeps in its pocket.
        </Callout>
        <OneLine>A normal variable is wiped every redraw. State is kept safe by React.</OneLine>
      </Section>

      <Section id="snapshot" title="4. Each redraw is a photo">
        <p>
          Here is a surprise. After you call <code className="inline">setCount(count + 1)</code>, the variable{" "}
          <code className="inline">count</code> does not change right away.
        </p>
        <p>
          That's because each redraw is like a <strong>photo</strong>. Inside one photo, <code className="inline">count</code> is fixed. The
          new number only shows up in the next photo, when React redraws.
        </p>
        <SnapshotDiagram />
        <CodeBlock
          highlight={[3]}
          code={`function handleClick() {
  setCount(count + 1);
  console.log(count); // still the old number!
}`}
        />
        <OneLine>Each redraw is a photo. Its values don't change until the next photo.</OneLine>
      </Section>

      <Section id="queue" title="5. Adding one, three times">
        <p>
          What if you call <code className="inline">setCount(count + 1)</code> three times in one click? You might expect 3. You get 1.
        </p>
        <p>
          React doesn't redraw after each call. It puts each call in a <strong>queue</strong> (a waiting line of notes). When the click is
          done, it reads the notes in order, then redraws once.
        </p>
        <p>
          In this photo, <code className="inline">count</code> is 0. So <code className="inline">count + 1</code> is 1 every time. Each note
          says “make it 1”. If you want “add 1 to whatever it is now”, pass a small function instead:{" "}
          <code className="inline">c =&gt; c + 1</code>.
        </p>
        <QueueDemo />
        <Callout type="tip">
          When the new value depends on the old one, use the function form: <code className="inline">setCount(c =&gt; c + 1)</code>. It is
          always safe.
        </Callout>
        <OneLine>Set calls are notes in a queue. Use c =&gt; c + 1 to build on the latest value.</OneLine>
      </Section>

      <Summary
        title="Remember"
        items={[
          {
            term: "State",
            def: "A component's memory, kept safe by React between redraws.",
          },
          {
            term: "useState",
            def: "Gives you the value now and a set function to change it.",
          },
          {
            term: "Set function",
            def: "Saves the new value and tells React to redraw.",
          },
          {
            term: "Normal variable",
            def: "Wiped every redraw, and changing it doesn't redraw anything.",
          },
          {
            term: "Snapshot",
            def: "Inside one redraw, state is fixed. The new value arrives next redraw.",
          },
          {
            term: "c => c + 1",
            def: "Use this form when the new value depends on the old one.",
          },
        ]}
      />
    </>
  );
}
