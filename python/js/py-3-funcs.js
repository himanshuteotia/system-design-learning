// Stage 3 — Functions & errors: def/return, arguments, scope, functions as values, exceptions, modules.
(function (SD) {
  'use strict';
  const R = SD.pyR;
  SD.pyAdd([
    // ------------------------------------------------------------------
    {
      id: 'functions', stage: 'funcs', e: '🧩', level: 1,
      title: 'Functions: def, return and the call stack',
      one: 'A function is a named, reusable block of code. You give it inputs (<b>parameters</b>), it does work, and it gives back a result with <code>return</code>.',
      why: 'Without functions you copy and paste the same lines again and again — and fix the same bug five times. Functions let you name an idea, test it once, and reuse it everywhere.',
      remember: '<code>def</code> only <b>defines</b>; the body runs when you <b>call</b> it. No <code>return</code> → the function returns <code>None</code>. Each call gets its own fresh local variables.',
      analogy: { e: '☕', t: 'A function is a coffee machine. You put in beans and water (arguments), press the button (call it), and a cup comes out (the return value). You do not need to know what happens inside — and the machine works the same every time.' },
      sections: [
        { h: 'Define and call', p: 'Write <code>def name(parameters):</code>, then an indented body. Call it with brackets. A <b>docstring</b> (the string on the first line) explains what it does — <code>help(fn)</code> shows it.',
          code: R`
def greet(name):
    """Return a friendly greeting for name."""
    return f"Hello, {name}!"

msg = greet("Asha")
print(msg)
print(greet("Ben").upper())
print(greet.__doc__)`, out: 'Hello, Asha!\nHELLO, BEN!\nReturn a friendly greeting for name.' },
        { h: 'Watch the call stack', p: 'Every call creates a <b>frame</b> — a private box for its variables — on top of the stack. When it returns, the box is thrown away.',
          widget: { id: 'callstack', title: 'Calls, frames and returns', try: 'step through <b>Two functions</b>. Then try <b>Forgot return</b>: why does it print None?' } },
        { h: 'return vs print', p: '<code>print</code> shows a value to a human. <code>return</code> hands a value back to the code that called the function so it can use it. Functions that compute something should <b>return</b>, not print.',
          code: R`
def add_print(a, b):
    print(a + b)        # shows it, returns None

def add_return(a, b):
    return a + b        # gives it back

x = add_print(2, 3)
y = add_return(2, 3)
print("x:", x, "| y:", y, "| y * 10:", y * 10)`, out: '5\nx: None | y: 5 | y * 10: 50' },
        { h: 'return ends the function', p: '<code>return</code> stops the function at once. Use an <b>early return</b> for special cases — it keeps the main code flat instead of deep inside <code>if</code>s.',
          code: R`
def shipping_fee(total, country):
    if total <= 0:
        return 0               # nothing to ship
    if country != "AE":
        return 50
    if total >= 200:
        return 0               # free shipping
    return 15

for t, c in [(0, "AE"), (120, "AE"), (250, "AE"), (90, "UK")]:
    print(t, c, shipping_fee(t, c))`, out: '0 AE 0\n120 AE 15\n250 AE 0\n90 UK 50' },
        { h: 'Small functions, good names', p: 'A good function does <b>one</b> thing and its name says what (a verb: <code>calculate_tax</code>, <code>is_valid_email</code>). If you need “and” to describe it, split it. Functions that return True/False read well as <code>is_…</code> / <code>has_…</code>.',
          code: R`
def is_valid_email(text):
    text = text.strip()
    return "@" in text and "." in text.split("@")[-1]

def normalize_email(text):
    return text.strip().lower()

raw = ["  Asha@Example.com", "bad-email", "ben@site"]
clean = [normalize_email(e) for e in raw if is_valid_email(e)]
print(clean)`, out: "['asha@example.com']" },
      ],
      gotchas: [
        'Forgetting the brackets: <code>greet</code> is the function object; <code>greet()</code> calls it. <code>print(greet)</code> shows <code>&lt;function greet at 0x…&gt;</code>.',
        'Calling a function <b>above</b> its <code>def</code> line in a script → NameError. Define first, call later.',
        'Printing inside a function and then trying to use the result: you get <code>None</code>. Return it.',
        'Code after <code>return</code> in the same block never runs.',
      ],
      tryit: [
        { task: 'Write <code>celsius_to_f(c)</code> that returns <code>c * 9 / 5 + 32</code>. Print it for 0, 37 and 100.', sol: 'def celsius_to_f(c):\n    return c * 9 / 5 + 32\n\nfor c in (0, 37, 100):\n    print(c, celsius_to_f(c))' },
        { task: 'Write <code>is_even(n)</code> returning True/False, then use it to keep the even numbers in <code>range(10)</code>.', sol: 'def is_even(n):\n    return n % 2 == 0\n\nprint([n for n in range(10) if is_even(n)])' },
        { task: 'Write <code>grade(score)</code> with early returns: A (90+), B (75+), C (60+), else F.', sol: 'def grade(score):\n    if score >= 90:\n        return "A"\n    if score >= 75:\n        return "B"\n    if score >= 60:\n        return "C"\n    return "F"\n\nprint([grade(s) for s in (95, 80, 61, 10)])' },
        {"task": "Write <code>with_vat(amount, rate=0.05)</code> that returns the amount plus VAT, rounded to 2 decimals. Print <code>with_vat(200)</code> and <code>with_vat(200, rate=0.18)</code>.", "hint": "<code>rate=0.05</code> is a <b>default</b>: used when the caller leaves it out. Return <code>round(amount * (1 + rate), 2)</code>.", "sol": "def with_vat(amount, rate=0.05):\n    return round(amount * (1 + rate), 2)\n\nprint(with_vat(200))              # 210.0\nprint(with_vat(200, rate=0.18))   # 236.0"},
      ],
      quiz: [
        { q: 'What does a function return if it has no <code>return</code> line?', opts: ['None', '0', 'An empty string', 'An error'], a: 0, why: 'Every function returns something; the default is None.' },
        { q: 'When does the body of a function run?', opts: ['When you call it', 'When Python reads the def line', 'When the file is saved', 'Only once'], a: 0, why: 'def creates the function; calling it runs the body (every time).' },
        { q: 'Two different functions both have a variable <code>w</code>. What happens?', opts: ['Each call has its own w; they do not clash', 'The second overwrites the first', 'SyntaxError', 'They share one w'], a: 0, why: 'Each call gets its own frame of local variables.' },
        {"q": "What does this print?<pre>def add(a, b):\n    print(a + b)\n\nx = add(2, 3)\nprint(x)</pre>", "opts": ["5, then None", "5, then 5", "Only 5", "An error"], "a": 0, "why": "<code>print</code> only <b>shows</b> a value. Without <code>return</code>, the function gives back <code>None</code>, so <code>x</code> is None. Use <code>return a + b</code> to get the value out."},
        {"q": "<code>def area(w, h): ...</code> — what happens with <code>area(3)</code>?", "opts": ["TypeError: missing 1 required argument 'h'", "h becomes 0", "h becomes None", "It returns 3"], "a": 0, "why": "Every parameter without a default needs a value. Give a default (<code>h=1</code>) if it can be left out."},
      ],
      keywords: ['def', 'parameter', 'argument', 'return', 'None', 'docstring', 'call stack', 'frame', 'early return', 'recursion'],
      docs: [['Defining functions (tutorial)', 'https://docs.python.org/3/tutorial/controlflow.html#defining-functions']],
      related: ['arguments', 'scope', 'func-values'],
    },

    // ------------------------------------------------------------------
    {
      id: 'arguments', stage: 'funcs', e: '🎛️', level: 2,
      title: 'Arguments: defaults, keywords, *args and **kwargs',
      one: 'You can pass arguments by <b>position</b> or by <b>name</b>, give parameters <b>defaults</b>, and collect any number of extra arguments with <code>*args</code> and <code>**kwargs</code>.',
      why: 'Good parameters make a function easy to call and hard to call wrongly. And you will read <code>*args, **kwargs</code> in almost every library, so you need to know what they mean.',
      remember: 'Positional first, keywords after. Never use a mutable default like <code>[]</code> — use <code>None</code>. Parameters after <code>*</code> must be passed by name.',
      analogy: { e: '🍔', t: 'Ordering a burger: “burger” is required; “medium” is a default you can change; “extra cheese, extra pickles” are extras (<code>*args</code>); “note: no onions, table: 4” are named notes (<code>**kwargs</code>). Saying <code>size="large"</code> is clearer than hoping they guess what “large” refers to.' },
      sections: [
        { h: 'Positional, keyword and default', p: 'A parameter with <code>=</code> has a default and can be left out. When you call, you can name any argument — then the order does not matter.',
          code: R`
def make_user(name, role="viewer", active=True):
    return f"{name} ({role}, active={active})"

print(make_user("Asha"))
print(make_user("Ben", "admin"))
print(make_user("Chen", active=False))
print(make_user(role="editor", name="Dev"))`, out: 'Asha (viewer, active=True)\nBen (admin, active=True)\nChen (viewer, active=False)\nDev (editor, active=True)' },
        { h: 'Which value lands where?', p: 'One function, eleven calls. Pick each and see where every value goes — or which error Python gives.',
          widget: { id: 'argmatch', title: 'Argument matcher', try: 'look at <code>order("tea", 2, True)</code>. Why is <code>gift</code> still False?' } },
        { h: '*args and **kwargs', p: '<code>*args</code> collects extra <b>positional</b> arguments into a tuple. <code>**kwargs</code> collects extra <b>keyword</b> arguments into a dict. The names are just habit; the stars matter.',
          code: R`
def total(*prices, tax=0.05):
    return round(sum(prices) * (1 + tax), 2)

print(total(10, 20, 30))
print(total(10, 20, tax=0))

def log(msg, **fields):
    extra = " ".join(f"{k}={v}" for k, v in fields.items())
    print(f"[log] {msg} {extra}")

log("login", user="asha", ip="10.0.0.7")`, out: '63.0\n30\n[log] login user=asha ip=10.0.0.7' },
        { h: 'Unpack when calling: * and **', p: 'The stars also work the other way: spread a list into positional arguments, or a dict into keyword arguments.',
          code: R`
def point(x, y, z=0):
    return (x, y, z)

coords = [3, 4]
opts = {"y": 1, "z": 9}
print(point(*coords))
print(point(5, **opts))`, out: '(3, 4, 0)\n(5, 1, 9)' },
        { h: 'The mutable default trap', p: 'This bug has caught every Python developer once. Press the button a few times.',
          widget: { id: 'mutdefault', title: 'Default [] is shared!' } },
        { h: 'Keyword-only and positional-only', p: 'A bare <code>*</code> means “everything after me must be named”. Use it for flags so calls are readable: <code>send(msg, urgent=True)</code> instead of <code>send(msg, True)</code>. A <code>/</code> means “everything before me must be positional” (you see it in built-in docs).',
          code: R`
def send(message, *, urgent=False, retries=3):
    return f"{message!r} urgent={urgent} retries={retries}"

print(send("hi", urgent=True))
try:
    send("hi", True)
except TypeError as e:
    print("TypeError:", e)`, out: "'hi' urgent=True retries=3\nTypeError: send() takes 1 positional argument but 2 were given" },
      ],
      gotchas: [
        'Mutable default (<code>def f(x=[])</code>) is shared between calls. Use <code>x=None</code> then <code>if x is None: x = []</code>.',
        'Positional after keyword (<code>f(a=1, 2)</code>) is a SyntaxError.',
        'Passing the same parameter twice (by position and by name) → TypeError “got multiple values”.',
        'Boolean flags passed by position (<code>f(data, True, False)</code>) are unreadable. Make them keyword-only with <code>*</code>.',
      ],
      tryit: [
        { task: 'Write <code>average(*nums)</code> that returns the average, or <code>0</code> when called with no numbers.', sol: 'def average(*nums):\n    if not nums:\n        return 0\n    return sum(nums) / len(nums)\n\nprint(average(4, 8, 6), average())' },
        { task: 'Fix this function so each call gets a fresh list: <code>def tag(word, tags=[]): tags.append(word); return tags</code>.', sol: 'def tag(word, tags=None):\n    if tags is None:\n        tags = []\n    tags.append(word)\n    return tags\n\nprint(tag("a"), tag("b"))' },
        { task: 'Write <code>build_url(base, **params)</code> → <code>build_url("/search", q="tea", page=2)</code> returns <code>"/search?q=tea&amp;page=2"</code>.', sol: 'def build_url(base, **params):\n    if not params:\n        return base\n    query = "&".join(f"{k}={v}" for k, v in params.items())\n    return f"{base}?{query}"\n\nprint(build_url("/search", q="tea", page=2))' },
      ],
      quiz: [
        { q: 'Inside <code>def f(*args)</code>, what type is <code>args</code>?', opts: ['tuple', 'list', 'dict', 'set'], a: 0, why: '*args is always a tuple; **kwargs is a dict.' },
        { q: 'Why is <code>def f(items=[])</code> dangerous?', opts: ['The same list is reused by every call', 'Lists cannot be defaults', 'It is slow', 'It makes items required'], a: 0, why: 'Defaults are created once, when def runs.' },
        { q: 'In <code>def f(a, *, b)</code>, how must you pass b?', opts: ['By name: f(1, b=2)', 'By position: f(1, 2)', 'Either way', 'You cannot pass it'], a: 0, why: 'Parameters after a bare * are keyword-only.' },
        { q: '<code>nums = [1, 2]</code>. Which call is the same as <code>f(1, 2)</code>?', opts: ['f(*nums)', 'f(nums)', 'f(**nums)', 'f(&nums)'], a: 0, why: '* spreads a sequence into positional arguments.' },
      ],
      keywords: ['positional argument', 'keyword argument', 'default value', '*args', '**kwargs', 'unpacking in calls', 'keyword-only', 'mutable default'],
      docs: [['More on defining functions (tutorial)', 'https://docs.python.org/3/tutorial/controlflow.html#more-on-defining-functions']],
      related: ['functions', 'func-values'],
    },

    // ------------------------------------------------------------------
    {
      id: 'scope', stage: 'funcs', e: '🎯', level: 2,
      title: 'Scope: where a name lives (LEGB)',
      one: 'When Python sees a name, it looks in four places, in order: <b>L</b>ocal, <b>E</b>nclosing, <b>G</b>lobal, <b>B</b>uilt-in. Assigning to a name inside a function makes it local to that function.',
      why: '“Why didn’t my variable change?” and “UnboundLocalError” are scope questions. Understanding LEGB also explains closures, which power decorators later.',
      remember: 'Reading looks outward (L → E → G → B). Assigning creates a <b>local</b> name — unless you say <code>global</code> or <code>nonlocal</code>. Prefer passing values in and returning them out.',
      analogy: { e: '🏠', t: 'Looking for your keys: first your pocket (local), then the room (enclosing), then the house (global), then the building’s lost-and-found (built-in). You stop at the first place you find them.' },
      sections: [
        { h: 'The four rings', p: 'Turn each <code>x</code> on and off and see which one <code>print(x)</code> finds. Every code block is runnable.',
          widget: { id: 'legb', title: 'LEGB lookup', try: 'turn off <b>local x</b>, then <b>enclosing x</b>. Then switch to <b>look up len</b>.' } },
        { h: 'Assigning makes a local name', p: 'Inside a function, <code>count = …</code> creates a new local <code>count</code>. It does not touch the global one. Worse: if you read it <i>before</i> assigning in the same function, you get <b>UnboundLocalError</b>.',
          code: R`
count = 0

def add_one():
    count = 1          # a NEW local variable
    return count

add_one()
print(count)           # global is still 0

def broken():
    count += 1         # reads local count before it exists

try:
    broken()
except UnboundLocalError as e:
    print(type(e).__name__)`, out: '0\nUnboundLocalError' },
        { h: 'global and nonlocal (use rarely)', p: '<code>global name</code> lets a function change a module-level variable. <code>nonlocal name</code> lets an inner function change a variable of the outer function. Both work — but code that passes values in and returns them is easier to test.',
          code: R`
total = 0
def add(n):
    global total
    total += n

add(5); add(7)
print(total)

# Better: no hidden state
def add_pure(total, n):
    return total + n
print(add_pure(add_pure(0, 5), 7))`, out: '12\n12' },
        { h: 'Closures: functions that remember', p: 'An inner function can use variables from the outer function — even after the outer function has finished. That is a <b>closure</b>. It is how you make “function factories”.',
          code: R`
def make_multiplier(factor):
    def multiply(x):
        return x * factor      # remembers factor
    return multiply

double = make_multiplier(2)
triple = make_multiplier(3)
print(double(10), triple(10))

def make_counter():
    n = 0
    def tick():
        nonlocal n
        n += 1
        return n
    return tick

c = make_counter()
print(c(), c(), c())`, out: '20 30\n1 2 3' },
        { h: 'Do not hide built-ins', p: 'The B ring holds <code>list</code>, <code>str</code>, <code>sum</code>, <code>id</code>, <code>input</code>… Using these as variable names hides the real ones.',
          code: R`
sum = 10                # hides the built-in sum
try:
    sum([1, 2, 3])
except TypeError as e:
    print("TypeError:", e)
del sum                 # remove our name → built-in is visible again
print(sum([1, 2, 3]))`, out: "TypeError: 'int' object is not callable\n6" },
      ],
      gotchas: [
        '<code>UnboundLocalError</code> = you assign to a name somewhere in the function, so Python treats it as local everywhere in that function.',
        'Loops and <code>if</code> blocks do <b>not</b> create a new scope in Python. A variable made inside a <code>for</code> still exists after it.',
        'Late binding in closures: <code>[lambda: i for i in range(3)]</code> — all three return 2. Use <code>lambda i=i: i</code> to capture the current value.',
        'Too many <code>global</code>s make code hard to follow and test. Pass arguments and return results.',
      ],
      tryit: [
        { task: 'Write <code>make_greeter(greeting)</code> that returns a function; <code>make_greeter("Hi")("Asha")</code> → <code>"Hi, Asha"</code>.', sol: 'def make_greeter(greeting):\n    def greet(name):\n        return f"{greeting}, {name}"\n    return greet\n\nprint(make_greeter("Hi")("Asha"))' },
        { task: 'Predict, then run: <code>for i in range(3): pass</code> then <code>print(i)</code>.', sol: 'for i in range(3):\n    pass\nprint(i)   # 2 — loops do not make a new scope' },
        {"task": "Write <code>make_counter()</code> that returns a function. Each call of that function returns the next number: 1, 2, 3. Use <code>nonlocal</code>, not <code>global</code>.", "sol": "def make_counter():\n    n = 0\n    def next_number():\n        nonlocal n\n        n += 1\n        return n\n    return next_number\n\ntickets = make_counter()\nprint(tickets(), tickets(), tickets())   # 1 2 3"},
        {"task": "Predict, then run: which <code>x</code> does each <code>print</code> see?<pre>x = \"global\"\ndef outer():\n    x = \"enclosing\"\n    def inner():\n        return x\n    return inner()\nprint(outer(), x)</pre>", "sol": "x = \"global\"\n\ndef outer():\n    x = \"enclosing\"\n    def inner():\n        return x          # not local → Enclosing\n    return inner()\n\nprint(outer(), x)          # enclosing global"},
      ],
      quiz: [
        { q: 'In what order does Python look up a name?', opts: ['Local, Enclosing, Global, Built-in', 'Global, Local, Built-in, Enclosing', 'Built-in first', 'Only Local and Global'], a: 0, why: 'LEGB, and it stops at the first match.' },
        { q: 'A function does <code>x = 5</code>. There is also a global <code>x = 1</code>. After calling it, global x is…', opts: ['1', '5', 'None', 'Error'], a: 0, why: 'Assignment inside a function makes a new local name.' },
        { q: 'What is a closure?', opts: ['An inner function that remembers variables from its outer function', 'A function that closes a file', 'The last line of a function', 'A way to end a loop'], a: 0, why: 'The inner function keeps access to the enclosing scope.' },
        {"q": "What happens?<pre>count = 0\ndef add():\n    count += 1\nadd()</pre>", "opts": ["UnboundLocalError", "count becomes 1", "Nothing: count stays 0", "SyntaxError"], "a": 0, "why": "<code>count += 1</code> assigns, so <code>count</code> is local in the <b>whole</b> function — and it is read before it has a value. Pass the value in and return the new one."},
        {"q": "What does <code>nonlocal total</code> do inside an inner function?", "opts": ["Lets the inner function change <code>total</code> of the outer function", "Makes <code>total</code> a global name", "Makes a copy of <code>total</code>", "Deletes <code>total</code> after the call"], "a": 0, "why": "<code>nonlocal</code> = “the variable of the function around me”. <code>global</code> = “the variable of the module”."},
      ],
      keywords: ['scope', 'LEGB', 'local', 'global', 'nonlocal', 'UnboundLocalError', 'closure', 'shadowing built-ins'],
      docs: [['Python scopes and namespaces (tutorial)', 'https://docs.python.org/3/tutorial/classes.html#python-scopes-and-namespaces'], ['Why UnboundLocalError? (FAQ)', 'https://docs.python.org/3/faq/programming.html#why-am-i-getting-an-unboundlocalerror-when-the-variable-has-a-value']],
      related: ['functions', 'func-values'],
    },

    // ------------------------------------------------------------------
    {
      id: 'func-values', stage: 'funcs', e: '🎁', level: 2,
      title: 'Functions are values: lambda, map, filter, key=',
      one: 'In Python a function is a value like any other. You can store it in a variable, put it in a dict, and <b>pass it to another function</b> — like <code>sorted(words, key=len)</code>.',
      why: 'Sorting by a field, picking the max by some rule, choosing an action from a dict — all of these pass functions around. It is also the base of decorators and callbacks.',
      remember: '<code>len</code> is the function; <code>len(x)</code> calls it. Pass the function <b>without</b> brackets. A <code>lambda</code> is a tiny one-line function with no name.',
      analogy: { e: '📋', t: 'Handing someone a function is like handing a new colleague a <b>recipe card</b> instead of a cooked meal. <code>sorted(…, key=len)</code> says: “here is how to measure each item — you do the sorting”.' },
      sections: [
        { h: 'Store and pass functions', p: 'A function name without brackets is the function object. You can give it another name, or put it in a dict to choose behaviour by a key.',
          code: R`
def shout(text):
    return text.upper() + "!"

say = shout             # no brackets: the function itself
print(say("hi"))

actions = {"up": str.upper, "low": str.lower, "shout": shout}
for name in ["up", "shout"]:
    print(name, "→", actions[name]("Hello"))`, out: 'HI!\nup → HELLO\nshout → HELLO!' },
        { h: 'lambda: a function in one expression', p: '<code>lambda args: expression</code> makes a small function inline. Use it for short <code>key=</code> functions. If it needs a name or more than one line, use <code>def</code>.',
          code: R`
people = [("Asha", 29), ("Ben", 35), ("Chen", 22)]
print(sorted(people, key=lambda p: p[1]))
print(max(people, key=lambda p: p[1])[0])
print(min(["kiwi", "fig", "banana"], key=len))

square = lambda n: n * n    # works, but PEP 8 says: use def for named functions
print(square(7))`, out: "[('Chen', 22), ('Asha', 29), ('Ben', 35)]\nBen\nfig\n49" },
        { h: 'Build a pipeline', p: 'Choose a filter, a map and a sort key. Look at how the functions are passed in — then compare with the comprehension, which is often clearer.',
          widget: { id: 'pipeline', title: 'filter → map → sorted', try: 'pick map <code>len</code> and sort key <code>str.lower</code>. Read the error. Then pick sort key <b>(natural order)</b>.' } },
        { h: 'map and filter (and when not to use them)', p: '<code>map(f, xs)</code> applies f to each item; <code>filter(f, xs)</code> keeps items where f is truthy. Both return lazy iterators — wrap in <code>list()</code> to see them. With a lambda, a comprehension is usually easier to read.',
          code: R`
nums = [1, 2, 3, 4, 5]
print(list(map(str, nums)))                      # nice with a named function
print(list(filter(lambda n: n % 2, nums)))       # works…
print([n for n in nums if n % 2])                 # …but this reads better
print(list(map(lambda a, b: a * b, [1, 2], [3, 4])))`, out: "['1', '2', '3', '4', '5']\n[1, 3, 5]\n[1, 3, 5]\n[3, 8]" },
        { h: 'Helpers from the standard library', p: '<code>operator.itemgetter</code> and <code>attrgetter</code> replace common lambdas. <code>functools.partial</code> pre-fills some arguments.',
          code: R`
from operator import itemgetter
from functools import partial

rows = [{"name": "Asha", "age": 29}, {"name": "Ben", "age": 35}]
print([r["name"] for r in sorted(rows, key=itemgetter("age"), reverse=True)])

def power(base, exp):
    return base ** exp
cube = partial(power, exp=3)
print(cube(2), cube(4))`, out: "['Ben', 'Asha']\n8 64" },
      ],
      gotchas: [
        '<code>sorted(items, key=len())</code> calls len with no argument → TypeError. Write <code>key=len</code>.',
        '<code>map</code> and <code>filter</code> give one-time iterators. Using the result twice gives nothing the second time.',
        'Long lambdas are hard to read and debug. Give the function a name with <code>def</code>.',
        'Lambdas in a loop capture the variable, not the value (see the Scope lesson).',
      ],
      tryit: [
        { task: 'Sort <code>["banana", "Kiwi", "apple"]</code> case-insensitively, longest first.', sol: 'words = ["banana", "Kiwi", "apple"]\nprint(sorted(words, key=lambda w: (-len(w), w.lower())))' },
        { task: 'Make a dict of operations <code>{"+": …, "-": …}</code> and use it to compute <code>8 - 3</code> from the string <code>"-"</code>.', sol: 'import operator\nops = {"+": operator.add, "-": operator.sub, "*": operator.mul}\nprint(ops["-"](8, 3))' },
        { task: 'From <code>products = [("pen", 3.5), ("book", 12.0), ("cup", 7.25)]</code>, print the name of the most expensive one.', sol: 'products = [("pen", 3.5), ("book", 12.0), ("cup", 7.25)]\nprint(max(products, key=lambda p: p[1])[0])' },
        {"task": "From <code>prices = [5, 12, 30]</code>, keep the prices over 10 and add 5% VAT. Do it once with <code>filter</code> + <code>map</code>, and once with a comprehension.", "hint": "<code>filter(lambda p: p &gt; 10, prices)</code>, then <code>map(lambda p: round(p * 1.05, 2), ...)</code>. The comprehension: <code>[... for p in prices if p &gt; 10]</code>.", "sol": "prices = [5, 12, 30]\n\nwith_map = list(map(lambda p: round(p * 1.05, 2), filter(lambda p: p > 10, prices)))\nwith_comp = [round(p * 1.05, 2) for p in prices if p > 10]\nprint(with_map)\nprint(with_comp)   # same result, easier to read"},
      ],
      quiz: [
        { q: 'Which is correct?', opts: ['sorted(words, key=len)', 'sorted(words, key=len())', 'sorted(words, key="len")', 'sorted(words, len)'], a: 0, why: 'Pass the function itself, without calling it.' },
        { q: 'What is <code>(lambda x, y: x + y)(2, 3)</code>?', opts: ['5', '(2, 3)', 'a function', 'Error'], a: 0, why: 'The lambda is defined and called right away.' },
        { q: 'What does <code>map(str, [1, 2])</code> return?', opts: ['A lazy map iterator', "['1', '2']", '"12"', 'A tuple'], a: 0, why: 'map is lazy; wrap it in list() to get a list.' },
        {"q": "What does <code>sorted([3, 1, 2], key=lambda n: -n)</code> give?", "opts": ["[3, 2, 1]", "[1, 2, 3]", "[-3, -2, -1]", "An error"], "a": 0, "why": "The key only decides the <b>order</b>; the list keeps its own values. Sorting by <code>-n</code> puts the biggest first (same as <code>reverse=True</code>)."},
        {"q": "What happens: <code>sorted([\"aa\", \"b\"], key=len())</code>?", "opts": ["TypeError: len() is called right away, with nothing", "Sorted by length", "Sorted A–Z", "It returns None"], "a": 0, "why": "<code>key=</code> needs the function <b>itself</b>: <code>key=len</code>. The brackets call it immediately, with no argument."},
      ],
      keywords: ['first-class function', 'lambda', 'key=', 'map', 'filter', 'higher-order function', 'itemgetter', 'partial', 'callback'],
      docs: [['Sorting HOW TO — key functions', 'https://docs.python.org/3/howto/sorting.html#key-functions'], ['functools', 'https://docs.python.org/3/library/functools.html']],
      related: ['scope', 'comprehensions', 'lists'],
    },

    // ------------------------------------------------------------------
    {
      id: 'exceptions', stage: 'funcs', e: '🧯', level: 2,
      title: 'Errors and exceptions: try, except, raise',
      one: 'When something goes wrong, Python <b>raises</b> an exception. You can <b>catch</b> the ones you expect with <code>try/except</code>, and raise your own with <code>raise</code>.',
      why: 'Real programs meet bad input, missing files, and networks that fail. Good error handling decides whether your script crashes with a confusing message or tells the user exactly what to fix.',
      remember: 'Catch <b>specific</b> exceptions, only where you can do something useful. Never write a bare <code>except:</code> that hides every bug. <code>finally</code> always runs.',
      analogy: { e: '🥅', t: 'An exception is a ball thrown up the call stack. Each function either catches it (<code>except</code>) or lets it fly to its caller. If nobody catches it, it hits the top and the program stops with a traceback.' },
      sections: [
        { h: 'Catch what you expect', p: 'Put the risky line in <code>try</code>. Each <code>except</code> names an error type. <code>as e</code> gives you the error object and its message.',
          code: R`
def to_int(text):
    try:
        return int(text)
    except ValueError as e:
        print("Bad number:", e)
        return None

print(to_int("42"))
print(to_int("4x2"))`, out: "42\nBad number: invalid literal for int() with base 10: '4x2'\nNone" },
        { h: 'Follow the path', p: 'Change the input and see which blocks run. Turn off “catch ValueError” to see an uncaught error — and notice that <code>finally</code> still runs.',
          widget: { id: 'tryflow', title: 'try / except / else / finally', try: 'try <code>"abc"</code>, <code>"0"</code> and <code>"2.5"</code>. Then turn off <b>catch ValueError</b>.' } },
        { h: 'The errors you will meet most', p: '<table class="py-ops"><tr><th>Error</th><th>Usually means</th></tr><tr><td>NameError</td><td>typo in a name, or used before it was assigned</td></tr><tr><td>TypeError</td><td>wrong type: <code>"a" + 1</code>, wrong number of arguments</td></tr><tr><td>ValueError</td><td>right type, bad value: <code>int("abc")</code></td></tr><tr><td>KeyError</td><td>missing dict key</td></tr><tr><td>IndexError</td><td>list index past the end</td></tr><tr><td>AttributeError</td><td>no such method: <code>None.upper()</code></td></tr><tr><td>ZeroDivisionError</td><td>divided by 0</td></tr><tr><td>FileNotFoundError</td><td>wrong path</td></tr><tr><td>ModuleNotFoundError</td><td>package not installed / wrong name</td></tr></table>' },
        { h: 'raise your own errors', p: 'When a function gets input it cannot work with, <b>raise</b> an error with a clear message instead of returning a strange value. Make your own exception class when callers need to catch your errors specifically.',
          code: R`
class InsufficientFunds(Exception):
    pass

def withdraw(balance, amount):
    if amount <= 0:
        raise ValueError(f"amount must be positive, got {amount}")
    if amount > balance:
        raise InsufficientFunds(f"need {amount}, have {balance}")
    return balance - amount

for amt in (30, -5, 500):
    try:
        print("left:", withdraw(100, amt))
    except InsufficientFunds as e:
        print("declined:", e)
    except ValueError as e:
        print("bad input:", e)`, out: 'left: 70\nbad input: amount must be positive, got -5\ndeclined: need 500, have 100' },
        { h: 'Retry, with backoff', p: 'For errors that are often temporary (network, rate limits), retry a few times and wait longer each time. Then give up and <b>re-raise</b>.',
          widget: { id: 'backoff', title: 'Exponential backoff', try: 'set 8 attempts. How long would a user wait in total? Then turn on jitter.' } },
        { h: 'The retry pattern in code', p: '<code>raise</code> with no argument re-raises the current error. <code>raise … from e</code> keeps the original cause in the traceback.',
          code: R`
import random
random.seed(7)

def flaky_call():
    if random.random() < 0.6:
        raise ConnectionError("server busy")
    return "data"

def fetch(retries=4, wait=0.5):
    for attempt in range(1, retries + 1):
        try:
            return flaky_call()
        except ConnectionError as e:
            print(f"try {attempt} failed: {e}; waiting {wait}s")
            if attempt == retries:
                raise RuntimeError("giving up") from e
            wait *= 2       # real code: time.sleep(wait)

print(fetch())`, out: 'try 1 failed: server busy; waiting 0.5s\ntry 2 failed: server busy; waiting 1.0s\ndata', tip: 'Only retry errors that can go away (timeouts, 503, rate limits). Retrying a ValueError just fails slower.' },
      ],
      gotchas: [
        '<code>except:</code> or <code>except Exception: pass</code> hides real bugs (even typos). Catch specific types and at least log the error.',
        'A huge <code>try</code> block makes it unclear which line failed. Keep <code>try</code> small: only the risky line(s).',
        'Do not use exceptions for normal flow you can check cheaply (e.g. use <code>d.get()</code> instead of catching KeyError everywhere).',
        'Read tracebacks bottom-up: the last line is the error, the line above is where it happened in <b>your</b> code.',
      ],
      tryit: [
        { task: 'Write <code>safe_divide(a, b)</code> that returns <code>None</code> and prints a message when b is 0.', sol: 'def safe_divide(a, b):\n    try:\n        return a / b\n    except ZeroDivisionError:\n        print("cannot divide by zero")\n        return None\n\nprint(safe_divide(10, 4), safe_divide(1, 0))' },
        { task: 'Write <code>parse_age(text)</code> that raises <code>ValueError("age must be 0-150")</code> for numbers outside 0–150. Test it with "30", "200", "abc".', sol: 'def parse_age(text):\n    age = int(text)          # may raise ValueError itself\n    if not 0 <= age <= 150:\n        raise ValueError("age must be 0-150")\n    return age\n\nfor t in ["30", "200", "abc"]:\n    try:\n        print(parse_age(t))\n    except ValueError as e:\n        print("error:", e)' },
        { task: 'Sum only the valid numbers in <code>["4", "x", "10", "", "3"]</code>, counting how many were skipped.', sol: 'total, skipped = 0, 0\nfor t in ["4", "x", "10", "", "3"]:\n    try:\n        total += int(t)\n    except ValueError:\n        skipped += 1\nprint(total, skipped)' },
      ],
      quiz: [
        { q: 'When does the <code>else</code> block of a try run?', opts: ['When no exception happened in try', 'When an exception was caught', 'Always', 'Never'], a: 0, why: 'else = “the try succeeded”.' },
        { q: 'When does <code>finally</code> run?', opts: ['Always — error or not', 'Only on error', 'Only without error', 'Only if there is no except'], a: 0, why: 'Use finally for clean-up that must always happen.' },
        { q: 'Why is <code>except: pass</code> bad?', opts: ['It hides every error, including bugs', 'It is slow', 'It is a SyntaxError', 'It only catches ValueError'], a: 0, why: 'Silent failures are the hardest bugs to find.' },
        { q: '<code>int("3.5")</code> raises…', opts: ['ValueError', 'TypeError', 'KeyError', 'Nothing, it returns 3'], a: 0, why: 'The type (str) is fine; the value is not a whole number.' },
      ],
      keywords: ['exception', 'try', 'except', 'else', 'finally', 'raise', 'custom exception', 'traceback', 'retry', 'exponential backoff', 'raise from'],
      docs: [['Errors and exceptions (tutorial)', 'https://docs.python.org/3/tutorial/errors.html'], ['Built-in exceptions', 'https://docs.python.org/3/library/exceptions.html']],
      related: ['functions', 'modules', 'start'],
    },

    // ------------------------------------------------------------------
    {
      id: 'modules', stage: 'funcs', e: '📚', level: 2,
      title: 'Modules and imports',
      one: 'A <b>module</b> is just a <code>.py</code> file. <code>import</code> lets one file use the functions of another — or of Python’s huge standard library.',
      why: 'Real projects are many files, and nobody writes their own date maths or JSON parser. Knowing how imports work saves you from “ModuleNotFoundError” and lets you use the “batteries included” standard library.',
      remember: 'A file runs top to bottom when it is first imported. Put script code under <code>if __name__ == "__main__":</code>. Never name your file like a library (<code>random.py</code>, <code>json.py</code>).',
      analogy: { e: '🧰', t: 'Modules are toolboxes on a shelf. <code>import math</code> brings the whole box to your desk (use <code>math.sqrt</code>). <code>from math import sqrt</code> takes one tool out of the box and puts it in your hand.' },
      sections: [
        { h: 'Three ways to import', p: 'Prefer <code>import module</code> or <code>from module import name</code>. Avoid <code>from module import *</code>: you cannot tell where names came from.',
          code: R`
import math
print(math.sqrt(81), math.pi > 3)

from datetime import date, timedelta
print(date(2026, 12, 25) - timedelta(days=7))

import statistics as stats      # a short alias
print(stats.mean([4, 8, 9]), stats.median([4, 8, 9, 10]))`, out: '9.0 True\n2026-12-18\n7 8.5' },
        { h: 'How Python finds a module', p: 'Click each step. Most import errors are explained by this list.',
          widget: { id: 'stack', title: 'import json — what happens', opts: { intro: 'click from top to bottom.', layers: [
            { e: '🗃️', name: 'Already imported?', tag: 'sys.modules', text: 'Python first checks a cache of modules it already loaded. A module runs only <b>once</b>; the second <code>import</code> is instant and reuses it.' },
            { e: '📁', name: 'Your own folder', tag: 'sys.path[0]', text: 'Next it looks in the folder of the script you ran. This is why a file named <code>json.py</code> or <code>random.py</code> in your project <b>hides</b> the real library — a very common bug.' },
            { e: '🐍', name: 'Standard library', tag: 'batteries', text: 'Then Python’s own library: <code>json</code>, <code>csv</code>, <code>datetime</code>, <code>pathlib</code>, <code>random</code>, <code>re</code>, <code>collections</code>… No install needed.' },
            { e: '📦', name: 'site-packages', tag: 'pip install', text: 'Then packages installed with <code>pip</code> into the current environment (stage 5 covers virtual environments). Installed in another environment = not found here.' },
            { e: '💥', name: 'Not found', tag: 'ModuleNotFoundError', text: 'Nothing matched. Check the spelling, check you activated the right environment, then <code>pip install</code> it. (The import name can differ from the pip name: <code>pip install pillow</code> → <code>import PIL</code>.)' },
          ] } } },
        { h: 'Your own module', p: 'Two files in the same folder. <code>main.py</code> imports <code>pricing.py</code>. (These two files are shown together; run them on your computer.)',
          code: R`
# pricing.py
VAT = 0.05

def with_vat(amount):
    return round(amount * (1 + VAT), 2)

# main.py
import pricing
from pricing import with_vat

print(pricing.VAT)
print(with_vat(100))`, norun: true, out: '0.05\n105.0' },
        { h: 'if __name__ == "__main__"', p: 'Every module has a <code>__name__</code>. When you <b>run</b> a file it is <code>"__main__"</code>; when it is <b>imported</b> it is the module name. Use this guard so test or script code does not run on import.',
          code: R`
def slugify(title):
    return "-".join(title.lower().split())

def main():
    print(slugify("Hello Python World"))

if __name__ == "__main__":
    main()          # runs with: python3 tools.py — NOT when imported`, out: 'hello-python-world' },
        { h: 'Packages: folders of modules', p: 'A folder of modules is a <b>package</b> (add an <code>__init__.py</code> file to be explicit). Import with dots. Keep a flat, simple layout until you really need more.',
          code: R`
shop/
├── main.py
└── shop_lib/
    ├── __init__.py
    ├── pricing.py
    └── emails.py

# in main.py
from shop_lib.pricing import with_vat
from shop_lib import emails`, lang: 'text' },
        { h: 'A quick tour of the standard library', p: 'All of these are already installed. Run it.',
          code: R`
import json, random, re
from collections import Counter
from pathlib import Path

print(json.dumps({"ok": True, "n": 3}))
random.seed(1); print(random.choice(["red", "green", "blue"]))
print(re.findall(r"\d+", "order 12, qty 3"))
print(Counter("banana").most_common(1))
print(Path("reports/2026/sales.csv").suffix)`, out: '{"ok": true, "n": 3}\nred\n[\'12\', \'3\']\n[(\'a\', 3)]\n.csv' },
      ],
      gotchas: [
        'A file named <code>random.py</code> (or <code>json.py</code>, <code>email.py</code>…) in your folder hides the real module → strange AttributeErrors.',
        'Circular imports (a imports b, b imports a) → ImportError or half-loaded modules. Move shared code into a third module.',
        'Importing runs the whole file. Without the <code>__main__</code> guard, its script code runs too.',
        '<code>from x import *</code> fills your namespace with unknown names and can overwrite your own.',
      ],
      tryit: [
        { task: 'Use the <code>statistics</code> module to print the mean and the standard deviation of <code>[2, 4, 4, 4, 5, 5, 7, 9]</code>.', sol: 'import statistics\ndata = [2, 4, 4, 4, 5, 5, 7, 9]\nprint(statistics.mean(data), statistics.pstdev(data))' },
        { task: 'Print how many days are left until 31 December 2026 from 12 December 2026, using <code>datetime.date</code>.', sol: 'from datetime import date\nprint((date(2026, 12, 31) - date(2026, 12, 12)).days)' },
        { task: 'Pick 3 different random winners from <code>["Asha", "Ben", "Chen", "Dev", "Eli"]</code>.', hint: '<code>random.sample</code>', sol: 'import random\nprint(random.sample(["Asha", "Ben", "Chen", "Dev", "Eli"], 3))' },
        {"task": "Make your own module: write <code>tools.py</code> with <code>vat(x)</code> and an <code>if __name__ == \"__main__\":</code> block, then <code>import tools</code> and call it. (The code writes the file first, so it also runs with ▶ Run.)", "hint": "In your editor you would just create <code>tools.py</code> next to your script. On import, <code>__name__</code> is <code>\"tools\"</code>, so the <code>__main__</code> block does <b>not</b> run.", "sol": "from pathlib import Path\nimport importlib\n\nPath(\"tools.py\").write_text(\n    \"def vat(x):\\n\"\n    \"    return round(x * 1.05, 2)\\n\"\n    \"\\n\"\n    \"if __name__ == '__main__':\\n\"\n    \"    print('tools.py run directly')\\n\"\n)\nimportlib.invalidate_caches()\n\nimport tools\nprint(tools.vat(200))\nprint(tools.__name__)   # tools — so the __main__ block did not run"},
      ],
      quiz: [
        { q: 'What is <code>__name__</code> in a file you run directly?', opts: ['"__main__"', 'The file name', '"main"', 'None'], a: 0, why: 'Imported modules get their own name; the started script gets "__main__".' },
        { q: 'You named your file <code>random.py</code>. <code>import random; random.randint(1, 6)</code> fails. Why?', opts: ['Python imports your file instead of the real module', 'random is not installed', 'randint was removed', 'You need pip'], a: 0, why: 'Your folder is searched before the standard library.' },
        { q: 'How many times does a module’s top-level code run if you import it in 3 files?', opts: ['Once', 'Three times', 'Never', 'Each time a function is called'], a: 0, why: 'Modules are cached in sys.modules after the first import.' },
        {"q": "After <code>from math import sqrt</code>, which call works?", "opts": ["<code>sqrt(16)</code>", "<code>math.sqrt(16)</code>", "Both", "Neither: you must also <code>import math</code>"], "a": 0, "why": "<code>from math import sqrt</code> brings in only the name <code>sqrt</code>. The name <code>math</code> is not defined, so <code>math.sqrt</code> gives NameError."},
        {"q": "Which import should you <b>avoid</b> in real code?", "opts": ["<code>from os import *</code>", "<code>import os</code>", "<code>from os import path</code>", "<code>import os.path as p</code>"], "a": 0, "why": "<code>*</code> pours every name of the module into your file. You cannot see where a name came from, and it can silently replace your own names."},
      ],
      keywords: ['module', 'import', 'from … import', 'alias', 'standard library', 'sys.path', 'sys.modules', '__name__', '__main__', 'package', '__init__.py', 'ModuleNotFoundError'],
      docs: [['Modules (tutorial)', 'https://docs.python.org/3/tutorial/modules.html'], ['The Python Standard Library', 'https://docs.python.org/3/library/index.html']],
      related: ['exceptions', 'functions'],
    },
  ]);
})(window.SD);
