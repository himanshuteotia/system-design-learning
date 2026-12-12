import React, { useEffect, useRef, useState } from "react";
import {
  Diagram,
  Canvas,
  Box,
  Arrow,
  Label,
  Tree,
  Flow,
  Analogy,
  OneLine,
  Figure,
  Segmented,
  Btn,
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
/* Q: How would you improve the performance of a React app?            */
/* ------------------------------------------------------------------ */

const PROBLEMS = [
  {
    id: "renders",
    x: 9,
    title: "Renders too often",
    sub: "same UI, drawn again",
    tools: ["Move state down", "Pass as children", "React.memo"],
    spot: "The Profiler shows the same components rendering on every click or keystroke, even though nothing about them changed.",
    fix: "First restructure: move state down into the small part that uses it, or pass slow parts in as children. Then wrap slow components that get the same props in React.memo (with useMemo / useCallback for object and function props).",
  },
  {
    id: "slow",
    x: 167,
    title: "Slow render",
    sub: "big lists, heavy work",
    tools: ["useMemo", "Virtualize lists", "Stable keys"],
    spot: "One render takes a long time (long yellow or red bars in the Profiler), or the page lags when a big list or table shows.",
    fix: "Cache heavy calculations with useMemo. Draw only the visible rows of long lists (virtualization). Use stable ids as keys so React can reuse rows. Mark slow, non-urgent updates with useTransition.",
  },
  {
    id: "bundle",
    x: 325,
    title: "Big download",
    sub: "huge JS bundle",
    tools: ["Code splitting", "React.lazy", "Lazy images"],
    spot: "The first load is slow. Lighthouse complains, and the Network tab shows a huge JavaScript file that must download before anything appears.",
    fix: "Split the code by page with React.lazy + Suspense. Load heavy parts (charts, editors) only when needed. Lazy-load images below the fold with loading=\"lazy\". Remove or replace big libraries you barely use.",
  },
  {
    id: "calls",
    x: 483,
    title: "Too many calls",
    sub: "typing, scroll, resize",
    tools: ["Debounce", "Throttle", "Cache requests"],
    spot: "A search box sends a request on every key press, or a scroll handler runs hundreds of times per second.",
    fix: "Debounce (wait until the user stops) or throttle (at most once every N ms). Cancel old requests and cache results, e.g. with a data library like React Query.",
  },
];

function ImprovePicture() {
  const [picked, setPicked] = useState(null);
  const p = PROBLEMS.find((x) => x.id === picked);
  return (
    <Figure
      title="Measure first, then pick the right tool"
      onReset={() => setPicked(null)}
      caption="Click a red problem box. Each kind of slowness has its own tools — using the wrong tool adds code without making anything faster."
    >
      <Canvas width={640} height={350}>
        {PROBLEMS.map((pr) => (
          <Arrow
            key={pr.id}
            from={[320, 64]}
            to={[pr.x + 74, 110]}
            tone={picked === pr.id ? "orange" : "blue"}
            animated={picked === pr.id}
            width={picked === pr.id ? 3 : 2}
          />
        ))}
        <Box x={210} y={8} w={220} h={56} tone="blue" icon="📏" title="1. Measure first" sub="Profiler · Lighthouse · Performance tab" active={!picked} />
        <Label x={8} y={44} anchor="start" size={12.5} weight={800} tone="red">2. What kind of slow? ↓</Label>
        {PROBLEMS.map((pr) => {
          const on = !picked || picked === pr.id;
          return (
            <React.Fragment key={pr.id}>
              <Box
                x={pr.x}
                y={112}
                w={148}
                h={58}
                tone="red"
                title={pr.title}
                sub={pr.sub}
                active={picked === pr.id}
                dim={!on}
                onClick={() => setPicked(pr.id)}
              />
              <line x1={pr.x + 74} y1={170} x2={pr.x + 74} y2={196} stroke="var(--border-strong)" strokeWidth="2" opacity={on ? 1 : 0.3} />
              {pr.tools.map((t, i) => (
                <Box
                  key={t}
                  x={pr.x}
                  y={196 + i * 40}
                  w={148}
                  h={34}
                  rx={9}
                  tone="green"
                  title={t}
                  active={picked === pr.id}
                  dim={!on}
                />
              ))}
            </React.Fragment>
          );
        })}
        <Label x={320} y={340} size={13.5} weight={800} tone="green">
          3. Fix the biggest problem → 📏 measure again to prove it helped
        </Label>
      </Canvas>
      {p ? (
        <Note tone="orange">
          <strong>How you spot it:</strong> {p.spot}
          <br />
          <strong>What to do:</strong> {p.fix}
        </Note>
      ) : (
        <Note tone="blue">
          <strong>Never guess.</strong> Most slow apps have one or two real hot spots. Measure, find which kind of problem it is, then
          click it above to see the tools.
        </Note>
      )}
    </Figure>
  );
}

function ImproveDetails() {
  return (
    <>
      <p>A strong answer has a clear order. Interviewers want to hear that you <strong>measure before you change code</strong>.</p>
      <Flow
        steps={[
          { icon: "📏", title: "Measure", text: "React DevTools Profiler, Chrome Performance tab, Lighthouse. Use a production build.", tone: "blue" },
          { icon: "🔍", title: "Find the cause", text: "Too many renders? A slow render? A huge download? Too many events?", tone: "red" },
          { icon: "🧰", title: "Fix the biggest", text: "Use the tool that matches the problem — not every tool at once.", tone: "orange" },
          { icon: "✅", title: "Measure again", text: "Prove it got faster. If not, undo it.", tone: "green" },
        ]}
      />
      <p>The toolbox, in plain words:</p>
      <ul>
        <li><strong>Avoid unnecessary renders</strong> — keep state as low in the tree as possible; pass slow parts as children.</li>
        <li><strong>React.memo / useMemo / useCallback</strong> — skip work when the inputs are the same.</li>
        <li><strong>Code splitting</strong> (React.lazy + Suspense) — download code only when it's needed.</li>
        <li><strong>Virtualization</strong> — for long lists, draw only the rows on screen.</li>
        <li><strong>Debounce / throttle</strong> — run expensive handlers less often.</li>
        <li><strong>Stable keys</strong> — use ids, not indexes, so React reuses list items.</li>
        <li><strong>Lazy images</strong> and smaller assets — don't load what the user can't see yet.</li>
      </ul>
      <Callout type="gotcha">
        Don't wrap everything in memo “just in case”. Every optimisation costs memory and makes code harder to read. Use them where the
        Profiler shows a real problem. (The React Compiler, an optional build-time tool, can add memoization for you automatically.)
      </Callout>
      <OneLine>Measure → find the kind of slowness → fix the biggest one → measure again.</OneLine>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q: What does React.memo do?                                         */
/* ------------------------------------------------------------------ */

const NAMES = ["Ann", "Bob", "Cara", "Dev"];

function MemoPicture() {
  const [counts, setCounts] = useState({ parent: 1, plain: 1, memo: 1 });
  const [nameIdx, setNameIdx] = useState(0);
  const [last, setLast] = useState(null);
  const name = NAMES[nameIdx % NAMES.length];

  function parentOnly() {
    setCounts((c) => ({ parent: c.parent + 1, plain: c.plain + 1, memo: c.memo }));
    setLast("parent");
  }
  function changeProp() {
    setNameIdx((i) => i + 1);
    setCounts((c) => ({ parent: c.parent + 1, plain: c.plain + 1, memo: c.memo + 1 }));
    setLast("prop");
  }
  function reset() {
    setCounts({ parent: 1, plain: 1, memo: 1 });
    setNameIdx(0);
    setLast(null);
  }

  const memoRendered = last === "prop";
  return (
    <Figure
      title="Same props? memo skips the render"
      onReset={reset}
      controls={
        <>
          <Btn small variant="primary" onClick={parentOnly}>
            🔁 Re-render parent (props stay the same)
          </Btn>
          <Btn small onClick={changeProp}>
            ✏️ Change the name prop
          </Btn>
        </>
      }
      caption="Both children get the same prop. The plain child re-renders every time the parent does. The memo child only re-renders when the prop really changes."
    >
      <Canvas width={620} height={240}>
        <Box x={220} y={10} w={180} h={58} tone="purple" title="Parent" sub={`rendered ${counts.parent}×`} active={!!last} />
        <Arrow from={[270, 70]} to={[160, 126]} tone="blue" animated={!!last} label={`name="${name}"`} />
        <Arrow from={[350, 70]} to={[460, 126]} tone="blue" animated={!!last} label={`name="${name}"`} />
        <Box x={40} y={130} w={230} h={64} tone={last ? "orange" : "purple"} title="Child" sub={`rendered ${counts.plain}×`} active={!!last} />
        <Box
          x={350}
          y={130}
          w={230}
          h={64}
          tone={memoRendered ? "orange" : "green"}
          title="memo(Child)"
          sub={`rendered ${counts.memo}×`}
          active={memoRendered}
        />
        {last && (
          <>
            <Label x={155} y={222} size={13.5} weight={800} tone="orange">🔄 re-rendered</Label>
            <Label x={465} y={222} size={13.5} weight={800} tone={memoRendered ? "orange" : "green"}>
              {memoRendered ? "🔄 re-rendered (prop changed)" : "⏭ skipped — same props"}
            </Label>
          </>
        )}
      </Canvas>
    </Figure>
  );
}

function MemoDetails() {
  return (
    <>
      <p>
        <code className="inline">React.memo</code> wraps a component. Before re-rendering it, React compares the new props with the old
        ones, one by one, using <code className="inline">Object.is</code> (a “shallow” compare). If every prop is the same, React{" "}
        <strong>reuses the last result</strong> and skips the component and everything inside it.
      </p>
      <Compare
        leftTone="good"
        leftTitle="✅ Use it when"
        left={
          <ul>
            <li>The component is slow to render (big list, chart)</li>
            <li>It re-renders often with the same props</li>
            <li>Its props are simple values, or stable objects/functions</li>
          </ul>
        }
        rightTone="bad"
        rightTitle="❌ Skip it when"
        right={
          <ul>
            <li>The component is cheap — comparing costs about as much</li>
            <li>Its props change on almost every render anyway</li>
            <li>You pass new objects or functions each time (memo can't help)</li>
          </ul>
        }
      />
      <p>
        memo only looks at <strong>props</strong>. The component still re-renders when its own state changes or a context it reads changes.
        (The React Compiler, an optional build-time tool, can add a lot of this memoization automatically.)
      </p>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q: useMemo and useCallback                                          */
/* ------------------------------------------------------------------ */

function RefEqPicture() {
  const [mode, setMode] = useState("without");
  const memo = mode === "with";
  return (
    <Figure
      title="Same content ≠ same object"
      controls={
        <Segmented
          value={mode}
          onChange={setMode}
          options={[
            { value: "without", label: "Without useMemo" },
            { value: "with", label: "With useMemo" },
          ]}
        />
      }
      caption="React compares props by reference: is it the very same box in memory? Two boxes with the same content still count as different."
    >
      <Canvas width={620} height={250}>
        <Label x={20} y={28} anchor="start" size={13} weight={800} tone="purple">Render 1</Label>
        <Box x={20} y={36} w={200} h={52} tone="purple" mono title="{ color: 'red' }" sub="style object" />
        <Label x={20} y={128} anchor="start" size={13} weight={800} tone="purple">Render 2</Label>
        <Box
          x={20}
          y={136}
          w={200}
          h={52}
          tone="purple"
          mono
          title="{ color: 'red' }"
          sub={memo ? "useMemo returns the old one" : "a brand-new object"}
        />
        <Label x={345} y={22} size={13} weight={800} tone="blue">In memory</Label>
        {memo ? (
          <>
            <Box x={280} y={80} w={130} h={56} tone="blue" icon="📦" title="object #1" sub="kept" active />
            <Arrow from={[222, 62]} to={[278, 98]} tone="blue" />
            <Arrow from={[222, 162]} to={[278, 120]} tone="green" animated />
          </>
        ) : (
          <>
            <Box x={280} y={36} w={130} h={52} tone="blue" icon="📦" title="object #1" />
            <Box x={280} y={136} w={130} h={52} tone="red" icon="📦" title="object #2" active />
            <Arrow from={[222, 62]} to={[278, 62]} tone="blue" />
            <Arrow from={[222, 162]} to={[278, 162]} tone="red" animated />
          </>
        )}
        <Arrow from={[412, memo ? 108 : 62]} to={[458, 96]} tone="gray" />
        <Arrow from={[412, memo ? 108 : 162]} to={[458, 120]} tone="gray" />
        <Box
          x={460}
          y={72}
          w={150}
          h={72}
          tone={memo ? "green" : "red"}
          mono
          title={memo ? "#1 === #1" : "#1 === #2"}
          sub={memo ? "true → memo child skips" : "false → child re-renders"}
          active
        />
        <Label x={310} y={232} size={13} weight={700} tone={memo ? "green" : "red"}>
          {memo ? "Same box both times, so React.memo sees “nothing changed”." : "Every render makes a new box, so React.memo always sees a change."}
        </Label>
      </Canvas>
    </Figure>
  );
}

function RefEqDetails() {
  return (
    <>
      <p>
        <strong>useMemo</strong> remembers a <em>value</em> between renders. <strong>useCallback</strong> remembers a <em>function</em>{" "}
        between renders. Both only make a new one when something in the dependency array changes. (useCallback(fn, deps) is just
        useMemo(() =&gt; fn, deps).)
      </p>
      <p>They are worth it in three cases:</p>
      <ol>
        <li>
          <strong>A slow calculation</strong> — filtering or sorting thousands of items. useMemo skips it when the inputs are the same.
        </li>
        <li>
          <strong>Props for a memo child</strong> — so the child sees the same object or function and can skip rendering.
        </li>
        <li>
          <strong>Effect dependencies</strong> — so a useEffect doesn't re-run on every render because a dependency is “new” each time.
        </li>
      </ol>
      <Callout type="gotcha" title="When NOT to use them">
        Cheap calculations (adding two numbers, mapping 10 items), or functions passed to normal, non-memo children. Then they only add
        memory use and noise. useMemo is a performance hint, not a guarantee — React may throw the cached value away.
      </Callout>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q: Code splitting with React.lazy and Suspense                      */
/* ------------------------------------------------------------------ */

const CHUNKS = [
  { id: "main", file: "main.js", page: "Home", kb: 300 },
  { id: "settings", file: "settings.js", page: "Settings", kb: 80 },
  { id: "chart", file: "chart.js", page: "Chart", kb: 400 },
  { id: "admin", file: "admin.js", page: "Admin", kb: 250 },
];
const TOTAL_KB = CHUNKS.reduce((s, c) => s + c.kb, 0);

function SplitPicture() {
  const [mode, setMode] = useState("split");
  const [loaded, setLoaded] = useState(["main"]);
  const [lastLoaded, setLastLoaded] = useState("main");
  const split = mode === "split";
  const kb = split ? CHUNKS.filter((c) => loaded.includes(c.id)).reduce((s, c) => s + c.kb, 0) : TOTAL_KB;

  function open(id) {
    setLoaded((l) => (l.includes(id) ? l : [...l, id]));
    setLastLoaded(id);
  }
  function reset() {
    setLoaded(["main"]);
    setLastLoaded("main");
  }

  return (
    <Figure
      title="One big bundle vs. chunks loaded on demand"
      onReset={reset}
      controls={
        <>
          <Segmented
            value={mode}
            onChange={setMode}
            options={[
              { value: "one", label: "One big bundle" },
              { value: "split", label: "Code splitting" },
            ]}
          />
          {split &&
            CHUNKS.slice(1).map((c) => (
              <Btn key={c.id} small onClick={() => open(c.id)} disabled={loaded.includes(c.id)}>
                Open {c.page}
              </Btn>
            ))}
        </>
      }
      caption={
        split
          ? "The first visit downloads only what the Home page needs. Click “Open …” to load a page's chunk the moment the user goes there."
          : "Every user downloads the code for every page before they see anything — even pages they never open."
      }
    >
      <Canvas width={620} height={260}>
        <Label x={135} y={20} size={13} weight={800} tone="gray">🗄️ Server files</Label>
        <Label x={495} y={20} size={13} weight={800} tone="gray">🖥️ Browser</Label>
        {split ? (
          <>
            {CHUNKS.map((c, i) => {
              const on = loaded.includes(c.id);
              const y = 34 + i * 56;
              return (
                <React.Fragment key={c.id}>
                  {on && <Arrow from={[252, y + 22]} to={[378, 140]} tone="green" animated={lastLoaded === c.id} />}
                  <Box
                    x={20}
                    y={y}
                    w={230}
                    h={46}
                    tone={on ? "green" : "gray"}
                    dashed={!on}
                    dim={!on}
                    mono
                    title={c.file}
                    sub={`${c.page} page · ${c.kb} KB`}
                    active={lastLoaded === c.id && c.id !== "main"}
                  />
                </React.Fragment>
              );
            })}
          </>
        ) : (
          <>
            <rect x={20} y={34} width={230} height={214} rx={14} fill="var(--c-red-soft)" stroke="var(--c-red)" strokeWidth="2" />
            <Label x={135} y={56} size={13} weight={800} tone="red">bundle.js — {TOTAL_KB.toLocaleString("en-US")} KB</Label>
            {CHUNKS.map((c, i) => (
              <Box key={c.id} x={40} y={68 + i * 44} w={190} h={36} rx={8} tone="gray" title={`${c.page} page`} />
            ))}
            <Arrow from={[252, 140]} to={[378, 140]} tone="red" animated width={4} label="all of it, first" />
          </>
        )}
        <rect x={380} y={34} width={230} height={214} rx={14} fill="var(--bg)" stroke="var(--border-strong)" strokeWidth="2" />
        <Label x={495} y={66} size={12.5} tone="gray">downloaded</Label>
        <Label x={495} y={96} size={26} weight={800} tone={split ? "green" : "red"}>
          {kb.toLocaleString("en-US")} KB
        </Label>
        <Label x={495} y={126} size={12.5} tone="gray">pages ready:</Label>
        {(split ? CHUNKS.filter((c) => loaded.includes(c.id)) : CHUNKS).map((c, i) => (
          <Label key={c.id} x={495} y={150 + i * 22} size={13.5} weight={700} tone={split ? "green" : "gray"}>
            {split ? "✓ " : ""}
            {c.page}
            {!split && c.id !== "main" ? " (maybe never used)" : ""}
          </Label>
        ))}
      </Canvas>
    </Figure>
  );
}

function SplitDetails() {
  return (
    <>
      <p>
        By default, a bundler (Vite, webpack) puts all your code into one big JavaScript file. The user must download and run all of it
        before seeing the first page. <strong>Code splitting</strong> cuts it into smaller files (chunks) that load only when needed.
      </p>
      <ul>
        <li>
          <code className="inline">{'React.lazy(() => import("./Chart"))'}</code> — the dynamic <code className="inline">import()</code> tells the
          bundler “put Chart in its own file”. React downloads it the first time Chart is rendered.
        </li>
        <li>
          <code className="inline">{"<Suspense fallback={…}>"}</code> — shows a placeholder (spinner, skeleton) while that file is loading.
        </li>
      </ul>
      <p>
        <strong>Where to split:</strong> start with routes (each page its own chunk), then heavy pieces the user may never open — charts,
        rich text editors, admin screens, big modals.
      </p>
      <Callout type="tip">
        Wrap lazy parts in an error boundary too: a chunk can fail to download on a bad network. And the file you lazy-load must have a
        default export.
      </Callout>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q: List virtualization                                              */
/* ------------------------------------------------------------------ */

const ROW_H = 28;
const VIEW_H = 280;
const TOTAL_ROWS = 10000;
const OVERSCAN = 3;
const fmt = (n) => n.toLocaleString("en-US");

function VirtualPicture() {
  const [top, setTop] = useState(0);
  const first = Math.floor(top / ROW_H);
  const start = Math.max(0, first - OVERSCAN);
  const end = Math.min(TOTAL_ROWS, first + Math.ceil(VIEW_H / ROW_H) + OVERSCAN);
  const rows = [];
  for (let i = start; i < end; i++) rows.push(i);

  return (
    <Figure
      title="10,000 rows, but only a handful on the page"
      caption="Scroll the list. As you scroll, React swaps which rows exist. The page never holds more than about 16 row elements."
    >
      <div style={{ display: "flex", flexWrap: "wrap", gap: 16, justifyContent: "center", alignItems: "center", width: "100%" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 6, alignItems: "center" }}>
          <Pill tone="green">
            rows in the DOM: {rows.length} / {fmt(TOTAL_ROWS)}
          </Pill>
          <div
            onScroll={(e) => setTop(e.currentTarget.scrollTop)}
            style={{
              height: VIEW_H,
              width: 230,
              overflowY: "auto",
              border: "2px solid var(--c-green)",
              borderRadius: 12,
              background: "var(--bg)",
            }}
          >
            <div style={{ height: TOTAL_ROWS * ROW_H, position: "relative" }}>
              {rows.map((i) => (
                <div
                  key={i}
                  style={{
                    position: "absolute",
                    top: i * ROW_H,
                    left: 0,
                    right: 0,
                    height: ROW_H,
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    padding: "0 12px",
                    fontSize: 14,
                    borderBottom: "1px solid var(--border)",
                    color: "var(--text)",
                  }}
                >
                  <span style={{ width: 8, height: 8, borderRadius: 99, background: `var(--c-${["blue", "purple", "orange", "pink"][i % 4]})` }} />
                  Row {fmt(i + 1)}
                </div>
              ))}
            </div>
          </div>
        </div>
        <div style={{ flex: "1 1 260px", maxWidth: 340 }}>
          <Canvas width={330} height={290}>
            <Box
              x={10}
              y={10}
              w={310}
              h={70}
              tone="gray"
              dashed
              title={start === 0 ? "No rows above yet" : `Rows 1 – ${fmt(start)}`}
              sub="not in the DOM, just empty space"
            />
            <Arrow from={[165, 82]} to={[165, 104]} tone="gray" />
            <Box x={10} y={106} w={310} h={78} tone="green" title={`Rows ${fmt(start + 1)} – ${fmt(end)}`} sub={`real elements: ${rows.length} (visible + a small buffer)`} active />
            <Arrow from={[165, 186]} to={[165, 208]} tone="gray" />
            <Box
              x={10}
              y={210}
              w={310}
              h={70}
              tone="gray"
              dashed
              title={end >= TOTAL_ROWS ? "No rows below" : `Rows ${fmt(end + 1)} – ${fmt(TOTAL_ROWS)}`}
              sub="not in the DOM, just empty space"
            />
          </Canvas>
        </div>
      </div>
    </Figure>
  );
}

function VirtualDetails() {
  return (
    <>
      <p>
        Every row you render becomes real DOM elements. With 10,000 rows the browser must create, lay out and keep all of them in memory —
        the first render is slow and scrolling stutters, even though the user only sees about 10 rows at a time.
      </p>
      <p>
        <strong>Virtualization</strong> (also called <strong>windowing</strong>) renders only the rows inside the visible “window”, plus a
        few extra above and below so fast scrolling looks smooth. A tall empty container keeps the scrollbar the right size. When you
        scroll, the component works out which rows are now visible and renders just those.
      </p>
      <Analogy
        items={[{ emoji: "🚆", real: "Looking out of a train window: you only see a few metres of the track", react: "Only the visible rows exist; the rest is just space" }]}
      />
      <p>
        In real apps use a library: <strong>react-window</strong>, <strong>react-virtuoso</strong> or <strong>TanStack Virtual</strong>.
      </p>
      <Callout type="gotcha">
        Trade-offs: the browser's Ctrl+F can't find rows that aren't rendered, rows with different heights need extra work, and you must
        take care with accessibility. For small lists (under a few hundred rows) you usually don't need it — pagination or “load more”
        can also be enough.
      </Callout>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q: How do you find performance problems? (Profiler)                 */
/* ------------------------------------------------------------------ */

const BARS = [
  { id: "App", x: 10, y: 14, w: 600, tone: "gray", title: "App", time: "—", why: "Did not render in this commit (gray). Its state and props didn't change." },
  { id: "Header", x: 10, y: 56, w: 130, tone: "gray", title: "Header", time: "—", why: "Did not render — it sits outside the part that changed." },
  { id: "SearchPage", x: 144, y: 56, w: 466, tone: "green", title: "SearchPage · 1.1 ms", time: "1.1 ms", why: "Rendered because: its state changed (query). Fast — not the problem." },
  { id: "SearchBox", x: 144, y: 98, w: 120, tone: "green", title: "SearchBox", time: "0.3 ms", why: "Rendered because: the parent rendered. 0.3 ms — fine." },
  { id: "ProductList", x: 268, y: 98, w: 342, tone: "orange", title: "ProductList · 3 ms", time: "3 ms", why: "Rendered because: props changed (query). Its own work is small; the cost is in its children." },
  { id: "ProductRow", x: 268, y: 140, w: 342, tone: "red", title: "ProductRow × 500 · 45 ms", time: "45 ms", why: "Rendered because: the parent rendered. 500 rows × ~0.09 ms = 45 ms. This is the hot spot! Fix: virtualize the list, or memo(ProductRow) if most rows don't change." },
];

function ProfilerPicture() {
  const [picked, setPicked] = useState("ProductRow");
  const b = BARS.find((x) => x.id === picked);
  return (
    <Figure
      title="Reading a Profiler flame chart"
      onReset={() => setPicked("ProductRow")}
      caption="A recording of one keystroke in a search page. Click any bar. Width = time including children (not to scale here); colour = how slow the component itself was."
    >
      <Canvas width={620} height={215}>
        {BARS.map((bar) => (
          <Box
            key={bar.id}
            x={bar.x}
            y={bar.y}
            w={bar.w}
            h={36}
            rx={6}
            tone={bar.tone}
            title={bar.title}
            dashed={bar.tone === "gray"}
            active={picked === bar.id}
            onClick={() => setPicked(bar.id)}
          />
        ))}
        <rect x={20} y={192} width={12} height={12} rx={3} fill="var(--c-gray-soft)" stroke="var(--c-gray)" />
        <Label x={38} y={202} anchor="start" size={12}>didn't render</Label>
        <rect x={140} y={192} width={12} height={12} rx={3} fill="var(--c-green-soft)" stroke="var(--c-green)" />
        <Label x={158} y={202} anchor="start" size={12}>fast</Label>
        <rect x={210} y={192} width={12} height={12} rx={3} fill="var(--c-orange-soft)" stroke="var(--c-orange)" />
        <Label x={228} y={202} anchor="start" size={12}>slower</Label>
        <rect x={290} y={192} width={12} height={12} rx={3} fill="var(--c-red-soft)" stroke="var(--c-red)" />
        <Label x={308} y={202} anchor="start" size={12}>slowest</Label>
      </Canvas>
      <Note tone={b.tone === "gray" ? "gray" : b.tone}>
        <strong>{b.id}</strong> ({b.time}): {b.why}
      </Note>
    </Figure>
  );
}

function ProfilerDetails() {
  return (
    <>
      <p>Don't guess — record. The usual tools:</p>
      <ul>
        <li>
          <strong>React DevTools → Profiler tab.</strong> Press record, do the slow thing (type, click), press stop. It shows every
          commit, which components rendered, how long each took, and — if you tick “Record why each component rendered” — <em>why</em>.
        </li>
        <li>
          <strong>“Highlight updates when components render”</strong> (DevTools setting) flashes components on screen as they render. Great
          for spotting surprise re-renders.
        </li>
        <li>
          <strong>Chrome DevTools → Performance tab</strong> shows long tasks that block the main thread, including non-React work.
        </li>
        <li>
          <strong>Lighthouse / Web Vitals</strong> measure what users feel: load speed (LCP), response to input (INP), layout jumps (CLS).
        </li>
      </ul>
      <Callout type="gotcha">
        Development builds are much slower than production (extra checks, StrictMode). Compare numbers relative to each other, and confirm
        in a production build before you celebrate or panic.
      </Callout>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q: Avoid re-renders without memo                                    */
/* ------------------------------------------------------------------ */

const NOMEMO = {
  before: {
    tree: {
      id: "App", sub: "state: text", children: [{ id: "Input" }, { id: "SlowChart" }, { id: "Footer" }],
    },
    rendered: ["App", "Input", "SlowChart", "Footer"],
    note: "The state lives in App, at the top. Every key press re-renders App — and therefore everything inside it, including SlowChart.",
    tone: "red",
  },
  down: {
    tree: {
      id: "App",
      children: [{ id: "SearchBox", sub: "state: text", children: [{ id: "Input" }] }, { id: "SlowChart" }, { id: "Footer" }],
    },
    rendered: ["SearchBox", "Input"],
    note: "Move state down: put the input and its state in their own small component. Typing now only re-renders SearchBox — App and SlowChart aren't touched.",
    tone: "green",
  },
  children: {
    tree: {
      id: "App",
      children: [
        { id: "ColorBox", sub: "state: color", children: [{ id: "Input" }, { id: "SlowChart", sub: "as children: skipped" }] },
        { id: "Footer" },
      ],
    },
    rendered: ["ColorBox", "Input"],
    note: "Pass as children: ColorBox needs to wrap SlowChart, so we can't move the state below it. Instead App creates <SlowChart /> and passes it in as children. When ColorBox's state changes, the children element is the same object as before, so React skips it.",
    tone: "green",
  },
};

function NoMemoPicture() {
  const [mode, setMode] = useState("before");
  const m = NOMEMO[mode];
  const decorate = (n) => {
    const on = m.rendered.includes(n.id);
    return {
      id: n.id,
      label: n.id,
      tone: on ? "orange" : n.id === "SlowChart" ? "green" : "purple",
      sub: n.sub ?? (on ? "re-renders" : "not touched"),
      children: n.children?.map(decorate),
    };
  };
  return (
    <Figure
      title="What re-renders when the user types?"
      controls={
        <Segmented
          value={mode}
          onChange={setMode}
          options={[
            { value: "before", label: "Before" },
            { value: "down", label: "Move state down" },
            { value: "children", label: "Pass as children" },
          ]}
        />
      }
      caption="Orange = re-renders on every key press. SlowChart is the expensive one — watch what happens to it."
    >
      <Tree data={decorate(m.tree)} highlight={m.rendered} nodeW={140} nodeH={52} gapY={44} maxWidth={560} />
      <Note tone={m.tone}>{m.note}</Note>
    </Figure>
  );
}

function NoMemoDetails() {
  return (
    <>
      <p>
        Before reaching for memo, change the <strong>shape</strong> of your components. Both tricks use one rule: a state change re-renders
        the component that owns the state and what it renders — nothing above it.
      </p>
      <ol>
        <li>
          <strong>Move state down.</strong> If only a small part of the page uses some state, move that state (and the part that uses it)
          into its own component. The rest of the page no longer re-renders.
        </li>
        <li>
          <strong>Lift content up (pass as children).</strong> If the stateful component must wrap the slow part, let the parent create the
          slow part and pass it in as <code className="inline">children</code> (or any prop). It was created outside, so when the wrapper's
          state changes, React sees the same element and skips it.
        </li>
      </ol>
      <p>
        Other helpers: keep state that changes often (like an input value) local; split one big context into smaller ones; don't store
        values you can calculate during render.
      </p>
      <Callout type="key">These fixes cost nothing at runtime and keep the code simple — unlike memo, they don't need stable props.</Callout>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q: Inline objects and functions as props                            */
/* ------------------------------------------------------------------ */

function InlinePicture() {
  return (
    <Diagram
      title="A new object every render — and the three places it hurts"
      caption="Writing {…} or () => … inside JSX makes a brand-new object or function on every render. That's fine on its own. It only hurts when something compares it with the previous one."
    >
      <Canvas width={620} height={262}>
        <Box x={10} y={102} w={150} h={64} tone="purple" title="Parent renders" sub="every time" />
        <Arrow from={[162, 134]} to={[196, 134]} tone="orange" />
        <Box x={198} y={102} w={180} h={64} tone="orange" title="New object/function" sub="a different box in memory" active />
        <Arrow from={[380, 120]} to={[418, 48]} tone="red" animated />
        <Arrow from={[380, 134]} to={[418, 136]} tone="red" animated />
        <Arrow from={[380, 148]} to={[418, 222]} tone="red" animated />
        <Box x={420} y={14} w={192} h={64} tone="red" title="memo can't skip" sub="props never look “equal”" />
        <Box x={420} y={104} w={192} h={64} tone="red" title="Effect re-runs" sub="it's in the deps array" />
        <Box x={420} y={192} w={192} h={64} tone="red" title="All consumers render" sub="context value={{ … }}" />
      </Canvas>
    </Diagram>
  );
}

function InlineDetails() {
  return (
    <>
      <p>
        In JavaScript, <code className="inline">{"{} === {}"}</code> is <strong>false</strong> and{" "}
        <code className="inline">{"(() => {}) === (() => {})"}</code> is <strong>false</strong>. Two objects are only equal if they are the same
        object. So an object or arrow function written inside a component is a <strong>new one on every render</strong>.
      </p>
      <p>That matters in three places:</p>
      <ul>
        <li>
          <strong>Props of a memo component</strong> — memo compares props by reference, sees a “change” every time, and re-renders anyway.
        </li>
        <li>
          <strong>Effect dependencies</strong> — an effect that depends on an inline object runs after every render. If it sets state, you
          can get an infinite loop.
        </li>
        <li>
          <strong>Context values</strong> — <code className="inline">{"value={{ user, setUser }}"}</code> is a new object each render, so
          every component using that context re-renders.
        </li>
      </ul>
      <Compare
        leftTitle="❌ Hurts here"
        left={<p style={{ margin: 0 }}>Passing inline objects/functions to memo children, to effect deps, or as a Provider value.</p>}
        rightTitle="✅ Fix"
        right={
          <p style={{ margin: 0 }}>
            Move constants outside the component, use useMemo / useCallback, or pass simple values (strings, numbers) instead of objects.
          </p>
        }
      />
      <Callout type="info">
        For normal, non-memo children, inline functions are completely fine. Don't rewrite every onClick — only fix it where something
        compares the value.
      </Callout>
    </>
  );
}

/* ------------------------------------------------------------------ */
/* Q: Debouncing and throttling                                        */
/* ------------------------------------------------------------------ */

const KEY_TIMES = [0, 90, 170, 250, 330, 420, 760, 840, 920, 1380];
const WAIT = 300;
const tx = (t) => 70 + t * 0.3;

function callsFor(mode) {
  if (mode === "none") return KEY_TIMES;
  if (mode === "debounce") {
    return KEY_TIMES.filter((t, i) => i === KEY_TIMES.length - 1 || KEY_TIMES[i + 1] - t > WAIT).map((t) => t + WAIT);
  }
  const out = [];
  let last = -Infinity;
  for (const t of KEY_TIMES) {
    if (t - last >= WAIT) {
      out.push(t);
      last = t;
    }
  }
  return out;
}

function TryItBox() {
  const [counts, setCounts] = useState({ keys: 0, deb: 0, thr: 0 });
  const timer = useRef(null);
  const lastThrottle = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  function onChange() {
    setCounts((c) => ({ ...c, keys: c.keys + 1 }));
    const now = Date.now();
    if (now - lastThrottle.current >= 400) {
      lastThrottle.current = now;
      setCounts((c) => ({ ...c, thr: c.thr + 1 }));
    }
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCounts((c) => ({ ...c, deb: c.deb + 1 })), 400);
  }

  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", width: "100%" }}>
      <input
        type="text"
        placeholder="Try it: type fast here…"
        onChange={onChange}
        aria-label="Type here to count events"
        style={{
          flex: "1 1 180px",
          padding: "8px 12px",
          borderRadius: 8,
          border: "1px solid var(--border-strong)",
          background: "var(--bg)",
          color: "var(--text)",
          fontSize: 15,
        }}
      />
      <Pill tone="orange">keys: {counts.keys}</Pill>
      <Pill tone="green">debounced: {counts.deb}</Pill>
      <Pill tone="blue">throttled: {counts.thr}</Pill>
      <Btn small variant="ghost" onClick={() => setCounts({ keys: 0, deb: 0, thr: 0 })}>
        ↺
      </Btn>
    </div>
  );
}

function DebouncePicture() {
  const [mode, setMode] = useState("debounce");
  const calls = callsFor(mode);
  return (
    <Figure
      title="10 key presses — how many function calls?"
      controls={
        <Segmented
          value={mode}
          onChange={setMode}
          options={[
            { value: "none", label: "No limit" },
            { value: "debounce", label: "Debounce 300 ms" },
            { value: "throttle", label: "Throttle 300 ms" },
          ]}
        />
      }
      caption="Orange ticks = key presses. Green dots = your function (e.g. a search request) actually runs. The try-it box uses 400 ms."
    >
      <Canvas width={640} height={215}>
        <Label x={620} y={20} anchor="end" size={13.5} weight={800} tone={calls.length > 4 ? "red" : "green"}>
          {KEY_TIMES.length} keys → {calls.length} calls
        </Label>
        <Label x={10} y={64} anchor="start" size={13} weight={800} tone="orange">Keys</Label>
        <Label x={10} y={144} anchor="start" size={13} weight={800} tone="green">Calls</Label>
        <line x1={70} y1={60} x2={615} y2={60} stroke="var(--border)" strokeWidth="2" />
        <line x1={70} y1={140} x2={615} y2={140} stroke="var(--border)" strokeWidth="2" />
        {mode === "throttle" &&
          calls.map((t) => (
            <g key={`w${t}`}>
              <rect x={tx(t)} y={124} width={WAIT * 0.3} height={32} rx={6} fill="var(--c-gray-soft)" stroke="var(--c-gray)" strokeDasharray="4 4" />
              <Label x={tx(t) + (WAIT * 0.3) / 2} y={170} size={11} tone="gray">ignore others</Label>
            </g>
          ))}
        {mode === "debounce" &&
          calls.map((t) => (
            <g key={`d${t}`}>
              <line x1={tx(t - WAIT)} y1={96} x2={tx(t)} y2={96} stroke="var(--c-orange)" strokeWidth="2" strokeDasharray="5 4" />
              <Label x={tx(t - WAIT / 2)} y={90} size={11} weight={700} tone="orange">wait 300ms</Label>
              <line x1={tx(t)} y1={96} x2={tx(t)} y2={128} stroke="var(--c-green)" strokeWidth="2" markerEnd="url(#arrow-green)" />
            </g>
          ))}
        {KEY_TIMES.map((t) => (
          <rect key={t} x={tx(t) - 3} y={48} width={6} height={24} rx={2} fill="var(--c-orange)" />
        ))}
        {calls.map((t) => (
          <circle key={`c${t}`} cx={tx(t)} cy={140} r={9} fill="var(--c-green)" stroke="var(--bg-elev)" strokeWidth="2" />
        ))}
        <line x1={70} y1={190} x2={615} y2={190} stroke="var(--border-strong)" strokeWidth="1.5" />
        {[0, 500, 1000, 1500].map((t) => (
          <g key={t}>
            <line x1={tx(t)} y1={186} x2={tx(t)} y2={194} stroke="var(--border-strong)" strokeWidth="1.5" />
            <Label x={tx(t)} y={208} size={11.5}>{t === 0 ? "0" : `${t / 1000}s`}</Label>
          </g>
        ))}
      </Canvas>
      <TryItBox />
    </Figure>
  );
}

function DebounceDetails() {
  return (
    <>
      <p>
        Some events fire very often: every key press, every pixel of scrolling, every resize. If each one runs something expensive (a
        network request, a big filter), the app slows down and the server gets flooded.
      </p>
      <Compare
        leftTone="good"
        leftTitle="⏳ Debounce"
        left={
          <p style={{ margin: 0 }}>
            Wait until the events <strong>stop</strong> for N ms, then run once. Each new event restarts the timer. Best for: search boxes,
            auto-save, form validation.
          </p>
        }
        rightTone="good"
        rightTitle="🚦 Throttle"
        right={
          <p style={{ margin: 0 }}>
            Run <strong>at most once every</strong> N ms while events keep coming. Best for: scroll position, mouse move, resize, drag. (Many
            helpers, like lodash's, also run once more at the end, so the last value isn't lost.)
          </p>
        }
      />
      <Analogy
        items={[
          { emoji: "🛗", real: "A lift door waits until people stop walking in", react: "Debounce" },
          { emoji: "🚌", real: "A bus leaves every 10 minutes, however many people arrive", react: "Throttle" },
        ]}
      />
      <Callout type="gotcha">
        In React, a debounced function must survive re-renders. Make it once (useMemo / useRef) or debounce the <em>value</em> with an effect
        (see the code). Always clear the timer in the cleanup so it doesn't fire after unmount.
      </Callout>
    </>
  );
}

/* ------------------------------------------------------------------ */

const questions = [
  {
    id: "improve-react-performance",
    topic: "performance",
    level: "medium",
    q: "How would you improve the performance of a React app?",
    short:
      "First I measure, with the React DevTools Profiler and Lighthouse, to find the real problem. Then I match the fix to the problem: avoid unnecessary re-renders by moving state down or using memo; speed up slow renders with useMemo and list virtualization; shrink the first download with code splitting and lazy images; and debounce or throttle frequent events. Then I measure again to prove it helped.",
    Picture: ImprovePicture,
    Details: ImproveDetails,
    code: `const Chart = lazy(() => import("./Chart"));          // load only when needed
const Row = memo(function Row({ item }) { /* … */ });  // skip if props same
const sorted = useMemo(() => sortBig(items), [items]); // cache heavy work
const query = useDebounced(text, 300);                // fewer API calls`,
    codeLabel: "the toolbox in 4 lines",
    codeHighlight: [],
    mistakes: [
      "“Wrap every component in memo and every function in useCallback.” That adds cost and noise everywhere. Optimise where the Profiler shows a problem.",
      "Jumping straight to fixes without saying how you'd measure. Always start with “I'd profile it first”.",
      "Judging speed in development mode. Dev builds are much slower; check in a production build.",
    ],
    followUps: [
      { q: "Which tool would you use first?", a: "The React DevTools Profiler for slow interactions, and Lighthouse or the Network tab for a slow first load." },
      { q: "What's the cheapest fix for unnecessary re-renders?", a: "Restructuring: move state down to where it's used, or pass slow parts as children. No memo needed." },
      { q: "How do you speed up the first load?", a: "Code splitting by route, lazy-loading heavy components and images, removing big unused libraries, and server-side rendering if needed." },
    ],
    related: ["performance", "rendering"],
  },
  {
    id: "react-memo",
    topic: "performance",
    level: "medium",
    q: "What does React.memo do, and when should you use it?",
    short:
      "React.memo wraps a component so React skips re-rendering it when its props are the same as last time, using a shallow compare. It's useful for components that are slow to render and often get the same props. It doesn't help if the props are new objects or functions every render, and it doesn't stop re-renders from the component's own state or context.",
    Picture: MemoPicture,
    Details: MemoDetails,
    code: `const Row = memo(function Row({ name }) {
  return <li>{name}</li>;
});

// Parent re-renders → Row is skipped if name is the same
<Row name={user.name} />`,
    codeLabel: "Row.jsx",
    codeHighlight: [1],
    mistakes: [
      "“memo stops all re-renders.” It only skips renders caused by the parent. State and context changes still re-render.",
      "“memo deep-compares props.” It's shallow: objects and functions are compared by reference.",
    ],
    followUps: [
      { q: "Can you control how memo compares props?", a: "Yes, pass a second argument: memo(Component, (prev, next) => true if equal). Use it rarely — a wrong compare causes stale UI bugs." },
      { q: "Why does my memo component still re-render?", a: "Usually a prop is a new object, array or function each render. Make it stable with useMemo / useCallback, or check for context changes." },
    ],
    related: ["performance", "props"],
  },
  {
    id: "usememo-usecallback",
    topic: "performance",
    level: "medium",
    q: "When should you use useMemo and useCallback — and when not?",
    short:
      "useMemo caches a calculated value and useCallback caches a function, so they stay the same between renders until their dependencies change. Use them for genuinely expensive calculations, for props passed to a memo component, and for values used in effect dependencies. Don't use them for cheap work or for props to normal components — there they only add cost and noise.",
    Picture: RefEqPicture,
    Details: RefEqDetails,
    code: `const visible = useMemo(() => filterBig(items, query), [items, query]);
const style = useMemo(() => ({ color }), [color]);
const onSave = useCallback(() => save(id), [id]);

<MemoChart style={style} onSave={onSave} />  // can now skip renders`,
    codeLabel: "Dashboard.jsx",
    codeHighlight: [2, 3],
    mistakes: [
      "“useCallback makes the function faster.” It doesn't. It only keeps the same function object between renders.",
      "“useMemo everywhere is free.” It costs memory and comparisons. On cheap work it can be slower than just recalculating.",
    ],
    followUps: [
      { q: "What's the difference between useMemo and useCallback?", a: "useMemo returns the result of calling a function; useCallback returns the function itself. useCallback(fn, deps) equals useMemo(() => fn, deps)." },
      { q: "Is the useMemo cache guaranteed?", a: "No. It is a performance hint. React can throw the cached value away (for example when you edit the file in development, or if the component suspends while mounting), so your code must still work without it." },
      { q: "What if I forget a dependency?", a: "You get a stale value or stale function that uses old state. The eslint react-hooks plugin warns you." },
    ],
    related: ["memo-hooks", "performance", "hooks-rules"],
  },
  {
    id: "code-splitting-lazy",
    topic: "performance",
    level: "medium",
    q: "What is code splitting? How do React.lazy and Suspense help?",
    short:
      "Code splitting breaks one big JavaScript bundle into smaller chunks that load only when needed, so the first page loads faster. React.lazy with a dynamic import() makes a component load its code the first time it renders. Suspense shows a fallback, like a spinner, while that chunk downloads. Splitting by route is the usual starting point.",
    Picture: SplitPicture,
    Details: SplitDetails,
    code: `import { lazy, Suspense } from "react";
const Chart = lazy(() => import("./Chart"));  // its own file, loaded later

function Dashboard() {
  return (
    <Suspense fallback={<p>Loading chart…</p>}>
      <Chart />
    </Suspense>
  );
}`,
    codeLabel: "Dashboard.jsx",
    codeHighlight: [2, 6],
    mistakes: [
      "“React.lazy makes the component render faster.” It only changes when its code downloads. The first time it's shown there's a small wait.",
      "Calling lazy() inside a component. Define it at the top level, or it creates a new component (and resets state) every render.",
    ],
    followUps: [
      { q: "What happens if the chunk fails to load?", a: "The lazy component throws an error. Catch it with an error boundary and show a retry message." },
      { q: "How can you hide the loading delay?", a: "Preload the chunk early — e.g. call the import() when the user hovers the link — so it's ready when they click." },
    ],
    related: ["performance"],
  },
  {
    id: "list-virtualization",
    topic: "performance",
    level: "medium",
    q: "What is list virtualization (windowing)?",
    short:
      "Virtualization means rendering only the list rows that are visible on screen, plus a small buffer, instead of all of them. A tall empty container keeps the scrollbar correct, and as you scroll the visible rows are swapped. So a 10,000-row list only has a few dozen DOM elements, which keeps rendering and scrolling fast. Libraries like react-window or TanStack Virtual do this.",
    Picture: VirtualPicture,
    Details: VirtualDetails,
    code: `const ROW = 30, VISIBLE = 12;
const start = Math.floor(scrollTop / ROW);
const rows = items.slice(start, start + VISIBLE);

<div style={{ height: items.length * ROW }}>   {/* full-height spacer */}
  {rows.map((item, i) => (
    <Row key={item.id} item={item} style={{ top: (start + i) * ROW }} />
  ))}
</div>`,
    codeLabel: "the core idea",
    codeHighlight: [2, 3],
    mistakes: [
      "“Virtualization loads less data from the server.” Not by itself — that's pagination. Virtualization is about how many DOM elements exist.",
      "“Use it for every list.” For short lists it adds complexity for no gain.",
    ],
    followUps: [
      { q: "What are the downsides?", a: "Ctrl+F can't find off-screen rows, variable row heights are harder, and screen readers need care." },
      { q: "Virtualization or pagination?", a: "Pagination loads and shows one page at a time. Virtualization shows one long scrollable list. They can be combined with infinite loading." },
    ],
    related: ["performance", "lists-keys"],
  },
  {
    id: "find-performance-problems",
    topic: "performance",
    level: "medium",
    q: "How do you find performance problems in a React app?",
    short:
      "I use the React DevTools Profiler: record, do the slow action, stop, and look at the flame chart to see which components rendered, how long they took and why. The “highlight updates” setting shows surprise re-renders. For load speed and long tasks I use Lighthouse and the Chrome Performance tab. And I check in a production build, since dev mode is slower.",
    Picture: ProfilerPicture,
    Details: ProfilerDetails,
    code: `import { Profiler } from "react";

<Profiler id="ProductList" onRender={(id, phase, actualDuration) => {
  console.log(id, phase, actualDuration.toFixed(1) + " ms");
}}>
  <ProductList />
</Profiler>`,
    codeLabel: "measuring in code",
    codeHighlight: [3],
    mistakes: [
      "“I'd add memo and see if it feels faster.” Feelings aren't measurements — record before and after.",
      "Profiling only in development. Dev mode adds checks; confirm in a production (or profiling) build.",
    ],
    followUps: [
      { q: "What does a gray bar mean in the flame chart?", a: "That component did not render in this commit." },
      { q: "Does the <Profiler> component work in production?", a: "Not in a normal production build: it's switched off there to save cost. Use a special profiling build if you need it in production." },
      { q: "How do you find out why a component rendered?", a: "Turn on “Record why each component rendered while profiling” in the Profiler settings. It says: props changed (which), state changed, hooks changed, or parent rendered." },
    ],
    related: ["performance", "rendering"],
  },
  {
    id: "avoid-rerenders-without-memo",
    topic: "performance",
    level: "hard",
    q: "How can you avoid unnecessary re-renders without using memo?",
    short:
      "By changing the component structure. Move state down into the small component that actually uses it, so changes don't re-render the rest of the page. Or, when the stateful component must wrap a slow part, let the parent create that part and pass it in as children — the children element doesn't change when the wrapper's state does, so React skips it.",
    Picture: NoMemoPicture,
    Details: NoMemoDetails,
    code: `function ColorBox({ children }) {
  const [color, setColor] = useState("red");
  return (
    <div style={{ color }}>
      <input value={color} onChange={(e) => setColor(e.target.value)} />
      {children}  {/* made by App — not re-rendered when color changes */}
    </div>
  );
}
// In App: <ColorBox><SlowChart /></ColorBox>`,
    codeLabel: "ColorBox.jsx",
    codeHighlight: [6, 10],
    mistakes: [
      "“children always re-render with their parent.” Not when they're passed in as props: they were created by the component above.",
      "“The fix is always memo.” Restructuring is often simpler, has no runtime cost and doesn't depend on stable props.",
    ],
    followUps: [
      { q: "Why does the children trick work?", a: "The <SlowChart /> element is created by App. When only ColorBox re-renders, its children prop is the very same element object, so React skips it." },
      { q: "Any other structural tricks?", a: "Split a big context into smaller ones (or separate state and setter contexts), and don't keep derived values in state." },
    ],
    related: ["performance", "lifting-state", "rendering"],
  },
  {
    id: "inline-objects-functions-props",
    topic: "performance",
    level: "hard",
    q: "Why can inline objects and functions as props be a problem?",
    short:
      "Because they're recreated on every render, so they're never equal to the previous ones — objects are compared by reference. That breaks React.memo on the child, makes effects that depend on them run every render (sometimes in a loop), and makes every context consumer re-render if the Provider value is an inline object. For normal children it's fine; fix it only where something compares the value.",
    Picture: InlinePicture,
    Details: InlineDetails,
    code: `// ❌ new object + new function every render → memo can't skip
<MemoChart options={{ color: "red" }} onPick={() => pick(id)} />

// ✅ same object and function between renders
const OPTIONS = { color: "red" };                    // outside the component
const onPick = useCallback(() => pick(id), [id]);    // inside it
<MemoChart options={OPTIONS} onPick={onPick} />`,
    codeLabel: "Chart.jsx",
    codeHighlight: [2, 7],
    mistakes: [
      "“Inline functions are always slow.” Creating a function is very cheap. The problem is only the broken equality check.",
      "“Fix it by deep-comparing props.” Deep compares are slow and fragile. Keep references stable instead.",
    ],
    followUps: [
      { q: "How do you fix a context value object?", a: "Wrap it in useMemo: const value = useMemo(() => ({ user, setUser }), [user])." },
      { q: "What if an effect needs an object from props?", a: "Depend on the simple values inside it (like options.color), or create the object inside the effect." },
    ],
    related: ["performance", "context", "effects"],
  },
  {
    id: "debounce-throttle",
    topic: "performance",
    level: "medium",
    q: "How do debouncing and throttling help performance?",
    short:
      "Both limit how often an expensive function runs when events fire very fast. Debounce waits until the events stop for a set time, then runs once — great for a search box. Throttle runs at most once per time window while events keep coming — great for scroll or resize. Fewer calls means fewer renders and fewer network requests.",
    Picture: DebouncePicture,
    Details: DebounceDetails,
    code: `function useDebounced(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);   // new key press → cancel old timer
  }, [value, delay]);
  return debounced;
}
// const query = useDebounced(text); → fetch with query`,
    codeLabel: "useDebounced.js",
    codeHighlight: [4, 5],
    mistakes: [
      "Creating the debounced function inside the component body without useMemo/useRef: every render makes a new debouncer, so nothing is debounced.",
      "Mixing them up: debounce waits for a pause; throttle runs regularly during the activity.",
    ],
    followUps: [
      { q: "Is useDeferredValue the same as debounce?", a: "No. It has no fixed delay and doesn't reduce network calls — it lets React render the slow part later. Debounce really skips calls." },
      { q: "What about requests that come back out of order?", a: "Cancel the old one (AbortController) or ignore stale results in the effect cleanup." },
    ],
    related: ["performance", "effects"],
  },
];

export default questions;
