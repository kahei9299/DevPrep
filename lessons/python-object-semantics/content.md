Python's object model is the foundation of how the language works. Every value — integers, strings, functions, classes, even `None` — is an object with an identity, a type, and a value. Understanding this model is essential for predicting behaviour around mutability, equality, copying, and hashing.

**Prerequisites:** Basic Python syntax, familiarity with built-in types (list, dict, tuple, str, int).

## The Python Object Model

Every Python object has three properties:

- **Identity** — a unique integer for the object's lifetime, returned by `id()`. In CPython, this is the memory address.
- **Type** — the object's class, returned by `type()`. Determines what operations the object supports.
- **Value** — the data the object holds. Some objects allow their value to change (mutable); others do not (immutable).

Names in Python are references (labels) bound to objects, not containers that hold values:

```python
a = [1, 2, 3]
b = a           # b is another name for the SAME list object
b.append(4)
print(a)        # [1, 2, 3, 4] — a and b refer to the same object
```

Assignment never copies data. It binds a name to an existing object. The `=` operator does not mean "equals" — it means "make this name refer to this object."

<details>
<summary>Deep dive: PyObject and reference layout</summary>

In CPython, every object is a C struct beginning with a reference count and a pointer to its type object (`PyObject *ob_type`). Variable-size objects (lists, tuples) add an `ob_size` field. This uniform header is why `id()`, `type()`, and `sys.getrefcount()` work on any object — they read fields at fixed offsets.

```
PyObject:
  Py_ssize_t ob_refcnt;    // reference count
  PyTypeObject *ob_type;    // pointer to type
```

The `id()` function returns `ob_refcnt`'s address (the start of the struct), which is why CPython's `id()` returns a memory address. Other implementations (PyPy, Jython) may use different identity schemes.

</details>

## Mutability and Immutability

An object is **mutable** if its value can change after creation. An object is **immutable** if its value cannot change.

| Immutable | Mutable |
|-----------|---------|
| `int`, `float`, `bool` | `list` |
| `str`, `bytes` | `dict` |
| `tuple`, `frozenset` | `set`, `bytearray` |

**Tuples containing mutable objects** are a critical subtlety. The tuple itself is immutable — its sequence of references is fixed. But if a reference points to a mutable object, that object can still be mutated:

```python
t = ([1, 2], [3, 4])
t[0].append(5)       # OK — mutates the list, not the tuple
print(t)             # ([1, 2, 5], [3, 4])
t[0] = [9, 9]        # TypeError — cannot reassign tuple elements
```

This means a tuple of lists is **unhashable**: `hash(t)` raises `TypeError` because the hash would depend on mutable contents. Only tuples whose elements are all hashable (recursively) are themselves hashable.

The augmented assignment `+=` on a tuple element creates a confusing situation:

```python
t = ([1, 2],)
t[0] += [3]   # Raises TypeError, BUT the list IS modified!
print(t)      # ([1, 2, 3],)
```

This happens because `+=` on a list calls `list.extend()` (mutating in place) **and then** tries to assign the result back to `t[0]`, which fails. The mutation happens before the assignment error.

<details>
<summary>Deep dive: Why immutable types exist</summary>

Immutability enables several optimizations and guarantees:

1. **Hashability** — immutable objects can be dict keys and set members because their hash never changes.
2. **Thread safety** — immutable objects need no locks for concurrent reads.
3. **Interning** — the runtime can share identical immutable objects (string interning, small integer cache).
4. **Copy avoidance** — operations on immutable objects can return the same object instead of copying.

Python does not enforce deep immutability. A `frozenset` cannot contain mutable elements (they must be hashable), but a `tuple` can contain anything — the type system does not prevent it.

</details>

## Identity, Equality, and Hashing

Python has two distinct comparison mechanisms:

- `is` — **identity** comparison. True if two names refer to the exact same object (`id(a) == id(b)`).
- `==` — **equality** comparison. True if two objects have the same value (as defined by `__eq__`).

```python
a = [1, 2, 3]
b = [1, 2, 3]
print(a == b)   # True — same value
print(a is b)   # False — different objects
```

**Use `is` only for singletons** (`None`, `True`, `False`). Never use `is` to compare numbers, strings, or other values.

**CPython implementation details (not language guarantees):**

- **Integer caching:** CPython caches integers from -5 to 256. Within this range, `a = 100; b = 100; a is b` is `True`. Outside this range, it may be `False`. This is an optimization, not a contract.
- **String interning:** CPython interns string literals that look like identifiers (alphanumeric, underscores). `"hello" is "hello"` may be `True`, but `"hello world" is "hello world"` behaviour varies. Never rely on this.

### The hash/equality contract

For objects used as dict keys or set members:

1. **If `a == b`, then `hash(a) == hash(b)`** — equal objects must have equal hashes.
2. The reverse is not required — hash collisions are normal.
3. **An object's hash must not change while it is in a dict/set.** This is why mutable objects should not define `__hash__`.

In Python 3, defining `__eq__` without `__hash__` automatically sets `__hash__ = None`, making instances unhashable. This is a safety mechanism.

```python
class Point:
    def __init__(self, x, y):
        self.x = x
        self.y = y

    def __eq__(self, other):
        return isinstance(other, Point) and self.x == other.x and self.y == other.y

    def __hash__(self):
        return hash((self.x, self.y))
```

<details>
<summary>Deep dive: How CPython implements dict lookup</summary>

When looking up `d[key]`, CPython:

1. Computes `hash(key)`.
2. Uses the hash to find a slot in the internal hash table.
3. Compares the stored key with `key` using `==` (after a fast `is` check for identity).
4. If the slot is empty or the keys do not match, probes further slots.

This is why both `__hash__` and `__eq__` matter: the hash finds the neighbourhood, and `__eq__` confirms the match. If two equal objects had different hashes, the lookup would search the wrong neighbourhood and miss the entry.

</details>

## Shallow and Deep Copying

Python provides three levels of "copying":

1. **Assignment** (`b = a`) — no copy. Both names refer to the same object.
2. **Shallow copy** (`copy.copy(a)`, `a[:]`, `list(a)`) — creates a new container, but its elements are shared references.
3. **Deep copy** (`copy.deepcopy(a)`) — recursively copies all nested objects.

```python
import copy

original = [[1, 2], [3, 4]]
shallow = copy.copy(original)
deep = copy.deepcopy(original)

original[0].append(5)
print(shallow)  # [[1, 2, 5], [3, 4]] — inner list is shared
print(deep)     # [[1, 2], [3, 4]]    — fully independent
```

| Operation | New outer container? | New inner objects? |
|-----------|--------------------|--------------------|
| Assignment | No | No |
| Shallow copy | Yes | No |
| Deep copy | Yes | Yes |

Shallow copy is sufficient for flat structures (lists of ints, strings). Deep copy is needed when the structure contains nested mutable objects that must be independent.

<details>
<summary>Deep dive: Custom copy behaviour</summary>

Classes can customize copying by implementing `__copy__` and `__deepcopy__`:

```python
class Config:
    def __init__(self, settings, cache):
        self.settings = settings  # dict
        self.cache = cache        # large shared resource

    def __copy__(self):
        # Shallow copy settings, share cache
        return Config(self.settings.copy(), self.cache)

    def __deepcopy__(self, memo):
        # Deep copy settings, still share cache
        import copy
        return Config(copy.deepcopy(self.settings, memo), self.cache)
```

The `memo` dict in `__deepcopy__` tracks already-copied objects to handle circular references.

</details>

## Common Pitfalls

### Mutable default arguments

Default argument values are evaluated once when the function is **defined**, not on each call. A mutable default is shared across all calls:

```python
def add_item(item, lst=[]):
    lst.append(item)
    return lst

add_item(1)  # [1]
add_item(2)  # [1, 2] — same list!
add_item(3)  # [1, 2, 3]
```

The fix uses `None` as a sentinel:

```python
def add_item(item, lst=None):
    if lst is None:
        lst = []
    lst.append(item)
    return lst
```

### Accidental aliasing

Passing a mutable object to a function creates an alias, not a copy:

```python
def process(data):
    data.sort()      # Sorts the ORIGINAL list
    return data[:5]

original = [3, 1, 4, 1, 5, 9, 2, 6]
top5 = process(original)
print(original)  # [1, 1, 2, 3, 4, 5, 6, 9] — sorted in place!
```

If the function should not modify the caller's data, copy first: `data = sorted(data)` (returns a new list) or `data = data.copy()`.

### String concatenation in a loop

Strings are immutable, so each `+=` creates a new string object and copies all previous characters:

```python
# O(n^2) — creates n intermediate string objects
result = ""
for s in many_strings:
    result += s

# O(n) — joins once at the end
result = "".join(many_strings)
```

<details>
<summary>Deep dive: CPython's string concatenation optimization</summary>

CPython has a special optimization for `s += other` when `s` has a reference count of 1: it resizes the string in place rather than creating a new object. This makes the naive loop appear fast in microbenchmarks, but the optimization is not guaranteed — any additional reference to `s` (e.g., passing it to a function, adding to a list) disables it. Always use `"".join()` for correctness and portability.

</details>

## Interview Patterns

### Pattern 1: Explain `is` vs `==`

A classic interview question. Key points:
- `is` checks identity (same object in memory)
- `==` checks equality (same value)
- Use `is` only for `None`, `True`, `False`
- Integer caching and string interning are CPython implementation details

### Pattern 2: Mutable default argument

Interviewers test whether candidates know that default arguments are evaluated at definition time. The fix (`None` sentinel) is expected knowledge.

### Pattern 3: Shallow vs deep copy

Given a nested structure, explain what breaks with shallow copy and when deep copy is needed. Know that `[:]` slicing and `list()` are shallow copies.

### Pattern 4: Hashability requirements

When asked to design a class that works as a dict key:
- Implement both `__eq__` and `__hash__`
- Ensure the hash/equality contract holds
- Treat the object as immutable after creation (or at least after insertion into a dict/set)

### Pattern 5: Tuple immutability nuance

A common trick question: "Can you modify a tuple?" The answer is no (references are fixed), but you can mutate the objects those references point to if they are mutable. This makes tuples containing lists unhashable.
