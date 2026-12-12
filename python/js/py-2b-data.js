// Stage 2 (continued) — the collections module: Counter, defaultdict, deque, namedtuple.
(function (SD) {
  'use strict';
  const R = SD.pyR;
  SD.pyAdd([
    // ------------------------------------------------------------------
    {
      id: 'collections', stage: 'data', e: '🧰', level: 2,
      title: 'The collections module: Counter, defaultdict, deque',
      one: 'Three ready-made containers that save you code every week: <b>Counter</b> counts things, <b>defaultdict</b> groups things without <code>KeyError</code>, and <b>deque</b> is a fast queue that can keep only the last N items.',
      why: 'Counting words, grouping orders by customer, keeping the last 100 log lines: you will write these again and again. With plain dicts and lists you need 5–6 lines and you can get them wrong. With <code>collections</code> it is one line, and other Python developers recognise it at once.',
      remember: '<code>Counter(items).most_common(n)</code> = the top n. <code>defaultdict(list)</code> to group, <code>defaultdict(int)</code> to count. <code>deque(maxlen=N)</code> keeps only the last N items; use <code>deque</code> (not a list) when you add or remove at the front.',
      analogy: { e: '🧰', t: 'A plain dict and list are a hammer and a screwdriver: they can do every job. <code>collections</code> is the drawer with the special tools — a tally counter, a box that labels itself, a ticket queue — each made for one job, and much quicker at it.' },
      sections: [
        { h: 'Counter: count anything in one line', p: 'Give <code>Counter</code> any iterable (a list, a string, a generator). It returns a dict-like object: item → how many times it appeared. A missing item gives <b>0</b>, not a KeyError.',
          code: R`
from collections import Counter

statuses = ["ok", "error", "ok", "ok", "timeout", "error", "ok"]
counts = Counter(statuses)

print(counts)
print(counts["ok"], counts["missing"])     # a missing key -> 0
print(counts.most_common(2))               # top 2, biggest first
print(counts.total())                      # all counts added up

counts.update(["error", "error"])          # add more
print(counts["error"])
print(Counter("banana"))                   # a string is an iterable of letters`, out: "Counter({'ok': 4, 'error': 2, 'timeout': 1})\n4 0\n[('ok', 4), ('error', 2)]\n7\n4\nCounter({'a': 3, 'n': 2, 'b': 1})",
          tip: '<code>Counter</code> is a dict, so <code>.items()</code>, <code>.keys()</code> and <code>in</code> all work. You can even add two Counters: <code>Counter("aab") + Counter("bc")</code>.' },
        { h: 'Word counter playground', p: 'This is the classic “top words” job. Change the text or the number and watch the code’s output change. Words with the same count stay in the order they first appeared.',
          widget: { id: 'counterlab', title: 'Counter: top words', try: 'paste a paragraph from an email. Then set <b>most_common</b> to 8: where do the ties start?' } },
        { h: 'defaultdict: group without KeyError', p: 'A normal dict raises <code>KeyError</code> when you read a key that is not there yet. A <code>defaultdict</code> creates the missing value for you by calling the function you gave it: <code>list</code> → <code>[]</code>, <code>int</code> → <code>0</code>, <code>set</code> → <code>set()</code>.',
          code: R`
from collections import defaultdict

orders = [("asha", "pen"), ("ben", "ink"), ("asha", "pad")]

# the long way, with a plain dict
groups = {}
for customer, item in orders:
    if customer not in groups:
        groups[customer] = []
    groups[customer].append(item)
print(groups)

# the short way
groups = defaultdict(list)
for customer, item in orders:
    groups[customer].append(item)
print(dict(groups))
print(groups["nobody"])          # careful: just READING a missing key creates it
print(len(groups))`, out: "{'asha': ['pen', 'pad'], 'ben': ['ink']}\n{'asha': ['pen', 'pad'], 'ben': ['ink']}\n[]\n3",
          tip: 'Print <code>dict(groups)</code> to get a normal-looking dict. Use <code>key in groups</code> (not <code>groups[key]</code>) to check without creating anything.' },
        { h: 'Group, count, or crash', p: 'Same orders, four containers. Switch between them — and see the KeyError a plain dict gives.',
          widget: { id: 'ddictlab', title: 'defaultdict: grouping and counting', try: 'pick <b>defaultdict(int)</b> and group by <b>item</b>: how many pens were sold? Then pick the plain dict.' } },
        { h: 'deque: a fast queue with an optional size limit', p: 'A <code>deque</code> (say “deck”) is a list that is fast at <b>both ends</b>. <code>list.pop(0)</code> moves every other item, so it gets slow with big lists; <code>deque.popleft()</code> is always instant. With <code>maxlen=N</code> it keeps only the last N items — perfect for “recent history”.',
          code: R`
from collections import deque

queue = deque(["ticket-1", "ticket-2"])
queue.append("ticket-3")          # join at the back
first = queue.popleft()           # serve from the front (fast)
print(first, list(queue))

last3 = deque(maxlen=3)
for line in ["a", "b", "c", "d", "e"]:
    last3.append(line)
print(last3)
print(list(last3))`, out: "ticket-1 ['ticket-2', 'ticket-3']\ndeque(['c', 'd', 'e'], maxlen=3)\n['c', 'd', 'e']",
          tip: 'Linux’s <code>tail -n 100 app.log</code> in Python: <code>deque(open("app.log"), maxlen=100)</code>.' },
        { h: 'The last-N window', p: 'Add events one by one. When the deque is full, every new item pushes the oldest one out.',
          widget: { id: 'dequelab', title: 'deque(maxlen=N): recent events', try: 'set <b>maxlen</b> to 2 and add all 7 events. Which event is the oldest one kept?' } },
        { h: 'namedtuple: a tuple with names', p: 'A <code>namedtuple</code> is a tuple whose positions also have names, so <code>p.x</code> is clearer than <code>p[0]</code>. It cannot change. For new code a <code>@dataclass</code> (stage 4) is usually nicer, but you will meet namedtuples in older code and in the standard library.',
          code: R`
from collections import namedtuple

Point = namedtuple("Point", ["x", "y"])
p = Point(3, 4)
print(p)
print(p.x, p[1])
x, y = p                        # still unpacks like a tuple
print(x + y)
print(p._replace(x=10))         # a NEW point; p does not change`, out: "Point(x=3, y=4)\n3 4\n7\nPoint(x=10, y=4)" },
      ],
      gotchas: [
        'Reading a missing key of a <code>defaultdict</code> <b>adds</b> it. <code>if groups["x"]:</code> silently creates <code>"x"</code>. Use <code>"x" in groups</code> to check.',
        '<code>defaultdict(list())</code> is wrong: pass the function <code>list</code> itself, without brackets (Python calls it when it needs a new value).',
        '<code>most_common()</code> returns a <b>list of tuples</b>, not a dict. Loop with <code>for word, n in counts.most_common(3):</code>.',
        'Ties in <code>most_common</code> keep the order of first appearance. If you need alphabetical order for ties, sort yourself: <code>sorted(c.items(), key=lambda kv: (-kv[1], kv[0]))</code>.',
        '<code>deque</code> is fast at the ends but slow in the middle: <code>d[5000]</code> on a huge deque is slower than on a list. Use it as a queue, not as an array.',
        '<code>OrderedDict</code> is rarely needed today: normal dicts keep insertion order since Python 3.7.',
      ],
      tryit: [
        { task: 'Find the 3 most common letters in <code>"mississippi river"</code>, ignoring the space.', hint: 'Make a Counter from the text with the space removed, then call <code>most_common(3)</code>.', sol: 'from collections import Counter\n\ntext = "mississippi river"\nprint(Counter(text.replace(" ", "")).most_common(3))' },
        { task: 'Group these words by their <b>first letter</b> with a <code>defaultdict(list)</code> and print it as a normal dict: <code>["apple", "avocado", "banana", "blueberry", "cherry"]</code>.', hint: '<code>groups[word[0]].append(word)</code>', sol: 'from collections import defaultdict\n\nwords = ["apple", "avocado", "banana", "blueberry", "cherry"]\ngroups = defaultdict(list)\nfor word in words:\n    groups[word[0]].append(word)\nprint(dict(groups))' },
        { task: 'Keep a <b>moving average</b> of the last 3 numbers in <code>[10, 20, 30, 40, 50]</code>: after each number, print the average of the numbers kept.', hint: 'A <code>deque(maxlen=3)</code>; after each <code>append</code> print <code>sum(d) / len(d)</code>.', sol: 'from collections import deque\n\nlast3 = deque(maxlen=3)\nfor n in [10, 20, 30, 40, 50]:\n    last3.append(n)\n    print(n, sum(last3) / len(last3))' },
      ],
      quiz: [
        { q: 'What does <code>Counter(["a", "b", "a"])["z"]</code> give?', opts: ['<code>0</code>', '<code>None</code>', '<code>KeyError</code>', '<code>[]</code>'], a: 0, why: 'A Counter returns 0 for a missing item, and it does not add the item.' },
        { q: 'You want <code>groups[key].append(x)</code> to work for new keys. What do you write?', opts: ['<code>groups = defaultdict(list)</code>', '<code>groups = defaultdict([])</code>', '<code>groups = defaultdict(list())</code>', '<code>groups = dict(list)</code>'], a: 0, why: 'Pass the function <code>list</code>; defaultdict calls it to make each new empty list.' },
        { q: 'What is in <code>d</code> after <code>d = deque(maxlen=2)</code> and appending 1, 2, 3?', opts: ['<code>deque([2, 3], maxlen=2)</code>', '<code>deque([1, 2], maxlen=2)</code>', 'an error: the deque is full', '<code>deque([1, 2, 3], maxlen=2)</code>'], a: 0, why: 'When it is full, each new item on the right pushes the oldest item out on the left.' },
        { q: 'Why use <code>deque.popleft()</code> instead of <code>list.pop(0)</code> for a big queue?', opts: ['It is instant; <code>pop(0)</code> moves every other item', 'It sorts the items', 'Lists cannot remove the first item', 'It uses less memory per item'], a: 0, why: 'Removing the first item of a list shifts all the others one place. A deque is built to be fast at both ends.' },
      ],
      keywords: ['collections', 'Counter', 'most_common', 'defaultdict', 'default factory', 'deque', 'maxlen', 'popleft', 'namedtuple'],
      docs: [['collections — Container datatypes', 'https://docs.python.org/3/library/collections.html'], ['Real Python: Python’s Counter', 'https://realpython.com/python-counter/']],
      related: ['dicts', 'choose-collection', 'lists', 'dataclasses'],
    },
  ]);
})(window.SD);
