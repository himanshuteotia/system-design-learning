// 📌 Extra rule cards: a lesson with many rules gets more cards than its one Remember line.
// Each card: a question (front), then the rule, a tiny example with its real output, and Hindi (back).
// Every example was run in real Python (after SD.pyRuleExtraSetup[lesson], if any) — local 3.14 and the browser's Pyodide.
// The spaced-review state is saved under 'x:<lesson>:<id>' in py-rules, so ids must never change.
(function (SD) {
  'use strict';
  // example data shown in a fold on the back of a lesson's extra cards (only where the examples need it)
  SD.pyRuleExtraSetup = { pandas: "import pandas as pd\ndf = pd.DataFrame({\"region\": [\"North\", \"South\", \"North\"], \"amount\": [120, 450, 60]})\n" };
  SD.pyRuleExtra = [
 {
  "id": "two-conditions",
  "q": "Keep rows where <b>two</b> conditions are true — what do you write?",
  "rule": "Use <code>&amp;</code> (and) or <code>|</code> (or), and put <b>each condition in brackets</b>. <code>and</code> / <code>or</code> give a ValueError on columns.",
  "code": "big_north = df[(df[\"region\"] == \"North\") & (df[\"amount\"] > 100)]\nprint(len(big_north))",
  "hi": "<code>&amp;</code> (and) या <code>|</code> (or) लिखिए, और <b>हर condition को brackets में</b> रखिए। Columns पर <code>and</code> / <code>or</code> ValueError देते हैं।",
  "lesson": "pandas",
  "out": "1"
 },
 {
  "id": "one-or-two-columns",
  "q": "<code>df[\"amount\"]</code> or <code>df[[\"amount\"]]</code> — what is the difference?",
  "rule": "One name → a <b>Series</b> (one column). A <b>list</b> of names → a smaller <b>DataFrame</b>. Two columns always need the inner list: <code>df[[\"region\", \"amount\"]]</code>.",
  "code": "print(type(df[\"amount\"]).__name__, type(df[[\"amount\"]]).__name__)\nprint(df[[\"region\", \"amount\"]].shape)",
  "hi": "एक नाम → <b>Series</b> (एक column)। नामों की <b>list</b> → छोटा <b>DataFrame</b>। दो columns के लिए हमेशा अंदर वाली list चाहिए: <code>df[[\"region\", \"amount\"]]</code>।",
  "lesson": "pandas",
  "out": "Series DataFrame\n(3, 2)"
 },
 {
  "id": "new-column",
  "q": "How do you add a new column made from other columns?",
  "rule": "Assign with square brackets: <code>df[\"vat\"] = df[\"amount\"] * 0.05</code>. The maths runs on every row, no loop. <code>df.vat = ...</code> does <b>not</b> make a column.",
  "code": "df[\"vat\"] = (df[\"amount\"] * 0.05).round(2)\nprint(df[\"vat\"].tolist())",
  "hi": "Square brackets से assign कीजिए: <code>df[\"vat\"] = df[\"amount\"] * 0.05</code>। Maths हर row पर चलता है, loop नहीं। <code>df.vat = ...</code> column <b>नहीं</b> बनाता।",
  "lesson": "pandas",
  "out": "[6.0, 22.5, 3.0]"
 },
 {
  "id": "groupby",
  "q": "Total amount <b>per region</b> — the one line?",
  "rule": "<code>df.groupby(\"region\")[\"amount\"].sum()</code>: group BY the column with the names, then pick the column to add up. Groups come out A–Z unless <code>sort=False</code>.",
  "code": "print(df.groupby(\"region\")[\"amount\"].sum().to_dict())",
  "hi": "<code>df.groupby(\"region\")[\"amount\"].sum()</code>: नाम वाले column से group कीजिए, फिर जोड़ने वाला column चुनिए। <code>sort=False</code> के बिना groups A–Z आते हैं।",
  "lesson": "pandas",
  "out": "{'North': 180, 'South': 450}"
 },
 {
  "id": "missing-values",
  "q": "What do <code>count()</code>, <code>sum()</code> and <code>mean()</code> do with missing values (NaN)?",
  "rule": "They <b>skip</b> them. <code>len</code> counts every row. So the mean is the average of the known values only.",
  "code": "s = pd.Series([10, None, 30])\nprint(len(s), s.count(), s.sum(), s.mean())",
  "hi": "वे उन्हें <b>छोड़</b> देते हैं। <code>len</code> हर row गिनता है। इसलिए mean सिर्फ़ जानी हुई values का average है।",
  "lesson": "pandas",
  "out": "3 2 40.0 20.0"
 },
 {
  "id": "reset-index",
  "q": "After a filter the row numbers are 0, 2, 5. How do you get 0, 1, 2 again?",
  "rule": "<code>.reset_index(drop=True)</code>. A filter keeps the old index; <code>drop=True</code> throws the old numbers away instead of adding them as a column.",
  "code": "north = df[df[\"region\"] == \"North\"]\nprint(north.index.tolist(), north.reset_index(drop=True).index.tolist())",
  "hi": "<code>.reset_index(drop=True)</code>। Filter पुराना index रखता है; <code>drop=True</code> पुराने numbers फेंक देता है, उन्हें column नहीं बनाता।",
  "lesson": "pandas",
  "out": "[0, 2] [0, 1]"
 },
 {
  "id": "to-csv-index",
  "q": "<code>to_csv</code> writes an extra 0, 1, 2 column. How do you stop that?",
  "rule": "<code>df.to_csv(\"out.csv\", index=False)</code>. But <b>keep</b> the index when it holds real names — for example after <code>groupby</code> or <code>pivot_table</code>, where it is the region.",
  "code": "import io\nbuf = io.StringIO()\ndf.to_csv(buf, index=False)\nprint(buf.getvalue().splitlines()[0])",
  "hi": "<code>df.to_csv(\"out.csv\", index=False)</code>। लेकिन जब index में असली नाम हों तो उसे <b>रखिए</b> — जैसे <code>groupby</code> या <code>pivot_table</code> के बाद, जहाँ वह region है।",
  "lesson": "pandas",
  "out": "region,amount"
 },
 {
  "id": "str-methods",
  "q": "How do you use string methods like <code>strip</code> on a <b>whole column</b>?",
  "rule": "Through <code>.str</code>: <code>df[\"region\"].str.strip().str.title()</code>. A column has no <code>.strip()</code> of its own (AttributeError).",
  "code": "names = pd.Series([\" north\", \"SOUTH \"])\nprint(names.str.strip().str.title().tolist())",
  "hi": "<code>.str</code> के ज़रिए: <code>df[\"region\"].str.strip().str.title()</code>। Column का अपना <code>.strip()</code> नहीं होता (AttributeError)।",
  "lesson": "pandas",
  "out": "['North', 'South']"
 },
 {
  "id": "to-numeric",
  "q": "Amounts are text like <code>\"1,450\"</code> and <code>\"N/A\"</code>. How do you make numbers?",
  "rule": "Remove the commas, then <code>pd.to_numeric(..., errors=\"coerce\")</code>: anything that is not a number becomes NaN (missing). Careful — a broken value like <code>\"12 kg\"</code> also becomes NaN <b>without a warning</b>, so count the NaNs.",
  "code": "s = pd.Series([\"1,450\", \"N/A\", \"12 kg\"])\nn = pd.to_numeric(s.str.replace(\",\", \"\"), errors=\"coerce\")\nprint(n.tolist(), int(n.isna().sum()))",
  "hi": "Commas हटाइए, फिर <code>pd.to_numeric(..., errors=\"coerce\")</code>: जो number नहीं है वह NaN (missing) बन जाता है। ध्यान रखिए — <code>\"12 kg\"</code> जैसी टूटी value भी <b>बिना warning</b> NaN बन जाती है, इसलिए NaNs गिनिए।",
  "lesson": "pandas",
  "out": "[1450.0, nan, nan] 2"
 },
 {
  "lesson": "strings",
  "id": "format-numbers",
  "q": "Show <code>1234.5</code> as <code>1,234.50</code> in an f-string — how?",
  "rule": "Put a format after a colon: <code>f\"{x:,.2f}\"</code> = commas + 2 decimals. <code>:&gt;8</code> right-aligns in 8 spaces, <code>:%</code> shows a percent.",
  "code": "x = 1234.5\nprint(f\"{x:,.2f}\")\nprint(f\"[{42:>5}]\", f\"{0.125:.1%}\")",
  "hi": "Colon के बाद format लिखिए: <code>f\"{x:,.2f}\"</code> = commas + 2 decimals। <code>:&gt;8</code> 8 spaces में दाईं ओर रखता है, <code>:%</code> percent दिखाता है।",
  "out": "1,234.50\n[   42] 12.5%"
 },
 {
  "lesson": "strings",
  "id": "slicing",
  "q": "The last 3 characters, and everything before them — how?",
  "rule": "<code>s[-3:]</code> is the last 3; <code>s[:-4]</code> stops <b>before</b> index -4. The end of a slice is never included, and a slice never crashes.",
  "code": "s = \"report.csv\"\nprint(s[-3:], s[:-4])\nprint(s[:100])",
  "hi": "<code>s[-3:]</code> आख़िरी 3 हैं; <code>s[:-4]</code> index -4 से <b>पहले</b> रुकता है। Slice का end कभी शामिल नहीं होता, और slice कभी crash नहीं करता।",
  "out": "csv report\nreport.csv"
 },
 {
  "lesson": "strings",
  "id": "split-join",
  "q": "Text → list of words, and a list → one text: how?",
  "rule": "<code>s.split()</code> splits on any spaces; <code>s.split(\",\")</code> on commas. <code>\", \".join(words)</code> — join is called on the <b>separator</b>, and every item must be text.",
  "code": "words = \"  pens  bags lamps \".split()\nprint(words)\nprint(\", \".join(words))",
  "hi": "<code>s.split()</code> किसी भी spaces पर तोड़ता है; <code>s.split(\",\")</code> commas पर। <code>\", \".join(words)</code> — join <b>separator</b> पर call होता है, और हर item text होना चाहिए।",
  "out": "['pens', 'bags', 'lamps']\npens, bags, lamps"
 },
 {
  "lesson": "strings",
  "id": "in-find",
  "q": "Does a text contain a word, and where?",
  "rule": "<code>\"kg\" in s</code> gives True/False. <code>s.find(\"kg\")</code> gives the position, or <b>-1</b> when it is not there (<code>s.index</code> raises ValueError instead).",
  "code": "s = \"12 kg\"\nprint(\"kg\" in s, s.find(\"kg\"), s.find(\"lb\"))",
  "hi": "<code>\"kg\" in s</code> True/False देता है। <code>s.find(\"kg\")</code> position देता है, या न होने पर <b>-1</b> (<code>s.index</code> इसकी जगह ValueError देता है)।",
  "out": "True 3 -1"
 },
 {
  "lesson": "dicts",
  "id": "group-lists",
  "q": "Put items into lists by key (all orders of each customer) — how?",
  "rule": "<code>groups.setdefault(key, []).append(item)</code> — or <code>defaultdict(list)</code>. Both make the empty list the first time a key appears.",
  "code": "orders = [(\"Asha\", 120), (\"Ravi\", 80), (\"Asha\", 60)]\ngroups = {}\nfor name, amount in orders:\n    groups.setdefault(name, []).append(amount)\nprint(groups)",
  "hi": "<code>groups.setdefault(key, []).append(item)</code> — या <code>defaultdict(list)</code>। दोनों किसी key के पहली बार आने पर खाली list बनाते हैं।",
  "out": "{'Asha': [120, 60], 'Ravi': [80]}"
 },
 {
  "lesson": "dicts",
  "id": "count",
  "q": "Count how often each word appears — the dict way?",
  "rule": "<code>counts[w] = counts.get(w, 0) + 1</code>. Or <code>Counter(words)</code>, which also has <code>.most_common(n)</code>.",
  "code": "from collections import Counter\nwords = [\"north\", \"west\", \"north\"]\ncounts = {}\nfor w in words:\n    counts[w] = counts.get(w, 0) + 1\nprint(counts, Counter(words).most_common(1))",
  "hi": "<code>counts[w] = counts.get(w, 0) + 1</code>। या <code>Counter(words)</code>, जिसमें <code>.most_common(n)</code> भी है।",
  "out": "{'north': 2, 'west': 1} [('north', 2)]"
 },
 {
  "lesson": "dicts",
  "id": "merge",
  "q": "Combine two dicts, where the second one wins — how?",
  "rule": "<code>{**a, **b}</code> or <code>a | b</code> (Python 3.9+). For the same key, the <b>later</b> value wins. Neither changes <code>a</code>.",
  "code": "defaults = {\"days\": 7, \"format\": \"csv\"}\nmine = {\"days\": 30}\nprint({**defaults, **mine})\nprint(defaults | mine == {**defaults, **mine}, defaults)",
  "hi": "<code>{**a, **b}</code> या <code>a | b</code> (Python 3.9+)। एक ही key के लिए <b>बाद वाली</b> value जीतती है। दोनों में से कोई <code>a</code> को नहीं बदलता।",
  "out": "{'days': 30, 'format': 'csv'}\nTrue {'days': 7, 'format': 'csv'}"
 },
 {
  "lesson": "dicts",
  "id": "in-keys",
  "q": "<code>\"North\" in d</code> — does it look at keys or values?",
  "rule": "<b>Keys</b> only. For values use <code>x in d.values()</code>. Keys are unique: writing the same key again replaces the old value.",
  "code": "d = {\"North\": 120, \"South\": 80}\nprint(\"North\" in d, 120 in d, 120 in d.values())\nd[\"North\"] = 5\nprint(d)",
  "hi": "सिर्फ़ <b>keys</b>। Values के लिए <code>x in d.values()</code> लिखिए। Keys unique होती हैं: वही key दोबारा लिखने से पुरानी value बदल जाती है।",
  "out": "True False True\n{'North': 5, 'South': 80}"
 },
 {
  "lesson": "exceptions",
  "id": "order",
  "q": "Two <code>except</code> blocks — which one runs?",
  "rule": "Only the <b>first one that matches</b>. Put specific errors first and general ones (<code>Exception</code>) last, or the general one catches everything.",
  "code": "try:\n    int(\"12 kg\")\nexcept ValueError:\n    print(\"bad number\")\nexcept Exception:\n    print(\"something else\")",
  "hi": "सिर्फ़ <b>पहला जो match करे</b>। Specific errors पहले और general (<code>Exception</code>) आख़िर में रखिए, वरना general सब कुछ पकड़ लेगा।",
  "out": "bad number"
 },
 {
  "lesson": "exceptions",
  "id": "else-finally",
  "q": "In try/except, when does <code>else</code> run, and when <code>finally</code>?",
  "rule": "<code>else</code>: only when <b>no</b> error happened. <code>finally</code>: <b>always</b>, error or not — use it to clean up.",
  "code": "for text in [\"7\", \"x\"]:\n    try:\n        n = int(text)\n    except ValueError:\n        print(text, \"-> error\")\n    else:\n        print(text, \"-> ok\", n)\n    finally:\n        print(\"done\", text)",
  "hi": "<code>else</code>: सिर्फ़ तब जब <b>कोई</b> error नहीं हुआ। <code>finally</code>: <b>हमेशा</b>, error हो या न हो — cleanup के लिए इस्तेमाल कीजिए।",
  "out": "7 -> ok 7\ndone 7\nx -> error\ndone x"
 },
 {
  "lesson": "exceptions",
  "id": "raise-clear",
  "q": "Your function gets bad input. What should it do?",
  "rule": "<code>raise ValueError(f\"bad amount: {x!r}\")</code> — the right error type, with the bad value in the message. Do not return <code>None</code> or print and go on.",
  "code": "def to_amount(text):\n    try:\n        return float(text)\n    except ValueError:\n        raise ValueError(f\"bad amount: {text!r}\") from None\n\ntry:\n    to_amount(\"12 kg\")\nexcept ValueError as e:\n    print(e)",
  "hi": "<code>raise ValueError(f\"bad amount: {x!r}\")</code> — सही error type, message में ग़लत value के साथ। <code>None</code> return मत कीजिए, न print करके आगे बढ़िए।",
  "out": "bad amount: '12 kg'"
 },
 {
  "lesson": "exceptions",
  "id": "as-e",
  "q": "How do you see the error’s message and its type?",
  "rule": "<code>except ValueError as e:</code> — <code>str(e)</code> (or <code>print(e)</code>) is the message, <code>type(e).__name__</code> is the type.",
  "code": "try:\n    {\"a\": 1}[\"b\"]\nexcept KeyError as e:\n    print(type(e).__name__, e)",
  "hi": "<code>except ValueError as e:</code> — <code>str(e)</code> (या <code>print(e)</code>) message है, <code>type(e).__name__</code> type है।",
  "out": "KeyError 'b'"
 },
 {
  "lesson": "datetime",
  "id": "p-and-f",
  "q": "<code>strptime</code> or <code>strftime</code> — which one reads text, which one writes it?",
  "rule": "<code>strp</code>time = <b>p</b>arse: text → datetime. <code>strf</code>time = <b>f</b>ormat: datetime → text. Both use the same codes (<code>%Y %m %d</code>).",
  "code": "from datetime import datetime\nd = datetime.strptime(\"05/03/2026\", \"%d/%m/%Y\")\nprint(d.date(), d.strftime(\"%d %b %Y\"))",
  "hi": "<code>strp</code>time = <b>p</b>arse: text → datetime। <code>strf</code>time = <b>f</b>ormat: datetime → text। दोनों एक ही codes (<code>%Y %m %d</code>) इस्तेमाल करते हैं।",
  "out": "2026-03-05 05 Mar 2026"
 },
 {
  "lesson": "datetime",
  "id": "days-between",
  "q": "How many days between two dates?",
  "rule": "Subtract them: <code>d2 - d1</code> gives a <b>timedelta</b>; <code>.days</code> is the number. Add days with <code>d + timedelta(days=30)</code>.",
  "code": "from datetime import date, timedelta\nd1, d2 = date(2026, 2, 20), date(2026, 3, 5)\nprint((d2 - d1).days, d1 + timedelta(days=30))",
  "hi": "घटाइए: <code>d2 - d1</code> एक <b>timedelta</b> देता है; <code>.days</code> number है। <code>d + timedelta(days=30)</code> से दिन जोड़िए।",
  "out": "13 2026-03-22"
 },
 {
  "lesson": "datetime",
  "id": "day-first",
  "q": "<code>02/03/2026</code> — is it 2 March or 3 February?",
  "rule": "Python only knows from <b>your format</b>: <code>%d/%m/%Y</code> (day first, India/UK) or <code>%m/%d/%Y</code> (US). Write dates as ISO <code>2026-03-02</code> to avoid the question.",
  "code": "from datetime import datetime\ns = \"02/03/2026\"\nprint(datetime.strptime(s, \"%d/%m/%Y\").date())\nprint(datetime.strptime(s, \"%m/%d/%Y\").date())",
  "hi": "Python सिर्फ़ <b>आपके format</b> से जानता है: <code>%d/%m/%Y</code> (पहले दिन, India/UK) या <code>%m/%d/%Y</code> (US)। सवाल से बचने के लिए dates ISO <code>2026-03-02</code> में लिखिए।",
  "out": "2026-03-02\n2026-02-03"
 },
 {
  "lesson": "datetime",
  "id": "weekday",
  "q": "Which day of the week is a date?",
  "rule": "<code>d.weekday()</code> gives a number: <b>Monday = 0</b> … Sunday = 6. <code>d.strftime(\"%A\")</code> gives the name.",
  "code": "from datetime import date\nd = date(2026, 3, 7)\nprint(d.weekday(), d.strftime(\"%A\"), d.weekday() >= 5)",
  "hi": "<code>d.weekday()</code> number देता है: <b>Monday = 0</b> … Sunday = 6। <code>d.strftime(\"%A\")</code> नाम देता है।",
  "out": "5 Saturday True"
 },
 {
  "lesson": "lists",
  "id": "copy",
  "q": "<code>b = a</code> — is <code>b</code> a copy of the list?",
  "rule": "<b>No</b>: both names point to the <b>same</b> list, so a change through one shows in the other. Copy with <code>a.copy()</code> or <code>a[:]</code>.",
  "code": "a = [1, 2]\nb = a\nc = a.copy()\nb.append(3)\nprint(a, c)",
  "hi": "<b>नहीं</b>: दोनों नाम <b>एक ही</b> list की ओर इशारा करते हैं, इसलिए एक से किया बदलाव दूसरे में भी दिखता है। Copy के लिए <code>a.copy()</code> या <code>a[:]</code>।",
  "out": "[1, 2, 3] [1, 2]"
 },
 {
  "lesson": "lists",
  "id": "append-extend",
  "q": "<code>append</code> or <code>extend</code> — which one adds <b>each</b> item of another list?",
  "rule": "<code>extend</code> adds each item. <code>append</code> adds <b>one</b> item — a whole list becomes one item inside your list.",
  "code": "a = [1, 2]\na.append([3, 4])\nb = [1, 2]\nb.extend([3, 4])\nprint(a, b)",
  "hi": "<code>extend</code> हर item जोड़ता है। <code>append</code> <b>एक</b> item जोड़ता है — पूरी list आपकी list के अंदर एक item बन जाती है।",
  "out": "[1, 2, [3, 4]] [1, 2, 3, 4]"
 },
 {
  "lesson": "lists",
  "id": "remove-pop",
  "q": "<code>remove</code>, <code>pop</code> or <code>del</code> — which removes by value, which by position?",
  "rule": "<code>remove(x)</code>: by <b>value</b> (the first match; ValueError if missing). <code>pop(i)</code>: by <b>position</b> and gives the item back (<code>pop()</code> = the last). <code>del a[i]</code>: by position, gives nothing back.",
  "code": "a = [\"pens\", \"bags\", \"pens\", \"lamps\"]\na.remove(\"pens\")\nlast = a.pop()\nprint(a, last)",
  "hi": "<code>remove(x)</code>: <b>value</b> से (पहला match; न मिले तो ValueError)। <code>pop(i)</code>: <b>position</b> से और item वापस देता है (<code>pop()</code> = आख़िरी)। <code>del a[i]</code>: position से, कुछ वापस नहीं देता।",
  "out": "['bags', 'pens'] lamps"
 },
 {
  "lesson": "lists",
  "id": "sort-key",
  "q": "Sort rows (tuples or dicts) by one field, biggest first — how?",
  "rule": "<code>sorted(rows, key=lambda r: r[1], reverse=True)</code>. <code>key</code> says <b>what to compare</b>; <code>reverse=True</code> gives biggest first.",
  "code": "rows = [(\"Asha\", 120), (\"Ravi\", 450), (\"Meena\", 60)]\ntop = sorted(rows, key=lambda r: r[1], reverse=True)\nprint([name for name, _ in top])",
  "hi": "<code>sorted(rows, key=lambda r: r[1], reverse=True)</code>। <code>key</code> बताता है <b>किसकी तुलना करनी है</b>; <code>reverse=True</code> सबसे बड़ा पहले देता है।",
  "out": "['Ravi', 'Asha', 'Meena']"
 },
 {
  "lesson": "functions",
  "id": "mutable-default",
  "q": "<code>def add(item, items=[])</code> — what goes wrong?",
  "rule": "The default list is made <b>once</b> and shared by every call, so items pile up. Use <code>items=None</code>, then <code>if items is None: items = []</code>.",
  "code": "def add(item, items=[]):\n    items.append(item)\n    return items\n\nprint(add(\"a\"), add(\"b\"))",
  "hi": "Default list <b>एक बार</b> बनती है और हर call में share होती है, इसलिए items जमा होते जाते हैं। <code>items=None</code> लिखिए, फिर <code>if items is None: items = []</code>।",
  "out": "['a', 'b'] ['a', 'b']"
 },
 {
  "lesson": "functions",
  "id": "return-two",
  "q": "How does a function give back <b>two</b> values?",
  "rule": "<code>return total, count</code> returns one <b>tuple</b>. Unpack it when you call: <code>t, n = stats(...)</code>.",
  "code": "def stats(nums):\n    return sum(nums), len(nums)\n\nresult = stats([4, 6])\ntotal, count = stats([4, 6])\nprint(result, total / count)",
  "hi": "<code>return total, count</code> एक <b>tuple</b> लौटाता है। Call करते समय उसे खोलिए: <code>t, n = stats(...)</code>।",
  "out": "(10, 2) 5.0"
 },
 {
  "lesson": "functions",
  "id": "print-vs-return",
  "q": "A function <b>prints</b> the total. What does <code>x = f()</code> store?",
  "rule": "<code>None</code>. Printing only shows text; <code>return</code> gives the value back to the caller. Return values, print at the edge of the program.",
  "code": "def show_total(a, b):\n    print(\"total:\", a + b)\n\nx = show_total(2, 3)\nprint(x)",
  "hi": "<code>None</code>। Print सिर्फ़ text दिखाता है; <code>return</code> value को call करने वाले को लौटाता है। Values return कीजिए, print program के किनारे पर।",
  "out": "total: 5\nNone"
 },
 {
  "lesson": "functions",
  "id": "keyword-args",
  "q": "<code>price(100, 0.05, True)</code> is hard to read. What helps?",
  "rule": "Call with names: <code>price(100, rate=0.05, rounded=True)</code> — order no longer matters and the call explains itself. Named ones come <b>after</b> positional ones.",
  "code": "def price(amount, rate=0.0, rounded=False):\n    total = amount * (1 + rate)\n    return round(total) if rounded else total\n\nprint(price(100, rounded=True, rate=0.055))",
  "hi": "नाम के साथ call कीजिए: <code>price(100, rate=0.05, rounded=True)</code> — order मायने नहीं रखता और call ख़ुद समझाता है। नाम वाले arguments positional वालों के <b>बाद</b> आते हैं।",
  "out": "106"
 },
 {
  "lesson": "classes",
  "id": "init",
  "q": "When does <code>__init__</code> run, and what should it return?",
  "rule": "It runs <b>by itself</b> when you create the object: <code>Account(\"Asha\")</code>. It sets up <code>self.…</code> and returns nothing (<code>None</code>).",
  "code": "class Account:\n    def __init__(self, owner):\n        print(\"creating\", owner)\n        self.owner = owner\n        self.balance = 0\n\na = Account(\"Asha\")\nprint(a.owner, a.balance)",
  "hi": "Object बनाते ही यह <b>अपने आप</b> चलता है: <code>Account(\"Asha\")</code>। यह <code>self.…</code> set करता है और कुछ return नहीं करता (<code>None</code>)।",
  "out": "creating Asha\nAsha 0"
 },
 {
  "lesson": "classes",
  "id": "forgot-self",
  "q": "<code>TypeError: … takes 0 positional arguments but 1 was given</code> on a method. Why?",
  "rule": "The method has no <code>self</code>. Python always passes the object as the first argument: <code>def total(self):</code>.",
  "code": "class Cart:\n    def total():\n        return 0\n\ntry:\n    Cart().total()\nexcept TypeError as e:\n    print(e)",
  "hi": "Method में <code>self</code> नहीं है। Python हमेशा object को पहले argument के रूप में भेजता है: <code>def total(self):</code>।",
  "out": "Cart.total() takes 0 positional arguments but 1 was given"
 },
 {
  "lesson": "classes",
  "id": "shared-list",
  "q": "<code>items = []</code> in the class body — what happens with two objects?",
  "rule": "It is <b>shared</b> by every object: adding through one shows in all. Make per-object data in <code>__init__</code>: <code>self.items = []</code>.",
  "code": "class Cart:\n    items = []\n\na, b = Cart(), Cart()\na.items.append(\"pen\")\nprint(b.items)",
  "hi": "यह हर object में <b>shared</b> है: एक से जोड़ा तो सबमें दिखता है। हर object का अपना data <code>__init__</code> में बनाइए: <code>self.items = []</code>।",
  "out": "['pen']"
 },
 {
  "lesson": "classes",
  "id": "repr",
  "q": "<code>print(obj)</code> shows <code>&lt;Account object at 0x…&gt;</code>. How do you make it readable?",
  "rule": "Add <code>__repr__</code> (for developers, also used in lists) or <code>__str__</code> (for <code>print</code>). If only <code>__repr__</code> exists, <code>print</code> uses it too.",
  "code": "class Account:\n    def __init__(self, owner, balance):\n        self.owner, self.balance = owner, balance\n    def __repr__(self):\n        return f\"Account({self.owner!r}, {self.balance})\"\n\na = Account(\"Asha\", 50)\nprint(a, [a])",
  "hi": "<code>__repr__</code> जोड़िए (developers के लिए, lists में भी दिखता है) या <code>__str__</code> (<code>print</code> के लिए)। अगर सिर्फ़ <code>__repr__</code> है तो <code>print</code> भी उसी को इस्तेमाल करता है।",
  "out": "Account('Asha', 50) [Account('Asha', 50)]"
 },
 {
  "lesson": "files",
  "id": "with-closes",
  "q": "Why <code>with open(...) as f:</code> and not just <code>f = open(...)</code>?",
  "rule": "<code>with</code> <b>closes the file for you</b> when the block ends — even after an error. An unclosed file may not save everything.",
  "code": "with open(\"_card_demo.txt\", \"w\", encoding=\"utf-8\") as f:\n    f.write(\"hello\\n\")\n    print(\"inside:\", f.closed)\nprint(\"after:\", f.closed)",
  "hi": "<code>with</code> block ख़त्म होने पर <b>file आपके लिए बंद कर देता है</b> — error के बाद भी। बंद न की गई file शायद सब कुछ save न करे।",
  "out": "inside: False\nafter: True"
 },
 {
  "lesson": "files",
  "id": "pathlib",
  "q": "Build the path <code>reports/2026/sales.csv</code> safely — how?",
  "rule": "<code>Path(\"reports\") / \"2026\" / \"sales.csv\"</code> — the <code>/</code> joins parts on every system. Then <code>.name</code>, <code>.stem</code>, <code>.suffix</code>, <code>.parent</code>, <code>.exists()</code>.",
  "code": "from pathlib import Path\np = Path(\"reports\") / \"2026\" / \"sales.csv\"\nprint(p.as_posix(), p.stem, p.suffix, p.parent.name)",
  "hi": "<code>Path(\"reports\") / \"2026\" / \"sales.csv\"</code> — <code>/</code> हर system पर हिस्से जोड़ता है। फिर <code>.name</code>, <code>.stem</code>, <code>.suffix</code>, <code>.parent</code>, <code>.exists()</code>।",
  "out": "reports/2026/sales.csv sales .csv 2026"
 },
 {
  "lesson": "files",
  "id": "lines",
  "q": "Looping over a file gives lines — what is at the end of each one?",
  "rule": "A <code>\"\\n\"</code> (new line). Use <code>line.rstrip(\"\\n\")</code> or <code>.strip()</code>. Or read all at once with <code>text.splitlines()</code>, which drops them.",
  "code": "from pathlib import Path\nPath(\"_card_demo.txt\").write_text(\"north\\nsouth\\n\", encoding=\"utf-8\")\nwith open(\"_card_demo.txt\", encoding=\"utf-8\") as f:\n    print([line for line in f])\nprint(Path(\"_card_demo.txt\").read_text(encoding=\"utf-8\").splitlines())",
  "hi": "एक <code>\"\\n\"</code> (नई line)। <code>line.rstrip(\"\\n\")</code> या <code>.strip()</code> इस्तेमाल कीजिए। या एक साथ पढ़कर <code>text.splitlines()</code>, जो उन्हें हटा देता है।",
  "out": "['north\\n', 'south\\n']\n['north', 'south']"
 },
 {
  "lesson": "files",
  "id": "json-keys",
  "q": "You save <code>{1: \"a\"}</code> as JSON and load it back. What do you get?",
  "rule": "<code>{\"1\": \"a\"}</code> — JSON keys are <b>always text</b>. Tuples come back as lists too. Convert back yourself if you need numbers.",
  "code": "import json\ntext = json.dumps({1: \"a\", \"t\": (1, 2)})\nback = json.loads(text)\nprint(text)\nprint(back, back == {1: \"a\", \"t\": (1, 2)})",
  "hi": "<code>{\"1\": \"a\"}</code> — JSON keys <b>हमेशा text</b> होती हैं। Tuples भी lists बनकर लौटते हैं। Numbers चाहिए तो ख़ुद वापस बदलिए।",
  "out": "{\"1\": \"a\", \"t\": [1, 2]}\n{'1': 'a', 't': [1, 2]} False"
 },
 {
  "lesson": "regex",
  "id": "greedy",
  "q": "<code>.*</code> took far too much text. How do you take as <b>little</b> as possible?",
  "rule": "Add <code>?</code>: <code>.*?</code> is <b>lazy</b> (shortest match). <code>.*</code> is <b>greedy</b> — it runs to the <b>last</b> possible end.",
  "code": "import re\ntext = \"<b>Asha</b> and <b>Ravi</b>\"\nprint(re.findall(r\"<b>(.*)</b>\", text))\nprint(re.findall(r\"<b>(.*?)</b>\", text))",
  "hi": "<code>?</code> जोड़िए: <code>.*?</code> <b>lazy</b> है (सबसे छोटा match)। <code>.*</code> <b>greedy</b> है — वह <b>आख़िरी</b> संभव end तक जाता है।",
  "out": "['Asha</b> and <b>Ravi']\n['Asha', 'Ravi']"
 },
 {
  "lesson": "regex",
  "id": "check-none",
  "q": "<code>re.search(...).group()</code> crashed with <code>AttributeError</code>. Why?",
  "rule": "No match → <code>re.search</code> returns <b>None</b>, and None has no <code>.group()</code>. Check first: <code>if m:</code> … or use the walrus: <code>if (m := re.search(...)):</code>.",
  "code": "import re\nfor text in [\"Order INV-2041\", \"no number here\"]:\n    m = re.search(r\"INV-(\\d+)\", text)\n    print(m.group(1) if m else \"not found\")",
  "hi": "Match नहीं → <code>re.search</code> <b>None</b> लौटाता है, और None का <code>.group()</code> नहीं होता। पहले जाँचिए: <code>if m:</code> … या walrus: <code>if (m := re.search(...)):</code>।",
  "out": "2041\nnot found"
 },
 {
  "lesson": "regex",
  "id": "findall-groups",
  "q": "<code>re.findall</code> with brackets in the pattern — what comes back?",
  "rule": "With <b>one</b> group: a list of that group only. With <b>two or more</b>: a list of <b>tuples</b>. Use <code>(?:...)</code> for brackets that should not be a group.",
  "code": "import re\ntext = \"INV-12 Asha, INV-40 Ravi\"\nprint(re.findall(r\"INV-(\\d+)\", text))\nprint(re.findall(r\"INV-(\\d+) (\\w+)\", text))",
  "hi": "<b>एक</b> group के साथ: सिर्फ़ उस group की list। <b>दो या ज़्यादा</b> के साथ: <b>tuples</b> की list। जो brackets group नहीं होने चाहिए उनके लिए <code>(?:...)</code> लिखिए।",
  "out": "['12', '40']\n[('12', 'Asha'), ('40', 'Ravi')]"
 },
 {
  "lesson": "regex",
  "id": "sub-backref",
  "q": "Turn <code>05/03/2026</code> into <code>2026-03-05</code> with one <code>re.sub</code> — how?",
  "rule": "Capture the parts with groups, then refer to them in the replacement: <code>\\1</code>, <code>\\2</code>, <code>\\3</code> (in a raw string).",
  "code": "import re\ntext = \"due 05/03/2026, paid 12/03/2026\"\nprint(re.sub(r\"(\\d{2})/(\\d{2})/(\\d{4})\", r\"\\3-\\2-\\1\", text))",
  "hi": "Groups से हिस्से पकड़िए, फिर replacement में उन्हें लिखिए: <code>\\1</code>, <code>\\2</code>, <code>\\3</code> (raw string में)।",
  "out": "due 2026-03-05, paid 2026-03-12"
 },
 {
  "lesson": "regex",
  "id": "ignorecase",
  "q": "Match <code>\"Invoice\"</code>, <code>\"INVOICE\"</code> and <code>\"invoice\"</code> with one pattern — how?",
  "rule": "Pass <code>flags=re.IGNORECASE</code> (short: <code>re.I</code>). Do not write every spelling by hand.",
  "code": "import re\ntext = \"Invoice 1, INVOICE 2, invoice 3\"\nprint(len(re.findall(r\"invoice\", text)), len(re.findall(r\"invoice\", text, flags=re.I)))",
  "hi": "<code>flags=re.IGNORECASE</code> (छोटा: <code>re.I</code>) दीजिए। हर spelling हाथ से मत लिखिए।",
  "out": "1 3"
 },
 {
  "id": "gen-lazy",
  "q": "You call <code>g = gen()</code>. Does the body of <code>gen</code> run now?",
  "rule": "<b>No.</b> Calling only makes the generator. The body starts at the first <code>next()</code> and pauses at every <code>yield</code>.",
  "code": "def gen():\n    print(\"start\")\n    yield 1\n\ng = gen()\nprint(\"made\")\nprint(next(g))",
  "hi": "<b>नहीं।</b> Call करने से सिर्फ़ generator बनता है। Body पहले <code>next()</code> पर शुरू होती है और हर <code>yield</code> पर रुकती है।",
  "lesson": "generators",
  "out": "made\nstart\n1"
 },
 {
  "id": "gen-used-up",
  "q": "You loop over the <b>same</b> generator twice. What does the second loop get?",
  "rule": "<b>Nothing</b> — a generator is used up after one pass. Call the function again for a new one, or make a <code>list</code> if you need the values twice.",
  "code": "g = (x * 2 for x in [1, 2])\nprint(list(g), list(g))",
  "hi": "<b>कुछ नहीं</b> — एक बार चलने के बाद generator ख़त्म हो जाता है। नया चाहिए तो function फिर call कीजिए, या दो बार चाहिए तो <code>list</code> बना लीजिए।",
  "lesson": "generators",
  "out": "[2, 4] []"
 },
 {
  "id": "next-default",
  "q": "How do you ask for the next value <b>without</b> a StopIteration error when nothing is left?",
  "rule": "Give <code>next</code> a default: <code>next(g, None)</code>. It returns the default instead of raising.",
  "code": "g = iter([])\nprint(next(g, \"none\"))",
  "hi": "<code>next</code> को default दीजिए: <code>next(g, None)</code>। Error की जगह default लौटता है।",
  "lesson": "generators",
  "out": "none"
 },
 {
  "id": "gen-in-call",
  "q": "Add up the squares of a million numbers — without building a list?",
  "rule": "Put a generator expression straight into the call: <code>sum(x * x for x in ...)</code>. Round brackets (or none), not <code>[ ]</code>.",
  "code": "print(sum(x * x for x in range(1_000_001)))",
  "hi": "Generator expression सीधे call में डालिए: <code>sum(x * x for x in ...)</code>। Round brackets (या कोई नहीं), <code>[ ]</code> नहीं।",
  "lesson": "generators",
  "out": "333333833333500000"
 },
 {
  "id": "deco-at-def",
  "q": "When does the decorator function itself run?",
  "rule": "<b>Once</b>, when Python reaches the <code>def</code> — not at every call. Only the <b>wrapper</b> runs at every call.",
  "code": "def deco(func):\n    print(\"decorating\")\n    return func\n\n@deco\ndef f():\n    print(\"f runs\")\n\nprint(\"ready\")",
  "hi": "<b>एक बार</b>, जब Python <code>def</code> पर पहुँचता है — हर call पर नहीं। हर call पर सिर्फ़ <b>wrapper</b> चलता है।",
  "lesson": "decorators",
  "out": "decorating\nready"
 },
 {
  "id": "wrapper-return",
  "q": "After decorating, your function returns <code>None</code>. What did you forget?",
  "rule": "<code>return</code> in the wrapper: <code>return func(*args, **kwargs)</code>. Just calling <code>func(...)</code> throws the result away.",
  "code": "def bad(func):\n    def wrapper(*args, **kwargs):\n        func(*args, **kwargs)          # result lost\n    return wrapper\n\ndef good(func):\n    def wrapper(*args, **kwargs):\n        return func(*args, **kwargs)\n    return wrapper\n\nprint(bad(len)(\"abc\"), good(len)(\"abc\"))",
  "hi": "Wrapper में <code>return</code>: <code>return func(*args, **kwargs)</code>। सिर्फ़ <code>func(...)</code> call करने से result फेंक दिया जाता है।",
  "lesson": "decorators",
  "out": "None 3"
 },
 {
  "id": "no-wraps-name",
  "q": "Without <code>@wraps</code>, what is the decorated function’s <code>__name__</code>?",
  "rule": "<code>\"wrapper\"</code> — so logs and tracebacks show the wrong name. <code>@functools.wraps(func)</code> copies the real name and docstring.",
  "code": "import functools\n\ndef plain(func):\n    def wrapper(): return func()\n    return wrapper\n\ndef nice(func):\n    @functools.wraps(func)\n    def wrapper(): return func()\n    return wrapper\n\n@plain\ndef report(): pass\n\n@nice\ndef invoice(): pass\n\nprint(report.__name__, invoice.__name__)",
  "hi": "<code>\"wrapper\"</code> — इसलिए logs और tracebacks ग़लत नाम दिखाते हैं। <code>@functools.wraps(func)</code> असली नाम और docstring copy करता है।",
  "lesson": "decorators",
  "out": "wrapper invoice"
 },
 {
  "id": "deco-options",
  "q": "A decorator with options, like <code>@retry(times=3)</code> — how many function levels?",
  "rule": "<b>Three</b>: <code>retry(times)</code> returns the decorator, the decorator returns the wrapper. <code>@retry(3)</code> calls <code>retry(3)</code> first.",
  "code": "def repeat(n):\n    def deco(func):\n        def wrapper(*args):\n            for _ in range(n):\n                func(*args)\n        return wrapper\n    return deco\n\n@repeat(2)\ndef hello(name):\n    print(\"hi\", name)\n\nhello(\"Asha\")",
  "hi": "<b>तीन</b>: <code>retry(times)</code> decorator लौटाता है, decorator wrapper लौटाता है। <code>@retry(3)</code> पहले <code>retry(3)</code> call करता है।",
  "lesson": "decorators",
  "out": "hi Asha\nhi Asha"
 },
 {
  "id": "exit-on-error",
  "q": "An error happens inside <code>with open(...) as f:</code>. Is the file still closed?",
  "rule": "<b>Yes.</b> <code>__exit__</code> runs on errors too, then the error goes on (unless <code>__exit__</code> returns True).",
  "code": "try:\n    with open(\"cm.txt\", \"w\") as f:\n        raise ValueError(\"bad row\")\nexcept ValueError:\n    print(\"closed:\", f.closed)",
  "hi": "<b>हाँ।</b> Error होने पर भी <code>__exit__</code> चलता है, फिर error आगे जाता है (जब तक <code>__exit__</code> True न लौटाए)।",
  "lesson": "context-managers",
  "out": "closed: True"
 },
 {
  "id": "suppress-skips",
  "q": "<code>with suppress(FileNotFoundError):</code> — what is skipped when the error happens?",
  "rule": "The <b>rest of the block</b> after the error. The error is swallowed, and the code <b>after</b> the <code>with</code> goes on.",
  "code": "from contextlib import suppress\n\nwith suppress(FileNotFoundError):\n    open(\"missing_file.txt\")\n    print(\"A\")\nprint(\"B\")",
  "hi": "Error के बाद का <b>बाक़ी block</b>। Error निगल लिया जाता है, और <code>with</code> के <b>बाद</b> का code चलता रहता है।",
  "lesson": "context-managers",
  "out": "B"
 },
 {
  "id": "yield-finally",
  "q": "In a <code>@contextmanager</code>, how do you make the clean-up run even after an error?",
  "rule": "Put the <code>yield</code> inside <code>try:</code> … <code>finally:</code>. Without it, an error in the block skips your clean-up.",
  "code": "from contextlib import contextmanager\n\n@contextmanager\ndef step(name):\n    print(\"start\", name)\n    try:\n        yield\n    finally:\n        print(\"end\", name)\n\ntry:\n    with step(\"import\"):\n        1 / 0\nexcept ZeroDivisionError:\n    print(\"error passed on\")",
  "hi": "<code>yield</code> को <code>try:</code> … <code>finally:</code> के अंदर रखिए। इसके बिना, block में error आने पर clean-up छूट जाता है।",
  "lesson": "context-managers",
  "out": "start import\nend import\nerror passed on"
 },
 {
  "id": "two-in-one",
  "q": "How do you open <b>two</b> files in one <code>with</code>?",
  "rule": "Separate them with a comma: <code>with open(a) as f, open(b, \"w\") as g:</code>. Both are closed at the end, even after an error.",
  "code": "with open(\"in.txt\", \"w\") as f:\n    f.write(\"pen,3\\ncup,5\\n\")\n\nwith open(\"in.txt\") as src, open(\"out.txt\", \"w\") as dst:\n    for line in src:\n        dst.write(line.upper())\n\nprint(src.closed, dst.closed, open(\"out.txt\").read().split())",
  "hi": "Comma से अलग कीजिए: <code>with open(a) as f, open(b, \"w\") as g:</code>। आख़िर में दोनों बंद होते हैं, error के बाद भी।",
  "lesson": "context-managers",
  "out": "True True ['PEN,3', 'CUP,5']"
 },
 {
  "id": "enumerate",
  "q": "You need the <b>position</b> and the item in a loop. What do you write?",
  "rule": "<code>for n, item in enumerate(items, start=1):</code> — no <code>range(len(...))</code> and no counter of your own.",
  "code": "items = [\"pen\", \"cup\"]\nfor n, item in enumerate(items, start=1):\n    print(n, item)",
  "hi": "<code>for n, item in enumerate(items, start=1):</code> — न <code>range(len(...))</code>, न अपना counter।",
  "lesson": "loops",
  "out": "1 pen\n2 cup"
 },
 {
  "id": "zip-shortest",
  "q": "You walk two lists together with <code>zip</code>, and one is shorter. What happens?",
  "rule": "<code>zip</code> stops at the <b>shortest</b> list — the extra items are silently dropped. Check the lengths if every item matters.",
  "code": "names = [\"Asha\", \"Ben\", \"Chen\"]\nscores = [90, 75]\nprint(list(zip(names, scores)))",
  "hi": "<code>zip</code> <b>सबसे छोटी</b> list पर रुक जाता है — बाक़ी items चुपचाप छूट जाते हैं। हर item ज़रूरी हो तो lengths जाँचिए।",
  "lesson": "loops",
  "out": "[('Asha', 90), ('Ben', 75)]"
 },
 {
  "id": "no-remove-in-loop",
  "q": "Can you remove items from a list <b>while</b> you loop over it?",
  "rule": "<b>Don’t</b> — the loop skips the item after each removal. Build a new list instead (a comprehension), or loop over a copy: <code>for n in nums[:]</code>.",
  "code": "nums = [1, 2, 2, 3]\nfor n in nums:\n    if n == 2:\n        nums.remove(n)\nprint(nums)                          # one 2 is left!\nprint([n for n in [1, 2, 2, 3] if n != 2])",
  "hi": "<b>मत कीजिए</b> — हर remove के बाद loop अगला item छोड़ देता है। नई list बनाइए (comprehension), या copy पर loop कीजिए: <code>for n in nums[:]</code>।",
  "lesson": "loops",
  "out": "[1, 2, 3]\n[1, 3]"
 },
 {
  "id": "for-else",
  "q": "<code>for … else:</code> — when does the <code>else</code> part run?",
  "rule": "Only when the loop ends <b>without</b> <code>break</code>. Read it as “if not found”.",
  "code": "for name in [\"Asha\", \"Ben\"]:\n    if name == \"Zoe\":\n        print(\"found\")\n        break\nelse:\n    print(\"Zoe not found\")",
  "hi": "सिर्फ़ तब जब loop <b>बिना</b> <code>break</code> के ख़त्म हो। इसे “अगर नहीं मिला” की तरह पढ़िए।",
  "lesson": "loops",
  "out": "Zoe not found"
 },
 {
  "id": "dedupe-keep-order",
  "q": "Remove duplicates from a list but <b>keep the order</b>?",
  "rule": "<code>list(dict.fromkeys(items))</code>. A <code>set()</code> also removes duplicates, but it does not keep the order.",
  "code": "items = [\"b\", \"a\", \"b\", \"c\", \"a\"]\nprint(list(dict.fromkeys(items)))",
  "hi": "<code>list(dict.fromkeys(items))</code>। <code>set()</code> भी duplicates हटाता है, पर क्रम नहीं रखता।",
  "lesson": "sets",
  "out": "['b', 'a', 'c']"
 },
 {
  "id": "set-operators",
  "q": "Two sets: in both? in either? only in the first?",
  "rule": "<code>a &amp; b</code> = in both · <code>a | b</code> = in either · <code>a - b</code> = only in a · <code>a ^ b</code> = in one but not both.",
  "code": "a = {1, 2, 3}\nb = {2, 3, 4}\nprint(sorted(a & b), sorted(a | b), sorted(a - b), sorted(a ^ b))",
  "hi": "<code>a &amp; b</code> = दोनों में · <code>a | b</code> = किसी में भी · <code>a - b</code> = सिर्फ़ a में · <code>a ^ b</code> = एक में, दोनों में नहीं।",
  "lesson": "sets",
  "out": "[2, 3] [1, 2, 3, 4] [1] [1, 4]"
 },
 {
  "id": "set-for-lookup",
  "q": "You check 10,000 sign-ups against 50,000 banned emails. What should hold the banned emails?",
  "rule": "A <b>set</b>. <code>x in a_set</code> is instant; <code>x in a_list</code> walks the whole list each time. Convert once: <code>banned = set(banned_list)</code>.",
  "code": "banned = set([\"spam@x.com\", \"bot@y.com\"])\nsignups = [\"asha@z.com\", \"bot@y.com\"]\nprint([e for e in signups if e in banned])",
  "hi": "<b>Set</b>। <code>x in a_set</code> तुरंत होता है; <code>x in a_list</code> हर बार पूरी list देखता है। एक बार बदलिए: <code>banned = set(banned_list)</code>।",
  "lesson": "sets",
  "out": "['bot@y.com']"
 },
 {
  "id": "unhashable",
  "q": "Can a list go inside a set (or be a dict key)?",
  "rule": "<b>No</b> — TypeError: unhashable type. Only values that never change can: use a <b>tuple</b> instead.",
  "code": "try:\n    s = {[1, 2]}\nexcept TypeError:\n    print(\"TypeError: a list cannot go in a set\")\nprint({(1, 2)})                      # a tuple can",
  "hi": "<b>नहीं</b> — TypeError: unhashable type। सिर्फ़ न बदलने वाली values जा सकती हैं: इसकी जगह <b>tuple</b> लीजिए।",
  "lesson": "sets",
  "out": "TypeError: a list cannot go in a set\n{(1, 2)}"
 },
 {
  "id": "dict-comp",
  "q": "Make a new dict from an old one in one line?",
  "rule": "Curly brackets with <code>key: value</code>: <code>{k: v * 2 for k, v in prices.items()}</code>.",
  "code": "prices = {\"pen\": 1.5, \"cup\": 4}\nprint({k: v * 2 for k, v in prices.items()})",
  "hi": "Curly brackets में <code>key: value</code>: <code>{k: v * 2 for k, v in prices.items()}</code>।",
  "lesson": "comprehensions",
  "out": "{'pen': 3.0, 'cup': 8}"
 },
 {
  "id": "if-position",
  "q": "Where does the <code>if</code> go: to <b>skip</b> items, or to <b>choose</b> a value?",
  "rule": "Skip items: <code>if</code> at the <b>end</b>. Choose a value: <code>a if cond else b</code> at the <b>front</b>.",
  "code": "nums = [3, -1, 2]\nprint([n for n in nums if n > 0])          # skip\nprint([n if n > 0 else 0 for n in nums])   # choose",
  "hi": "Items छोड़ने हैं: <code>if</code> <b>आख़िर</b> में। Value चुननी है: <code>a if cond else b</code> <b>आगे</b>।",
  "lesson": "comprehensions",
  "out": "[3, 2]\n[3, 0, 2]"
 },
 {
  "id": "set-comp",
  "q": "You want only the <b>unique</b> values, made in one line?",
  "rule": "A set comprehension: <code>{w.lower() for w in words}</code> — curly brackets, no <code>key:</code>.",
  "code": "words = [\"Pen\", \"pen\", \"Cup\"]\nprint(sorted({w.lower() for w in words}))",
  "hi": "Set comprehension: <code>{w.lower() for w in words}</code> — curly brackets, <code>key:</code> नहीं।",
  "lesson": "comprehensions",
  "out": "['cup', 'pen']"
 },
 {
  "id": "flatten",
  "q": "Turn a list of lists into one flat list?",
  "rule": "Two <code>for</code>s, in the same order as nested loops: <code>[x for row in rows for x in row]</code>.",
  "code": "rows = [[1, 2], [3], [4, 5]]\nprint([x for row in rows for x in row])",
  "hi": "दो <code>for</code>, nested loops वाले क्रम में: <code>[x for row in rows for x in row]</code>।",
  "lesson": "comprehensions",
  "out": "[1, 2, 3, 4, 5]"
 },
 {
  "id": "list-copy",
  "q": "How do you <b>copy</b> a list, so changing the copy does not change the original?",
  "rule": "<code>new = old.copy()</code> (or <code>old[:]</code>). <code>new = old</code> only adds a second name for the same list.",
  "code": "a = [1, 2]\nb = a            # same list, two names\nc = a.copy()     # a real copy\na.append(3)\nprint(b, c)",
  "hi": "<code>new = old.copy()</code> (या <code>old[:]</code>)। <code>new = old</code> सिर्फ़ उसी list का दूसरा नाम जोड़ता है।",
  "lesson": "variables",
  "out": "[1, 2, 3] [1, 2]"
 },
 {
  "id": "is-or-eq",
  "q": "<code>is</code> or <code>==</code> — which one compares values?",
  "rule": "<code>==</code> compares <b>values</b>. <code>is</code> asks “the <b>same object</b>?”. Use <code>is</code> only for <code>None</code>.",
  "code": "a = [1, 2]\nb = [1, 2]\nprint(a == b, a is b)",
  "hi": "<code>==</code> <b>values</b> की तुलना करता है। <code>is</code> पूछता है “<b>वही object</b>?”। <code>is</code> सिर्फ़ <code>None</code> के लिए लीजिए।",
  "lesson": "variables",
  "out": "True False"
 },
 {
  "id": "swap",
  "q": "Swap the values of two variables in one line?",
  "rule": "<code>a, b = b, a</code> — Python builds the pair on the right first, then gives out the names. No temp variable needed.",
  "code": "a, b = \"tea\", \"coffee\"\na, b = b, a\nprint(a, b)",
  "hi": "<code>a, b = b, a</code> — Python पहले दाईं ओर का जोड़ा बनाता है, फिर नाम देता है। Temp variable की ज़रूरत नहीं।",
  "lesson": "variables",
  "out": "coffee tea"
 },
 {
  "id": "no-builtin-names",
  "q": "You named a variable <code>sum</code> (or <code>list</code>, <code>str</code>). What breaks?",
  "rule": "The built-in function is <b>hidden</b> by your variable, so calling it fails. Use names like <code>total</code>, <code>items</code>, <code>text</code>.",
  "code": "sum = 10\ntry:\n    sum([1, 2])\nexcept TypeError as e:\n    print(\"TypeError:\", e)",
  "hi": "आपका variable built-in function को <b>छिपा</b> देता है, इसलिए उसे call करना fail होता है। <code>total</code>, <code>items</code>, <code>text</code> जैसे नाम लीजिए।",
  "lesson": "variables",
  "out": "TypeError: 'int' object is not callable"
 },
 {
  "id": "round-half-even",
  "q": "What are <code>round(2.5)</code> and <code>round(3.5)</code>?",
  "rule": "<b>2</b> and <b>4</b> — Python rounds a .5 to the <b>even</b> number (“banker’s rounding”). For money shown to users, format with <code>f\"{x:.2f}\"</code> or use <code>Decimal</code>.",
  "code": "print(round(2.5), round(3.5), round(4.5))",
  "hi": "<b>2</b> और <b>4</b> — Python .5 को <b>even</b> number की ओर round करता है (“banker’s rounding”)। Users को पैसे दिखाने हों तो <code>f\"{x:.2f}\"</code> या <code>Decimal</code> लीजिए।",
  "lesson": "numbers",
  "out": "2 4 4"
 },
 {
  "id": "int-cuts",
  "q": "<code>int(\"3.5\")</code> fails. How do you turn the text <code>\"3.5\"</code> into a whole number — and how does <code>int()</code> cut?",
  "rule": "Go through float: <code>int(float(\"3.5\"))</code>. <code>int()</code> cuts towards <b>zero</b>: <code>int(-2.7)</code> is <code>-2</code>, not <code>-3</code>.",
  "code": "print(int(float(\"3.5\")), int(-2.7))",
  "hi": "Float से होकर जाइए: <code>int(float(\"3.5\"))</code>। <code>int()</code> <b>zero</b> की ओर काटता है: <code>int(-2.7)</code> <code>-2</code> है, <code>-3</code> नहीं।",
  "lesson": "numbers",
  "out": "3 -2"
 },
 {
  "id": "decimal-money",
  "q": "<code>0.1 + 0.2</code> is not exactly 0.3. What do you use for money?",
  "rule": "<code>Decimal</code>, made from <b>text</b>: <code>Decimal(\"0.1\")</code>. It does exact decimal maths.",
  "code": "from decimal import Decimal\nprint(0.1 + 0.2)\nprint(Decimal(\"0.1\") + Decimal(\"0.2\"))",
  "hi": "<b>Text</b> से बना <code>Decimal</code>: <code>Decimal(\"0.1\")</code>। यह सटीक decimal गणित करता है।",
  "lesson": "numbers",
  "out": "0.30000000000000004\n0.3"
 },
 {
  "id": "thousands",
  "q": "Show 1234567.891 as <code>1,234,567.89</code>? And write a million so it is easy to read?",
  "rule": "Format spec <code>:,.2f</code> = commas + 2 decimals. In code, write <code>1_000_000</code> — the underscores are ignored.",
  "code": "x = 1234567.891\nprint(f\"{x:,.2f}\")\nprint(1_000_000 + 1)",
  "hi": "Format spec <code>:,.2f</code> = commas + 2 decimals। Code में <code>1_000_000</code> लिखिए — underscores को Python छोड़ देता है।",
  "lesson": "numbers",
  "out": "1,234,567.89\n1000001"
 },
 {
  "id": "falsy-values",
  "q": "Which values count as <b>False</b> in an <code>if</code>?",
  "rule": "<code>0</code>, <code>0.0</code>, <code>\"\"</code>, <code>[]</code>, <code>{}</code>, <code>set()</code> and <code>None</code>. Everything else is True — even <code>\"0\"</code> and <code>[0]</code>.",
  "code": "print([bool(v) for v in [0, \"\", [], None, \"0\", [0]]])",
  "hi": "<code>0</code>, <code>0.0</code>, <code>\"\"</code>, <code>[]</code>, <code>{}</code>, <code>set()</code> और <code>None</code>। बाक़ी सब True है — <code>\"0\"</code> और <code>[0]</code> भी।",
  "lesson": "ifelse",
  "out": "[False, False, False, False, True, True]"
 },
 {
  "id": "or-both-sides",
  "q": "Why is <code>if x == 1 or 2:</code> always true?",
  "rule": "It means <code>(x == 1) or 2</code>, and <code>2</code> is truthy. Write <code>x == 1 or x == 2</code>, or better <code>x in (1, 2)</code>.",
  "code": "x = 5\nprint(bool(x == 1 or 2), x in (1, 2))",
  "hi": "इसका मतलब <code>(x == 1) or 2</code> है, और <code>2</code> truthy है। <code>x == 1 or x == 2</code> लिखिए, या बेहतर <code>x in (1, 2)</code>।",
  "lesson": "ifelse",
  "out": "True False"
 },
 {
  "id": "check-none",
  "q": "A quantity can be <code>0</code> or <code>None</code> (missing). How do you test for “missing”?",
  "rule": "<code>if qty is None:</code>. <code>if not qty:</code> is also True for <code>0</code> — a real quantity.",
  "code": "qty = 0\nprint(not qty, qty is None)",
  "hi": "<code>if qty is None:</code>। <code>if not qty:</code> <code>0</code> के लिए भी True है — जो एक असली quantity है।",
  "lesson": "ifelse",
  "out": "True False"
 },
 {
  "id": "one-line-choice",
  "q": "Choose between two values in one line?",
  "rule": "<code>value_if_true if condition else value_if_false</code>, e.g. <code>fee = 0 if member else 25</code>. Keep it short; use a normal <code>if</code> for more.",
  "code": "member = False\nfee = 0 if member else 25\nprint(fee)",
  "hi": "<code>value_if_true if condition else value_if_false</code>, जैसे <code>fee = 0 if member else 25</code>। छोटा रखिए; ज़्यादा हो तो सामान्य <code>if</code> लिखिए।",
  "lesson": "ifelse",
  "out": "25"
 },
 {
  "id": "sep-end",
  "q": "Print values with <code>-</code> between them, or without going to a new line?",
  "rule": "<code>sep=</code> is put <b>between</b> the values (default: a space). <code>end=</code> is put at the <b>end</b> (default: a new line).",
  "code": "print(2026, 3, 15, sep=\"-\")\nprint(\"Loading\", end=\"... \")\nprint(\"done\")",
  "hi": "<code>sep=</code> values के <b>बीच</b> आता है (default: space)। <code>end=</code> <b>आख़िर</b> में आता है (default: नई line)।",
  "lesson": "start",
  "out": "2026-3-15\nLoading... done"
 },
 {
  "id": "traceback-last-line",
  "q": "Python prints a long traceback. Which line do you read <b>first</b>?",
  "rule": "The <b>last</b> line: the error type and what went wrong. The line just above it shows <b>where</b>.",
  "code": "import traceback\n\ntry:\n    total = \"5\" + 3\nexcept TypeError:\n    print(traceback.format_exc().strip().splitlines()[-1])",
  "hi": "<b>आख़िरी</b> line: error का type और क्या ग़लत हुआ। उसके ठीक ऊपर वाली line बताती है <b>कहाँ</b>।",
  "lesson": "start",
  "out": "TypeError: can only concatenate str (not \"int\") to str"
 },
 {
  "id": "case-matters",
  "q": "You wrote <code>Print(\"hi\")</code>. Why does it fail?",
  "rule": "Python is <b>case-sensitive</b>: <code>Print</code> and <code>print</code> are different names. Built-ins and keywords are lower-case (<code>True</code>, <code>False</code>, <code>None</code> are the exceptions).",
  "code": "try:\n    Print(\"hi\")\nexcept NameError:\n    print(\"NameError: Print is not print\")\nprint(\"hi\")",
  "hi": "Python <b>case-sensitive</b> है: <code>Print</code> और <code>print</code> अलग नाम हैं। Built-ins और keywords छोटे अक्षरों में होते हैं (<code>True</code>, <code>False</code>, <code>None</code> अपवाद हैं)।",
  "lesson": "start",
  "out": "NameError: Print is not print\nhi"
 },
 {
  "id": "colon-block",
  "q": "What starts a block, and what ends it?",
  "rule": "A line ending in <code>:</code> starts a block. The block is the lines indented 4 spaces under it. It ends where the indentation goes back.",
  "code": "for n in [1, 2]:\n    print(\"inside\", n)\nprint(\"after the loop\")",
  "hi": "<code>:</code> पर ख़त्म होने वाली line block शुरू करती है। उसके नीचे 4 spaces अंदर वाली lines block हैं। Indentation वापस आते ही block ख़त्म।",
  "lesson": "start",
  "out": "inside 1\ninside 2\nafter the loop"
 },
 {
  "id": "check-type",
  "q": "How do you check what type a value is?",
  "rule": "<code>type(x)</code> shows it. To <b>test</b> it, use <code>isinstance(x, (int, float))</code> — it accepts several types at once.",
  "code": "print(type(3.0).__name__, isinstance(3, (int, float)), isinstance(\"3\", (int, float)))",
  "hi": "<code>type(x)</code> दिखाता है। <b>जाँचने</b> के लिए <code>isinstance(x, (int, float))</code> लीजिए — यह एक साथ कई types लेता है।",
  "lesson": "types",
  "out": "float True False"
 },
 {
  "id": "text-plus-number",
  "q": "<code>\"Age: \" + 30</code> fails. How do you join text and a number?",
  "rule": "Use an f-string: <code>f\"Age: {age}\"</code> (or <code>str(age)</code>). <code>+</code> only joins str with str.",
  "code": "age = 30\nprint(f\"Age: {age}\")\nprint(\"Age: \" + str(age))",
  "hi": "f-string लीजिए: <code>f\"Age: {age}\"</code> (या <code>str(age)</code>)। <code>+</code> सिर्फ़ str को str से जोड़ता है।",
  "lesson": "types",
  "out": "Age: 30\nAge: 30"
 },
 {
  "id": "safe-convert",
  "q": "The user typed <code>abc</code> where you expected a number. How do you avoid a crash?",
  "rule": "Wrap the conversion: <code>try: float(text)</code> / <code>except ValueError:</code> — then ask again or use a default.",
  "code": "for text in [\"3.5\", \"abc\"]:\n    try:\n        print(float(text))\n    except ValueError:\n        print(\"not a number:\", text)",
  "hi": "Conversion को लपेटिए: <code>try: float(text)</code> / <code>except ValueError:</code> — फिर दोबारा पूछिए या default लीजिए।",
  "lesson": "types",
  "out": "3.5\nnot a number: abc"
 },
 {
  "id": "count-trues",
  "q": "How do you count how many answers are <code>True</code>?",
  "rule": "<code>sum(answers)</code> — <code>True</code> counts as 1 and <code>False</code> as 0.",
  "code": "answers = [True, False, True, True]\nprint(sum(answers), \"of\", len(answers))",
  "hi": "<code>sum(answers)</code> — <code>True</code> 1 गिना जाता है और <code>False</code> 0।",
  "lesson": "types",
  "out": "3 of 4"
 },
 {
  "id": "star-rest",
  "q": "Take the first item, and <b>all the others</b> in one list?",
  "rule": "Star unpacking: <code>first, *rest = items</code>. <code>rest</code> is always a list (maybe empty).",
  "code": "first, *rest = [55, 90, 72]\nprint(first, rest)\n*start, last = [55, 90, 72]\nprint(start, last)",
  "hi": "Star unpacking: <code>first, *rest = items</code>। <code>rest</code> हमेशा list होती है (शायद खाली)।",
  "lesson": "tuples",
  "out": "55 [90, 72]\n[55, 90] 72"
 },
 {
  "id": "return-two",
  "q": "A function needs to give back <b>two</b> values. How?",
  "rule": "<code>return a, b</code> returns a tuple. Unpack it where you call: <code>lo, hi = min_max(xs)</code>.",
  "code": "def min_max(xs):\n    return min(xs), max(xs)\n\nlo, hi = min_max([3, 1, 4])\nprint(lo, hi)",
  "hi": "<code>return a, b</code> एक tuple लौटाता है। Call करते समय unpack कीजिए: <code>lo, hi = min_max(xs)</code>।",
  "lesson": "tuples",
  "out": "1 4"
 },
 {
  "id": "namedtuple",
  "q": "You want a tuple whose fields have <b>names</b>, like <code>p.x</code>?",
  "rule": "<code>namedtuple(\"Point\", \"x y\")</code> from <code>collections</code>. It is still a tuple, but readable — and it prints nicely.",
  "code": "from collections import namedtuple\n\nPoint = namedtuple(\"Point\", \"x y\")\np = Point(2, 3)\nprint(p.x, p)",
  "hi": "<code>collections</code> से <code>namedtuple(\"Point\", \"x y\")</code>। यह अब भी tuple है, पर पढ़ने में आसान — और print भी अच्छा होता है।",
  "lesson": "tuples",
  "out": "2 Point(x=2, y=3)"
 },
 {
  "id": "tuple-key",
  "q": "A dict key made of <b>two</b> parts, like city + day?",
  "rule": "Use a tuple as the key: <code>sales[(\"Dubai\", \"Mon\")]</code>. Tuples can be keys because they never change; lists cannot.",
  "code": "sales = {(\"Dubai\", \"Mon\"): 5, (\"Dubai\", \"Tue\"): 8}\nprint(sales[(\"Dubai\", \"Tue\")])",
  "hi": "Key के रूप में tuple लीजिए: <code>sales[(\"Dubai\", \"Mon\")]</code>। Tuples keys बन सकते हैं क्योंकि वे बदलते नहीं; lists नहीं बन सकतीं।",
  "lesson": "tuples",
  "out": "8"
 },
 {
  "id": "list-of-dicts",
  "q": "You have many rows, each with the same fields (name, dept, salary). What shape?",
  "rule": "A <b>list of dicts</b>: one dict per row. It loops easily and turns straight into a pandas DataFrame.",
  "code": "staff = [\n    {\"name\": \"Asha\", \"dept\": \"IT\", \"salary\": 5000},\n    {\"name\": \"Ben\", \"dept\": \"HR\", \"salary\": 4200},\n]\nprint([p[\"name\"] for p in staff if p[\"dept\"] == \"IT\"])",
  "hi": "<b>Dicts की list</b>: हर row के लिए एक dict। इस पर loop आसान है और यह सीधे pandas DataFrame बन जाती है।",
  "lesson": "choose-collection",
  "out": "['Asha']"
 },
 {
  "id": "dict-by-id",
  "q": "You look people up by ID again and again. List or dict?",
  "rule": "Build a <b>dict keyed by ID once</b>: <code>by_id = {p[\"id\"]: p for p in people}</code>. Then each lookup is instant — no loop.",
  "code": "people = [{\"id\": 7, \"name\": \"Asha\"}, {\"id\": 9, \"name\": \"Ben\"}]\nby_id = {p[\"id\"]: p for p in people}\nprint(by_id[9][\"name\"])",
  "hi": "<b>ID वाली dict एक बार बनाइए</b>: <code>by_id = {p[\"id\"]: p for p in people}</code>। फिर हर lookup तुरंत — कोई loop नहीं।",
  "lesson": "choose-collection",
  "out": "Ben"
 },
 {
  "id": "fixed-choices",
  "q": "A value must be one of a few fixed options (\"low\", \"mid\", \"high\"). How do you check it?",
  "rule": "Keep the options in a <b>set</b> (or tuple) and test with <code>in</code>. One place to change, and no long <code>or</code> chain.",
  "code": "LEVELS = {\"low\", \"mid\", \"high\"}\nfor level in [\"mid\", \"urgent\"]:\n    print(level, level in LEVELS)",
  "hi": "Options को <b>set</b> (या tuple) में रखिए और <code>in</code> से जाँचिए। बदलने के लिए एक जगह, और लंबी <code>or</code> chain नहीं।",
  "lesson": "choose-collection",
  "out": "mid True\nurgent False"
 },
 {
  "id": "sort-by-key",
  "q": "Sort a list of dicts by one field, biggest first?",
  "rule": "<code>sorted(rows, key=lambda r: r[\"salary\"], reverse=True)</code>. <code>key</code> says <b>what</b> to compare.",
  "code": "rows = [{\"n\": \"Asha\", \"salary\": 5000}, {\"n\": \"Ben\", \"salary\": 6100}, {\"n\": \"Chen\", \"salary\": 4200}]\ntop = sorted(rows, key=lambda r: r[\"salary\"], reverse=True)\nprint([r[\"n\"] for r in top])",
  "hi": "<code>sorted(rows, key=lambda r: r[\"salary\"], reverse=True)</code>। <code>key</code> बताता है <b>किसकी</b> तुलना करनी है।",
  "lesson": "choose-collection",
  "out": "['Ben', 'Asha', 'Chen']"
 },
 {
  "id": "counter-missing",
  "q": "You ask a Counter for a word that never appeared. What do you get?",
  "rule": "<b>0</b> — no KeyError. You can also add Counters together: <code>c1 + c2</code>.",
  "code": "from collections import Counter\nc = Counter(\"banana\")\nprint(c[\"a\"], c[\"z\"])\nprint(c + Counter(\"an\"))",
  "hi": "<b>0</b> — कोई KeyError नहीं। Counters को जोड़ भी सकते हैं: <code>c1 + c2</code>।",
  "lesson": "collections",
  "out": "3 0\nCounter({'a': 4, 'n': 3, 'b': 1})"
 },
 {
  "id": "defaultdict-print",
  "q": "You print a <code>defaultdict</code> and see <code>defaultdict(&lt;class 'list'&gt;, …)</code>. How do you get a normal dict?",
  "rule": "<code>dict(dd)</code>. Do it before you return or save it, so later typos do not silently create new keys.",
  "code": "from collections import defaultdict\nby_dept = defaultdict(list)\nfor name, dept in [(\"Asha\", \"IT\"), (\"Ben\", \"HR\"), (\"Chen\", \"IT\")]:\n    by_dept[dept].append(name)\nprint(dict(by_dept))",
  "hi": "<code>dict(dd)</code>। Return या save करने से पहले ऐसा कीजिए, ताकि बाद की typos चुपचाप नई keys न बनाएँ।",
  "lesson": "collections",
  "out": "{'IT': ['Asha', 'Chen'], 'HR': ['Ben']}"
 },
 {
  "id": "dict-get-count",
  "q": "Without <code>defaultdict</code>: count with a plain dict in one line?",
  "rule": "<code>counts[k] = counts.get(k, 0) + 1</code>. <code>.get(k, 0)</code> gives 0 when the key is missing.",
  "code": "counts = {}\nfor w in [\"pen\", \"cup\", \"pen\"]:\n    counts[w] = counts.get(w, 0) + 1\nprint(counts)",
  "hi": "<code>counts[k] = counts.get(k, 0) + 1</code>। Key न हो तो <code>.get(k, 0)</code> 0 देता है।",
  "lesson": "collections",
  "out": "{'pen': 2, 'cup': 1}"
 },
 {
  "id": "deque-rotate",
  "q": "Take work from the <b>front</b> of a queue and add new work at the back?",
  "rule": "<code>deque</code>: <code>q.append(x)</code> at the back, <code>q.popleft()</code> from the front — both fast. <code>list.pop(0)</code> gets slow on long lists.",
  "code": "from collections import deque\nq = deque([\"job1\", \"job2\"])\nq.append(\"job3\")\nprint(q.popleft(), list(q))",
  "hi": "<code>deque</code>: पीछे <code>q.append(x)</code>, आगे से <code>q.popleft()</code> — दोनों तेज़। लंबी lists पर <code>list.pop(0)</code> धीमा हो जाता है।",
  "lesson": "collections",
  "out": "job1 ['job2', 'job3']"
 },
 {
  "id": "mutable-default",
  "q": "Why does <code>def add(x, items=[])</code> “remember” old calls?",
  "rule": "The default list is made <b>once</b>, at <code>def</code>, and shared by every call. Use <code>items=None</code>, then <code>if items is None: items = []</code>.",
  "code": "def add(x, items=[]):\n    items.append(x)\n    return items\n\nprint(add(1), add(2))      # same list!\n\ndef add_ok(x, items=None):\n    if items is None:\n        items = []\n    items.append(x)\n    return items\n\nprint(add_ok(1), add_ok(2))",
  "hi": "Default list <b>एक बार</b> बनती है, <code>def</code> के समय, और हर call में shared होती है। <code>items=None</code> लीजिए, फिर <code>if items is None: items = []</code>।",
  "lesson": "arguments",
  "out": "[1, 2] [1, 2]\n[1] [2]"
 },
 {
  "id": "unpack-call",
  "q": "You have the arguments in a list or a dict. How do you pass them to a function?",
  "rule": "<code>f(*my_list)</code> spreads a list as positional arguments; <code>f(**my_dict)</code> spreads a dict as keyword arguments.",
  "code": "def greet(name, city):\n    print(f\"{name} from {city}\")\n\ngreet(*[\"Asha\", \"Dubai\"])\ngreet(**{\"city\": \"Pune\", \"name\": \"Ben\"})",
  "hi": "<code>f(*my_list)</code> list को positional arguments में फैलाता है; <code>f(**my_dict)</code> dict को keyword arguments में।",
  "lesson": "arguments",
  "out": "Asha from Dubai\nBen from Pune"
 },
 {
  "id": "kwargs-is-dict",
  "q": "Inside <code>def f(*args, **kwargs)</code>, what types are <code>args</code> and <code>kwargs</code>?",
  "rule": "<code>args</code> is a <b>tuple</b> of the extra positional values; <code>kwargs</code> is a <b>dict</b> of the extra named ones.",
  "code": "def f(*args, **kwargs):\n    print(args, kwargs)\n\nf(1, 2, mode=\"fast\")",
  "hi": "<code>args</code> बचे positional values का <b>tuple</b> है; <code>kwargs</code> बचे named values की <b>dict</b>।",
  "lesson": "arguments",
  "out": "(1, 2) {'mode': 'fast'}"
 },
 {
  "id": "keyword-only",
  "q": "How do you force callers to write <code>send(msg, urgent=True)</code>, never <code>send(msg, True)</code>?",
  "rule": "Put a bare <code>*</code> before it: <code>def send(msg, *, urgent=False)</code>. Everything after <code>*</code> must be passed by name — the call is easier to read.",
  "code": "def send(msg, *, urgent=False):\n    print(msg, \"URGENT\" if urgent else \"\")\n\nsend(\"hi\", urgent=True)\ntry:\n    send(\"hi\", True)\nexcept TypeError:\n    print(\"TypeError: urgent must be named\")",
  "hi": "उससे पहले अकेला <code>*</code> रखिए: <code>def send(msg, *, urgent=False)</code>। <code>*</code> के बाद सब कुछ नाम से देना होगा — call पढ़ने में आसान।",
  "lesson": "arguments",
  "out": "hi URGENT\nTypeError: urgent must be named"
 },
 {
  "id": "unbound-local",
  "q": "A function <b>reads</b> a global, then assigns to it later. Why does the read fail?",
  "rule": "Because there is an assignment <b>anywhere</b> in the function, Python treats the name as <b>local</b> for the whole function — so the first read finds no value yet (UnboundLocalError).",
  "code": "count = 10\n\ndef bump():\n    try:\n        print(count)\n    except UnboundLocalError:\n        print(\"UnboundLocalError: count is local here\")\n    count = 11\n\nbump()",
  "hi": "Function में <b>कहीं भी</b> assignment है, इसलिए Python पूरे function में नाम को <b>local</b> मानता है — पहली बार पढ़ते समय उसमें अभी कोई value नहीं होती (UnboundLocalError)।",
  "lesson": "scope",
  "out": "UnboundLocalError: count is local here"
 },
 {
  "id": "change-in-place",
  "q": "Can a function change a global <b>list</b> without the word <code>global</code>?",
  "rule": "<b>Yes</b> — <code>items.append(x)</code> changes the object; it does not assign the name. <code>global</code> is only needed for <code>items = ...</code>.",
  "code": "items = []\n\ndef add(x):\n    items.append(x)     # no global needed\n\nadd(\"pen\")\nprint(items)",
  "hi": "<b>हाँ</b> — <code>items.append(x)</code> object बदलता है; नाम को assign नहीं करता। <code>global</code> सिर्फ़ <code>items = ...</code> के लिए चाहिए।",
  "lesson": "scope",
  "out": "['pen']"
 },
 {
  "id": "loop-var-leaks",
  "q": "After <code>for i in range(3):</code> ends, does <code>i</code> still exist?",
  "rule": "<b>Yes</b> — it keeps the last value (2). Loops do not make a new scope. (A comprehension’s variable does <b>not</b> leak.)",
  "code": "def demo():\n    for i in range(3):\n        pass\n    squares = [n * n for n in range(3)]\n    print(i, \"n\" in locals())\n\ndemo()",
  "hi": "<b>हाँ</b> — आख़िरी value (2) रहती है। Loops नया scope नहीं बनाते। (Comprehension का variable बाहर <b>नहीं</b> आता।)",
  "lesson": "scope",
  "out": "2 False"
 },
 {
  "id": "dict-of-funcs",
  "q": "Choose which function to run from a text command — without a long <code>if/elif</code>?",
  "rule": "Keep the functions in a <b>dict</b>: <code>actions = {\"add\": add, \"sub\": sub}</code>, then <code>actions[cmd](a, b)</code>.",
  "code": "def add(a, b): return a + b\ndef sub(a, b): return a - b\n\nactions = {\"add\": add, \"sub\": sub}\nprint(actions[\"sub\"](10, 4))",
  "hi": "Functions को <b>dict</b> में रखिए: <code>actions = {\"add\": add, \"sub\": sub}</code>, फिर <code>actions[cmd](a, b)</code>।",
  "lesson": "func-values",
  "out": "6"
 },
 {
  "id": "max-key",
  "q": "Find the <b>longest</b> word, or the dict with the highest score?",
  "rule": "<code>max</code> and <code>min</code> take <code>key=</code> too: <code>max(words, key=len)</code>, <code>max(rows, key=lambda r: r[\"score\"])</code>.",
  "code": "words = [\"pen\", \"notebook\", \"cup\"]\nprint(max(words, key=len))\nrows = [{\"n\": \"Asha\", \"score\": 81}, {\"n\": \"Ben\", \"score\": 93}]\nprint(max(rows, key=lambda r: r[\"score\"])[\"n\"])",
  "hi": "<code>max</code> और <code>min</code> भी <code>key=</code> लेते हैं: <code>max(words, key=len)</code>, <code>max(rows, key=lambda r: r[\"score\"])</code>।",
  "lesson": "func-values",
  "out": "notebook\nBen"
 },
 {
  "id": "lambda-late",
  "q": "Lambdas made in a loop all give the <b>same</b> answer. Why?",
  "rule": "A lambda looks up the loop variable when it is <b>called</b>, not when it is made — so all see the last value. Fix: <code>lambda i=i: ...</code>.",
  "code": "bad = [lambda: i for i in range(3)]\ngood = [lambda i=i: i for i in range(3)]\nprint([f() for f in bad], [f() for f in good])",
  "hi": "Lambda loop variable को <b>call</b> के समय देखती है, बनने के समय नहीं — इसलिए सबको आख़िरी value मिलती है। ठीक करें: <code>lambda i=i: ...</code>।",
  "lesson": "func-values",
  "out": "[2, 2, 2] [0, 1, 2]"
 },
 {
  "id": "import-styles",
  "q": "<code>import math</code> or <code>from math import sqrt</code> — which, and why not <code>import *</code>?",
  "rule": "Both are fine: <code>math.sqrt</code> shows where it comes from; <code>sqrt</code> is shorter. Avoid <code>from x import *</code> — you can’t see which names it brings in, and it can hide yours.",
  "code": "import math\nfrom math import sqrt\nimport datetime as dt\nprint(math.sqrt(16), sqrt(9), dt.date(2026, 1, 5).year)",
  "hi": "दोनों ठीक हैं: <code>math.sqrt</code> दिखाता है कि कहाँ से आया; <code>sqrt</code> छोटा है। <code>from x import *</code> से बचिए — पता नहीं चलता कौन-से नाम आए, और यह आपके नाम छिपा सकता है।",
  "lesson": "modules",
  "out": "4.0 3.0 2026"
 },
 {
  "id": "name-main",
  "q": "What is <code>__name__</code> when you run a file directly, and when it is imported?",
  "rule": "Run directly: <code>\"__main__\"</code>. Imported: the module’s own name, e.g. <code>\"tools\"</code>. That is why the <code>if __name__ == \"__main__\":</code> part runs only when you run the file.",
  "code": "import json\nprint(__name__, json.__name__)",
  "hi": "सीधे चलाएँ: <code>\"__main__\"</code>। Import करें: module का अपना नाम, जैसे <code>\"tools\"</code>। इसीलिए <code>if __name__ == \"__main__\":</code> वाला हिस्सा सिर्फ़ file चलाने पर चलता है।",
  "lesson": "modules",
  "out": "__main__ json"
 },
 {
  "id": "import-once",
  "q": "You import the same module twice. Does its code run twice?",
  "rule": "<b>No</b> — Python runs a module once and keeps it in <code>sys.modules</code>. The second import just gives you the same module.",
  "code": "import sys\nimport json\nimport json as j2\nprint(j2 is json, \"json\" in sys.modules)",
  "hi": "<b>नहीं</b> — Python module को एक बार चलाता है और <code>sys.modules</code> में रखता है। दूसरा import वही module दे देता है।",
  "lesson": "modules",
  "out": "True True"
 },
 {
  "id": "repr-hidden",
  "q": "<code>print(code)</code> shows <code>A12</code>, but <code>code == \"A12\"</code> is False. How do you see why?",
  "rule": "Print the <b>repr</b>: <code>print(repr(code))</code> or <code>print(f\"{code=}\")</code>. It shows hidden spaces, <code>\\n</code> and quotes.",
  "code": "code = \"A12 \\n\"\nprint(code == \"A12\")\nprint(f\"{code=}\")\nprint(code.strip() == \"A12\")",
  "hi": "<b>repr</b> print कीजिए: <code>print(repr(code))</code> या <code>print(f\"{code=}\")</code>। यह छुपे spaces, <code>\\n</code> और quotes दिखाता है।",
  "lesson": "debugging",
  "out": "False\ncode='A12 \\n'\nTrue"
 },
 {
  "id": "assert-check",
  "q": "How do you stop early when a value is impossible (like a negative total)?",
  "rule": "<code>assert total &gt;= 0, f\"bad total {total}\"</code> — it raises AssertionError with your message. Use it for “this should never happen” checks, not for user input.",
  "code": "total = -5\ntry:\n    assert total >= 0, f\"bad total {total}\"\nexcept AssertionError as e:\n    print(\"AssertionError:\", e)",
  "hi": "<code>assert total &gt;= 0, f\"bad total {total}\"</code> — यह आपके message के साथ AssertionError देता है। “ऐसा कभी नहीं होना चाहिए” वाली जाँच के लिए, user input के लिए नहीं।",
  "lesson": "debugging",
  "out": "AssertionError: bad total -5"
 },
 {
  "id": "shrink-input",
  "q": "A bug appears somewhere in 10,000 rows. What is the fastest way to find it?",
  "rule": "<b>Shrink</b> the input: try half the rows, then half again, until a tiny example still fails. Then print the values for just that case.",
  "code": "rows = [3, 8, -1, 5, 7, 2, 9, 4]\nwhile len(rows) > 1:\n    half = rows[:len(rows) // 2]\n    rows = half if min(half) < 0 else rows[len(rows) // 2:]\nprint(\"bad row:\", rows)",
  "hi": "Input <b>छोटा</b> कीजिए: आधी rows आज़माइए, फिर उसका आधा, जब तक एक छोटा example भी fail न करे। फिर सिर्फ़ उसी case के values print कीजिए।",
  "lesson": "debugging",
  "out": "bad row: [-1]"
 },
 {
  "id": "len-and-bool",
  "q": "You add <code>__len__</code> to a class. What else changes for free?",
  "rule": "<code>len(obj)</code> works, and an <b>empty</b> object counts as False in <code>if obj:</code> (when <code>__len__</code> returns 0).",
  "code": "class Cart:\n    def __init__(self):\n        self.items = []\n    def __len__(self):\n        return len(self.items)\n\ncart = Cart()\nprint(len(cart), bool(cart))\ncart.items.append(\"pen\")\nprint(len(cart), bool(cart))",
  "hi": "<code>len(obj)</code> चलने लगता है, और <b>खाली</b> object <code>if obj:</code> में False गिना जाता है (जब <code>__len__</code> 0 लौटाए)।",
  "lesson": "dunder",
  "out": "0 False\n1 True"
 },
 {
  "id": "repr-vs-str",
  "q": "<code>__repr__</code> or <code>__str__</code> — which does <code>print(obj)</code> use, and which does a list show?",
  "rule": "<code>print</code> uses <code>__str__</code> (falls back to <code>__repr__</code>). Inside a list, Python always shows the <b>repr</b> — so write <code>__repr__</code> first.",
  "code": "class Money:\n    def __init__(self, amount):\n        self.amount = amount\n    def __repr__(self):\n        return f\"Money({self.amount})\"\n    def __str__(self):\n        return f\"${self.amount:.2f}\"\n\nm = Money(5)\nprint(m, [m])",
  "hi": "<code>print</code> <code>__str__</code> लेता है (न हो तो <code>__repr__</code>)। List के अंदर Python हमेशा <b>repr</b> दिखाता है — इसलिए पहले <code>__repr__</code> लिखिए।",
  "lesson": "dunder",
  "out": "$5.00 [Money(5)]"
 },
 {
  "id": "eq-kills-hash",
  "q": "You add <code>__eq__</code>. Why can the object no longer go in a set?",
  "rule": "Defining <code>__eq__</code> sets <code>__hash__</code> to None. Add a matching <code>__hash__</code> (or use <code>@dataclass(frozen=True)</code>) if you need sets or dict keys.",
  "code": "class P:\n    def __init__(self, x):\n        self.x = x\n    def __eq__(self, other):\n        return self.x == other.x\n\nprint(P.__hash__ is None)\ntry:\n    {P(1)}\nexcept TypeError:\n    print(\"TypeError: cannot go in a set\")",
  "hi": "<code>__eq__</code> लिखते ही <code>__hash__</code> None हो जाता है। Sets या dict keys चाहिए तो मेल खाता <code>__hash__</code> जोड़िए (या <code>@dataclass(frozen=True)</code> लीजिए)।",
  "lesson": "dunder",
  "out": "True\nTypeError: cannot go in a set"
 },
 {
  "id": "dc-free-eq",
  "q": "Two dataclass objects have the same field values. Are they <code>==</code>?",
  "rule": "<b>Yes</b> — <code>@dataclass</code> writes <code>__eq__</code> (and <code>__repr__</code>) for you. A plain class compares identity, so it says False.",
  "code": "from dataclasses import dataclass\n\n@dataclass\nclass Item:\n    name: str\n    price: float\n\nclass Plain:\n    def __init__(self, name):\n        self.name = name\n\nprint(Item(\"pen\", 1.5) == Item(\"pen\", 1.5), Plain(\"pen\") == Plain(\"pen\"))",
  "hi": "<b>हाँ</b> — <code>@dataclass</code> आपके लिए <code>__eq__</code> (और <code>__repr__</code>) लिखता है। साधारण class identity जाँचती है, इसलिए False कहती है।",
  "lesson": "dataclasses",
  "out": "True False"
 },
 {
  "id": "frozen",
  "q": "How do you make a dataclass that cannot be changed after it is made?",
  "rule": "<code>@dataclass(frozen=True)</code>. Changing a field raises an error, and the object can go in sets and be a dict key.",
  "code": "from dataclasses import dataclass, FrozenInstanceError\n\n@dataclass(frozen=True)\nclass Point:\n    x: int\n    y: int\n\np = Point(1, 2)\ntry:\n    p.x = 5\nexcept FrozenInstanceError:\n    print(\"cannot change a frozen dataclass\")\nprint({p, Point(1, 2)})",
  "hi": "<code>@dataclass(frozen=True)</code>। Field बदलने पर error आता है, और object sets में जा सकता है और dict key बन सकता है।",
  "lesson": "dataclasses",
  "out": "cannot change a frozen dataclass\n{Point(x=1, y=2)}"
 },
 {
  "id": "post-init",
  "q": "You need a check or a computed field right after a dataclass is created. Where does it go?",
  "rule": "In <code>__post_init__(self)</code> — Python calls it at the end of the generated <code>__init__</code>.",
  "code": "from dataclasses import dataclass, field\n\n@dataclass\nclass Line:\n    qty: int\n    price: float\n    total: float = field(init=False)\n\n    def __post_init__(self):\n        if self.qty < 1:\n            raise ValueError(\"qty must be at least 1\")\n        self.total = self.qty * self.price\n\nprint(Line(3, 2.5))",
  "hi": "<code>__post_init__(self)</code> में — Python इसे बने हुए <code>__init__</code> के आख़िर में call करता है।",
  "lesson": "dataclasses",
  "out": "Line(qty=3, price=2.5, total=7.5)"
 },
 {
  "id": "super-init",
  "q": "A child class has its own <code>__init__</code>. Why are the parent’s attributes missing?",
  "rule": "The child’s <code>__init__</code> <b>replaces</b> the parent’s. Call <code>super().__init__(...)</code> first, then add your own attributes.",
  "code": "class Employee:\n    def __init__(self, name):\n        self.name = name\n\nclass Manager(Employee):\n    def __init__(self, name, team):\n        super().__init__(name)\n        self.team = team\n\nm = Manager(\"Asha\", [\"Ben\"])\nprint(m.name, m.team)",
  "hi": "Child का <code>__init__</code> parent वाले की <b>जगह ले लेता है</b>। पहले <code>super().__init__(...)</code> call कीजिए, फिर अपने attributes जोड़िए।",
  "lesson": "inheritance",
  "out": "Asha ['Ben']"
 },
 {
  "id": "isinstance-parent",
  "q": "<code>isinstance(manager, Employee)</code> — True or False, if Manager inherits from Employee?",
  "rule": "<b>True</b> — an object is an instance of its class <b>and every parent</b>. <code>type(m) is Employee</code> would be False.",
  "code": "class Employee: pass\nclass Manager(Employee): pass\n\nm = Manager()\nprint(isinstance(m, Employee), type(m) is Employee, issubclass(Manager, Employee))",
  "hi": "<b>True</b> — object अपनी class का <b>और हर parent का</b> instance होता है। <code>type(m) is Employee</code> False होगा।",
  "lesson": "inheritance",
  "out": "True False True"
 },
 {
  "id": "override-extend",
  "q": "How does a child method <b>add to</b> the parent’s method instead of replacing it all?",
  "rule": "Call the parent version inside it: <code>base = super().describe()</code>, then add your part.",
  "code": "class Report:\n    def describe(self):\n        return \"Report\"\n\nclass SalesReport(Report):\n    def describe(self):\n        return super().describe() + \" (sales)\"\n\nprint(SalesReport().describe())",
  "hi": "उसके अंदर parent वाला version call कीजिए: <code>base = super().describe()</code>, फिर अपना हिस्सा जोड़िए।",
  "lesson": "inheritance",
  "out": "Report (sales)"
 },
 {
  "id": "property-no-brackets",
  "q": "How do you read a <code>@property</code>: <code>obj.total</code> or <code>obj.total()</code>?",
  "rule": "<b>Without brackets</b>: <code>obj.total</code>. It looks like an attribute but runs the method each time.",
  "code": "class Order:\n    def __init__(self, prices):\n        self.prices = prices\n    @property\n    def total(self):\n        return sum(self.prices)\n\no = Order([2, 3])\nprint(o.total)\no.prices.append(5)\nprint(o.total)",
  "hi": "<b>बिना brackets</b>: <code>obj.total</code>। यह attribute जैसा दिखता है पर हर बार method चलाता है।",
  "lesson": "properties",
  "out": "5\n10"
 },
 {
  "id": "setter-rule",
  "q": "You want <code>acc.balance = -5</code> to be refused. How?",
  "rule": "Add a <b>setter</b>: <code>@balance.setter</code> with the check, and store the value in <code>self._balance</code>. <code>self.balance = …</code> in <code>__init__</code> goes through the setter too.",
  "code": "class Account:\n    def __init__(self, balance):\n        self.balance = balance\n    @property\n    def balance(self):\n        return self._balance\n    @balance.setter\n    def balance(self, value):\n        if value < 0:\n            raise ValueError(\"negative balance\")\n        self._balance = value\n\nacc = Account(10)\ntry:\n    acc.balance = -5\nexcept ValueError as e:\n    print(\"ValueError:\", e)\nprint(acc.balance)",
  "hi": "<b>Setter</b> जोड़िए: जाँच के साथ <code>@balance.setter</code>, और value <code>self._balance</code> में रखिए। <code>__init__</code> में <code>self.balance = …</code> भी setter से होकर जाता है।",
  "lesson": "properties",
  "out": "ValueError: negative balance\n10"
 },
 {
  "id": "classmethod-factory",
  "q": "A second way to create objects, like <code>Money.from_text(\"$5\")</code>?",
  "rule": "A <code>@classmethod</code> that takes <code>cls</code> and returns <code>cls(...)</code>. It also works for subclasses.",
  "code": "class Money:\n    def __init__(self, amount):\n        self.amount = amount\n    @classmethod\n    def from_text(cls, text):\n        return cls(float(text.strip(\"$\")))\n\nprint(Money.from_text(\"$5\").amount)",
  "hi": "एक <code>@classmethod</code> जो <code>cls</code> लेता है और <code>cls(...)</code> लौटाता है। यह subclasses के लिए भी काम करता है।",
  "lesson": "properties",
  "out": "5.0"
 },
 {
  "id": "hints-not-checked",
  "q": "<code>def add(a: int, b: int) -&gt; int</code> — what happens if you pass two strings?",
  "rule": "It <b>runs</b> and joins them. Python ignores hints when running; a checker like <b>mypy</b> (or your editor) is what warns you.",
  "code": "def add(a: int, b: int) -> int:\n    return a + b\n\nprint(add(\"ab\", \"c\"))",
  "hi": "यह <b>चलता है</b> और उन्हें जोड़ देता है। चलाते समय Python hints को अनदेखा करता है; <b>mypy</b> जैसा checker (या आपका editor) चेतावनी देता है।",
  "lesson": "type-hints",
  "out": "abc"
 },
 {
  "id": "optional-return",
  "q": "A function returns a name, or nothing when not found. How do you write the hint — and what must callers do?",
  "rule": "<code>-&gt; str | None</code>. Callers must check <code>if name is None</code> before using it as a string.",
  "code": "def find_name(users: dict[int, str], uid: int) -> str | None:\n    return users.get(uid)\n\nname = find_name({1: \"Asha\"}, 7)\nprint(name.upper() if name is not None else \"not found\")",
  "hi": "<code>-&gt; str | None</code>। Call करने वालों को string की तरह इस्तेमाल से पहले <code>if name is None</code> जाँचना होगा।",
  "lesson": "type-hints",
  "out": "not found"
 },
 {
  "id": "builtin-generics",
  "q": "How do you hint “a list of strings” or “a dict from str to int”?",
  "rule": "Use the built-in types with brackets: <code>list[str]</code>, <code>dict[str, int]</code>, <code>tuple[int, int]</code>. No import needed (Python 3.9+).",
  "code": "def count_words(words: list[str]) -> dict[str, int]:\n    out: dict[str, int] = {}\n    for w in words:\n        out[w] = out.get(w, 0) + 1\n    return out\n\nprint(count_words([\"pen\", \"cup\", \"pen\"]))",
  "hi": "Built-in types को brackets के साथ लीजिए: <code>list[str]</code>, <code>dict[str, int]</code>, <code>tuple[int, int]</code>। कोई import नहीं चाहिए (Python 3.9+)।",
  "lesson": "type-hints",
  "out": "{'pen': 2, 'cup': 1}"
 },
 {
  "id": "float-test",
  "q": "Your test does <code>assert total == 0.3</code> and fails on <code>0.1 + 0.2</code>. What do you use?",
  "rule": "Compare floats with a tolerance: <code>math.isclose(total, 0.3)</code> — in pytest, <code>assert total == pytest.approx(0.3)</code>.",
  "code": "import math\ntotal = 0.1 + 0.2\nprint(total == 0.3, math.isclose(total, 0.3))",
  "hi": "Floats को tolerance के साथ मिलाइए: <code>math.isclose(total, 0.3)</code> — pytest में <code>assert total == pytest.approx(0.3)</code>।",
  "lesson": "testing",
  "out": "False True"
 },
 {
  "id": "assert-message",
  "q": "A plain <code>assert</code> fails. How do you make the failure explain itself?",
  "rule": "Add a message after a comma: <code>assert got == want, f\"got {got}, want {want}\"</code>. (pytest already shows both sides, but the message helps in scripts.)",
  "code": "def vat(price):\n    return round(price * 0.05, 2)\n\ngot, want = vat(100), 5.5\ntry:\n    assert got == want, f\"got {got}, want {want}\"\nexcept AssertionError as e:\n    print(\"AssertionError:\", e)",
  "hi": "Comma के बाद message जोड़िए: <code>assert got == want, f\"got {got}, want {want}\"</code>। (pytest दोनों तरफ़ पहले से दिखाता है, पर scripts में message मदद करता है।)",
  "lesson": "testing",
  "out": "AssertionError: got 5.0, want 5.5"
 },
 {
  "id": "table-of-cases",
  "q": "You want to test one function with 10 inputs. Copy the test 10 times?",
  "rule": "No — make a <b>table</b> of (input, expected) and loop. In pytest, <code>@pytest.mark.parametrize</code> turns each row into its own test.",
  "code": "def grade(score):\n    return \"pass\" if score >= 50 else \"fail\"\n\ncases = [(49, \"fail\"), (50, \"pass\"), (90, \"pass\")]\nfor score, want in cases:\n    assert grade(score) == want, score\nprint(len(cases), \"cases passed\")",
  "hi": "नहीं — (input, expected) की <b>table</b> बनाइए और loop कीजिए। pytest में <code>@pytest.mark.parametrize</code> हर row को अलग test बना देता है।",
  "lesson": "testing",
  "out": "3 cases passed"
 },
 {
  "id": "forgot-await",
  "q": "You call an <code>async def</code> function without <code>await</code>. Does its body run?",
  "rule": "<b>No.</b> You only get a <b>coroutine</b> object. Write <code>await f()</code> (inside async code) or <code>asyncio.run(f())</code> at the top.",
  "code": "async def hello():\n    print(\"hello ran\")\n\nc = hello()\nprint(type(c).__name__)\nc.close()          # tidy up",
  "hi": "<b>नहीं।</b> आपको सिर्फ़ एक <b>coroutine</b> object मिलता है। <code>await f()</code> लिखिए (async code के अंदर) या सबसे ऊपर <code>asyncio.run(f())</code>।",
  "lesson": "async",
  "out": "coroutine"
 },
 {
  "id": "wait-for-timeout",
  "q": "A network call may hang. How do you give up after a time limit?",
  "rule": "<code>await asyncio.wait_for(job(), timeout=5)</code>. It raises <code>TimeoutError</code> when time is up — catch it.",
  "code": "import asyncio\n\nasync def slow():\n    await asyncio.sleep(1)\n\nasync def main():\n    try:\n        await asyncio.wait_for(slow(), timeout=0.1)\n    except TimeoutError:\n        print(\"timed out, moving on\")\n\nasyncio.run(main())",
  "hi": "<code>await asyncio.wait_for(job(), timeout=5)</code>। समय ख़त्म होने पर यह <code>TimeoutError</code> देता है — उसे पकड़िए।",
  "lesson": "async",
  "out": "timed out, moving on"
 },
 {
  "id": "gather-errors",
  "q": "One of 3 jobs in <code>gather</code> fails. How do you still get the other results?",
  "rule": "<code>gather(..., return_exceptions=True)</code>: errors come back <b>in the list</b> instead of stopping everything.",
  "code": "import asyncio\n\nasync def job(n):\n    if n == 2:\n        raise ValueError(\"bad job\")\n    return n * 10\n\nasync def main():\n    res = await asyncio.gather(job(1), job(2), job(3), return_exceptions=True)\n    print([r if not isinstance(r, Exception) else \"error\" for r in res])\n\nasyncio.run(main())",
  "hi": "<code>gather(..., return_exceptions=True)</code>: errors सब कुछ रोकने की जगह <b>list में</b> लौट आते हैं।",
  "lesson": "async",
  "out": "[10, 'error', 30]"
 },
 {
  "id": "compare-versions",
  "q": "Is version <code>1.10.0</code> newer than <code>1.9.2</code>? Why is comparing the strings wrong?",
  "rule": "Strings compare letter by letter, so <code>\"1.10\" &lt; \"1.9\"</code>. Compare the <b>numbers</b>: split on dots into a tuple of ints (or use <code>packaging.version</code>).",
  "code": "a, b = \"1.10.0\", \"1.9.2\"\nprint(a > b)\nnum = lambda v: tuple(int(p) for p in v.split(\".\"))\nprint(num(a) > num(b))",
  "hi": "Strings अक्षर-दर-अक्षर मिलती हैं, इसलिए <code>\"1.10\" &lt; \"1.9\"</code>। <b>Numbers</b> मिलाइए: dots पर split करके ints का tuple बनाइए (या <code>packaging.version</code> लीजिए)।",
  "lesson": "packaging",
  "out": "False\nTrue"
 },
 {
  "id": "semver-bump",
  "q": "Your release fixes a bug / adds a feature / breaks old code. Which part of MAJOR.MINOR.PATCH goes up?",
  "rule": "Bug fix → <b>PATCH</b>. New feature (old code still works) → <b>MINOR</b>, patch back to 0. Breaking change → <b>MAJOR</b>, the rest to 0.",
  "code": "def bump(version, part):\n    major, minor, patch = map(int, version.split(\".\"))\n    if part == \"major\":\n        return f\"{major + 1}.0.0\"\n    if part == \"minor\":\n        return f\"{major}.{minor + 1}.0\"\n    return f\"{major}.{minor}.{patch + 1}\"\n\nprint(bump(\"2.4.1\", \"patch\"), bump(\"2.4.1\", \"minor\"), bump(\"2.4.1\", \"major\"))",
  "hi": "Bug fix → <b>PATCH</b>। नया feature (पुराना code चलता रहे) → <b>MINOR</b>, patch वापस 0। Breaking change → <b>MAJOR</b>, बाक़ी 0।",
  "lesson": "packaging",
  "out": "2.4.2 2.5.0 3.0.0"
 },
 {
  "id": "python-version",
  "q": "Your project needs Python 3.10 or newer. Where do you say so, and how can code check it?",
  "rule": "A venv uses the Python that made it. Write <code>requires-python = \"&gt;=3.10\"</code> in <code>pyproject.toml</code>; in code, <code>sys.version_info &gt;= (3, 10)</code>.",
  "code": "import sys\nprint(sys.version_info >= (3, 10))\nprint(\"major version:\", sys.version_info.major)",
  "hi": "Venv उसी Python को लेता है जिससे वह बना। <code>pyproject.toml</code> में <code>requires-python = \"&gt;=3.10\"</code> लिखिए; code में <code>sys.version_info &gt;= (3, 10)</code>।",
  "lesson": "venv",
  "out": "True\nmajor version: 3"
 },
 {
  "id": "dictreader",
  "q": "Read a CSV so each row is a dict like <code>{\"name\": ..., \"amount\": ...}</code>?",
  "rule": "<code>csv.DictReader(f)</code> uses the header row as keys. The values are still <b>strings</b> — convert before adding.",
  "code": "import csv, io\n\ntext = \"name,amount\\nAsha,120\\nBen,80\\n\"\nrows = list(csv.DictReader(io.StringIO(text)))\nprint(rows[0])\nprint(sum(float(r[\"amount\"]) for r in rows))",
  "hi": "<code>csv.DictReader(f)</code> header row को keys बनाता है। Values अब भी <b>strings</b> हैं — जोड़ने से पहले बदलिए।",
  "lesson": "csv-reports",
  "out": "{'name': 'Asha', 'amount': '120'}\n200.0"
 },
 {
  "id": "quoted-comma",
  "q": "Why does <code>line.split(\",\")</code> break on <code>\"Dubai, UAE\",5</code>?",
  "rule": "A value can contain a comma inside quotes. <code>split</code> does not know that; the <code>csv</code> module does.",
  "code": "import csv\n\nline = '\"Dubai, UAE\",5'\nprint(line.split(\",\"))\nprint(next(csv.reader([line])))",
  "hi": "Quotes के अंदर value में comma हो सकता है। <code>split</code> यह नहीं जानता; <code>csv</code> module जानता है।",
  "lesson": "csv-reports",
  "out": "['\"Dubai', ' UAE\"', '5']\n['Dubai, UAE', '5']"
 },
 {
  "id": "dictwriter",
  "q": "Write a list of dicts to a CSV file, with a header row?",
  "rule": "<code>csv.DictWriter(f, fieldnames=[...])</code>, then <code>writeheader()</code> and <code>writerows(rows)</code>. Open with <code>newline=\"\"</code>.",
  "code": "import csv\n\nrows = [{\"region\": \"North\", \"total\": 180}, {\"region\": \"South\", \"total\": 450}]\nwith open(\"report.csv\", \"w\", newline=\"\") as f:\n    w = csv.DictWriter(f, fieldnames=[\"region\", \"total\"])\n    w.writeheader()\n    w.writerows(rows)\n\nprint(open(\"report.csv\").read().strip())",
  "hi": "<code>csv.DictWriter(f, fieldnames=[...])</code>, फिर <code>writeheader()</code> और <code>writerows(rows)</code>। <code>newline=\"\"</code> के साथ खोलिए।",
  "lesson": "csv-reports",
  "out": "region,total\nNorth,180\nSouth,450"
 },
 {
  "id": "level-numbers",
  "q": "Which messages does a logger set to WARNING show?",
  "rule": "Levels are numbers: DEBUG 10 · INFO 20 · WARNING 30 · ERROR 40 · CRITICAL 50. A logger shows its level <b>and above</b>. The default is WARNING — so <code>info</code> is hidden until you configure logging.",
  "code": "import logging\nprint([logging.DEBUG, logging.INFO, logging.WARNING, logging.ERROR, logging.CRITICAL])",
  "hi": "Levels numbers हैं: DEBUG 10 · INFO 20 · WARNING 30 · ERROR 40 · CRITICAL 50। Logger अपना level <b>और उससे ऊपर</b> दिखाता है। Default WARNING है — इसलिए configure करने तक <code>info</code> छिपा रहता है।",
  "lesson": "logging",
  "out": "[10, 20, 30, 40, 50]"
 },
 {
  "id": "lazy-args",
  "q": "Why write <code>log.debug(\"value %s\", x)</code> and not <code>log.debug(f\"value {x}\")</code>?",
  "rule": "With <code>%s</code> + an argument, the text is built <b>only if</b> the message is shown. An f-string is built every time, even when DEBUG is off.",
  "code": "import logging\n\nclass Big:\n    def __str__(self):\n        print(\"building text...\")\n        return \"big\"\n\nlog = logging.getLogger(\"demo.lazy\")\nlog.setLevel(logging.INFO)\nlog.debug(\"value %s\", Big())    # not built\nlog.debug(f\"value {Big()}\")     # built anyway\nprint(\"done\")",
  "hi": "<code>%s</code> + argument के साथ text <b>तभी</b> बनता है जब message दिखाया जाए। f-string हर बार बनती है, DEBUG बंद हो तब भी।",
  "lesson": "logging",
  "out": "building text...\ndone"
 },
 {
  "id": "exception-traceback",
  "q": "Inside <code>except</code>, how do you log the error <b>with</b> its traceback?",
  "rule": "<code>log.exception(\"what failed\")</code> — it logs at ERROR level and adds the full traceback. <code>log.error(e)</code> keeps only the message.",
  "code": "import io, logging\n\nbuf = io.StringIO()\nlog = logging.Logger(\"app\")       # a fresh logger for this demo\nlog.addHandler(logging.StreamHandler(buf))\ntry:\n    1 / 0\nexcept ZeroDivisionError:\n    log.exception(\"import failed\")\n\nlines = buf.getvalue().splitlines()\nprint(lines[0], \"|\", lines[1], \"|\", lines[-1])",
  "hi": "<code>log.exception(\"what failed\")</code> — यह ERROR level पर log करता है और पूरा traceback जोड़ता है। <code>log.error(e)</code> सिर्फ़ message रखता है।",
  "lesson": "logging",
  "out": "import failed | Traceback (most recent call last): | ZeroDivisionError: division by zero"
 },
 {
  "id": "why-placeholders",
  "q": "Why are f-strings in SQL dangerous? Show it.",
  "rule": "A value with quotes can <b>change the SQL itself</b> (SQL injection). With <code>?</code>, the value is only ever data.",
  "code": "import sqlite3\n\ncon = sqlite3.connect(\":memory:\")\ncon.execute(\"CREATE TABLE users (name TEXT)\")\ncon.execute(\"INSERT INTO users VALUES ('Asha')\")\ncon.execute(\"INSERT INTO users VALUES ('Ben')\")\n\nevil = \"x' OR '1'='1\"\nsql = f\"SELECT * FROM users WHERE name = '{evil}'\"\nprint(sql)\nprint(len(con.execute(sql).fetchall()), \"rows: all!\")\n\nsafe = \"SELECT * FROM users WHERE name = ?\"\nprint(len(con.execute(safe, (evil,)).fetchall()), \"rows\")",
  "hi": "Quotes वाली value <b>SQL को ही बदल</b> सकती है (SQL injection)। <code>?</code> के साथ value हमेशा सिर्फ़ data रहती है।",
  "lesson": "sqlite",
  "out": "SELECT * FROM users WHERE name = 'x' OR '1'='1'\n2 rows: all!\n0 rows"
 },
 {
  "id": "one-param-tuple",
  "q": "<code>con.execute(\"... WHERE name = ?\", (\"Ben\"))</code> fails. Why?",
  "rule": "<code>(\"Ben\")</code> is just a string, so sqlite sees 3 values (B, e, n). One value needs a comma: <code>(\"Ben\",)</code>.",
  "code": "import sqlite3\n\ncon = sqlite3.connect(\":memory:\")\ncon.execute(\"CREATE TABLE users (name TEXT)\")\ncon.execute(\"INSERT INTO users VALUES (?)\", (\"Ben\",))\ntry:\n    con.execute(\"SELECT * FROM users WHERE name = ?\", (\"Ben\"))\nexcept sqlite3.ProgrammingError:\n    print(\"ProgrammingError: wrong number of values\")\nprint(con.execute(\"SELECT * FROM users WHERE name = ?\", (\"Ben\",)).fetchall())",
  "hi": "<code>(\"Ben\")</code> सिर्फ़ string है, इसलिए sqlite 3 values (B, e, n) देखता है। एक value के लिए comma चाहिए: <code>(\"Ben\",)</code>।",
  "lesson": "sqlite",
  "out": "ProgrammingError: wrong number of values\n[('Ben',)]"
 },
 {
  "id": "row-factory",
  "q": "Get rows you can read by <b>column name</b>, like <code>row[\"name\"]</code>?",
  "rule": "Set <code>con.row_factory = sqlite3.Row</code> once. Rows then work by name and by position, and <code>dict(row)</code> gives a dict.",
  "code": "import sqlite3\n\ncon = sqlite3.connect(\":memory:\")\ncon.row_factory = sqlite3.Row\nrow = con.execute(\"SELECT 'Asha' AS name, 90 AS score\").fetchone()\nprint(row[\"name\"], row[1], dict(row))",
  "hi": "एक बार <code>con.row_factory = sqlite3.Row</code> लगाइए। फिर rows नाम और position दोनों से चलती हैं, और <code>dict(row)</code> dict देता है।",
  "lesson": "sqlite",
  "out": "Asha 90 {'name': 'Asha', 'score': 90}"
 },
 {
  "id": "env-flag",
  "q": "<code>DEBUG=false</code> in the environment, but <code>bool(os.environ[\"DEBUG\"])</code> is True. How do you read a yes/no setting?",
  "rule": "Compare the text: <code>os.environ.get(\"DEBUG\", \"false\").lower() in (\"1\", \"true\", \"yes\")</code>. Any non-empty string is True to <code>bool()</code>.",
  "code": "import os\n\nos.environ[\"DEBUG\"] = \"false\"\nprint(bool(os.environ[\"DEBUG\"]))\nprint(os.environ.get(\"DEBUG\", \"false\").lower() in (\"1\", \"true\", \"yes\"))",
  "hi": "Text की तुलना कीजिए: <code>os.environ.get(\"DEBUG\", \"false\").lower() in (\"1\", \"true\", \"yes\")</code>। <code>bool()</code> के लिए हर non-empty string True है।",
  "lesson": "config",
  "out": "True\nFalse"
 },
 {
  "id": "required-secret",
  "q": "A secret like <code>API_KEY</code> is required. <code>.get()</code> or <code>[\"...\"]</code>?",
  "rule": "For a <b>required</b> value, fail early with a clear message (<code>os.environ[\"API_KEY\"]</code> + a helpful error). Use <code>.get(name, default)</code> only when a default is really OK.",
  "code": "import os\n\nos.environ.pop(\"API_KEY\", None)\nprint(os.environ.get(\"API_KEY\", \"not set\"))\ntry:\n    key = os.environ[\"API_KEY\"]\nexcept KeyError:\n    print(\"KeyError: set API_KEY before running\")",
  "hi": "<b>ज़रूरी</b> value के लिए जल्दी और साफ़ message के साथ fail कीजिए (<code>os.environ[\"API_KEY\"]</code> + मददगार error)। <code>.get(name, default)</code> तभी जब default सच में ठीक हो।",
  "lesson": "config",
  "out": "not set\nKeyError: set API_KEY before running"
 },
 {
  "id": "toml-types",
  "q": "Env values are always strings. What about values in a TOML file?",
  "rule": "TOML keeps <b>real types</b>: numbers, true/false, lists. <code>tomllib</code> (open in <code>\"rb\"</code>) gives you an int, not <code>\"5432\"</code>.",
  "code": "import tomllib\n\nwith open(\"settings.toml\", \"w\") as f:\n    f.write('[db]\\nport = 5432\\ndebug = false\\nhosts = [\"a\", \"b\"]\\n')\n\nwith open(\"settings.toml\", \"rb\") as f:\n    cfg = tomllib.load(f)\nprint(cfg[\"db\"][\"port\"] + 1, cfg[\"db\"][\"debug\"], cfg[\"db\"][\"hosts\"])",
  "hi": "TOML <b>असली types</b> रखता है: numbers, true/false, lists। <code>tomllib</code> (<code>\"rb\"</code> में खोलें) आपको int देता है, <code>\"5432\"</code> नहीं।",
  "lesson": "config",
  "out": "5433 False ['a', 'b']"
 },
 {
  "id": "missing-not-zero",
  "q": "Why turn <code>\"N/A\"</code> into <code>None</code> and not <code>0</code>?",
  "rule": "A 0 is a <b>real value</b> — it pulls averages down. Keep missing as <code>None</code>, skip it in maths, and report how many were missing.",
  "code": "raw = [\"120\", \"N/A\", \"\", \"80\"]\nvals = [None if s.strip() in (\"\", \"N/A\") else float(s) for s in raw]\n\ngood = [v for v in vals if v is not None]\nright = sum(good) / len(good)\nwrong = sum(v or 0 for v in vals) / len(vals)\nprint(\"right:\", right, \"| wrong:\", wrong)",
  "hi": "0 एक <b>असली value</b> है — यह averages को नीचे खींचता है। Missing को <code>None</code> रखिए, गणित में छोड़िए, और बताइए कितने missing थे।",
  "lesson": "cleaning",
  "out": "right: 100.0 | wrong: 50.0"
 },
 {
  "id": "money-text",
  "q": "Turn <code>\"$1,200.50\"</code> and the accounting style <code>\"(300)\"</code> into numbers?",
  "rule": "Remove <code>$</code> and <code>,</code>, then <code>float()</code>. Brackets around a number mean <b>negative</b> in finance reports.",
  "code": "def money(s):\n    s = s.strip().replace(\"$\", \"\").replace(\",\", \"\")\n    if s.startswith(\"(\") and s.endswith(\")\"):\n        return -float(s[1:-1])\n    return float(s)\n\nprint([money(x) for x in [\"$1,200.50\", \"(300)\", \" 45 \"]])",
  "hi": "<code>$</code> और <code>,</code> हटाइए, फिर <code>float()</code>। Finance reports में number के चारों ओर brackets का मतलब <b>negative</b> है।",
  "lesson": "cleaning",
  "out": "[1200.5, -300.0, 45.0]"
 },
 {
  "id": "percent-text",
  "q": "One column has <code>\"12.5%\"</code>, another has <code>0.125</code>. How do you make them match?",
  "rule": "Pick <b>one</b> form (a fraction is easiest for maths): strip the <code>%</code> and divide by 100.",
  "code": "def pct(s):\n    s = s.strip()\n    if s.endswith(\"%\"):\n        return float(s[:-1]) / 100\n    return float(s)\n\nprint(pct(\"12.5%\"), pct(\"0.125\"), pct(\"12.5%\") == pct(\"0.125\"))",
  "hi": "<b>एक</b> form चुनिए (गणित के लिए fraction सबसे आसान): <code>%</code> हटाइए और 100 से भाग दीजिए।",
  "lesson": "cleaning",
  "out": "0.125 0.125 True"
 },
 {
  "id": "close-in-loop",
  "q": "You make 50 charts in a loop. Why close each one?",
  "rule": "Every <code>plt.subplots()</code> keeps a figure in memory until you close it. Call <code>plt.close(fig)</code> after <code>savefig</code>.",
  "code": "import matplotlib\nmatplotlib.use(\"Agg\")\nimport matplotlib.pyplot as plt\n\nfor i in range(3):\n    fig, ax = plt.subplots()\n    ax.plot([1, 2])\nprint(len(plt.get_fignums()), \"open\")\nplt.close(\"all\")\nprint(len(plt.get_fignums()), \"open\")",
  "hi": "हर <code>plt.subplots()</code> figure को memory में रखता है, जब तक आप उसे बंद न करें। <code>savefig</code> के बाद <code>plt.close(fig)</code> call कीजिए।",
  "lesson": "charts",
  "out": "3 open\n0 open"
 },
 {
  "id": "bar-labels",
  "q": "Show the number on top of each bar?",
  "rule": "<code>bars = ax.bar(...)</code>, then <code>ax.bar_label(bars)</code>. Readers see the values without guessing from the axis.",
  "code": "import matplotlib\nmatplotlib.use(\"Agg\")\nimport matplotlib.pyplot as plt\n\nfig, ax = plt.subplots()\nbars = ax.bar([\"North\", \"South\"], [120, 450])\nlabels = ax.bar_label(bars)\nprint([t.get_text() for t in labels])\nplt.close(fig)",
  "hi": "<code>bars = ax.bar(...)</code>, फिर <code>ax.bar_label(bars)</code>। पढ़ने वाले axis से अंदाज़ा लगाए बिना values देखते हैं।",
  "lesson": "charts",
  "out": "['120', '450']"
 },
 {
  "id": "barh-order",
  "q": "In <code>ax.barh</code>, the biggest bar ends up at the bottom. How do you put it on top?",
  "rule": "<code>barh</code> draws the <b>first</b> item at the <b>bottom</b>. Sort <b>smallest first</b>, so the biggest comes last — at the top.",
  "code": "sales = {\"North\": 120, \"South\": 450, \"East\": 300}\nitems = sorted(sales.items(), key=lambda kv: kv[1])\nnames = [name for name, value in items]\nprint(names, \"-> top bar:\", names[-1])",
  "hi": "<code>barh</code> <b>पहले</b> item को <b>नीचे</b> बनाता है। <b>सबसे छोटे पहले</b> sort कीजिए, ताकि सबसे बड़ा आख़िर में — ऊपर — आए।",
  "lesson": "charts",
  "out": "['North', 'East', 'South'] -> top bar: South"
 },
 {
  "id": "one-based",
  "q": "In openpyxl, is the first cell <code>ws.cell(row=0, column=0)</code>?",
  "rule": "<b>No</b> — Excel counts from <b>1</b>: <code>ws.cell(row=1, column=1)</code> is A1. <code>ws[\"C2\"]</code> works too.",
  "code": "from openpyxl import Workbook\n\nws = Workbook().active\nprint(ws.cell(row=1, column=1).coordinate, ws.cell(row=2, column=3).coordinate)",
  "hi": "<b>नहीं</b> — Excel <b>1</b> से गिनता है: <code>ws.cell(row=1, column=1)</code> A1 है। <code>ws[\"C2\"]</code> भी चलता है।",
  "lesson": "excel",
  "out": "A1 C2"
 },
 {
  "id": "formula-value",
  "q": "You read a formula cell. Why do you get <code>\"=SUM(...)\"</code> or <code>None</code>, not the total?",
  "rule": "openpyxl reads the <b>formula text</b>. <code>data_only=True</code> reads the value Excel saved last time — <code>None</code> if Excel never opened the file. Do the maths in Python.",
  "code": "from openpyxl import Workbook, load_workbook\n\nwb = Workbook()\nws = wb.active\nws.append([5])\nws.append([7])\nws[\"A3\"] = \"=SUM(A1:A2)\"\nwb.save(\"t.xlsx\")\n\nprint(load_workbook(\"t.xlsx\").active[\"A3\"].value)\nprint(load_workbook(\"t.xlsx\", data_only=True).active[\"A3\"].value)",
  "hi": "openpyxl <b>formula का text</b> पढ़ता है। <code>data_only=True</code> वह value पढ़ता है जो Excel ने पिछली बार save की — अगर Excel ने file कभी नहीं खोली तो <code>None</code>। गणित Python में कीजिए।",
  "lesson": "excel",
  "out": "=SUM(A1:A2)\nNone"
 },
 {
  "id": "number-format",
  "q": "Show <code>1234.5</code> as <code>1,234.50</code> in Excel — but keep it a number?",
  "rule": "Write the <b>number</b> and set <code>cell.number_format = \"#,##0.00\"</code>. Writing the text <code>\"1,234.50\"</code> breaks SUM in Excel.",
  "code": "from openpyxl import Workbook\n\nws = Workbook().active\nws[\"B2\"] = 1234.5\nws[\"B2\"].number_format = \"#,##0.00\"\nprint(ws[\"B2\"].value, type(ws[\"B2\"].value).__name__, ws[\"B2\"].number_format)",
  "hi": "<b>Number</b> लिखिए और <code>cell.number_format = \"#,##0.00\"</code> लगाइए। Text <code>\"1,234.50\"</code> लिखने से Excel में SUM टूट जाता है।",
  "lesson": "excel",
  "out": "1234.5 float #,##0.00"
 },
 {
  "id": "dry-run",
  "q": "How do you test an email script without sending anything?",
  "rule": "A <b>dry run</b>: build the full <code>EmailMessage</code>, then <b>print</b> its To, Subject and content instead of calling <code>send_message</code>.",
  "code": "from email.message import EmailMessage\n\nmsg = EmailMessage()\nmsg[\"To\"] = \"team@example.com\"\nmsg[\"Subject\"] = \"Daily sales report\"\nmsg.set_content(\"Total: 530\")\n\nDRY_RUN = True\nif DRY_RUN:\n    print(msg[\"To\"], \"|\", msg[\"Subject\"], \"|\", msg.get_content().strip())",
  "hi": "<b>Dry run</b>: पूरा <code>EmailMessage</code> बनाइए, फिर <code>send_message</code> की जगह उसका To, Subject और content <b>print</b> कीजिए।",
  "lesson": "email-reports",
  "out": "team@example.com | Daily sales report | Total: 530"
 },
 {
  "id": "content-types",
  "q": "What happens to the email type when you add an HTML version, then a file?",
  "rule": "Text only → <code>text/plain</code>. + <code>add_alternative</code> (HTML) → <code>multipart/alternative</code>. + <code>add_attachment</code> → <code>multipart/mixed</code>. Always keep the plain text too.",
  "code": "from email.message import EmailMessage\n\nmsg = EmailMessage()\nmsg.set_content(\"Total: 530\")\nprint(msg.get_content_type())\nmsg.add_alternative(\"<b>Total: 530</b>\", subtype=\"html\")\nprint(msg.get_content_type())\nmsg.add_attachment(b\"region,total\\n\", maintype=\"text\", subtype=\"csv\", filename=\"r.csv\")\nprint(msg.get_content_type())",
  "hi": "सिर्फ़ text → <code>text/plain</code>। + <code>add_alternative</code> (HTML) → <code>multipart/alternative</code>। + <code>add_attachment</code> → <code>multipart/mixed</code>। Plain text भी हमेशा रखिए।",
  "lesson": "email-reports",
  "out": "text/plain\nmultipart/alternative\nmultipart/mixed"
 },
 {
  "id": "to-once",
  "q": "You set <code>msg[\"To\"]</code> a second time. What happens?",
  "rule": "An error — a message may have only <b>one</b> To header. Put all addresses in one string (<code>\", \".join(...)</code>), or <code>del msg[\"To\"]</code> before setting it again.",
  "code": "from email.message import EmailMessage\n\nmsg = EmailMessage()\nmsg[\"To\"] = \", \".join([\"a@example.com\", \"b@example.com\"])\ntry:\n    msg[\"To\"] = \"c@example.com\"\nexcept ValueError:\n    print(\"ValueError: To is already set\")\ndel msg[\"To\"]\nmsg[\"To\"] = \"c@example.com\"\nprint(msg[\"To\"])",
  "hi": "Error — message में सिर्फ़ <b>एक</b> To header हो सकता है। सारे addresses एक string में रखिए (<code>\", \".join(...)</code>), या दोबारा set करने से पहले <code>del msg[\"To\"]</code>।",
  "lesson": "email-reports",
  "out": "ValueError: To is already set\nc@example.com"
 },
 {
  "id": "params-not-glue",
  "q": "You search for <code>pen &amp; cup</code>. Why not build the URL with an f-string?",
  "rule": "Spaces and <code>&amp;</code> must be <b>encoded</b>, or the server reads the wrong values. Pass <code>params={...}</code> to <code>requests.get</code> — it encodes for you (like <code>urlencode</code>).",
  "code": "from urllib.parse import urlencode\n\nq = \"pen & cup\"\nprint(f\"q={q}&page=2\")                  # broken\nprint(urlencode({\"q\": q, \"page\": 2}))  # safe",
  "hi": "Spaces और <code>&amp;</code> को <b>encode</b> करना ज़रूरी है, वरना server ग़लत values पढ़ता है। <code>requests.get</code> को <code>params={...}</code> दीजिए — यह आपके लिए encode करता है (<code>urlencode</code> की तरह)।",
  "lesson": "apis",
  "out": "q=pen & cup&page=2\nq=pen+%26+cup&page=2"
 },
 {
  "id": "backoff",
  "q": "A call got 429 (too many requests). How long do you wait before each retry?",
  "rule": "Wait longer each time — <b>1, 2, 4, 8</b> seconds (exponential backoff) — and give up after a few tries. If the server sends <code>Retry-After</code>, use that.",
  "code": "def should_retry(status):\n    return status == 429 or 500 <= status < 600\n\nprint([s for s in [200, 400, 404, 429, 500, 503] if should_retry(s)])\nprint([2 ** attempt for attempt in range(4)])",
  "hi": "हर बार ज़्यादा रुकिए — <b>1, 2, 4, 8</b> seconds (exponential backoff) — और कुछ कोशिशों के बाद रुक जाइए। Server <code>Retry-After</code> भेजे तो वही लीजिए।",
  "lesson": "apis",
  "out": "[429, 500, 503]\n[1, 2, 4, 8]"
 },
 {
  "id": "nested-get",
  "q": "The JSON <i>sometimes</i> has no <code>user</code> or no <code>email</code>. How do you read it safely?",
  "rule": "Chain <code>.get</code> with an empty dict as the middle default: <code>data.get(\"user\", {}).get(\"email\", \"none\")</code>.",
  "code": "responses = [{\"user\": {\"email\": \"a@example.com\"}}, {\"user\": {}}, {}]\nfor data in responses:\n    print(data.get(\"user\", {}).get(\"email\", \"none\"))",
  "hi": "<code>.get</code> को जोड़िए, बीच वाला default खाली dict हो: <code>data.get(\"user\", {}).get(\"email\", \"none\")</code>।",
  "lesson": "apis",
  "out": "a@example.com\nnone\nnone"
 },
 {
  "id": "argparse-test",
  "q": "How do you test your argparse setup without a terminal?",
  "rule": "Pass a <b>list</b> to <code>parse_args([...])</code>. <code>type=int</code> converts the text for you.",
  "code": "import argparse\n\np = argparse.ArgumentParser()\np.add_argument(\"file\")\np.add_argument(\"--top\", type=int, default=5)\nargs = p.parse_args([\"sales.csv\", \"--top\", \"3\"])\nprint(args.file, args.top, type(args.top).__name__)",
  "hi": "<code>parse_args([...])</code> को एक <b>list</b> दीजिए। <code>type=int</code> आपके लिए text बदल देता है।",
  "lesson": "cli",
  "out": "sales.csv 3 int"
 },
 {
  "id": "store-true",
  "q": "Add an on/off switch like <code>--dry-run</code>?",
  "rule": "<code>add_argument(\"--dry-run\", action=\"store_true\")</code>: False when missing, True when given. The dash becomes an underscore: <code>args.dry_run</code>.",
  "code": "import argparse\n\np = argparse.ArgumentParser()\np.add_argument(\"--dry-run\", action=\"store_true\")\nprint(p.parse_args([]).dry_run, p.parse_args([\"--dry-run\"]).dry_run)",
  "hi": "<code>add_argument(\"--dry-run\", action=\"store_true\")</code>: न दें तो False, दें तो True। Dash underscore बन जाता है: <code>args.dry_run</code>।",
  "lesson": "cli",
  "out": "False True"
 },
 {
  "id": "argparse-exit-2",
  "q": "The user types <code>--top abc</code>. What does argparse do?",
  "rule": "It prints a usage error to stderr and <b>exits with code 2</b> (<code>SystemExit</code>). In a test, catch <code>SystemExit</code> and check <code>e.code</code>.",
  "code": "import argparse, contextlib, io\n\np = argparse.ArgumentParser(prog=\"report\")\np.add_argument(\"--top\", type=int)\nwith contextlib.redirect_stderr(io.StringIO()):     # hide the usage text\n    try:\n        p.parse_args([\"--top\", \"abc\"])\n    except SystemExit as e:\n        print(\"exit code:\", e.code)",
  "hi": "यह stderr पर usage error print करता है और <b>code 2 के साथ exit</b> करता है (<code>SystemExit</code>)। Test में <code>SystemExit</code> पकड़िए और <code>e.code</code> जाँचिए।",
  "lesson": "cli",
  "out": "exit code: 2"
 },
 {
  "id": "no-secrets-out",
  "q": "Your User model has a <code>password</code>. How do you make sure the API never returns it?",
  "rule": "Return a separate <b>output model</b> without it (<code>response_model=UserOut</code>), or dump with <code>exclude={\"password\"}</code>.",
  "code": "from pydantic import BaseModel\n\nclass User(BaseModel):\n    name: str\n    password: str\n\nu = User(name=\"Asha\", password=\"s3cret\")\nprint(u.model_dump(exclude={\"password\"}))",
  "hi": "उसके बिना एक अलग <b>output model</b> लौटाइए (<code>response_model=UserOut</code>), या <code>exclude={\"password\"}</code> के साथ dump कीजिए।",
  "lesson": "fastapi",
  "out": "{'name': 'Asha'}"
 },
 {
  "id": "int-parsing",
  "q": "A field is <code>qty: int</code>. Which inputs pass: <code>\"5\"</code>? <code>\"5.5\"</code>?",
  "rule": "<code>\"5\"</code> passes and becomes 5. <code>\"5.5\"</code> fails (<code>int_parsing</code>) — Pydantic never silently cuts decimals. In FastAPI that is a 422.",
  "code": "from pydantic import BaseModel, ValidationError\n\nclass Line(BaseModel):\n    qty: int\n\nprint(Line(qty=\"5\").qty)\ntry:\n    Line(qty=\"5.5\")\nexcept ValidationError as e:\n    print(e.errors()[0][\"type\"])",
  "hi": "<code>\"5\"</code> pass होता है और 5 बनता है। <code>\"5.5\"</code> fail होता है (<code>int_parsing</code>) — Pydantic चुपचाप decimals नहीं काटता। FastAPI में यह 422 है।",
  "lesson": "fastapi",
  "out": "5\nint_parsing"
 },
 {
  "id": "which-status",
  "q": "Not found? Not logged in? Logged in but not allowed? Which status codes?",
  "rule": "<b>404</b> not found · <b>401</b> not logged in · <b>403</b> not allowed · <b>422</b> bad input (FastAPI does this one for you). Raise <code>HTTPException(status_code=...)</code> for the others.",
  "code": "from http import HTTPStatus\n\nfor code in (404, 401, 403):\n    print(code, HTTPStatus(code).phrase)",
  "hi": "<b>404</b> नहीं मिला · <b>401</b> login नहीं · <b>403</b> अनुमति नहीं · <b>422</b> ग़लत input (यह FastAPI ख़ुद करता है)। बाक़ी के लिए <code>HTTPException(status_code=...)</code> raise कीजिए।",
  "lesson": "fastapi",
  "out": "404 Not Found\n401 Unauthorized\n403 Forbidden"
 },
 {
  "id": "shlex-split",
  "q": "You have a command as one string. How do you turn it into the list <code>subprocess.run</code> wants?",
  "rule": "<code>shlex.split(cmd)</code> splits like a shell does — text in quotes stays <b>one</b> item. <code>cmd.split()</code> breaks it.",
  "code": "import shlex\n\ncmd = 'git commit -m \"first try\"'\nprint(cmd.split())\nprint(shlex.split(cmd))",
  "hi": "<code>shlex.split(cmd)</code> shell की तरह बाँटता है — quotes वाला text <b>एक</b> item रहता है। <code>cmd.split()</code> उसे तोड़ देता है।",
  "lesson": "subprocess",
  "out": "['git', 'commit', '-m', '\"first', 'try\"']\n['git', 'commit', '-m', 'first try']"
 },
 {
  "id": "why-no-shell",
  "q": "Why avoid <code>shell=True</code> with a file name that came from a user?",
  "rule": "A shell treats <code>;</code> <code>&amp;&amp;</code> <code>|</code> as <b>new commands</b>. With a list (no shell) they are just text. If you truly need a shell, wrap user text in <code>shlex.quote()</code>.",
  "code": "import shlex\n\nname = \"report.csv; rm -rf ~\"\nprint([\"wc\", \"-l\", name])          # safe: one argument\nprint(\"wc -l \" + shlex.quote(name)) # quoted for a shell",
  "hi": "Shell <code>;</code> <code>&amp;&amp;</code> <code>|</code> को <b>नए commands</b> मानता है। List के साथ (shell नहीं) ये सिर्फ़ text हैं। Shell सच में चाहिए तो user text को <code>shlex.quote()</code> में लपेटिए।",
  "lesson": "subprocess",
  "out": "['wc', '-l', 'report.csv; rm -rf ~']\nwc -l 'report.csv; rm -rf ~'"
 },
 {
  "id": "called-process-error",
  "q": "With <code>check=True</code>, the program fails. What do you get, and what is inside?",
  "rule": "A <code>CalledProcessError</code> with <code>.returncode</code>, <code>.stdout</code> and <code>.stderr</code> (when you used <code>capture_output=True</code>). Log the stderr — it says why.",
  "code": "import subprocess\n\nresult = subprocess.CompletedProcess(\n    args=[\"convert\", \"in.pdf\"], returncode=1,\n    stdout=\"\", stderr=\"in.pdf: file not found\")\ntry:\n    result.check_returncode()   # what check=True does\nexcept subprocess.CalledProcessError as e:\n    print(e.returncode, \"|\", e.stderr)",
  "hi": "एक <code>CalledProcessError</code>, जिसमें <code>.returncode</code>, <code>.stdout</code> और <code>.stderr</code> होते हैं (जब <code>capture_output=True</code> लगाया हो)। Stderr log कीजिए — वह बताता है क्यों।",
  "lesson": "subprocess",
  "out": "1 | in.pdf: file not found"
 }
];
})(window.SD);
