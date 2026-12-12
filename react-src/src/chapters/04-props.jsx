import React, { useEffect, useRef, useState } from "react";
import {
  Section,
  Callout,
  Summary,
  Figure,
  Btn,
  Segmented,
  Flash,
  Pill,
  CodeBlock,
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
/* Diagram 4.1: parent hands a parcel down to the child                */
/* ------------------------------------------------------------------ */

function ParcelDiagram() {
  return (
    <Diagram
      number="4.1"
      title="Props are a parcel from parent to child"
      caption="The parent (App) packs a parcel with some data: a name and a colour. It hands the parcel down to the child (Badge). The child opens it and uses what's inside."
    >
      <Canvas width={600} height={280}>
        <Box x={170} y={10} w={220} h={60} tone="purple" icon="👩" title="App" sub="the parent" />
        <Arrow from={[280, 70]} to={[280, 194]} tone="blue" animated width={3} dur={1.8} />
        <rect x={300} y={102} width={150} height={60} rx={10} fill="var(--c-blue-soft)" stroke="var(--c-blue)" strokeWidth="2" />
        <Label x={312} y={124} anchor="start" size={13} weight={800} tone="blue">📦 props</Label>
        <Label x={312} y={142} anchor="start" size={12}>name: "Ada"</Label>
        <Label x={312} y={156} anchor="start" size={12}>color: "blue"</Label>
        <Label x={190} y={138} anchor="end" size={13} weight={800} tone="blue">goes down ⬇</Label>
        <Box x={170} y={198} w={220} h={60} tone="purple" icon="🧒" title="Badge" sub="the child" />
        <Arrow from={[390, 228]} to={[446, 228]} tone="green" animated />
        <Box x={450} y={198} w={140} h={60} tone="green" title="Hi, I'm Ada" sub="on the screen" />
      </Canvas>
      <Analogy
        items={[
          { emoji: "📦", real: "A parcel", react: "Props" },
          { emoji: "🏷️", real: "Items in the parcel", react: "Each prop: name, color…" },
          { emoji: "🚚", real: "Sender → receiver", react: "Parent → child (always down)" },
        ]}
      />
    </Diagram>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 4.2: edit props, watch the child                             */
/* ------------------------------------------------------------------ */

const COLORS = ["blue", "pink", "orange", "green"];

function NameBadge({ name, color }) {
  return (
    <div className="ch04-badge" style={{ borderColor: `var(--c-${color})` }}>
      <div className="ch04-badge-top" style={{ background: `var(--c-${color})` }}>
        HELLO, I'M
      </div>
      <div className="ch04-badge-name">{name || "…"}</div>
    </div>
  );
}

function EditPropsDemo() {
  const [name, setName] = useState("Ada");
  const [color, setColor] = useState("blue");
  const [trip, setTrip] = useState(0);
  const [changed, setChanged] = useState(null);
  const change = (key, setter) => (v) => {
    setter(v);
    setChanged(key);
    setTrip((t) => t + 1);
  };
  return (
    <Figure
      number="4.2"
      title="Try it: change the parcel"
      onReset={() => {
        setName("Ada");
        setColor("blue");
        setChanged(null);
        setTrip(0);
      }}
      controls={
        <>
          <label className="d-row" style={{ gap: 8, fontSize: 14 }}>
            name
            <input className="ch04-input" value={name} maxLength={12} onChange={(e) => change("name", setName)(e.target.value)} aria-label="name prop" />
          </label>
          <Segmented label="color" value={color} onChange={change("color", setColor)} options={COLORS} />
        </>
      }
      caption="Change the name or colour. That's like the parent redrawing with new values and packing a new parcel. It travels down, and the child redraws with the new data."
    >
      <div className="ch04-pass">
        <div className="ch04-parent">
          <span className="d-label">👩 Parent: App</span>
          <code className="ch04-jsx">
            {"<Badge name="}
            <span className={changed === "name" ? "ch04-hl" : ""} key={`n${trip}`}>"{name}"</span>
            {" color="}
            <span className={changed === "color" ? "ch04-hl" : ""} key={`c${trip}`}>"{color}"</span>
            {" />"}
          </code>
        </div>
        <div className="ch04-chute" aria-hidden="true">
          <span className="ch04-line" />
          {trip > 0 && (
            <span key={trip} className="ch04-parcel">
              📦
            </span>
          )}
          <span className="ch04-chute-label">props go down</span>
        </div>
        <Flash trigger={trip} color="blue" className="ch04-child">
          <span className="d-label">🧒 Child: Badge</span>
          <NameBadge name={name} color={color} />
        </Flash>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Diagram 4.3: same component, different props                        */
/* ------------------------------------------------------------------ */

function BadgeDrawing({ x, y, name, tone }) {
  const w = 180;
  return (
    <g>
      <rect x={x} y={y} width={w} height={86} rx={12} fill="var(--bg-elev)" stroke={`var(--c-${tone})`} strokeWidth="2.5" />
      <path d={`M${x},${y + 12} Q${x},${y} ${x + 12},${y} H${x + w - 12} Q${x + w},${y} ${x + w},${y + 12} V${y + 28} H${x} Z`} fill={`var(--c-${tone})`} />
      <text x={x + w / 2} y={y + 19} textAnchor="middle" fontSize={11} fontWeight={800} letterSpacing="0.08em" style={{ fill: "var(--bg-elev)" }}>
        HELLO, I'M
      </text>
      <text x={x + w / 2} y={y + 64} textAnchor="middle" fontSize={24} fontWeight={800} style={{ fill: "var(--text)" }}>
        {name}
      </text>
    </g>
  );
}

const PEOPLE = [
  { name: "Ada", tone: "pink", x: 20 },
  { name: "Sam", tone: "blue", x: 230 },
  { name: "Mia", tone: "orange", x: 440 },
];

function SameDifferentDiagram() {
  return (
    <Diagram
      number="4.3"
      title="One component, different props, different results"
      caption="All three badges come from the same Badge component. Only the parcel (the props) is different, so each badge looks different."
    >
      <Canvas width={640} height={318}>
        {PEOPLE.map((p) => (
          <Box key={p.name} x={p.x} y={6} w={180} h={54} tone="blue" title={`📦 name: "${p.name}"`} sub={`color: "${p.tone}"`} />
        ))}
        {PEOPLE.map((p) => (
          <Arrow key={`a${p.name}`} from={[p.x + 90, 60]} to={[p.x + 90, 112]} tone="blue" animated />
        ))}
        <Box x={20} y={116} w={600} h={56} tone="purple" icon="🧩" title="Badge" sub="the same component every time" />
        {PEOPLE.map((p) => (
          <Arrow key={`b${p.name}`} from={[p.x + 90, 172]} to={[p.x + 90, 222]} tone="green" animated />
        ))}
        {PEOPLE.map((p) => (
          <BadgeDrawing key={`d${p.name}`} x={p.x} y={226} name={p.name} tone={p.tone} />
        ))}
      </Canvas>
    </Diagram>
  );
}

/* ------------------------------------------------------------------ */
/* Diagram 4.4: props are read-only                                    */
/* ------------------------------------------------------------------ */

function ReadOnlyDiagram() {
  return (
    <Diagram
      number="4.4"
      title="The child can read the parcel, but not change it"
      caption="Props only go down (blue). The child may read them. If the child wants a change, it asks the parent by calling a function the parent gave it (orange, going up). The parent changes its data, redraws, and sends a new parcel down."
    >
      <Canvas width={600} height={300}>
        <Box x={170} y={10} w={260} h={64} tone="purple" icon="👩" title="App" sub="owns the data: likes = 3" />

        <Arrow from={[250, 74]} to={[250, 204]} tone="blue" animated />
        <Label x={238} y={132} anchor="end" size={13} weight={800} tone="blue">📦 likes: 3</Label>
        <Label x={238} y={150} anchor="end" size={12}>props go down</Label>

        <Arrow from={[350, 204]} to={[350, 78]} tone="orange" animated />
        <Label x={362} y={132} anchor="start" size={13} weight={800} tone="orange">📣 onLike()</Label>
        <Label x={362} y={150} anchor="start" size={12}>"please add one"</Label>

        <Box x={170} y={208} w={260} h={64} tone="purple" icon="🧒" title="LikeButton" sub="shows ❤️ 3" />

        <Box x={10} y={212} w={146} h={56} tone="red" title="❌ likes = 4" sub="not allowed" dashed mono />
        <Box x={444} y={212} w={146} h={56} tone="green" title="✅ read likes" sub="allowed" />
      </Canvas>
    </Diagram>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 4.5: try to change a prop                                    */
/* ------------------------------------------------------------------ */

function AskParentDemo() {
  const [likes, setLikes] = useState(3);
  const [shown, setShown] = useState(3);
  const [phase, setPhase] = useState("idle"); // idle | up | down | denied | done
  const timers = useRef([]);

  const clear = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  useEffect(() => clear, []);

  function changeMyself() {
    clear();
    setPhase("denied");
    timers.current.push(setTimeout(() => setPhase("idle"), 2200));
  }

  function askParent() {
    clear();
    setPhase("up");
    timers.current.push(
      setTimeout(() => {
        setLikes((l) => l + 1);
        setPhase("down");
      }, 1100),
      setTimeout(() => {
        setShown((s) => s + 1);
        setPhase("done");
      }, 2200)
    );
  }

  function reset() {
    clear();
    setLikes(3);
    setShown(3);
    setPhase("idle");
  }

  const busy = phase === "up" || phase === "down";
  const message = {
    idle: "Pick a button. Which way works?",
    denied: "❌ Not allowed. Props are read-only, so nothing changed.",
    up: "📣 The child calls onLike(). The message goes up to App…",
    down: "📦 App adds one and redraws. A new parcel goes down…",
    done: "✅ Done! The child asked, the parent changed the data, and the new number came down.",
  }[phase];

  return (
    <Figure
      number="4.5"
      title="Try it: change the likes"
      onReset={reset}
      controls={
        <>
          <Btn small onClick={changeMyself} disabled={busy}>
            ✋ Child changes it alone
          </Btn>
          <Btn small variant="primary" onClick={askParent} disabled={busy}>
            📣 Child asks the parent
          </Btn>
        </>
      }
      caption="Try both buttons. The child can't change the number by itself. It has to ask the parent, and the new number comes back down."
    >
      <Canvas width={400} height={250}>
        <Box x={80} y={8} w={240} h={60} tone="purple" icon="👩" title="App" sub={`likes = ${likes}`} active={phase === "up"} />
        <Arrow from={[160, 68]} to={[160, 176]} tone={phase === "down" ? "blue" : "gray"} animated={phase === "down"} dashed={phase !== "down"} />
        <Label x={148} y={128} anchor="end" size={12} weight={700} tone={phase === "down" ? "blue" : undefined}>📦 props</Label>
        <Arrow from={[240, 176]} to={[240, 72]} tone={phase === "up" ? "orange" : "gray"} animated={phase === "up"} dashed={phase !== "up"} />
        <Label x={252} y={128} anchor="start" size={12} weight={700} tone={phase === "up" ? "orange" : undefined}>📣 onLike()</Label>
        <Box
          x={80}
          y={180}
          w={240}
          h={60}
          tone={phase === "denied" ? "red" : "purple"}
          icon="🧒"
          title="LikeButton"
          sub={`shows ❤️ ${shown}`}
          active={phase === "down" || phase === "denied"}
        />
      </Canvas>
      <div className={`ch04-msg ${phase === "denied" ? "is-bad" : ""}`} key={phase}>
        {message}
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Figure 4.6: children is a hole in a frame                           */
/* ------------------------------------------------------------------ */

const FILLS = [
  { id: "photo", title: "📷 A photo", code: '  <img src="beach.jpg" />' },
  { id: "text", title: "📝 Some text", code: "  <p>Thanks for the cake!</p>" },
  { id: "button", title: "🔘 A button", code: "  <button>Say thanks</button>" },
];

// The hole in the frame is centred at x = 286.
function HoleContent({ fill }) {
  if (fill === "photo") {
    return (
      <>
        <rect x={201} y={70} width={170} height={110} rx={10} fill="var(--c-blue-soft)" stroke="var(--c-blue)" />
        <circle cx={344} cy={96} r={12} fill="var(--c-orange)" />
        <path d="M203,178 L255,120 L290,156 L317,132 L369,178 Z" fill="var(--c-green)" opacity="0.8" />
        <Label x={232} y={198} size={12}>beach.jpg</Label>
      </>
    );
  }
  if (fill === "text") {
    return (
      <>
        <Label x={286} y={124} size={15} weight={600}>
          Thanks for the cake!
        </Label>
        <Label x={286} y={150} size={14}>
          🎂 It was lovely.
        </Label>
      </>
    );
  }
  if (fill === "button") {
    return (
      <>
        <rect x={221} y={112} width={130} height={40} rx={10} fill="var(--c-blue)" />
        <text x={286} y={137} textAnchor="middle" fontSize={15} fontWeight={700} style={{ fill: "var(--bg-elev)" }}>
          Say thanks
        </text>
      </>
    );
  }
  return null;
}

function ChildrenDemo() {
  const [fill, setFill] = useState("text");
  const idx = FILLS.findIndex((f) => f.id === fill);
  return (
    <Figure
      number="4.6"
      title="children: a hole in the frame"
      onReset={() => setFill("text")}
      caption="Click a thing on the left to drop it into the frame. The frame (Card) stays the same. Only what goes in the hole changes."
    >
      <div className="d-col" style={{ alignItems: "center" }}>
        <Canvas width={400} height={236}>
          {FILLS.map((f, i) => (
            <Box key={f.id} x={4} y={22 + i * 68} w={132} h={52} tone="blue" title={f.title} active={fill === f.id} onClick={() => setFill(f.id)} />
          ))}

          <rect x={176} y={6} width={220} height={222} rx={16} fill="var(--bg-elev)" stroke="var(--c-purple)" strokeWidth="5" />
          <Label x={190} y={32} anchor="start" size={14} weight={800} tone="purple">🖼 Card (the frame)</Label>
          <rect x={192} y={46} width={188} height={166} rx={10} fill="none" stroke="var(--c-purple)" strokeWidth="2" strokeDasharray="7 5" className="d-march" />
          <HoleContent fill={fill} />
          <Label x={374} y={206} anchor="end" size={11} weight={800} tone="purple">{"{children}"}</Label>
          <Arrow key={fill} from={[136, 48 + idx * 68]} to={[190, 128]} tone="blue" animated curve={idx === 1 ? 0 : idx === 0 ? -8 : 8} />
        </Canvas>
        <pre className="ch04-usage">
          <span className="ch04-usage-frame">{"<Card>"}</span>
          {"\n"}
          <span className="ch04-usage-fill" key={fill}>
            {FILLS[idx].code}
          </span>
          {"\n"}
          <span className="ch04-usage-frame">{"</Card>"}</span>
        </pre>
      </div>
    </Figure>
  );
}

/* ------------------------------------------------------------------ */
/* Chapter                                                             */
/* ------------------------------------------------------------------ */

export const quiz = [
  {
    question: "Which way do props travel?",
    options: ["From child up to parent", "From parent down to child", "Sideways between siblings", "Any way you like"],
    answer: 1,
    explain: "Props always go down the tree, from a parent to its child.",
  },
  {
    question: "A child wants a prop to change. What should it do?",
    options: [
      "Change the prop itself",
      "Ask the parent, by calling a function the parent passed down",
      "Reload the page",
      "Make a copy and ignore the parent",
    ],
    answer: 1,
    explain: "Props are read-only. The child asks the parent; the parent changes the data and sends new props down.",
  },
  {
    question: "What is the children prop?",
    options: [
      "A list of all components in the app",
      "Whatever you put between a component's opening and closing tags",
      "The child's name",
      "A special kind of state",
    ],
    answer: 1,
    explain: "In <Card>…</Card>, the part in the middle arrives in Card as children. It fills the hole in the frame.",
  },
];

export default function Props() {
  return (
    <>
      <p className="lead">
        Components are more useful when you can give them information, like a name to show. That information is called <strong>props</strong>. A
        parent hands props down to its child, like passing a parcel.
      </p>

      <Words
        items={[
          { word: "Props", means: "Information a parent gives to its child. Short for “properties”." },
          { word: "Parent", means: "The component that uses another one inside it." },
          { word: "Child", means: "The component being used. It receives the props." },
          { word: "Read-only", means: "You can look at it, but you can't change it." },
          { word: "children", means: "A special prop: whatever you put between a component's opening and closing tags." },
        ]}
      />

      <Section id="parcel" title="1. Props are a parcel">
        <p>In chapter 2, every Card looked the same. Real apps need each copy to show something different: a different name, a different picture.</p>
        <p>
          So the parent packs a parcel of data and hands it to the child. That parcel is called <strong>props</strong>. It always travels{" "}
          <strong>down</strong>, from parent to child.
        </p>
        <ParcelDiagram />
        <p>In code, the parent writes the props like HTML attributes. The child gets them as its function input:</p>
        <CodeBlock
          label="Badge.jsx"
          highlight={[2, 5]}
          code={`// The parent packs the parcel
<Badge name="Ada" color="blue" />

// The child opens it
function Badge({ name, color }) {
  return <p className={color}>Hi, I'm {name}</p>;
}`}
        />
        <p>
          React puts all the props into one object. The <code className="inline">{"{ name, color }"}</code> part just unpacks that parcel, so you can
          use each item by its name.
        </p>
        <EditPropsDemo />
        <OneLine>Props are a parcel of data that a parent hands down to its child.</OneLine>
      </Section>

      <Section id="different" title="2. Same component, different props">
        <p>Remember the cookie cutter from chapter 2? Props are like the icing. The cookie shape is the same, but each one can be decorated differently.</p>
        <p>You write Badge once. Then you use it three times, each with a different parcel. You get three different badges.</p>
        <SameDifferentDiagram />
        <CodeBlock
          label="App.jsx"
          code={`<Badge name="Ada" color="pink" />
<Badge name="Sam" color="blue" />
<Badge name="Mia" color="orange" />`}
        />
        <OneLine>Same component + different props = different results.</OneLine>
      </Section>

      <Section id="read-only" title="3. Props are read-only">
        <p>A child can read its props, but it must never change them. The props belong to the parent.</p>
        <p>
          So what if the child wants a change? It <strong>asks</strong>. The parent can put a function in the parcel, like{" "}
          <code className="inline">onLike</code>. The child calls it. The parent changes its own data, redraws, and sends a fresh parcel down.
        </p>
        <ReadOnlyDiagram />
        <AskParentDemo />
        <CodeBlock
          label="LikeButton.jsx"
          highlight={[3, 7]}
          code={`function App() {
  const [likes, setLikes] = useState(3);
  return <LikeButton likes={likes} onLike={() => setLikes(likes + 1)} />;
}

function LikeButton({ likes, onLike }) {
  return <button onClick={onLike}>❤️ {likes}</button>;
}`}
        />
        <p className="muted">
          Don't worry about <code className="inline">useState</code> yet. It's how App remembers the number. You'll learn it in chapter 5.
        </p>
        <Callout type="analogy">
          It's like a child at the dinner table. They can see the salt, but it's out of reach. They don't climb on the table. They ask: “Please
          pass the salt.”
        </Callout>
        <OneLine>Data goes down as props. Requests go up as function calls.</OneLine>
      </Section>

      <Section id="children" title="4. children: a hole in the frame">
        <p>
          Sometimes a component is just a frame, like a card with a border. You want to put <strong>anything</strong> inside it.
        </p>
        <p>
          For this, React has a special prop called <code className="inline">children</code>. Whatever you put between{" "}
          <code className="inline">{"<Card>"}</code> and <code className="inline">{"</Card>"}</code> arrives as{" "}
          <code className="inline">children</code>. The frame decides where the hole goes.
        </p>
        <ChildrenDemo />
        <CodeBlock
          label="Card.jsx"
          highlight={[2]}
          code={`function Card({ children }) {
  return <div className="card">{children}</div>;
}`}
        />
        <Callout type="tip">
          Use <code className="inline">children</code> for wrappers: cards, pop-up boxes, page layouts. The frame stays the same; the inside changes.
        </Callout>
        <OneLine>children is the hole in a frame. You fill it from outside.</OneLine>
      </Section>

      <Summary
        title="Remember"
        items={[
          { term: "Props", def: "A parcel of data from a parent to its child." },
          { term: "Direction", def: "Props always go down the tree, never up." },
          { term: "Reuse", def: "Same component with different props shows different things." },
          { term: "Read-only", def: "A child must not change its props. It asks the parent with a function instead." },
          { term: "children", def: "What you put between a component's tags. It fills the hole in the frame." },
        ]}
      />
    </>
  );
}
