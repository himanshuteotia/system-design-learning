// Study plan: how to learn Python with this site, week by week (weeks follow the stages).
(function (SD) {
  'use strict';
  SD.pyPlan = {
    intro: 'About 30–45 minutes a day, 5 days a week, gets you from zero to writing useful scripts at work in about 9 weeks. Do not just read: type the code, break it, fix it.',
    loop: [
      ['📖', 'Read', 'Read the “why” and the picture first. One lesson per day is enough.'],
      ['▶️', 'Run', 'Press ▶ Run on every example. Then ✏️ Edit one thing and run it again.'],
      ['🎮', 'Play', 'Use the playground until you can predict what it will show.'],
      ['🧑‍💻', 'Exercise', 'Do the exercises in your own editor before you open the solution.'],
      ['🧠', 'Check', 'Take the quiz. Score 100% and the lesson is marked done. Then use the links under it: 🧪 Prove it (guess, then run) and ✏️ Change it (fix the code yourself).'],
      ['🔁', 'Review', 'Next day, before the new lesson: <a href="#/practice/daily">☀️ Today’s 5 minutes</a>. It mixes a quiz, 🧪 prove it, a bug or ✏️ change it, and brings back what you missed.'],
    ],
    lab: [
      'Install <b>Python 3.12+</b> from python.org (Windows: tick “Add python.exe to PATH”). Check with <code>python3 --version</code>.',
      'Install <b>VS Code</b> and its <b>Python</b> extension. Set Tab to insert 4 spaces.',
      'Make a folder <code>python-practice</code>. Save every exercise as its own file: <code>day01_hello.py</code>, <code>day02_vars.py</code>…',
      'Run files from the terminal: <code>python3 day01_hello.py</code>. Get used to reading tracebacks.',
      'No install yet? Use the <a href="#/play">🐍 Playground</a> on this site — it runs real Python in the browser.',
    ],
    stages: {
      basics: { goal: 'Write small programs that take input, decide and repeat.', build: 'After the guided bill splitter: make it ask with <code>input()</code> in your own terminal (convert with <code>float()</code>), then write a <b>number guessing game</b> with a limited number of tries.' },
      data: { goal: 'Hold real data in the right collection and transform it in one line.', build: 'After the guided word counter: make it read a real <code>.txt</code> file, skip numbers, and show the 10 longest words too.' },
      funcs: { goal: 'Split programs into small tested functions; handle bad input without crashing.', build: 'A <b>unit converter</b> module (<code>convert.py</code>) with one function per conversion, a <code>main()</code> menu under <code>if __name__ == "__main__"</code>, and clear errors for bad input.' },
      oop: { goal: 'Model real things with classes and dataclasses; know when a plain function is enough.', build: 'A <b>bank account</b> or <b>to-do list</b> with a dataclass for items, a class that manages them, nice <code>__repr__</code>s, and validation with <code>@property</code>.' },
      pro: { goal: 'Work like a professional: files, virtual environments, tests, type hints.', build: 'Turn your to-do list into a <b>CLI tool</b> that saves to a JSON file, in its own venv, with pytest tests.' },
      work: { goal: 'Automate real work tasks: APIs, reports, logs, databases, text patterns and dates.', build: 'A <b>report script</b>: read a CSV export, call a public API, store the rows in SQLite, write a summary file — then a tiny <b>FastAPI</b> service that serves the result. Plan 3 weeks: week 7 APIs, CLI, CSV, logging · week 8 FastAPI, SQLite · week 9 regex, dates, projects.' },
    },
    projects: [
      ['📚 Reading log', 'Log the books or articles you read (title, pages, date) to SQLite; print pages per week and your longest reading streak.', ['sqlite3', 'datetime', 'argparse', 'f-strings']],
      ['💹 Price watcher', 'Keep a CSV of prices you check every day; print which went up or down by more than 5% and draw a text chart.', ['csv', 'datetime', 'f-strings', 'sorting']],
      ['📝 Stand-up notes', 'A command that asks three questions (yesterday, today, blockers) and adds a dated entry to a Markdown file.', ['argparse', 'files', 'datetime']],
      ['🗃️ Contacts API', 'A FastAPI service that stores contacts in SQLite, with tests that use the TestClient.', ['FastAPI', 'sqlite3', 'pytest', 'Pydantic']],
    ],
    milestones: [
      ['🌱 After stage 1–2', ['Explain what <code>b = a</code> does to a list.', 'Choose between list, dict and set for a task and say why.', 'Write a loop with a comprehension instead, when it is clearer.', 'Read a traceback and find the line.']],
      ['🧩 After stage 3–4', ['Write a function with defaults and keyword-only flags.', 'Catch the right exception, and raise your own with a clear message.', 'Model a thing with a dataclass and add a method.', 'Split a script into two modules.']],
      ['🧰 After stage 5', ['Create a venv and install packages from <code>requirements.txt</code>.', 'Write pytest tests for your functions.', 'Read and write files safely with <code>with open(...)</code>.', 'Write a generator and a simple decorator.']],
      ['💼 After stage 6', ['Call a REST API with a timeout and handle its errors.', 'Write a CLI with argparse and proper exit codes.', 'Query SQLite with <code>?</code> placeholders, never f-strings.', 'Read a log line with a regex, and add days to a date with <code>timedelta</code>.']],
    ],
    tips: [
      'Type the code yourself. Copy-paste teaches your clipboard, not you.',
      'When something breaks, read the <b>last line</b> of the traceback, then the line above it.',
      'Use <code>print(f"{x=}")</code> everywhere when confused. Look at the data.',
      'Small daily practice beats one long weekend. 30 minutes × 5 days is better than 4 hours once.',
      'Learn the standard library before installing packages — it already has json, csv, datetime, pathlib, collections, re.',
      'Read other people’s code: the standard library source, small GitHub projects, Real Python articles.',
    ],
    resources: [
      ['Official', [['The Python Tutorial', 'https://docs.python.org/3/tutorial/', 'short and exact'], ['Standard library index', 'https://docs.python.org/3/library/', 'what is already installed'], ['PEP 8 style guide', 'https://peps.python.org/pep-0008/', 'how Python code should look']]],
      ['Practice', [['Exercism — Python track', 'https://exercism.org/tracks/python', 'free exercises with mentors'], ['Advent of Code', 'https://adventofcode.com/', 'puzzles every December'], ['Python Tutor', 'https://pythontutor.com/', 'see your code run step by step']]],
      ['Read', [['Real Python', 'https://realpython.com/', 'clear tutorials on every topic'], ['Automate the Boring Stuff', 'https://automatetheboringstuff.com/', 'free book: Python for office work'], ['Fluent Python (book)', null, 'when you are ready for the deep end']]],
    ],
  };

  const { h } = SD;
  const section = (title, ...kids) => h('div', { class: 'section' }, h('div', { class: 'section-title' }, title), ...kids);
  SD.pages.plan = (app) => {
    const P = SD.pyPlan, st = SD.pyStages;
    const checks = SD.store.get('py-plan', {});
    app.append(h('div', { class: 'page-head' }, h('h1', null, '🧭 How to learn Python here'), h('p', { class: 'lead' }, P.intro)));
    app.append(section('🔁 The learning loop (every lesson)', h('div', { class: 'nd-loop' }, P.loop.map(([e, t, d], i) =>
      h('div', { class: 'card nd-loop-step' }, h('div', { class: 'nd-loop-n' }, i + 1), h('div', { class: 'big-emoji' }, e), h('b', null, t), h('p', { class: 'small muted', html: d }))))));
    app.append(section('🛠️ Set up (day 1)', h('div', { class: 'card' }, h('ol', { class: 'plain-list nd-ol' }, P.lab.map((x) => h('li', { html: x }))))));
    // a guided project says which stage it fits (else: the stage of the latest lesson it lists)
    const order = Object.keys(st);
    const stageOf = (b) => b.stage || order[Math.max(...b.lessons.map((id) => order.indexOf((SD.pyById()[id] || {}).stage)))];
    const guidedFor = (k) => (SD.pyBuilds || []).filter((b) => stageOf(b) === k);
    const buildDone = (b) => Object.keys(SD.store.get('py-build-done', {})[b.id] || {}).length;
    const practiceLine = (ls) => (SD.pyStagePracticeLine ? SD.pyStagePracticeLine(ls) : null);   // 🎯 ✏️ challenges + 🧪 prove it for this stage
    const weeks = h('div', { class: 'nd-weeks' });
    Object.keys(st).forEach((k) => {
      const S = st[k], G = P.stages[k] || {}, ls = SD.pyStageLessons(k);
      const box = h('input', { type: 'checkbox', checked: !!checks[k], onchange: () => { checks[k] = box.checked; SD.store.set('py-plan', checks); card.classList.toggle('done', box.checked); } });
      const done = ls.filter((l) => SD.pyDone.has(l.id)).length;
      const card = h('div', { class: 'card nd-week' + (checks[k] ? ' done' : '') },
        h('div', { class: 'nd-week-head' }, h('label', { class: 'nd-week-check' }, box, h('b', null, S.weeks)), h('span', { class: 'nd-week-title' }, S.emoji, ' ', S.name), h('span', { class: 'muted small' }, ls.length ? ` · ${done}/${ls.length} lessons done` : ' · lessons coming soon')),
        h('div', { class: 'nd-week-goal', html: '🎯 ' + (G.goal || S.blurb) }),
        ls.length ? h('div', { class: 'chain-strip' }, ls.map((l) => h('a', { class: 'chain-chip' + (SD.pyDone.has(l.id) ? ' is-done' : ''), href: '#/learn/' + l.id }, l.e, ' ', l.title.split(/[:—(]/)[0].trim()))) : null,
        G.build ? h('div', { class: 'nd-week-build', html: '🔨 <b>Build:</b> ' + G.build }) : null,
        guidedFor(k).length ? h('div', { class: 'nd-week-build' }, '🛠️ ', h('b', null, 'Guided project: '), ...guidedFor(k).flatMap((b, i) => [i ? ' · ' : '', h('a', { href: '#/build/' + b.id }, b.e, ' ', b.title), h('span', { class: 'muted small' }, ` (${buildDone(b)}/${b.steps.length})`)])) : null,
        practiceLine(ls));
      weeks.append(card);
    });
    app.append(section('🗓️ Week by week (tick each stage when you finish its project and its ✏️ challenges)', weeks));
    if (SD.pyBuilds) app.append(section('🛠️ Guided projects (your code is checked for you)', h('div', { class: 'grid grid-2' }, SD.pyBuildsInOrder().map((b) =>
      h('a', { class: 'card road-card', href: '#/build/' + b.id }, h('h3', null, b.e, ' ', b.title), h('p', { class: 'small muted' }, `${st[stageOf(b)].weeks} · ${buildDone(b)} of ${b.steps.length} steps done`), h('div', { class: 'kw' }, b.skills.map((x) => h('span', { class: 'kw-chip' }, x))))))));
    app.append(section('🏗️ Then build your own (no checks — that is the point)', h('div', { class: 'grid grid-2' }, P.projects.map(([t, d, skills]) =>
      h('div', { class: 'card' }, h('h3', null, t), h('p', { class: 'small' }, d), h('div', { class: 'kw' }, skills.map((x) => h('span', { class: 'kw-chip' }, x))))))));
    app.append(section('✅ You know it when you can…', h('div', { class: 'grid grid-2' }, P.milestones.map(([t, items]) =>
      h('div', { class: 'card' }, h('h3', null, t), h('ul', { class: 'plain-list' }, items.map((x) => h('li', { html: x }))))))));
    app.append(section('💬 Tips', h('div', { class: 'card' }, h('ul', { class: 'plain-list' }, P.tips.map((x) => h('li', { html: x }))))));
    app.append(section('📚 Good resources', h('div', { class: 'grid grid-2' }, P.resources.map(([g, items]) =>
      h('div', { class: 'card' }, h('h3', null, g), h('ul', { class: 'plain-list' }, items.map(([t, u, d]) => h('li', null, u ? h('a', { href: u, target: '_blank', rel: 'noopener' }, t, ' ↗') : h('b', null, t), d ? h('span', { class: 'muted small' }, ' — ', d) : null))))))));
  };
})(window.SD);
