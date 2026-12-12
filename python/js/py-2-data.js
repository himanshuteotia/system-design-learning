// Stage 2 — Collections: lists, tuples, dicts, sets, comprehensions, picking the right one.
(function (SD) {
  'use strict';
  const R = SD.pyR;
  SD.pyAdd([
    // ------------------------------------------------------------------
    {
      id: 'lists', stage: 'data', e: '📋', level: 1,
      title: 'Lists: ordered, changeable',
      one: 'A list keeps many values <b>in order</b>. You can add, remove, change, sort and slice it. It is the collection you will use most.',
      why: 'Rows from a file, users from a database, items in a cart — most data comes as “many things in order”. Lists are Python’s default way to hold them.',
      remember: 'Adding or removing at the <b>end</b> is fast. At the <b>front</b> it is slow, because every item has to move. <code>sort()</code> changes the list; <code>sorted()</code> gives a new one.',
      analogy: { e: '🚂', t: 'A list is a train with numbered carriages. Adding a carriage at the back is easy. Adding one at the front means renumbering <b>every</b> carriage behind it.' },
      sections: [
        { h: 'Make, read and change', p: 'Square brackets make a list. Items can be any type, even mixed. Read with an index, change with <code>lst[i] = …</code>, and slice exactly like strings.',
          code: R`
cart = ["tea", "milk", "eggs"]
print(cart[0], cart[-1], len(cart))
cart[1] = "oat milk"          # lists CAN change
print(cart)
print(cart[1:])               # slicing works like strings
empty = []
mixed = [1, "two", 3.0, [4]]  # allowed, but usually a bad idea
print(len(mixed))`, out: "tea eggs 3\n['tea', 'oat milk', 'eggs']\n['oat milk', 'eggs']\n4" },
        { h: 'Play: what moves?', p: 'Click the operations. Orange items are the ones that had to <b>shift</b>. On a list with a million items, that shifting is the slow part.',
          widget: { id: 'listops', title: 'List operations', try: 'press <b>insert(0, x)</b> three times, then <b>append(x)</b>. Compare “items moved”. Then press <b>sort()</b> and read what it returns.' } },
        { h: 'The methods you will use', p: 'These change the list <b>in place</b> and return <code>None</code> (except <code>pop</code>, which returns the item).',
          code: R`
nums = [5, 2, 9]
nums.append(1)          # add one item at the end
nums.extend([7, 3])     # add many items
nums.insert(0, 8)       # add at a position
print(nums)
print(nums.pop())       # remove + return the last
nums.remove(9)          # remove the first 9
print(nums, nums.index(2), nums.count(5))
nums.sort()
print(nums)
nums.sort(reverse=True)
print(nums)`, out: '[8, 5, 2, 9, 1, 7, 3]\n3\n[8, 5, 2, 1, 7] 2 1\n[1, 2, 5, 7, 8]\n[8, 7, 5, 2, 1]' },
        { h: 'sorted(), key= and the None trap', p: '<code>sorted(x)</code> returns a <b>new</b> list and works on any iterable. Use <code>key=</code> to sort by something: length, a field, lowercase…',
          code: R`
words = ["banana", "Kiwi", "apple", "fig"]
print(sorted(words))                  # capitals first!
print(sorted(words, key=str.lower))   # ignore case
print(sorted(words, key=len))         # by length
print(words)                          # unchanged

bad = words.sort()                    # sort() returns None
print(bad)`, out: "['Kiwi', 'apple', 'banana', 'fig']\n['apple', 'banana', 'fig', 'Kiwi']\n['fig', 'Kiwi', 'apple', 'banana']\n['banana', 'Kiwi', 'apple', 'fig']\nNone" },
        { h: 'Copy vs share, and lists of lists', p: 'Remember name tags: <code>b = a</code> shares one list. <code>a.copy()</code> makes a <b>shallow</b> copy — the inner lists are still shared. The <code>[[0] * 3] * 3</code> trick has the same problem.',
          code: R`
grid = [[0] * 3] * 3       # 3 tags on ONE inner list!
grid[0][0] = 9
print(grid)

grid = [[0] * 3 for _ in range(3)]   # 3 separate lists
grid[0][0] = 9
print(grid)

import copy
a = [[1, 2], [3]]
b = copy.deepcopy(a)       # copies inner lists too
b[0].append(99)
print(a, b)`, out: '[[9, 0, 0], [9, 0, 0], [9, 0, 0]]\n[[9, 0, 0], [0, 0, 0], [0, 0, 0]]\n[[1, 2], [3]] [[1, 2, 99], [3]]' },
        { h: 'Handy built-ins for lists', p: 'You rarely need to write these loops yourself.',
          code: R`
scores = [72, 91, 85, 60]
print(sum(scores), min(scores), max(scores))
print(sum(scores) / len(scores))
print(any(s < 65 for s in scores), all(s > 50 for s in scores))
print(list(reversed(scores)))
print(90 in scores, 91 in scores)`, out: '308 60 91\n77.0\nTrue True\n[60, 85, 91, 72]\nFalse True' },
      ],
      gotchas: [
        '<code>lst = lst.sort()</code> sets <code>lst</code> to <b>None</b>. Call <code>lst.sort()</code> alone, or use <code>lst = sorted(lst)</code>.',
        '<code>append([1, 2])</code> adds <b>one</b> item (a list). <code>extend([1, 2])</code> adds two items.',
        '<code>[[0] * 3] * 3</code> makes three references to one inner list. Use a comprehension.',
        'Removing items while looping over the same list skips items. Build a new list instead.',
        '<code>lst[10]</code> on a short list → IndexError, but <code>lst[10:20]</code> → <code>[]</code> (slices never crash).',
      ],
      tryit: [
        { task: 'From <code>[4, 8, 15, 16, 23, 42]</code>, print the biggest number, the average, and the list from largest to smallest.', sol: 'n = [4, 8, 15, 16, 23, 42]\nprint(max(n), sum(n) / len(n), sorted(n, reverse=True))' },
        { task: 'Remove duplicates from <code>["a", "b", "a", "c", "b"]</code> but <b>keep the order</b>.', hint: 'Loop and append only if not already in the result. (Or: <code>list(dict.fromkeys(x))</code>.)', sol: 'items = ["a", "b", "a", "c", "b"]\nout = []\nfor x in items:\n    if x not in out:\n        out.append(x)\nprint(out)\nprint(list(dict.fromkeys(items)))' },
        { task: 'Sort these people by age: <code>[("Ben", 31), ("Asha", 29), ("Chen", 35)]</code>.', hint: '<code>key=lambda p: p[1]</code>', sol: 'people = [("Ben", 31), ("Asha", 29), ("Chen", 35)]\nprint(sorted(people, key=lambda p: p[1]))' },
      ],
      quiz: [
        { q: 'Which is slow on a list with 1 million items?', opts: ['lst.insert(0, x)', 'lst.append(x)', 'lst.pop()', 'lst[-1]'], a: 0, why: 'Inserting at the front shifts every other item.' },
        { q: '<code>x = [3, 1, 2].sort()</code>. What is x?', opts: ['None', '[1, 2, 3]', '[3, 1, 2]', 'Error'], a: 0, why: 'sort() works in place and returns None.' },
        { q: '<code>a = [1]</code>; <code>a.append([2, 3])</code>. What is <code>len(a)</code>?', opts: ['2', '3', '1', 'Error'], a: 0, why: 'append adds the whole list as one item: [1, [2, 3]].' },
        { q: 'Best way to get a sorted copy and keep the original?', opts: ['sorted(lst)', 'lst.sort()', 'lst[::-1]', 'list.sort(lst)'], a: 0, why: 'sorted() returns a new list.' },
      ],
      keywords: ['list', 'index', 'append', 'extend', 'insert', 'pop', 'remove', 'sort vs sorted', 'key=', 'shallow copy', 'deepcopy'],
      docs: [['More on lists (tutorial)', 'https://docs.python.org/3/tutorial/datastructures.html#more-on-lists'], ['Sorting HOW TO', 'https://docs.python.org/3/howto/sorting.html']],
      related: ['tuples', 'comprehensions', 'variables'],
    },

    // ------------------------------------------------------------------
    {
      id: 'tuples', stage: 'data', e: '📦', level: 1,
      title: 'Tuples and unpacking',
      one: 'A tuple is like a list that <b>cannot change</b>. Use it for a small, fixed group of values — and unpack it into names in one line.',
      why: 'Functions often return two or three values at once. Coordinates, (name, age) pairs, database rows and dict items are all tuples. Unpacking makes that code short and clear.',
      remember: 'The <b>comma</b> makes a tuple, not the brackets: <code>(5)</code> is an int, <code>(5,)</code> is a tuple. Lists are for “many of the same”; tuples for “a fixed record”.',
      analogy: { e: '🪪', t: 'A tuple is an ID card: name, birthday, number. The fields are fixed and printed — you do not add a field to an ID card. A list is a shopping list: you add and cross out items all day.' },
      sections: [
        { h: 'Make and read a tuple', p: 'Round brackets (or just commas). Indexing and slicing work. Changing does not.',
          code: R`
point = (3, 4)
person = "Asha", 29, "Dubai"     # brackets are optional
print(point[0], person[-1], len(person))
one = (5,)                        # the comma matters
print(type((5)), type(one))
point[0] = 10                     # TypeError`, out: "3 Dubai 3\n<class 'int'> <class 'tuple'>\nTraceback (most recent call last):\n  ...\nTypeError: 'tuple' object does not support item assignment" },
        { h: 'Unpacking, step by step', p: 'Put several names on the left of <code>=</code>. Python gives one item to each name. A <code>*</code> name takes “the rest”.',
          widget: { id: 'unpack', title: 'Who gets which value?', try: 'step through all 8. The ⚠️ ones show the two errors you will meet.' } },
        { h: 'Return several values from a function', p: 'A function that “returns two things” really returns <b>one</b> tuple. You unpack it at the call.',
          code: R`
def min_max(values):
    return min(values), max(values)   # a tuple

low, high = min_max([7, 2, 9, 4])
print(low, high)

result = min_max([1, 5])
print(result, type(result).__name__)`, out: '2 9\n(1, 5) tuple' },
        { h: 'Unpacking in loops', p: 'You already did this with <code>enumerate</code> and <code>zip</code> — each item is a tuple, and the <code>for</code> line unpacks it.',
          code: R`
staff = [("Asha", "dev"), ("Ben", "qa"), ("Chen", "ops")]
for name, role in staff:
    print(f"{name} works in {role}")

for i, (name, role) in enumerate(staff, 1):
    print(i, name)`, out: 'Asha works in dev\nBen works in qa\nChen works in ops\n1 Asha\n2 Ben\n3 Chen' },
        { h: 'namedtuple: tuples with field names', p: 'When <code>row[2]</code> is hard to read, give the fields names. (For bigger records, a <b>dataclass</b> is better — stage 4.)',
          code: R`
from collections import namedtuple
Point = namedtuple("Point", ["x", "y"])
p = Point(3, 4)
print(p.x, p.y, p)
x, y = p                  # still unpacks like a tuple
print((x ** 2 + y ** 2) ** 0.5)`, out: '3 4 Point(x=3, y=4)\n5.0' },
        { h: 'Why use a tuple, not a list?', p: '<b>1. Safety</b> — nobody can change it by accident.<br><b>2. Dict keys and set items</b> — tuples can be keys; lists cannot (they are not <i>hashable</i>).<br><b>3. Meaning</b> — a tuple says “this is one record with fixed fields”.',
          code: R`
distance = {("DXB", "LHR"): 5500, ("DXB", "BOM"): 1930}
print(distance[("DXB", "BOM")])
bad = {["DXB", "LHR"]: 5500}   # TypeError: unhashable type: 'list'`, out: "1930\nTraceback (most recent call last):\n  ...\nTypeError: unhashable type: 'list'",
          tip: 'Newer Python (3.14+) words it more clearly: <code>cannot use \'list\' as a dict key (unhashable type: \'list\')</code>. Same error.' },
      ],
      gotchas: [
        '<code>t = (5)</code> is just the int 5. Write <code>(5,)</code> for a one-item tuple.',
        'A trailing comma by mistake makes a tuple: <code>total = price * qty,</code> → <code>total</code> is a tuple!',
        'Unpacking needs the same count on both sides, or a <code>*rest</code>.',
        'A tuple that <i>contains</i> a list can still change inside that list. Tuples are “shallow” immutable.',
      ],
      tryit: [
        { task: 'Swap <code>a = 1</code>, <code>b = 2</code> with tuple unpacking and print them.', sol: 'a, b = 1, 2\na, b = b, a\nprint(a, b)' },
        { task: 'From <code>scores = [55, 90, 72, 88]</code>, unpack the first score into <code>first</code> and all the others into <code>others</code>.', sol: 'scores = [55, 90, 72, 88]\nfirst, *others = scores\nprint(first, others)' },
        { task: 'Write <code>divide(a, b)</code> that returns the whole part and the remainder. Unpack and print for 17 and 5.', sol: 'def divide(a, b):\n    return a // b, a % b\n\nq, r = divide(17, 5)\nprint(q, r)' },
        {"task": "Loop over <code>people = [(\"Asha\", \"Mumbai\"), (\"Ben\", \"Dubai\")]</code> and print <code>Asha lives in Mumbai</code> and so on. Unpack each tuple right in the <code>for</code> line.", "hint": "<code>for name, city in people:</code> — two names, because each item has two values.", "sol": "people = [(\"Asha\", \"Mumbai\"), (\"Ben\", \"Dubai\")]\n\nfor name, city in people:\n    print(name, \"lives in\", city)"},
      ],
      quiz: [
        { q: 'Which of these is a tuple?', opts: ['3,', '(3)', '[3]', '{3}'], a: 0, why: 'The comma makes the tuple. (3) is an int, [3] a list, {3} a set.' },
        { q: '<code>a, *b = [1, 2, 3]</code>. What is b?', opts: ['[2, 3]', '(2, 3)', '2', '3'], a: 0, why: 'A starred name always collects into a list.' },
        { q: 'Why can a tuple be a dict key but a list cannot?', opts: ['Tuples are immutable, so they are hashable', 'Tuples are faster', 'Lists are too long', 'Dicts only accept tuples'], a: 0, why: 'Keys must never change, so they must be hashable. Lists can change.' },
        {"q": "<code>t = (5)</code>. What is <code>type(t)</code>?", "opts": ["int", "tuple", "list", "An error"], "a": 0, "why": "The <b>comma</b> makes a tuple, not the brackets. <code>(5)</code> is just 5. Write <code>(5,)</code> for a tuple with one item."},
        {"q": "What happens? <code>x, y = (1, 2, 3)</code>", "opts": ["ValueError: too many values to unpack", "x = 1, y = 2 and the 3 is dropped", "x = 1, y = (2, 3)", "x = (1, 2), y = 3"], "a": 0, "why": "Unpacking needs one name per item. Use a star for “the rest”: <code>x, *y = (1, 2, 3)</code> gives <code>y = [2, 3]</code>."},
      ],
      keywords: ['tuple', 'immutable', 'unpacking', 'star unpacking', 'namedtuple', 'hashable', 'multiple return values'],
      docs: [['Tuples and sequences (tutorial)', 'https://docs.python.org/3/tutorial/datastructures.html#tuples-and-sequences'], ['collections.namedtuple', 'https://docs.python.org/3/library/collections.html#collections.namedtuple']],
      related: ['lists', 'dicts'],
    },

    // ------------------------------------------------------------------
    {
      id: 'dicts', stage: 'data', e: '🗂️', level: 1,
      title: 'Dicts: look things up by key',
      one: 'A dict maps <b>keys</b> to <b>values</b>: <code>{"name": "Asha", "age": 29}</code>. Finding a value by its key is instant, even with millions of keys.',
      why: 'JSON from every web API is dicts. Config, counters, caches, “group by” — dicts are the most useful structure in Python after lists.',
      remember: '<code>d[key]</code> crashes if the key is missing; <code>d.get(key, default)</code> does not. Loop over pairs with <code>.items()</code>.',
      analogy: { e: '🗄️', t: 'A dict is a cabinet of labelled drawers. You do not open drawers one by one — you read the label and go straight to the right drawer. Each label is unique.' },
      sections: [
        { h: 'Make, read, add, change', p: 'Curly braces with <code>key: value</code> pairs. Keys are usually strings, but any <b>hashable</b> value works (numbers, tuples).',
          code: R`
user = {"name": "Asha", "city": "Dubai", "age": 29}
print(user["name"])
user["role"] = "dev"        # add a new key
user["age"] = 30            # change a value
print(user)
print(len(user), "city" in user, "Dubai" in user)`, out: "Asha\n{'name': 'Asha', 'city': 'Dubai', 'age': 30, 'role': 'dev'}\n4 True False",
          tip: '<code>in</code> checks <b>keys</b>. To check values use <code>"Dubai" in user.values()</code>.' },
        { h: 'Play with the drawers', p: 'Type a key and try each operation. Use a key that is missing to see the difference between <code>d[key]</code> and <code>.get()</code>.',
          widget: { id: 'dictbox', title: 'A dict, drawer by drawer', try: 'type <code>email</code> as the key, then click <b>d[key]</b> and <b>d.get(key, "?")</b>.' } },
        { h: 'Loop over a dict', p: 'Looping over a dict gives the <b>keys</b>. Use <code>.items()</code> for both, <code>.values()</code> for values only. Order = the order you inserted.',
          code: R`
prices = {"tea": 8, "coffee": 12, "juice": 10}
for item in prices:
    print(item, end=" ")
print()
for item, price in prices.items():
    print(f"{item}: {price} AED")
print(sum(prices.values()))
cheapest = min(prices, key=prices.get)
print(cheapest)`, out: 'tea coffee juice \ntea: 8 AED\ncoffee: 12 AED\njuice: 10 AED\n30\ntea' },
        { h: 'Counting and grouping (the classic jobs)', p: 'Count things with <code>.get(k, 0) + 1</code>, or let <code>Counter</code> do it. Group things with <code>setdefault</code> or <code>defaultdict(list)</code>.',
          code: R`
words = "the cat and the hat and the bat".split()
counts = {}
for w in words:
    counts[w] = counts.get(w, 0) + 1
print(counts)

from collections import Counter, defaultdict
print(Counter(words).most_common(2))

by_letter = defaultdict(list)
for w in words:
    by_letter[w[0]].append(w)
print(dict(by_letter))`, out: "{'the': 3, 'cat': 1, 'and': 2, 'hat': 1, 'bat': 1}\n[('the', 3), ('and', 2)]\n{'t': ['the', 'the', 'the'], 'c': ['cat'], 'a': ['and', 'and'], 'h': ['hat'], 'b': ['bat']}" },
        { h: 'Merge, remove, and nested data', p: '<code>a | b</code> merges (right side wins). <code>pop</code> removes and returns. Real API data is dicts inside lists inside dicts — read it one level at a time.',
          code: R`
defaults = {"theme": "light", "lang": "en"}
mine = {"theme": "dark"}
settings = defaults | mine
print(settings)
print(settings.pop("lang"), settings)

order = {"id": 7, "items": [{"sku": "A1", "qty": 2}, {"sku": "B4", "qty": 1}],
         "customer": {"name": "Ben", "tags": ["vip"]}}
print(order["customer"]["name"])
print(order["items"][1]["sku"])
print(sum(i["qty"] for i in order["items"]))
print(order.get("coupon", {}).get("code", "none"))`, out: "{'theme': 'dark', 'lang': 'en'}\nen {'theme': 'dark'}\nBen\nB4\n3\nnone" },
      ],
      gotchas: [
        '<code>d["x"]</code> on a missing key → <b>KeyError</b>. Use <code>.get()</code> when the key might not be there.',
        'Lists cannot be keys (TypeError: unhashable type). Use a tuple.',
        'Changing a dict’s size while looping over it → RuntimeError. Loop over <code>list(d)</code> if you need to delete.',
        '<code>{}</code> is an empty <b>dict</b>, not a set.',
        'Keys are unique: <code>{"a": 1, "a": 2}</code> silently keeps only <code>2</code>.',
      ],
      tryit: [
        { task: 'Count how many times each letter appears in <code>"mississippi"</code>.', sol: 'from collections import Counter\nprint(Counter("mississippi"))\n\ncounts = {}\nfor ch in "mississippi":\n    counts[ch] = counts.get(ch, 0) + 1\nprint(counts)' },
        { task: 'Invert <code>{"a": 1, "b": 2, "c": 3}</code> so values become keys.', sol: 'd = {"a": 1, "b": 2, "c": 3}\nprint({v: k for k, v in d.items()})' },
        { task: 'Group <code>[("Asha", "dev"), ("Ben", "qa"), ("Chen", "dev")]</code> by role → <code>{"dev": ["Asha", "Chen"], "qa": ["Ben"]}</code>.', sol: 'staff = [("Asha", "dev"), ("Ben", "qa"), ("Chen", "dev")]\nteams = {}\nfor name, role in staff:\n    teams.setdefault(role, []).append(name)\nprint(teams)' },
      ],
      quiz: [
        { q: '<code>d = {"a": 1}</code>. What does <code>d.get("b")</code> give?', opts: ['None', 'KeyError', '0', '"b"'], a: 0, why: '.get returns None (or your default) for a missing key.' },
        { q: 'What does <code>for x in d:</code> loop over?', opts: ['The keys', 'The values', '(key, value) pairs', 'Indexes'], a: 0, why: 'Iterating a dict gives keys. Use .items() for pairs.' },
        { q: '<code>{"a": 1} | {"a": 2}</code> gives?', opts: ["{'a': 2}", "{'a': 1}", "{'a': [1, 2]}", 'Error'], a: 0, why: 'In a merge, the right side wins.' },
        { q: 'Why is <code>key in d</code> fast even for a huge dict?', opts: ['Keys are hashed, so Python jumps straight to the slot', 'Dicts are sorted', 'Python caches the answer', 'It is not fast'], a: 0, why: 'Hashing gives (almost) constant-time lookups.' },
      ],
      keywords: ['dict', 'key', 'value', 'KeyError', '.get()', '.items()', 'Counter', 'defaultdict', 'setdefault', 'merge |', 'nested data', 'hashable'],
      docs: [['Dictionaries (tutorial)', 'https://docs.python.org/3/tutorial/datastructures.html#dictionaries'], ['collections module', 'https://docs.python.org/3/library/collections.html']],
      related: ['sets', 'comprehensions', 'tuples'],
    },

    // ------------------------------------------------------------------
    {
      id: 'sets', stage: 'data', e: '🔵', level: 1,
      title: 'Sets: unique items and fast “is it in?”',
      one: 'A set holds <b>unique</b> items with <b>no order</b>. It removes duplicates for free, answers “is x in it?” instantly, and does Venn-diagram maths.',
      why: '“Which users are new?”, “which tags are shared?”, “have I seen this id before?” — these are one-line answers with sets.',
      remember: 'Set = unique + unordered + fast lookup. Empty set is <code>set()</code>, never <code>{}</code>.',
      analogy: { e: '🎟️', t: 'A set is a guest list at a door. Each name is on it once. The guard does not read the list top to bottom — they check instantly whether your name is there. The list has no “first” guest.' },
      sections: [
        { h: 'Make a set', p: 'Curly braces with items (no colons), or <code>set(iterable)</code>. Duplicates disappear. You cannot index a set — it has no positions.',
          code: R`
tags = {"python", "sql", "python", "git"}
print(len(tags))
ids = set([3, 1, 3, 2, 1])
print(ids)
ids.add(7)
ids.discard(99)      # no error if missing (remove() would raise)
print(3 in ids, sorted(ids))
empty = set()        # {} would be a dict!
print(type(empty).__name__)`, out: '3\n{1, 2, 3}\nTrue [1, 2, 3, 7]\nset' },
        { h: 'Venn maths: | & - ^', p: 'Edit both sets and switch the operator. Shaded parts are the result.',
          widget: { id: 'venn', title: 'Set operations, as a Venn diagram', try: 'which skills does <b>a</b> have that <b>b</b> does not? Then add <code>python</code> to b and watch the regions change.' } },
        { h: 'Real work examples', p: 'Comparing two lists of ids is a daily job. With sets it is one line each.',
          code: R`
yesterday = {"u1", "u2", "u3", "u4"}
today = {"u2", "u4", "u5"}
print("new:", sorted(today - yesterday))
print("left:", sorted(yesterday - today))
print("stayed:", sorted(today & yesterday))
print("all:", len(today | yesterday))

required = {"name", "email"}
form = {"name": "Asha", "phone": "050"}
missing = required - form.keys()     # dict keys act like a set
print("missing:", missing)`, out: "new: ['u5']\nleft: ['u1', 'u3']\nstayed: ['u2', 'u4']\nall: 5\nmissing: {'email'}" },
        { h: 'Seen-before checks', p: 'Keep a set of what you have handled. Checking it stays fast however big it grows.',
          code: R`
events = [101, 102, 101, 103, 102, 104]
seen = set()
for e in events:
    if e in seen:
        print("duplicate", e)
        continue
    seen.add(e)
print(len(seen), "unique")`, out: 'duplicate 101\nduplicate 102\n4 unique' },
        { h: 'What can go in a set?', p: 'Only <b>hashable</b> (unchangeable) values: numbers, strings, tuples, frozensets. Not lists, dicts or sets. Use <code>frozenset</code> for an unchangeable set.',
          code: R`
ok = {1, "a", (2, 3)}
print(len(ok))
pairs = {frozenset({"a", "b"}), frozenset({"b", "a"})}
print(len(pairs))       # same pair, either order
bad = {[1, 2]}          # TypeError`, out: "3\n1\nTraceback (most recent call last):\n  ...\nTypeError: unhashable type: 'list'",
          tip: 'In Python 3.14+ the message says <code>cannot use \'list\' as a set element</code>. Same meaning.' },
      ],
      gotchas: [
        '<code>{}</code> is an empty dict. An empty set is <code>set()</code>.',
        'Sets have no order and no index: <code>s[0]</code> is a TypeError. Use <code>sorted(s)</code> to get a list.',
        '<code>set("hello")</code> gives letters <code>{\'h\', \'e\', \'l\', \'o\'}</code>, not one word. Use <code>{"hello"}</code>.',
        'Converting to a set to remove duplicates loses the order. Use <code>list(dict.fromkeys(x))</code> to keep it.',
      ],
      tryit: [
        { task: 'Find the letters that appear in both <code>"python"</code> and <code>"typhoon"</code>.', sol: 'print(sorted(set("python") & set("typhoon")))' },
        { task: 'Check if a list <code>[3, 1, 4, 1, 5]</code> has duplicates in one line.', hint: 'Compare lengths.', sol: 'n = [3, 1, 4, 1, 5]\nprint(len(n) != len(set(n)))' },
        { task: 'Given <code>allowed = {"read", "write"}</code> and <code>asked = {"read", "delete"}</code>, print what was asked but is not allowed.', sol: 'allowed = {"read", "write"}\nasked = {"read", "delete"}\nprint(asked - allowed)' },
      ],
      quiz: [
        { q: 'What is <code>len({1, 1, 2, 2, 3})</code>?', opts: ['3', '5', '2', 'Error'], a: 0, why: 'Duplicates are removed: {1, 2, 3}.' },
        { q: 'Which gives items in a OR b but NOT both?', opts: ['a ^ b', 'a | b', 'a & b', 'a - b'], a: 0, why: '^ is symmetric difference.' },
        { q: 'How do you make an empty set?', opts: ['set()', '{}', '[]', 'set[]'], a: 0, why: '{} is an empty dict.' },
        { q: 'Why is <code>x in my_set</code> faster than <code>x in my_list</code> for big data?', opts: ['Sets use hashing, lists check item by item', 'Sets are sorted', 'Sets are smaller', 'It is not faster'], a: 0, why: 'Hash lookup ≈ one step; a list may check every item.' },
      ],
      keywords: ['set', 'unique', 'union |', 'intersection &', 'difference -', 'symmetric difference ^', 'frozenset', 'hashable', 'membership'],
      docs: [['Sets (tutorial)', 'https://docs.python.org/3/tutorial/datastructures.html#sets'], ['Set types (reference)', 'https://docs.python.org/3/library/stdtypes.html#set-types-set-frozenset']],
      related: ['dicts', 'choose-collection'],
    },

    // ------------------------------------------------------------------
    {
      id: 'comprehensions', stage: 'data', e: '⚡', level: 2,
      title: 'Comprehensions: build a collection in one line',
      one: 'A comprehension builds a list, set or dict from another collection in one readable line: <code>[x * x for x in nums if x &gt; 0]</code>.',
      why: '“Take these items, change each one, keep only some” is the most common loop there is. Comprehensions say it in one line, and Python developers expect to see them.',
      remember: 'Read it as: <b>what to keep</b> · <b>for each item in …</b> · <b>only if …</b>. If it no longer fits on one line, write a normal loop.',
      analogy: { e: '🏭', t: 'A comprehension is a small factory line: items come in on a belt (<code>for x in …</code>), a gate removes some (<code>if …</code>), and a machine shapes the rest (<code>x * x</code>). A finished box comes out the end.' },
      sections: [
        { h: 'The shape', p: 'Every list comprehension can be written as a loop with <code>append</code>. Compare them side by side.',
          code: R`
nums = [3, -1, 4, -5, 9]

squares = []
for x in nums:
    if x > 0:
        squares.append(x * x)
print(squares)

squares = [x * x for x in nums if x > 0]
print(squares)`, out: '[9, 16, 81]\n[9, 16, 81]' },
        { h: 'Build one yourself', p: 'Pick the type, the source, the change and the filter. Both versions are runnable — press ▶ Run on either.',
          widget: { id: 'compbuild', title: 'Comprehension builder', try: 'make a <b>dict</b> from <b>words</b> with <code>len(w)</code>. Then switch to a <b>set</b> of <code>w[0]</code> and see duplicates vanish.' } },
        { h: 'Dict and set comprehensions', p: 'Same idea with curly braces. A dict comprehension needs <code>key: value</code>.',
          code: R`
words = ["apple", "kiwi", "banana", "fig"]
lengths = {w: len(w) for w in words}
print(lengths)
first_letters = {w[0] for w in ["apple", "avocado", "kiwi"]}
print(sorted(first_letters))
prices = {"tea": 8, "cake": 15, "water": 2}
with_vat = {k: round(v * 1.05, 2) for k, v in prices.items() if v > 5}
print(with_vat)`, out: "{'apple': 5, 'kiwi': 4, 'banana': 6, 'fig': 3}\n['a', 'k']\n{'tea': 8.4, 'cake': 15.75}" },
        { h: 'if/else inside (a different place!)', p: 'A filter <code>if</code> goes at the <b>end</b> and removes items. A choice <code>a if cond else b</code> goes at the <b>front</b> and keeps every item.',
          code: R`
nums = [1, 2, 3, 4, 5]
print([n for n in nums if n % 2 == 0])              # filter: fewer items
print(["even" if n % 2 == 0 else "odd" for n in nums])  # choice: same count`, out: "[2, 4]\n['odd', 'even', 'odd', 'even', 'odd']" },
        { h: 'Nested loops and flattening', p: 'Two <code>for</code>s read left to right, like nested loops. Keep it to two at most.',
          code: R`
matrix = [[1, 2, 3], [4, 5, 6]]
flat = [n for row in matrix for n in row]
print(flat)
pairs = [(c, s) for c in "AB" for s in (1, 2)]
print(pairs)`, out: "[1, 2, 3, 4, 5, 6]\n[('A', 1), ('A', 2), ('B', 1), ('B', 2)]" },
        { h: 'Generator expressions: no list at all', p: 'Use round brackets to get values <b>one at a time</b> instead of building a whole list. Perfect inside <code>sum</code>, <code>any</code>, <code>max</code>. Saves memory on big data.',
          code: R`
import sys
big_list = [n * n for n in range(1_000_000)]
big_gen = (n * n for n in range(1_000_000))
print(sys.getsizeof(big_list) > 1_000_000, sys.getsizeof(big_gen) < 500)
print(sum(n * n for n in range(1_000_000)))   # no extra brackets needed`, out: 'True True\n333332833333500000' },
      ],
      gotchas: [
        'Do not use a comprehension just for side effects: <code>[print(x) for x in items]</code> builds a useless list. Use a loop.',
        'Filter <code>if</code> at the end; <code>if … else</code> at the front. <code>[x for x in a if x else 0]</code> is a SyntaxError.',
        'Three nested <code>for</code>s plus conditions → unreadable. Write a loop or a helper function.',
        'A generator can be used only <b>once</b>. The second <code>sum(gen)</code> gives 0.',
      ],
      tryit: [
        { task: 'From <code>["  Asha ", "BEN", " chen"]</code>, make a list of clean, title-case names.', sol: 'names = ["  Asha ", "BEN", " chen"]\nprint([n.strip().title() for n in names])' },
        { task: 'Make a dict <code>{1: 1, 2: 4, …, 5: 25}</code>.', sol: 'print({n: n * n for n in range(1, 6)})' },
        { task: 'From <code>orders = [{"id": 1, "paid": True}, {"id": 2, "paid": False}, {"id": 3, "paid": True}]</code>, list the ids of unpaid orders.', sol: 'orders = [{"id": 1, "paid": True}, {"id": 2, "paid": False}, {"id": 3, "paid": True}]\nprint([o["id"] for o in orders if not o["paid"]])' },
        { task: 'Without making a list, check whether any word in <code>["ok", "fine", "ERROR", "ok"]</code> is all upper case.', sol: 'words = ["ok", "fine", "ERROR", "ok"]\nprint(any(w.isupper() for w in words))' },
      ],
      quiz: [
        { q: 'What is <code>[x * 2 for x in range(4) if x != 2]</code>?', opts: ['[0, 2, 6]', '[0, 2, 4, 6]', '[2, 6]', '[0, 1, 3]'], a: 0, why: 'x = 0, 1, 3 → doubled: 0, 2, 6.' },
        { q: 'Which makes a <b>set</b>?', opts: ['{c for c in "aab"}', '[c for c in "aab"]', '(c for c in "aab")', '{c: 1 for c in "aab"}'], a: 0, why: 'Curly braces without a colon → set. With key: value → dict. Round brackets → generator.' },
        { q: 'Where does a filter <code>if</code> go?', opts: ['At the end', 'At the front', 'Before the for', 'Anywhere'], a: 0, why: '[expr for x in xs if cond]. A front if needs else and is a choice, not a filter.' },
        { q: 'Why use <code>sum(x for x in data)</code> instead of <code>sum([x for x in data])</code>?', opts: ['It does not build a whole list in memory', 'It is a different result', 'It sorts the data', 'No reason'], a: 0, why: 'A generator gives values one at a time.' },
      ],
      keywords: ['list comprehension', 'dict comprehension', 'set comprehension', 'filter', 'conditional expression', 'generator expression', 'flatten'],
      docs: [['List comprehensions (tutorial)', 'https://docs.python.org/3/tutorial/datastructures.html#list-comprehensions'], ['Generator expressions', 'https://docs.python.org/3/reference/expressions.html#generator-expressions']],
      related: ['lists', 'dicts', 'loops'],
    },

    // ------------------------------------------------------------------
    {
      id: 'choose-collection', stage: 'data', e: '🧭', level: 2,
      title: 'Pick the right collection',
      one: 'List, tuple, dict or set? Three questions decide it: do you look things up by a key? Must items be unique? Will it change?',
      why: 'The wrong collection makes code slow (a list used for lookups) or buggy (a list used where order is random, a dict where you need duplicates). The right one makes the code almost write itself.',
      remember: '<b>list</b> = ordered, changes · <b>tuple</b> = fixed record · <b>dict</b> = find by key · <b>set</b> = unique + fast “in”. Many lookups → set or dict.',
      analogy: { e: '🧰', t: 'A toolbox: a <b>list</b> is a queue of people, a <b>tuple</b> is a printed address, a <b>dict</b> is a phone book, a <b>set</b> is a guest list. Using a phone book as a queue works — badly.' },
      sections: [
        { h: 'Answer three questions', p: 'Think of a real case (e.g. “user ids I already emailed”) and answer.',
          widget: { id: 'decide', title: 'Which collection?', opts: {
            hint: 'Think of your data, then answer.', resultLabel: 'Use',
            Q: {
              start: { q: 'Do you need to find a value by a <b>name or id</b> (a key)? e.g. price of “tea”, user with id 42', yes: 'R_dict', no: 'uniq', short: 'lookup by key' },
              uniq: { q: 'Must each item appear <b>only once</b>, and is order unimportant? e.g. tags, visited ids', yes: 'R_set', no: 'change', short: 'unique, no order' },
              change: { q: 'Will you <b>add, remove or change</b> items after creating it?', yes: 'R_list', no: 'record', short: 'changes' },
              record: { q: 'Is it a small <b>fixed record</b> where each position means something? e.g. (lat, lon), (name, age)', yes: 'R_tuple', no: 'R_list2', short: 'fixed record' },
            },
            R: {
              R_dict: ['dict', '<code>{key: value}</code>. Instant lookup by key. Use <code>Counter</code> for counting and <code>defaultdict(list)</code> for grouping.', 'dicts'],
              R_set: ['set', '<code>{a, b, c}</code>. Unique items and instant <code>in</code> checks. Sort it when you need to show it.', 'sets'],
              R_list: ['list', '<code>[a, b, c]</code>. Ordered and changeable. Add at the end; use <code>deque</code> if you add/remove at the front a lot.', 'lists'],
              R_tuple: ['tuple', '<code>(a, b)</code>. Fixed and safe; can be a dict key; unpack it into names. Use a namedtuple or dataclass if it grows.', 'tuples'],
              R_list2: ['list (or tuple)', 'An ordered sequence that does not change. A list is fine; a tuple says “do not touch” and can be a dict key.', 'lists'],
            },
          } } },
        { h: 'Why lookups decide so much', p: 'Slide the size up. The list has to check items one by one; the set or dict jumps straight to the answer. Then run the real timing at the bottom.',
          widget: { id: 'lookup', title: '“x in …” — list vs set', try: 'set items to 1 million and lookups to 100k. How many checks does the list need?' } },
        { h: 'Side by side', p: '<table class="py-ops"><tr><th></th><th>list</th><th>tuple</th><th>dict</th><th>set</th></tr><tr><td>Write</td><td><code>[1, 2]</code></td><td><code>(1, 2)</code></td><td><code>{"a": 1}</code></td><td><code>{1, 2}</code></td></tr><tr><td>Ordered</td><td>✅</td><td>✅</td><td>✅ (insertion)</td><td>❌</td></tr><tr><td>Can change</td><td>✅</td><td>❌</td><td>✅</td><td>✅</td></tr><tr><td>Duplicates</td><td>✅</td><td>✅</td><td>keys ❌</td><td>❌</td></tr><tr><td>Index <code>[0]</code></td><td>✅</td><td>✅</td><td>by key</td><td>❌</td></tr><tr><td><code>x in …</code></td><td>slow (O(n))</td><td>slow (O(n))</td><td>fast (O(1))</td><td>fast (O(1))</td></tr><tr><td>Can be a key</td><td>❌</td><td>✅</td><td>❌</td><td>❌ (frozenset ✅)</td></tr></table>' },
        { h: 'Convert between them', p: 'The type names work as converters.',
          code: R`
items = ["b", "a", "b", "c"]
print(tuple(items))
print(sorted(set(items)))
print(dict.fromkeys(items, 0))
print(dict(zip(["x", "y"], [1, 2])))
print(list({"k1": 1, "k2": 2}))           # a dict gives its keys
print(list({"k1": 1, "k2": 2}.items()))`, out: "('b', 'a', 'b', 'c')\n['a', 'b', 'c']\n{'b': 0, 'a': 0, 'c': 0}\n{'x': 1, 'y': 2}\n['k1', 'k2']\n[('k1', 1), ('k2', 2)]" },
        { h: 'A small real task, done well', p: 'Find which ordered products are out of stock, and the total value of the rest. Notice each structure doing its job.',
          code: R`
stock = {"A1": 5, "B4": 0, "C2": 12}               # dict: look up by SKU
prices = {"A1": 20.0, "B4": 7.5, "C2": 3.0}
order = [("A1", 2), ("B4", 1), ("C2", 4), ("Z9", 1)]   # list of tuples

out_of_stock = {sku for sku, _ in order if stock.get(sku, 0) == 0}   # set
total = sum(prices[sku] * qty for sku, qty in order if sku not in out_of_stock)
print(sorted(out_of_stock), total)`, out: "['B4', 'Z9'] 52.0" },
      ],
      gotchas: [
        'Searching a big list inside a loop (<code>if x in big_list</code>) is the #1 hidden slowness in beginner code. Convert to a set once, before the loop.',
        'Sets and dict keys need hashable items — no lists inside.',
        'Do not use parallel lists (<code>names</code>, <code>ages</code>) that must stay in sync. Use a list of tuples or a list of dicts.',
      ],
      tryit: [
        { task: 'You have 50,000 banned emails and 1,000 sign-ups. Which collection should hold the banned emails, and why? Write the check.', sol: 'banned = {"spam@x.com", "bot@y.com"}   # set: fast "in"\nsignups = ["ok@a.com", "bot@y.com"]\nprint([e for e in signups if e in banned])' },
        { task: 'Turn two lists <code>["tea", "cake"]</code> and <code>[8, 15]</code> into a price dict.', sol: 'print(dict(zip(["tea", "cake"], [8, 15])))' },
        {"task": "Which emails are on <b>both</b> lists? <code>newsletter = [\"a@x.com\", \"b@x.com\", \"c@x.com\"]</code>, <code>customers = [\"c@x.com\", \"a@x.com\", \"d@x.com\"]</code>. Print them A–Z.", "hint": "Turn both lists into sets and use <code>&amp;</code> (in both). <code>sorted()</code> gives a list in order.", "sol": "newsletter = [\"a@x.com\", \"b@x.com\", \"c@x.com\"]\ncustomers = [\"c@x.com\", \"a@x.com\", \"d@x.com\"]\n\nboth = set(newsletter) & set(customers)\nprint(sorted(both))"},
        {"task": "Keep only the <b>last 3</b> log lines while reading many. Use <code>deque(maxlen=3)</code> and add 5 lines.", "hint": "A <code>deque</code> with <code>maxlen</code> drops the oldest item by itself when it is full.", "sol": "from collections import deque\n\nlast = deque(maxlen=3)\nfor n in range(1, 6):\n    last.append(f\"line {n}\")\nprint(list(last))"},
      ],
      quiz: [
        { q: 'You need the price of a product by its SKU, many times a second. Use…', opts: ['dict', 'list', 'tuple', 'set'], a: 0, why: 'Lookup by key → dict.' },
        { q: 'Store the unique countries your visitors came from.', opts: ['set', 'list', 'tuple', 'str'], a: 0, why: 'Unique, order not important → set.' },
        { q: 'A GPS position that never changes and is used as a dict key.', opts: ['tuple', 'list', 'set', 'dict'], a: 0, why: 'Fixed record + hashable → tuple.' },
        { q: 'A to-do list you add to and reorder.', opts: ['list', 'tuple', 'set', 'frozenset'], a: 0, why: 'Ordered and changeable → list.' },
        {"q": "You need to count how many times each product was sold.", "opts": ["<code>collections.Counter</code> (a dict that counts)", "A set", "A tuple", "A list of names, then <code>len()</code>"], "a": 0, "why": "A set forgets how many times; <code>len()</code> of a list gives only the total. <code>Counter(sales)</code> gives every count, and <code>.most_common(3)</code> the top 3."},
      ],
      keywords: ['data structure', 'O(1) vs O(n)', 'hashing', 'membership test', 'deque', 'conversion'],
      docs: [['Time complexity of built-in types (Python wiki)', 'https://wiki.python.org/moin/TimeComplexity'], ['Data structures (tutorial)', 'https://docs.python.org/3/tutorial/datastructures.html']],
      related: ['lists', 'tuples', 'dicts', 'sets'],
    },
  ]);
})(window.SD);
