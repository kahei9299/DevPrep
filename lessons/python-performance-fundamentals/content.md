Python is one of the most widely used languages in quantitative finance, data science, and backend development. Understanding how CPython — the reference implementation — executes code, manages memory, and handles concurrency is essential for writing performant Python and answering interview questions about language internals.

**Prerequisites:** Basic Python programming (variables, functions, loops, classes).

## CPython Execution Model

When CPython runs a `.py` file, it does not interpret the source text directly. Instead, it follows a two-stage process: **compilation** to bytecode, then **interpretation** of that bytecode.

1. **Parsing and compilation.** The source code is parsed into an AST (abstract syntax tree), then compiled into **bytecode** — a sequence of low-level instructions for the CPython virtual machine. This bytecode is cached in `.pyc` files under `__pycache__/`.

2. **The eval loop.** The bytecode is executed by `_PyEval_EvalFrameDefault` in `ceval.c` — a giant C switch statement that dispatches each bytecode instruction. Each function call creates a **frame object** that holds local variables, the operand stack, and a pointer to the current bytecode instruction.

```python
import dis
def add(a, b):
    return a + b

dis.dis(add)
# LOAD_FAST  0 (a)
# LOAD_FAST  1 (b)
# BINARY_ADD
# RETURN_VALUE
```

The `dis` module disassembles Python functions into bytecode. This is useful for understanding exactly what operations CPython performs.

<details>
<summary>Deep dive: Bytecode is an implementation detail</summary>

The bytecode format, instruction set, and `.pyc` layout are **CPython implementation details** — not part of the Python language specification. Other implementations (PyPy, Jython, GraalPython) use entirely different execution strategies. PyPy, for example, uses a tracing JIT compiler that generates machine code at runtime. Code that depends on specific bytecode instructions or `.pyc` formats is not portable across implementations.

The bytecode format changes between CPython versions. Python 3.11 introduced adaptive specialisation (PEP 659), where frequently-executed bytecode instructions are replaced with type-specialised variants at runtime. Python 3.12 made further changes to the bytecode instruction set.

</details>

## Reference Counting and Garbage Collection

CPython manages object lifetimes primarily through **reference counting**. Every Python object contains a reference count field (`ob_refcnt`). When a new reference to an object is created (assignment, passing to a function, appending to a list), the count increments. When a reference is destroyed (`del`, variable goes out of scope, container is cleared), the count decrements. When the count reaches zero, CPython immediately deallocates the object.

```python
import sys

a = [1, 2, 3]
print(sys.getrefcount(a))  # 2: 'a' + temporary argument to getrefcount
b = a
print(sys.getrefcount(a))  # 3: 'a' + 'b' + temporary argument
del b
print(sys.getrefcount(a))  # 2 again
```

Reference counting has a key limitation: it cannot detect **reference cycles** — objects that reference each other but are unreachable from the program. CPython supplements reference counting with a **cyclic garbage collector** (`gc` module) that periodically scans for and collects cycles.

```python
import gc
# Create a reference cycle
a = []
b = []
a.append(b)
b.append(a)
del a, b
# Reference counts are 1 (from the cycle), not 0
# The cyclic GC will eventually collect them
gc.collect()  # Force collection
```

<details>
<summary>Deep dive: Integer caching and string interning</summary>

CPython pre-allocates integer objects for the range **-5 to 256** (inclusive). Any time code uses an integer in this range, it gets the same pre-existing object rather than allocating a new one. This is a **CPython implementation detail**, not a language guarantee.

```python
a = 256
b = 256
print(a is b)  # True — cached object

# For 257, behavior depends on context:
# In a script (same code object), CPython may intern
# the constant, so 'is' may still be True.
# In separate REPL lines, it may be False.
```

Similarly, CPython interns certain strings (identifiers, string literals that look like identifiers) for performance. Never rely on `is` for value comparison — always use `==`.

The `is` operator checks **object identity** (same address in memory), not equality. Using `is` for value comparison is a common bug:

```python
# Wrong: relies on implementation-specific caching
if x is 0:  # SyntaxWarning in Python 3.8+
    ...
# Correct:
if x == 0:
    ...
```

</details>

## The Global Interpreter Lock

The **GIL** (Global Interpreter Lock) is a mutex in CPython that allows only one thread to execute Python bytecode at any given time. It exists because CPython's reference counting is not thread-safe: concurrent increments and decrements of `ob_refcnt` without synchronisation could corrupt the count, leading to memory leaks or use-after-free crashes.

**CPU-bound workloads:** The GIL means that multithreaded CPU-bound Python code runs on only one core. Adding threads does not speed up computation — it may even slow it down due to GIL contention and context-switching overhead.

**I/O-bound workloads:** CPython releases the GIL before blocking I/O operations (file reads, network calls, `time.sleep()`). While one thread waits for I/O, other threads can acquire the GIL and execute bytecode. Threading is effective for I/O-bound workloads.

**C extensions:** Code in C extensions (NumPy, pandas, scikit-learn) can release the GIL while performing computation that does not touch Python objects. This is why `numpy` array operations can run in parallel across threads even under the GIL.

```python
import threading, time

def cpu_work(n):
    total = 0
    for i in range(n):
        total += i * i
    return total

# Single-threaded
start = time.perf_counter()
cpu_work(10_000_000)
cpu_work(10_000_000)
single = time.perf_counter() - start

# Two threads — no faster due to GIL
t1 = threading.Thread(target=cpu_work, args=(10_000_000,))
t2 = threading.Thread(target=cpu_work, args=(10_000_000,))
start = time.perf_counter()
t1.start(); t2.start()
t1.join(); t2.join()
threaded = time.perf_counter() - start

# threaded >= single (no speedup, possibly slower)
```

<details>
<summary>Deep dive: GIL internals and the switch interval</summary>

Since Python 3.2, the GIL uses a timeout-based mechanism rather than counting bytecode instructions. The default switch interval is 5 milliseconds (`sys.getswitchinterval()`). After holding the GIL for this duration, the current thread signals that it is willing to release, and another waiting thread can acquire it.

The GIL is **not** a language feature — it is a CPython implementation detail. The Python language specification says nothing about the GIL. Alternative implementations handle concurrency differently: Jython uses Java's threading model (no GIL), and PyPy has a GIL but has explored Software Transactional Memory (STM) as an alternative.

</details>

## Free-Threaded CPython

**PEP 703** introduces an experimental **free-threaded** build of CPython (available from Python 3.13+) that removes the GIL entirely. This allows true multi-threaded parallelism for CPU-bound Python code.

Key mechanisms that replace the GIL:

- **Biased reference counting.** Each object has two reference count fields: a *local* count for the owning thread (updated without atomic operations, which is fast) and a *shared* count for other threads (updated with atomic operations). The common case — objects accessed only by their creator — incurs no atomic overhead.

- **Per-object locks.** Mutable built-in containers (`list`, `dict`, `set`) use per-object locks instead of relying on the GIL for thread safety. This allows threads to mutate different containers simultaneously.

- **Deferred reference counting.** Certain high-frequency objects (top-level module variables, interned strings) use deferred reference counting — their counts are not updated on every access, reducing contention.

- **Thread-safe memory allocator.** The `mimalloc` allocator replaces the default allocator, providing thread-safe, scalable allocation.

The free-threaded build is **experimental** as of Python 3.13. Many C extensions require updates to be thread-safe without the GIL. Performance of single-threaded code may be slightly lower (5-10%) due to the overhead of atomic operations and per-object locks.

<details>
<summary>Deep dive: Enabling free-threaded mode</summary>

Free-threaded CPython is a separate build variant, not a runtime flag. Install it with:

```bash
# Using pyenv (Python 3.13+)
PYTHON_CONFIGURE_OPTS="--disable-gil" pyenv install 3.13.0

# Or use the official installer with the free-threaded option
# The binary may be named python3.13t (the 't' suffix)
```

Check whether the GIL is disabled:

```python
import sys
print(sys._is_gil_enabled())  # False in free-threaded build
```

Libraries must declare GIL-free compatibility. The `Py_mod_gil` slot in extension modules indicates whether a module supports running without the GIL. Extensions that do not declare this will force the GIL to be re-enabled when imported.

</details>

## Profiling and Benchmarking

Profiling is the practice of measuring where a program spends its time (and memory). The correct tool depends on the granularity needed.

### `timeit` — Micro-benchmarking

The `timeit` module measures the execution time of small code snippets with high precision. It automatically handles warmup, repetition, and garbage collection suppression.

```python
import timeit

# Time a single expression
t = timeit.timeit('sum(range(1000))', number=10000)
print(f"{t:.4f} seconds for 10,000 iterations")

# Compare two approaches
t1 = timeit.timeit('"-".join(str(i) for i in range(100))', number=10000)
t2 = timeit.timeit('"-".join(map(str, range(100)))', number=10000)
# t2 is typically faster — map avoids generator overhead
```

From the command line: `python3 -m timeit -n 10000 'sum(range(1000))'`

### `cProfile` — Function-level profiling

`cProfile` instruments every function call and reports per-function timing.

```python
import cProfile
cProfile.run('my_function()', sort='cumulative')
```

Output columns: `ncalls` (call count), `tottime` (time in function excluding sub-calls), `cumtime` (cumulative time including sub-calls). Sort by `cumtime` to find the highest-level bottlenecks first.

### `line_profiler` — Line-level profiling

For pinpointing the exact line, `line_profiler` (third-party) decorates functions and reports per-line timing. This is especially useful for tight loops and vectorised code where function-level profiling is too coarse.

<details>
<summary>Deep dive: Benchmarking pitfalls</summary>

- **Warmup:** The first execution is slower due to imports, JIT compilation (if using PyPy), and cold caches. `timeit` handles this by running the setup once before timing.
- **GC interference:** `timeit` disables garbage collection during timing by default. For benchmarks where GC is relevant, pass `gc.enable` in the setup.
- **Peephole optimisation:** CPython's compiler optimises constant expressions at compile time. `timeit('2 + 3')` measures almost nothing because the result is precomputed.
- **Wall time vs CPU time:** `time.perf_counter()` measures wall-clock time (includes I/O waits). `time.process_time()` measures CPU time only.

</details>

## Interview Patterns

Common interview questions about Python performance fall into several categories.

### "Why is Python slow?"

Python is not inherently slow — CPython is slow for CPU-bound numeric code because of dynamic dispatch (every operation requires type checks), reference counting overhead, and the GIL. For I/O-bound code, Python's performance is usually adequate. For numeric work, calling into C extensions (NumPy, pandas) or using alternative runtimes (PyPy) closes the gap.

### "How would you speed up this Python code?"

A systematic approach:
1. **Profile first** — never guess where the bottleneck is.
2. **Algorithmic improvements** — better data structures, fewer passes, smarter caching.
3. **Use built-in operations** — `sum()`, list comprehensions, and `str.join()` are implemented in C and much faster than Python loops.
4. **Vectorise with NumPy** — replace element-wise Python loops with array operations.
5. **Parallelise** — `multiprocessing` for CPU-bound, `threading` or `asyncio` for I/O-bound.
6. **C extensions** — Cython, pybind11, or ctypes for the innermost hot loop.

### "What is the GIL and how do you work around it?"

This is one of the most frequently asked Python interview questions. The answer should cover: what the GIL is, why it exists (reference counting thread safety), its impact on CPU-bound vs I/O-bound code, and workarounds (multiprocessing, C extensions that release the GIL, free-threaded CPython). Mentioning PEP 703 and free-threaded CPython demonstrates current knowledge.
