import React, { useEffect, useRef, useState } from "react";
import {
  Section,
  Callout,
  Summary,
  Figure,
  Btn,
  Segmented,
  Switch,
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
/* Fig 8.1: draw the screen first, then run the effect                 */
/* ------------------------------------------------------------------ */

const ORDER_STEPS = [
  { icon: "📜", title: "Your component runs", text: "React works out what the screen should show.", tone: "purple" },
  { icon: "🖥️", title: "Screen is updated", text: "React puts the changes on the page. Usually you can see them now.", tone: "green" },
  { icon: "⚡", title: "Effect runs", text: "Now your extra job runs: a timer, a page title, loading data.", tone: "orange" },
];

function OrderFlow() {
  const stepper = useStepper(ORDER_STEPS.length, { interval: 1400 });
  return (
    <Figure
      number="8.1"
      title="Draw the screen first, then run the effect"
      onReset={stepper.reset}
      controls={<StepControls stepper={stepper} total={ORDER_STEPS.length} />}
      caption="Press Play. React always updates the screen first. Your effect waits until that is done."
    >
      <Flow steps={ORDER_STEPS} active={stepper.step} onStep={stepper.setStep} />
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Fig 8.2: a component's life                                         */
/* ------------------------------------------------------------------ */

function LifeTimeline() {
  return (
    <Diagram
      number="8.2"
      title="A component's life"
      caption="A component appears, may change a few times, then goes away. The effect runs after it appears and after each change it watches (see section 3). The clean up runs before each new run and when it goes away."
    >
      <Canvas width={620} height={220}>
        <Box x={20} y={10} w={160} h={56} tone="purple" title="🐣 Appears" sub="first time on screen" />
        <Box x={230} y={10} w={160} h={56} tone="blue" title="🔄 Changes" sub="a watched value changes" />
        <Box x={440} y={10} w={160} h={56} tone="gray" title="👋 Goes away" sub="removed from screen" />

        <Arrow from={[10, 96]} to={[610, 96]} tone="gray" />
        <Label x={606} y={86} anchor="end" size={12} weight={700}>time →</Label>
        {[100, 310, 520].map((x) => (
          <g key={x}>
            <line x1={x} y1={66} x2={x} y2={96} stroke="var(--border-strong)" strokeDasharray="3 4" />
            <circle cx={x} cy={96} r={6} fill="var(--text-muted)" />
          </g>
        ))}

        <Box x={35} y={118} w={130} h={34} tone="green" title="⚡ effect runs" />

        <Box x={245} y={118} w={130} h={34} tone="orange" title="🧹 clean up" />
        <Arrow from={[310, 152]} to={[310, 172]} tone="gray" />
        <Box x={245} y={174} w={130} h={34} tone="green" title="⚡ effect runs" />

        <Box x={455} y={118} w={130} h={34} tone="orange" title="🧹 clean up" />
      </Canvas>
    </Diagram>
  );
}

/* ------------------------------------------------------------------ */
/* Fig 8.3: try it: appear, change, go away                            */
/* ------------------------------------------------------------------ */

const BALL_COLORS = ["blue", "green", "purple", "pink"];

function Ball({ color, onLog }) {
  useEffect(() => {
    onLog("effect", `⚡ effect runs (colour: ${color})`);
    return () => onLog("cleanup", `🧹 clean up (colour: ${color})`);
    // onLog is a stable state setter wrapper from the parent.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [color]);
  return (
    <div className="ch08-ball fade-in" style={{ "--tone": `var(--c-${color})`, "--tone-soft": `var(--c-${color}-soft)` }}>
      <span className="ch08-ball-dot" />
      <strong>Hi, I'm here!</strong>
      <span className="muted" style={{ fontSize: 13 }}>colour: {color}</span>
    </div>
  );
}

let logSeq = 0;

function LifeDemo() {
  const [shown, setShown] = useState(true);
  const [colorIndex, setColorIndex] = useState(0);
  const [log, setLog] = useState([]);
  const onLog = useRef((kind, text) => setLog((l) => [...l.slice(-7), { id: logSeq++, kind, text }])).current;

  function reset() {
    setShown(false);
    setColorIndex(0);
    // Show again on the next tick so the "appears" effect is logged fresh.
    setTimeout(() => {
      setLog([]);
      setShown(true);
    }, 0);
  }

  return (
    <Figure
      number="8.3"
      title="Try it: appear, change, go away"
      onReset={reset}
      controls={
        <>
          <Btn small variant="primary" onClick={() => setShown((s) => !s)}>
            {shown ? "👋 Remove it" : "🐣 Show it"}
          </Btn>
          <Btn small onClick={() => setColorIndex((i) => (i + 1) % BALL_COLORS.length)} disabled={!shown}>
            🎨 Change colour
          </Btn>
        </>
      }
      caption="Change the colour: you see a clean up, then a new effect run. Remove it: you see one last clean up."
    >
      <div className="d-grid-2">
        <div className="d-col">
          <span className="d-label">🖥️ Screen</span>
          <div className="ch08-stage">{shown ? <Ball color={BALL_COLORS[colorIndex]} onLog={onLog} /> : <span className="muted">(nothing here)</span>}</div>
        </div>
        <div className="d-col">
          <span className="d-label">📋 What happened</span>
          <div className="d-col" style={{ gap: 6 }}>
            {log.length === 0 && <span className="muted">Click a button above…</span>}
            {log.map((e) => (
              <div key={e.id} className={`d-box fade-in tone-${e.kind === "effect" ? "green" : "orange"}`} style={{ padding: "6px 10px", fontSize: 14 }}>
                {e.text}
              </div>
            ))}
          </div>
        </div>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Fig 8.4: the watch list, three ways                                 */
/* ------------------------------------------------------------------ */

const EVENTS = ["1st draw", "count +1", "name changes", "count +1"];
const WATCH_ROWS = [
  { code: "useEffect(fn)", sub: "👀 no list: after every draw", runs: [true, true, true, true] },
  { code: "useEffect(fn, [])", sub: "👀 empty list: runs once", runs: [true, false, false, false] },
  { code: "useEffect(fn, [count])", sub: "👀 watches count", runs: [true, true, false, true] },
];

function WatchListDiagram() {
  const cols = [300, 390, 480, 570];
  return (
    <Diagram
      number="8.4"
      title="The watch list decides when the effect runs"
      caption="Read each row from left to right. A green ⚡ means the effect ran after that draw. A grey dash means React skipped it."
    >
      <Canvas width={630} height={250}>
        <Label x={20} y={28} anchor="start" size={12} weight={700}>What happened →</Label>
        {EVENTS.map((ev, i) => (
          <Label key={i} x={cols[i]} y={28} size={12} weight={700}>
            {ev}
          </Label>
        ))}
        {WATCH_ROWS.map((row, r) => {
          const y = 48 + r * 66;
          const cy = y + 26;
          return (
            <g key={row.code}>
              <Box x={10} y={y} w={232} h={52} tone="blue" mono title={row.code} sub={row.sub} />
              <line x1={262} y1={cy} x2={600} y2={cy} stroke="var(--border)" strokeWidth="2" />
              {row.runs.map((ran, i) =>
                ran ? (
                  <g key={i}>
                    <circle cx={cols[i]} cy={cy} r={19} fill="var(--c-green-soft)" stroke="var(--c-green)" strokeWidth="2" />
                    <text x={cols[i]} y={cy + 6} textAnchor="middle" fontSize="17">⚡</text>
                  </g>
                ) : (
                  <g key={i}>
                    <circle cx={cols[i]} cy={cy} r={19} fill="var(--bg-elev)" stroke="var(--border-strong)" strokeWidth="2" strokeDasharray="4 4" />
                    <Label x={cols[i]} y={cy + 6} size={18} weight={700}>–</Label>
                  </g>
                )
              )}
            </g>
          );
        })}
      </Canvas>
    </Diagram>
  );
}

/* ------------------------------------------------------------------ */
/* Fig 8.5: try the watch list                                         */
/* ------------------------------------------------------------------ */

const NAMES = ["Ada", "Bo", "Cy", "Di"];

function shouldRun(mode, what) {
  if (what === "first") return true;
  if (mode === "none") return true;
  if (mode === "empty") return false;
  return what === "count";
}

function WatchListDemo() {
  const [mode, setMode] = useState("count");
  const [count, setCount] = useState(0);
  const [nameIndex, setNameIndex] = useState(0);
  const [draws, setDraws] = useState([{ id: 0, label: "1st draw", ran: true }]);

  function restart(m = mode) {
    setMode(m);
    setCount(0);
    setNameIndex(0);
    setDraws([{ id: 0, label: "1st draw", ran: true }]);
  }
  function addDraw(what, label) {
    setDraws((d) => [...d, { id: d.length, label, ran: shouldRun(mode, what) }].slice(-8));
  }

  const runs = draws.filter((d) => d.ran).length;
  const code = mode === "none" ? "useEffect(fn)" : mode === "empty" ? "useEffect(fn, [])" : "useEffect(fn, [count])";

  return (
    <Figure
      number="8.5"
      title="Try it: pick a watch list"
      onReset={() => restart()}
      controls={
        <Segmented
          value={mode}
          onChange={(m) => restart(m)}
          options={[
            { value: "none", label: "No list" },
            { value: "empty", label: "[ ]" },
            { value: "count", label: "[count]" },
          ]}
        />
      }
      caption="Pick a watch list, then click the two buttons. Each card is one redraw. Green means the effect ran."
    >
      <div className="d-col">
        <div className="d-row">
          <Btn small variant="primary" onClick={() => { setCount(count + 1); addDraw("count", `count → ${count + 1}`); }}>
            ➕ count + 1
          </Btn>
          <Btn small onClick={() => { const n = (nameIndex + 1) % NAMES.length; setNameIndex(n); addDraw("name", `name → ${NAMES[n]}`); }}>
            ✏️ Change name
          </Btn>
          <code className="inline">{code}</code>
        </div>
        <div className="d-row">
          <Pill tone="blue">count = {count}</Pill>
          <Pill tone="blue">name = {NAMES[nameIndex]}</Pill>
          <Pill tone="green">effect ran {runs} {runs === 1 ? "time" : "times"}</Pill>
        </div>
        <div className="ch08-draws">
          {draws.map((d) => (
            <div key={d.id} className={`ch08-draw fade-in tone-${d.ran ? "green" : "gray"}`}>
              <span className="ch08-draw-icon">{d.ran ? "⚡" : "–"}</span>
              <span>{d.label}</span>
              <span className="muted" style={{ fontSize: 12 }}>{d.ran ? "effect ran" : "skipped"}</span>
            </div>
          ))}
        </div>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Fig 8.6: clean up = turn off the tap                                */
/* ------------------------------------------------------------------ */

function TapDiagram() {
  return (
    <Diagram
      number="8.6"
      title="Clean up is turning off the tap"
      caption="Each time an effect runs, it may turn on a tap (like a timer). Without clean up, the old taps keep running. With clean up, React turns off the old tap before it turns on a new one."
    >
      <Canvas width={620} height={250}>
        <Label x={150} y={22} size={15} weight={800} tone="red">❌ No clean up</Label>
        <Box x={50} y={40} w={200} h={48} tone="red" title="🚰 Tap 1" sub="still running 💧" />
        <Box x={50} y={98} w={200} h={48} tone="red" title="🚰 Tap 2" sub="still running 💧" />
        <Box x={50} y={156} w={200} h={48} tone="red" title="🚰 Tap 3" sub="still running 💧" />
        <Label x={150} y={234} size={13} weight={700} tone="red">Taps pile up. Water everywhere!</Label>

        <line x1={310} y1={14} x2={310} y2={240} stroke="var(--border)" strokeDasharray="4 6" />

        <Label x={470} y={22} size={15} weight={800} tone="green">✅ With clean up</Label>
        <Box x={370} y={40} w={200} h={48} tone="gray" dashed title="🚰 Tap 1" sub="turned off ✓" />
        <Box x={370} y={98} w={200} h={48} tone="gray" dashed title="🚰 Tap 2" sub="turned off ✓" />
        <Box x={370} y={156} w={200} h={48} tone="green" title="🚰 Tap 3" sub="the only one running 💧" />
        <Label x={470} y={234} size={13} weight={700} tone="green">Only one tap runs at a time.</Label>
      </Canvas>
      <Analogy
        items={[
          { emoji: "🚰", real: "Turning on a tap", react: "Starting a timer in an effect" },
          { emoji: "✋", real: "Turning it off before you leave", react: "The clean up function" },
        ]}
      />
    </Diagram>
  );
}

/* ------------------------------------------------------------------ */
/* Fig 8.7: try it: taps pile up                                       */
/* ------------------------------------------------------------------ */

const MAX_TAPS = 10;

function Tap({ run, cleanUp, registry, onDrip, onChange }) {
  useEffect(() => {
    const id = setInterval(onDrip, 1000);
    registry.current.add(id);
    onChange();
    if (!cleanUp) return undefined; // the bug: nothing turns this tap off
    return () => {
      clearInterval(id);
      registry.current.delete(id);
      onChange();
    };
    // registry/onDrip/onChange are stable; the demo re-runs on purpose when `run` changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run, cleanUp]);
  return (
    <div className="d-box tone-blue" style={{ textAlign: "center" }}>
      <strong>⏱ Timer component</strong>
      <div className="muted" style={{ fontSize: 13 }}>its effect has run {run + 1} {run === 0 ? "time" : "times"}</div>
    </div>
  );
}

function TapDemo() {
  const [cleanUp, setCleanUp] = useState(false);
  const [shown, setShown] = useState(true);
  const [run, setRun] = useState(0);
  const [drips, setDrips] = useState(0);
  const [running, setRunning] = useState(0);
  const registry = useRef(new Set());
  const onDrip = useRef(() => setDrips((d) => d + 1)).current;
  const onChange = useRef(() => setRunning(registry.current.size)).current;

  // Never leave real timers behind when this page goes away.
  useEffect(() => {
    const ids = registry.current;
    return () => ids.forEach((id) => clearInterval(id));
  }, []);

  function stopAll() {
    registry.current.forEach((id) => clearInterval(id));
    registry.current.clear();
  }
  function reset(nextCleanUp = cleanUp) {
    stopAll();
    setShown(false);
    setRun(0);
    setDrips(0);
    setRunning(0);
    setCleanUp(nextCleanUp);
    setTimeout(() => setShown(true), 0);
  }

  const expected = shown ? 1 : 0;
  const leaking = running > expected;

  return (
    <Figure
      number="8.7"
      title="Try it: forget to clean up"
      onReset={() => reset()}
      controls={
        <>
          <Switch checked={cleanUp} onChange={(v) => reset(v)} label="Clean up" />
          <Btn small variant="primary" onClick={() => setRun((r) => r + 1)} disabled={!shown || running >= MAX_TAPS}>
            🔁 Run effect again
          </Btn>
          <Btn small onClick={() => setShown((s) => !s)}>{shown ? "👋 Remove it" : "🐣 Show it"}</Btn>
        </>
      }
      caption="“Run effect again” changes a value on the watch list, so the effect runs again. With “Clean up” off, click it a few times, then remove the component. The taps keep running. Now switch “Clean up” on and try again."
    >
      <div className="d-grid-2">
        <div className="d-col">
          <span className="d-label">🖥️ Screen</span>
          {shown ? <Tap run={run} cleanUp={cleanUp} registry={registry} onDrip={onDrip} onChange={onChange} /> : <span className="muted">(component removed)</span>}
        </div>
        <div className="d-col">
          <span className="d-label">🚰 Taps (timers) still running: {running}</span>
          <div className="ch08-taps">
            {running === 0 && <span className="muted">No taps running.</span>}
            {Array.from({ length: running }, (_, i) => (
              <span key={i} className={`ch08-tap ${leaking ? "leak" : ""}`}>
                🚰<span className="ch08-drop">💧</span>
              </span>
            ))}
          </div>
          <Flash trigger={drips} color={leaking ? "red" : "blue"} style={{ borderRadius: 10, alignSelf: "flex-start", padding: "2px 8px" }}>
            <strong>💧 Drips so far: {drips}</strong>
          </Flash>
          {leaking ? (
            <div className="fade-in" style={{ color: "var(--c-red)", fontWeight: 700 }}>
              ❌ {running - expected} old {running - expected === 1 ? "tap is" : "taps are"} still running. Nobody turned {running - expected === 1 ? "it" : "them"} off!
            </div>
          ) : (
            <div className="fade-in" style={{ color: "var(--c-green)", fontWeight: 700 }}>✅ Only the taps you need are running.</div>
          )}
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
    question: "When does an effect run?",
    options: ["Before React updates the screen", "After React has updated the screen", "Only when you click a button", "Never on its own"],
    answer: 1,
    explain: "React updates the screen first. Then it runs your effect.",
  },
  {
    question: "What does useEffect(fn, []) with an empty list do?",
    options: ["Runs after every redraw", "Runs only once, after the component first appears", "Never runs", "Runs only when the list changes"],
    answer: 1,
    explain: "An empty watch list has nothing to watch, so the effect runs once and never again.",
  },
  {
    question: "Your effect starts a timer. What should the clean up do?",
    options: ["Start another timer", "Stop the timer", "Redraw the screen", "Nothing, timers stop by themselves"],
    answer: 1,
    explain: "Clean up turns off what the effect turned on. Otherwise old timers keep running.",
  },
];

export default function Effects() {
  return (
    <>
      <p className="lead">
        Sometimes a component needs to do an extra job after it shows up, like starting a timer or loading data. React gives you{" "}
        <code className="inline">useEffect</code> for that. This chapter shows <strong>when</strong> an effect runs and how to{" "}
        <strong>clean up</strong> after it.
      </p>

      <Words
        items={[
          { word: "Effect", means: "An extra job your component does after it shows up on screen, like starting a timer or changing the page title." },
          { word: "useEffect", means: "The React tool you use to add an effect to a component." },
          { word: "Watch list", means: "The list at the end of useEffect. The effect runs again when something on the list changes. Its real name is “dependency array”." },
          { word: "Clean up", means: "A small function that stops what the effect started, like turning off a timer." },
        ]}
      />

      <Section id="what" title="1. What is an effect?">
        <p>Most of a component's job is simple: take some data and say what the screen should look like.</p>
        <p>
          But some jobs are not about drawing. You might want to change the page title, start a timer, or load data from the internet. These
          extra jobs are called <strong>effects</strong>.
        </p>
        <p>
          React runs your effects at a special moment: after it has put the changes on the screen. Most of the time the person can already
          see the new page by then. So the page shows up fast, and the extra work happens after.
        </p>
        <OrderFlow />
        <p>Here is a tiny effect. It changes the text on the browser tab after the page appears:</p>
        <CodeBlock
          label="Page.jsx"
          highlight={[2, 3, 4]}
          code={`function Page() {
  useEffect(() => {
    document.title = "Hello!";
  });
  return <h1>Welcome</h1>;
}`}
        />
        <Callout type="analogy">
          Think of a waiter. First they bring your food (draw the screen). Then they do the extra jobs, like writing the bill (the effect). You
          don't wait for the bill before you can eat.
        </Callout>
        <OneLine>An effect is an extra job that runs after the screen is drawn.</OneLine>
      </Section>

      <Section id="life" title="2. A component's life">
        <p>Every component has a simple life. It <strong>appears</strong> on the screen. Its data may <strong>change</strong> a few times. Then one day it <strong>goes away</strong>.</p>
        <p>
          The effect runs after the component appears. When the data it watches changes, React first cleans up the old run, then runs the
          effect again.
          When the component goes away, React cleans up one last time.
        </p>
        <LifeTimeline />
        <LifeDemo />
        <OneLine>Appear → effect runs. Change → clean up, then run again. Go away → clean up.</OneLine>
      </Section>

      <Section id="watch-list" title="3. The watch list 👀">
        <p>
          You don't always want the effect to run after every redraw. So you can give <code className="inline">useEffect</code> a{" "}
          <strong>watch list</strong>: the values it should keep an eye on.
        </p>
        <p>After each redraw, React checks the list. Did anything on it change? If yes, the effect runs. If no, React skips it.</p>
        <WatchListDiagram />
        <WatchListDemo />
        <p>The watch list is the second thing you pass in. Here the effect only runs when <code className="inline">count</code> changes:</p>
        <CodeBlock
          label="Counter.jsx"
          highlight={[3]}
          code={`useEffect(() => {
  document.title = "Count: " + count;
}, [count]); // 👀 watch list`}
        />
        <Callout type="tip">
          Put every prop and state value your effect uses on the watch list. If the effect reads <code className="inline">count</code>,
          then <code className="inline">count</code> goes on the list.
        </Callout>
        <OneLine>No list = every time. Empty list = once. [count] = when count changes.</OneLine>
      </Section>

      <Section id="cleanup" title="4. Clean up: turn off the tap">
        <p>
          Some effects start something that keeps going, like a timer that ticks every second. If you never stop it, it keeps running even
          after you don't need it.
        </p>
        <p>
          To stop it, your effect can <strong>return a clean up function</strong>. React calls it before the effect runs again, and when the
          component goes away.
        </p>
        <TapDiagram />
        <TapDemo />
        <p>Here is a timer with a clean up. The highlighted line turns the tap off:</p>
        <CodeBlock
          label="Clock.jsx"
          highlight={[3]}
          code={`useEffect(() => {
  const id = setInterval(tick, 1000); // turn on the tap
  return () => clearInterval(id);     // turn it off
}, []);`}
        />
        <Callout type="key">
          Not every effect needs a clean up. Changing the page title is a one-off job. You only need clean up when the effect starts
          something that keeps going: a timer, a listener, or a connection.
        </Callout>
        <Callout type="info" title="Why does my effect run twice?">
          In development, React's Strict Mode runs each new effect twice on purpose: run, clean up, run. It checks that your clean up works.
          The real (built) app runs it once.
        </Callout>
        <OneLine>If your effect turns something on, return a function that turns it off.</OneLine>
      </Section>

      <Summary
        title="Remember"
        items={[
          { term: "Effect", def: "An extra job your component does, like a timer or loading data." },
          { term: "When it runs", def: "After React has updated the screen. Never while your component is working out what to show." },
          { term: "Watch list", def: "No list = every redraw. [] = only once. [count] = when count changes." },
          { term: "Clean up", def: "A function you return. It stops what the effect started." },
          { term: "When clean up runs", def: "Before the effect runs again, and when the component goes away." },
        ]}
      />
    </>
  );
}
