Python's built-in data structures — list, dict, set, tuple, and collections.deque — are the workhorses of almost every Python program. Understanding their internal implementations reveals why certain operations are fast and others are not, which is essential for writing performant code and answering interview questions about algorithmic complexity.

**Prerequisites:** Basic Python syntax, familiarity with time complexity notation (Big-O).

## list: Dynamic Arrays

A Python `list` is implemented as a **dynamic array** — a contiguous block of pointers to Python objects, backed by a C array that is over-allocated to allow amortised O(1) appends.

**Core operations and complexity:**

| Operation | Average | Worst | Notes |
|-----------|---------|-------|-------|
| `a[i]` | O(1) | O(1) | Direct pointer arithmetic |
| `a.append(x)` | O(1)* | O(n) | *Amortised; O(n) when reallocation triggers |
| `a.insert(0, x)` | O(n) | O(n) | Must shift all elements right |
| `a.pop()` | O(1) | O(1) | Remove from end |
| `a.pop(0)` | O(n) | O(n) | Must shift all elements left |
| `a[i] = x` | O(1) | O(1) | Direct pointer replacement |
| `x in a` | O(n) | O(n) | Linear scan |

The list stores an array of `PyObject*` pointers, not the objects themselves. This means every element access involves a pointer dereference (less cache-friendly than a C array of values, but necessary for Python's object model).

<details>
<summary>Deep dive: Over-allocation growth formula</summary>

When a list runs out of capacity, CPython allocates a new, larger array and copies all pointers. The growth formula (CPython 3.11+) is approximately:

```
new_capacity = old_capacity + (old_capacity >> 3) + 6
```

This gives roughly 12.5% growth plus a small constant. The progression for successive capacities starting from 0 is: 0, 4, 8, 16, 24, 32, 40, 52, 64, 76, ...

This is more conservative than the classic 2x doubling (used by Java's ArrayList). The trade-off: slightly more frequent reallocations, but less wasted memory. Both strategies achieve amortised O(1) append.

The amortised analysis: if we start with capacity c and grow by factor (1 + f), the total copy work over n appends is bounded by n / f. With f = 0.125, that is 8n — still O(n) total, O(1) per append.

```python
import sys
sizes = []
a = []
for i in range(50):
    a.append(i)
    sizes.append(sys.getsizeof(a))
# sizes shows step-wise growth, not linear
```

</details>

## dict: Hash Tables

Python's `dict` is a hash table with **open addressing** (not separate chaining). Since **Python 3.7**, dict preserves **insertion order as a language specification guarantee** — this is not merely a CPython implementation detail.

**Core operations and complexity:**

| Operation | Average | Worst | Notes |
|-----------|---------|-------|-------|
| `d[key]` | O(1) | O(n) | Hash collision worst case |
| `d[key] = val` | O(1)* | O(n) | *Amortised; O(n) on resize |
| `del d[key]` | O(1) | O(n) | Marks slot as dummy |
| `key in d` | O(1) | O(n) | Same as lookup |
| Iteration | O(n) | O(n) | Over the dense entries array |

**Hashability requirements:** A dict key must be **hashable**: it must implement `__hash__()` and `__eq__()`, and two objects that compare equal must have the same hash. All immutable built-in types (int, float, str, bytes, tuple of hashables, frozenset) are hashable. Mutable types (list, set, dict, bytearray) are not.

Updating an existing key changes its value but preserves its position in the iteration order.

<details>
<summary>Deep dive: CPython's compact dict implementation</summary>

Before CPython 3.6, dicts used a traditional hash table: a single sparse array where each slot held (hash, key, value) or was empty. This wasted memory — at load factor 2/3, one-third of the full-sized triples were empty.

The compact dict (introduced in CPython 3.6, language guarantee in 3.7) splits the table into two arrays:

1. **Sparse index array:** Small integers (1, 2, or 4 bytes each) mapping hash positions to indices in the entries array. Contains -1 for empty slots.
2. **Dense entries array:** Stores (hash, key, value) triples contiguously in insertion order. No gaps.

```
Index array (sparse):  [_, 0, _, 2, 1, _, _, _]
Entries array (dense):  [(hash_a, 'a', 1), (hash_b, 'b', 2), (hash_c, 'c', 3)]
```

Benefits:
- **Memory savings:** Empty slots in the sparse array cost 1-4 bytes each instead of 24 bytes (a full triple).
- **Insertion order:** Entries are appended to the dense array, naturally preserving order.
- **Faster iteration:** Dense array has no gaps to skip over.

The load factor is 2/3: when the number of entries exceeds 2/3 of the index array size, the table resizes (typically doubling the index array).

</details>

## set and frozenset

A `set` is essentially a dict without values — it uses the same open-addressing hash table to store unique hashable elements. A `frozenset` is the immutable counterpart: it is hashable and can be used as a dict key or placed inside another set.

**Core operations and complexity:**

| Operation | Average | Worst | Notes |
|-----------|---------|-------|-------|
| `x in s` | O(1) | O(n) | Hash lookup |
| `s.add(x)` | O(1)* | O(n) | *Amortised |
| `s.remove(x)` | O(1) | O(n) | Raises KeyError if absent |
| `s.discard(x)` | O(1) | O(n) | No error if absent |
| `s \| t` (union) | O(len(s) + len(t)) | — | New set |
| `s & t` (intersection) | O(min(len(s), len(t))) | — | Iterates shorter set |
| `s - t` (difference) | O(len(s)) | — | Check each element of s |
| `s ^ t` (symmetric diff) | O(len(s) + len(t)) | — | Elements in one but not both |

**Interview note:** Set operations are commonly used in problems involving duplicates, membership testing, and finding common elements. The O(1) average membership test makes set the go-to for "have I seen this before?" checks.

<details>
<summary>Deep dive: frozenset and hashable containers</summary>

A `frozenset` can be hashed (and thus used as a dict key) because it is immutable. Its hash is computed from the XOR of the hashes of its elements, with a mixing step to reduce collisions. This is computed once and cached.

```python
# frozenset as a dict key — useful for grouping by sets of properties
cache = {}
key = frozenset(['feature_a', 'feature_b'])
cache[key] = compute_result(key)
```

Note: `set` cannot be hashed because adding or removing an element would change the hash, violating the invariant that hash values must not change while an object is used as a dict key.

</details>

## tuple: Immutable Sequences

A `tuple` is an immutable sequence of Python object pointers stored in a contiguous C array. Because tuples cannot change after creation, Python can apply several optimisations.

**Key properties:**
- **Immutable references:** The tuple's pointer slots cannot be reassigned after creation. However, if a slot points to a mutable object (like a list), that object can still be mutated. The tuple's immutability means its *references* are fixed, not the referenced objects.
- **Memory:** Tuples use slightly less memory than lists because they do not need over-allocation or a size-tracking field for growth.
- **Hashing:** A tuple is hashable only if all its elements are hashable. `(1, 'a')` is hashable; `(1, [2, 3])` is not.

```python
t = ([1, 2], 'hello')
t[0].append(3)        # OK — mutates the list inside the tuple
# t[0] = [1, 2, 3]   # TypeError — cannot reassign tuple slot
```

<details>
<summary>Deep dive: Tuple caching in CPython</summary>

CPython caches small tuples as an implementation detail (not a language guarantee):

- **The empty tuple** `()` is a singleton — every use of `()` returns the same object.
- **Small tuples** (length 1-20 in some CPython versions) may be cached in a free list, so creating and discarding small tuples avoids repeated memory allocation.

This is similar to CPython's small integer cache (-5 to 256) and string interning — an optimisation that should never be relied upon for correctness.

```python
a = ()
b = ()
print(a is b)  # True — singleton empty tuple (CPython implementation detail)
```

</details>

## collections.deque

`collections.deque` (double-ended queue) is implemented as a **doubly-linked list of fixed-size blocks** (each block holds 64 items in CPython). This gives O(1) append and pop at both ends without the O(n) shifting that lists require.

**Core operations and complexity:**

| Operation | Average | Worst | Notes |
|-----------|---------|-------|-------|
| `d.append(x)` | O(1) | O(1) | Add to right end |
| `d.appendleft(x)` | O(1) | O(1) | Add to left end |
| `d.pop()` | O(1) | O(1) | Remove from right |
| `d.popleft()` | O(1) | O(1) | Remove from left |
| `d[i]` | O(n) | O(n) | Must traverse block pointers |
| `d.rotate(k)` | O(k) | O(k) | Circular rotation |
| `len(d)` | O(1) | O(1) | Stored counter |

**The maxlen parameter:** `deque(maxlen=N)` creates a bounded deque that automatically discards items from the opposite end when full. This is ideal for sliding windows:

```python
from collections import deque
window = deque(maxlen=5)
for tick in data_stream:
    window.append(tick)  # oldest tick auto-evicted when len > 5
    avg = sum(window) / len(window)
```

**Trade-off vs list:** deque has O(1) operations at both ends but O(n) random access. list has O(1) random access but O(n) operations at the left end. Choose based on your access pattern.

<details>
<summary>Deep dive: Block-based implementation</summary>

A deque is not a simple doubly-linked list of individual nodes — that would waste memory on per-node pointers. Instead, it uses a doubly-linked list of **blocks**, each containing a fixed-size array (64 `PyObject*` slots in CPython).

```
[block_0: 64 items] <-> [block_1: 64 items] <-> [block_2: 64 items]
 ^leftindex                                        ^rightindex
```

- `append` fills the rightmost block; when full, allocates a new block.
- `popleft` advances the left index; when a block is empty, frees it.
- Random access `d[i]` must compute which block contains index i and then index within that block: `block_num = (leftindex + i) / 64`, `offset = (leftindex + i) % 64`. This requires traversing the linked list to reach the target block — hence O(n).

This design balances memory efficiency (amortised across 64-element blocks) with O(1) end operations.

</details>

## Choosing the Right Data Structure

The right data structure depends on what operations dominate your workload:

| Need | Best choice | Why |
|------|-------------|-----|
| Random access by index | `list` | O(1) indexing via contiguous array |
| FIFO queue | `deque` | O(1) append + popleft |
| LIFO stack | `list` | O(1) append + pop |
| Membership testing | `set` | O(1) average lookup |
| Key-value lookup | `dict` | O(1) average lookup, insertion-ordered |
| Immutable record | `tuple` or `namedtuple` | Hashable, lower memory |
| Ordered key-value with move-to-end | `OrderedDict` | Has `move_to_end()`, equality ignores order |
| Default values for missing keys | `defaultdict` | Avoids `setdefault` / `get` boilerplate |
| Counting | `Counter` | Subclass of dict with counting methods |
| Sliding window of fixed size | `deque(maxlen=N)` | Auto-eviction, O(1) append |

**Common interview mistake:** Using `list.pop(0)` or `list.insert(0, x)` as a queue — these are O(n). Always use `collections.deque` for queue operations.

**dict vs OrderedDict (Python 3.7+):** Regular `dict` preserves insertion order, so `OrderedDict` is rarely needed. The remaining differences: `OrderedDict` has `move_to_end()` and `popitem(last=False)`, and two OrderedDicts are equal only if their order matches (regular dicts ignore order in equality).

<details>
<summary>Deep dive: Memory comparison</summary>

Approximate memory per container for 1000 integer elements (CPython 3.11, 64-bit):

```python
import sys
from collections import deque

n = 1000
lst = list(range(n))
tpl = tuple(range(n))
st = set(range(n))
dct = {i: i for i in range(n)}
dq = deque(range(n))

for name, obj in [('list', lst), ('tuple', tpl), ('set', st), ('dict', dct), ('deque', dq)]:
    print(f'{name:>6}: {sys.getsizeof(obj):>6} bytes')
```

Typical output (object headers only, not counting the int objects themselves):
- `tuple` is smallest — no over-allocation overhead.
- `list` is slightly larger — includes over-allocated spare capacity.
- `set` and `dict` are larger — hash table overhead (sparse index arrays, stored hashes).
- `deque` falls between list and dict — block pointer overhead but no hash storage.

The int objects themselves (28 bytes each for small ints) dominate the total memory for all containers.

</details>
