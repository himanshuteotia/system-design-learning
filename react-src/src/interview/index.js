import basics from "./questions/basics";
import rendering from "./questions/rendering";
import hooks from "./questions/hooks";
import performance from "./questions/performance";
import state from "./questions/state";
import advanced from "./questions/advanced";
import coding from "./questions/coding";
import ecosystem from "./questions/ecosystem";
import extra from "./questions/extra";
import { TOPICS } from "./topics";

const LEVEL_ORDER = { easy: 0, medium: 1, hard: 2 };
const TOPIC_ORDER = Object.fromEntries(TOPICS.map((t, i) => [t.id, i]));

// Grouped by topic (page order), easiest first inside each topic.
// `extra` holds questions for several topics, so we sort everything by topic, not by file.
export const QUESTIONS = [basics, rendering, hooks, performance, state, advanced, ecosystem, coding, extra]
  .flat()
  .map((q, i) => ({ q, i }))
  .sort(
    (a, b) =>
      TOPIC_ORDER[a.q.topic] - TOPIC_ORDER[b.q.topic] || LEVEL_ORDER[a.q.level] - LEVEL_ORDER[b.q.level] || a.i - b.i
  )
  .map(({ q }) => q);
