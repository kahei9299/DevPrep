Heaps and priority queues are fundamental data structures that efficiently maintain access to the minimum (or maximum) element. They power algorithms from Dijkstra's shortest path to task scheduling, and appear frequently in interview problems involving top-K elements, medians, and merge operations.

**Prerequisites:** Arrays, basic understanding of binary trees.

## What Is a Heap?

A **binary heap** is a complete binary tree that satisfies the **heap property**:

- **Min-heap:** Every node's value is ≤ its children's values. The minimum is at the root.
- **Max-heap:** Every node's value is ≥ its children's values. The maximum is at the root.

**Complete binary tree** means every level is fully filled except possibly the last, which is filled from left to right. This structure guarantees the tree's height is ⌊log₂(n)⌋, keeping operations efficient.

Key properties:
- The root always holds the extreme element (min or max).
- Siblings have **no ordering relationship** — a heap is NOT a sorted structure.
- Both children of any node can be in any order relative to each other.

| Property | Min-heap | Max-heap |
|----------|---------|---------|
| Root | Minimum element | Maximum element |
| Parent vs children | parent ≤ children | parent ≥ children |
| Sibling order | Undefined | Undefined |

<details>
<summary>Deep dive: Why complete binary trees?</summary>

Completeness serves two purposes. First, it guarantees O(log n) height — an unbalanced tree could degenerate to O(n). Second, it enables a compact array representation with no wasted space: every array index from 0 to n-1 corresponds to exactly one node. Other tree structures (e.g., BSTs) require explicit pointers for left/right children, using 2–3× more memory per node.

</details>

## Array Representation

A binary heap is stored as a flat array with no pointers. The parent-child relationships are computed from indices:

| Relationship | Formula (0-indexed) |
|-------------|-------------------|
| Parent of node i | (i - 1) // 2 |
| Left child of node i | 2i + 1 |
| Right child of node i | 2i + 2 |

```
         2          Index: 0
       /   \
      3     6       Indices: 1, 2
     / \   /
    9   5 8         Indices: 3, 4, 5

Array: [2, 3, 6, 9, 5, 8]
```

This representation is cache-friendly: traversing parent-to-child or child-to-parent involves simple arithmetic and sequential memory access, unlike pointer-based trees where nodes may be scattered across the heap.

```python
# Index arithmetic for a heap stored in array h
def parent(i):    return (i - 1) // 2
def left(i):      return 2 * i + 1
def right(i):     return 2 * i + 2
```

<details>
<summary>Deep dive: 1-indexed vs 0-indexed heaps</summary>

Some textbooks (including CLRS) use 1-indexed arrays where the root is at index 1. The formulas become simpler: parent = i//2, left = 2i, right = 2i+1. However, most programming languages use 0-indexed arrays, and Python's `heapq` module uses 0-indexed. The 0-indexed formulas (shown above) are what interviewers expect.

</details>

## Heap Operations

### Insert (push)

1. Append the new element at the end of the array (next available leaf position).
2. **Sift up:** Compare with parent; if smaller (min-heap), swap. Repeat until the heap property is restored or the root is reached.

**Time:** O(log n) — at most one swap per level.

### Extract minimum (pop)

1. The root is the minimum. Save it.
2. Move the last element to the root position.
3. **Sift down:** Compare with both children; swap with the smaller child if it is smaller than the current node. Repeat until the heap property is restored or a leaf is reached.

**Time:** O(log n) — at most one swap per level.

```python
import heapq

h = []
heapq.heappush(h, 5)
heapq.heappush(h, 3)
heapq.heappush(h, 8)
print(heapq.heappop(h))  # 3 (minimum)
print(heapq.heappop(h))  # 5
```

### Peek

Return the root element without removing it. **Time:** O(1).

| Operation | Time |
|-----------|------|
| Insert (push) | O(log n) |
| Extract min/max (pop) | O(log n) |
| Peek (min/max) | O(1) |
| Build heap from array | O(n) |

<details>
<summary>Deep dive: Decrease-key and its importance</summary>

The **decrease-key** operation reduces a node's value and sifts it up to restore the heap property. Time: O(log n). This operation is critical for Dijkstra's algorithm — when a shorter path to a vertex is found, its key in the priority queue must be decreased.

Python's `heapq` does not support decrease-key directly. The standard workaround is "lazy deletion": push the updated entry as a new element and mark the old one as invalid. When popping, skip entries marked invalid. This avoids the need to find elements by value in the heap.

</details>

## Building a Heap and Heapsort

### Build heap: Floyd's algorithm

Given an unsorted array, transform it into a heap in O(n) time:

1. The last n/2 elements are leaves — they trivially satisfy the heap property.
2. Starting from the last non-leaf node (index n//2 - 1), call sift-down on each node up to the root.

```python
import heapq

arr = [9, 5, 6, 2, 3]
heapq.heapify(arr)  # O(n) — transforms arr in-place into a min-heap
# arr is now [2, 3, 6, 9, 5]
```

**Why O(n) and not O(n log n)?** Most nodes are near the bottom of the tree where sift-down is cheap. The sum of work is: (n/4 nodes)×1 swap + (n/8)×2 + (n/16)×3 + ... = n × Σ(k/2^(k+1)) ≤ 2n = O(n).

### Heapsort

1. Build a max-heap from the array: O(n).
2. Repeatedly extract the maximum and place it at the end of the array: n × O(log n).
3. Total: O(n log n), in-place, not stable.

```python
def heapsort(arr):
    n = len(arr)
    # Build max-heap
    for i in range(n // 2 - 1, -1, -1):
        sift_down_max(arr, n, i)
    # Extract elements
    for i in range(n - 1, 0, -1):
        arr[0], arr[i] = arr[i], arr[0]
        sift_down_max(arr, i, 0)

def sift_down_max(arr, size, i):
    largest = i
    left, right = 2 * i + 1, 2 * i + 2
    if left < size and arr[left] > arr[largest]:
        largest = left
    if right < size and arr[right] > arr[largest]:
        largest = right
    if largest != i:
        arr[i], arr[largest] = arr[largest], arr[i]
        sift_down_max(arr, size, largest)
```

<details>
<summary>Deep dive: Heapsort vs quicksort vs mergesort</summary>

| Property | Heapsort | Quicksort | Mergesort |
|----------|---------|-----------|-----------|
| Average time | O(n log n) | O(n log n) | O(n log n) |
| Worst time | O(n log n) | O(n²) | O(n log n) |
| Space | O(1) | O(log n) stack | O(n) |
| Stable | No | No (typically) | Yes |
| Cache behavior | Poor (jumps across array) | Excellent (sequential) | Good |

Heapsort guarantees O(n log n) worst case with O(1) extra space — a rare combination. However, its poor cache locality (sift-down jumps between distant array positions) makes it slower than quicksort in practice for most inputs. Heapsort is used as a fallback in introsort (the standard library sort in C++ and many other languages).

</details>

## Priority Queues

A **priority queue** is an abstract data type that supports:
- **Insert** an element with a priority.
- **Extract** the element with the highest (or lowest) priority.

A binary heap is the standard implementation. The terms "heap" and "priority queue" are often used interchangeably, though technically the priority queue is the interface and the heap is the implementation.

| Language | Priority Queue | Type |
|----------|---------------|------|
| Python | `heapq` module | Min-heap (negate values for max) |
| C++ | `std::priority_queue` | Max-heap by default |
| Java | `PriorityQueue` | Min-heap by default |

```python
import heapq

# Max-heap in Python: negate values
max_heap = []
for x in [3, 1, 4, 1, 5]:
    heapq.heappush(max_heap, -x)
print(-heapq.heappop(max_heap))  # 5 (largest)
```

**When to use a priority queue:**
- Processing elements in priority order (task scheduling, event simulation).
- Finding the K smallest/largest elements in a stream.
- Graph algorithms: Dijkstra's (shortest path), Prim's (minimum spanning tree).
- Merge K sorted lists.

## Interview Patterns

### Pattern 1: Top-K elements

Maintain a min-heap of size K. For each new element, if it exceeds the heap's minimum, replace the minimum. After processing, the heap contains the top-K.

```python
import heapq

def top_k(nums, k):
    heap = nums[:k]
    heapq.heapify(heap)
    for x in nums[k:]:
        if x > heap[0]:
            heapq.heapreplace(heap, x)  # pop min + push x in one operation
    return sorted(heap, reverse=True)
```

**Time:** O(n log K). **Space:** O(K).

### Pattern 2: Running median

Use two heaps: a max-heap for the lower half and a min-heap for the upper half. The median is at the top of one or both heaps.

```python
import heapq

class MedianFinder:
    def __init__(self):
        self.lo = []  # max-heap (negated)
        self.hi = []  # min-heap

    def add(self, num):
        heapq.heappush(self.lo, -num)
        heapq.heappush(self.hi, -heapq.heappop(self.lo))
        if len(self.hi) > len(self.lo):
            heapq.heappush(self.lo, -heapq.heappop(self.hi))

    def median(self):
        if len(self.lo) > len(self.hi):
            return -self.lo[0]
        return (-self.lo[0] + self.hi[0]) / 2
```

### Pattern 3: Merge K sorted lists

Push the first element of each list into a min-heap. Pop the smallest, then push the next element from that list. Repeat until all lists are exhausted.

**Time:** O(N log K) where N is total elements, K is number of lists.

**Common mistakes:**
- Forgetting that Python's `heapq` is a min-heap. For max-heap behavior, negate values or use `heapq.nlargest`.
- Pushing tuples without a tiebreaker: `heapq` compares tuples element by element. If priorities tie and the second element is not comparable (e.g., a custom object), it crashes. Use `(priority, counter, item)` to break ties.
- Confusing heap with sorted array. A heap is NOT sorted — only the root is guaranteed to be the extreme element.
