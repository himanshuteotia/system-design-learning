// Starter programs for the 🐍 Playground page: [emoji, name, code]
(function (SD) {
  'use strict';
  const R = SD.pyR;
  SD.pyExamples = [
    ['👋', 'Hello', R`
name = "Python learner"
print(f"Hello, {name}!")
for i in range(3):
    print("Line", i + 1)`],
    ['🧾', 'Shopping bill', R`
cart = {"coffee": (2, 12.5), "bagel": (3, 6.0), "juice": (1, 9.75)}
total = 0
print(f"{'Item':<8}{'Qty':>4}{'Price':>8}")
for item, (qty, price) in cart.items():
    line = qty * price
    total += line
    print(f"{item:<8}{qty:>4}{line:>8.2f}")
vat = total * 0.05
print(f"{'VAT 5%':<12}{vat:>8.2f}")
print(f"{'TOTAL':<12}{total + vat:>8.2f}")`],
    ['🔤', 'Word counter', R`
text = """the quick brown fox jumps over the lazy dog
the dog sleeps and the fox runs"""
counts = {}
for word in text.split():
    counts[word] = counts.get(word, 0) + 1
top = sorted(counts.items(), key=lambda kv: kv[1], reverse=True)[:3]
for word, n in top:
    print(f"{word:<6} {'█' * n} {n}")`],
    ['🎲', 'Guess the number', R`
import random
secret = random.randint(1, 20)
for tries in range(1, 6):
    guess = int(input("Guess 1-20: "))
    if guess == secret:
        print(f"Yes! {tries} tries.")
        break
    print("Too low" if guess < secret else "Too high")
else:
    print("Out of tries. It was", secret)`],
    ['🌡️', 'Temperature table', R`
for c in range(-10, 41, 10):
    f = c * 9 / 5 + 32
    print(f"{c:>4} °C = {f:>5.1f} °F")`],
    ['🔁', 'FizzBuzz', R`
for n in range(1, 16):
    if n % 15 == 0:
        print("FizzBuzz")
    elif n % 3 == 0:
        print("Fizz")
    elif n % 5 == 0:
        print("Buzz")
    else:
        print(n)`],
    ['📅', 'Dates', R`
from datetime import date, timedelta
today = date(2026, 12, 12)
deadline = today + timedelta(days=30)
print("Deadline:", deadline.strftime("%A %d %B %Y"))
print("Days to New Year:", (date(2027, 1, 1) - today).days)`],
  ];
})(window.SD);
