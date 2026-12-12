// 🎯 Learning path: the ORDER in which Home suggests lessons.
// 'office' (default) mixes Office English with exactly the grammar it needs, so useful work English comes first.
// 'course' follows the book order (start → sounds → grammar → … → office → fix).
// After the office path is finished, the rest of the course follows in book order. Setting: en.settings 'path'.
(function (SD) {
  'use strict';
  const en = SD.en;
  en.PATH_OFFICE = [
    'en-how-to-learn', 'office-connectors', 'core-articles', 'core-pres-simple', 'office-cause-result',
    'tense-past-simple', 'office-vocab-meetings', 'tense-pres-perf', 'office-contrast', 'fix-grammar-top',
    'office-requests', 'core-prep-time', 'office-vocab-email-chat', 'write-email', 'office-updates',
    'tense-future', 'speak-meetings', 'office-time-condition', 'core-questions', 'speak-clarify',
    'office-pushback', 'fix-prepositions', 'office-problems', 'write-tone', 'office-add-example',
    'speak-opinions', 'office-vocab-projects', 'fix-articles-plurals', 'office-spoken-markers', 'speak-calls',
    'office-professional', 'fix-word-choice', 'office-day',
  ];
  en.pathMode = () => (en.settings.get().path === 'course' ? 'course' : 'office');
  // the full ordered list of lessons for the current mode
  en.pathList = () => {
    const all = en.ordered();
    if (en.pathMode() === 'course') return all;
    const byId = en.byId();
    const first = en.PATH_OFFICE.map((id) => byId[id]).filter(Boolean);
    return first.concat(all.filter((l) => !first.includes(l)));
  };
  en.nextLesson = () => { const list = en.pathList(); return list.find((l) => !en.done.has(l.id)) || list[0]; };
  // progress inside the office path (or the whole course)
  en.pathProgress = () => {
    const list = en.pathMode() === 'office' ? en.pathList().slice(0, en.PATH_OFFICE.length) : en.pathList();
    return { done: list.filter((l) => en.done.has(l.id)).length, total: list.length, list };
  };
  en.setPath = (mode) => { en.settings.set({ path: mode }); };
})(window.SD);
