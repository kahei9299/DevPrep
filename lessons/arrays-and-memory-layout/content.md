Arrays are the most fundamental data structure in computer science. Their contiguous memory layout gives them unique performance characteristics that every other data structure is measured against.

**Prerequisites:** None. This lesson assumes familiarity with basic programming constructs (variables, loops).

## What Are Arrays?

An **array** is a fixed-size, contiguous block of memory that stores elements of the same type. Given the base address and element size, any element can be accessed in O(1) time via simple arithmetic:

```
address(arr[i]) = base_address + i × element_size
```

This property — constant-time random access — is what makes arrays fundamental. No other data structure achieves O(1) access by position without trading off elsewhere.

| Language | Fixed-size array | Dynamic array |
|----------|-----------------|---------------|
| C/C++ | `int arr[10]` | `std::vector<int>` |
| Java | `int[] arr = new int[10]` | `ArrayList<Integer>` |
| Python | — | `list` (all Python lists are dynamic) |

**Fixed-size arrays** have their size determined at creation and cannot grow. **Dynamic arrays** (covered in a later section) wrap a fixed-size array and automatically resize when full.

<details>
<summary>Deep dive: Array memory allocation</summary>

In C/C++, stack-allocated arrays (`int arr[10]`) live in the function's stack frame and are freed automatically when the function returns. Heap-allocated arrays (`new int[10]`) persist until explicitly freed.

In Java, all arrays are heap-allocated objects. The JVM manages deallocation via garbage collection. Even `int[]` is an object — it has a length field and a class pointer alongside the data.

Python's `list` is a dynamic array of **pointers** to Python objects. Each element in a Python list is a reference (8 bytes on 64-bit), and the objects themselves live elsewhere on the heap. This indirection means Python lists trade cache locality for flexibility (heterogeneous element types).

</details>

## Memory Layout and Cache Performance

The defining physical property of an array is **contiguous storage**: elements sit next to each other in memory with no gaps (beyond alignment padding in struct arrays).

This layout has profound performance implications due to how modern CPUs access memory:

1. **Cache lines.** The CPU does not fetch individual bytes from RAM. It loads **cache lines** — typically 64 bytes at a time. When you access `arr[0]`, the hardware also loads nearby elements into cache for free. For 4-byte `int32` values, one 64-byte cache line holds 16 elements; for 8-byte `int64` or pointer types, it holds 8. (Python `int` objects are heap-allocated and much larger — a Python list of ints does not benefit from this packing.)

2. **Spatial locality.** Sequential array traversal exploits spatial locality: each cache line fetch services multiple subsequent accesses. The CPU's hardware prefetcher detects the sequential pattern and loads upcoming cache lines before they are needed.

3. **Predictable access patterns.** Branch prediction and out-of-order execution work best when memory accesses follow predictable patterns. Array traversal is the most predictable pattern possible.

```cpp
// Fast: sequential access, one cache miss per 16 elements (64B line / 4B int)
int sum = 0;
for (int i = 0; i < n; i++) sum += arr[i];

// Slow: random access, approximately one cache miss per element
int sum = 0;
for (int i = 0; i < n; i++) sum += arr[rand() % n];
```

<details>
<summary>Deep dive: Cache hierarchy and stride patterns</summary>

Modern CPUs have a multi-level cache hierarchy:

| Level | Size (typical) | Latency |
|-------|---------------|---------|
| L1 | 32–64 KB | ~1 ns (4 cycles) |
| L2 | 256 KB – 1 MB | ~4 ns |
| L3 | 4–32 MB | ~10 ns |
| Main memory (DRAM) | GBs | ~60–100 ns |

**Stride patterns** affect cache utilisation. Accessing every kth element ("stride-k") reduces the fraction of each cache line that is actually used. For 4-byte integers in 64-byte cache lines:

- Stride 1: 16/16 = 100% utilisation per cache line.
- Stride 4: 4/16 = 25% utilisation.
- Stride 16: 1/16 = 6.25% — each cache line contributes one useful element.

This is why iterating a 2D array row-by-row (stride 1) is dramatically faster than column-by-column (stride = row length) in row-major languages like C, C++, and Python's NumPy.

</details>

## Common Operations and Complexity

| Operation | Time | Notes |
|-----------|------|-------|
| Access by index `arr[i]` | O(1) | Direct address computation |
| Search (unsorted) | O(n) | Must scan every element |
| Search (sorted) | O(log n) | Binary search |
| Insert at end (fixed-size) | O(1) | If space available |
| Insert at position k | O(n) | Must shift n−k elements right |
| Delete at position k | O(n) | Must shift n−k−1 elements left |
| Append (dynamic array) | O(1) amortized | Occasional O(n) resize |

**Key insight for interviews:** Insertion and deletion in the middle of an array are O(n) because elements must be shifted to maintain contiguity. This is the fundamental trade-off: arrays sacrifice fast insertion/deletion for fast random access. Linked lists make the opposite trade-off.

**Binary search** requires a sorted array and halves the search space each step:

```python
def binary_search(arr, target):
    lo, hi = 0, len(arr)
    while lo < hi:
        mid = lo + (hi - lo) // 2
        if arr[mid] == target:
            return mid
        elif arr[mid] < target:
            lo = mid + 1
        else:
            hi = mid
    return -1
```

<details>
<summary>Deep dive: Why O(n) insert matters less than you think</summary>

In practice, the constant factor matters. Shifting elements in a contiguous array is a `memcpy`-like operation that benefits from cache prefetching, SIMD instructions, and memory-level parallelism. Inserting into a linked list is O(1) at a known node, but reaching that node is O(n), and each pointer traversal is a potential cache miss.

For small to medium collections (thousands of elements), array insertion often outperforms linked list insertion in wall-clock time despite worse asymptotic complexity. Benchmarking on your target hardware is essential for performance-critical code.

</details>

## Dynamic Arrays and Resizing

A **dynamic array** wraps a fixed-size array and automatically allocates a larger backing array when the current one fills up.

**Resize strategy:** Most implementations double the capacity (growth factor of 2). When the array of size n is full:
1. Allocate a new array of size 2n.
2. Copy all n elements to the new array.
3. Free the old array.
4. Insert the new element.

**Amortized O(1) append.** The copy step is O(n), but it happens only after n appends since the last resize. The total copy work over n appends is bounded by a geometric series:

```
1 + 2 + 4 + 8 + ... + n ≤ 2n
```

Divided by n appends, the amortized cost per append is O(1).

| Implementation | Growth factor | Initial capacity |
|---------------|--------------|-----------------|
| Python `list` | ~1.125 (CPython implementation detail, not language-specified) | 0 |
| C++ `std::vector` | 2 (GCC/Clang) or 1.5 (MSVC) | 0 |
| Java `ArrayList` | 1.5 | 10 |

```python
# Python list growth in action
import sys
sizes = []
prev = 0
for i in range(20):
    lst = list(range(i))
    s = sys.getsizeof(lst)
    if s != prev:
        sizes.append((i, s))
        prev = s
# Sizes jump at specific thresholds — not every append triggers reallocation
```

<details>
<summary>Deep dive: Growth factor trade-offs</summary>

A growth factor of 2 wastes up to 50% of allocated memory (worst case: n+1 elements in a 2n-capacity array). A factor of 1.5 reduces peak waste to 33% but requires more frequent resizing. Python uses a formula that grows by roughly 12.5%, prioritising memory efficiency over resize frequency.

A factor less than the golden ratio φ ≈ 1.618 has an interesting property: the new allocation can reuse the memory freed by previous allocations (because the sum of all prior allocations exceeds the new size). This is why MSVC and Facebook's `folly::fbvector` use 1.5.

**Shrinking:** Most implementations do not automatically shrink. Calling `vector::shrink_to_fit()` (C++) or reassigning a list slice (`lst[:] = lst[:n]` in Python) can reclaim excess capacity.

</details>

## Strings as Arrays

In most languages, strings are sequences of characters stored contiguously — essentially character arrays with additional semantics.

**Immutability** is the critical difference:

| Language | String type | Mutable? | Consequence |
|----------|-----------|----------|-------------|
| Python | `str` | No | Concatenation creates a new string |
| Java | `String` | No | Use `StringBuilder` for repeated mutation |
| C++ | `std::string` | Yes | In-place modification is efficient |
| C | `char[]` / `char*` | Yes | Manual memory management required |

**Why immutability matters for performance:** In Python and Java, each string concatenation allocates a new string and copies all characters. Building a string of n characters by repeated concatenation is O(n²) in the general case. CPython has an optimization that makes single-reference `+=` amortized O(n) in practice, but this is an implementation detail not guaranteed by the language spec — other Python implementations (PyPy, Jython) may not do this. Use `''.join(parts)` in Python or `StringBuilder` in Java for portable O(n) string building.

```python
# O(n²) — each + creates a new string
result = ""
for word in words:
    result += word + " "

# O(n) — join pre-computes total length, allocates once
result = " ".join(words)
```

**Common string-as-array patterns in interviews:**
- Reverse a string in-place (C/C++ only — immutable strings require creating a new one).
- Check if a string is a palindrome using two pointers.
- Compare characters at corresponding positions (anagram checking via frequency counting).

## Interview Patterns

Arrays appear in the majority of coding interview problems. The core patterns:

### Pattern 1: Two pointers

Use two indices moving toward each other (or in the same direction) to solve problems in O(n) time without extra space.

```python
def is_palindrome(s):
    left, right = 0, len(s) - 1
    while left < right:
        if s[left] != s[right]:
            return False
        left += 1
        right -= 1
    return True
```

**Use when:** comparing elements from both ends, partitioning, removing duplicates from sorted arrays.

### Pattern 2: Sliding window

Maintain a window of elements and slide it across the array, updating the window state incrementally.

```python
def max_sum_subarray(arr, k):
    window = sum(arr[:k])
    best = window
    for i in range(k, len(arr)):
        window += arr[i] - arr[i - k]
        best = max(best, window)
    return best
```

**Use when:** finding subarrays/substrings with specific properties (max sum of length k, longest substring without repeating characters, minimum window containing all target characters).

### Pattern 3: In-place modification

Modify the array without allocating additional space. Common in problems that say "do it in-place" or "use O(1) extra space."

```python
def move_zeroes(nums):
    write = 0
    for read in range(len(nums)):
        if nums[read] != 0:
            nums[write] = nums[read]
            write += 1
    for i in range(write, len(nums)):
        nums[i] = 0
```

### Pattern 4: Prefix sums

Pre-compute cumulative sums to answer range-sum queries in O(1).

```python
def range_sum(arr, queries):
    prefix = [0] * (len(arr) + 1)
    for i in range(len(arr)):
        prefix[i + 1] = prefix[i] + arr[i]
    return [prefix[r + 1] - prefix[l] for l, r in queries]
```

**Key interview tips:**
- Always clarify: is the array sorted? Can it contain duplicates or negative numbers?
- Consider whether the problem has an O(n) solution using a hash map before attempting a sort-based O(n log n) approach.
- Watch for off-by-one errors, especially in binary search and sliding windows.
- When asked "can you do it in-place?", think about overwriting from one end or using swaps.
