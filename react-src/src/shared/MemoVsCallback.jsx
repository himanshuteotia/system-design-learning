import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Diagram, Canvas, Box, Arrow, Label, Analogy, Figure, Btn, Flash, Pill, Callout, useRenderCount } from "../kit";

/*
 * useMemo vs useCallback, explained with pictures.
 * Used by the "useMemo & useCallback" chapter, the performance chapter, and the "useMemo vs useCallback" interview question.
 */

/* ------------------------------------------------------------------ */
/* 1. What does each one keep?                                         */
/* ------------------------------------------------------------------ */

export function KeepWhatDiagram({ number }) {
  return (
    <Diagram
      number={number}
      title="Same idea, different thing kept"
      caption="You hand both hooks a function. useMemo RUNS it and keeps the answer. useCallback does NOT run it; it keeps the function itself, so you can call it later (for example on a click)."
    >
      <Canvas width={640} height={300}>
        {/* useMemo row */}
        <Label x={14} y={24} anchor="start" size={15} weight={800} tone="blue">useMemo</Label>
        <Box x={14} y={38} w={170} h={64} tone="blue" title="() => sort(names)" sub="you give it a function" mono />
        <Arrow from={[184, 70]} to={[226, 70]} tone="blue" animated />
        <Box x={230} y={38} w={170} h={64} tone="purple" icon="⚙️" title="React runs it" sub="now, during render" />
        <Arrow from={[400, 70]} to={[442, 70]} tone="green" animated />
        <Box x={446} y={38} w={184} h={64} tone="green" icon="🎂" title="Keeps the ANSWER" sub='["Ada", "Bo", "Cy"]' />

        <line x1={14} y1={140} x2={626} y2={140} stroke="var(--border)" strokeDasharray="5 6" />

        {/* useCallback row */}
        <Label x={14} y={174} anchor="start" size={15} weight={800} tone="orange">useCallback</Label>
        <Box x={14} y={188} w={170} h={64} tone="orange" title="(id) => remove(id)" sub="you give it a function" mono />
        <Arrow from={[184, 220]} to={[226, 220]} tone="orange" animated />
        <Box x={230} y={188} w={170} h={64} tone="gray" icon="🚫" title="Doesn't run it" sub="just stores it" />
        <Arrow from={[400, 220]} to={[442, 220]} tone="green" animated />
        <Box x={446} y={188} w={184} h={64} tone="green" icon="📇" title="Keeps the FUNCTION" sub="the very same one" />

        <Label x={320} y={286} size={13} weight={700} tone="gray">
          Both only make a new one when something in the [dependency list] changes.
        </Label>
      </Canvas>
      <Analogy
        items={[
          { emoji: "🎂", real: "Bake the cake once, keep the cake", react: "useMemo keeps the result" },
          { emoji: "📇", real: "Keep the same recipe card, don't print a new copy", react: "useCallback keeps the function" },
        ]}
      />
    </Diagram>
  );
}

/* ------------------------------------------------------------------ */
/* 2. Live demo: same box or new box?                                  */
/* ------------------------------------------------------------------ */

// Gives every object/function a stable number, so we can show "same box" vs "new box".
function useBoxNumbers() {
  const map = useRef(new WeakMap());
  const next = useRef(1);
  return (thing) => {
    if (!map.current.has(thing)) map.current.set(thing, next.current++);
    return map.current.get(thing);
  };
}

const MemoChild = memo(function MemoChild({ label, prop, tone }) {
  const renders = useRenderCount();
  return (
    <Flash trigger={renders} color={tone} className="d-box" style={{ borderRadius: 10, padding: "8px 12px", fontSize: 13.5 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
        <span>
          🧩 <strong>memo child</strong> <span className="muted">gets {label}</span>
        </span>
        <Pill tone={tone}>drawn {renders}×</Pill>
      </div>
    </Flash>
  );
});

const START = ["Cy", "Ada", "Bo"];
const EXTRA = ["Dee", "Eli", "Fay", "Gus", "Hal"];

function BoxBadge({ n, prev }) {
  const same = prev !== undefined && prev === n;
  const isNew = prev !== undefined && prev !== n;
  return (
    <span className="mvc-box">
      <span className="d-mono">box #{n}</span>
      {same && <Pill tone="green">✓ same as last time</Pill>}
      {isNew && <Pill tone="red">🆕 new one</Pill>}
    </span>
  );
}

export function SameBoxDemo({ number }) {
  const [names, setNames] = useState(START);
  const [, setTick] = useState(0);
  const renders = useRenderCount();
  const [called, setCalled] = useState({ count: 0, saw: null });
  const memoRuns = useRef(0);
  const plainRuns = useRef(0);
  const boxOf = useBoxNumbers();
  const prev = useRef({});

  // Plain versions: brand new every render.
  plainRuns.current += 1;
  const plainSorted = [...names].sort();
  const plainFn = () => setCalled((c) => ({ count: c.count + 1, saw: names.length }));

  // Hooked versions: kept until `names` changes.
  const memoSorted = useMemo(() => {
    memoRuns.current += 1;
    return [...names].sort();
  }, [names]);
  // It reads `names`, so `names` must be in the dependency list.
  const callbackFn = useCallback(() => setCalled((c) => ({ count: c.count + 1, saw: names.length })), [names]);

  // Number the hooked values first, so on the first render they read "box #1" / "box #2".
  const nums = { memoSorted: boxOf(memoSorted), plainSorted: boxOf(plainSorted), callbackFn: boxOf(callbackFn), plainFn: boxOf(plainFn) };
  const last = prev.current;
  useEffect(() => {
    prev.current = nums;
  });

  const rerender = () => setTick((t) => t + 1);
  const changeInput = () => setNames((n) => [...n, EXTRA[(n.length - START.length) % EXTRA.length]]);

  return (
    <Figure
      number={number}
      title="Try it: same box or a new box each render?"
      caption="Press “Re-render the parent” a few times: the plain value and plain function become NEW every time, while useMemo and useCallback hand back the SAME ones. Now press “Change the input”: both hooks make a new one, because their dependency changed. Also watch how many times each function actually ran."
      controls={
        <div className="d-row">
          <Btn small variant="primary" onClick={rerender}>
            🔁 Re-render the parent
          </Btn>
          <Btn small onClick={changeInput}>
            ✏️ Change the input (add a name)
          </Btn>
          <Pill tone="purple">parent render #{renders}</Pill>
        </div>
      }
    >
      <div className="mvc-grid">
        <div className="mvc-card tone-blue">
          <div className="mvc-title">
            <span>useMemo</span> <span className="muted">keeps a value</span>
          </div>
          <div className="mvc-row">
            <span className="d-label">You get</span>
            <code className="inline">[{memoSorted.map((n) => `"${n}"`).join(", ")}]</code>
          </div>
          <div className="mvc-row">
            <span className="d-label">With useMemo</span>
            <BoxBadge n={nums.memoSorted} prev={last.memoSorted} />
          </div>
          <div className="mvc-row">
            <span className="d-label">Without</span>
            <BoxBadge n={nums.plainSorted} prev={last.plainSorted} />
          </div>
          <div className="mvc-row">
            <span className="d-label">Sort ran</span>
            <span>
              <strong>{memoRuns.current}×</strong> with useMemo · <strong>{plainRuns.current}×</strong> without
            </span>
          </div>
          <MemoChild label="the useMemo list" prop={memoSorted} tone="green" />
          <MemoChild label="the plain list" prop={plainSorted} tone="red" />
        </div>

        <div className="mvc-card tone-orange">
          <div className="mvc-title">
            <span>useCallback</span> <span className="muted">keeps a function</span>
          </div>
          <div className="mvc-row">
            <span className="d-label">You get</span>
            <code className="inline">ƒ handleClick</code>
            <Btn small onClick={callbackFn}>
              ▶ Call it
            </Btn>
          </div>
          <div className="mvc-row">
            <span className="d-label">With useCallback</span>
            <BoxBadge n={nums.callbackFn} prev={last.callbackFn} />
          </div>
          <div className="mvc-row">
            <span className="d-label">Without</span>
            <BoxBadge n={nums.plainFn} prev={last.plainFn} />
          </div>
          <div className="mvc-row">
            <span className="d-label">Function ran</span>
            <span>
              <strong>{called.count}×</strong>{" "}
              <span className="muted">
                only when you click “Call it”, never during render
                {called.saw != null && ` (last call saw ${called.saw} names)`}
              </span>
            </span>
          </div>
          <MemoChild label="the useCallback function" prop={callbackFn} tone="green" />
          <MemoChild label="the plain function" prop={plainFn} tone="red" />
        </div>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 3. useCallback is useMemo returning a function                      */
/* ------------------------------------------------------------------ */

export function SameThingDiagram({ number }) {
  return (
    <Diagram
      number={number}
      title="useCallback is a shortcut for useMemo"
      caption="These two lines do exactly the same thing. useCallback just saves you from writing the extra “() =>”."
    >
      <Canvas width={620} height={190}>
        <Box x={10} y={20} w={280} h={56} tone="orange" title="useCallback(fn, [a])" mono />
        <Label x={310} y={54} size={26} weight={800} tone="gray">=</Label>
        <Box x={330} y={20} w={280} h={56} tone="blue" title="useMemo(() => fn, [a])" mono />
        <Arrow from={[470, 76]} to={[470, 124]} tone="blue" animated />
        <Box x={360} y={126} w={220} h={52} tone="green" title="returns fn" sub="the answer IS the function" />
        <Arrow from={[150, 76]} to={[150, 124]} tone="orange" animated />
        <Box x={40} y={126} w={220} h={52} tone="green" title="returns fn" sub="the function you passed" />
      </Canvas>
    </Diagram>
  );
}

/* ------------------------------------------------------------------ */
/* 4. Side-by-side table                                               */
/* ------------------------------------------------------------------ */

const ROWS = [
  ["What it keeps", "The result (a value)", "The function itself"],
  ["Does React run your function?", "Yes, during render: the first time, then again when deps change", "No. You call it later, e.g. on click"],
  ["What you get back", "A number, array, object…", "A function"],
  ["Main reason to use it", "Skip a slow calculation", "Keep the same function for a memo child"],
  ["Also useful for", "Keeping an object the same between renders", "A function used in a useEffect dependency list"],
  ["Code", "useMemo(() => sort(list), [list])", "useCallback((id) => remove(id), [])"],
];

export function CompareTable() {
  return (
    <div className="mvc-table" role="table" aria-label="useMemo vs useCallback">
      <div className="mvc-table-row head" role="row">
        <span role="columnheader" />
        <span role="columnheader" className="blue">
          useMemo
        </span>
        <span role="columnheader" className="orange">
          useCallback
        </span>
      </div>
      {ROWS.map(([label, a, b], i) => (
        <div key={label} className="mvc-table-row" role="row">
          <span role="rowheader">{label}</span>
          <span role="cell" className={i === ROWS.length - 1 ? "d-mono" : undefined}>
            {a}
          </span>
          <span role="cell" className={i === ROWS.length - 1 ? "d-mono" : undefined}>
            {b}
          </span>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 5. Which one do I need? (clickable flowchart)                       */
/* ------------------------------------------------------------------ */

const FLOW = {
  start: { q: "What do you want to keep between renders?", options: [["The result of a calculation", "value"], ["A function I pass somewhere", "fn"]] },
  value: { q: "Is the calculation slow, or does the result go to a memo child / dependency list?", options: [["Yes", "useMemo"], ["No", "none-value"]] },
  fn: { q: "Does the function go to a memo child, or into a dependency list?", options: [["Yes", "useCallback"], ["No", "none-fn"]] },
  useMemo: { answer: "useMemo", tone: "blue", text: "Wrap the calculation: useMemo(() => calc(a), [a]). React reuses the answer until a changes." },
  useCallback: { answer: "useCallback", tone: "orange", text: "Wrap the function: useCallback((x) => …, [deps]). The child sees the same function and can skip re-rendering." },
  "none-value": { answer: "Neither", tone: "gray", text: "Just calculate it during render. Cheap work is faster without the hook." },
  "none-fn": { answer: "Neither", tone: "gray", text: "A new function each render is fine. Nobody is comparing it, so useCallback would only add cost." },
};

export function WhichOneFlow({ number }) {
  const [path, setPath] = useState(["start"]);
  const current = FLOW[path[path.length - 1]];
  return (
    <Figure
      number={number}
      title="Which one do I need?"
      onReset={() => setPath(["start"])}
      caption="Answer the questions. Most of the time the honest answer is “neither”. Use these hooks for a reason, not by habit."
    >
      <div className="mvc-flow">
        {path.map((key, i) => {
          const node = FLOW[key];
          if (node.answer) return null;
          const chosen = path[i + 1];
          return (
            <div key={key} className="mvc-step fade-in">
              <div className="mvc-q">❓ {node.q}</div>
              <div className="d-row">
                {node.options.map(([label, to]) => (
                  <Btn key={to} small variant={chosen === to ? "primary" : "default"} onClick={() => setPath([...path.slice(0, i + 1), to])}>
                    {label}
                  </Btn>
                ))}
              </div>
            </div>
          );
        })}
        {current.answer && (
          <div className={`d-box tone-${current.tone} fade-in`} style={{ padding: "14px 16px" }}>
            <div style={{ fontSize: 20, fontWeight: 800 }}>👉 {current.answer}</div>
            <p style={{ margin: "6px 0 0" }}>{current.text}</p>
          </div>
        )}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* 6. Pick the right hook (mini quiz)                                  */
/* ------------------------------------------------------------------ */

const SCENARIOS = [
  { text: "You filter 10,000 products by a search word. Typing in another box makes the page slow.", answer: "useMemo", why: "It's a slow calculation. useMemo keeps the filtered list until the search word changes." },
  { text: "You pass onDelete to a <TodoItem> that is wrapped in memo.", answer: "useCallback", why: "memo compares props. A new function each render would make every TodoItem re-render." },
  { text: "You add 2 + 2 to show a total.", answer: "Neither", why: "Tiny calculation. The hook would cost more than it saves." },
  { text: "Your useEffect depends on a fetchUser function defined in the component.", answer: "useCallback", why: "Without it, fetchUser is new each render, so the effect would run on every render." },
  { text: "You pass onClick to a plain <button>.", answer: "Neither", why: "A plain HTML button doesn't compare props. A new function is fine." },
  { text: "You pass a style object { color, size } to a memo child.", answer: "useMemo", why: "An object written inline is new every render. useMemo keeps the same object, so memo can skip." },
];

export function PickTheHook({ number }) {
  const [answers, setAnswers] = useState({});
  const score = SCENARIOS.filter((s, i) => answers[i] === s.answer).length;
  return (
    <Figure
      number={number}
      title="Practice: pick the right hook"
      onReset={() => setAnswers({})}
      caption={`Score: ${score} / ${SCENARIOS.length}. Pick an answer for each situation.`}
    >
      <div className="d-col">
        {SCENARIOS.map((s, i) => {
          const picked = answers[i];
          const right = picked === s.answer;
          return (
            <div key={i} className="mvc-scenario">
              <div>{s.text}</div>
              <div className="d-row" style={{ gap: 6 }}>
                {["useMemo", "useCallback", "Neither"].map((opt) => (
                  <button
                    key={opt}
                    className={`btn small ${picked === opt ? (right ? "success" : "danger") : ""}`}
                    onClick={() => setAnswers({ ...answers, [i]: opt })}
                  >
                    {opt}
                  </button>
                ))}
              </div>
              {picked && (
                <div className="fade-in" style={{ fontSize: 14, color: right ? "var(--c-green)" : "var(--c-red)" }}>
                  {right ? "✓ Right. " : `✗ Not quite: it's ${s.answer}. `}
                  <span style={{ color: "var(--text-soft)" }}>{s.why}</span>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Shared plain-English text                                           */
/* ------------------------------------------------------------------ */

export function MemoCallbackMistakes() {
  return (
    <Callout type="gotcha" title="Common mix-ups">
      <ul style={{ margin: 0 }}>
        <li>
          <strong>“useCallback makes my function faster.”</strong> No. It doesn't run your function at all. It only keeps the same function.
        </li>
        <li>
          <strong>“useCallback helps on its own.”</strong> Only if something compares the function: a <code className="inline">memo</code> child
          or a dependency list. Otherwise it does nothing useful.
        </li>
        <li>
          <strong>Forgetting a dependency.</strong> The hook then keeps an old version that sees old values (a “stale” value).
        </li>
        <li>
          <strong>Wrapping everything.</strong> Both hooks cost a little memory and a check every render. Use them for a reason.
        </li>
      </ul>
    </Callout>
  );
}
