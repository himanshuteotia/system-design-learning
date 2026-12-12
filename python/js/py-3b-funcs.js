// Stage 3 (continued) — debugging: read tracebacks, print with {x=}, step with a debugger, check assumptions.
(function (SD) {
  'use strict';
  const R = SD.pyR;
  SD.pyAdd([
    // ------------------------------------------------------------------
    {
      id: 'debugging', stage: 'funcs', e: '🐞', level: 1,
      title: 'Debugging: find and fix bugs calmly',
      one: 'A bug is the difference between what you <b>think</b> the code does and what it <b>really</b> does. Debugging means looking at the real values, one step at a time, until you find where the two stop matching.',
      why: 'You will spend more time fixing code than writing it — everybody does, seniors too. A calm routine (read the error, look at the values, shrink the problem) turns an hour of guessing into five minutes. It is the most useful skill nobody teaches.',
      remember: 'Read the traceback from the <b>bottom</b>: the last line says what went wrong, the line above says where. Look at real values with <code>print(f"{x=}")</code> and <code>repr()</code>. Step through with <code>breakpoint()</code>. Change one thing at a time.',
      analogy: { e: '🕵️', t: 'Debugging is detective work. The traceback is the crime scene report, <code>print</code> and the debugger are interviews with the witnesses (the variables), and your assumptions are the suspects. Never accuse a suspect without evidence — check the value first.' },
      sections: [
        { h: 'Read a traceback from the bottom', p: 'When Python crashes it prints a <b>traceback</b>: the chain of function calls that led to the error, oldest at the top. Read it in this order:<ol><li><b>Last line</b>: the error type and message — <code>ZeroDivisionError: division by zero</code>.</li><li><b>The frame just above it</b>: the file, line number and code that failed — <code>return sum(values) / len(values)</code> in <code>average</code>.</li><li><b>Walk up</b>: who called it, and with what data? <code>main()</code> passed <code>prices</code> — so why was <code>prices</code> empty?</li></ol>',
          code: R`
Traceback (most recent call last):
  File "/home/you/report.py", line 14, in <module>
    main()
  File "/home/you/report.py", line 11, in main
    print(average(prices))
          ^^^^^^^^^^^^^^^
  File "/home/you/report.py", line 6, in average
    return sum(values) / len(values)
           ~~~~~~~~~~~~^~~~~~~~~~~~~
ZeroDivisionError: division by zero`, lang: 'text',
          tip: 'The line that crashed is often <b>not</b> the line with the bug. <code>average</code> is fine; the bug is wherever <code>prices</code> became empty. The traceback tells you where to <b>start</b> looking.' },
        { h: 'Look at the real values: {x=} and repr()', p: 'Most bugs are a value that is not what you think: a string instead of a number, a space at the end, <code>None</code>. <code>f"{x=}"</code> prints the name <b>and</b> the value; it shows strings with quotes, so hidden spaces become visible. <code>repr()</code> and <code>type()</code> do the same for any value.',
          code: R`
price = "42 "            # came from a CSV file
qty = 3

print(price, qty)        # looks fine... but it is not
print(f"{price=} {qty=}")
print(f"{price * qty=}") # a str times an int REPEATS the string
print(repr(price), type(price).__name__)

total = float(price) * qty   # float() ignores the spaces
print(f"{total=:.2f}")`, out: "42  3\nprice='42 ' qty=3\nprice * qty='42 42 42 '\n'42 ' str\ntotal=126.00",
          tip: 'Remove debug prints when you are done — or use <code>log.debug(...)</code> (see the logging lesson) so you can switch them on and off without editing code.' },
        { h: 'Step through it like a debugger', p: 'This function should give the average of the <b>positive</b> numbers. It runs without an error — but is the answer right? Step through it line by line and watch the variables, exactly like the debugger in VS Code.',
          widget: { id: 'debugstep', title: 'Debugger: step, watch, find the bug', try: 'with <code>[4, -2, 6, 0]</code> the right answer is (4 + 6) / 2 = 5.0. Step until <b>count</b> goes wrong. Then fix the bug and try <code>[-1, -5]</code>.' } },
        { h: 'breakpoint(): pause your program and look around', p: 'Put <code>breakpoint()</code> on a line and run the script in a terminal. Python stops there and opens <b>pdb</b>, the built-in debugger: you can print any variable and run the code one line at a time. The commands you need:<ul><li><code>p x</code> print a value · <code>pp x</code> pretty-print it</li><li><code>n</code> run the next line · <code>s</code> step <b>into</b> a function call</li><li><code>c</code> continue to the next breakpoint · <code>q</code> quit</li><li><code>l</code> show the code around you · <code>w</code> where am I (the call stack)</li></ul>',
          code: R`
def average_positive(nums):
    total = 0
    count = 0
    for n in nums:
        if n > 0:
            total += n
        breakpoint()            # pause here on every loop
        count += 1
    return total / count

print(average_positive([4, -2, 6, 0]))`,
          code2: R`
$ python3 average.py
> /home/you/average.py(8)average_positive()
-> count += 1
(Pdb) p n, total, count
(4, 4, 0)
(Pdb) c
> /home/you/average.py(8)average_positive()
-> count += 1
(Pdb) p n, total, count
(-2, 4, 1)
(Pdb) q`, lang2: 'text', norun: true,
          tip: 'In VS Code you do not even need <code>breakpoint()</code>: click left of a line number to add a red dot, then press <b>F5</b> → “Python Debugger”. The browser playground on this site cannot pause, so try this in your editor.' },
        { h: 'assert: write your assumptions down', p: '<code>assert condition, "message"</code> crashes at once if the condition is False. Use it to check things that <b>must</b> be true inside your own code. A bug then shows up where it starts, not three functions later.',
          code: R`
def apply_discount(price, percent):
    assert 0 <= percent <= 100, f"bad percent: {percent}"
    return round(price * (1 - percent / 100), 2)

print(apply_discount(80, 25))
try:
    apply_discount(80, 250)
except AssertionError as e:
    print("AssertionError:", e)`, out: '60.0\nAssertionError: bad percent: 250',
          tip: 'Python can switch asserts off (<code>python -O</code>), so never use them to check <b>user input</b> — for that, <code>raise ValueError(...)</code>.' },
        { h: 'A routine for any bug', p: '<ol><li><b>Make it happen again</b>: find the exact input that fails. A bug you cannot repeat, you cannot fix.</li><li><b>Read the error</b>, bottom line first.</li><li><b>Shrink it</b>: remove code and data until the smallest example still fails. Often the bug becomes obvious.</li><li><b>Check one assumption at a time</b> with <code>{x=}</code>, <code>type()</code> or the debugger.</li><li><b>Change one thing</b>, run again. Many changes at once = you never learn what fixed it.</li><li><b>Add a test</b> for the input that failed, so this bug never comes back.</li></ol>Stuck for 20 minutes? Explain the code, line by line, out loud to a colleague — or to a rubber duck 🦆. Saying it slowly is often enough to see the problem.' },
      ],
      gotchas: [
        'Reading the <b>top</b> of a traceback first. The top is where the program started; the error is at the <b>bottom</b>.',
        '<code>print(x)</code> hides the difference between <code>42</code> and <code>"42"</code>, and hides spaces. Use <code>print(f"{x=}")</code> or <code>print(repr(x))</code>.',
        'Hiding the error with <code>try: ... except: pass</code>. The crash goes away, the bug stays — and now it is invisible.',
        'Changing five things, then running. If it works, you do not know which change fixed it (and the other four may add new bugs).',
        '“It works on my machine”: check the version (<code>python3 --version</code>) and that the right venv is active (<code>which python</code> / <code>where python</code>).',
        'Leaving <code>breakpoint()</code> or debug prints in code you commit. Search for them before you push.',
      ],
      tryit: [
        { task: 'This should print 8, but prints 5. Find and fix the bug:<pre>def total_price(items):\n    total = 0\n    for name, price in items:\n        total = price\n    return total\n\nprint(total_price([("tea", 3), ("cake", 5)]))</pre>', hint: 'Add <code>print(f"{name=} {total=}")</code> inside the loop. What happens to the old total?', sol: 'def total_price(items):\n    total = 0\n    for name, price in items:\n        total += price          # was: total = price (it replaced the total)\n    return total\n\nprint(total_price([("tea", 3), ("cake", 5)]))' },
        { task: 'This should print the numbers 1 to 10, but stops at 9. Why? Fix it:<pre>for i in range(1, 10):\n    print(i)</pre>', hint: '<code>range(a, b)</code> never includes <code>b</code>.', sol: 'for i in range(1, 11):     # the end is NOT included\n    print(i)' },
        { task: 'Run this, read the <b>last line</b> of the error, and fix it:<pre>age = "30"          # came from input()\nif age &gt;= 18:\n    print("adult")</pre>', hint: 'The error says you cannot compare a <code>str</code> with an <code>int</code>. Which one is the str?', sol: 'age = "30"\nprint(f"{age=}")       # age=\'30\' — quotes mean it is a string\nif int(age) >= 18:\n    print("adult")' },
      ],
      quiz: [
        { q: 'Which line of a traceback do you read first?', opts: ['The last line', 'The first line', 'The middle line', 'The longest line'], a: 0, why: 'The last line has the error type and message; the frame above it says where it happened.' },
        { q: 'What does <code>x = "5 "; print(f"{x=}")</code> print?', opts: ['<code>x=\'5 \'</code>', '<code>5</code>', '<code>x=5</code>', '<code>"5 "</code>'], a: 0, why: '<code>{x=}</code> prints the name and the <code>repr</code> of the value — quotes and the trailing space included.' },
        { q: 'In pdb, which command runs just the <b>next line</b>?', opts: ['<code>n</code>', '<code>c</code>', '<code>q</code>', '<code>p</code>'], a: 0, why: '<code>n</code> = next line, <code>s</code> = step into a call, <code>c</code> = continue, <code>p x</code> = print, <code>q</code> = quit.' },
        { q: 'You must check that an <b>email from a web form</b> is not empty. Use…', opts: ['<code>if not email: raise ValueError(...)</code>', '<code>assert email</code>', '<code>try: ... except: pass</code>', '<code>breakpoint()</code>'], a: 0, why: 'User input needs a real check. Asserts can be switched off and are for your own assumptions only.' },
      ],
      keywords: ['bug', 'traceback', 'stack trace', 'f"{x=}"', 'repr()', 'breakpoint()', 'pdb', 'step / next / continue', 'assert', 'minimal example', 'rubber duck debugging'],
      docs: [['pdb — The Python Debugger', 'https://docs.python.org/3/library/pdb.html'], ['Debugging Python in VS Code', 'https://code.visualstudio.com/docs/python/debugging'], ['Real Python: Python debugging with pdb', 'https://realpython.com/python-debugging-pdb/']],
      related: ['exceptions', 'testing', 'logging', 'functions'],
    },
  ]);
})(window.SD);
