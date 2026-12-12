// Stage 6 (continued) — Python at work: text patterns (re) and dates & times (datetime, zoneinfo).
(function (SD) {
  'use strict';
  const R = SD.pyR;
  SD.pyAdd([
    // ------------------------------------------------------------------
    {
      id: 'regex', stage: 'work', e: '🔎', level: 3,
      title: 'Regular expressions: find patterns in text',
      one: 'A <b>regular expression</b> (regex) describes the <b>shape</b> of text: “ORD- then five digits”, “something@something.something”. The <code>re</code> module finds, checks, extracts and replaces text that has that shape.',
      why: 'Order numbers in emails, dates in log files, phone numbers in a CSV with messy formats: string methods cannot say “any five digits”. A one-line regex can. It is also how log analysers, form validators and data cleaners work.',
      remember: 'Always write patterns as raw strings: <code>r"\\d+"</code>. <code>re.search</code> = find the first match anywhere; <code>re.fullmatch</code> = the whole string must match; <code>re.findall</code> / <code>re.finditer</code> = all matches; <code>re.sub</code> = replace.',
      analogy: { e: '🧩', t: 'A regex is a stencil with holes in a certain shape. You slide it along the text; wherever the text fits the holes, you have a match. <code>\\d</code> is a hole for one digit, <code>{5}</code> means “five of those holes in a row”.' },
      sections: [
        { h: 'search, fullmatch, findall', p: 'The three questions you ask most: is it somewhere in the text? Is the <b>whole</b> text like this? Give me every match.',
          code: R`
import re

msg = "Hi, my order ORD-10293 arrived broken. Old order: ORD-10002."

m = re.search(r"ORD-\d{5}", msg)          # first match anywhere, or None
print(m.group(), "at position", m.start())

print(re.findall(r"ORD-\d{5}", msg))       # every match, as a list of strings

for code in ["ORD-10293", "ORD-102", "xORD-10293"]:
    print(code, bool(re.fullmatch(r"ORD-\d{5}", code)))`, out: "ORD-10293 at position 13\n['ORD-10293', 'ORD-10002']\nORD-10293 True\nORD-102 False\nxORD-10293 False",
          tip: 'Validate user input with <code>fullmatch</code>. <code>search</code> would accept “xORD-10293-hello” because the pattern is <b>inside</b> it.' },
        { h: 'The regex lab', p: 'One text, many patterns. Pick one to see what it matches and how. Then type your own — the yellow marks update as you type.',
          widget: { id: 'regexlab', title: 'Regex lab', try: 'compare <b>or (anywhere)</b> with <b>or (whole word)</b>. Then change the order pattern to <code>ORD-\\d+</code>: what new match appears?' } },
        { h: 'Which tool for this text?', p: 'Regex is powerful, but often <b>not</b> the simplest answer. For each office job, pick the simplest tool that does it right — then see the real output, and what goes wrong with the other choice.',
          widget: 'texttool' },
        { h: 'The building blocks', p: '<code>\\d</code> digit · <code>\\w</code> letter/digit/_ · <code>\\s</code> space/tab/newline · <code>.</code> any character · <code>[abc]</code> one of a, b, c · <code>[^abc]</code> anything else. Repeat: <code>*</code> 0+ · <code>+</code> 1+ · <code>?</code> 0 or 1 · <code>{3}</code> exactly 3 · <code>{2,4}</code> 2 to 4. Position: <code>^</code> start · <code>$</code> end · <code>\\b</code> word edge. Groups: <code>(...)</code> capture · <code>(?:...)</code> group only · <code>a|b</code> either.',
          code: R`
import re

tests = ["2026-03-04", "4/3/2026", "2026-3-4", "March 4"]
iso = r"\d{4}-\d{2}-\d{2}"
loose = r"\d{4}-\d{1,2}-\d{1,2}"

for t in tests:
    print(f"{t:12} iso={bool(re.fullmatch(iso, t))!s:5} loose={bool(re.fullmatch(loose, t))}")`, out: '2026-03-04   iso=True  loose=True\n4/3/2026     iso=False loose=False\n2026-3-4     iso=False loose=True\nMarch 4      iso=False loose=False' },
        { h: 'Extract parts with groups', p: 'Brackets <b>capture</b> parts of the match. Give them names with <code>(?P&lt;name&gt;...)</code> and read them like a dict.',
          code: R`
import re

line = '10.0.0.2 [12/Dec/2026:10:00:07] "GET /api/orders HTTP/1.1" 500 2.300'
pattern = r'(?P<ip>\S+) \[(?P<time>[^\]]+)\] "(?P<method>\w+) (?P<path>\S+)[^"]*" (?P<status>\d{3}) (?P<secs>[\d.]+)'

m = re.match(pattern, line)
print(m["path"], m["status"], float(m["secs"]))
print(m.groupdict())`, out: "/api/orders 500 2.3\n{'ip': '10.0.0.2', 'time': '12/Dec/2026:10:00:07', 'method': 'GET', 'path': '/api/orders', 'status': '500', 'secs': '2.300'}",
          tip: 'This is the pattern from the Log analyser project. Groups always give <b>strings</b> — convert numbers yourself.' },
        { h: 'Clean and hide data with sub', p: '<code>re.sub(pattern, replacement, text)</code> replaces every match. The replacement can use groups (<code>\\1</code>) or be a function.',
          code: R`
import re

phones = ["+44 20 7946 0958", "(020) 7946-0958", "020.7946.0958"]
for p in phones:
    print(re.sub(r"\D", "", p))                  # \D = NOT a digit → remove

text = "Contact asha.rao@example.com or ben@shop.co.uk"
print(re.sub(r"([\w.+-])[\w.+-]*@", r"\1***@", text))   # hide most of the name

print(re.sub(r"\s+", " ", "too     many    spaces\n\there").strip())`, out: '442079460958\n02079460958\n02079460958\nContact a***@example.com or b***@shop.co.uk\ntoo many spaces here' },
        { h: 'Long patterns: compile and VERBOSE', p: 'For a pattern you use many times, <code>re.compile</code> it once. <code>re.VERBOSE</code> lets you spread it over lines with comments — future-you will thank you.',
          code: R`
import re

PRICE = re.compile(r"""
    (?P<currency>[$€£])     # one currency sign
    (?P<amount>\d+          # whole part
    (?:\.\d{2})?)           # optional .cents
""", re.VERBOSE)

for text in ["Total: $4.50", "Fee £12", "Price 7 EUR"]:
    m = PRICE.search(text)
    print(text, "→", (m["currency"], float(m["amount"])) if m else None)`, out: "Total: $4.50 → ('$', 4.5)\nFee £12 → ('£', 12.0)\nPrice 7 EUR → None" },
      ],
      gotchas: [
        'Without <code>r"..."</code>, Python reads <code>"\\b"</code> as a backspace character and your pattern silently breaks. Always use raw strings.',
        '<code>.</code> matches any character — to match a real dot write <code>\\.</code>. Same for <code>$ + ? * ( ) [ ]</code>.',
        '<code>.*</code> is <b>greedy</b>: it takes as much as possible. <code>.*?</code> takes as little as possible.',
        '<code>re.match</code> only checks the <b>start</b> of the text; <code>re.search</code> looks everywhere. Most people want search or fullmatch.',
        'Do not parse HTML, JSON or CSV with regex — use their parsers. And if <code>str.startswith</code> / <code>in</code> / <code>split</code> is enough, prefer it.',
      ],
      tryit: [
        { task: 'Find every hashtag (like <code>#python</code>) in <code>"Loving #python and #regex! #2026"</code>.', hint: '<code>r"#\\w+"</code>', sol: 'import re\nprint(re.findall(r"#\\w+", "Loving #python and #regex! #2026"))', lang: 'py' },
        { task: 'Check UK-style postcodes <code>SW1A 1AA</code> and <code>EC1 4XY</code> with a simple pattern: 2–4 letters/digits, a space, a digit, two letters.', sol: 'import re\nfor pc in ["SW1A 1AA", "EC1 4XY", "12345"]:\n    print(pc, bool(re.fullmatch(r"[A-Z0-9]{2,4} \\d[A-Z]{2}", pc)))', lang: 'py' },
        { task: 'Turn <code>"2026-03-04"</code> into <code>"04/03/2026"</code> with <code>re.sub</code> and groups.', hint: '<code>r"(\\d{4})-(\\d{2})-(\\d{2})"</code> → <code>r"\\3/\\2/\\1"</code>', sol: 'import re\nprint(re.sub(r"(\\d{4})-(\\d{2})-(\\d{2})", r"\\3/\\2/\\1", "2026-03-04"))', lang: 'py' },
      ],
      quiz: [
        { q: 'Which function checks that the <b>whole</b> string has the pattern?', opts: ['re.fullmatch', 're.search', 're.findall', 're.sub'], a: 0, why: 'search succeeds if the pattern is anywhere inside.' },
        { q: 'What does <code>\\d{3}</code> match?', opts: ['Exactly three digits', 'The letter d three times', 'Up to three digits', 'The number 3'], a: 0, why: '\\d is a digit; {3} repeats it exactly three times.' },
        { q: 'Why write <code>r"\\bpen\\b"</code> instead of <code>"\\bpen\\b"</code>?', opts: ['Without r, \\b becomes a backspace character', 'r makes it faster', 'r means regex mode', 'No reason'], a: 0, why: 'Raw strings keep backslashes for the regex engine.' },
        { q: 'How do you match a real dot?', opts: ['\\.', '.', '[dot]', '\\d'], a: 0, why: 'A plain dot means “any character”.' },
      ],
      keywords: ['re', 'regex', 'pattern', 'search', 'match', 'fullmatch', 'findall', 'finditer', 'sub', 'group', 'named group', 'raw string', '\\d \\w \\s', 'quantifier', 'greedy', 're.VERBOSE', 're.MULTILINE'],
      docs: [['Regular expression HOWTO', 'https://docs.python.org/3/howto/regex.html'], ['re module', 'https://docs.python.org/3/library/re.html'], ['regex101 (test patterns, choose “Python”)', 'https://regex101.com/']],
      related: ['strings', 'csv-reports', 'logging'],
    },
    // ------------------------------------------------------------------
    {
      id: 'datetime', stage: 'work', e: '🗓️', level: 2,
      title: 'Dates and times: datetime, timedelta, time zones',
      one: '<code>datetime</code> holds a date and time; <code>timedelta</code> is a duration you can add or subtract. Turn text into dates with <code>strptime</code> / <code>fromisoformat</code>, and dates into text with <code>strftime</code>. Use <code>zoneinfo</code> for time zones.',
      why: 'Deadlines, “invoices older than 30 days”, shift rotas, meeting times for a team in London and Pune — date maths by hand goes wrong at month ends, leap years and clock changes. Python gets it right.',
      remember: 'Never add days to a date by hand — add a <code>timedelta</code>. Store and send dates as ISO text (<code>2026-03-04T09:30:00+00:00</code>). Use time-zone-aware datetimes whenever people in different places are involved.',
      analogy: { e: '📅', t: 'A <code>datetime</code> is a pin in a calendar. A <code>timedelta</code> is a piece of string of a certain length: lay it from the pin and you find the new pin. A time zone is the wall clock in a city — the same pin shows different times on different walls.' },
      sections: [
        { h: 'Today, a date, a duration', p: '<code>date</code> = day only; <code>datetime</code> = day + time; <code>timedelta</code> = a length of time.',
          code: R`
from datetime import date, datetime, timedelta

invoice = date(2026, 1, 28)
due = invoice + timedelta(days=30)
print("due:", due, due.strftime("%A"))

meeting = datetime(2026, 3, 4, 9, 30)
print(meeting + timedelta(hours=1, minutes=45))
print((date(2026, 12, 25) - date(2026, 3, 4)).days, "days to Christmas")
print(date(2028, 2, 28) + timedelta(days=1))          # a leap year`, out: 'due: 2026-02-27 Friday\n2026-03-04 11:15:00\n296 days to Christmas\n2028-02-29',
          tip: '<code>date.today()</code> and <code>datetime.now()</code> give the current moment — they are left out here so the output never changes.' },
        { h: 'Move through time', p: 'Slide days and hours from Saturday 28 March 2026, 09:30. Pick a format.',
          widget: { id: 'dtcalc', title: 'timedelta and strftime', try: 'set <b>days = 4</b>: which month are you in? Then set days to <b>-1</b> with <b>hours = 0</b> and read the “difference” line.' } },
        { h: 'Text → date → text', p: '<code>strptime</code> reads text with a format you describe; <code>strftime</code> writes one. For ISO text, <code>fromisoformat</code> needs no format at all.',
          code: R`
from datetime import datetime

uk = datetime.strptime("04/03/2026 14:05", "%d/%m/%Y %H:%M")
us = datetime.strptime("03/04/2026 2:05 PM", "%m/%d/%Y %I:%M %p")
print(uk == us, uk)

iso = datetime.fromisoformat("2026-03-04T14:05:00")
print(iso.strftime("%d %b %Y at %H:%M"), "|", iso.isoformat())

try:
    datetime.strptime("31/02/2026", "%d/%m/%Y")
except ValueError as e:
    print("bad date:", e)`, out: 'True 2026-03-04 14:05:00\n04 Mar 2026 at 14:05 | 2026-03-04T14:05:00\nbad date: day is out of range for month',
          tip: 'Common codes: <code>%Y</code> 2026 · <code>%m</code> 03 · <code>%d</code> 04 · <code>%H</code> 14 · <code>%M</code> 05 · <code>%A</code> Wednesday · <code>%b</code> Mar · <code>%I %p</code> 02 PM. (Python 3.14+ words the error more exactly: <i>day 31 must be in range 1..28 for month 2 in year 2026</i>.)' },
        { h: 'Time zones: plan a meeting', p: 'A meeting at a fixed <b>London</b> time — what time is it for the rest of the team? Watch March, when the USA and the UK change their clocks on <b>different</b> dates.',
          widget: { id: 'tzplan', title: 'Meeting planner', try: 'pick <b>Fri 13 Mar</b> at 14:00: how many hours apart are London and New York? Then pick <b>Fri 6 Mar</b>. Which hour works for all five cities?' } },
        { h: 'Aware vs naive', p: 'A <b>naive</b> datetime has no time zone — Python cannot know which moment it is. An <b>aware</b> one has <code>tzinfo</code>. Keep UTC inside your program and convert only for display.',
          code: R`
from datetime import datetime, timezone
from zoneinfo import ZoneInfo

naive = datetime(2026, 7, 1, 9, 0)
aware = datetime(2026, 7, 1, 9, 0, tzinfo=ZoneInfo("Asia/Dubai"))
print(naive.tzinfo, "|", aware.tzinfo, aware.utcoffset())

utc = aware.astimezone(timezone.utc)
print("stored:", utc.isoformat())
print("shown in Pune:", utc.astimezone(ZoneInfo("Asia/Kolkata")).strftime("%H:%M"))

try:
    print(aware - naive)
except TypeError as e:
    print("TypeError:", e)`, out: 'None | Asia/Dubai 4:00:00\nstored: 2026-07-01T05:00:00+00:00\nshown in Pune: 10:30\nTypeError: can\'t subtract offset-naive and offset-aware datetimes' },
        { h: 'Work-day maths', p: 'A real task: the date 10 <b>working</b> days from now, skipping weekends and holidays. A small loop with <code>weekday()</code> (Monday = 0 … Sunday = 6).',
          code: R`
from datetime import date, timedelta

HOLIDAYS = {date(2026, 4, 3), date(2026, 4, 6)}       # Good Friday, Easter Monday (UK)

def add_working_days(start, n):
    day = start
    while n > 0:
        day += timedelta(days=1)
        if day.weekday() < 5 and day not in HOLIDAYS:
            n -= 1
    return day

start = date(2026, 3, 30)
print(add_working_days(start, 10), add_working_days(start, 10).strftime("%A"))`, out: '2026-04-15 Wednesday',
          tip: 'For measuring how long code takes, use <code>time.perf_counter()</code>, not datetime — it is precise and never jumps when the clock changes.' },
      ],
      gotchas: [
        '<code>datetime.now()</code> is naive local time. On a server it may be UTC, on your laptop not — use <code>datetime.now(timezone.utc)</code>.',
        'Comparing or subtracting naive and aware datetimes raises <code>TypeError</code>. Pick one style (aware) and stick to it.',
        '<code>"%m"</code> is month, <code>"%M"</code> is minute. Mixing them up gives wrong dates without any error.',
        '04/03/2026 is 4 March in the UK and April 3 in the USA. Use ISO (2026-03-04) in files, APIs and file names.',
        '“Add one month” is not a timedelta (months have 28–31 days). Decide the rule yourself, or use <code>dateutil.relativedelta</code>.',
      ],
      tryit: [
        { task: 'How many days old is an invoice dated 2026-01-15 on 2026-03-04? Is it over 30 days?', sol: 'from datetime import date\n\nage = (date(2026, 3, 4) - date(2026, 1, 15)).days\nprint(age, age > 30)', lang: 'py' },
        { task: 'Parse <code>"12 Dec 2026 18:30"</code> and print it as ISO.', hint: '"%d %b %Y %H:%M"', sol: 'from datetime import datetime\n\nprint(datetime.strptime("12 Dec 2026 18:30", "%d %b %Y %H:%M").isoformat())', lang: 'py' },
        { task: 'Print the next 3 Mondays after 2026-03-04.', sol: 'from datetime import date, timedelta\n\nday = date(2026, 3, 4)\nday += timedelta(days=(7 - day.weekday()) % 7 or 7)\nfor _ in range(3):\n    print(day)\n    day += timedelta(weeks=1)', lang: 'py' },
      ],
      quiz: [
        { q: 'How do you get the date 90 days after <code>d</code>?', opts: ['d + timedelta(days=90)', 'd + 90', 'd.add(90)', 'date(d.year, d.month + 3, d.day)'], a: 0, why: 'timedelta handles month and year ends.' },
        { q: 'Which turns the text "2026-03-04" into a date most simply?', opts: ['date.fromisoformat("2026-03-04")', 'date("2026-03-04")', 'int("2026-03-04")', 'strftime'], a: 0, why: 'ISO text needs no format string.' },
        { q: 'What is <code>datetime(2026, 7, 1, 9, 0)</code> with no tzinfo called?', opts: ['Naive', 'Aware', 'UTC', 'Local'], a: 0, why: 'It has no time zone, so it is not a precise moment.' },
        { q: 'In a strftime format, what is <code>%M</code>?', opts: ['Minutes', 'Month', 'Monday', 'Midnight'], a: 0, why: '%m is the month; %M is the minute.' },
      ],
      keywords: ['datetime', 'date', 'timedelta', 'strftime', 'strptime', 'fromisoformat', 'isoformat', 'weekday', 'zoneinfo', 'ZoneInfo', 'timezone.utc', 'naive', 'aware', 'UTC', 'DST'],
      docs: [['datetime module', 'https://docs.python.org/3/library/datetime.html'], ['strftime codes', 'https://docs.python.org/3/library/datetime.html#format-codes'], ['zoneinfo', 'https://docs.python.org/3/library/zoneinfo.html']],
      related: ['numbers', 'csv-reports', 'regex', 'logging'],
    },
  ]);
})(window.SD);
