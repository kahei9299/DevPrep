Decorators and context managers are two of Python's most distinctive features. Decorators modify or enhance functions without changing their source code. Context managers guarantee resource cleanup. Both rely on Python's treatment of functions as first-class objects.

**Prerequisites:** Python functions, classes, exception handling.

## Functions as First-Class Objects

In Python, functions are objects. They can be assigned to variables, stored in data structures, passed as arguments, and returned from other functions.

```python
def square(x):
    return x * x

f = square          # assign to variable
print(f(5))         # 25
funcs = [square]    # store in list
```

A **closure** is an inner function that captures variables from its enclosing scope. The inner function retains a reference to the enclosing scope's variables even after the outer function returns.

```python
def make_multiplier(n):
    def multiply(x):
        return x * n    # n is captured from the enclosing scope
    return multiply

triple = make_multiplier(3)
print(triple(10))   # 30
```

Closures capture variables by **reference**, not by value. This matters in loops:

```python
# Bug: all lambdas see i=2
fns = [lambda x: x + i for i in range(3)]
print(fns[0](10))   # 12, not 10

# Fix: default argument captures the current value
fns = [lambda x, i=i: x + i for i in range(3)]
print(fns[0](10))   # 10
```

<details>
<summary>Deep dive: How closures work internally</summary>

CPython stores captured variables in a `__closure__` tuple of `cell` objects. Each cell holds a reference to the variable. When the variable changes in the enclosing scope, the cell sees the new value — this is why late binding occurs.

```python
def outer():
    x = 10
    def inner():
        return x
    return inner

f = outer()
print(f.__closure__[0].cell_contents)  # 10
```

The `cell` object is shared between the enclosing scope and the closure. If the enclosing scope modifies the variable, the closure sees the change. This sharing mechanism is why closures are reference-based, not value-based.

</details>

## Decorator Patterns

A **decorator** is a callable that takes a function and returns a modified version of it. The `@decorator` syntax is shorthand for `func = decorator(func)`.

```python
def log_calls(func):
    def wrapper(*args, **kwargs):
        print(f"Calling {func.__name__}")
        result = func(*args, **kwargs)
        print(f"{func.__name__} returned {result}")
        return result
    return wrapper

@log_calls
def add(a, b):
    return a + b

# Equivalent to: add = log_calls(add)
add(2, 3)
# Calling add
# add returned 5
```

**Decorators with arguments** require an extra level of nesting — a decorator factory:

```python
def repeat(n):
    def decorator(func):
        def wrapper(*args, **kwargs):
            for _ in range(n):
                result = func(*args, **kwargs)
            return result
        return wrapper
    return decorator

@repeat(3)       # repeat(3) returns the actual decorator
def say_hello():
    print("hello")
```

**Stacked decorators** apply bottom-up at definition time, but execute top-down at call time:

```python
@deco_a
@deco_b
def f(): ...
# Equivalent to: f = deco_a(deco_b(f))
# Call order: deco_a's wrapper → deco_b's wrapper → original f
```

<details>
<summary>Deep dive: Class-based decorators</summary>

A class with `__call__` can serve as a decorator. This is useful when the decorator needs to maintain state.

```python
class CountCalls:
    def __init__(self, func):
        self.func = func
        self.count = 0

    def __call__(self, *args, **kwargs):
        self.count += 1
        return self.func(*args, **kwargs)

@CountCalls
def process():
    pass

process()
process()
print(process.count)  # 2
```

Class-based decorators lose the original function's `__name__` and `__doc__`. Use `functools.update_wrapper(self, func)` in `__init__` to copy metadata.

</details>

## functools Essentials

### functools.wraps

Decorators replace the original function with a wrapper, losing metadata (`__name__`, `__doc__`, `__qualname__`, `__module__`). `functools.wraps` copies these attributes from the wrapped function:

```python
import functools

def my_decorator(func):
    @functools.wraps(func)
    def wrapper(*args, **kwargs):
        return func(*args, **kwargs)
    return wrapper

@my_decorator
def compute(x):
    """Double x."""
    return x * 2

print(compute.__name__)     # 'compute', not 'wrapper'
print(compute.__wrapped__)  # original compute function
```

Always use `functools.wraps` in production decorators. Without it, `help()`, logging, debugging, and serialization tools see the wrapper's name instead of the original function's.

### functools.lru_cache

`lru_cache` is a memoization decorator that caches function return values. It uses a least-recently-used eviction policy.

```python
@functools.lru_cache(maxsize=128)
def fib(n):
    if n < 2:
        return n
    return fib(n - 1) + fib(n - 2)

print(fib(100))             # instant, not exponential
print(fib.cache_info())     # hits, misses, maxsize, currsize
```

**Key constraint:** All arguments must be **hashable**. Passing a `list` or `dict` raises `TypeError`. Convert to `tuple` or `frozenset` first.

`functools.cache` (Python 3.9+) is `lru_cache(maxsize=None)` — unbounded cache, slightly faster since it skips LRU bookkeeping.

<details>
<summary>Deep dive: lru_cache internals</summary>

CPython implements `lru_cache` with a dictionary for O(1) lookup and a circular doubly-linked list for LRU ordering. On a cache hit, the entry is moved to the front. On eviction, the tail entry is removed.

The cache key is a tuple of the positional arguments plus a sentinel-separated tuple of sorted keyword arguments. This means `f(1, 2)` and `f(a=1, b=2)` may produce different cache keys depending on the function signature. Python 3.8+ uses `functools._make_key` which handles this correctly for most cases.

Thread safety: `lru_cache` uses a lock internally. It is safe to call from multiple threads, but the cached function itself is not necessarily thread-safe.

</details>

## The Context Manager Protocol

A **context manager** is an object that defines `__enter__` and `__exit__` methods. The `with` statement uses this protocol to guarantee cleanup.

```python
with open('data.csv') as f:
    contents = f.read()
# f is closed here, even if an exception occurred
```

The protocol:

1. `__enter__(self)` — called on entry. Its return value is bound to the `as` variable.
2. `__exit__(self, exc_type, exc_val, exc_tb)` — called on exit (normal or exceptional).
   - If the block raised an exception: the three arguments contain the exception info.
   - If no exception: all three are `None`.
   - Return `True` to suppress the exception. Return `False` (or `None`) to let it propagate.

```python
class Timer:
    def __enter__(self):
        import time
        self.start = time.perf_counter()
        return self

    def __exit__(self, exc_type, exc_val, exc_tb):
        import time
        self.elapsed = time.perf_counter() - self.start
        print(f"Elapsed: {self.elapsed:.4f}s")
        return False   # do not suppress exceptions

with Timer() as t:
    sum(range(1_000_000))
# prints: Elapsed: 0.0234s (approximate)
```

<details>
<summary>Deep dive: Exception suppression</summary>

Returning `True` from `__exit__` suppresses the exception entirely. This is used by `contextlib.suppress`:

```python
from contextlib import suppress

with suppress(FileNotFoundError):
    os.remove('temp.txt')   # no error if file doesn't exist
```

Suppression is powerful but dangerous. Only suppress specific, expected exceptions. Suppressing `Exception` or `BaseException` hides bugs.

When `__exit__` returns `True`, execution continues with the first statement after the `with` block — the `except` clause of an enclosing `try` is not reached.

</details>

## contextlib Utilities

### contextlib.contextmanager

Avoids writing a full class for simple context managers. The function must yield exactly once — everything before `yield` is `__enter__`, everything after is `__exit__`.

```python
from contextlib import contextmanager

@contextmanager
def managed_resource(name):
    print(f"Acquiring {name}")
    resource = acquire(name)
    try:
        yield resource
    finally:
        print(f"Releasing {name}")
        release(resource)

with managed_resource("db") as r:
    use(r)
```

The `try/finally` around `yield` is essential. Without it, an exception in the `with` body prevents cleanup code after `yield` from running.

### contextlib.suppress

Selectively suppresses specified exceptions:

```python
from contextlib import suppress

with suppress(KeyError, IndexError):
    value = data['missing_key']   # suppressed
```

### contextlib.ExitStack

Manages a dynamic number of context managers. Useful when the number of resources is not known at coding time:

```python
from contextlib import ExitStack

with ExitStack() as stack:
    files = [stack.enter_context(open(f)) for f in filenames]
    # all files closed on exit, even if one raises
```

<details>
<summary>Deep dive: Reentrant vs. reusable context managers</summary>

A **reentrant** context manager can be used in nested `with` statements (e.g., `threading.RLock()`). A **reusable** context manager can be used in multiple `with` statements sequentially (e.g., `open()` cannot — the file is closed after the first `with`).

`contextlib.contextmanager`-based context managers are single-use: the generator is exhausted after one `with` block. Creating a reusable version requires a class-based context manager or a factory function that returns a new context manager each time.

</details>

## Interview Patterns

### Pattern: Timing decorator

```python
import functools, time

def timed(func):
    @functools.wraps(func)
    def wrapper(*args, **kwargs):
        start = time.perf_counter()
        result = func(*args, **kwargs)
        elapsed = time.perf_counter() - start
        print(f"{func.__name__} took {elapsed:.4f}s")
        return result
    return wrapper
```

### Pattern: Decorator with optional arguments

A decorator that works both as `@decorator` and `@decorator(arg)`:

```python
def decorator(func=None, *, debug=False):
    def actual_decorator(func):
        @functools.wraps(func)
        def wrapper(*args, **kwargs):
            if debug:
                print(f"Calling {func.__name__}")
            return func(*args, **kwargs)
        return wrapper
    if func is not None:
        return actual_decorator(func)
    return actual_decorator
```

### Pattern: Context manager for database transactions

```python
@contextmanager
def transaction(conn):
    try:
        yield conn
        conn.commit()
    except Exception:
        conn.rollback()
        raise
```

### Common interview questions

1. **"What is the difference between a decorator and a closure?"** A decorator is a design pattern (a callable that wraps another callable). A closure is the mechanism (a function that captures variables from its enclosing scope). Decorators typically use closures to implement wrapping.

2. **"Why use `functools.wraps`?"** Without it, decorated functions lose their `__name__`, `__doc__`, and other metadata. This breaks introspection, `help()`, debugging, and pickling.

3. **"When would you use a context manager vs. try/finally?"** They are semantically equivalent for cleanup. Context managers are preferred when the resource-management pattern is reusable: write the cleanup once in `__exit__`, use `with` everywhere. `try/finally` is fine for one-off cleanup.
