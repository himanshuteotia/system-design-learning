import React, { useEffect, useState } from "react";
import { Canvas, Box, Arrow, Label, Analogy, Figure, Segmented, Switch, Btn, Callout } from "../../kit";

/** "The task" box shown at the top of each coding answer's details. */
function Task({ children }) {
  return (
    <Callout type="key" title="The task">
      {children}
    </Callout>
  );
}

/* ------------------------------------------------------------------ */
/* Q: Counter — why does setCount(count + 1) ×3 only add 1?             */
/* ------------------------------------------------------------------ */

function CounterPicture() {
  const [mode, setMode] = useState("value");
  const [n, setN] = useState(0);
  const byValue = mode === "value";
  const run = () => {
    if (byValue) {
      setN(n + 1);
      setN(n + 1);
      setN(n + 1);
    } else {
      setN((c) => c + 1);
      setN((c) => c + 1);
      setN((c) => c + 1);
    }
  };
  const result = byValue ? n + 1 : n + 3;
  return (
    <Figure
      title="Three updates in one click"
      onReset={() => setN(0)}
      controls={
        <>
          <Segmented
            value={mode}
            onChange={setMode}
            options={[
              { value: "value", label: "setCount(count + 1)" },
              { value: "fn", label: "setCount(c => c + 1)" },
            ]}
          />
          <Btn small variant="primary" onClick={run}>▶ Run the 3 calls</Btn>
        </>
      }
      caption={
        byValue
          ? `“count” is a fixed number (${n}) for this whole render. All three calls say “set it to ${n + 1}”, so you get ${n + 1}, not ${n + 3}.`
          : "Each updater gets the latest value from React's queue, so the three calls build on each other."
      }
    >
      <Canvas width={600} height={190}>
        <Label x={135} y={14} size={12} weight={700}>your three calls</Label>
        <Label x={365} y={14} size={12} weight={700}>React's queue</Label>
        {[0, 1, 2].map((i) => (
          <g key={i}>
            <Box
              x={20}
              y={24 + i * 54}
              w={230}
              h={44}
              tone="orange"
              mono
              title={byValue ? `setCount(${n} + 1)` : "setCount(c => c + 1)"}
            />
            <Arrow from={[252, 46 + i * 54]} to={[296, 46 + i * 54]} tone="orange" />
            <Box
              x={300}
              y={24 + i * 54}
              w={130}
              h={44}
              tone={byValue ? "red" : "blue"}
              title={byValue ? `set to ${n + 1}` : `${n + i} → ${n + i + 1}`}
            />
            <Arrow from={[432, 46 + i * 54]} to={[466, 100]} tone="gray" />
          </g>
        ))}
        <Box
          x={470}
          y={60}
          w={120}
          h={80}
          tone={byValue ? "red" : "green"}
          title={`count = ${result}`}
          sub={byValue ? "only +1 ✗" : "+3 ✓"}
          active
        />
        <Label x={530} y={52} size={12} weight={700}>after a click</Label>
        <Label x={530} y={160} size={12}>{`screen now: ${n}`}</Label>
      </Canvas>
    </Figure>
  );
}

function CounterDetails() {
  return (
    <>
      <Task>Build a button that shows a count and adds 3 when clicked. Then explain why the “obvious” version only adds 1.</Task>
      <p>
        <strong>Why only +1?</strong> In one render, <code className="inline">count</code> is just a constant number — a snapshot. Calling{" "}
        <code className="inline">setCount</code> doesn't change it right away; it asks React for a re-render. So all three lines say “set count to
        0 + 1”.
      </p>
      <p>
        <strong>The fix:</strong> pass an <strong>updater function</strong>. React queues them and runs each one with the result of the previous
        one: 0 → 1 → 2 → 3. Use it whenever the new value depends on the old one.
      </p>
      <Analogy
        items={[
          { emoji: "📸", real: "Three people copying the same old photo", react: "setCount(count + 1) three times" },
          { emoji: "🔁", real: "A relay race passing the baton", react: "setCount(c => c + 1) three times" },
        ]}
      />
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q: Fetch in useEffect + race conditions                             */
/* ------------------------------------------------------------------ */

const X = (t) => 130 + t * 115; // time → x

function RacePicture() {
  const [fixed, setFixed] = useState(false);
  return (
    <Figure
      title="Click user 1, then quickly user 2"
      controls={
        <Segmented
          value={fixed}
          onChange={setFixed}
          options={[
            { value: false, label: "❌ No fix" },
            { value: true, label: "✅ With ignore flag" },
          ]}
        />
      }
      caption={
        fixed
          ? "When id changes, the old effect's cleanup sets ignore = true. The slow answer for user 1 still arrives, but it is thrown away."
          : "The request for user 1 is slow and finishes last, so it overwrites user 2. The screen shows the wrong user."
      }
    >
      <Canvas width={600} height={230}>
        <Label x={10} y={42} anchor="start" size={12} weight={700}>Ask for user 1</Label>
        <Label x={10} y={92} anchor="start" size={12} weight={700}>Ask for user 2</Label>
        <Label x={10} y={152} anchor="start" size={12} weight={700}>Screen shows</Label>

        <rect x={X(0)} y={24} width={X(3) - X(0)} height={28} rx={7} fill="var(--c-blue-soft)" stroke="var(--c-blue)" strokeWidth="2" />
        <Label x={X(1.5)} y={43} size={12}>slow request…</Label>
        <rect x={X(1)} y={74} width={X(2) - X(1)} height={28} rx={7} fill="var(--c-blue-soft)" stroke="var(--c-blue)" strokeWidth="2" />
        <Label x={X(1.5)} y={93} size={12}>fast</Label>

        {fixed && (
          <>
            <line x1={X(1)} y1={18} x2={X(1)} y2={108} stroke="var(--c-orange)" strokeWidth="2" strokeDasharray="4 4" />
            <Label x={X(1) + 4} y={14} anchor="start" size={11} weight={700} tone="orange">cleanup: ignore = true</Label>
          </>
        )}

        <rect x={X(0)} y={134} width={X(2) - X(0)} height={30} rx={7} fill="var(--c-gray-soft)" stroke="var(--c-gray)" strokeWidth="2" />
        <Label x={X(1)} y={154} size={12}>Loading…</Label>
        <rect x={X(2)} y={134} width={X(3) - X(2)} height={30} rx={7} fill="var(--c-green-soft)" stroke="var(--c-green)" strokeWidth="2" />
        <Label x={X(2.5)} y={154} size={12} weight={700}>User 2 ✓</Label>
        <rect
          x={X(3)}
          y={134}
          width={X(4) - X(3)}
          height={30}
          rx={7}
          fill={fixed ? "var(--c-green-soft)" : "var(--c-red-soft)"}
          stroke={fixed ? "var(--c-green)" : "var(--c-red)"}
          strokeWidth="2"
        />
        <Label x={X(3.5)} y={154} size={12} weight={700} tone={fixed ? undefined : "red"}>
          {fixed ? "User 2 ✓" : "User 1 😱"}
        </Label>

        <Arrow from={[X(2), 104]} to={[X(2), 130]} tone="green" />
        {fixed ? (
          <>
            <Arrow from={[X(3), 54]} to={[X(3), 108]} tone="gray" dashed />
            <Label x={X(3) + 8} y={92} anchor="start" size={12} weight={700}>🚫 ignored</Label>
          </>
        ) : (
          <>
            <Arrow from={[X(3), 54]} to={[X(3), 130]} tone="red" animated />
            <Label x={X(3) + 8} y={92} anchor="start" size={12} weight={700} tone="red">arrives last!</Label>
          </>
        )}

        <line x1={X(0)} y1={196} x2={X(4)} y2={196} stroke="var(--border-strong)" strokeWidth="2" markerEnd="url(#arrow-gray)" />
        <Label x={X(0)} y={216} size={11}>click 1</Label>
        <Label x={X(1)} y={216} size={11}>click 2</Label>
        <Label x={X(2.6)} y={216} size={11}>time →</Label>
      </Canvas>
    </Figure>
  );
}

function RaceDetails() {
  return (
    <>
      <Task>Show a user's profile for a given id. Show “Loading…” while waiting, an error message if it fails, and never show the wrong user.</Task>
      <p>
        <strong>Three pieces of state:</strong> data, loading, error. Set loading at the start, then either data or error when the request ends.
        Remember that <code className="inline">fetch</code> does not reject on a 404 or 500 — check <code className="inline">res.ok</code>.
      </p>
      <p>
        <strong>The race condition:</strong> when <code className="inline">id</code> changes quickly, two requests run at once. Network timing is
        random, so the older one can finish last and overwrite the newer one.
      </p>
      <p>
        <strong>The fix:</strong> each effect run gets its own <code className="inline">ignore</code> flag. The cleanup function runs before the
        next effect (and on unmount) and sets it to true, so a late answer is ignored. Or use an{" "}
        <code className="inline">AbortController</code> and call <code className="inline">controller.abort()</code> in the cleanup, which also
        cancels the network request.
      </p>
      <Callout type="tip">
        In real apps, say you'd use TanStack Query or your framework's data loading. It handles races, caching and retries for you.
      </Callout>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q: Debounced search                                                 */
/* ------------------------------------------------------------------ */

const KEYS = [
  { t: 0, k: "r", q: "r" },
  { t: 0.15, k: "e", q: "re" },
  { t: 0.3, k: "a", q: "rea" },
  { t: 0.5, k: "c", q: "reac" },
  { t: 0.65, k: "t", q: "react" },
];
const DX = (t) => 110 + t * 300;
const WAIT = 0.3;

function DebouncePicture() {
  const [on, setOn] = useState(true);
  return (
    <Figure
      title="Typing “react” in a search box"
      controls={<Switch checked={on} onChange={setOn} label="Debounce (wait 300 ms)" />}
      caption={
        on
          ? "Each key restarts a 300 ms timer (the old timer is cancelled). Only when you stop typing for 300 ms does one search run."
          : "Without debounce, every key sends a request: 5 requests, and 4 of them are useless."
      }
    >
      <Canvas width={600} height={210}>
        <Label x={10} y={44} anchor="start" size={12} weight={700}>⌨️ You type</Label>
        <Label x={10} y={104} anchor="start" size={12} weight={700}>⏱️ Timer</Label>
        <Label x={10} y={164} anchor="start" size={12} weight={700}>🔎 Requests</Label>

        {KEYS.map((key) => (
          <Box key={key.k} x={DX(key.t) - 2} y={24} w={30} h={30} rx={7} tone="orange" title={key.k} mono />
        ))}

        {on ? (
          <>
            {KEYS.map((key, i) => {
              const last = i === KEYS.length - 1;
              const end = last ? key.t + WAIT : KEYS[i + 1].t;
              return (
                <g key={key.k}>
                  <rect
                    x={DX(key.t)}
                    y={88}
                    width={DX(end) - DX(key.t) - 3}
                    height={24}
                    rx={6}
                    fill={last ? "var(--c-green-soft)" : "var(--c-gray-soft)"}
                    stroke={last ? "var(--c-green)" : "var(--c-gray)"}
                    strokeDasharray={last ? undefined : "4 3"}
                    strokeWidth="2"
                  />
                  {!last && <Label x={DX(end) - 9} y={105} size={12} weight={800} tone="red">✕</Label>}
                </g>
              );
            })}
            <Label x={DX(0.95) - 8} y={134} anchor="end" size={11} tone="green" weight={700}>300 ms of quiet ✓</Label>
            <Box x={DX(0.95) - 40} y={146} w={110} h={32} rx={8} tone="green" title="🔎 “react”" active />
            <Arrow from={[DX(0.95), 114]} to={[DX(0.95), 142]} tone="green" />
          </>
        ) : (
          <>
            <Label x={DX(0.85)} y={104} anchor="start" size={12} italic>no timer: fires at once</Label>
            {KEYS.map((key) => (
              <g key={key.k}>
                <Arrow from={[DX(key.t) + 13, 56]} to={[DX(key.t) + 13, 144]} tone="red" dashed />
                <Box x={DX(key.t) - 6} y={148} w={40} h={28} rx={7} tone="red" title={key.q.length > 3 ? `${key.q.slice(0, 3)}…` : key.q} />
              </g>
            ))}
          </>
        )}
        <Label x={on ? DX(1.2) : DX(1.05)} y={168} anchor="start" size={12} weight={800} tone={on ? "green" : "red"}>
          {on ? "1 request" : "5 requests"}
        </Label>
      </Canvas>
    </Figure>
  );
}

function DebounceDetails() {
  return (
    <>
      <Task>Build a search box that calls the API only after the user stops typing for 300 ms, not on every key.</Task>
      <p>
        <strong>Idea:</strong> keep two values. <code className="inline">text</code> updates on every key so the input feels instant.{" "}
        <code className="inline">query</code> is a “slow copy” that only catches up after 300 ms of quiet. You fetch when{" "}
        <code className="inline">query</code> changes.
      </p>
      <p>
        <strong>How the hook works:</strong> every time <code className="inline">value</code> changes, the effect starts a timer. Before the next
        effect runs, React calls the cleanup, which <strong>cancels the old timer</strong>. So only the last timer survives and fires.
      </p>
      <Analogy items={[{ emoji: "🛗", real: "A lift door that waits until people stop walking in", react: "A debounced value" }]} />
      <Callout type="gotcha">
        Debouncing reduces requests but doesn't fix races. Still ignore or abort old requests in the fetching effect.
      </Callout>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q: useEffect infinite loop                                          */
/* ------------------------------------------------------------------ */

function LoopPicture() {
  const [fixed, setFixed] = useState(false);
  const tone = fixed ? "green" : "red";
  return (
    <Figure
      title="Render → effect → setState → render → …"
      controls={
        <Segmented
          value={fixed}
          onChange={setFixed}
          options={[
            { value: false, label: "❌ deps: [options]" },
            { value: true, label: "✅ deps: [userId]" },
          ]}
        />
      }
      caption={
        fixed
          ? "After the first fetch, setUser re-renders once. userId is the same number, so the effect is skipped and the loop stops."
          : "options is a brand-new object on every render, so React thinks the dependency changed. The effect runs again, sets state again… forever."
      }
    >
      <Canvas width={600} height={270}>
        <Box x={225} y={10} w={170} h={58} tone="purple" title="1. Render" sub={fixed ? "userId = 7 (same)" : "options = { } (new!)"} />
        <Box x={410} y={110} w={180} h={58} tone={fixed ? "green" : "orange"} title="2. Effect?" sub={fixed ? "deps same → skip ✓" : "deps changed → run"} active />
        <Box x={225} y={200} w={170} h={58} tone={fixed ? "gray" : "orange"} title="3. setUser(data)" sub="state changes" dim={fixed} />

        <Arrow from={[398, 50]} to={[480, 106]} tone={tone} animated={!fixed} curve={-20} />
        <Arrow from={[480, 172]} to={[398, 222]} tone={fixed ? "gray" : "red"} animated={!fixed} dashed={fixed} curve={-20} />
        <Arrow from={[222, 236]} to={[222, 34]} tone={fixed ? "gray" : "red"} animated={!fixed} dashed={fixed} curve={-110} label="re-render" />

        <Label x={310} y={134} size={fixed ? 18 : 26} weight={800} tone={tone}>
          {fixed ? "✓ stops" : "🔁 ∞"}
        </Label>
        <Label x={310} y={156} size={12}>{fixed ? "one fetch only" : "fetches forever"}</Label>
      </Canvas>
    </Figure>
  );
}

function LoopDetails() {
  return (
    <>
      <Task>This component freezes the browser and spams the API. Find the bug and fix it.</Task>
      <p>
        <strong>The loop:</strong> an effect that sets state causes a re-render. If the effect runs again after that render, it sets state again,
        and so on. The effect re-runs when a dependency is “different” — React compares with <code className="inline">Object.is</code>, so a new
        object or array <code className="inline">{"{ }"}</code> is always different, even with the same contents.
      </p>
      <p>
        <strong>Common causes:</strong>
      </p>
      <ul>
        <li>No dependency array at all, plus a setState inside → runs after every render.</li>
        <li>An object, array or function created during render in the deps.</li>
        <li>The effect sets a state variable that is also in its own deps.</li>
      </ul>
      <p>
        <strong>Fixes:</strong> depend on primitive values (<code className="inline">userId</code>), create the object inside the effect, wrap it in{" "}
        <code className="inline">useMemo</code>/<code className="inline">useCallback</code>, or use a functional update so the state isn't needed in
        deps.
      </p>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q: Todo list without mutating                                       */
/* ------------------------------------------------------------------ */

const BASE = [
  { id: 1, text: "🥛 Milk", done: false },
  { id: 2, text: "🥚 Eggs", done: false },
  { id: 3, text: "🍞 Bread", done: false },
];

const OPS = {
  add: {
    label: "➕ Add",
    code: "[...todos, newTodo]",
    next: [...BASE.map((t) => ({ ...t, same: true })), { id: 4, text: "🧀 Cheese", changed: true }],
  },
  toggle: {
    label: "✔️ Toggle",
    code: "todos.map(t => t.id === 2 ? { ...t, done: true } : t)",
    next: BASE.map((t) => (t.id === 2 ? { ...t, text: "✅ Eggs", changed: true } : { ...t, same: true })),
  },
  remove: {
    label: "🗑️ Delete",
    code: "todos.filter(t => t.id !== 2)",
    next: BASE.filter((t) => t.id !== 2).map((t) => ({ ...t, same: true })),
  },
  push: {
    label: "❌ push()",
    code: "todos.push(newTodo)  // mutates!",
    next: [...BASE.map((t) => ({ ...t, same: true })), { id: 4, text: "🧀 Cheese", changed: true }],
    wrong: true,
  },
};

function TodoPicture() {
  const [op, setOp] = useState("add");
  const o = OPS[op];
  const wrong = !!o.wrong;
  return (
    <Figure
      title="Old array vs new array"
      controls={
        <Segmented value={op} onChange={setOp} options={Object.entries(OPS).map(([value, v]) => ({ value, label: v.label }))} />
      }
      caption={
        wrong
          ? "push changes the SAME array. React compares old and new with Object.is: same box → “nothing changed” → it can skip the re-render (and you get bugs)."
          : "We make a NEW array. Unchanged items are reused (gray); only the changed item is a new object (green). New box → React re-renders."
      }
    >
      <Canvas width={600} height={260}>
        <rect x={20} y={30} width={220} height={186} rx={14} fill="var(--c-gray-soft)" stroke="var(--c-gray)" strokeWidth="2" />
        <Label x={130} y={20} size={13} weight={800}>old todos · box #1</Label>
        {(wrong ? o.next : BASE).map((t, i) => (
          <Box key={t.id} x={40} y={44 + i * 42} w={180} h={34} rx={8} tone={t.changed ? "red" : "gray"} title={t.text} />
        ))}

        {wrong ? (
          <>
            <Label x={420} y={100} size={15} weight={800} tone="red">No new array.</Label>
            <Label x={420} y={124} size={13}>The old box was changed</Label>
            <Label x={420} y={144} size={13}>in place.</Label>
            <Label x={420} y={180} size={13} weight={700} tone="red">old === new → no re-render ✗</Label>
          </>
        ) : (
          <>
            <Arrow from={[244, 120]} to={[354, 120]} tone="green" animated />
            <rect x={360} y={30} width={220} height={186} rx={14} fill="var(--c-green-soft)" stroke="var(--c-green)" strokeWidth="2" />
            <Label x={470} y={20} size={13} weight={800} tone="green">new todos · box #2</Label>
            {o.next.map((t, i) => (
              <Box
                key={t.id}
                x={380}
                y={44 + i * 42}
                w={180}
                h={34}
                rx={8}
                tone={t.changed ? "green" : "gray"}
                title={t.text}
                sub={undefined}
                active={t.changed}
              />
            ))}
          </>
        )}
        <Label x={300} y={244} size={12} weight={700} tone={wrong ? "red" : "blue"}>{o.code}</Label>
      </Canvas>
    </Figure>
  );
}

function TodoDetails() {
  return (
    <>
      <Task>Build a todo list: an input with an Add button, click an item to toggle it done, and a ✕ to delete it. Don't mutate state.</Task>
      <p>
        <strong>Why not mutate?</strong> React decides whether to re-render by checking if the state is a <em>new</em> value. If you change the old
        array in place (<code className="inline">push</code>, <code className="inline">splice</code>, <code className="inline">todo.done = true</code>),
        it's still the same array, so React may skip the update, and memoized children won't notice.
      </p>
      <p>
        <strong>The three moves to remember:</strong>
      </p>
      <ul>
        <li>
          <strong>Add:</strong> spread into a new array — <code className="inline">[...todos, item]</code>
        </li>
        <li>
          <strong>Update one:</strong> <code className="inline">map</code>, and copy the changed item with <code className="inline">{"{ ...t, done: !t.done }"}</code>
        </li>
        <li>
          <strong>Delete:</strong> <code className="inline">filter</code>
        </li>
      </ul>
      <Callout type="tip">
        Use a stable id as the <code className="inline">key</code> (not the index), and the updater form <code className="inline">setTodos(t =&gt; …)</code>{" "}
        so quick clicks never use an old list.
      </Callout>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q: Custom hook useLocalStorage                                      */
/* ------------------------------------------------------------------ */

const DEMO_KEY = "react-notes-demo-color";

function useLocalStorage(key, initialValue) {
  const [value, setValue] = useState(() => {
    try {
      const saved = localStorage.getItem(key);
      return saved !== null ? JSON.parse(saved) : initialValue;
    } catch {
      return initialValue;
    }
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* storage blocked: keep working in memory */
    }
  }, [key, value]);
  return [value, setValue];
}

function LocalStorageDemo({ onRefresh, refreshes }) {
  const [color, setColor] = useLocalStorage(DEMO_KEY, "blue");
  return (
    <Figure
      title="A hook that remembers a value after refresh"
      controls={
        <>
          <Segmented value={color} onChange={setColor} options={["blue", "green", "pink"]} label="Favourite colour:" />
          <Btn small onClick={onRefresh}>🔄 Simulate page refresh</Btn>
        </>
      }
      caption={`Pick a colour, then “refresh”. The component is thrown away and created again (${refreshes} time${refreshes === 1 ? "" : "s"} so far), and the hook reads the saved value back.`}
    >
      <Canvas width={600} height={220}>
        <Box x={10} y={70} w={160} h={70} tone={color} title="🎨 ColorPicker" sub={`colour = "${color}"`} active />
        <rect x={225} y={20} width={190} height={180} rx={14} fill="var(--c-purple-soft)" stroke="var(--c-purple)" strokeWidth="2" strokeDasharray="6 5" />
        <Label x={320} y={44} size={13} weight={800} tone="purple">useLocalStorage()</Label>
        <Box x={238} y={60} w={164} h={50} tone="blue" title="useState(() => …)" mono sub="reads once at start" />
        <Box x={238} y={130} w={164} h={50} tone="orange" title="useEffect(…)" mono sub="saves on every change" />
        <Box x={470} y={70} w={120} h={70} tone="green" title="💾 Storage" sub={`"${color}"`} />

        <Arrow from={[172, 96]} to={[234, 88]} tone="blue" />
        <Arrow from={[234, 108]} to={[174, 116]} tone="blue" />
        <Label x={90} y={164} size={11}>calls it, gets [value, setValue]</Label>
        <Arrow from={[468, 92]} to={[406, 86]} tone="blue" />
        <Label x={438} y={78} size={11} weight={700} tone="blue">read</Label>
        <Arrow from={[406, 155]} to={[480, 144]} tone="orange" animated />
        <Label x={444} y={170} size={11} weight={700} tone="orange">save</Label>
      </Canvas>
    </Figure>
  );
}

function LocalStoragePicture() {
  const [mount, setMount] = useState(0);
  return <LocalStorageDemo key={mount} refreshes={mount} onRefresh={() => setMount((m) => m + 1)} />;
}

function LocalStorageDetails() {
  return (
    <>
      <Task>Write a hook that works like useState, but keeps the value in localStorage so it survives a page refresh.</Task>
      <p>
        <strong>A custom hook</strong> is just a function whose name starts with <code className="inline">use</code> and that calls other hooks.
        It shares <em>logic</em>; each component that calls it gets its own state.
      </p>
      <ul>
        <li>
          <strong>Read once:</strong> pass a function to <code className="inline">useState</code> (lazy initial state), so localStorage is read only
          on the first render, not every render.
        </li>
        <li>
          <strong>Save on change:</strong> an effect writes the value whenever it (or the key) changes.
        </li>
        <li>
          <strong>Be safe:</strong> <code className="inline">JSON.parse</code> can throw, and storage can be blocked (private mode). Wrap in
          try/catch. On the server there is no <code className="inline">localStorage</code>, so only read it in the browser.
        </li>
      </ul>
      <Callout type="info">
        Return the same shape as useState — <code className="inline">[value, setValue]</code> — so it feels familiar.
      </Callout>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q: Stale closure in setInterval                                      */
/* ------------------------------------------------------------------ */

function useBuggyTimer(running) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setCount(count + 1), 1000); // the bug, on purpose
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running]);
  return [count, setCount];
}

function useFixedTimer(running) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setCount((c) => c + 1), 1000);
    return () => clearInterval(id);
  }, [running]);
  return [count, setCount];
}

function StaleClosurePicture() {
  const [running, setRunning] = useState(false);
  const [bug, setBug] = useBuggyTimer(running);
  const [good, setGood] = useFixedTimer(running);
  const reset = () => {
    setRunning(false);
    setBug(0);
    setGood(0);
  };
  return (
    <Figure
      title="Two timers, same code except one line"
      onReset={reset}
      controls={
        <Btn
          small
          variant="primary"
          onClick={() => {
            if (!running) {
              setBug(0); // start fresh, so the "photo" is taken at count = 0
              setGood(0);
            }
            setRunning(!running);
          }}
        >
          {running ? "❚❚ Stop timers" : "▶ Start timers"}
        </Btn>
      }
      caption="The interval callback was created in the first render, when count was 0. It keeps that “photo” forever, so it sets 0 + 1 = 1 every second. The updater version asks React for the current value instead."
    >
      <Canvas width={600} height={230}>
        <Label x={10} y={20} anchor="start" size={13} weight={800} tone="red">❌ setCount(count + 1)</Label>
        <Box x={10} y={32} w={150} h={58} tone="purple" title="Render #1" sub="count = 0" />
        <Arrow from={[162, 61]} to={[206, 61]} tone="red" label="📸" labelOffset={-6} />
        <Box x={210} y={32} w={200} h={58} tone="red" title="interval callback" sub="photo says: count = 0" active />
        <Arrow from={[412, 61]} to={[456, 61]} tone="red" animated={running} label="0 + 1" />
        <Box x={460} y={32} w={130} h={58} tone="red" title={`Screen: ${bug}`} sub={bug >= 1 ? "stuck ✗" : "waiting…"} />

        <Label x={10} y={138} anchor="start" size={13} weight={800} tone="green">✅ setCount(c =&gt; c + 1)</Label>
        <Box x={10} y={150} w={150} h={58} tone="purple" title="Render #1" sub="count = 0" />
        <Arrow from={[162, 179]} to={[206, 179]} tone="green" />
        <Box x={210} y={150} w={200} h={58} tone="green" title="interval callback" sub="asks React: latest c?" active />
        <Arrow from={[412, 179]} to={[456, 179]} tone="green" animated={running} label="c + 1" />
        <Box x={460} y={150} w={130} h={58} tone="green" title={`Screen: ${good}`} sub={good >= 1 ? "keeps going ✓" : "waiting…"} />
      </Canvas>
    </Figure>
  );
}

function StaleClosureDetails() {
  return (
    <>
      <Task>A timer should count up every second, but it shows 1 and stops. Explain why and fix it.</Task>
      <p>
        <strong>A closure</strong> is a function that remembers the variables from where it was created. The interval callback is created once (the
        effect has <code className="inline">[]</code> deps), in the first render, when <code className="inline">count</code> was 0. Each render has
        its own <code className="inline">count</code>, but the callback only ever sees the first one. That's a <strong>stale closure</strong>.
      </p>
      <p>
        <strong>Fixes, best first:</strong>
      </p>
      <ol>
        <li>
          <strong>Updater function:</strong> <code className="inline">setCount(c =&gt; c + 1)</code>. The callback no longer needs to read{" "}
          <code className="inline">count</code> at all.
        </li>
        <li>
          <strong>Add count to deps:</strong> works, but clears and creates a new interval every second.
        </li>
        <li>
          <strong>A ref</strong> holding the latest value (or latest callback), read inside the interval. Useful when you need the value for
          something other than setting state.
        </li>
      </ol>
      <Callout type="gotcha">
        Don't silence the <code className="inline">react-hooks/exhaustive-deps</code> lint warning — it's usually pointing straight at a stale
        closure.
      </Callout>
    </>
  );
}

/* ------------------------------------------------------------------ */

const questions = [
  {
    id: "counter-batching",
    topic: "coding",
    level: "easy",
    q: "Build a counter. Why does calling setCount(count + 1) three times only add 1?",
    short:
      "Inside one render, count is a fixed snapshot, say 0. Each setCount(count + 1) asks React to set it to 1, so three calls still give 1. To build on the previous value, pass an updater function: setCount(c => c + 1). React queues them and runs each with the latest value, so you get 3.",
    Picture: CounterPicture,
    Details: CounterDetails,
    code: `function Counter() {
  const [count, setCount] = useState(0);

  function addThree() {
    // ❌ all three read the same snapshot (count = 0) → result 1
    // setCount(count + 1); setCount(count + 1); setCount(count + 1);

    // ✅ updater functions run in order: 0 → 1 → 2 → 3
    setCount((c) => c + 1);
    setCount((c) => c + 1);
    setCount((c) => c + 1);
  }

  return <button onClick={addThree}>Count: {count}</button>;
}`,
    codeLabel: "Counter.jsx",
    codeHighlight: [9, 10, 11],
    mistakes: [
      "“setState is async, so the calls race.” It's not a race. Each call simply reads the same fixed count from this render.",
      "“Use count++.” Never change state variables directly; React won't know, and count is a const anyway.",
    ],
    followUps: [
      { q: "If I console.log(count) right after setCount, what do I see?", a: "The old value. The new value only exists in the next render." },
      { q: "How many re-renders do the three calls cause?", a: "One. React batches updates in the same event into a single re-render (since React 18 this also happens in timeouts and promises)." },
    ],
    related: ["state", "rendering"],
  },
  {
    id: "fetch-race-condition",
    topic: "coding",
    level: "medium",
    q: "Fetch data in useEffect with loading and error states. How do you avoid race conditions?",
    short:
      "I keep data, loading and error in state, start the fetch in an effect that depends on the id, and check res.ok because fetch doesn't throw on 404. To avoid races, each effect run has an ignore flag that its cleanup sets to true, so a slow old response can't overwrite a newer one. An AbortController in the cleanup works too and also cancels the request.",
    Picture: RacePicture,
    Details: RaceDetails,
    code: `function User({ id }) {
  const [state, setState] = useState({ loading: true, error: null, data: null });

  useEffect(() => {
    let ignore = false;
    setState({ loading: true, error: null, data: null });
    fetch(\`/api/users/\${id}\`)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error("HTTP " + res.status))))
      .then((data) => { if (!ignore) setState({ loading: false, error: null, data }); })
      .catch((error) => { if (!ignore) setState({ loading: false, error, data: null }); });
    return () => { ignore = true; };   // id changed or unmounted: ignore this answer
  }, [id]);

  if (state.loading) return <p>Loading…</p>;
  if (state.error) return <p>Error: {state.error.message}</p>;
  return <h1>{state.data.name}</h1>;
}`,
    codeLabel: "User.jsx",
    codeHighlight: [5, 9, 10, 11],
    mistakes: [
      "“Make the effect function async.” useEffect must return nothing or a cleanup function, not a promise. Define an async function inside and call it.",
      "“fetch throws on 404.” It only rejects on network failure. Check res.ok yourself.",
    ],
    followUps: [
      { q: "How would you do it with AbortController?", a: "Create a controller in the effect, pass { signal: controller.signal } to fetch, and call controller.abort() in the cleanup. Ignore the AbortError in catch." },
      { q: "Why not fetch in the component body?", a: "The body runs on every render, so it would fetch again and again. Side effects belong in effects or event handlers." },
      { q: "What would you use in a real app?", a: "TanStack Query, SWR, or the framework's loader — they handle caching, races, retries and refetching." },
      { q: "Why does the request run twice in development?", a: "React Strict Mode mounts, unmounts and mounts again in development to test your cleanup. The ignore flag (or abort) throws the first answer away. It doesn't happen in production." },
    ],
    related: ["effects", "state"],
  },
  {
    id: "debounced-search",
    topic: "coding",
    level: "medium",
    q: "Build a debounced search input.",
    short:
      "I keep the input text in state so typing feels instant, and make a debounced copy with a useDebounce hook: an effect starts a setTimeout whenever the text changes, and its cleanup clears the previous timer. So the debounced value only updates after the user stops typing for, say, 300 ms, and I fetch when that value changes.",
    Picture: DebouncePicture,
    Details: DebounceDetails,
    code: `function useDebounce(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay); // start timer
    return () => clearTimeout(id);                           // new key → cancel old timer
  }, [value, delay]);
  return debounced;
}

function Search() {
  const [text, setText] = useState("");
  const query = useDebounce(text, 300);
  useEffect(() => { if (query) searchApi(query); }, [query]);
  return <input value={text} onChange={(e) => setText(e.target.value)} />;
}`,
    codeLabel: "Search.jsx",
    codeHighlight: [4, 5, 12],
    mistakes: [
      "“Debounce the input's value itself.” Then typing feels laggy. Keep the input instant and debounce a separate copy.",
      "“Call lodash debounce() inside the component body.” Every render makes a brand-new debounced function with its own timer, so old timers are never cancelled and nothing is really debounced. Create it once (useMemo or useRef), or use the hook above.",
    ],
    followUps: [
      { q: "Debounce vs throttle?", a: "Debounce waits until activity stops, then runs once. Throttle runs at most once every X ms while activity continues (good for scroll)." },
      { q: "Is there a built-in React alternative?", a: "useDeferredValue keeps typing smooth for slow rendering, but it doesn't reduce network requests. For API calls you still debounce." },
    ],
    related: ["effects", "performance"],
  },
  {
    id: "useeffect-infinite-loop",
    topic: "coding",
    level: "medium",
    q: "This useEffect causes an infinite loop. Why, and how do you fix it?",
    short:
      "The effect sets state, which re-renders the component. Its dependency is an object created during render, so it's a new object every time and React sees it as changed. The effect runs again, sets state again, forever. The fix is to depend on primitive values like userId, create the object inside the effect, or memoize it.",
    Picture: LoopPicture,
    Details: LoopDetails,
    code: `function Profile({ userId }) {
  const [user, setUser] = useState(null);
  const options = { id: userId };              // ❌ new object every render

  useEffect(() => {
    fetchUser(options).then(setUser);          // setUser → re-render
  }, [options]);                               // ❌ always "changed" → runs again

  // ✅ Fix: depend on the primitive, build the object inside
  // useEffect(() => { fetchUser({ id: userId }).then(setUser); }, [userId]);

  return <p>{user?.name}</p>;
}`,
    codeLabel: "Profile.jsx",
    codeHighlight: [3, 7, 10],
    mistakes: [
      "“Just remove the dependency array.” Then the effect runs after every render — still a loop.",
      "“Use [] and ignore the lint warning.” That hides the loop but creates stale data when userId changes.",
    ],
    followUps: [
      { q: "How does React compare dependencies?", a: "With Object.is, one by one. Numbers and strings compare by value; objects, arrays and functions compare by reference." },
      { q: "What if the dependency is a function from props?", a: "Ask the parent to wrap it in useCallback, or move the function inside the effect." },
    ],
    related: ["effects", "hooks-rules"],
  },
  {
    id: "todo-list-immutable",
    topic: "coding",
    level: "easy",
    q: "Build a todo list (add, toggle, delete) without mutating state.",
    short:
      "I keep an array of todos with ids in state and always create a new array: spread to add, map with an object copy to toggle, and filter to delete. React compares the old and new state by reference, so if I mutate with push or change an item in place, it can think nothing changed and skip the update. I use the id as the key.",
    Picture: TodoPicture,
    Details: TodoDetails,
    code: `function TodoList() {
  const [todos, setTodos] = useState([]);
  const [text, setText] = useState("");

  const add = () => {
    if (!text.trim()) return;
    setTodos((t) => [...t, { id: crypto.randomUUID(), text, done: false }]);
    setText("");
  };
  const toggle = (id) => setTodos((t) => t.map((x) => (x.id === id ? { ...x, done: !x.done } : x)));
  const remove = (id) => setTodos((t) => t.filter((x) => x.id !== id));

  return (<>
    <input value={text} onChange={(e) => setText(e.target.value)} /> <button onClick={add}>Add</button>
    <ul>{todos.map((x) => <li key={x.id} onClick={() => toggle(x.id)}>{x.done ? "✅" : "⬜"} {x.text}
      <button onClick={(e) => { e.stopPropagation(); remove(x.id); }}>✕</button></li>)}</ul>
  </>);
}`,
    codeLabel: "TodoList.jsx",
    codeHighlight: [7, 10, 11],
    mistakes: [
      "“todos.push(item); setTodos(todos)” — same array, so React can skip the update.",
      "“Use the index as the key.” After a delete, items shift and React mixes up their state. Use a stable id.",
    ],
    followUps: [
      { q: "Why copy the item in toggle ({ ...x, done })?", a: "Changing x.done directly mutates an object that the old state also points to. Memoized rows wouldn't see the change." },
      { q: "When would you use useReducer here?", a: "When there are many actions (add, toggle, delete, edit, clear). A reducer keeps all the update logic in one place." },
      { q: "What about deeply nested state?", a: "Copy each level you change, or use Immer (useImmer), which lets you write mutating code safely." },
    ],
    related: ["state", "lists-keys"],
  },
  {
    id: "custom-hook-uselocalstorage",
    topic: "coding",
    level: "medium",
    q: "Write a custom hook: useLocalStorage (or useFetch).",
    short:
      "A custom hook is a function starting with “use” that calls other hooks. For useLocalStorage, I read the saved value once with lazy useState, save it in an effect whenever it changes, and return [value, setValue] just like useState. I wrap JSON.parse in try/catch in case the saved data is broken or storage is blocked.",
    Picture: LocalStoragePicture,
    Details: LocalStorageDetails,
    code: `function useLocalStorage(key, initialValue) {
  const [value, setValue] = useState(() => {
    try {
      const saved = localStorage.getItem(key);
      return saved !== null ? JSON.parse(saved) : initialValue;
    } catch {
      return initialValue;
    }
  });
  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(value));
  }, [key, value]);
  return [value, setValue];
}
// Use it just like useState:
const [theme, setTheme] = useLocalStorage("theme", "light");`,
    codeLabel: "useLocalStorage.js",
    codeHighlight: [2, 11, 13],
    mistakes: [
      "“Two components using the same hook share the state.” Each call has its own state. (They only share what's in localStorage, and won't update each other automatically.)",
      "“Read localStorage in the body on every render.” Use lazy init so it's read only once.",
    ],
    followUps: [
      { q: "How would you sync between browser tabs?", a: "Listen to the window \"storage\" event in an effect and update state when the same key changes in another tab." },
      { q: "What would useFetch return?", a: "{ data, loading, error }, with the fetch in an effect on [url] and an ignore flag or AbortController in the cleanup." },
      { q: "What makes something a hook?", a: "Its name starts with “use” and it calls other hooks. It must follow the rules of hooks: only at the top level, only in components or other hooks." },
    ],
    related: ["hooks-rules", "effects", "state"],
  },
  {
    id: "stale-closure-interval",
    topic: "coding",
    level: "hard",
    q: "Fix the stale closure in this setInterval counter.",
    short:
      "The interval callback is created once, in the first render, so it remembers count as 0 forever — a stale closure. Every tick sets 0 + 1, so the screen sticks at 1. The fix is setCount(c => c + 1), which asks React for the latest value instead of reading the old one. Adding count to the deps also works but recreates the interval every tick.",
    Picture: StaleClosurePicture,
    Details: StaleClosureDetails,
    code: `function Timer() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      // setCount(count + 1);       ❌ always sees count = 0 → stuck at 1
      setCount((c) => c + 1);       // ✅ React passes the latest value
    }, 1000);
    return () => clearInterval(id); // stop the timer on unmount
  }, []);                           // runs once; the callback never reads count

  return <p>{count}</p>;
}`,
    codeLabel: "Timer.jsx",
    codeHighlight: [6, 7],
    mistakes: [
      "“Add count to deps and you're done.” It works, but tears down and recreates the interval every second, which can drift.",
      "“Forget the cleanup.” Without clearInterval, the timer keeps running after unmount, and Strict Mode will start two of them.",
    ],
    followUps: [
      { q: "What if you need the latest value for something other than setState?", a: "Store it in a ref (ref.current = count in an effect) and read ref.current inside the interval." },
      { q: "What is a closure?", a: "A function plus the variables it captured when it was created. Each render creates new functions with that render's values." },
      { q: "What's useInterval?", a: "A well-known custom hook (Dan Abramov) that keeps the latest callback in a ref so the interval never goes stale." },
    ],
    related: ["effects", "refs", "state"],
  },
];

export default questions;
