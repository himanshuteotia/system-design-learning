import React from "react";
import { CodeBlock, Pill } from "../kit";
import { LEVELS, TOPICS } from "./topics";
import { CHAPTERS } from "../chapters";

const topicOf = (id) => TOPICS.find((t) => t.id === id);

/** The parts of an answer, in reading order. Used by both Browse and Practice modes. */
export function AnswerBody({ q, go }) {
  const { Picture, Details } = q;
  return (
    <div className="qa-body">
      <div className="qa-block qa-say">
        <div className="qa-label">💬 Say this in the interview</div>
        <p>{q.short}</p>
      </div>

      {Picture && (
        <div className="qa-block">
          <div className="qa-label">🖼️ Picture it</div>
          <Picture />
        </div>
      )}

      {Details && (
        <div className="qa-block qa-details">
          <div className="qa-label">🔍 Explain in more detail</div>
          <Details />
        </div>
      )}

      {q.code && (
        <div className="qa-block">
          <div className="qa-label">💻 Example code</div>
          <CodeBlock code={q.code} label={q.codeLabel} highlight={q.codeHighlight} />
        </div>
      )}

      {q.mistakes?.length > 0 && (
        <div className="qa-block">
          <div className="qa-label">⚠️ Don't say / common mistakes</div>
          <ul className="qa-list bad">
            {q.mistakes.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </div>
      )}

      {q.followUps?.length > 0 && (
        <div className="qa-block">
          <div className="qa-label">➕ They might ask next</div>
          <div className="qa-followups">
            {q.followUps.map((f) => (
              <details key={f.q} className="qa-followup">
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </div>
      )}

      {q.related?.length > 0 && go && (
        <div className="qa-related">
          📚 Learn this properly:{" "}
          {q.related
            .map((id) => CHAPTERS.find((c) => c.id === id))
            .filter(Boolean)
            .map((c) => (
              <button key={c.id} className="link-btn" onClick={() => go(c.id)}>
                {c.emoji} {c.title}
              </button>
            ))}
        </div>
      )}
    </div>
  );
}

/** One question in Browse mode: collapsed by default, click to open. */
export default function QuestionCard({ q, number, open, onToggle, status, onStatus, go }) {
  const level = LEVELS[q.level];
  const topic = topicOf(q.topic);
  return (
    <article className={`qa-card ${open ? "open" : ""}`} id={`q-${q.id}`}>
      <button className="qa-head" onClick={onToggle} aria-expanded={open}>
        <span className="qa-num">{number}</span>
        <span className="qa-q">{q.q}</span>
        <span className="qa-tags">
          {status === "knew" && <Pill tone="green">✓ got it</Pill>}
          {status === "practice" && <Pill tone="orange">↻ practise</Pill>}
          <Pill tone={level.tone}>{level.label}</Pill>
          <span className="qa-topic">
            {topic?.emoji} {topic?.title}
          </span>
        </span>
        <span className="qa-chevron" aria-hidden="true">
          ▾
        </span>
      </button>
      {open && (
        <div className="qa-open fade-in">
          <AnswerBody q={q} go={go} />
          <div className="qa-rate">
            <span className="muted">How did you do?</span>
            <button className={`btn small ${status === "knew" ? "success" : ""}`} onClick={() => onStatus(status === "knew" ? null : "knew")}>
              ✓ I knew this
            </button>
            <button className={`btn small ${status === "practice" ? "primary" : ""}`} onClick={() => onStatus(status === "practice" ? null : "practice")}>
              ↻ Need more practice
            </button>
          </div>
        </div>
      )}
    </article>
  );
}
