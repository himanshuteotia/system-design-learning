import React from "react";

export default function Quiz({ questions, answers = {}, onAnswer }) {
  if (!questions?.length) return null;
  const correct = questions.filter((q, i) => answers[i] === q.answer).length;
  return (
    <section className="quiz">
      <div className="section-head">
        <h3>Quick check</h3>
        <span className="muted">
          {correct}/{questions.length} correct
        </span>
      </div>
      {questions.map((q, qi) => {
        const picked = answers[qi];
        const answered = picked !== undefined;
        return (
          <div key={qi} className="quiz-q">
            <p className="quiz-prompt">{q.question}</p>
            <div className="quiz-options">
              {q.options.map((opt, oi) => {
                let state = "";
                if (answered && oi === q.answer && picked === q.answer) state = "correct";
                else if (answered && oi === picked) state = "wrong";
                return (
                  <button
                    key={oi}
                    className={`quiz-option ${state}`}
                    onClick={() => onAnswer(qi, oi)}
                    disabled={answered && picked === q.answer}
                  >
                    <span className="letter">{String.fromCharCode(65 + oi)}</span>
                    <span>{opt}</span>
                  </button>
                );
              })}
            </div>
            {answered && (
              <p className={`quiz-feedback ${picked === q.answer ? "good" : "bad"}`}>
                {picked === q.answer ? "✓ Correct! " : "✗ Not quite — try another option. "}
                {picked === q.answer && q.explain}
              </p>
            )}
          </div>
        );
      })}
    </section>
  );
}
