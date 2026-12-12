import React, { useState } from "react";
import {
  Section,
  Callout,
  Summary,
  Figure,
  Btn,
  Segmented,
  Pill,
  CodeBlock,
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
/* Small picture helper: a name tag (🏷️) drawn in SVG                  */
/* ------------------------------------------------------------------ */

function Tag({ x, y, w = 56, h = 34, text, tone = "orange" }) {
  const cy = y + h / 2;
  return (
    <g>
      <path
        d={`M${x},${cy} L${x + 12},${y} L${x + w},${y} L${x + w},${y + h} L${x + 12},${y + h} Z`}
        fill={`var(--c-${tone}-soft)`}
        stroke={`var(--c-${tone})`}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <circle cx={x + 12} cy={cy} r={3} fill="var(--bg-elev)" stroke={`var(--c-${tone})`} strokeWidth="1.5" />
      <Label x={x + 12 + (w - 12) / 2} y={cy + 4} size={12} weight={800} tone={tone}>
        {text}
      </Label>
    </g>
  );
}

/* ------------------------------------------------------------------ */
/* Fig 6.1 — array → map → rows                                        */
/* ------------------------------------------------------------------ */

const FRUIT_POOL = [
  { emoji: "🍎", name: "Apple" },
  { emoji: "🍌", name: "Banana" },
  { emoji: "🍒", name: "Cherry" },
  { emoji: "🍇", name: "Grapes" },
  { emoji: "🍋", name: "Lemon" },
];

function MapDemo() {
  const [n, setN] = useState(3);
  const fruits = FRUIT_POOL.slice(0, n);
  const rowY = (i) => 46 + i * 54;
  const height = rowY(n) + 6;

  return (
    <Figure
      number="6.1"
      title="One item in, one row out"
      onReset={() => setN(3)}
      controls={
        <>
          <Btn small variant="primary" onClick={() => setN(n + 1)} disabled={n >= FRUIT_POOL.length}>
            ＋ Add a fruit
          </Btn>
          <Btn small onClick={() => setN(n - 1)} disabled={n <= 1}>
            － Remove last
          </Btn>
        </>
      }
      caption="Add or remove fruits in the data on the left. map() makes exactly one row for each item, so the list on the right always matches."
    >
      <Canvas width={600} height={height}>
        <Label x={105} y={22} size={13} weight={800} tone="blue">
          Your data (an array)
        </Label>
        <Label x={300} y={22} size={13} weight={800} tone="purple">
          .map()
        </Label>
        <Label x={495} y={22} size={13} weight={800} tone="green">
          Rows on the page
        </Label>
        <rect
          x={252}
          y={34}
          width={96}
          height={height - 38}
          rx={12}
          fill="var(--c-purple-soft)"
          stroke="var(--c-purple)"
          strokeWidth="1.5"
          strokeDasharray="6 5"
        />
        {fruits.map((f, i) => {
          const y = rowY(i);
          return (
            <g key={f.name} className="fade-in">
              <Box x={20} y={y} w={170} h={42} tone="blue" title={`${f.emoji} ${f.name}`} />
              <Arrow from={[190, y + 21]} to={[408, y + 21]} tone="blue" animated dur={1.8} />
              <Box x={410} y={y} w={170} h={42} tone="green" title={`<li>${f.name}</li>`} mono />
            </g>
          );
        })}
      </Canvas>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Fig 6.2 — keys are name tags                                        */
/* ------------------------------------------------------------------ */

function NameTagDiagram() {
  const rows = [
    { id: 7, title: "🍎 Apple" },
    { id: 3, title: "🍌 Banana" },
    { id: 9, title: "🍒 Cherry" },
  ];
  return (
    <Diagram
      number="6.2"
      title="Every row wears a name tag"
      caption="Each row gets a name tag (a key). React reads the tags to know which row is which, even if the rows move around."
    >
      <Canvas width={600} height={210}>
        <Box x={20} y={70} w={140} h={70} tone="purple" icon="⚛️" title="React" sub="reads the tags" />
        {rows.map((r, i) => {
          const y = 20 + i * 62;
          return (
            <g key={r.id}>
              <Arrow from={[160, 105]} to={[236, y + 22]} tone="purple" animated dur={2} />
              <Tag x={240} y={y + 5} w={76} text={`key ${r.id}`} />
              <Box x={322} y={y} w={258} h={44} tone="green" title={r.title} sub={`always tag ${r.id}`} />
            </g>
          );
        })}
      </Canvas>
      <Analogy
        items={[
          { emoji: "🏷️", real: "A name tag at a party", react: "A key" },
          { emoji: "🧑", real: "The person wearing it", react: "One row in the list" },
          { emoji: "📋", real: "The guest list", react: "Your array of data" },
        ]}
      />
    </Diagram>
  );
}

/* ------------------------------------------------------------------ */
/* Fig 6.3 — position tags get mixed up                                */
/* ------------------------------------------------------------------ */

function PositionMixupDiagram() {
  return (
    <Diagram
      number="6.3"
      title="Using the position as the tag"
      caption="With position tags, the new item takes tag 0. React thinks row 0 is the same row as before, so the old note stays there. Now every note is on the wrong item."
    >
      <Canvas width={600} height={250}>
        <Label x={150} y={20} size={14} weight={800}>
          Before
        </Label>
        <Label x={460} y={20} size={14} weight={800}>
          After adding “Pay rent” on top
        </Label>

        <Tag x={14} y={42} text="0" w={44} />
        <Box x={64} y={34} w={200} h={50} tone="blue" title="🥛 Buy milk" sub={'note: "oat milk"'} />
        <Tag x={14} y={102} text="1" w={44} />
        <Box x={64} y={94} w={200} h={50} tone="blue" title="🐕 Walk dog" sub={'note: "the park"'} />

        <Arrow from={[266, 59]} to={[318, 59]} tone="red" animated label="tag 0" />
        <Arrow from={[266, 119]} to={[318, 119]} tone="red" animated label="tag 1" />

        <Tag x={324} y={42} text="0" w={44} />
        <Box x={374} y={34} w={210} h={50} tone="red" title="💸 Pay rent" sub={'note: "oat milk" ❌'} />
        <Tag x={324} y={102} text="1" w={44} />
        <Box x={374} y={94} w={210} h={50} tone="red" title="🥛 Buy milk" sub={'note: "the park" ❌'} />
        <Tag x={324} y={162} text="2" w={44} />
        <Box x={374} y={154} w={210} h={50} tone="red" title="🐕 Walk dog" sub="new row, empty note" dashed />

        <Label x={300} y={236} size={12.5} weight={700} tone="red">
          Same tag = “same row” to React, so the notes stay put
        </Label>
      </Canvas>
    </Diagram>
  );
}

/* ------------------------------------------------------------------ */
/* Fig 6.4 — the key experiment (simplified)                           */
/* ------------------------------------------------------------------ */

const START_TODOS = () => [
  { id: 1, label: "🥛 Buy milk", note: "oat milk" },
  { id: 2, label: "🐕 Walk dog", note: "the park" },
  { id: 3, label: "📞 Call mom", note: "after 6pm" },
];
const NEW_TODOS = ["💸 Pay rent", "🪴 Water plants", "🚲 Fix bike", "🍞 Bake bread"];

function TodoRow({ item, tag, startNote }) {
  // Remember which item the text in this box was typed for.
  const [typedFor, setTypedFor] = useState(startNote ? item.label : null);
  const [firstNote] = useState(startNote);
  const wrong = typedFor !== null && typedFor !== item.label;

  return (
    <div className={`ch06-row tone-${wrong ? "red" : "gray"}`}>
      <span className="ch06-tag">🏷️ {tag}</span>
      <strong style={{ flex: "0 1 130px", minWidth: 100 }}>{item.label}</strong>
      <input
        className="ch06-input"
        defaultValue={firstNote}
        placeholder="type a note…"
        aria-label={`Note for ${item.label}`}
        onChange={(e) => setTypedFor(e.target.value ? item.label : null)}
      />
      {wrong && (
        <div className="fade-in ch06-warn">
          ❌ This note was typed for “{typedFor}”, but it is now on “{item.label}”.
        </div>
      )}
    </div>
  );
}

function KeyExperiment() {
  const [mode, setMode] = useState("index");
  const [todos, setTodos] = useState(START_TODOS);
  const [added, setAdded] = useState(0);
  const [mount, setMount] = useState(0);

  function addTop() {
    const label = NEW_TODOS[added % NEW_TODOS.length];
    setTodos([{ id: 4 + added, label, note: "" }, ...todos]);
    setAdded(added + 1);
  }

  function reset(nextMode = mode) {
    setMode(nextMode);
    setTodos(START_TODOS());
    setAdded(0);
    setMount((m) => m + 1);
  }

  const byIndex = mode === "index";

  return (
    <Figure
      number="6.4"
      title="Try it: which name tag works?"
      onReset={() => reset()}
      controls={
        <>
          <Segmented
            label="Name tag ="
            value={mode}
            onChange={(m) => reset(m)}
            options={[
              { value: "index", label: "position (0, 1, 2)" },
              { value: "id", label: "item id" },
            ]}
          />
          <Btn small variant="primary" onClick={addTop}>
            ⤒ Add to top
          </Btn>
        </>
      }
      caption="The notes are typed into the boxes, not saved in the data. With position tags, click “Add to top”: the notes stay where they were and land on the wrong items. Switch to “item id” and try again: each note moves with its item."
    >
      <div className="d-col" key={mount} style={{ gap: 6 }}>
        {todos.map((t, i) => (
          <TodoRow key={byIndex ? i : t.id} item={t} tag={byIndex ? i : `id ${t.id}`} startNote={added === 0 ? t.note : ""} />
        ))}
      </div>
      {added > 0 && (
        <div className="fade-in ch06-result" style={{ color: byIndex ? "var(--c-red)" : "var(--c-green)" }}>
          {byIndex
            ? "❌ The new item took tag 0. React kept the old row 0 (with its note) and just changed its label."
            : "✅ The new item got a new tag. React made a new row for it and kept every other row, notes and all."}
        </div>
      )}
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Fig 6.5 — matching old and new rows by key                          */
/* ------------------------------------------------------------------ */

function MatchByKeyDiagram() {
  return (
    <Diagram
      number="6.5"
      title="React matches rows by name tag"
      caption="“Pay rent” was added on top, so the other rows moved down one place. React still finds “id 1” in both lists, so it keeps that row (and its note) and just moves it. “id 3” is new, so React makes a new row."
    >
      <Canvas width={600} height={230}>
        <Label x={150} y={20} size={14} weight={800}>
          Old list
        </Label>
        <Label x={460} y={20} size={14} weight={800}>
          New list
        </Label>

        <Tag x={14} y={42} text="id 1" w={56} />
        <Box x={76} y={34} w={190} h={50} tone="blue" title="🥛 Buy milk" sub={'note: "oat milk"'} />
        <Tag x={14} y={102} text="id 2" w={56} />
        <Box x={76} y={94} w={190} h={50} tone="blue" title="🐕 Walk dog" sub={'note: "the park"'} />

        <Tag x={324} y={42} text="id 3" w={56} tone="green" />
        <Box x={386} y={34} w={200} h={50} tone="green" title="💸 Pay rent" sub="✨ new row" dashed />
        <Tag x={324} y={102} text="id 1" w={56} />
        <Box x={386} y={94} w={200} h={50} tone="blue" title="🥛 Buy milk" sub={'note: "oat milk" ✓'} />
        <Tag x={324} y={162} text="id 2" w={56} />
        <Box x={386} y={154} w={200} h={50} tone="blue" title="🐕 Walk dog" sub={'note: "the park" ✓'} />

        <Arrow from={[268, 59]} to={[320, 117]} tone="blue" animated label="id 1" labelOffset={-14} />
        <Arrow from={[268, 119]} to={[320, 177]} tone="blue" animated label="id 2" labelOffset={-14} />
        <Label x={300} y={222} size={12.5} weight={700} tone="green">
          Every note stays with its own item ✓
        </Label>
      </Canvas>
    </Diagram>
  );
}

const COMPARE_STEPS = [
  { icon: "📋", title: "Old list", text: "The rows on screen right now.", tone: "gray" },
  { icon: "🔍", title: "Compare tags", text: "React checks the name tags in the old and new list.", tone: "purple" },
  { icon: "✅", title: "Keep", text: "Same tag: keep the row (and update its text if it changed).", tone: "blue" },
  { icon: "✨", title: "Add / remove", text: "New tag: add a row. Missing tag: remove it.", tone: "green" },
];

/* ------------------------------------------------------------------ */
/* Chapter                                                             */
/* ------------------------------------------------------------------ */

export const quiz = [
  {
    question: "What does .map() do when you show a list?",
    options: ["Draws a map of the world", "Turns each item in an array into one row on screen", "Sorts the list", "Deletes items"],
    answer: 1,
    explain: "map() goes through the array and makes one thing (like an <li>) for each item.",
  },
  {
    question: "What is a key for?",
    options: [
      "Locking the list",
      "Making rows look nicer",
      "A name tag so React knows which row is which",
      "Making the list load faster from the internet",
    ],
    answer: 2,
    explain: "React reads the keys to match old rows with new rows.",
  },
  {
    question: "Which is the best key for a list of todos?",
    options: ["The position in the list (0, 1, 2…)", "Math.random()", "The todo's id from your data", "No key at all"],
    answer: 2,
    explain: "A good key is unique and never changes. An id from your data is perfect.",
  },
];

export default function ListsKeysChapter() {
  return (
    <>
      <p className="lead">
        Apps are full of lists: messages, products, todos. In this chapter you'll turn a list of data into rows on the screen. You'll also
        learn why every row needs a <strong>name tag</strong>, so React never mixes them up.
      </p>

      <Words
        items={[
          { word: "Array", means: "A list of items in your data, like [🍎, 🍌, 🍒]." },
          { word: "map()", means: "A way to turn each item in an array into something else. Here: into a row on the screen." },
          { word: "Key", means: "A name tag on each row, so React can tell the rows apart." },
          { word: "id", means: "A number or code that belongs to one item and never changes." },
        ]}
      />

      <Section id="map" title="1. From a list of data to a list on screen">
        <p>Your data often comes as an array: a list of items. You want one row on the screen for each item.</p>
        <p>
          You don't write each row by hand. You use <code className="inline">.map()</code>. It goes through the array and turns each item
          into a row. Three items in, three rows out.
        </p>
        <MapDemo />
        <CodeBlock
          label="FruitList.jsx"
          highlight={[4]}
          code={`const fruits = ["Apple", "Banana", "Cherry"];

<ul>
  {fruits.map((fruit) => <li>{fruit}</li>)}
</ul>`}
        />
        <p>This works, but React will warn you in the console: each row needs a key. That's next.</p>
        <OneLine>map() turns each item in your data into one row on the screen.</OneLine>
      </Section>

      <Section id="keys" title="2. Keys: a name tag on every row">
        <p>
          Lists change. Items get added, removed or moved. After a change, React needs to know: which row is which? Is this the same Apple
          row as before, or a new one?
        </p>
        <p>
          A <strong>key</strong> answers that. It's a name tag you stick on each row. React reads the tags to tell the rows apart.
        </p>
        <NameTagDiagram />
        <CodeBlock
          highlight={[7]}
          code={`const fruits = [
  { id: 7, name: "Apple" },
  { id: 3, name: "Banana" },
];

{fruits.map((fruit) => (
  <li key={fruit.id}>{fruit.name}</li>
))}`}
        />
        <Callout type="tip" title="What makes a good key?">
          It must be <strong>unique</strong> (no two rows in the same list share it) and <strong>stable</strong> (it never changes). An id
          from your data is perfect. Never use <code className="inline">Math.random()</code>: it makes a new tag every redraw, so React
          throws away every row and builds it again.
        </Callout>
        <OneLine>A key is a name tag. It tells React which row is which.</OneLine>
      </Section>

      <Section id="wrong-key" title="3. What goes wrong with position tags">
        <p>
          A common shortcut is to use the row's position as its key: 0, 1, 2… It looks fine at first. The trouble starts when you add an
          item to the top.
        </p>
        <p>
          The new item gets tag 0. The old first item becomes tag 1. React sees “tag 0 is still here” and thinks it's the same row. So
          anything typed into that row stays put, while the items shift under it.
        </p>
        <PositionMixupDiagram />
        <KeyExperiment />
        <Callout type="gotcha">
          Position keys are only safe if items are never moved, and never added or removed anywhere except the end of the list.
        </Callout>
        <OneLine>Position tags change when the list changes. Then rows get mixed up.</OneLine>
      </Section>

      <Section id="matching" title="4. How React matches old and new">
        <p>
          Every time your list changes, React compares the old list with the new one. (The fancy name for this is <em>reconciliation</em>.)
          It does this by name tag.
        </p>
        <p>
          With good tags (ids), each item keeps the same tag forever. So React can match every old row to its new place. It only adds the
          rows that are truly new.
        </p>
        <MatchByKeyDiagram />
        <Diagram
          number="6.6"
          title="How React compares two lists"
          caption="React checks the name tags. Same tag: keep the row. New tag: add a row. Tag gone: remove the row."
        >
          <Flow steps={COMPARE_STEPS} />
        </Diagram>
        <OneLine>React compares old and new lists by key: same tag means same row.</OneLine>
      </Section>

      <Summary
        title="Remember"
        items={[
          { term: "map()", def: "Turns each item in an array into one row on the screen." },
          { term: "Key", def: "A name tag on each row, so React knows which row is which." },
          { term: "Good key", def: "Unique and never changes, like an id from your data." },
          { term: "Position key", def: "Breaks when you reorder items, or add or remove them anywhere but the end. Notes end up on the wrong row." },
          { term: "Comparing lists", def: "React matches old and new rows by key: keep, add or remove." },
        ]}
      />
    </>
  );
}
