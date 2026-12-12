import React, { useEffect, useReducer, useRef, useState } from "react";
import { Diagram, Canvas, Box, Arrow, Label, Analogy, Figure, Segmented, Btn, Pill, Callout, Compare } from "../../kit";
import { KeepWhatDiagram, SameBoxDemo, SameThingDiagram, CompareTable, WhichOneFlow, PickTheHook, MemoCallbackMistakes } from "../../shared/MemoVsCallback";

/* ------------------------------------------------------------------ */
/* Q: What are hooks, and why were they added?                         */
/* ------------------------------------------------------------------ */

function WhatAreHooksPicture() {
  return (
    <Diagram
      title="Hooks plug React features into a plain function"
      caption="A function component on its own just returns JSX and forgets everything. Each hook plugs in one feature: memory, side effects, a saved box, or shared data."
    >
      <Canvas width={620} height={260}>
        <Box x={10} y={20} w={190} h={60} tone="blue" icon="🧠" title="useState" sub="remember a value" mono />
        <Box x={420} y={20} w={190} h={60} tone="orange" icon="⚡" title="useEffect" sub="talk to the outside" mono />
        <Box x={10} y={180} w={190} h={60} tone="pink" icon="📦" title="useRef" sub="a box that keeps a value" mono />
        <Box x={420} y={180} w={190} h={60} tone="green" icon="🌐" title="useContext" sub="read shared data" mono />

        <Box x={215} y={95} w={190} h={70} tone="purple" icon="🧩" title="Your function" sub="a component" active />

        <Arrow from={[200, 62]} to={[240, 92]} tone="blue" animated />
        <Arrow from={[420, 62]} to={[380, 92]} tone="orange" animated />
        <Arrow from={[200, 198]} to={[240, 168]} tone="pink" animated />
        <Arrow from={[420, 198]} to={[380, 168]} tone="green" animated />
      </Canvas>
      <Analogy
        items={[
          { emoji: "📱", real: "A phone with no apps", react: "A plain function component" },
          { emoji: "🔌", real: "Installing an app for one feature", react: "Calling a hook (useState, useEffect…)" },
        ]}
      />
    </Diagram>
  );
}

function WhatAreHooksDetails() {
  return (
    <>
      <p>
        <strong>Hooks</strong> are special functions whose names start with <code className="inline">use</code>. They let function components
        “hook into” React features. They arrived in React 16.8 (2019).
      </p>
      <Compare
        leftTitle="😓 Before hooks"
        rightTitle="😎 With hooks"
        left={
          <ul>
            <li>State and lifecycles needed a class.</li>
            <li>Related code was split across componentDidMount, componentDidUpdate, componentWillUnmount.</li>
            <li>Sharing logic meant wrappers (HOCs, render props): “wrapper hell”.</li>
            <li>
              Confusing <code className="inline">this</code>.
            </li>
          </ul>
        }
        right={
          <ul>
            <li>State in plain functions.</li>
            <li>One effect keeps related setup and cleanup together.</li>
            <li>Share logic with a custom hook: just a function.</li>
            <li>
              No <code className="inline">this</code> at all.
            </li>
          </ul>
        }
      />
      <p>
        Common built-in hooks: <code className="inline">useState</code>, <code className="inline">useEffect</code>,{" "}
        <code className="inline">useRef</code>, <code className="inline">useContext</code>, <code className="inline">useReducer</code>,{" "}
        <code className="inline">useMemo</code>, <code className="inline">useCallback</code>, <code className="inline">useLayoutEffect</code>.
      </p>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q: Rules of hooks                                                   */
/* ------------------------------------------------------------------ */

const DRAWERS = [
  { title: '🗄️ #1  "Ada"', sub: "useState" },
  { title: "🗄️ #2  30", sub: "useState" },
  { title: "🗄️ #3  effect", sub: "useEffect" },
];

function RulesPicture() {
  const [mode, setMode] = useState("bad");
  const [render, setRender] = useState(1);
  const skipped = mode === "bad" && render === 2;
  const calls = skipped
    ? [
        { title: 'useState("Ada")', sub: "always called", type: "useState" },
        { title: "useEffect(…)", sub: "now the 2nd call!", type: "useEffect" },
        null,
      ]
    : [
        { title: 'useState("Ada")', sub: "always called", type: "useState" },
        { title: "useState(30)", sub: mode === "bad" ? "inside if (showAge)" : "always called", type: "useState" },
        { title: "useEffect(…)", sub: "always called", type: "useEffect" },
      ];
  const rowY = (i) => 44 + i * 58;

  const msg =
    mode === "good"
      ? { tone: "green", text: "✅ Every render calls the same hooks in the same order, so each call opens its own drawer. The condition lives inside, after the hooks." }
      : render === 1
        ? { tone: "orange", text: "Looks fine… for now. showAge is true, so all three hooks run and fill drawers 1, 2 and 3. Now click “Render 2”." }
        : {
            tone: "red",
            text: "❌ showAge became false, so useState(30) was skipped. useEffect now opens drawer #2, which holds a number, and drawer #3 is left over. React stops with: “Rendered fewer hooks than expected.”",
          };

  return (
    <Figure
      title="React keeps hooks in numbered drawers"
      onReset={() => {
        setMode("bad");
        setRender(1);
      }}
      controls={
        <>
          <Segmented
            value={mode}
            onChange={(m) => {
              setMode(m);
              setRender(1);
            }}
            options={[
              { value: "bad", label: "❌ Hook inside an if" },
              { value: "good", label: "✅ Rules followed" },
            ]}
          />
          <Segmented
            value={render}
            onChange={setRender}
            options={[
              { value: 1, label: "Render 1" },
              { value: 2, label: "Render 2 (showAge = false)" },
            ]}
          />
        </>
      }
      caption="React doesn't know hooks by name. It only counts them: 1st call, 2nd call, 3rd call. Each number is a drawer where React keeps that hook's data between renders."
    >
      <Canvas width={620} height={220}>
        <Label x={140} y={24} size={13} weight={800} tone="purple">Your hook calls, in order</Label>
        <Label x={495} y={24} size={13} weight={800} tone="blue">React's drawers</Label>
        {DRAWERS.map((d, i) => {
          const call = calls[i];
          const wrong = !call || call.type !== d.sub;
          return (
            <g key={i}>
              {call ? (
                <Box x={20} y={rowY(i)} w={240} h={46} tone={wrong ? "red" : "purple"} title={call.title} sub={call.sub} active={wrong} mono />
              ) : (
                <Box x={20} y={rowY(i)} w={240} h={46} tone="gray" title="— no 3rd call —" dashed dim />
              )}
              {call && <Arrow from={[262, rowY(i) + 23]} to={[386, rowY(i) + 23]} tone={wrong ? "red" : "green"} label={wrong ? "✗ wrong drawer" : "✓"} />}
              <Box x={390} y={rowY(i)} w={210} h={46} tone={wrong ? "red" : "blue"} title={d.title} sub={!call ? "left over!" : d.sub} dashed={!call} />
            </g>
          );
        })}
      </Canvas>
      <div key={mode + render} className={`d-box fade-in tone-${msg.tone}`}>
        {msg.text}
      </div>
    </Figure>
  );
}

function RulesDetails() {
  return (
    <>
      <p>
        <strong>Rule 1: only call hooks at the top level.</strong> Not inside <code className="inline">if</code>, loops, nested functions, or
        after an early <code className="inline">return</code>. That way the hooks run in the same order on every render.
      </p>
      <p>
        <strong>Rule 2: only call hooks from React functions:</strong> function components and custom hooks. Not from regular functions, event
        handlers or classes.
      </p>
      <p>
        <strong>Why?</strong> React stores each component's hook data in a list, matched only by position. If the order changes between
        renders, a hook gets another hook's data. The ESLint plugin <code className="inline">eslint-plugin-react-hooks</code> catches these
        mistakes for you.
      </p>
      <Callout type="info">
        React 19's <code className="inline">use()</code> is the one exception: it may be called inside an <code className="inline">if</code>. All
        the classic hooks still follow both rules.
      </Callout>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q: useState vs useRef                                               */
/* ------------------------------------------------------------------ */

function StateVsRefPicture() {
  const [count, setCount] = useState(0);
  const box = useRef(0);
  const peek = useRef(null);
  const showPeek = () => {
    if (peek.current) peek.current.textContent = String(box.current);
  };
  useEffect(showPeek);

  return (
    <Figure
      title="Change a value: does the screen update?"
      onReset={() => {
        box.current = 0;
        setCount(0);
        showPeek();
      }}
      controls={
        <div className="d-row" style={{ gap: 8 }}>
          <Btn small variant="primary" onClick={() => setCount((c) => c + 1)}>
            +1 with useState
          </Btn>
          <Btn
            small
            onClick={() => {
              box.current += 1;
              showPeek();
            }}
          >
            +1 with useRef
          </Btn>
        </div>
      }
      caption="Click “+1 with useRef” a few times: the value in the box goes up, but the screen doesn't change, because React was never told. Then click “+1 with useState”: React re-renders, and the screen finally shows the ref's latest value too."
    >
      <Canvas width={620} height={240}>
        <Label x={10} y={22} anchor="start" size={13} weight={800} tone="blue">useState: a whiteboard everyone watches</Label>
        <Box x={10} y={34} w={170} h={56} tone="orange" title="setCount(c => c+1)" sub="you click" mono />
        <Arrow from={[180, 62]} to={[221, 62]} tone="orange" animated />
        <Box x={225} y={34} w={170} h={56} tone="purple" icon="🔁" title="Re-render" sub="React runs it again" />
        <Arrow from={[395, 62]} to={[436, 62]} tone="green" animated />
        <Box key={`s${count}`} x={440} y={34} w={170} h={56} tone="green" icon="🖥️" title={`Screen: ${count}`} sub="always up to date" active />

        <Label x={10} y={130} anchor="start" size={13} weight={800} tone="pink">useRef: a note in your pocket</Label>
        <Box x={10} y={142} w={170} h={56} tone="orange" title="ref.current += 1" sub="you click" mono />
        <Arrow from={[180, 170]} to={[221, 170]} tone="gray" dashed />
        <Box x={225} y={142} w={170} h={56} tone="gray" icon="🔕" title="No re-render" sub="React isn't told" dashed />
        <Arrow from={[395, 170]} to={[436, 170]} tone="gray" dashed />
        <Box x={440} y={142} w={170} h={56} tone="gray" icon="🖥️" title={`Screen: ${box.current}`} sub="old until next render" />
        <text x={525} y={224} textAnchor="middle" fontSize={13} fontWeight={700} style={{ fill: "var(--c-pink)" }}>
          <tspan>📦 real value in the box: </tspan>
          <tspan ref={peek} />
        </text>
      </Canvas>
    </Figure>
  );
}

function StateVsRefDetails() {
  return (
    <>
      <Compare
        leftTone="neutral"
        rightTone="neutral"
        leftTitle="useState"
        rightTitle="useRef"
        left={
          <ul>
            <li>Changing it re-renders the component.</li>
            <li>The new value appears on the next render.</li>
            <li>Use for anything shown on screen.</li>
          </ul>
        }
        right={
          <ul>
            <li>
              Changing <code className="inline">.current</code> does <strong>not</strong> re-render.
            </li>
            <li>The change is visible immediately.</li>
            <li>Use for things the screen doesn't show: timer ids, DOM elements, previous values.</li>
          </ul>
        }
      />
      <p>
        Both <strong>keep their value between renders</strong> (a normal <code className="inline">let</code> variable would reset every render).
        The difference is only whether React is told to update the screen.
      </p>
      <p>
        The most common use of a ref is pointing at a DOM element: <code className="inline">{"<input ref={inputRef} />"}</code>, then{" "}
        <code className="inline">inputRef.current.focus()</code>.
      </p>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q: How does useEffect work? (dependency array + cleanup)            */
/* ------------------------------------------------------------------ */

const DEP_INFO = {
  none: { label: "no array", line1: "(no array)", line2: "runs after EVERY render" },
  empty: { label: "[ ]", line1: "[ ]", line2: "runs once, after 1st render" },
  user: { label: "[userId]", line1: "[userId]" },
};

const freshSim = () => ({
  mounted: true,
  render: 1,
  userId: 1,
  theme: "light",
  prevUserId: null,
  result: "mount",
  log: [{ tone: "green", text: "Render 1 → connect(1)" }],
});

function EffectPicture() {
  const [deps, setDeps] = useState("user");
  const [sim, setSim] = useState(freshSim);

  const rerender = (patch) => {
    if (!sim.mounted) return;
    const next = { ...sim, ...patch, render: sim.render + 1, prevUserId: sim.userId };
    const changed = next.userId !== sim.userId;
    const result = deps === "none" || (deps === "user" && changed) ? "update" : "skip";
    const text =
      result === "update" ? `Render ${next.render} → disconnect(${sim.userId}), connect(${next.userId})` : `Render ${next.render} → skipped`;
    setSim({ ...next, result, log: [...sim.log, { tone: result === "update" ? "green" : "gray", text }].slice(-4) });
  };
  const toggleMount = () => {
    if (sim.mounted) {
      setSim({ ...sim, mounted: false, result: "unmount", prevUserId: sim.userId, log: [...sim.log, { tone: "pink", text: `Removed → disconnect(${sim.userId})` }].slice(-4) });
    } else {
      setSim(freshSim());
    }
  };

  const info = DEP_INFO[deps];
  const r = sim.result;
  let line2 = info.line2;
  if (deps === "user") {
    if (r === "mount") line2 = "1st render: always runs";
    else if (r === "unmount") line2 = "component removed";
    else line2 = `userId: ${sim.prevUserId} → ${sim.userId} ${sim.prevUserId !== sim.userId ? "changed!" : "same"}`;
  }
  if (r === "unmount") line2 = "component removed";

  return (
    <Figure
      title="The dependency array is a watch list"
      onReset={() => {
        setDeps("user");
        setSim(freshSim());
      }}
      controls={
        <>
          <Segmented
            label="Watch list:"
            value={deps}
            onChange={(d) => {
              setDeps(d);
              setSim(freshSim());
            }}
            options={Object.entries(DEP_INFO).map(([value, o]) => ({ value, label: o.label }))}
          />
          <div className="d-row" style={{ gap: 8 }}>
            <Btn small variant="primary" onClick={() => rerender({ userId: sim.userId + 1 })} disabled={!sim.mounted}>
              userId + 1
            </Btn>
            <Btn small onClick={() => rerender({ theme: sim.theme === "light" ? "dark" : "light" })} disabled={!sim.mounted}>
              Change theme
            </Btn>
            <Btn small onClick={toggleMount}>
              {sim.mounted ? "Remove component" : "Add it back"}
            </Btn>
          </div>
        </>
      }
      caption="After each render, React checks the watch list. If anything on it changed (or there is no list), it first runs the old cleanup, then runs the effect again. With [userId], changing the theme re-renders but skips the effect."
    >
      <Canvas width={620} height={170}>
        <Box
          x={10}
          y={50}
          w={150}
          h={70}
          tone={sim.mounted ? "purple" : "gray"}
          icon="🧱"
          title={sim.mounted ? `Render #${sim.render}` : "Removed"}
          sub={sim.mounted ? `userId ${sim.userId} · ${sim.theme}` : "unmounted"}
          dashed={!sim.mounted}
        />
        <Arrow from={[160, 85]} to={[196, 85]} tone="gray" />
        <rect x={200} y={25} width={200} height={120} rx={12} fill="var(--c-orange-soft)" stroke="var(--c-orange)" strokeWidth="2" />
        <Label x={300} y={50} size={13.5} weight={800} tone="orange">👀 Watch list</Label>
        <text x={300} y={84} textAnchor="middle" fontSize={16} fontWeight={700} style={{ fill: "var(--text)", fontFamily: "var(--mono)" }}>
          {info.line1}
        </text>
        <Label x={300} y={118} size={12.5} weight={600}>
          {line2}
        </Label>
        <Arrow from={[400, 85]} to={[436, 85]} tone="gray" />
        {r === "skip" ? (
          <Box x={440} y={55} w={170} h={60} tone="gray" icon="✋" title="Skipped" sub="nothing on the list changed" />
        ) : (
          <>
            <Box
              x={440}
              y={20}
              w={170}
              h={56}
              tone="pink"
              icon="🧹"
              title="1. Cleanup"
              sub={r === "mount" ? "nothing to clean yet" : `disconnect(${sim.prevUserId})`}
              active={r === "update" || r === "unmount"}
              dim={r === "mount"}
            />
            <Box
              x={440}
              y={94}
              w={170}
              h={56}
              tone="green"
              icon="▶"
              title="2. Run effect"
              sub={r === "unmount" ? "component is gone" : `connect(${sim.userId})`}
              active={r !== "unmount"}
              dim={r === "unmount"}
            />
          </>
        )}
      </Canvas>
      <div className="d-col" style={{ gap: 6 }}>
        <span className="d-label">What happened so far</span>
        <div className="d-row" style={{ gap: 6 }}>
          {sim.log.map((l, i) => (
            <Pill key={`${i}-${l.text}`} tone={l.tone}>
              {l.text}
            </Pill>
          ))}
        </div>
      </div>
    </Figure>
  );
}

function EffectDetails() {
  return (
    <>
      <p>
        <strong>useEffect runs code after React has updated the page</strong> (usually after the browser has painted it). Use it to keep your
        component in sync with something outside React: a network connection, a timer, a subscription, the page title.
      </p>
      <p>
        <strong>The dependency array</strong> is the list of values the effect uses. React compares each one with the last render (using{" "}
        <code className="inline">Object.is</code>):
      </p>
      <ul>
        <li>
          <strong>No array:</strong> runs after every render.
        </li>
        <li>
          <strong>
            <code className="inline">[]</code>:
          </strong>{" "}
          runs once after the first render; cleanup runs when the component is removed. (In development, StrictMode runs it, cleans up and
          runs it again once, to check your cleanup.)
        </li>
        <li>
          <strong>
            <code className="inline">[a, b]</code>:
          </strong>{" "}
          runs after the first render and whenever <code className="inline">a</code> or <code className="inline">b</code> changed.
        </li>
      </ul>
      <p>
        <strong>The cleanup</strong> is the function you return. React runs it before the effect runs again and when the component is removed.
        Use it to undo the effect: unsubscribe, clear a timer, abort a fetch.
      </p>
      <Callout type="gotcha">
        Objects and functions created during render are new every time, so putting them in the array makes the effect run on every render.
      </Callout>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q: useEffect vs useLayoutEffect                                     */
/* ------------------------------------------------------------------ */

function MiniFrame({ x, y, label, tip, tone }) {
  const tipX = tip === "wrong" ? x + 8 : x + 40;
  const tipY = tip === "wrong" ? y + 8 : y + 42;
  return (
    <g>
      <rect x={x} y={y} width={170} height={116} rx={10} fill="var(--bg)" stroke={`var(--c-${tone})`} strokeWidth="2" />
      <rect x={x + 60} y={y + 78} width={50} height={24} rx={6} fill="var(--c-blue-soft)" stroke="var(--c-blue)" />
      <Label x={x + 85} y={y + 95} size={11.5} weight={700} tone="blue">
        Button
      </Label>
      <rect x={tipX} y={tipY} width={90} height={26} rx={6} fill={`var(--c-${tone}-soft)`} stroke={`var(--c-${tone})`} strokeWidth="2" />
      <Label x={tipX + 45} y={tipY + 17} size={11.5} weight={700} tone={tone}>
        Tooltip
      </Label>
      <Label x={x + 85} y={y + 134} size={12.5} weight={700} tone={tone}>
        {label}
      </Label>
    </g>
  );
}

function LayoutEffectPicture() {
  const [mode, setMode] = useState("effect");
  const layout = mode === "layout";
  return (
    <Figure
      title="Before the paint, or after it?"
      controls={
        <Segmented
          value={mode}
          onChange={setMode}
          options={[
            { value: "effect", label: "Measure in useEffect" },
            { value: "layout", label: "Measure in useLayoutEffect" },
          ]}
        />
      }
      caption={
        layout
          ? "useLayoutEffect runs after React changes the DOM but BEFORE the browser paints. You measure, move the tooltip, and the very first thing the user sees is already right."
          : "useEffect usually runs AFTER the browser paints. The user first sees the tooltip in the wrong spot, then your effect moves it and the browser paints again: a visible flicker."
      }
    >
      <Canvas width={620} height={290}>
        <Box x={10} y={24} w={100} h={56} tone="purple" title="Render" sub="run function" />
        <Arrow from={[110, 52]} to={[121, 52]} tone="gray" />
        <Box x={125} y={24} w={110} h={56} tone="blue" title="Commit" sub="DOM updated" />
        <Arrow from={[235, 52]} to={[246, 52]} tone="gray" />
        <Box x={250} y={24} w={140} h={56} tone="pink" title="useLayoutEffect" sub="before paint" mono active={layout} dim={!layout} />
        <Arrow from={[390, 52]} to={[401, 52]} tone="gray" />
        <Box x={405} y={24} w={90} h={56} tone="green" icon="🖌️" title="Paint" sub="user sees" />
        <Arrow from={[495, 52]} to={[506, 52]} tone="gray" />
        <Box x={510} y={24} w={100} h={56} tone="orange" title="useEffect" sub="after paint" mono active={!layout} dim={layout} />

        <Label x={10} y={114} anchor="start" size={13} weight={800}>
          What the user sees:
        </Label>
        {layout ? (
          <>
            <MiniFrame x={60} y={128} label="1st paint: correct" tip="right" tone="green" />
            <Label x={420} y={180} size={14} weight={800} tone="green">
              ✓ no flicker
            </Label>
            <Label x={420} y={202} size={12.5}>
              (paint waited for your code)
            </Label>
          </>
        ) : (
          <>
            <MiniFrame x={60} y={128} label="1st paint: wrong spot" tip="wrong" tone="red" />
            <Arrow from={[236, 186]} to={[324, 186]} tone="orange" label="effect moves it" />
            <MiniFrame x={330} y={128} label="2nd paint: fixed" tip="right" tone="green" />
            <Label x={560} y={190} size={14} weight={800} tone="red">
              😖 flicker
            </Label>
          </>
        )}
      </Canvas>
    </Figure>
  );
}

function LayoutEffectDetails() {
  return (
    <>
      <p>
        Both hooks have the same shape (setup, cleanup, dependency array). The only difference is <strong>when</strong> they run.
      </p>
      <ul>
        <li>
          <code className="inline">useEffect</code> usually runs after the browser has painted. It doesn't block the screen, so it's the right
          default for almost everything: fetching, subscriptions, timers, logging.
        </li>
        <li>
          <code className="inline">useLayoutEffect</code> runs right after React changes the DOM, before the paint. The browser waits for it.
          Use it only when you must <strong>measure layout</strong> (size, position) and change something before the user sees it: tooltips,
          popovers, scroll position.
        </li>
      </ul>
      <Callout type="gotcha">
        Because it blocks painting, slow code in useLayoutEffect makes the app feel slow. And it doesn't run during server rendering (there is
        no layout on the server).
      </Callout>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q: useMemo vs useCallback                                           */
/* ------------------------------------------------------------------ */

function MemoCallbackPicture() {
  return (
    <>
      <KeepWhatDiagram />
      <SameBoxDemo />
    </>
  );
}

function MemoCallbackDetails() {
  return (
    <>
      <p>
        <strong>Why does “the same function” even matter?</strong> Every render runs your component again, so every function and object
        written inside it is created brand new. Usually that's fine. It only matters when something <em>compares</em> them: a child wrapped in{" "}
        <code className="inline">memo</code> (it skips re-rendering only if its props are the same), or a{" "}
        <code className="inline">useEffect</code> dependency list (it re-runs when an item is different).
      </p>
      <SameThingDiagram />
      <CompareTable />
      <WhichOneFlow />
      <PickTheHook />
      <MemoCallbackMistakes />
      <Callout type="tip">
        The React Compiler can add this memoization for you automatically. Interviewers still expect you to explain the difference.
      </Callout>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q: What is a stale closure?                                         */
/* ------------------------------------------------------------------ */

const MAX_TICKS = 8;

function StaleClosurePicture() {
  const [mode, setMode] = useState("bug");
  const [count, setCount] = useState(0);
  const [ticks, setTicks] = useState(0);
  const [running, setRunning] = useState(false);
  const bug = mode === "bug";

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => {
      setTicks((t) => t + 1);
      if (bug) setCount(count + 1); // the bug: `count` is the value from the render that started the timer
      else setCount((c) => c + 1); // the fix: ask React for the latest value
    }, 700);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, bug]);

  useEffect(() => {
    if (ticks >= MAX_TICKS) setRunning(false);
  }, [ticks]);

  const start = () => {
    setCount(0);
    setTicks(0);
    setRunning(true);
  };
  const reset = (m = mode) => {
    setMode(m);
    setRunning(false);
    setCount(0);
    setTicks(0);
  };

  return (
    <Figure
      title="The timer keeps an old photo of count"
      onReset={() => reset()}
      controls={
        <>
          <Segmented
            value={mode}
            onChange={(m) => reset(m)}
            options={[
              { value: "bug", label: "❌ setCount(count + 1)" },
              { value: "fix", label: "✅ setCount(c => c + 1)" },
            ]}
          />
          <Btn small variant="primary" onClick={running ? () => setRunning(false) : start}>
            {running ? "❚❚ Stop" : "▶ Start timer"}
          </Btn>
        </>
      }
      caption={
        bug
          ? "The interval's function was created in Render 1, when count was 0. It took a “photo” of count = 0 and keeps using it forever. So every tick does setCount(0 + 1), and the screen is stuck at 1."
          : "The updater form c => c + 1 doesn't read count from the photo. React hands it the latest value on every tick, so the count keeps going up."
      }
    >
      <Canvas width={620} height={250}>
        <Box x={10} y={24} w={170} h={64} tone="purple" icon="📸" title="Render 1" sub="count = 0" active={bug} />
        <Box x={440} y={24} w={170} h={64} tone="purple" icon="🧱" title="Latest render" sub={`count = ${count}`} active={!bug} />
        <Arrow from={[186, 56]} to={[434, 56]} tone="gray" dashed label="time passes…" />

        <Box
          x={200}
          y={140}
          w={220}
          h={64}
          tone="orange"
          icon="⏰"
          title="Interval callback"
          sub={bug ? "holds a photo: count = 0" : "uses c => c + 1"}
          active={running}
        />
        {bug ? (
          <>
            <Arrow from={[240, 140]} to={[110, 92]} tone="red" dashed animated />
            <Label x={160} y={130} anchor="end" size={12.5} weight={700} tone="red">
              reads the old count
            </Label>
          </>
        ) : (
          <>
            <Arrow from={[380, 140]} to={[510, 92]} tone="green" animated />
            <Label x={460} y={130} anchor="start" size={12.5} weight={700} tone="green">
              React gives the latest
            </Label>
          </>
        )}

        <Label x={310} y={236} size={13.5} weight={800} tone={bug ? "red" : "green"}>
          {ticks === 0
            ? "Press ▶ Start timer"
            : bug
              ? `Tick ${ticks}: setCount(0 + 1) → stuck at ${count}`
              : `Tick ${ticks}: count goes up → ${count} ✓`}
        </Label>
      </Canvas>
      <div className="d-row" style={{ justifyContent: "center" }}>
        <div className={`d-box tone-${bug && ticks > 1 ? "red" : "green"}`} style={{ fontSize: 18, fontWeight: 800, minWidth: 200, textAlign: "center" }}>
          On screen: {count}
          <span className="muted" style={{ fontSize: 13, fontWeight: 500 }}>
            {" "}
            · ticks: {ticks}/{MAX_TICKS}
          </span>
        </div>
      </div>
    </Figure>
  );
}

function StaleClosureDetails() {
  return (
    <>
      <p>
        <strong>A closure</strong> is a function that remembers the variables around it when it was created. In React, every render has its own
        props and state, like a photo of that moment. A function created during a render sees that render's photo.
      </p>
      <p>
        <strong>A stale closure</strong> happens when a function from an old render is still running later, for example inside{" "}
        <code className="inline">setInterval</code>, an event listener, or an effect with missing dependencies. It keeps seeing old values.
      </p>
      <p>
        <strong>Ways to fix it:</strong>
      </p>
      <ul>
        <li>
          Use the <strong>updater form</strong>: <code className="inline">setCount(c =&gt; c + 1)</code>. Best for state updates.
        </li>
        <li>
          Add the value to the <strong>dependency array</strong>, so the effect (and its function) is recreated with fresh values.
        </li>
        <li>
          Keep the latest value in a <strong>ref</strong> (<code className="inline">countRef.current</code>) when you only need to read it.
        </li>
      </ul>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q: useReducer vs useState                                           */
/* ------------------------------------------------------------------ */

const CART_START = { items: 0, total: 0 };
function cartReducer(state, action) {
  switch (action.type) {
    case "added":
      return { items: state.items + 1, total: state.total + action.price };
    case "removed":
      return state.items === 0 ? state : { items: state.items - 1, total: state.total - 5 };
    case "cleared":
      return CART_START;
    default:
      return state;
  }
}

function ReducerPicture() {
  const [state, dispatch] = useReducer(cartReducer, CART_START);
  const [last, setLast] = useState(null);
  const send = (action) => {
    setLast(action);
    dispatch(action);
  };
  const actionText = last ? (last.price ? `{ type: "${last.type}", price: 5 }` : `{ type: "${last.type}" }`) : "nothing sent yet";
  return (
    <Figure
      title="Send an action, the reducer decides the new state"
      onReset={() => {
        send({ type: "cleared" });
        setLast(null);
      }}
      controls={
        <div className="d-row" style={{ gap: 8 }}>
          <Btn small variant="primary" onClick={() => send({ type: "added", price: 5 })}>
            dispatch “added”
          </Btn>
          <Btn small onClick={() => send({ type: "removed" })}>
            dispatch “removed”
          </Btn>
          <Btn small onClick={() => send({ type: "cleared" })}>
            dispatch “cleared”
          </Btn>
        </div>
      }
      caption="Components don't change state themselves. They send an action describing what happened. One reducer function holds all the rules and returns the new state."
    >
      <Canvas width={620} height={180}>
        <Box key={`a${state.items}${last?.type}`} x={10} y={40} w={180} h={70} tone="orange" icon="📨" title="Action" sub={actionText} active={!!last} />
        <Arrow from={[190, 75]} to={[226, 75]} tone="orange" animated={!!last} />
        <Label x={208} y={30} size={12} weight={700} tone="orange">
          dispatch
        </Label>
        <Box x={230} y={30} w={160} h={90} tone="purple" icon="⚙️" title="Reducer" sub="(state, action) → new" />
        <Arrow from={[390, 75]} to={[426, 75]} tone="blue" animated={!!last} />
        <Box key={`s${state.items}`} x={430} y={40} w={180} h={70} tone="blue" icon="📦" title="New state" sub={`items: ${state.items}, total: $${state.total}`} active={!!last} />
        <Arrow from={[520, 112]} to={[330, 124]} tone="gray" dashed curve={-40} />
        <Label x={425} y={166} size={12.5} weight={600}>
          next time, this is the “old state”
        </Label>
      </Canvas>
    </Figure>
  );
}

function ReducerDetails() {
  return (
    <>
      <p>
        <strong>useReducer</strong> is another way to hold state. Instead of calling <code className="inline">setX</code> with a new value, you
        call <code className="inline">dispatch(action)</code>, and a <strong>reducer</strong> function <code className="inline">(state, action) =&gt; newState</code>{" "}
        works out the new value. It must be pure: no side effects, and it returns a new object instead of changing the old one.
      </p>
      <p>
        <strong>Pick useReducer when:</strong>
      </p>
      <ul>
        <li>The state has several related parts that change together (a form, a cart, a wizard).</li>
        <li>The next state depends on the previous one in many different ways.</li>
        <li>You want all the update rules in one place that is easy to read and unit-test.</li>
      </ul>
      <p>
        <strong>Stick with useState</strong> for simple, independent values: a toggle, a text field, a counter.
      </p>
      <Callout type="tip">
        The <code className="inline">dispatch</code> function never changes between renders, so it's safe to pass down to children or put in
        dependency arrays.
      </Callout>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q: What are custom hooks?                                           */
/* ------------------------------------------------------------------ */

function useWindowWidth() {
  const [width, setWidth] = useState(() => (typeof window === "undefined" ? 0 : window.innerWidth));
  useEffect(() => {
    const onResize = () => setWidth(window.innerWidth);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  return width;
}

function CustomHooksPicture() {
  const width = useWindowWidth();
  return (
    <Diagram
      title="Share the logic, not the state"
      caption="The custom hook is a recipe of other hooks. Each component that calls it gets its own copy of the state inside. Both show the same number only because both measure the same window. (The widths are live: resize your window.)"
    >
      <Canvas width={620} height={260}>
        <rect x={170} y={10} width={280} height={100} rx={14} fill="var(--c-pink-soft)" stroke="var(--c-pink)" strokeWidth="2" />
        <text x={310} y={38} textAnchor="middle" fontSize={15} fontWeight={800} style={{ fill: "var(--text)", fontFamily: "var(--mono)" }}>
          useWindowWidth()
        </text>
        <Box x={186} y={52} w={120} h={42} tone="blue" title="useState" mono />
        <Box x={314} y={52} w={120} h={42} tone="orange" title="useEffect" mono />

        <Arrow from={[250, 112]} to={[160, 164]} tone="pink" animated label="call 1" />
        <Arrow from={[370, 112]} to={[460, 164]} tone="pink" animated label="call 2" />

        <Box x={30} y={168} w={240} h={70} tone="purple" icon="🧩" title="<Header />" sub={`own useState · ${width}px`} />
        <Box x={350} y={168} w={240} h={70} tone="purple" icon="🧩" title="<Sidebar />" sub={`own useState · ${width}px`} />
        <Label x={310} y={207} size={12.5} weight={700} tone="gray">
          separate
        </Label>
      </Canvas>
    </Diagram>
  );
}

function CustomHooksDetails() {
  return (
    <>
      <p>
        A <strong>custom hook</strong> is a normal JavaScript function whose name starts with <code className="inline">use</code> and that calls
        other hooks. It lets you pull repeated stateful logic out of components and reuse it.
      </p>
      <p>
        <strong>Key point:</strong> custom hooks share <em>logic</em>, not <em>state</em>. Two components calling{" "}
        <code className="inline">useWindowWidth()</code> each get their own <code className="inline">useState</code>. To share the actual data,
        you'd lift state up or use context.
      </p>
      <p>
        The <code className="inline">use</code> prefix matters: it tells React's lint rules to check the rules of hooks inside it. Good examples
        to mention: <code className="inline">useFetch</code>, <code className="inline">useDebounce</code>,{" "}
        <code className="inline">useLocalStorage</code>, <code className="inline">useOnlineStatus</code>.
      </p>
    </>
  );
}

/* ------------------------------------------------------------------ */

const questions = [
  {
    id: "what-are-hooks",
    topic: "hooks",
    level: "easy",
    q: "What are hooks, and why were they added to React?",
    short:
      "Hooks are functions starting with “use” that let function components use React features like state and side effects. They were added in React 16.8 so we don't need classes for that, so related logic stays together instead of being split across lifecycle methods, and so stateful logic can be reused with custom hooks.",
    Picture: WhatAreHooksPicture,
    Details: WhatAreHooksDetails,
    code: `function Profile({ userId }) {
  const [user, setUser] = useState(null);          // memory
  useEffect(() => {                                // talk to the outside
    fetchUser(userId).then(setUser);
  }, [userId]);
  return <p>{user ? user.name : "Loading…"}</p>;
}`,
    codeLabel: "Profile.jsx",
    codeHighlight: [2, 3],
    mistakes: [
      "“Hooks work in class components.” They don't. Hooks only work in function components and custom hooks.",
      "“Hooks replaced the need to understand React's lifecycle.” You still need to know when components render and when effects run.",
    ],
    followUps: [
      { q: "Name some built-in hooks.", a: "useState, useEffect, useContext, useRef, useReducer, useMemo, useCallback, useLayoutEffect, useId, useTransition." },
      { q: "Do hooks make class components obsolete?", a: "For new code, mostly yes. Classes still work, and error boundaries still need one." },
    ],
    related: ["hooks-rules", "state", "effects"],
  },
  {
    id: "rules-of-hooks",
    topic: "hooks",
    level: "medium",
    q: "What are the rules of hooks, and why do they exist?",
    short:
      "Two rules: only call hooks at the top level of a component or custom hook, never inside conditions, loops or nested functions; and only call them from React function components or custom hooks. They exist because React identifies each hook by the order it's called in, so the order must be the same on every render.",
    Picture: RulesPicture,
    Details: RulesDetails,
    code: `function Profile({ showAge }) {
  const [name] = useState("Ada");
  // ❌ if (showAge) { const [age] = useState(30); }
  const [age] = useState(30);                       // ✅ always call it…
  useEffect(() => { document.title = name; });
  return <p>{name}{showAge && ", " + age}</p>;      // …and check the condition here
}`,
    codeLabel: "Profile.jsx",
    codeHighlight: [4, 6],
    mistakes: [
      "“React finds hooks by their variable names.” It doesn't. It only knows the order of calls.",
      "“An early return before a hook is fine.” It isn't. Returning early skips the hooks below it on some renders, which changes the order.",
    ],
    followUps: [
      { q: "How do you run an effect only sometimes?", a: "Call useEffect every time, and put the if inside the effect function." },
      { q: "What catches these mistakes?", a: "The eslint-plugin-react-hooks rule “rules-of-hooks”, which comes with most React setups." },
    ],
    related: ["hooks-rules"],
  },
  {
    id: "usestate-vs-useref",
    topic: "hooks",
    level: "medium",
    q: "useState vs useRef: when do you use each?",
    short:
      "Both keep a value between renders. Changing state with its setter tells React to re-render, so use state for anything the screen shows. Changing ref.current does not re-render, so use a ref for values the screen doesn't need: a DOM element, a timer id, or the previous value of something.",
    Picture: StateVsRefPicture,
    Details: StateVsRefDetails,
    code: `function Stopwatch() {
  const [seconds, setSeconds] = useState(0);   // shown on screen → state
  const timerId = useRef(null);                // not shown → ref
  const start = () => {
    timerId.current = setInterval(() => setSeconds((s) => s + 1), 1000);
  };
  const stop = () => clearInterval(timerId.current);
  return <p>{seconds}s</p>;
}`,
    codeLabel: "Stopwatch.jsx",
    codeHighlight: [2, 3],
    mistakes: [
      "“A ref is just for DOM elements.” It can hold any value you want to keep without re-rendering.",
      "“I'll read ref.current in JSX to show it.” The screen won't update when it changes. If it's shown, it should be state.",
    ],
    followUps: [
      { q: "Why not just use a normal variable?", a: "A let variable inside the component is reset on every render. A ref keeps its value." },
      { q: "When is a ref's .current set for a DOM element?", a: "During the commit, before effects run. So it's ready inside useEffect and event handlers, but not during the first render." },
      { q: "Can I read or change ref.current while rendering?", a: "Avoid it (except to set a starting value once). Render should be pure; read and write refs in event handlers and effects." },
    ],
    related: ["refs", "state"],
  },
  {
    id: "how-useeffect-works",
    topic: "hooks",
    level: "medium",
    q: "How does useEffect work? Explain the dependency array and the cleanup function.",
    short:
      "useEffect runs your code after React updates the screen, to sync with something outside React. The dependency array is a watch list: with no array it runs after every render, with [] only after the first, and with [a, b] whenever a or b changed. The function you return is the cleanup: React runs it before the next run and when the component is removed.",
    Picture: EffectPicture,
    Details: EffectDetails,
    code: `function ChatRoom({ userId }) {
  useEffect(() => {
    const conn = connect(userId);       // run after render
    return () => conn.disconnect();     // cleanup: before next run / on removal
  }, [userId]);                         // watch list
  return <p>Connected as user {userId}</p>;
}`,
    codeLabel: "ChatRoom.jsx",
    codeHighlight: [4, 5],
    mistakes: [
      "“Leave values out of the array so the effect runs less.” That causes stale values and bugs. Every reactive value the effect uses belongs in the array.",
      "“Use effects to calculate values from props or state.” Calculate them during render instead. Effects are for syncing with the outside world.",
    ],
    followUps: [
      { q: "Can the effect function be async?", a: "Not directly, because it must return a cleanup function, not a promise. Define an async function inside and call it." },
      { q: "How do you avoid a race condition when fetching?", a: "Use a flag (let ignore = false, set it to true in the cleanup) or an AbortController, so old responses are ignored." },
      { q: "How does React compare dependencies?", a: "With Object.is, one by one. So a new object or array each render counts as “changed”." },
      { q: "Why does my [] effect run twice?", a: "Only in development with StrictMode: React runs setup → cleanup → setup to check that your cleanup works. In production it runs once." },
    ],
    related: ["effects"],
  },
  {
    id: "useeffect-vs-uselayouteffect",
    topic: "hooks",
    level: "hard",
    q: "What's the difference between useEffect and useLayoutEffect?",
    short:
      "They work the same way but run at different times. useLayoutEffect runs after React updates the DOM but before the browser paints, and the paint waits for it. useEffect usually runs after the paint, without blocking it. Use useEffect by default, and useLayoutEffect only when you must measure the layout and adjust it before the user sees a flicker.",
    Picture: LayoutEffectPicture,
    Details: LayoutEffectDetails,
    code: `function Tooltip({ targetRect }) {
  const ref = useRef(null);
  const [top, setTop] = useState(0);
  useLayoutEffect(() => {
    const { height } = ref.current.getBoundingClientRect();   // measure
    setTop(targetRect.top - height);                           // fix before paint
  }, [targetRect]);
  return <div ref={ref} style={{ position: "absolute", top }}>Hi!</div>;
}`,
    codeLabel: "Tooltip.jsx",
    codeHighlight: [4, 5],
    mistakes: [
      "“useLayoutEffect is faster.” It isn't faster; it blocks painting, which can make the app feel slower.",
      "“useEffect runs before the screen updates.” It normally runs after the browser has painted.",
    ],
    followUps: [
      {
        q: "Does useEffect always run after paint?",
        a: "Usually. In React 18, if the update came from a click or key press, React may run effects before the paint. Don't rely on that: use useLayoutEffect when you need the guarantee.",
      },
      { q: "What about server rendering?", a: "Neither effect runs on the server. useLayoutEffect only matters in the browser, where there is a layout to measure." },
    ],
    related: ["effects", "rendering"],
  },
  {
    id: "usememo-vs-usecallback",
    topic: "hooks",
    level: "medium",
    q: "What's the difference between useMemo and useCallback?",
    short:
      "Both keep something between renders until a dependency changes. useMemo runs your function and keeps the RESULT, like a sorted list, so a slow calculation isn't repeated. useCallback does not run your function; it keeps the FUNCTION ITSELF, so a memo child or a dependency list sees the same function each render. useCallback(fn, deps) is just a shortcut for useMemo(() => fn, deps).",
    Picture: MemoCallbackPicture,
    Details: MemoCallbackDetails,
    code: `const sorted = useMemo(() => [...list].sort(byName), [list]);   // a value

const handleDelete = useCallback((id) => {                       // a function
  setItems((items) => items.filter((it) => it.id !== id));
}, []);

return <List items={sorted} onDelete={handleDelete} />;          // List is React.memo`,
    codeLabel: "Page.jsx",
    codeHighlight: [1, 3],
    mistakes: [
      "“useCallback makes the function run faster.” It doesn't run it at all. It only keeps the same function object.",
      "“useMemo and useCallback do the same thing.” Same idea, but useMemo keeps a value (it runs your function) and useCallback keeps a function (it doesn't run it).",
      "“Wrap everything to be safe.” They add their own cost. Use them for slow calculations, or when a memo child or dependency list compares the value.",
    ],
    followUps: [
      { q: "When does useCallback actually help?", a: "When the function is passed to a memo child, or used in a useEffect/useMemo dependency list. Passing it to a plain <button> gains nothing." },
      { q: "Can you write useCallback with useMemo?", a: "Yes: useCallback(fn, deps) equals useMemo(() => fn, deps). useMemo returns whatever your function returns; here that is fn itself." },
      { q: "Does useCallback need React.memo to be useful?", a: "For props, yes. The child must be wrapped in memo, or nothing compares the function, and the child re-renders anyway when the parent does." },
      { q: "Is useMemo a guarantee?", a: "No. React treats it as a performance hint and may throw the cache away. Your code must still work without it." },
    ],
    related: ["memo-hooks", "performance"],
  },
  {
    id: "stale-closure",
    topic: "hooks",
    level: "hard",
    q: "What is a stale closure in React, and how do you fix it?",
    short:
      "Every render has its own props and state, and functions created in that render remember those values. A stale closure is when an old function, often inside setInterval or an effect with missing dependencies, keeps running with old values. Fix it with the updater form setCount(c => c + 1), by adding the value to the dependency array, or by reading the latest value from a ref.",
    Picture: StaleClosurePicture,
    Details: StaleClosureDetails,
    code: `useEffect(() => {
  const id = setInterval(() => {
    setCount(count + 1);          // ❌ always uses count from the first render
    setCount((c) => c + 1);       // ✅ React passes the latest value
  }, 1000);
  return () => clearInterval(id);
}, []);`,
    codeLabel: "Timer.jsx",
    codeHighlight: [4],
    mistakes: [
      "“It's a React bug.” It's normal JavaScript closures. Each render's functions see that render's values.",
      "“Just add an eslint-disable comment.” That hides the warning and keeps the bug. Fix the dependencies or use the updater form.",
    ],
    followUps: [
      { q: "Why does a click handler usually not have this problem?", a: "Because a new handler is created on every render, so it always sees the latest values. Problems come from functions that live longer than one render." },
      { q: "How would you read the latest value inside a long-lived callback?", a: "Store it in a ref, update the ref in an effect (not during render), and read ref.current in the callback. React 19.2 also added useEffectEvent: a function an effect can call that always sees the latest props and state." },
    ],
    related: ["effects", "state", "refs"],
  },
  {
    id: "usereducer-vs-usestate",
    topic: "hooks",
    level: "medium",
    q: "useReducer vs useState: when would you pick useReducer?",
    short:
      "useReducer keeps state like useState, but you update it by dispatching actions that a reducer function turns into the new state. I'd pick it when the state has several related parts or many ways to change, like a form or a cart, because all the update rules live in one pure, testable function. For simple values, useState is easier.",
    Picture: ReducerPicture,
    Details: ReducerDetails,
    code: `function reducer(state, action) {
  switch (action.type) {
    case "added":   return { ...state, items: state.items + 1 };
    case "cleared": return { items: 0 };
    default:        return state;
  }
}
const [cart, dispatch] = useReducer(reducer, { items: 0 });
<button onClick={() => dispatch({ type: "added" })}>Add</button>`,
    codeLabel: "Cart.jsx",
    codeHighlight: [8, 9],
    mistakes: [
      "“useReducer replaces Redux.” It's local to one component. Combined with context it can cover simple cases, but Redux adds devtools, middleware and more.",
      "“It's fine to change state inside the reducer (state.items++).” The reducer must return a new object; mutating breaks re-renders.",
    ],
    followUps: [
      { q: "Is the reducer allowed to fetch data?", a: "No. It must be pure. Do side effects in event handlers or effects, then dispatch the result." },
      { q: "Is useState built on useReducer?", a: "Inside React, yes: useState is basically useReducer with a simple built-in reducer." },
    ],
    related: ["state", "lifting-state"],
  },
  {
    id: "custom-hooks",
    topic: "hooks",
    level: "medium",
    q: "What are custom hooks? Can you write one?",
    short:
      "A custom hook is a function whose name starts with “use” and that calls other hooks. It lets you reuse stateful logic, like tracking the window width or fetching data, across components. Each component that calls it gets its own separate state: hooks share logic, not data.",
    Picture: CustomHooksPicture,
    Details: CustomHooksDetails,
    code: `function useWindowWidth() {
  const [width, setWidth] = useState(window.innerWidth);
  useEffect(() => {
    const onResize = () => setWidth(window.innerWidth);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  return width;
}
// usage: const width = useWindowWidth();`,
    codeLabel: "useWindowWidth.js",
    codeHighlight: [1, 8],
    mistakes: [
      "“Two components using the same custom hook share its state.” They don't. Each call has its own state.",
      "“Any function that returns JSX or data is a hook.” It's only a hook if it calls other hooks; then it must start with use.",
    ],
    followUps: [
      { q: "Why must the name start with use?", a: "So React's lint rules know to check the rules of hooks inside it, and so readers know it may hold state." },
      { q: "Can a custom hook return JSX?", a: "It can return anything, but if it mainly returns UI, it should probably be a component instead." },
      { q: "How do you test a custom hook?", a: "With renderHook from React Testing Library, or by testing a small component that uses it." },
    ],
    related: ["hooks-rules", "effects"],
  },
];

export default questions;
