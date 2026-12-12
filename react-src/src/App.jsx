import React, { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { PARTS, CHAPTERS } from "./chapters";
import { ArrowDefs, Btn, Callout, Quiz } from "./kit";
// The interview section is big, so it loads in its own chunk only when needed.
const InterviewPage = React.lazy(() => import("./interview/InterviewPage"));

function useQuestionCount() {
  const [count, setCount] = useState(null);
  useEffect(() => {
    import("./interview").then((m) => setCount(m.QUESTIONS.length));
  }, []);
  return count;
}

const STORE_KEY = "react-notes:v1";

function loadStore() {
  try {
    return JSON.parse(localStorage.getItem(STORE_KEY)) ?? {};
  } catch {
    return {};
  }
}

// Theme picked elsewhere on the site, used until React Notes has its own saved choice.
function sharedTheme() {
  try {
    return JSON.parse(localStorage.getItem("sd-theme")) ?? null;
  } catch {
    return null;
  }
}

function useStore() {
  const [store, setStore] = useState(() => {
    const saved = { done: {}, quiz: {}, theme: null, ...loadStore() };
    return { ...saved, theme: saved.theme ?? sharedTheme() };
  });
  useEffect(() => {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(store));
    } catch {
      /* storage unavailable — progress just won't persist */
    }
  }, [store]);
  return [store, setStore];
}

function useHashRoute() {
  const read = () => window.location.hash.replace(/^#\/?/, "") || "home";
  const [route, setRoute] = useState(read);
  useEffect(() => {
    const onHash = () => setRoute(read());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);
  const go = (id) => {
    window.location.hash = `/${id}`;
    window.scrollTo({ top: 0 });
  };
  return [route, go];
}

/* ---------- Outline with scroll-spy ---------- */
function Outline({ routeKey }) {
  const [items, setItems] = useState([]);
  const [active, setActive] = useState(null);

  useEffect(() => {
    const collect = () => {
      const heads = [...document.querySelectorAll(".page h2[data-outline]")];
      setItems(heads.map((h) => ({ id: h.id, title: h.dataset.outline })));
    };
    collect();
    const id = setTimeout(collect, 50);
    return () => clearTimeout(id);
  }, [routeKey]);

  useEffect(() => {
    const onScroll = () => {
      let current = items[0]?.id ?? null;
      for (const it of items) {
        const el = document.getElementById(it.id);
        if (el && el.getBoundingClientRect().top < 140) current = it.id;
      }
      setActive(current);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [items]);

  if (!items.length) return <aside className="outline" />;
  return (
    <aside className="outline">
      <div className="outline-title">On this page</div>
      {items.map((it) => (
        <button
          key={it.id}
          className={active === it.id ? "active" : ""}
          onClick={() => document.getElementById(it.id)?.scrollIntoView({ behavior: "smooth", block: "start" })}
        >
          {it.title}
        </button>
      ))}
    </aside>
  );
}

/* ---------- Sidebar ---------- */
function Sidebar({ route, go, done, open, questionCount }) {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  let n = 0;
  return (
    <nav className={`sidebar ${open ? "open" : ""}`} aria-label="Chapters">
      <input className="sidebar-search" placeholder="Search chapters…" value={query} onChange={(e) => setQuery(e.target.value)} />
      <button className={`nav-home ${route === "home" ? "active" : ""}`} onClick={() => go("home")}>
        🏠 Course map
      </button>
      <button className={`nav-home nav-interview ${route.startsWith("interview") ? "active" : ""}`} onClick={() => go("interview")}>
        🎯 Interview prep {questionCount != null && <span className="nav-count">{questionCount}</span>}
      </button>
      {PARTS.map((part) => {
        const chapters = part.chapters.map((c) => ({ ...c, num: ++n }));
        const visible = chapters.filter((c) => !q || `${c.title} ${c.blurb}`.toLowerCase().includes(q));
        if (!visible.length) return null;
        return (
          <div key={part.title}>
            <div className="nav-part">{part.title}</div>
            {visible.map((c) => (
              <button
                key={c.id}
                className={`nav-item ${route === c.id ? "active" : ""} ${done[c.id] ? "done" : ""}`}
                onClick={() => go(c.id)}
              >
                <span className="nav-num">{done[c.id] ? "✓" : c.num}</span>
                <span>{c.title}</span>
              </button>
            ))}
          </div>
        );
      })}
    </nav>
  );
}

/* ---------- Home ---------- */
function Home({ go, done, questionCount }) {
  const next = CHAPTERS.find((c) => !done[c.id]) ?? CHAPTERS[0];
  const count = CHAPTERS.filter((c) => done[c.id]).length;
  let n = 0;
  return (
    <div className="page">
      <header className="hero">
        <h1>
          Learn React with <span>simple notes and pictures.</span>
        </h1>
        <p>
          Short chapters in plain English. Every idea has a picture to show how it works, and many pictures you can click and
          play with.
        </p>
        <div className="home-actions">
          <Btn variant="primary" onClick={() => go(next.id)}>
            {count === 0 ? "Start reading →" : `Continue: ${next.title} →`}
          </Btn>
          <Btn onClick={() => go("interview")}>🎯 Interview prep{questionCount != null ? ` (${questionCount} questions)` : ""}</Btn>
          <span className="muted" style={{ alignSelf: "center", fontSize: 14 }}>
            {count}/{CHAPTERS.length} chapters complete
          </span>
        </div>
      </header>

      <div className="legend">
        <Callout type="key">The main thing to remember.</Callout>
        <Callout type="analogy">The same idea in everyday life.</Callout>
        <Callout type="gotcha">A common mistake to avoid.</Callout>
        <Callout type="tip">A good habit.</Callout>
      </div>

      {PARTS.map((part, pi) => (
        <section key={part.title} className="part-block">
          <div className="part-title">
            <span className="muted" style={{ fontWeight: 700, fontSize: 13 }}>
              PART {pi + 1}
            </span>
            <h2>{part.title}</h2>
          </div>
          <div className="chapter-grid">
            {part.chapters.map((c) => {
              n += 1;
              return (
                <button key={c.id} className="chapter-card" onClick={() => go(c.id)}>
                  {done[c.id] && <span className="pill tone-green done-tag">✓ done</span>}
                  <span className="emoji">{c.emoji}</span>
                  <strong>
                    {n}. {c.title}
                  </strong>
                  <span className="blurb">{c.blurb}</span>
                  <span className="muted" style={{ fontSize: 12.5 }}>
                    {c.minutes} min read
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}

/* ---------- Chapter page ---------- */
class ChapterBoundary extends React.Component {
  state = { error: null };
  static getDerivedStateFromError(error) {
    return { error };
  }
  render() {
    if (this.state.error) {
      return (
        <Callout type="gotcha" title="This chapter failed to render">
          <pre style={{ whiteSpace: "pre-wrap" }}>{String(this.state.error.message)}</pre>
        </Callout>
      );
    }
    return this.props.children;
  }
}

function ChapterPage({ chapter, go, store, setStore }) {
  const index = CHAPTERS.findIndex((c) => c.id === chapter.id);
  const prev = CHAPTERS[index - 1];
  const next = CHAPTERS[index + 1];
  const isDone = !!store.done[chapter.id];
  const { Component } = chapter;

  const answerQuiz = (qi, oi) =>
    setStore((s) => ({ ...s, quiz: { ...s.quiz, [chapter.id]: { ...(s.quiz[chapter.id] ?? {}), [qi]: oi } } }));
  const toggleDone = () => setStore((s) => ({ ...s, done: { ...s.done, [chapter.id]: !isDone } }));

  return (
    <article className="page">
      <header className="chapter-head">
        <div className="chapter-kicker">
          Part {chapter.partIndex + 1} · {chapter.part} · Chapter {index + 1}
        </div>
        <h1 className="chapter-title">
          {chapter.emoji} {chapter.title}
        </h1>
        <div className="chapter-meta">
          <span>⏱ {chapter.minutes} min read</span>
          {isDone && <span className="pill tone-green">✓ completed</span>}
        </div>
      </header>

      <ChapterBoundary key={chapter.id}>
        <Component />
      </ChapterBoundary>

      <Quiz questions={chapter.quiz} answers={store.quiz[chapter.id]} onAnswer={answerQuiz} />

      <footer className="chapter-footer">
        <div className={`complete-card ${isDone ? "done" : ""}`}>
          <div>
            <strong>{isDone ? "🎉 Chapter complete!" : "Finished reading?"}</strong>
            <div className="muted" style={{ fontSize: 14 }}>
              {isDone ? "Nice work. Keep the momentum going." : "Mark it complete to track your progress."}
            </div>
          </div>
          <Btn variant={isDone ? "ghost" : "success"} onClick={toggleDone}>
            {isDone ? "Mark as unread" : "✓ Mark complete"}
          </Btn>
        </div>
        <div className="pager">
          {prev && (
            <button onClick={() => go(prev.id)}>
              <small>← Previous</small>
              <strong>{prev.title}</strong>
            </button>
          )}
          {next && (
            <button
              className="next"
              onClick={() => {
                if (!isDone) setStore((s) => ({ ...s, done: { ...s.done, [chapter.id]: true } }));
                go(next.id);
              }}
            >
              <small>Next →</small>
              <strong>{next.title}</strong>
            </button>
          )}
        </div>
      </footer>
    </article>
  );
}

/* ---------- App ---------- */
export default function App() {
  const [store, setStore] = useStore();
  const [route, go] = useHashRoute();
  const questionCount = useQuestionCount();
  const [menuOpen, setMenuOpen] = useState(false);
  const mainRef = useRef(null);

  const chapter = useMemo(() => CHAPTERS.find((c) => c.id === route), [route]);
  const doneCount = CHAPTERS.filter((c) => store.done[c.id]).length;

  useEffect(() => {
    if (store.theme) document.documentElement.dataset.theme = store.theme;
    else delete document.documentElement.dataset.theme;
    // Share the choice with the other sections of the site, which read "sd-theme".
    try {
      if (store.theme) localStorage.setItem("sd-theme", JSON.stringify(store.theme));
    } catch {
      /* storage unavailable */
    }
  }, [store.theme]);

  useEffect(() => {
    setMenuOpen(false);
    document.title = chapter
      ? `${chapter.title} · React Notes`
      : route.startsWith("interview")
        ? "Interview prep · React Notes"
        : "React Notes";
  }, [route, chapter]);

  const isDark =
    store.theme === "dark" || (!store.theme && window.matchMedia?.("(prefers-color-scheme: dark)").matches);
  const toggleTheme = () => setStore((s) => ({ ...s, theme: isDark ? "light" : "dark" }));

  return (
    <>
      <ArrowDefs />
      <header className="topbar">
        <button className="icon-btn menu-btn" onClick={() => setMenuOpen((o) => !o)} aria-label="Toggle chapters">
          ☰
        </button>
        <button className="brand" onClick={() => go("home")}>
          <span className="brand-logo">⚛</span> React Notes
        </button>
        <div className="topbar-spacer" />
        <a className="home-link" href="../index.html" title="Back to System Design">
          ← <span className="home-link-label">System design</span>
        </a>
        <div className="progress-chip" title="Chapters completed">
          <div className="progress-bar">
            <span style={{ width: `${(doneCount / CHAPTERS.length) * 100}%` }} />
          </div>
          {doneCount}/{CHAPTERS.length}
        </div>
        <button className="icon-btn" onClick={toggleTheme} aria-label="Toggle dark mode" title="Toggle dark mode">
          {isDark ? "☀️" : "🌙"}
        </button>
      </header>
      <div className="layout">
        <Sidebar route={route} go={go} done={store.done} open={menuOpen} questionCount={questionCount} />
        {menuOpen && <div className="backdrop" onClick={() => setMenuOpen(false)} aria-hidden="true" />}
        <main className="main" ref={mainRef}>
          {route.startsWith("interview") ? (
            <Suspense fallback={<p className="muted page">Loading interview questions…</p>}>
              <InterviewPage topic={route.split("/")[1] ?? null} go={go} store={store} setStore={setStore} />
            </Suspense>
          ) : chapter ? (
            <ChapterPage key={chapter.id} chapter={chapter} go={go} store={store} setStore={setStore} />
          ) : (
            <Home go={go} done={store.done} questionCount={questionCount} />
          )}
        </main>
        <Outline routeKey={route} />
      </div>
    </>
  );
}
