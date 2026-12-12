import React, { useMemo, useState } from "react";
import { Btn, Callout, Pill, Segmented, Switch, Flow } from "../kit";
import { TOPICS, LEVELS } from "./topics";
import { QUESTIONS } from "./index";
import QuestionCard, { AnswerBody } from "./QuestionCard";

const ANSWER_STEPS = [
  { icon: "💬", title: "Short answer", text: "Two or three simple sentences first.", tone: "blue" },
  { icon: "🖼️", title: "Draw it", text: "Boxes and arrows. Interviewers love a picture.", tone: "purple" },
  { icon: "💻", title: "Small example", text: "A few lines of code or a real situation.", tone: "orange" },
  { icon: "⚖️", title: "Trade-offs", text: "When to use it, and when not to.", tone: "green" },
];

function shuffle(list) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* ---------- Practice (flashcards) ---------- */

function Practice({ questions, status, setStatus, go }) {
  const [onlyPractice, setOnlyPractice] = useState(false);
  const [random, setRandom] = useState(false);
  const [seed, setSeed] = useState(0);
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);

  const deck = useMemo(() => {
    const base = onlyPractice ? questions.filter((q) => status[q.id] !== "knew") : questions;
    return random ? shuffle(base) : base;
    // seed re-shuffles on demand
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [questions, onlyPractice, random, seed]);

  const q = deck[Math.min(index, deck.length - 1)];

  function move(delta) {
    setIndex((i) => Math.max(0, Math.min(deck.length - 1, i + delta)));
    setRevealed(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function rate(value) {
    setStatus(q.id, value);
    if (index < deck.length - 1) move(1);
  }
  function restart(opts) {
    setIndex(0);
    setRevealed(false);
    if (opts?.shuffle) setSeed((s) => s + 1);
  }

  if (!deck.length) {
    return (
      <Callout type="tip" title="Nothing left to practise 🎉">
        You marked every question here as “I knew this”. Turn off the filter to go through them all again.
        <div style={{ marginTop: 10 }}>
          <Btn small onClick={() => setOnlyPractice(false)}>Show all questions</Btn>
        </div>
      </Callout>
    );
  }

  return (
    <div className="practice">
      <div className="practice-bar">
        <Switch checked={onlyPractice} onChange={(v) => { setOnlyPractice(v); restart(); }} label="Skip ones I know" />
        <Switch checked={random} onChange={(v) => { setRandom(v); restart({ shuffle: true }); }} label="Shuffle" />
        <span className="muted" style={{ marginLeft: "auto", fontSize: 14 }}>
          Card {index + 1} of {deck.length}
        </span>
      </div>
      <div className="progress-bar wide">
        <span style={{ width: `${((index + 1) / deck.length) * 100}%` }} />
      </div>

      <div className="flashcard" key={q.id}>
        <div className="flashcard-meta">
          <Pill tone={LEVELS[q.level].tone}>{LEVELS[q.level].label}</Pill>
          <span className="muted">
            {TOPICS.find((t) => t.id === q.topic)?.emoji} {TOPICS.find((t) => t.id === q.topic)?.title}
          </span>
        </div>
        <h2 className="flashcard-q">{q.q}</h2>
        {!revealed ? (
          <div className="flashcard-think">
            <p>🤔 Say your answer out loud first, like you would in a real interview. Then check it.</p>
            <Btn variant="primary" onClick={() => setRevealed(true)}>
              Show the answer
            </Btn>
          </div>
        ) : (
          <div className="fade-in">
            <AnswerBody q={q} go={go} />
            <div className="qa-rate">
              <span className="muted">How did you do?</span>
              <Btn small variant="success" onClick={() => rate("knew")}>
                ✓ I knew this
              </Btn>
              <Btn small variant="primary" onClick={() => rate("practice")}>
                ↻ Need more practice
              </Btn>
            </div>
          </div>
        )}
      </div>

      <div className="practice-nav">
        <Btn onClick={() => move(-1)} disabled={index === 0}>
          ← Previous
        </Btn>
        {index < deck.length - 1 ? (
          <Btn onClick={() => move(1)}>Skip →</Btn>
        ) : (
          <Btn onClick={() => restart({ shuffle: true })}>↺ Start again</Btn>
        )}
      </div>
    </div>
  );
}

/* ---------- Cheat sheet ---------- */

function CheatSheet({ questions, status }) {
  const groups = TOPICS.map((t) => ({ topic: t, list: questions.filter((q) => q.topic === t.id) })).filter((g) => g.list.length);
  return (
    <div className="cheat">
      <div className="cheat-bar">
        <span className="muted">
          {questions.length} short answers on one page. Read them the night before your interview.
        </span>
        <Btn small onClick={() => window.print()}>
          🖨️ Print / save as PDF
        </Btn>
      </div>
      {groups.map(({ topic, list }) => (
        <section key={topic.id} className="cheat-group">
          <h2>
            {topic.emoji} {topic.title}
          </h2>
          {list.map((q) => (
            <div key={q.id} className="cheat-item">
              <div className="cheat-q">
                {status[q.id] === "knew" && <span title="You marked this as known">✅ </span>}
                {status[q.id] === "practice" && <span title="You want to practise this">🔁 </span>}
                {q.q}
                <Pill tone={LEVELS[q.level].tone}>{LEVELS[q.level].label}</Pill>
              </div>
              <p className="cheat-a">{q.short}</p>
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}

/* ---------- Page ---------- */

export default function InterviewPage({ topic, go, store, setStore }) {
  const [mode, setMode] = useState("browse");
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState("all");
  const [open, setOpen] = useState(() => new Set());

  const status = store.interview ?? {};
  const setStatus = (id, value) =>
    setStore((s) => {
      const next = { ...(s.interview ?? {}) };
      if (value) next[id] = value;
      else delete next[id];
      return { ...s, interview: next };
    });

  const activeTopic = TOPICS.find((t) => t.id === topic) ?? null;
  const q = query.trim().toLowerCase();
  const filtered = QUESTIONS.filter(
    (x) =>
      (!activeTopic || x.topic === activeTopic.id) &&
      (level === "all" || x.level === level) &&
      (!q || `${x.q} ${x.short}`.toLowerCase().includes(q))
  );

  const knew = QUESTIONS.filter((x) => status[x.id] === "knew").length;
  const practice = QUESTIONS.filter((x) => status[x.id] === "practice").length;

  const toggle = (id) =>
    setOpen((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  return (
    <div className="page interview">
      <header className="chapter-head">
        <div className="chapter-kicker">Interview prep</div>
        <h1 className="chapter-title">🎯 {activeTopic ? `${activeTopic.title} questions` : "React interview questions"}</h1>
        <p className="lead">
          {activeTopic
            ? activeTopic.blurb
            : "Common React interview questions, answered in plain English. Every answer has a short version to say out loud, a picture to help you remember, and the follow-up questions you might get."}
        </p>
        <div className="interview-stats">
          <div className="stat">
            <strong>{QUESTIONS.length}</strong>
            <span>questions</span>
          </div>
          <div className="stat good">
            <strong>{knew}</strong>
            <span>I knew it</span>
          </div>
          <div className="stat warn">
            <strong>{practice}</strong>
            <span>to practise</span>
          </div>
          <div className="stat-bar">
            <div className="progress-bar wide">
              <span style={{ width: `${(knew / Math.max(1, QUESTIONS.length)) * 100}%` }} />
            </div>
            <span className="muted" style={{ fontSize: 13 }}>
              {Math.round((knew / Math.max(1, QUESTIONS.length)) * 100)}% ready
            </span>
          </div>
        </div>
      </header>

      {!activeTopic && mode === "browse" && (
        <div className="how-to-answer">
          <div className="qa-label">🧭 How to answer any question</div>
          <Flow steps={ANSWER_STEPS} />
        </div>
      )}

      <div className="topic-chips" role="tablist" aria-label="Topics">
        <button className={`topic-chip ${!activeTopic ? "active" : ""}`} onClick={() => go("interview")}>
          All <span>{QUESTIONS.length}</span>
        </button>
        {TOPICS.map((t) => {
          const count = QUESTIONS.filter((x) => x.topic === t.id).length;
          if (!count) return null;
          return (
            <button key={t.id} className={`topic-chip ${activeTopic?.id === t.id ? "active" : ""}`} onClick={() => go(`interview/${t.id}`)}>
              {t.emoji} {t.title} <span>{count}</span>
            </button>
          );
        })}
      </div>

      <div className="interview-toolbar">
        <Segmented
          value={mode}
          onChange={setMode}
          options={[
            { value: "browse", label: "📖 Browse" },
            { value: "practice", label: "🃏 Practice (flashcards)" },
            { value: "cheat", label: "📄 Cheat sheet" },
          ]}
        />
        <Segmented
          value={level}
          onChange={setLevel}
          options={[{ value: "all", label: "All levels" }, ...Object.entries(LEVELS).map(([value, l]) => ({ value, label: l.label }))]}
        />
        {mode !== "practice" && (
          <input className="sidebar-search interview-search" placeholder="Search questions…" value={query} onChange={(e) => setQuery(e.target.value)} />
        )}
      </div>

      {mode === "cheat" ? (
        <CheatSheet questions={filtered} status={status} />
      ) : mode === "practice" ? (
        <Practice key={`${topic}-${level}`} questions={filtered} status={status} setStatus={setStatus} go={go} />
      ) : (
        <>
          <div className="interview-list-head">
            <span className="muted">{filtered.length} questions</span>
            <span className="d-row" style={{ gap: 6 }}>
              <Btn small variant="ghost" onClick={() => setOpen(new Set(filtered.map((x) => x.id)))}>
                Open all
              </Btn>
              <Btn small variant="ghost" onClick={() => setOpen(new Set())}>
                Close all
              </Btn>
            </span>
          </div>
          <div className="qa-list-wrap">
            {filtered.map((x, i) => (
              <QuestionCard
                key={x.id}
                q={x}
                number={i + 1}
                open={open.has(x.id)}
                onToggle={() => toggle(x.id)}
                status={status[x.id]}
                onStatus={(v) => setStatus(x.id, v)}
                go={go}
              />
            ))}
            {filtered.length === 0 && <p className="muted">No questions match. Try another search or level.</p>}
          </div>
        </>
      )}
    </div>
  );
}
