Iterators and generators are foundational to Python's approach to sequential data processing. They enable lazy evaluation, memory-efficient pipelines, and elegant loop abstractions. Understanding the iterator protocol is essential for writing Pythonic code and reasoning about memory and performance in quantitative applications.

**Prerequisites:** Basic Python syntax, for-loops, list comprehensions, functions.

## The Iterator Protocol

An **iterable** is any object that can produce an iterator via `__iter__()`. An **iterator** is an object that produces values one at a time via `__next__()` and signals exhaustion by raising `StopIteration`.

The protocol has exactly two methods:

| Method | Purpose |
|--------|---------|
| `__iter__()` | Return the iterator object (for iterators, returns `self`) |
| `__next__()` | Return the next value or raise `StopIteration` |

The `for` loop is syntactic sugar for this protocol:

```python
# This for-loop:
for x in collection:
    process(x)

# Is equivalent to:
it = iter(collection)       # calls collection.__iter__()
while True:
    try:
        x = next(it)        # calls it.__next__()
    except StopIteration:
        break
    process(x)
```

**Iterable vs iterator:** A list is an iterable — each call to `iter(some_list)` returns a fresh `list_iterator`. The list itself is not consumed. An iterator is typically single-use: once `StopIteration` is raised, subsequent `next()` calls continue to raise `StopIteration`.

```python
class Countdown:
    """Iterable that supports multiple iterations."""
    def __init__(self, start):
        self.start = start

    def __iter__(self):
        # Return a NEW iterator each time — supports re-iteration
        return CountdownIterator(self.start)

class CountdownIterator:
    def __init__(self, current):
        self.current = current

    def __iter__(self):
        return self

    def __next__(self):
        if self.current <= 0:
            raise StopIteration
        self.current -= 1
        return self.current + 1
```

<details>
<summary>Deep dive: The legacy __getitem__ protocol</summary>

Before the iterator protocol existed (Python 2.1), Python could iterate over objects implementing `__getitem__` with integer indices starting at 0. When `__getitem__` raises `IndexError`, iteration stops. This still works:

```python
class Legacy:
    def __getitem__(self, index):
        if index >= 3:
            raise IndexError
        return index * 10

print(list(Legacy()))  # [0, 10, 20]
```

Modern code should implement `__iter__` instead. The `__getitem__` fallback exists for backward compatibility.

</details>

## Generator Functions

A **generator function** contains at least one `yield` expression. Calling it does not execute the body — it returns a generator object (which is an iterator).

```python
def squares(n):
    for i in range(n):
        yield i ** 2

g = squares(4)       # No code runs yet
print(next(g))       # 0 — executes until first yield
print(next(g))       # 1 — resumes after yield
print(list(g))       # [4, 9] — remaining values
```

Execution is **suspended** at each `yield` and **resumed** on the next `next()` call. The generator maintains its local variables, instruction pointer, and stack frame between calls.

**Generator state machine:**

| State | Meaning |
|-------|---------|
| `GEN_CREATED` | Created, not yet started (`next()` not called) |
| `GEN_RUNNING` | Currently executing (inside `__next__`) |
| `GEN_SUSPENDED` | Paused at a `yield` |
| `GEN_CLOSED` | Finished (returned or closed) |

A generator that returns a value (via `return expr`) raises `StopIteration(expr)` — the return value is attached to the exception. This matters primarily when used with `yield from`.

```python
def gen_with_return():
    yield 1
    yield 2
    return "finished"

g = gen_with_return()
print(next(g))  # 1
print(next(g))  # 2
try:
    next(g)
except StopIteration as e:
    print(e.value)  # "finished"
```

<details>
<summary>Deep dive: send() and throw()</summary>

Generators support two-way communication:

- `g.send(value)` resumes the generator and makes `value` the result of the `yield` expression inside the generator.
- `g.throw(exc_type)` raises an exception at the point where the generator is suspended.
- `g.close()` raises `GeneratorExit` inside the generator.

```python
def accumulator():
    total = 0
    while True:
        value = yield total
        if value is None:
            break
        total += value

g = accumulator()
next(g)          # Prime the generator (advance to first yield)
print(g.send(10))  # 10
print(g.send(20))  # 30
print(g.send(5))   # 35
```

The first `next()` call is required to advance the generator to the first `yield` before `send()` can be used. Sending a value to a just-created generator raises `TypeError`.

</details>

## Generator Expressions

A **generator expression** has the same syntax as a list comprehension but uses parentheses instead of brackets. It produces a generator object — values are computed lazily.

```python
# List comprehension — builds entire list in memory
squares_list = [x ** 2 for x in range(1_000_000)]

# Generator expression — computes values on demand
squares_gen = (x ** 2 for x in range(1_000_000))
```

The list comprehension allocates memory for all 1,000,000 integers immediately. The generator expression allocates memory for only one value at a time.

**Key difference: evaluation timing.** A generator expression captures a reference to the iterable, not a snapshot of its values:

```python
data = [1, 2, 3]
gen = (x * 2 for x in data)
data.append(4)
print(list(gen))  # [2, 4, 6, 8] — sees the appended 4
```

This is both a feature (live data) and a pitfall (unexpected mutations). List comprehensions evaluate immediately and are immune to later changes.

**When to use each:**

| Scenario | Use |
|----------|-----|
| Need the result multiple times | List comprehension |
| Processing a large or infinite sequence | Generator expression |
| Passing directly to a consuming function (`sum`, `max`, `join`) | Generator expression |
| Need indexing or slicing | List comprehension |

When a generator expression is the sole argument to a function, the outer parentheses serve double duty:

```python
total = sum(x ** 2 for x in range(100))  # No extra parens needed
```

## Delegation with yield from

`yield from` delegates iteration to a sub-iterator. Without it, yielding from a nested iterable requires an explicit loop:

```python
# Without yield from
def flatten(nested):
    for sublist in nested:
        for item in sublist:
            yield item

# With yield from
def flatten(nested):
    for sublist in nested:
        yield from sublist
```

`yield from` does more than syntactic sugar for a loop. It creates a transparent bidirectional channel between the caller and the sub-generator:

- Values yielded by the sub-generator pass directly to the caller.
- Values sent via `send()` pass directly to the sub-generator.
- Exceptions thrown via `throw()` propagate into the sub-generator.
- The sub-generator's return value becomes the value of the `yield from` expression.

```python
def inner():
    yield 'a'
    yield 'b'
    return 'inner_result'

def outer():
    result = yield from inner()
    print(f'inner returned: {result}')
    yield 'c'

print(list(outer()))
# Prints: inner returned: inner_result
# Returns: ['a', 'b', 'c']
```

<details>
<summary>Deep dive: yield from and coroutine plumbing</summary>

PEP 380 introduced `yield from` primarily to support coroutine-style programming. Before `async/await` syntax (Python 3.5), coroutines were built on generators, and `yield from` was essential for composing them.

The full semantics handle edge cases: if the sub-iterator has no `send()` method (a plain iterator), sent values are silently discarded. If `throw()` is called and the sub-iterator has no `throw()` method, the exception is raised at the `yield from` point in the delegating generator. The `close()` method is forwarded to the sub-iterator if it exists.

Today, `yield from` is primarily used for generator delegation (flattening, composing pipelines) rather than coroutines, which use `async/await`.

</details>

## The itertools Module

`itertools` provides memory-efficient building blocks for iterator-based programming. All functions return iterators — they never materialize intermediate lists.

**Combining iterators:**

```python
from itertools import chain, zip_longest

# chain: concatenate iterables
list(chain([1, 2], [3, 4], [5]))       # [1, 2, 3, 4, 5]

# zip_longest: zip with fill value for shorter iterables
list(zip_longest('AB', '1234', fillvalue='-'))
# [('A', '1'), ('B', '2'), ('-', '3'), ('-', '4')]
```

**Slicing and filtering:**

```python
from itertools import islice, dropwhile, takewhile

# islice: slice an iterator (supports start, stop, step)
list(islice(range(100), 5, 15, 3))     # [5, 8, 11, 14]

# takewhile / dropwhile: conditional slicing
list(takewhile(lambda x: x < 5, [1, 3, 5, 2, 4]))  # [1, 3]
```

**Combinatorics:**

```python
from itertools import product, combinations, permutations

list(product('AB', '12'))
# [('A', '1'), ('A', '2'), ('B', '1'), ('B', '2')]

list(combinations('ABCD', 2))
# [('A', 'B'), ('A', 'C'), ('A', 'D'), ('B', 'C'), ('B', 'D'), ('C', 'D')]
```

**Accumulation:**

```python
from itertools import accumulate
import operator

list(accumulate([1, 2, 3, 4, 5]))               # [1, 3, 6, 10, 15]
list(accumulate([1, 2, 3, 4, 5], operator.mul))  # [1, 2, 6, 24, 120]
```

<details>
<summary>Deep dive: itertools.groupby</summary>

`groupby` groups consecutive elements with the same key. The input must be sorted (or at least grouped) by the key for meaningful results:

```python
from itertools import groupby

data = [('A', 1), ('A', 2), ('B', 3), ('B', 4), ('A', 5)]
for key, group in groupby(data, key=lambda x: x[0]):
    print(key, list(group))
# A [('A', 1), ('A', 2)]
# B [('B', 3), ('B', 4)]
# A [('A', 5)]          — a second 'A' group because input is not fully sorted
```

A common mistake: expecting `groupby` to behave like SQL `GROUP BY` (which groups all matching rows regardless of position). Sort first if you need global grouping.

Each group iterator is invalidated when you advance to the next group. Materialize groups with `list(group)` if you need to keep them.

</details>

## Interview Patterns

Generators appear in interviews both as direct questions and as tools for solving problems efficiently.

### Pattern 1: Lazy processing of large data

When data does not fit in memory, generators process it in a streaming fashion:

```python
def parse_large_csv(path):
    with open(path) as f:
        header = next(f).strip().split(',')
        for line in f:
            values = line.strip().split(',')
            yield dict(zip(header, values))

# Process millions of rows with O(1) memory
for row in parse_large_csv('trades.csv'):
    if float(row['price']) > 100:
        process(row)
```

### Pattern 2: Infinite sequences

Generators naturally represent infinite sequences:

```python
def fibonacci():
    a, b = 0, 1
    while True:
        yield a
        a, b = b, a + b

# Take only what you need
from itertools import islice
first_20 = list(islice(fibonacci(), 20))
```

### Pattern 3: Sliding window with generators

```python
from collections import deque
from itertools import islice

def sliding_window(iterable, n):
    it = iter(iterable)
    window = deque(islice(it, n), maxlen=n)
    if len(window) == n:
        yield tuple(window)
    for x in it:
        window.append(x)
        yield tuple(window)
```

### Common interview mistakes

1. **Trying to reuse an exhausted generator.** Generators are single-pass. Store results in a list if you need multiple passes, or recreate the generator.
2. **Forgetting that generator expressions capture references, not values.** Mutations to the source iterable between creation and consumption produce surprising results.
3. **Using `len()` on a generator.** Generators do not support `len()` because the length is unknown until exhaustion. Use `sum(1 for _ in gen)` to count — but this consumes the generator.
4. **Not priming a coroutine-style generator before `send()`.** The first call must be `next(g)` to advance to the first `yield`.
