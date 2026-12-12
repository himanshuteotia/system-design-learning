// Stage 1 — First steps: run Python, variables, types, strings, numbers, if/else, loops.
(function (SD) {
  'use strict';
  const R = SD.pyR;
  SD.pyAdd([
    // ------------------------------------------------------------------
    {
      id: 'start', stage: 'basics', e: '👋', level: 1,
      title: 'Hello, Python: run your first program',
      one: 'Python reads your file from top to bottom and runs one line at a time. Install it, open a terminal, and run <code>print()</code>.',
      why: 'Python is the most used language for scripts, data work, automation, web APIs and AI. The syntax is short and close to English, so you spend your time on the problem, not on brackets.',
      remember: 'Python runs your code top to bottom, one line at a time. Indentation (spaces at the start of a line) is part of the code.',
      analogy: { e: '🍳', t: 'A Python file is like a <b>recipe</b>. The cook (the Python interpreter) reads step 1, does it, then step 2, and so on. If a step makes no sense, the cook stops and tells you the line number.' },
      sections: [
        { h: 'Install and check', p: 'On a Mac, Python 3 is often already there. On Windows, install it from <b>python.org</b> and tick “Add python.exe to PATH”. Then open a terminal and check the version. Use <b>Python 3.10 or newer</b>. Python 2 is dead — ignore any tutorial that uses it.',
          code: R`
python3 --version      # Mac / Linux
py --version           # Windows
# Python 3.12.4  ← any 3.10+ is fine`, lang: 'sh' },
        { h: 'Your first program', p: '<code>print()</code> shows a value on the screen. Text goes inside quotes. You can print many things at once: Python puts a space between them. Press <b>▶ Run</b> — this runs real Python in your browser.',
          code: R`
print("Hello, Python!")
print("2 + 3 =", 2 + 3)
print("I", "like", "tea", sep="-")`, out: 'Hello, Python!\n2 + 3 = 5\nI-like-tea' },
        { h: 'Two ways to run Python', p: '<b>1. The REPL</b> (an interactive shell): type <code>python3</code>, then type a line and press Enter. Good for quick tests. Type <code>exit()</code> to leave.<br><b>2. A file</b>: save code in <code>hello.py</code> and run <code>python3 hello.py</code>. This is how real programs run.',
          code: R`
$ python3
>>> 2 + 2
4
>>> "hi" * 3
'hihihi'
>>> exit()

$ python3 hello.py
Hello, Python!`, lang: 'text' },
        { h: 'Comments and indentation', p: 'A <code>#</code> starts a <b>comment</b>: Python ignores the rest of the line. Use comments to say <i>why</i>, not <i>what</i>.<br>Python uses <b>indentation</b> (4 spaces) to group lines into a block. Other languages use <code>{ }</code>. Wrong indentation is an error, not just bad style.',
          code: R`
# This line is a comment. Python skips it.
age = 20
if age >= 18:
    print("adult")      # 4 spaces: inside the if
    print("can vote")   # same block
print("done")           # no spaces: after the if`, out: 'adult\ncan vote\ndone',
          tip: 'Set your editor (VS Code is a good choice) to insert 4 spaces when you press Tab. Never mix tabs and spaces.' },
        { h: 'What happens when you run a file', p: 'You do not need to compile anything. Click each layer to see what Python does for you.',
          widget: { id: 'stack', title: 'From your file to the result', opts: { intro: 'click each layer, from top to bottom.', layers: [
            { e: '📝', name: 'hello.py', tag: 'you write', text: 'Plain text with Python code. You can open it in any editor.' },
            { e: '🔍', name: 'Parse', tag: 'syntax check', text: 'Python reads the whole file and checks the grammar. A missing <code>:</code> or a wrong indent stops everything here with a <b>SyntaxError</b> — nothing runs.' },
            { e: '⚙️', name: 'Bytecode', tag: '.pyc', text: 'The code is turned into simple steps called <b>bytecode</b>. Python may save it in a <code>__pycache__</code> folder to start faster next time. You can ignore that folder.' },
            { e: '🏃', name: 'The interpreter (CPython)', tag: 'runs it', text: 'The interpreter runs the steps one by one, top to bottom. An error <i>while running</i> (for example dividing by zero) stops the program and prints a <b>traceback</b>.' },
            { e: '🖥️', name: 'Output', tag: 'print()', text: 'What you <code>print()</code> appears in the terminal. A program with no print shows nothing — a very common beginner surprise.' },
          ] } } },
        { h: 'Read an error message', p: 'When something goes wrong, Python prints a <b>traceback</b>. Read it from the <b>bottom</b>: the last line says what went wrong, the line above says where. Run this and look at the last line.',
          code: R`
print("start")
print(10 / 0)
print("never printed")`, out: 'start\nTraceback (most recent call last):\n  File "<exec>", line 2, in <module>\nZeroDivisionError: division by zero' },
      ],
      gotchas: [
        '<code>Print("hi")</code> fails: Python is <b>case-sensitive</b>. It must be <code>print</code>.',
        'Quotes must match: <code>"hi\'</code> is a SyntaxError. Use <code>"…"</code> or <code>\'…\'</code>, but the same on both sides.',
        'An <code>IndentationError</code> means your spaces are wrong. Lines in one block need the same number of spaces.',
        'On Mac/Linux, <code>python</code> may be old Python 2 or missing. Type <code>python3</code>.',
      ],
      tryit: [
        { task: 'Print your name and your city on two lines.', sol: 'print("Asha")\nprint("Dubai")' },
        { task: 'Print <code>10-20-30</code> using one <code>print()</code> with three numbers.', hint: 'Use the <code>sep</code> option.', sol: 'print(10, 20, 30, sep="-")' },
        { task: 'Make this code run: <code>if 5 > 3:</code> on one line and <code>print("yes")</code> on the next with no spaces.', hint: 'The body of an if needs indentation.', sol: 'if 5 > 3:\n    print("yes")' },
        {"task": "Print a small receipt: <code>Item: Pen</code>, <code>Price: 1.5</code>, <code>Qty: 4</code> on three lines, then <code>Total: 6.0</code>. Let Python do the sum.", "hint": "You can put a calculation inside <code>print</code>: <code>print(\"Total:\", 1.5 * 4)</code>.", "sol": "print(\"Item: Pen\")\nprint(\"Price:\", 1.5)\nprint(\"Qty:\", 4)\nprint(\"Total:\", 1.5 * 4)"},
      ],
      quiz: [
        { q: 'You get a long traceback. Where do you look first?', opts: ['The last line', 'The first line', 'The middle', 'Nowhere, just run it again'], a: 0, why: 'The last line names the error type and message. The lines above show where it happened.' },
        { q: 'What does Python use to group lines into a block (like the body of an <code>if</code>)?', opts: ['Indentation (spaces)', 'Curly braces { }', 'The word <code>end</code>', 'Semicolons'], a: 0, why: 'Indentation is part of Python’s grammar. 4 spaces is the standard.' },
        { q: 'What does <code>print("a", "b")</code> show?', opts: ['a b', 'ab', 'a,b', '("a", "b")'], a: 0, why: 'print puts a space between values by default (sep=" ").' },
        {"q": "What does <code>print(\"Total:\", 5 + 3)</code> show?", "opts": ["Total: 8", "Total: 5 + 3", "Total:8", "An error"], "a": 0, "why": "Python first works out <code>5 + 3</code> (= 8). Text in quotes is printed as it is, and <code>print</code> puts one space between the values."},
        {"q": "What happens when you run <code>print(\"Hello)</code>?", "opts": ["SyntaxError: the text is not closed with a quote", "It prints Hello", "It prints Hello)", "NameError"], "a": 0, "why": "Python cannot even start: the opening <code>\"</code> has no closing <code>\"</code>. Look at the line number in the error, then check your quotes and brackets."},
      ],
      keywords: ['interpreter', 'REPL', 'print()', 'comment', 'indentation', 'traceback', 'SyntaxError'],
      docs: [['The Python Tutorial (official)', 'https://docs.python.org/3/tutorial/'], ['Download Python', 'https://www.python.org/downloads/']],
      related: ['variables', 'types'],
    },

    // ------------------------------------------------------------------
    {
      id: 'variables', stage: 'basics', e: '🏷️', level: 1,
      title: 'Variables are name tags',
      one: 'A variable is a <b>name</b> that points to a value. <code>=</code> means “stick this name on that value”, not “equals”.',
      why: 'Every program stores values in names. If you think a variable is a “box”, lists will surprise you later. If you think “name tag”, Python always makes sense.',
      remember: '<code>b = a</code> never copies. It adds a second name to the same object. Lists can change in place; numbers and strings cannot.',
      analogy: { e: '🎒', t: 'Objects are bags in a cloakroom. A variable is a <b>ticket</b> with a name on it, tied to one bag. Two tickets can be tied to the same bag. If you change what is <i>inside</i> the bag, both tickets see the change.' },
      sections: [
        { h: 'Make and change a variable', p: 'Write <code>name = value</code>. The right side runs first, then the name points to the result. You can point the name to a new value any time — even a value of another type.',
          code: R`
city = "Dubai"
temp = 31
print(city, temp)

temp = temp + 2      # right side first: 31 + 2 → 33
print(temp)

temp = "hot"         # now the name points to a str
print(temp)`, out: 'Dubai 31\n33\nhot' },
        { h: 'Watch the names and objects', p: 'Step through each scenario. Look at what the arrows do on <code>y = x</code> and <code>b = a</code>.',
          widget: { id: 'names', title: 'Names → objects', try: 'run the <b>Lists</b> scenario. Why does <code>print(a)</code> show 3? Then compare with <b>Copy a list</b>.' } },
        { h: 'Check it yourself with id() and is', p: '<code>id(x)</code> gives a number that identifies the object. <code>a is b</code> is True when both names point to the <b>same</b> object. <code>==</code> only checks that the values look equal.',
          code: R`
a = [1, 2]
b = a
c = [1, 2]
print(a == c)   # same value?
print(a is b)   # same object?
print(a is c)
b.append(3)
print(a)`, out: 'True\nTrue\nFalse\n[1, 2, 3]' },
        { h: 'Good names', p: 'Names can use letters, digits and <code>_</code>, but cannot start with a digit. Python style (PEP 8) is <b>snake_case</b>: lowercase words joined by <code>_</code>. Use names that say what the value means.',
          code: R`
total_price = 120        # good
user_count = 3           # good
x = 120                  # bad: what is x?
TAX_RATE = 0.05          # ALL_CAPS = a constant (by habit; Python does not enforce it)

a, b = 1, 2              # two at once
a, b = b, a              # swap without a temp variable
print(a, b)`, out: '2 1' },
        { h: 'Shortcuts: +=, -=, *=', p: '<code>count += 1</code> is short for <code>count = count + 1</code>. Python has no <code>++</code>.',
          code: R`
count = 0
count += 1
count += 1
count *= 10
print(count)`, out: '20' },
      ],
      gotchas: [
        '<code>=</code> assigns, <code>==</code> compares. <code>if x = 5:</code> is a SyntaxError.',
        'Using a name before you assign it gives <code>NameError: name \'x\' is not defined</code>. Check spelling and order.',
        '<code>b = a</code> with a list shares the list. Use <code>b = a.copy()</code> when you want a separate list.',
        'Do not name a variable <code>list</code>, <code>str</code>, <code>print</code> or <code>sum</code>. It hides the built-in and breaks it later.',
      ],
      tryit: [
        { task: 'Make <code>price = 50</code> and <code>qty = 3</code>. Print the total.', sol: 'price = 50\nqty = 3\nprint(price * qty)' },
        { task: 'Swap the values of <code>x = "left"</code> and <code>y = "right"</code> in one line, then print both.', sol: 'x, y = "left", "right"\nx, y = y, x\nprint(x, y)' },
        { task: 'Make a list <code>a</code>, a <b>copy</b> <code>b</code>, add an item to <code>b</code>, and show that <code>a</code> did not change.', sol: 'a = [1, 2]\nb = a.copy()\nb.append(3)\nprint(a, b)' },
      ],
      quiz: [
        { q: '<code>a = [1]</code>, <code>b = a</code>, <code>b.append(2)</code>. What is <code>a</code>?', opts: ['[1, 2]', '[1]', '[2]', 'Error'], a: 0, why: 'a and b are two names for one list. append changes that list.' },
        { q: '<code>x = 5</code>, <code>y = x</code>, <code>y += 1</code>. What is <code>x</code>?', opts: ['5', '6', '1', 'Error'], a: 0, why: 'Ints never change. y += 1 makes a new object 6 and moves only the y tag.' },
        { q: 'Which name follows Python style?', opts: ['user_count', 'UserCount', 'userCount', '2users'], a: 0, why: 'Variables use snake_case. CamelCase is for classes. A name cannot start with a digit.' },
        { q: 'What does <code>a is b</code> check?', opts: ['Same object', 'Same value', 'Same type', 'Same name'], a: 0, why: '<code>is</code> checks identity (the same object). <code>==</code> checks value.' },
      ],
      keywords: ['variable', 'assignment', 'object', 'id()', 'is vs ==', 'mutable', 'immutable', 'snake_case'],
      docs: [['PEP 8 — naming', 'https://peps.python.org/pep-0008/#naming-conventions'], ['Facts and myths about Python names (Ned Batchelder)', 'https://nedbatchelder.com/text/names.html']],
      related: ['types', 'start'],
    },

    // ------------------------------------------------------------------
    {
      id: 'types', stage: 'basics', e: '🧱', level: 1,
      title: 'Basic types: int, float, str, bool, None',
      one: 'Every value has a <b>type</b>. The type decides what you can do with it: you can add two numbers, but not a number and a word.',
      why: 'Most beginner errors are type errors: adding text to a number, or comparing <code>"5"</code> with <code>5</code>. Know the five basic types and how to convert between them.',
      remember: '<code>input()</code> always gives a <b>str</b>. Convert with <code>int()</code> or <code>float()</code> before you do math.',
      analogy: { e: '🔌', t: 'Types are like plug shapes. A UK plug does not fit an EU socket. <code>"5" + 5</code> is two different plugs: Python refuses instead of guessing. You use an adapter — <code>int("5")</code> — to make them fit.' },
      sections: [
        { h: 'The five basic types', p: '<b>int</b> — whole numbers: <code>42</code>, <code>-7</code>, <code>1_000_000</code> (the <code>_</code> is just for reading).<br><b>float</b> — numbers with a dot: <code>3.14</code>, <code>2.0</code>.<br><b>str</b> — text in quotes: <code>"hello"</code>.<br><b>bool</b> — <code>True</code> or <code>False</code>.<br><b>None</b> — “no value yet”.',
          code: R`
for value in [42, 3.14, "hi", True, None]:
    print(repr(value), "→", type(value).__name__)`, out: "42 → int\n3.14 → float\n'hi' → str\nTrue → bool\nNone → NoneType" },
        { h: 'Play: guess the type', p: 'Some of these are traps. Read the explanation after each one.',
          widget: { id: 'typegame', title: 'What does type() say?', try: 'get a streak of 5. Watch out for <code>(5)</code>, <code>{}</code> and <code>10 / 2</code>.' } },
        { h: 'Convert between types', p: 'Use the type name like a function: <code>int()</code>, <code>float()</code>, <code>str()</code>, <code>bool()</code>. If the text is not a valid number, you get a <code>ValueError</code>.',
          code: R`
age_text = "29"           # what input() would give you
age = int(age_text)
print(age + 1)

print(float("2.5") * 2)
print("Total: " + str(99))
print(int(3.99))          # cuts off, does NOT round
print(round(3.99))
int("hello")              # ValueError`, out: "30\n5.0\nTotal: 99\n3\n4\nTraceback (most recent call last):\n  ...\nValueError: invalid literal for int() with base 10: 'hello'" },
        { h: 'True or False? (truthiness)', p: 'In an <code>if</code>, every value acts like True or False. “Empty” or “zero” values are <b>falsy</b>: <code>0</code>, <code>0.0</code>, <code>""</code>, <code>[]</code>, <code>{}</code>, <code>None</code>. Everything else is <b>truthy</b>.',
          code: R`
for v in [0, 7, "", "no", [], [0], None]:
    print(repr(v), bool(v))

name = ""
if not name:
    print("Please type your name")`, out: "0 False\n7 True\n'' False\n'no' True\n[] False\n[0] True\nNone False\nPlease type your name",
          tip: '<code>"False"</code> (text) is truthy because it is not empty. <code>"0"</code> is also truthy.' },
        { h: 'None: the “nothing” value', p: 'Use <code>None</code> when a value is missing or not known yet. Check it with <code>is None</code>, not <code>== None</code>.',
          code: R`
discount = None
if discount is None:
    print("no discount")
print(print("hi"))   # print() itself gives back None`, out: 'no discount\nhi\nNone' },
      ],
      gotchas: [
        '<code>"5" + 5</code> → <code>TypeError: can only concatenate str (not "int") to str</code>. Convert one side first.',
        '<code>int(3.9)</code> is 3, not 4. Use <code>round()</code> to round.',
        '<code>True</code>, <code>False</code> and <code>None</code> start with a capital letter. <code>true</code> is a NameError.',
        '<code>bool("False")</code> is <b>True</b>. Any non-empty string is truthy.',
      ],
      tryit: [
        { task: 'Ask the user for two numbers with <code>input()</code> and print their sum (not joined text!).', hint: 'Wrap each input() in int().', sol: 'a = int(input("First: "))\nb = int(input("Second: "))\nprint(a + b)' },
        { task: 'Print the type of <code>7 / 7</code> and of <code>7 // 7</code>.', sol: 'print(type(7 / 7), type(7 // 7))' },
        { task: 'Print <code>"Score: 9.5"</code> by joining the text <code>"Score: "</code> with the float <code>9.5</code>.', sol: 'print("Score: " + str(9.5))' },
      ],
      quiz: [
        { q: 'What is <code>type(input())</code> when the user types 42?', opts: ['str', 'int', 'float', 'It depends'], a: 0, why: 'input() always returns a str.' },
        { q: 'Which value is <b>falsy</b>?', opts: ['[]', '"0"', '[0]', '-1'], a: 0, why: 'Empty containers are falsy. "0" and [0] are not empty; -1 is non-zero.' },
        { q: 'What is <code>int(7.8)</code>?', opts: ['7', '8', '7.8', 'Error'], a: 0, why: 'int() cuts off the decimal part. It does not round.' },
        { q: 'How do you check if <code>x</code> is None?', opts: ['x is None', 'x == "None"', 'x = None', 'type(x) == None'], a: 0, why: 'None is a single object, so compare identity with is.' },
      ],
      keywords: ['int', 'float', 'str', 'bool', 'None', 'type()', 'casting', 'truthy', 'falsy', 'TypeError', 'ValueError'],
      docs: [['Built-in types (official)', 'https://docs.python.org/3/library/stdtypes.html'], ['Truth value testing', 'https://docs.python.org/3/library/stdtypes.html#truth-value-testing']],
      related: ['variables', 'numbers', 'strings'],
    },

    // ------------------------------------------------------------------
    {
      id: 'strings', stage: 'basics', e: '🔤', level: 1,
      title: 'Strings: f-strings, methods and slicing',
      one: 'A string is a sequence of characters. Build text with <b>f-strings</b>, clean it with <b>methods</b>, and cut pieces with <b>slicing</b>.',
      why: 'Almost every program handles text: names, emails, file paths, log lines, API data. These few tools cover 90% of daily work.',
      remember: 'Strings never change. Methods like <code>.upper()</code> return a <b>new</b> string — save it: <code>s = s.upper()</code>.',
      analogy: { e: '🚃', t: 'A string is a train of carriages, one letter each, numbered from 0. Slicing <code>s[2:5]</code> is “take carriages 2, 3 and 4” — the last number is where you <b>stop</b>, not the last one you take.' },
      sections: [
        { h: 'f-strings: put values in text', p: 'Write <code>f</code> before the quotes, then put any expression inside <code>{ }</code>. After a <code>:</code> you can format it: <code>:.2f</code> = 2 decimals, <code>:,</code> = thousands commas, <code>:&gt;8</code> = right-align in 8 spaces.',
          code: R`
name = "Asha"
price = 1234.5
items = 3
print(f"Hi {name}, you bought {items} items.")
print(f"Total: {price * items:,.2f} AED")
print(f"{'Item':<8}|{'Qty':>5}")
print(f"{'tea':<8}|{items:>5}")
print(f"{price=}")     # handy for debugging`, out: 'Hi Asha, you bought 3 items.\nTotal: 3,703.50 AED\nItem    |  Qty\ntea     |    3\nprice=1234.5' },
        { h: 'Format codes lab: :>12,.2f explained', p: 'The part after the <code>:</code> is a small language of its own, the <b>format spec</b>. It is always in the same order: <b>fill · align · sign · width · group · .precision · type</b>. You skip the parts you do not need. Build one piece by piece and watch the result.',
          widget: { id: 'fmtspec', title: 'Format spec builder', try: 'make <code>-42.37</code> show as <code>[***-42.4]</code> in 8 characters. Then pick <b>0.0756</b> and type <b>%</b> with precision 1.' } },
        { h: 'A real report with aligned columns', p: 'Text columns align <b>left</b> (<code>&lt;</code>), numbers align <b>right</b> (<code>&gt;</code>) so the decimal points line up. Use the same widths in the header and in the rows.',
          code: R`
rows = [("Tea", 3, 2.5), ("Sandwich", 1, 12.75), ("Coffee beans", 2, 1450)]

print(f"{'Item':<14}{'Qty':>4}{'Price':>10}{'Total':>12}")
print("-" * 40)
for name, qty, price in rows:
    print(f"{name:<14}{qty:>4}{price:>10,.2f}{qty * price:>12,.2f}")
print("-" * 40)
total = sum(qty * price for _, qty, price in rows)
print(f"{'TOTAL':<28}{total:>12,.2f}")
print(f"{'Growth vs last month':<28}{0.0756:>12.1%}")
print(f"{' END ':*^40}")`, out: 'Item           Qty     Price       Total\n----------------------------------------\nTea              3      2.50        7.50\nSandwich         1     12.75       12.75\nCoffee beans     2  1,450.00    2,900.00\n----------------------------------------\nTOTAL                           2,920.25\nGrowth vs last month                7.6%\n***************** END ******************',
          tip: 'The width is a <b>minimum</b>: a longer value is never cut, it just pushes the next column. Choose widths for your longest value. For money in real accounting code use <code>decimal.Decimal</code>, but the formatting is the same.' },
        { h: 'Useful methods', p: 'A method is a function that belongs to the value: <code>text.method()</code>. These are the ones you will use every week.',
          code: R`
raw = "  Hello, World  "
s = raw.strip()                  # remove spaces at both ends
print(s.lower(), "|", s.upper())
print(s.replace("World", "Python"))
print(s.startswith("Hello"), "World" in s)
print(s.split(", "))             # str → list
print("-".join(["a", "b", "c"])) # list → str
print(s.find("World"), len(s))`, out: "hello, world | HELLO, WORLD\nHello, Python\nTrue True\n['Hello', 'World']\na-b-c\n7 12" },
        { h: 'Indexing and slicing', p: '<code>s[0]</code> is the first character, <code>s[-1]</code> the last. <code>s[start:stop:step]</code> takes a piece: <b>start is included, stop is not</b>. Leave a number out to mean “from the start” or “to the end”.',
          widget: { id: 'slice', title: 'Slicing lab', try: 'click the presets. Then make <code>s[::-1]</code> (reverse) and <code>s[2:-2]</code>. Type your own word too.' } },
        { h: 'The same in code', p: 'Slicing works on lists and tuples too, with the same rules.',
          code: R`
s = "PYTHONISTA"
print(s[0], s[-1])
print(s[0:6])     # 'PYTHON'
print(s[-4:])     # last 4
print(s[::2])     # every 2nd
print(s[::-1])    # reversed
print(s[20:30])   # out of range slice → '' (no error)`, out: "P A\nPYTHON\nISTA\nPTOIT\nATSINOHTYP\n" },
        { h: 'Strings never change', p: 'You cannot change one character: <code>s[0] = "J"</code> is a TypeError. Build a new string instead.',
          code: R`
s = "python"
s.upper()          # result thrown away!
print(s)
s = s.upper()      # keep the new string
print(s)
s = "J" + s[1:]
print(s)`, out: 'python\nPYTHON\nJYTHON' },
        { h: 'Special characters and multi-line text', p: '<code>\\n</code> is a new line, <code>\\t</code> a tab. Triple quotes keep line breaks. Put <code>r</code> before the quotes for a <b>raw</b> string (backslashes stay as typed — good for Windows paths and regex).',
          code: R`
print("line 1\nline 2")
msg = """Dear team,
The build is green."""
print(msg)
print(r"C:\new\table")`, out: 'line 1\nline 2\nDear team,\nThe build is green.\nC:\\new\\table' },
      ],
      gotchas: [
        'Calling <code>s.strip()</code> alone does nothing to <code>s</code>. Assign it: <code>s = s.strip()</code>.',
        'Forgetting the <code>f</code>: <code>"Hi {name}"</code> prints the braces as text.',
        '<code>s[len(s)]</code> is an IndexError. The last index is <code>len(s) - 1</code> (or just <code>-1</code>).',
        'The order inside a format spec matters: <code>:,.2f</code> works, <code>:.2f,</code> is a ValueError. Remember: fill, align, sign, width, group, precision, type.',
        '<code>"a" "b"</code> (two strings side by side) joins silently into <code>"ab"</code> — a common bug in lists where a comma is missing.',
      ],
      tryit: [
        { task: 'From <code>email = "  Asha.K@Example.COM "</code>, print the clean lowercase email and the domain part.', hint: 'strip(), lower(), then split("@").', sol: 'email = "  Asha.K@Example.COM "\nclean = email.strip().lower()\nprint(clean, clean.split("@")[1])' },
        { task: 'Check if a word is a palindrome (same backwards), e.g. <code>"level"</code>.', sol: 'w = "level"\nprint(w == w[::-1])' },
        { task: 'Print a price list row: name left in 10 spaces, price right in 8 spaces with 2 decimals, for <code>"coffee", 12.5</code>.', sol: 'name, price = "coffee", 12.5\nprint(f"{name:<10}{price:>8.2f}")' },
        { task: 'Print <code>0.1234</code> as a percent with 1 decimal, and <code>9876543.2</code> with thousands separated by <code>_</code> and no decimals.', hint: 'Type <code>%</code> multiplies by 100. Group with <code>_</code>, precision <code>.0</code>, type <code>f</code>.', sol: 'print(f"{0.1234:.1%}")\nprint(f"{9876543.2:_.0f}")' },
      ],
      quiz: [
        { q: 'What is <code>"PYTHON"[1:4]</code>?', opts: ['YTH', 'PYTH', 'YTHO', 'PYT'], a: 0, why: 'Index 1 up to (not including) 4: Y, T, H.' },
        { q: 'What does <code>f"{3.14159:.2f}"</code> give?', opts: ['3.14', '3.1', '3.14159', '3'], a: 0, why: '.2f = 2 digits after the dot.' },
        { q: 'What does <code>f"[{7:*^5}]"</code> print?', opts: ['<code>[**7**]</code>', '<code>[****7]</code>', '<code>[7****]</code>', '<code>[*7*]</code>'], a: 0, why: '<code>*</code> = fill, <code>^</code> = centre, <code>5</code> = width: two stars on each side.' },
        { q: '<code>s = "hi"</code>; <code>s.upper()</code>; <code>print(s)</code>. Output?', opts: ['hi', 'HI', 'None', 'Error'], a: 0, why: 'Strings are immutable. The upper result was not saved.' },
        { q: 'How do you turn <code>"a,b,c"</code> into <code>["a", "b", "c"]</code>?', opts: ['"a,b,c".split(",")', '",".join("a,b,c")', 'list("a,b,c")', '"a,b,c".strip(",")'], a: 0, why: 'split cuts a string into a list. join does the opposite.' },
      ],
      keywords: ['str', 'f-string', 'format spec', 'method', 'strip', 'split', 'join', 'index', 'slice', 'immutable', 'raw string'],
      docs: [['String methods (official)', 'https://docs.python.org/3/library/stdtypes.html#string-methods'], ['Format spec mini-language', 'https://docs.python.org/3/library/string.html#formatspec']],
      related: ['types', 'loops'],
    },

    // ------------------------------------------------------------------
    {
      id: 'numbers', stage: 'basics', e: '🔢', level: 1,
      title: 'Numbers and math',
      one: 'Python has <code>+ - * /</code> plus three you may not know: <code>//</code> (floor division), <code>%</code> (remainder) and <code>**</code> (power).',
      why: 'Prices, sizes, time, percentages — numbers are everywhere. Two traps catch everyone: <code>/</code> always gives a float, and floats are not exact.',
      remember: '<code>/</code> gives a float. <code>//</code> rounds <b>down</b>. <code>%</code> is the remainder. Never compare floats with <code>==</code> — use <code>math.isclose()</code>.',
      analogy: { e: '🍕', t: '<code>17 // 5</code> and <code>17 % 5</code> are sharing pizza: 17 slices for 5 people → each person gets <b>3</b> slices (<code>//</code>) and <b>2</b> are left over (<code>%</code>).' },
      sections: [
        { h: 'The operators', p: 'Move the sliders. Pay attention to negative numbers with <code>//</code> and <code>%</code>, and to <code>b = 0</code>.',
          widget: { id: 'ops', title: 'Operator playground', try: 'set a = −7, b = 2. Is <code>-7 // 2</code> what you expected?' } },
        { h: 'Common uses of // and %', p: '<code>%</code> answers “is it even?”, “every 3rd item”, and “wrap around”. <code>//</code> with <code>%</code> converts units.',
          code: R`
n = 14
print(n % 2 == 0)          # even?

seconds = 3725
minutes, sec = divmod(seconds, 60)   # same as (// , %)
hours, minutes = divmod(minutes, 60)
print(f"{hours}h {minutes}m {sec}s")

print(2 ** 10, 10 ** -2)`, out: 'True\n1h 2m 5s\n1024 0.01' },
        { h: 'Floats are not exact', p: 'Computers store floats in binary, so <code>0.1</code> is really 0.1000000000000000055… Small errors add up. For money, use whole cents (int) or the <code>decimal</code> module.',
          code: R`
print(0.1 + 0.2)
print(0.1 + 0.2 == 0.3)

import math
print(math.isclose(0.1 + 0.2, 0.3))

from decimal import Decimal
print(Decimal("0.10") + Decimal("0.20"))`, out: '0.30000000000000004\nFalse\nTrue\n0.30' },
        { h: 'Rounding and the math module', p: '<code>round(x, n)</code> rounds to n decimals. It uses “banker’s rounding”: a .5 goes to the nearest <b>even</b> number. The <code>math</code> module has <code>floor</code>, <code>ceil</code>, <code>sqrt</code>, <code>pi</code> and more.',
          code: R`
print(round(2.5), round(3.5))     # 2 4 — not 3 4!
print(round(3.14159, 2))
import math
print(math.floor(2.7), math.ceil(2.1), math.sqrt(16), round(math.pi, 4))
print(min(4, 9, 1), max(4, 9, 1), sum([4, 9, 1]), abs(-5))`, out: '2 4\n3.14\n2 3 4.0 3.1416\n1 9 14 5' },
        { h: 'Big numbers are fine', p: 'Python ints have no size limit. They grow as needed — no overflow.',
          code: R`
print(2 ** 100)
print(1_000_000 * 1_000_000)`, out: '1267650600228229401496703205376\n1000000000000' },
      ],
      gotchas: [
        '<code>10 / 2</code> is <code>5.0</code>, not <code>5</code>. Use <code>//</code> for an int.',
        '<code>-7 // 2</code> is <b>-4</b> (rounds toward minus infinity), not -3.',
        '<code>0.1 + 0.2 == 0.3</code> is False. Use <code>math.isclose()</code> or Decimal.',
        '<code>round(2.5)</code> is 2. Banker’s rounding surprises people in reports.',
        '<code>^</code> is NOT power in Python (it is bitwise XOR). Use <code>**</code>.',
      ],
      tryit: [
        { task: 'Convert 200 minutes to “3h 20m”.', sol: 'h, m = divmod(200, 60)\nprint(f"{h}h {m}m")' },
        { task: 'A bill is 245.50 for 4 people. Print each share with 2 decimals.', sol: 'print(f"{245.50 / 4:.2f}")' },
        { task: 'Print all numbers from 1 to 20 that are divisible by 3.', hint: 'A for loop with an if and %.', sol: 'for n in range(1, 21):\n    if n % 3 == 0:\n        print(n)' },
      ],
      quiz: [
        { q: 'What is <code>17 % 5</code>?', opts: ['2', '3', '3.4', '12'], a: 0, why: '17 = 5 × 3 + 2. The remainder is 2.' },
        { q: 'What is <code>7 / 7</code>?', opts: ['1.0', '1', 'True', '0'], a: 0, why: '/ always returns a float.' },
        { q: 'How do you write “2 to the power of 8”?', opts: ['2 ** 8', '2 ^ 8', 'pow2(8)', '2 ^^ 8'], a: 0, why: '** is power. ^ is bitwise XOR.' },
        { q: 'Best way to compare two floats?', opts: ['math.isclose(a, b)', 'a == b', 'a is b', 'str(a) == str(b)'], a: 0, why: 'Float math has tiny errors; isclose allows for them.' },
      ],
      keywords: ['//', '%', '**', 'divmod', 'float precision', 'math.isclose', 'Decimal', 'round', 'math module'],
      docs: [['Numeric types', 'https://docs.python.org/3/library/stdtypes.html#numeric-types-int-float-complex'], ['Floating point issues (official)', 'https://docs.python.org/3/tutorial/floatingpoint.html']],
      related: ['types', 'ifelse'],
    },

    // ------------------------------------------------------------------
    {
      id: 'ifelse', stage: 'basics', e: '🔀', level: 1,
      title: 'Decisions: if, elif, else',
      one: 'An <code>if</code> runs a block only when a condition is True. <code>elif</code> adds more checks. <code>else</code> catches everything else.',
      why: 'Programs must react: is the user logged in? Is the stock low? Is the file there? Every decision is an <code>if</code>.',
      remember: 'Python checks from the top and runs only the <b>first</b> True branch. Put the most specific condition first.',
      analogy: { e: '🚦', t: 'A traffic light check: <i>if</i> red → stop, <i>elif</i> yellow → slow down, <i>else</i> → go. You only do <b>one</b> of these, and you check them in order.' },
      sections: [
        { h: 'The shape', p: 'Each line ends with a <code>:</code> and the block under it is indented. You can have many <code>elif</code>s, and <code>else</code> is optional.',
          code: R`
temp = 28
if temp >= 35:
    print("Very hot 🥵")
elif temp >= 25:
    print("Warm ☀️")
elif temp >= 10:
    print("Cool 🧥")
else:
    print("Cold 🥶")`, out: 'Warm ☀️' },
        { h: 'Follow the path', p: 'Move the temperature. Then switch on “separate if” to see why <code>elif</code> matters.',
          widget: { id: 'ifflow', title: 'Which branch runs?', try: 'set 40 °C with <b>separate if</b> on. How many lines print?' } },
        { h: 'Comparisons and combining', p: 'Compare with <code>== != &lt; &gt; &lt;= &gt;=</code>. Combine with <code>and</code>, <code>or</code>, <code>not</code>. Python lets you chain: <code>0 &lt; x &lt; 10</code>.',
          code: R`
age, has_ticket = 20, True
if age >= 18 and has_ticket:
    print("enter")

x = 7
print(0 < x < 10)          # chained compare
print(x == 7 or x == 8)
print(x in (7, 8))         # shorter way for the line above
print(not has_ticket)`, out: 'enter\nTrue\nTrue\nTrue\nFalse' },
        { h: 'Short forms', p: 'A <b>conditional expression</b> picks a value in one line. Use it for simple choices only.',
          code: R`
stock = 3
label = "low" if stock < 5 else "ok"
print(label)

name = ""
print(name or "guest")     # 'or' gives the first truthy value`, out: 'low\nguest' },
        { h: 'match: pick by shape (Python 3.10+)', p: '<code>match</code> compares one value against many patterns. It is clearer than a long chain of <code>elif x == …</code>. <code>_</code> means “anything else”.',
          code: R`
status = 404
match status:
    case 200:
        print("OK")
    case 301 | 302:
        print("Redirect")
    case 404:
        print("Not found")
    case _:
        print("Other")`, out: 'Not found' },
      ],
      gotchas: [
        'Missing <code>:</code> at the end of the <code>if</code> line → SyntaxError.',
        '<code>if x == 1 or 2:</code> is always True! It means <code>(x == 1) or 2</code>. Write <code>x == 1 or x == 2</code> or <code>x in (1, 2)</code>.',
        'Order matters: if you check <code>temp &gt;= 10</code> before <code>temp &gt;= 35</code>, the hot branch never runs.',
        'Use <code>is None</code> for None, but <code>==</code> for numbers and strings.',
      ],
      tryit: [
        { task: 'Given <code>score = 73</code>, print the grade: A (90+), B (75+), C (60+), else F.', sol: 'score = 73\nif score >= 90:\n    print("A")\nelif score >= 75:\n    print("B")\nelif score >= 60:\n    print("C")\nelse:\n    print("F")' },
        { task: 'Check if a year is a leap year: divisible by 4, but not by 100 unless also by 400. Test 1900, 2000, 2024.', sol: 'for y in [1900, 2000, 2024]:\n    leap = (y % 4 == 0 and y % 100 != 0) or y % 400 == 0\n    print(y, leap)' },
        { task: 'Write one line that sets <code>fee = 0</code> if <code>member</code> is True, otherwise 25.', sol: 'member = True\nfee = 0 if member else 25\nprint(fee)' },
        {"task": "Shipping fee: orders of 500 or more ship free. Other orders pay 40, but members pay only 20. Write <code>fee(total, member)</code> and test <code>(600, False)</code>, <code>(300, False)</code>, <code>(300, True)</code>.", "hint": "Check the free case <b>first</b>; then <code>elif member:</code>; then <code>else:</code>. The order of the checks matters.", "sol": "def fee(total, member):\n    if total >= 500:\n        return 0\n    elif member:\n        return 20\n    else:\n        return 40\n\nprint(fee(600, False), fee(300, False), fee(300, True))   # 0 40 20"},
      ],
      quiz: [
        { q: 'x = 50. Which branch runs? <code>if x &gt; 10: A</code> / <code>elif x &gt; 40: B</code> / <code>else: C</code>', opts: ['A only', 'B only', 'A and B', 'C'], a: 0, why: 'The first True branch wins. x > 10 is True, so elif is never checked.' },
        { q: 'What does <code>if x == 1 or 2:</code> do?', opts: ['Always True', 'True if x is 1 or 2', 'SyntaxError', 'Always False'], a: 0, why: 'It is (x == 1) or 2, and 2 is truthy.' },
        { q: 'What does <code>"" or "guest"</code> give?', opts: ['"guest"', '""', 'True', 'False'], a: 0, why: 'or returns the first truthy value. "" is falsy.' },
        {"q": "What does this print?<pre>amount = 0\nif amount:\n    print(\"paid\")\nelse:\n    print(\"nothing paid\")</pre>", "opts": ["nothing paid", "paid", "0", "An error"], "a": 0, "why": "<code>0</code> counts as False in an <code>if</code> (so do <code>\"\"</code>, <code>[]</code> and <code>None</code>). Write <code>if amount &gt; 0:</code> when you mean “more than zero”."},
        {"q": "<code>x = 15</code>. What is <code>0 &lt; x &lt; 10</code>?", "opts": ["False", "True", "An error", "15"], "a": 0, "why": "Python reads it like maths: <code>0 &lt; x and x &lt; 10</code>. 15 is not below 10, so it is False."},
      ],
      keywords: ['if', 'elif', 'else', 'condition', 'and / or / not', 'chained comparison', 'conditional expression', 'match'],
      docs: [['if statements (tutorial)', 'https://docs.python.org/3/tutorial/controlflow.html#if-statements'], ['match statement (tutorial)', 'https://docs.python.org/3/tutorial/controlflow.html#match-statements']],
      related: ['loops', 'types'],
    },

    // ------------------------------------------------------------------
    {
      id: 'loops', stage: 'basics', e: '🔁', level: 1,
      title: 'Loops: for, while, range, break',
      one: '<code>for</code> walks through every item of a sequence. <code>while</code> repeats while a condition is True. <code>break</code> stops early, <code>continue</code> skips to the next round.',
      why: 'Computers are good at doing the same thing many times. Loops process every row of a file, every user, every retry.',
      remember: 'Use <code>for</code> when you have a collection or a known count. Use <code>while</code> when you stop on a condition. <code>range(a, b)</code> never includes <code>b</code>.',
      analogy: { e: '📬', t: 'A <code>for</code> loop is a postman with a list of houses: visit each one, in order, then stop. A <code>while</code> loop is filling a bucket: keep pouring <i>while</i> it is not full.' },
      sections: [
        { h: 'for over anything', p: 'A <code>for</code> loop works on any <b>iterable</b>: a list, a string, a range, a dict, a file. No index needed.',
          code: R`
for fruit in ["apple", "mango", "kiwi"]:
    print(fruit.upper())

for ch in "hey":
    print(ch, end=" ")`, out: 'APPLE\nMANGO\nKIWI\nh e y ' },
        { h: 'range(), step by step', p: '<code>range(stop)</code>, <code>range(start, stop)</code>, <code>range(start, stop, step)</code>. Step through and try <b>break</b> and <b>continue</b>.',
          widget: { id: 'loop', title: 'Loop stepper', try: 'set start 10, stop 0, step −2 (counting down). Then try the <b>continue</b> mode and watch <code>total</code>.' } },
        { h: 'enumerate and zip', p: 'Need the position too? Use <code>enumerate</code>, not <code>range(len(...))</code>. Walk two lists together with <code>zip</code>.',
          code: R`
names = ["Asha", "Ben", "Chen"]
scores = [91, 78, 85]

for i, name in enumerate(names, start=1):
    print(i, name)

for name, score in zip(names, scores):
    print(f"{name}: {score}")`, out: '1 Asha\n2 Ben\n3 Chen\nAsha: 91\nBen: 78\nChen: 85' },
        { h: 'while: repeat until done', p: 'A <code>while</code> loop checks its condition before every round. Something inside must change, or it runs forever. Move the sliders: how many rounds until the money reaches the goal?',
          widget: { id: 'savings', title: 'while loop → chart', try: 'set rate to 0 %. What would a real program do?' } },
        { h: 'break, continue, and else', p: '<code>break</code> leaves the loop now. <code>continue</code> jumps to the next round. A loop’s <code>else</code> runs only if the loop did <b>not</b> break — handy for searches.',
          code: R`
orders = [120, 80, -5, 300]
for amount in orders:
    if amount < 0:
        print("bad order, stop:", amount)
        break
    print("ok", amount)

for n in [3, 5, 7]:
    if n % 2 == 0:
        print("found even", n)
        break
else:
    print("no even number")`, out: 'ok 120\nok 80\nbad order, stop: -5\nno even number' },
        { h: 'A real while loop: retry', p: 'A common work pattern — try something a few times, then give up.',
          code: R`
import random
random.seed(3)
attempt = 0
while attempt < 5:
    attempt += 1
    ok = random.random() > 0.6
    print(f"attempt {attempt}: {'success' if ok else 'failed'}")
    if ok:
        break
else:
    print("giving up")`, tip: 'In real code, wait between retries (<code>time.sleep</code>) and wait longer each time (exponential backoff).' },
      ],
      gotchas: [
        '<code>range(1, 10)</code> stops at <b>9</b>. Write <code>range(1, 11)</code> to include 10.',
        'A <code>while</code> loop whose condition never becomes False runs forever. Press <b>Ctrl + C</b> in the terminal to stop it.',
        'Do not add or remove items from a list while you loop over it. Loop over a copy (<code>for x in items[:]</code>) or build a new list.',
        '<code>for i in range(len(names)): print(names[i])</code> works but is not “Pythonic”. Use <code>for name in names</code> or <code>enumerate</code>.',
      ],
      tryit: [
        { task: 'Print the 7 times table: <code>7 x 1 = 7</code> up to <code>7 x 10 = 70</code>.', sol: 'for i in range(1, 11):\n    print(f"7 x {i} = {7 * i}")' },
        { task: 'Sum all even numbers from 1 to 100.', hint: 'range with a step of 2, or % 2.', sol: 'print(sum(range(2, 101, 2)))' },
        { task: 'Keep asking for a password with <code>input()</code> until the user types <code>"open"</code>. Count the tries.', sol: 'tries = 0\nwhile True:\n    tries += 1\n    if input("Password: ") == "open":\n        break\nprint("in after", tries, "tries")' },
        { task: 'Find the first word longer than 5 letters in <code>["sun", "planet", "moon", "galaxy"]</code>, or print “none”.', sol: 'for w in ["sun", "planet", "moon", "galaxy"]:\n    if len(w) > 5:\n        print(w)\n        break\nelse:\n    print("none")' },
      ],
      quiz: [
        { q: 'What does <code>list(range(2, 8, 2))</code> give?', opts: ['[2, 4, 6]', '[2, 4, 6, 8]', '[2, 8]', '[4, 6, 8]'], a: 0, why: 'Start at 2, step 2, stop before 8.' },
        { q: 'What does <code>continue</code> do?', opts: ['Skips the rest of this round and goes to the next', 'Ends the loop', 'Restarts the loop from the beginning', 'Does nothing'], a: 0, why: 'continue jumps to the next item; break ends the loop.' },
        { q: 'When does a loop’s <code>else</code> block run?', opts: ['When the loop finished without break', 'When the loop never ran', 'When there was an error', 'Always'], a: 0, why: 'for/while … else runs only if no break happened.' },
        { q: 'Best way to get the index and the item?', opts: ['enumerate(items)', 'range(len(items))', 'items.index()', 'zip(items)'], a: 0, why: 'enumerate gives (index, item) pairs.' },
      ],
      keywords: ['for', 'while', 'range', 'iterable', 'enumerate', 'zip', 'break', 'continue', 'for-else', 'infinite loop'],
      docs: [['for statements (tutorial)', 'https://docs.python.org/3/tutorial/controlflow.html#for-statements'], ['break, continue and else on loops', 'https://docs.python.org/3/tutorial/controlflow.html#break-and-continue-statements']],
      related: ['ifelse', 'strings'],
    },
  ]);
})(window.SD);
