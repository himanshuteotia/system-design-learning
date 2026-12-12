// Python playground (stage 6 — text): 🗺️ Which tool for this text? Pick in/endswith, string methods, regex or a parser
// for 9 office text jobs. Every `code` and `trap.code` was run in real Python after its `text` line; `out` is the real output.
(function (SD) {
  'use strict';
  const { h } = SD;
  const W = SD.pyWidgets;
  SD.pyTextTools = [["in", "🔍 in / startswith / endswith"], ["str", "✂️ split / strip / replace"], ["regex", "🧩 regex (re)"], ["parser", "📦 a parser: csv / json / datetime"]];
  SD.pyTextJobs = [
 {
  "id": "urgent",
  "task": "Is the word \"urgent\" anywhere in the subject?",
  "text": "subject = \"RE: Printer URGENT – floor 2\"",
  "best": "in",
  "code": "print(\"urgent\" in subject.lower())",
  "why": "A yes/no question about a fixed word: <code>in</code> is the simplest tool. <code>.lower()</code> first, so the case does not matter.",
  "hi": "किसी तय शब्द के बारे में हाँ/ना सवाल: <code>in</code> सबसे आसान tool है। पहले <code>.lower()</code>, ताकि case से फ़र्क न पड़े।",
  "trap": {
   "tool": "regex",
   "code": "import re\nprint(bool(re.search(r\"urgent\", subject, flags=re.I)))",
   "note": "Works too — but it is longer and harder to read for a fixed word.",
   "out": "True"
  },
  "out": "True"
 },
 {
  "id": "ext",
  "task": "Is this file a CSV?",
  "text": "name = \"Sales_March.CSV\"",
  "best": "in",
  "code": "print(name.lower().endswith(\".csv\"))",
  "why": "<code>endswith</code> / <code>startswith</code> check the end or start of a text. A tuple checks several: <code>.endswith((\".csv\", \".txt\"))</code>.",
  "hi": "<code>endswith</code> / <code>startswith</code> text का आख़िर या शुरुआत जाँचते हैं। Tuple देने से कई एक साथ: <code>.endswith((\".csv\", \".txt\"))</code>।",
  "trap": {
   "tool": "in",
   "code": "print(\"csv\" in name.lower(), \"csv\" in \"csv_notes.txt\")",
   "note": "<code>\"csv\" in</code> is also True for <code>\"csv_notes.txt\"</code>, which is not a CSV — check the <b>end</b>, not anywhere.",
   "out": "True True"
  },
  "out": "True"
 },
 {
  "id": "tidy",
  "task": "Tidy a name: no spaces at the ends, capitals",
  "text": "raw = \"  asha   kumar \"",
  "best": "str",
  "code": "print(\" \".join(raw.split()).title())",
  "why": "Fixed clean-up jobs are string methods: <code>split()</code> + <code>join</code> removes extra spaces, <code>.title()</code> adds capitals.",
  "hi": "तय clean-up के काम string methods हैं: <code>split()</code> + <code>join</code> फ़ालतू spaces हटाते हैं, <code>.title()</code> capitals जोड़ता है।",
  "trap": {
   "tool": "str",
   "code": "print(raw.strip().title())",
   "note": "<code>strip()</code> only cleans the ends — the double space in the middle stays.",
   "out": "Asha   Kumar"
  },
  "out": "Asha Kumar"
 },
 {
  "id": "simple-split",
  "task": "Get the items of a simple list",
  "text": "text = \"pens;bags;lamps\"",
  "best": "str",
  "code": "print(text.split(\";\"))",
  "why": "One fixed separator → <code>split(\";\")</code>. Use regex only when there are <b>several</b> separators or messy spaces.",
  "hi": "एक तय separator → <code>split(\";\")</code>। Regex तभी जब <b>कई</b> separators या गड़बड़ spaces हों।",
  "trap": null,
  "out": "['pens', 'bags', 'lamps']"
 },
 {
  "id": "csv-line",
  "task": "Read the fields of a real CSV line",
  "text": "line = 'Asha,\"Mumbai, IN\",120'",
  "best": "parser",
  "code": "import csv\nprint(next(csv.reader([line])))",
  "why": "Real CSV can have commas <b>inside quotes</b>. The <code>csv</code> module knows the rules; <code>split(\",\")</code> does not.",
  "hi": "असली CSV में <b>quotes के अंदर</b> commas हो सकते हैं। <code>csv</code> module नियम जानता है; <code>split(\",\")</code> नहीं।",
  "trap": {
   "tool": "str",
   "code": "print(line.split(\",\"))",
   "note": "4 parts instead of 3 — the city is cut in two.",
   "out": "['Asha', '\"Mumbai', ' IN\"', '120']"
  },
  "out": "['Asha', 'Mumbai, IN', '120']"
 },
 {
  "id": "invoices",
  "task": "Find every invoice number like INV-2041 in an email",
  "text": "body = \"Paid INV-2041 and INV-17; INV-2050 is open.\"",
  "best": "regex",
  "code": "import re\nprint(re.findall(r\"INV-\\d+\", body))",
  "why": "A <b>pattern</b> (letters + any number of digits) that can appear many times: this is the job regex is made for.",
  "hi": "एक <b>pattern</b> (letters + कितने भी digits) जो कई बार आ सकता है: regex इसी काम के लिए बना है।",
  "trap": {
   "tool": "str",
   "code": "print([w for w in body.split() if w.startswith(\"INV-\")])",
   "note": "Close, but the punctuation sticks: <code>INV-17;</code>.",
   "out": "['INV-2041', 'INV-17;', 'INV-2050']"
  },
  "out": "['INV-2041', 'INV-17', 'INV-2050']"
 },
 {
  "id": "amounts",
  "task": "Pull all amounts like Rs 1,250.50 out of a paragraph",
  "text": "text = \"Rs 1,250.50 paid, Rs 310 due, ref 2041\"",
  "best": "regex",
  "code": "import re\nprint([float(a.replace(\",\", \"\")) for a in re.findall(r\"Rs\\s*([\\d,]+(?:\\.\\d+)?)\", text)])",
  "why": "Numbers with commas and decimals, only after <code>Rs</code> — the <code>ref 2041</code> must not count. A pattern with a group does it.",
  "hi": "Commas और decimals वाले numbers, सिर्फ़ <code>Rs</code> के बाद — <code>ref 2041</code> नहीं गिनना चाहिए। Group वाला pattern यह कर देता है।",
  "trap": {
   "tool": "regex",
   "code": "import re\nprint(re.findall(r\"\\d+\", text))",
   "note": "<code>\\d+</code> alone splits <code>1,250.50</code> into pieces and also takes the ref number.",
   "out": "['1', '250', '50', '310', '2041']"
  },
  "out": "[1250.5, 310.0]"
 },
 {
  "id": "date",
  "task": "Turn 05/03/2026 into a real date",
  "text": "text = \"05/03/2026\"",
  "best": "parser",
  "code": "from datetime import datetime\nd = datetime.strptime(text, \"%d/%m/%Y\").date()\nprint(d, d.strftime(\"%A\"))",
  "why": "<code>strptime</code> checks the date is real and gives a <code>date</code> you can compare and add days to. Regex only finds text.",
  "hi": "<code>strptime</code> जाँचता है कि date असली है और ऐसी <code>date</code> देता है जिसकी तुलना कर सकें और दिन जोड़ सकें। Regex सिर्फ़ text ढूँढता है।",
  "trap": {
   "tool": "regex",
   "code": "import re\nprint(re.fullmatch(r\"\\d{2}/\\d{2}/\\d{4}\", \"31/02/2026\") is not None)",
   "note": "The pattern happily accepts <b>31 February</b>. Only a date parser knows it does not exist.",
   "out": "True"
  },
  "out": "2026-03-05 Thursday"
 },
 {
  "id": "json",
  "task": "Read the order id from an API answer",
  "text": "answer = '{\"order\": {\"id\": 7, \"items\": [\"pen\", \"bag\"]}}'",
  "best": "parser",
  "code": "import json\nprint(json.loads(answer)[\"order\"][\"id\"])",
  "why": "JSON has its own rules (nesting, quotes, lists). <code>json.loads</code> turns it into dicts and lists — never pick it apart with regex.",
  "hi": "JSON के अपने नियम हैं (nesting, quotes, lists)। <code>json.loads</code> उसे dicts और lists में बदल देता है — इसे regex से कभी मत तोड़िए।",
  "trap": null,
  "out": "7"
 }
];

  W.texttool = (root) => {
    let i = 0, score = 0;
    const body = h('div');
    const code = (setup, c, out) => SD.pyCode(setup + '\n' + c, 'py', out);
    const toolName = (id) => SD.pyTextTools.find(([k]) => k === id)[1];
    function draw() {
      body.innerHTML = '';
      if (i >= SD.pyTextJobs.length) {
        body.append(h('div', { class: 'w-note' }, h('b', null, `🏁 ${score} of ${SD.pyTextJobs.length} right. `),
          'The rule of thumb: fixed word → ', h('code', null, 'in'), '; fixed clean-up → string methods; a ', h('b', null, 'pattern'), ' → regex; a ', h('b', null, 'format with rules'), ' (CSV, JSON, dates) → its parser. ',
          h('button', { class: 'btn small', type: 'button', onclick: () => { i = 0; score = 0; draw(); } }, 'Again ↻')));
        return;
      }
      const j = SD.pyTextJobs[i], after = h('div');
      const btns = SD.pyTextTools.map(([id, label]) => h('button', { class: 'btn py-tt-opt', type: 'button', onclick: () => pick(id) }, label));
      function pick(id) {
        const right = id === j.best;
        if (right) score++;
        btns.forEach((b, k) => { b.disabled = true; const t = SD.pyTextTools[k][0]; if (t === j.best) b.classList.add('good'); else if (t === id) b.classList.add('bad'); });
        const trapShown = j.trap && (j.trap.tool === id || (right && j.trap.tool === j.best));
        after.append(
          h('p', null, right ? '✅ Yes — ' : '❌ Best here: ', h('b', null, toolName(j.best))),
          code(j.text, j.code, j.out),
          h('p', { class: 'w-note', html: '💡 ' + j.why }), h('p', { class: 'py-rem-hi', lang: 'hi', html: '🇮🇳 ' + j.hi }),
          trapShown ? h('div', { class: 'py-tt-trap' }, h('p', { class: 'small', html: (right ? '⚠️ Careful — a common version that goes wrong: ' : 'What your choice does here: ') + j.trap.note }), code(j.text, j.trap.code, j.trap.out)) : null,
          h('button', { class: 'btn primary', type: 'button', onclick: () => { i++; draw(); } }, i + 1 < SD.pyTextJobs.length ? 'Next →' : 'See my score'));
      }
      body.append(h('div', { class: 'muted small' }, `${i + 1} / ${SD.pyTextJobs.length} · ${score} right`),
        h('p', null, h('b', null, j.task)), h('pre', { class: 'py-lvp-code' }, j.text),
        h('p', { class: 'small' }, 'Which tool is the simplest one that does it right?'),
        h('div', { class: 'py-tt-opts' }, btns), after);
    }
    root.append(body);
    draw();
  };
})(window.SD);
