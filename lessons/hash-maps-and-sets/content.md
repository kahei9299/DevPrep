Hash maps (also called hash tables or dictionaries) and hash sets are among the most frequently tested data structures in technical interviews. They provide O(1) expected-time access (assuming a good hash function) and are the foundation for countless algorithmic patterns.

**Prerequisites:** Basic understanding of arrays and linked lists.

## What Are Hash Maps and Sets?

A **hash map** is a data structure that associates keys with values. Given a key, it can retrieve the corresponding value in O(1) average time. Common names across languages:

| Language | Hash Map | Hash Set |
|----------|----------|----------|
| Python | `dict` | `set` |
| C++ | `std::unordered_map` | `std::unordered_set` |
| Java | `HashMap` | `HashSet` |

A **hash set** is a hash map where only the keys matter (no associated values). It answers the question "is this element present?" in O(1) average time.

**When to reach for a hash map in interviews:**
- You need O(1) lookup by key (frequency counting, caching, deduplication).
- You need to associate related data (two-sum complement tracking, graph adjacency lists).
- You need to eliminate duplicates from a stream.

## How Hash Maps Work Internally

The core idea: convert a key into an array index using a **hash function**, then store the value at that index.

```
hash("alice") % 8 = 3   →  buckets[3] = ("alice", 42)
hash("bob")   % 8 = 7   →  buckets[7] = ("bob", 17)
```

The hash function must be:
- **Deterministic:** The same key always produces the same hash.
- **Uniform:** Keys should spread evenly across buckets to minimise collisions.

The **load factor** is `size / capacity`. When it exceeds a threshold (commonly 0.75), the map **resizes**: it allocates a larger bucket array and rehashes every entry. This keeps the average chain length short.

<details>
<summary>Deep dive: Rehashing and amortised cost</summary>

Resizing doubles the capacity and rehashes all n entries — an O(n) operation. But it happens infrequently: after n inserts into a table of capacity n, one resize costs O(n) work, amortised to O(1) per insert over the sequence.

Formally, if we start with capacity c and double on each resize, the total rehash work over n inserts is:

```
c + 2c + 4c + ... + n ≈ 2n
```

This geometric sum converges to 2n, confirming O(1) amortised insert cost.

Python's `dict` uses a load factor threshold of 2/3 and grows by 4× when small, 2× when large. C++'s `std::unordered_map` defaults to load factor 1.0. Java's `HashMap` uses 0.75.

</details>

## Operations and Complexity

| Operation | Expected | Worst case | Notes |
|-----------|----------|------------|-------|
| `get(key)` | O(1) expected | O(n) | Expected assumes uniform hashing; worst case: all keys in one bucket |
| `put(key, value)` | O(1) expected and amortised | O(n) | Expected from hashing, amortised from resizing — both contribute |
| `delete(key)` | O(1) expected | O(n) | Same chain-traversal cost as get |
| `contains(key)` | O(1) expected | O(n) | Hash set's primary operation |
| Iteration | O(n + m) | O(n + m) | n entries, m buckets |

**Common mistakes in interviews:**
- Forgetting that hash maps are **unordered** — iteration order is not insertion order (except Python 3.7+ `dict`).
- Assuming O(1) is guaranteed — worst case is O(n) with pathological hash collisions.
- Using mutable objects as keys (e.g., lists in Python) — the hash changes when the object changes, breaking lookup.

**Space complexity** is O(n) for n entries, plus O(m) for the bucket array where m ≥ n / load_factor.

## Collision Resolution Strategies

A **collision** occurs when two different keys hash to the same bucket index. Every hash map must handle collisions.

### Separate Chaining

Each bucket holds a linked list (or other collection) of entries. On collision, the new entry is appended to the list at that bucket.

```
bucket[3]: ("alice", 42) → ("charlie", 7) → null
```

**Pros:** Simple, works well at any load factor.
**Cons:** Pointer overhead, poor cache locality.

### Open Addressing

All entries are stored directly in the bucket array. On collision, the map probes subsequent slots until it finds an empty one.

- **Linear probing:** Try index+1, index+2, ... (cache-friendly but susceptible to clustering).
- **Quadratic probing:** Try index+1², index+2², ... (reduces clustering).
- **Double hashing:** Use a second hash function for the probe step.

```
bucket: [_, "alice", _, "bob", "charlie", _, _, _]
                                 ↑ probed here after collision
```

**Pros:** Better cache locality, no pointer overhead.
**Cons:** Performance degrades sharply as load factor approaches 1.0. Deletion is tricky (requires tombstones).

<details>
<summary>Deep dive: Robin Hood hashing and Swiss tables</summary>

**Robin Hood hashing** is an open-addressing variant that reduces probe-length variance. When inserting, if the new element has a longer probe distance than the existing element at the current slot, they swap — "robbing from the rich." This keeps maximum probe lengths short and makes lookups more predictable.

**Swiss tables** (used by Abseil and Rust's `HashMap`) store a metadata byte per slot containing a 7-bit hash fingerprint and 1 bit for empty/full. SIMD instructions check 16 slots in parallel, making probing extremely fast on modern hardware. Google's benchmarks show Swiss tables outperforming `std::unordered_map` by 2–3× for most workloads.

</details>

## Interview Patterns and Pitfalls

Hash maps appear in a large fraction of coding interview problems. Here are the most common patterns:

### Pattern 1: Frequency counting

Count occurrences, then query. Used in anagram detection, top-K elements, majority element.

```python
from collections import Counter
freq = Counter(words)
most_common = freq.most_common(1)[0]
```

### Pattern 2: Complement lookup (Two Sum pattern)

Store seen values; for each new value, check if its complement exists.

```python
def two_sum(nums, target):
    seen = {}
    for i, n in enumerate(nums):
        if target - n in seen:
            return [seen[target - n], i]
        seen[n] = i
```

### Pattern 3: Grouping by key

Group items that share a property. Used in group anagrams, group by category.

```python
from collections import defaultdict
groups = defaultdict(list)
for word in words:
    key = tuple(sorted(word))
    groups[key].append(word)
```

### Pattern 4: Sliding window with hash map

Track character/element frequencies in a window. Used in minimum window substring, longest substring without repeating characters.

### Common pitfalls

1. **Hash map vs. sorted map:** If you need ordered iteration or range queries, use a balanced BST (`TreeMap`, `std::map`), not a hash map.
2. **Custom hash functions:** In C++, using `unordered_map` with custom types requires defining `std::hash<T>` and `operator==`.
3. **Iterator invalidation:** In C++, erasing from `unordered_map` during iteration invalidates the erased iterator. Use `it = m.erase(it)`.
4. **Thread safety:** Standard hash maps are not thread-safe. Use `ConcurrentHashMap` (Java) or external synchronisation.
