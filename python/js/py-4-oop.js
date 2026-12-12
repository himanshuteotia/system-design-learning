// Stage 4 — Classes & objects: classes, dunder methods, dataclasses, inheritance/composition, properties.
(function (SD) {
  'use strict';
  const R = SD.pyR;
  SD.pyAdd([
    // ------------------------------------------------------------------
    {
      id: 'classes', stage: 'oop', e: '🏛️', level: 2,
      title: 'Classes and objects: __init__, self and methods',
      one: 'A <b>class</b> is a blueprint. An <b>object</b> (instance) is one thing built from it, with its own data. <b>Methods</b> are functions that belong to the class and work on that data through <code>self</code>.',
      why: 'When data and the functions that use it always travel together — an account and its deposit/withdraw rules, an order and its total — a class keeps them in one place and stops invalid changes.',
      remember: '<code>self</code> is the object the method was called on: <code>a.deposit(5)</code> means <code>Account.deposit(a, 5)</code>. Data set on <code>self</code> belongs to one object; data in the class body is shared.',
      analogy: { e: '📐', t: 'A class is the architect’s plan for a house. Each house built from it (an object) has its own furniture and its own colour. Painting one house does not paint the others — but changing the plan changes every house built from it afterwards.' },
      sections: [
        { h: 'Your first class', p: '<code>__init__</code> runs when you create an object and sets its starting data. Every method takes <code>self</code> first — Python fills it in for you.',
          code: R`
class Account:
    def __init__(self, owner, balance=0):
        self.owner = owner
        self.balance = balance

    def deposit(self, amount):
        self.balance += amount
        return self.balance

a = Account("Asha", 100)
b = Account("Ben")
a.deposit(25)
print(a.owner, a.balance)
print(b.owner, b.balance)
print(type(a).__name__, isinstance(a, Account))`, out: 'Asha 125\nBen 0\nAccount True' },
        { h: 'One blueprint, many objects', p: 'Click the actions. Watch which box changes — the class or one object — and run the program on the right at any point.',
          widget: { id: 'blueprint', title: 'Class vs instances', try: 'make a and b, then click <code>Account.bank = "NewBank"</code> and then <code>a.bank = "MyBank"</code>. Who sees which bank?' } },
        { h: 'Methods keep the rules in one place', p: 'Without a class, any code can set <code>balance = -500</code>. With a method, the rule lives in one place, and every caller gets it.',
          code: R`
class Account:
    def __init__(self, owner, balance=0):
        self.owner = owner
        self.balance = balance

    def withdraw(self, amount):
        if amount <= 0:
            raise ValueError("amount must be positive")
        if amount > self.balance:
            raise ValueError(f"{self.owner} has only {self.balance}")
        self.balance -= amount

acct = Account("Asha", 50)
acct.withdraw(20)
try:
    acct.withdraw(100)
except ValueError as e:
    print("refused:", e)
print(acct.balance)`, out: 'refused: Asha has only 30\n30' },
        { h: 'Class attributes vs instance attributes', p: 'Put <b>shared constants</b> in the class body. Never put a <b>mutable</b> value (a list) there for per-object data — every object would share it, like the mutable-default trap.',
          code: R`
class Cart:
    tax = 0.05                 # fine: a shared constant
    items = []                 # BUG: one list for every cart

c1, c2 = Cart(), Cart()
c1.items.append("tea")
print(c2.items)                # c2 sees c1's tea!

class Cart:
    tax = 0.05
    def __init__(self):
        self.items = []        # each cart gets its own list

c1, c2 = Cart(), Cart()
c1.items.append("tea")
print(c1.items, c2.items)`, out: "['tea']\n['tea'] []" },
        { h: 'Do you even need a class?', p: 'Not everything should be a class. A function that takes data and returns data is often simpler. Use a class when you have <b>state that changes</b> plus <b>rules about it</b>, or many functions that all take the same data.',
          code: R`
# A class with one method and no state is just a function in disguise:
class TaxCalculator:
    def calculate(self, amount):
        return amount * 0.05

# Simpler:
def tax(amount):
    return amount * 0.05

print(TaxCalculator().calculate(200), tax(200))`, out: '10.0 10.0' },
      ],
      gotchas: [
        'Forgetting <code>self</code> in the method definition → <code>TypeError: deposit() takes 1 positional argument but 2 were given</code>.',
        'Forgetting <code>self.</code> inside a method: <code>balance += x</code> creates/reads a local variable, not the attribute.',
        'Mutable class attributes (<code>items = []</code> in the class body) are shared by every object.',
        'Class names use <b>CapWords</b> (<code>BankAccount</code>); methods and attributes use snake_case.',
        'Calling the class without brackets: <code>a = Account</code> gives the class itself, not an object.',
      ],
      tryit: [
        { task: 'Write a <code>Counter</code> class with <code>increment()</code>, <code>reset()</code> and a <code>value</code> attribute starting at 0.', sol: 'class Counter:\n    def __init__(self):\n        self.value = 0\n\n    def increment(self):\n        self.value += 1\n\n    def reset(self):\n        self.value = 0\n\nc = Counter()\nc.increment(); c.increment()\nprint(c.value)\nc.reset()\nprint(c.value)' },
        { task: 'Write <code>Rectangle(w, h)</code> with methods <code>area()</code> and <code>is_square()</code>.', sol: 'class Rectangle:\n    def __init__(self, w, h):\n        self.w = w\n        self.h = h\n\n    def area(self):\n        return self.w * self.h\n\n    def is_square(self):\n        return self.w == self.h\n\nr = Rectangle(3, 3)\nprint(r.area(), r.is_square())' },
        { task: 'Write a <code>TodoList</code> with <code>add(task)</code>, <code>done(task)</code> and <code>pending()</code> that returns the tasks not done.', sol: 'class TodoList:\n    def __init__(self):\n        self.tasks = {}\n\n    def add(self, task):\n        self.tasks[task] = False\n\n    def done(self, task):\n        self.tasks[task] = True\n\n    def pending(self):\n        return [t for t, d in self.tasks.items() if not d]\n\ntodo = TodoList()\ntodo.add("email"); todo.add("report")\ntodo.done("email")\nprint(todo.pending())' },
        {"task": "Write <code>BankAccount(owner)</code> with <code>deposit(amount)</code> and <code>withdraw(amount)</code>. <code>withdraw</code> raises <code>ValueError</code> when there is not enough money.", "hint": "Start <code>self.balance = 0</code> in <code>__init__</code>. In <code>withdraw</code>, check <code>if amount &gt; self.balance:</code> <b>before</b> you subtract.", "sol": "class BankAccount:\n    def __init__(self, owner):\n        self.owner = owner\n        self.balance = 0\n\n    def deposit(self, amount):\n        self.balance += amount\n\n    def withdraw(self, amount):\n        if amount > self.balance:\n            raise ValueError(f\"only {self.balance} left\")\n        self.balance -= amount\n\nacc = BankAccount(\"Asha\")\nacc.deposit(100)\nacc.withdraw(30)\nprint(acc.owner, acc.balance)\ntry:\n    acc.withdraw(500)\nexcept ValueError as e:\n    print(\"Refused:\", e)"},
      ],
      quiz: [
        { q: 'What is <code>self</code>?', opts: ['The object the method was called on', 'The class', 'A keyword that must be called self', 'The first argument the caller types'], a: 0, why: 'Python passes the object automatically. “self” is only a naming habit, but always use it.' },
        { q: 'When does <code>__init__</code> run?', opts: ['When you create an object: Account(...)', 'When you define the class', 'When the program ends', 'Every time a method runs'], a: 0, why: 'It initialises each new object.' },
        { q: '<code>class C: items = []</code>. <code>a, b = C(), C()</code>; <code>a.items.append(1)</code>. What is <code>b.items</code>?', opts: ['[1]', '[]', 'Error', 'None'], a: 0, why: 'items is one list on the class, shared by all objects.' },
        {"q": "What does this print?<pre>class Dog:\n    def __init__(self, name):\n        self.name = name\n\nprint(Dog(\"Rex\"))</pre>", "opts": ["Something like <code>&lt;__main__.Dog object at 0x…&gt;</code>", "Rex", "Dog(Rex)", "An error"], "a": 0, "why": "Python does not know how to show your object, so it prints its class and memory address. Add a <code>__repr__</code> method to choose the text."},
        {"q": "What happens?<pre>class A:\n    def hi():\n        return \"hi\"\n\nA().hi()</pre>", "opts": ["TypeError: hi() takes 0 arguments but 1 was given", "It returns \"hi\"", "It returns None", "NameError: self"], "a": 0, "why": "<code>A().hi()</code> passes the object as the first argument. Every normal method needs <code>self</code> first: <code>def hi(self):</code>."},
      ],
      keywords: ['class', 'object', 'instance', '__init__', 'self', 'method', 'attribute', 'class attribute', 'isinstance', 'CapWords'],
      docs: [['Classes (tutorial)', 'https://docs.python.org/3/tutorial/classes.html'], ['Class and instance variables', 'https://docs.python.org/3/tutorial/classes.html#class-and-instance-variables']],
      related: ['dunder', 'dataclasses', 'properties'],
    },

    // ------------------------------------------------------------------
    {
      id: 'dunder', stage: 'oop', e: '✨', level: 2,
      title: 'Special (dunder) methods: make objects feel built-in',
      one: 'Methods with double underscores — <code>__repr__</code>, <code>__eq__</code>, <code>__add__</code>, <code>__len__</code> — tell Python what <code>print()</code>, <code>==</code>, <code>+</code> and <code>len()</code> should do with your objects.',
      why: 'Without them, your objects print as <code>&lt;Money object at 0x10f…&gt;</code> and two equal values are not <code>==</code>. With a few dunders, your objects work with print, sorted, sum, in and for, like Python’s own types.',
      remember: 'Always write a <code>__repr__</code>. Add <code>__eq__</code> when two objects with the same data should be equal. Python calls these for you — you almost never call <code>obj.__add__()</code> yourself.',
      analogy: { e: '🔌', t: 'Dunder methods are standard sockets in a wall. <code>print</code>, <code>+</code> and <code>==</code> are appliances that only plug into a specific socket. Install the socket (<code>__add__</code>) and the appliance (<code>+</code>) just works.' },
      sections: [
        { h: 'Switch them on and off', p: 'A small <code>Money</code> class. Turn each method off and see what Python falls back to.',
          widget: { id: 'dunder', title: 'Which dunder does Python call?', try: 'pick <code>m == Money(10)</code> and switch off <b>__eq__</b>. Then pick <code>print(m)</code> and switch off <b>__str__</b>, then <b>__repr__</b>.' } },
        { h: '__repr__ and __str__', p: '<code>__repr__</code> is for developers: it should look like code that would recreate the object. <code>__str__</code> is for users. If there is no <code>__str__</code>, Python uses <code>__repr__</code>. In f-strings, <code>{x!r}</code> forces repr.',
          code: R`
class Money:
    def __init__(self, amount, cur="AED"):
        self.amount = amount
        self.cur = cur
    def __repr__(self):
        return f"Money({self.amount}, {self.cur!r})"
    def __str__(self):
        return f"{self.amount:.2f} {self.cur}"

m = Money(12.5)
print(m)
print(f"{m!r}")
print([m])            # containers show repr`, out: "12.50 AED\nMoney(12.5, 'AED')\n[Money(12.5, 'AED')]" },
        { h: 'Make a collection-like class', p: '<code>__len__</code>, <code>__iter__</code>, <code>__contains__</code> and <code>__getitem__</code> let your class work with <code>len()</code>, <code>for</code>, <code>in</code> and <code>[ ]</code>.',
          code: R`
class Playlist:
    def __init__(self, *songs):
        self._songs = list(songs)
    def __len__(self):
        return len(self._songs)
    def __iter__(self):
        return iter(self._songs)
    def __contains__(self, song):
        return song in self._songs
    def __getitem__(self, i):
        return self._songs[i]

p = Playlist("Intro", "Rain", "Outro")
print(len(p), "Rain" in p, p[0], p[-1])
for song in p:
    print("♪", song)`, out: '3 True Intro Outro\n♪ Intro\n♪ Rain\n♪ Outro' },
        { h: 'Operators and comparisons', p: 'Return <code>NotImplemented</code> when the other value is the wrong type — Python then tries the other side or raises a clean TypeError. <code>functools.total_ordering</code> fills in <code>&lt;=</code>, <code>&gt;</code>, <code>&gt;=</code> from <code>__eq__</code> + <code>__lt__</code>.',
          code: R`
from functools import total_ordering

@total_ordering
class Version:
    def __init__(self, text):
        self.parts = tuple(int(p) for p in text.split("."))
    def __repr__(self):
        return "v" + ".".join(map(str, self.parts))
    def __eq__(self, other):
        if not isinstance(other, Version):
            return NotImplemented
        return self.parts == other.parts
    def __lt__(self, other):
        return self.parts < other.parts

vs = [Version("1.10.0"), Version("1.2.3"), Version("1.2.10")]
print(sorted(vs))
print(max(vs), Version("2.0") >= Version("1.9"))`, out: '[v1.2.3, v1.2.10, v1.10.0]\nv1.10.0 True', tip: 'Comparing version strings as text gets this wrong (<code>"1.10" &lt; "1.2"</code> is True!). Turning them into tuples of ints fixes it.' },
      ],
      gotchas: [
        'Defining <code>__eq__</code> makes objects <b>unhashable</b> (no dict keys / set items) unless you also define <code>__hash__</code> — or use <code>@dataclass(frozen=True)</code>.',
        '<code>__str__</code> without <code>__repr__</code> still shows the ugly address inside lists and the debugger. Write <code>__repr__</code> first.',
        'Do not invent your own dunder names (<code>__mything__</code>). They are reserved for Python.',
        'Return <code>NotImplemented</code> (not <code>False</code>, not an error) for unsupported types in operator methods.',
      ],
      tryit: [
        { task: 'Give a <code>Point(x, y)</code> class a <code>__repr__</code> and an <code>__add__</code> so <code>Point(1, 2) + Point(3, 4)</code> prints <code>Point(4, 6)</code>.', sol: 'class Point:\n    def __init__(self, x, y):\n        self.x, self.y = x, y\n    def __repr__(self):\n        return f"Point({self.x}, {self.y})"\n    def __add__(self, other):\n        return Point(self.x + other.x, self.y + other.y)\n\nprint(Point(1, 2) + Point(3, 4))' },
        { task: 'Make a <code>Basket</code> that supports <code>len(basket)</code> and <code>"apple" in basket</code>.', sol: 'class Basket:\n    def __init__(self, *items):\n        self.items = list(items)\n    def __len__(self):\n        return len(self.items)\n    def __contains__(self, x):\n        return x in self.items\n\nb = Basket("apple", "kiwi")\nprint(len(b), "apple" in b)' },
        {"task": "Make <code>Money(amount)</code> work with <code>==</code>, <code>&lt;</code>, <code>&lt;=</code> and <code>sorted()</code>. Write only <code>__eq__</code> and <code>__lt__</code>, and let <code>@functools.total_ordering</code> add the rest.", "hint": "<code>total_ordering</code> builds <code>&lt;=</code>, <code>&gt;</code> and <code>&gt;=</code> from <code>__eq__</code> + <code>__lt__</code>. Add a <code>__repr__</code> so the sorted list is readable.", "sol": "from functools import total_ordering\n\n@total_ordering\nclass Money:\n    def __init__(self, amount):\n        self.amount = amount\n    def __eq__(self, other):\n        return self.amount == other.amount\n    def __lt__(self, other):\n        return self.amount < other.amount\n    def __repr__(self):\n        return f\"Money({self.amount})\"\n\nprint(sorted([Money(50), Money(5), Money(20)]))\nprint(Money(5) <= Money(5), Money(9) > Money(5))"},
        {"task": "Give a <code>Playlist</code> a <code>__getitem__</code> so <code>p[0]</code>, <code>p[-1]</code> and <code>p[1:]</code> work — and see that a <code>for</code> loop now works too.", "hint": "Just pass the index (or slice) on to the inner list: <code>return self.songs[i]</code>. With no <code>__iter__</code>, <code>for</code> calls <code>__getitem__(0)</code>, <code>(1)</code>… until IndexError.", "sol": "class Playlist:\n    def __init__(self, songs):\n        self.songs = songs\n    def __getitem__(self, i):\n        return self.songs[i]        # works for numbers and slices\n\np = Playlist([\"Intro\", \"Focus\", \"Outro\"])\nprint(p[0], p[-1], p[1:])\nfor song in p:\n    print(\"♪\", song)"},
      ],
      quiz: [
        { q: 'Which method does <code>print(obj)</code> use first?', opts: ['__str__', '__repr__', '__print__', '__format__ only'], a: 0, why: 'print uses str(), which uses __str__, falling back to __repr__.' },
        { q: 'Without <code>__eq__</code>, when is <code>a == b</code> True for two objects?', opts: ['Only when they are the same object', 'When all attributes match', 'Never', 'Always'], a: 0, why: 'The default __eq__ compares identity (is).' },
        { q: 'Which dunder makes <code>len(x)</code> work?', opts: ['__len__', '__size__', '__count__', '__length__'], a: 0, why: 'len() calls __len__.' },
        {"q": "Which dunder lets <code>sorted()</code> put your objects in order?", "opts": ["<code>__lt__</code>", "<code>__sort__</code>", "<code>__order__</code>", "<code>__cmp__</code>"], "a": 0, "why": "<code>sorted</code> compares items with <code>&lt;</code>, and <code>a &lt; b</code> calls <code>a.__lt__(b)</code>. (<code>__cmp__</code> was Python 2 only.)"},
        {"q": "What does this print?<pre>class Box:\n    def __init__(self, items):\n        self.items = items\n    def __bool__(self):\n        return len(self.items) > 0\n\nprint(\"full\" if Box([]) else \"empty\")</pre>", "opts": ["empty", "full", "TypeError", "None"], "a": 0, "why": "<code>if obj</code> calls <code>__bool__</code> (or <code>__len__</code> if there is no <code>__bool__</code>). An empty box is falsy, like an empty list."},
      ],
      keywords: ['dunder method', '__repr__', '__str__', '__eq__', '__lt__', '__add__', '__len__', '__iter__', '__contains__', 'NotImplemented', 'total_ordering'],
      docs: [['Data model — special method names', 'https://docs.python.org/3/reference/datamodel.html#special-method-names']],
      related: ['classes', 'dataclasses'],
    },

    // ------------------------------------------------------------------
    {
      id: 'dataclasses', stage: 'oop', e: '🗃️', level: 2,
      title: 'Dataclasses: classes for data, without the boilerplate',
      one: 'Write <code>@dataclass</code> above a class with typed fields, and Python writes <code>__init__</code>, <code>__repr__</code> and <code>__eq__</code> for you. Add <code>order=True</code> or <code>frozen=True</code> for more.',
      why: 'Most classes you write at work just hold data: a user, an order line, a config. Dataclasses make them short, readable and correct — and they are the modern default for this job.',
      remember: 'Fields are written as <code>name: type</code> (with optional defaults). Fields with defaults must come after fields without. For a list default use <code>field(default_factory=list)</code>.',
      analogy: { e: '📝', t: 'A dataclass is a form template. You list the fields (name, price, qty) and the printer produces ready-to-use forms with labels, a neat printout and a “same as” check — you never draw the boxes yourself.' },
      sections: [
        { h: 'Before and after', p: 'Same behaviour, a third of the code.',
          code: R`
from dataclasses import dataclass

class ItemOld:
    def __init__(self, name, price, qty=1):
        self.name = name
        self.price = price
        self.qty = qty
    def __repr__(self):
        return f"ItemOld(name={self.name!r}, price={self.price!r}, qty={self.qty!r})"
    def __eq__(self, other):
        return (self.name, self.price, self.qty) == (other.name, other.price, other.qty)

@dataclass
class Item:
    name: str
    price: float
    qty: int = 1

    def total(self):               # normal methods still work
        return self.price * self.qty

i = Item("tea", 8.0, 3)
print(i, i.total(), i == Item("tea", 8.0, 3))`, out: "Item(name='tea', price=8.0, qty=3) 24.0 True" },
        { h: 'See what it writes for you', p: 'Switch the options. The left side runs; the right side shows roughly the code the decorator generates.',
          widget: { id: 'dataclassgen', title: '@dataclass options', try: 'turn on <b>frozen=True</b> and run it. Then turn on <b>order=True</b> and read the new methods on the right.' } },
        { h: 'Defaults, factories and __post_init__', p: '<code>field(default_factory=list)</code> gives each object its own list. <code>__post_init__</code> runs after the generated <code>__init__</code> — use it to check or derive values.',
          code: R`
from dataclasses import dataclass, field, asdict

@dataclass
class Order:
    customer: str
    lines: list = field(default_factory=list)
    discount: float = 0.0

    def __post_init__(self):
        if not 0 <= self.discount <= 0.5:
            raise ValueError("discount must be 0-50%")

    def add(self, name, price, qty=1):
        self.lines.append((name, price, qty))

    @property
    def total(self):
        gross = sum(p * q for _, p, q in self.lines)
        return round(gross * (1 - self.discount), 2)

o = Order("Asha", discount=0.1)
o.add("tea", 8.0, 2); o.add("cake", 15.0)
print(o.total)
print(asdict(o))
print(Order("Ben").lines)          # its own empty list`, out: "27.9\n{'customer': 'Asha', 'lines': [('tea', 8.0, 2), ('cake', 15.0, 1)], 'discount': 0.1}\n[]" },
        { h: 'Frozen dataclasses as keys', p: '<code>frozen=True</code> makes objects read-only and hashable, so they can be dict keys or set items. Use <code>dataclasses.replace</code> to make a changed copy.',
          code: R`
from dataclasses import dataclass, replace

@dataclass(frozen=True)
class Point:
    x: int
    y: int

seen = {Point(0, 0), Point(1, 2), Point(0, 0)}
print(len(seen))
p = Point(1, 2)
print(replace(p, y=5), p)`, out: '2\nPoint(x=1, y=5) Point(x=1, y=2)' },
      ],
      gotchas: [
        'A field without a default after a field with one → <code>TypeError: non-default argument follows default argument</code>.',
        '<code>tags: list = []</code> → ValueError (“mutable default … use default_factory”). Python protects you here.',
        'Type hints in a dataclass are <b>not checked</b> at runtime: <code>Item("tea", "cheap")</code> works. Validate in <code>__post_init__</code> or use a library like pydantic.',
        'Without <code>frozen=True</code>, a dataclass with <code>eq=True</code> (the default) is not hashable.',
      ],
      tryit: [
        { task: 'Make a dataclass <code>Employee(name, role, salary=0)</code> and sort three employees by salary.', sol: 'from dataclasses import dataclass\n\n@dataclass\nclass Employee:\n    name: str\n    role: str\n    salary: int = 0\n\nstaff = [Employee("Asha", "dev", 9000), Employee("Ben", "qa", 7000), Employee("Chen", "ops", 8000)]\nfor e in sorted(staff, key=lambda e: e.salary):\n    print(e)' },
        { task: 'Make a frozen dataclass <code>Money(amount, cur)</code> and count unique values in <code>[Money(5, "AED"), Money(5, "AED"), Money(5, "USD")]</code>.', sol: 'from dataclasses import dataclass\n\n@dataclass(frozen=True)\nclass Money:\n    amount: int\n    cur: str\n\nprint(len({Money(5, "AED"), Money(5, "AED"), Money(5, "USD")}))' },
        {"task": "Make a dataclass <code>Invoice(number, amount)</code>. In <code>__post_init__</code>, write the number in capitals and raise <code>ValueError</code> if the amount is negative.", "sol": "from dataclasses import dataclass\n\n@dataclass\nclass Invoice:\n    number: str\n    amount: float\n\n    def __post_init__(self):\n        self.number = self.number.upper()\n        if self.amount < 0:\n            raise ValueError(f\"negative amount: {self.amount}\")\n\nprint(Invoice(\"inv-7\", 120))\ntry:\n    Invoice(\"inv-8\", -5)\nexcept ValueError as e:\n    print(\"Error:\", e)"},
        {"task": "Turn a dataclass object into JSON with <code>dataclasses.asdict</code> and <code>json.dumps</code>.", "sol": "import json\nfrom dataclasses import dataclass, asdict\n\n@dataclass\nclass Employee:\n    name: str\n    role: str\n    salary: int = 0\n\ne = Employee(\"Asha\", \"dev\", 9000)\nprint(asdict(e))\nprint(json.dumps(asdict(e)))"},
      ],
      quiz: [
        { q: 'Which methods does a plain <code>@dataclass</code> generate?', opts: ['__init__, __repr__, __eq__', 'Only __init__', '__init__ and __hash__', 'Every dunder method'], a: 0, why: 'Add order=True for comparisons and frozen=True for immutability + hash.' },
        { q: 'How do you give each object its own empty list?', opts: ['field(default_factory=list)', 'tags: list = []', 'tags = list', 'tags: list = None only'], a: 0, why: 'default_factory calls list() for each new object.' },
        { q: 'Does <code>price: float</code> stop you passing a string?', opts: ['No, hints are not checked at runtime', 'Yes, it raises TypeError', 'Yes, it converts it', 'Only with frozen=True'], a: 0, why: 'Type hints are for tools and readers; validate yourself if needed.' },
        {"q": "What does this print?<pre>@dataclass\nclass P:\n    x: int\n    y: int\n\nprint(P(1, 2) == P(1, 2))</pre>", "opts": ["True", "False", "TypeError", "None"], "a": 0, "why": "The generated <code>__eq__</code> compares the fields. A plain class would print False (two different objects)."},
        {"q": "What happens?<pre>@dataclass\nclass Item:\n    price: float = 0\n    name: str</pre>", "opts": ["TypeError: a field without a default comes after one with a default", "It works; <code>name</code> becomes <code>\"\"</code>", "It works; <code>name</code> becomes None", "SyntaxError"], "a": 0, "why": "Like function parameters: fields <b>without</b> a default must come first. Move <code>name: str</code> above <code>price</code>."},
      ],
      keywords: ['dataclass', 'field', 'default_factory', '__post_init__', 'order=True', 'frozen=True', 'asdict', 'replace', 'type hints'],
      docs: [['dataclasses (reference)', 'https://docs.python.org/3/library/dataclasses.html']],
      related: ['classes', 'dunder', 'properties'],
    },

    // ------------------------------------------------------------------
    {
      id: 'inheritance', stage: 'oop', e: '🧬', level: 2,
      title: 'Inheritance, super() and composition',
      one: 'A <b>subclass</b> gets all the methods of its parent and can <b>override</b> some. <code>super()</code> calls the parent’s version. But often it is better to <b>contain</b> another object (composition) than to inherit from it.',
      why: 'Inheritance lets frameworks give you a base class to extend (Django views, exceptions, test cases). Misused, it builds tangled trees that are hard to change — so you need to know both tools.',
      remember: 'Python finds a method by walking up the class chain (the <b>MRO</b>) and uses the first match. Use inheritance for a true “is a” relationship; use composition for “has a”.',
      analogy: { e: '🚗', t: 'An electric car <b>is a</b> car (inheritance): it drives, brakes, parks — and only changes how it refuels. A car <b>has an</b> engine and a radio (composition): you can swap the radio without redesigning the car.' },
      sections: [
        { h: 'Subclass and override', p: 'Put the parent class in brackets. The child gets everything, and redefines what is different.',
          code: R`
class Notifier:
    def __init__(self, to):
        self.to = to
    def send(self, msg):
        return f"[{self.channel()}] to {self.to}: {msg}"
    def channel(self):
        return "generic"

class EmailNotifier(Notifier):
    def channel(self):
        return "email"

class SmsNotifier(Notifier):
    def channel(self):
        return "sms"
    def send(self, msg):                    # override, then reuse the parent
        return super().send(msg[:20])

for n in [EmailNotifier("asha@x.com"), SmsNotifier("+971500000000")]:
    print(n.send("Your order has shipped today!"))`, out: '[email] to asha@x.com: Your order has shipped today!\n[sms] to +971500000000: Your order has shipp' },
        { h: 'Where does Python find the method?', p: 'Switch overrides on and off, choose an object and a method, and watch the search go up the chain.',
          widget: { id: 'mro', title: 'Method lookup (MRO)', try: 'pick <code>Puppy()</code> and <code>.describe()</code>. Describe lives in Animal — so why does it say “Yip”? Then turn on <b>…and calls super()</b>.' } },
        { h: 'super().__init__: extend the parent’s setup', p: 'If a child has its own <code>__init__</code>, call the parent’s with <code>super().__init__(…)</code>, or the parent’s attributes are never set.',
          code: R`
class Employee:
    def __init__(self, name, salary):
        self.name = name
        self.salary = salary
    def yearly(self):
        return self.salary * 12

class Manager(Employee):
    def __init__(self, name, salary, team):
        super().__init__(name, salary)    # set name and salary
        self.team = team
    def yearly(self):
        return super().yearly() + 1000 * len(self.team)

m = Manager("Chen", 9000, ["Asha", "Ben"])
print(m.name, m.yearly(), isinstance(m, Employee))
print([c.__name__ for c in Manager.__mro__])`, out: "Chen 110000 True\n['Manager', 'Employee', 'object']" },
        { h: 'Composition: has-a instead of is-a', p: 'Instead of a deep tree (<code>EmailUrgentRetryingNotifier</code>…), give an object the parts it needs and let them be swapped. This is usually easier to test and change.',
          code: R`
class EmailSender:
    def send(self, to, msg):
        return f"email→{to}: {msg}"

class FakeSender:                  # for tests: records instead of sending
    def __init__(self):
        self.sent = []
    def send(self, to, msg):
        self.sent.append((to, msg))
        return "recorded"

class OrderService:
    def __init__(self, sender):    # has-a sender
        self.sender = sender
    def ship(self, order_id, email):
        return self.sender.send(email, f"order {order_id} shipped")

print(OrderService(EmailSender()).ship(7, "asha@x.com"))
fake = FakeSender()
OrderService(fake).ship(8, "ben@x.com")
print(fake.sent)`, out: "email→asha@x.com: order 7 shipped\n[('ben@x.com', 'order 8 shipped')]" },
        { h: 'Duck typing', p: '“If it walks like a duck…” Python does not check the class, only that the method exists. <code>OrderService</code> above works with <b>any</b> object that has <code>send(to, msg)</code> — no shared parent needed. (Stage 5 shows <code>typing.Protocol</code> to describe this formally.)',
          code: R`
class Duck:
    def speak(self): return "Quack"
class Robot:
    def speak(self): return "Beep"

for thing in [Duck(), Robot()]:
    print(thing.speak())`, out: 'Quack\nBeep' },
      ],
      gotchas: [
        'Child <code>__init__</code> without <code>super().__init__()</code> → the parent’s attributes are missing (AttributeError later).',
        'Deep inheritance trees (4+ levels) are hard to follow. Prefer composition.',
        'Inheriting from <code>list</code> or <code>dict</code> to “add one method” often breaks in surprising ways; wrap one instead, or use <code>collections.UserDict</code>.',
        '<code>isinstance(x, Parent)</code> is True for subclasses; <code>type(x) is Parent</code> is not. Prefer isinstance.',
      ],
      tryit: [
        { task: 'Make <code>Shape</code> with <code>area()</code> returning 0 and <code>describe()</code> returning <code>"&lt;Name&gt; with area &lt;a&gt;"</code>. Subclass <code>Circle(r)</code> and <code>Square(s)</code>.', sol: 'import math\n\nclass Shape:\n    def area(self):\n        return 0\n    def describe(self):\n        return f"{type(self).__name__} with area {self.area():.1f}"\n\nclass Circle(Shape):\n    def __init__(self, r):\n        self.r = r\n    def area(self):\n        return math.pi * self.r ** 2\n\nclass Square(Shape):\n    def __init__(self, s):\n        self.s = s\n    def area(self):\n        return self.s ** 2\n\nfor s in [Circle(1), Square(3)]:\n    print(s.describe())' },
        { task: 'Make a custom exception <code>PaymentError(Exception)</code> and a subclass <code>CardDeclined(PaymentError)</code>. Show that <code>except PaymentError</code> catches both.', sol: 'class PaymentError(Exception):\n    pass\n\nclass CardDeclined(PaymentError):\n    pass\n\nfor err in [PaymentError("timeout"), CardDeclined("insufficient funds")]:\n    try:\n        raise err\n    except PaymentError as e:\n        print(type(e).__name__, "-", e)' },
        {"task": "Make <code>Employee(name)</code> and a subclass <code>Manager(name, team)</code>. In <code>Manager.__init__</code>, call <code>super().__init__(name)</code> and keep the team list. Give both a <code>describe()</code>.", "sol": "class Employee:\n    def __init__(self, name):\n        self.name = name\n    def describe(self):\n        return f\"{self.name} (employee)\"\n\nclass Manager(Employee):\n    def __init__(self, name, team):\n        super().__init__(name)      # the parent sets self.name\n        self.team = team\n    def describe(self):\n        return f\"{self.name} manages {len(self.team)} people\"\n\nfor p in [Employee(\"Ben\"), Manager(\"Asha\", [\"Ben\", \"Chen\"])]:\n    print(p.describe())"},
        {"task": "Composition: a <code>Report</code> <b>has a</b> formatter. Write <code>TextFormatter</code> and <code>CsvFormatter</code> with <code>format(rows)</code>, and print the same rows both ways — without changing <code>Report</code>.", "sol": "class TextFormatter:\n    def format(self, rows):\n        return \"\\n\".join(f\"{name:<6}{total:>6}\" for name, total in rows)\n\nclass CsvFormatter:\n    def format(self, rows):\n        return \"\\n\".join(f\"{name},{total}\" for name, total in rows)\n\nclass Report:\n    def __init__(self, rows, formatter):\n        self.rows = rows\n        self.formatter = formatter      # has a formatter\n    def render(self):\n        return self.formatter.format(self.rows)\n\nrows = [(\"North\", 180), (\"South\", 450)]\nprint(Report(rows, TextFormatter()).render())\nprint(Report(rows, CsvFormatter()).render())"},
      ],
      quiz: [
        { q: '<code>class B(A)</code> — B defines no <code>run()</code>, A does. What does <code>B().run()</code> do?', opts: ['Runs A.run', 'AttributeError', 'Runs nothing', 'SyntaxError'], a: 0, why: 'Python looks up the MRO and finds run in A.' },
        { q: 'What does <code>super().send(msg)</code> do in a subclass?', opts: ['Calls the next class’s send in the MRO (usually the parent)', 'Calls send on itself again', 'Creates a new parent object', 'Calls every send'], a: 0, why: 'super() continues the lookup after the current class.' },
        { q: 'A <code>Car</code> and an <code>Engine</code>. Which design?', opts: ['Car has an Engine (composition)', 'Car inherits from Engine', 'Engine inherits from Car', 'One class for both'], a: 0, why: 'A car is not an engine; it has one.' },
        {"q": "What does this print?<pre>class A:\n    def hi(self):\n        return \"A\"\n\nclass B(A):\n    def hi(self):\n        return \"B+\" + super().hi()\n\nprint(B().hi())</pre>", "opts": ["B+A", "B", "A", "RecursionError"], "a": 0, "why": "B overrides <code>hi</code>, and <code>super().hi()</code> still runs A’s version — so you add to the parent instead of copying it."},
        {"q": "What is <code>isinstance(True, int)</code>?", "opts": ["True", "False", "TypeError", "None"], "a": 0, "why": "<code>bool</code> is a subclass of <code>int</code>, and <code>isinstance</code> also says True for subclasses. So check <code>bool</code> <b>before</b> <code>int</code> when both are possible."},
      ],
      keywords: ['inheritance', 'subclass', 'override', 'super()', 'MRO', 'isinstance', 'composition', 'has-a vs is-a', 'duck typing'],
      docs: [['Inheritance (tutorial)', 'https://docs.python.org/3/tutorial/classes.html#inheritance'], ['super() (reference)', 'https://docs.python.org/3/library/functions.html#super']],
      related: ['classes', 'properties', 'exceptions'],
    },

    // ------------------------------------------------------------------
    {
      id: 'properties', stage: 'oop', e: '🛡️', level: 3,
      title: '@property, @classmethod and @staticmethod',
      one: '<code>@property</code> makes a method look like an attribute — so you can add checks or computed values without changing callers. <code>@classmethod</code> makes alternative constructors. <code>@staticmethod</code> is a plain function kept inside the class.',
      why: 'In Python you start with plain attributes (no Java-style getters/setters). When you later need a rule — “balance can never be negative” — a property adds it with zero changes to the code that uses the class.',
      remember: 'Start with plain attributes. Add <code>@property</code> only when you need a rule or a computed value. A leading underscore (<code>_balance</code>) means “internal, please do not touch”.',
      analogy: { e: '🏧', t: 'A property is a bank teller in front of the vault. Customers still just ask “what is my balance?” or say “deposit this” — but the teller checks every request. Customers never touch the vault (<code>_balance</code>) directly.' },
      sections: [
        { h: 'Guard an attribute', p: 'Move the slider below zero, then switch the property off.',
          widget: { id: 'propguard', title: '@property as a guard', try: 'set a negative balance with and without <b>@property</b>. Which version protects the object?' } },
        { h: 'Computed properties', p: 'A property with no setter is <b>read-only</b> and computed every time. Callers write <code>order.total</code>, not <code>order.total()</code>.',
          code: R`
class Rectangle:
    def __init__(self, w, h):
        self.w, self.h = w, h

    @property
    def area(self):
        return self.w * self.h

r = Rectangle(3, 4)
print(r.area)
r.w = 10
print(r.area)          # always up to date
try:
    r.area = 99
except AttributeError as e:
    print("AttributeError:", e)`, out: "12\n40\nAttributeError: property 'area' of 'Rectangle' object has no setter" },
        { h: '@classmethod: other ways to build an object', p: 'A class method gets the <b>class</b> (<code>cls</code>) instead of an object. Use it for “named constructors” like <code>from_string</code> or <code>from_dict</code>.',
          code: R`
from dataclasses import dataclass

@dataclass
class User:
    name: str
    age: int

    @classmethod
    def from_csv(cls, line):
        name, age = line.split(",")
        return cls(name.strip(), int(age))

    @classmethod
    def from_dict(cls, d):
        return cls(d["name"], d.get("age", 0))

print(User.from_csv("Asha, 29"))
print(User.from_dict({"name": "Ben"}))`, out: "User(name='Asha', age=29)\nUser(name='Ben', age=0)" },
        { h: '@staticmethod: a helper that lives with the class', p: 'No <code>self</code>, no <code>cls</code> — just a function grouped with the class because it belongs to its topic. A module-level function is often just as good.',
          code: R`
class Password:
    MIN = 8

    def __init__(self, text):
        if not Password.is_strong(text):
            raise ValueError("weak password")
        self._text = text

    @staticmethod
    def is_strong(text):
        return len(text) >= Password.MIN and any(c.isdigit() for c in text)

print(Password.is_strong("hello"), Password.is_strong("hello2026"))`, out: 'False True' },
        { h: 'Private by convention', p: 'Python has no real “private”. One underscore (<code>_name</code>) says “internal”. Two underscores (<code>__name</code>) trigger <b>name mangling</b> to avoid clashes in subclasses — rarely needed.',
          code: R`
class Thermostat:
    def __init__(self):
        self._target = 21          # internal by convention
        self.__secret = "x"        # becomes _Thermostat__secret

t = Thermostat()
print(t._target)                   # works, but you were warned
print(hasattr(t, "__secret"), hasattr(t, "_Thermostat__secret"))`, out: '21\nFalse True' },
      ],
      gotchas: [
        'A property and an attribute with the same name: the setter must store to a <b>different</b> name (<code>self._balance</code>), or it calls itself forever (RecursionError).',
        'Do not write <code>get_x()</code> / <code>set_x()</code> methods “just in case”. Use a plain attribute; switch to a property later if needed.',
        'Heavy work inside a property surprises callers (it looks like a cheap attribute). Use a method, or <code>functools.cached_property</code>.',
        'Forgetting <code>@classmethod</code> → the first parameter becomes the instance, not the class.',
      ],
      tryit: [
        { task: 'Make <code>Temperature(celsius)</code> with a read-only property <code>fahrenheit</code>.', sol: 'class Temperature:\n    def __init__(self, celsius):\n        self.celsius = celsius\n\n    @property\n    def fahrenheit(self):\n        return self.celsius * 9 / 5 + 32\n\nt = Temperature(30)\nprint(t.fahrenheit)\nt.celsius = 0\nprint(t.fahrenheit)' },
        { task: 'Add a validated <code>email</code> property to a <code>User</code> class that rejects text without “@”.', sol: 'class User:\n    def __init__(self, email):\n        self.email = email\n\n    @property\n    def email(self):\n        return self._email\n\n    @email.setter\n    def email(self, value):\n        if "@" not in value:\n            raise ValueError(f"bad email: {value}")\n        self._email = value.strip().lower()\n\nu = User(" Asha@X.com ")\nprint(u.email)\ntry:\n    u.email = "nope"\nexcept ValueError as e:\n    print(e)' },
        { task: 'Give a <code>Date</code>-like dataclass <code>Day(y, m, d)</code> a classmethod <code>from_iso("2026-12-12")</code>.', sol: 'from dataclasses import dataclass\n\n@dataclass\nclass Day:\n    y: int\n    m: int\n    d: int\n\n    @classmethod\n    def from_iso(cls, text):\n        return cls(*map(int, text.split("-")))\n\nprint(Day.from_iso("2026-12-12"))' },
        {"task": "Give <code>Employee</code> a class attribute <code>count = 0</code> that goes up in <code>__init__</code>, and a <code>@classmethod how_many(cls)</code> that returns it.", "hint": "Change it on the class, not the object: <code>Employee.count += 1</code> (or <code>type(self).count += 1</code>). <code>self.count += 1</code> would make a new attribute on one object only.", "sol": "class Employee:\n    count = 0\n\n    def __init__(self, name):\n        self.name = name\n        Employee.count += 1\n\n    @classmethod\n    def how_many(cls):\n        return cls.count\n\nEmployee(\"Asha\")\nEmployee(\"Ben\")\nprint(Employee.how_many())   # 2"},
      ],
      quiz: [
        { q: 'How do you read a <code>@property</code> called <code>total</code>?', opts: ['order.total', 'order.total()', 'order.get_total()', 'order["total"]'], a: 0, why: 'A property looks like an attribute: no brackets.' },
        { q: 'What does a <code>@classmethod</code> receive as its first argument?', opts: ['The class (cls)', 'The instance (self)', 'Nothing', 'The parent class'], a: 0, why: 'That is why it can create new objects: cls(...).' },
        { q: 'What does <code>_balance</code> (one underscore) mean?', opts: ['Internal — please do not use it from outside', 'Python blocks all access', 'It is a constant', 'It is a class attribute'], a: 0, why: 'It is a convention only; Python does not enforce it.' },
        {"q": "<code>fahrenheit</code> is a <code>@property</code> with no setter. What does <code>t.fahrenheit = 100</code> do?", "opts": ["AttributeError: the property has no setter", "It changes celsius to match", "It replaces the property with 100", "Nothing, silently"], "a": 0, "why": "A property without <code>@fahrenheit.setter</code> is read-only. Add a setter only if changing it makes sense."},
        {"q": "When is <code>@staticmethod</code> the right choice?", "opts": ["A helper that belongs with the class but needs neither <code>self</code> nor <code>cls</code>", "To make a method faster", "To make a method private", "To share data between objects"], "a": 0, "why": "Example: <code>Invoice.is_valid_number(\"INV-7\")</code> — it only checks text. If it needs the object, use a normal method; if it needs the class, a classmethod."},
      ],
      keywords: ['@property', 'getter', 'setter', 'read-only property', '@classmethod', 'cls', 'alternative constructor', '@staticmethod', '_internal', 'name mangling', 'cached_property'],
      docs: [['property() (reference)', 'https://docs.python.org/3/library/functions.html#property'], ['classmethod / staticmethod', 'https://docs.python.org/3/library/functions.html#classmethod']],
      related: ['classes', 'dataclasses', 'inheritance'],
    },
  ]);
})(window.SD);
