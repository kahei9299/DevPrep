# Python 3.11 — LeetCode Cheatsheet

## Core Syntax

### Variables and Types

```python
x: int = 10
f: float = 3.14
s: str = "hello"
b: bool = True
# int has arbitrary precision — no overflow
```

### Functions

```python
def solve(nums: list[int], target: int) -> int:
    return -1

# Lambda
key_fn = lambda x: (x[0], -x[1])
```

### Conditionals and Loops

```python
# Ternary
val = a if cond else b

for i in range(n):           # 0..n-1
for i in range(n-1, -1, -1): # n-1..0
for i, v in enumerate(arr):  # index + value

while left < right:
    pass
```

### String Operations

```python
s.lower()
s.upper()
s.strip()
s.split(" ")
"".join(lst)
s[::-1]                # reverse
ord('a')               # 97
chr(97)                # 'a'
s.isalnum()
s.isdigit()
f"{val:.2f}"           # format
```

### I/O for Judge

```python
# Cojudge passes args via function signature — no stdin/stdout needed
# Return the answer from your function
```

---

## Data Structures

### Arrays / Lists

```python
arr = [0] * n
arr.append(val)
arr.pop()              # last element, O(1)
arr.pop(0)             # first element, O(n) — use deque instead
arr.sort()
arr.sort(key=lambda x: -x)
arr.reverse()
sorted_arr = sorted(arr)
len(arr)
arr[start:end]         # slice [start, end)
```

### 2D Arrays

```python
grid = [[0] * cols for _ in range(rows)]
# NOT [[0]*cols]*rows — that shares row references
```

### Linked Lists

```python
class ListNode:
    def __init__(self, val=0, next=None):
        self.val = val
        self.next = next

dummy = ListNode(0)
dummy.next = head
```

### Stacks

```python
stack = []
stack.append(val)
stack.pop()
stack[-1]              # peek
```

### Queues / Deques

```python
from collections import deque
q = deque()
q.append(val)          # right
q.appendleft(val)      # left
q.pop()                # right
q.popleft()            # left, O(1)
```

### Hash Maps

```python
d = {}
d[key] = val
d.get(key, default)
key in d
del d[key]
for k, v in d.items():
    pass

from collections import defaultdict
dd = defaultdict(list)
dd[key].append(val)

from collections import Counter
cnt = Counter(arr)     # frequency map
cnt.most_common(k)
```

### Hash Sets

```python
s = set()
s.add(val)
s.remove(val)          # KeyError if missing
s.discard(val)         # safe remove
val in s               # O(1)
s1 & s2                # intersection
s1 | s2                # union
```

### Ordered Maps / Sets (Sorted)

```python
from sortedcontainers import SortedList, SortedDict
# Not in stdlib — for contests use bisect on a list instead

import bisect
arr = []               # maintain sorted manually
bisect.insort(arr, val)
idx = bisect.bisect_left(arr, val)
```

### Heaps / Priority Queues

```python
import heapq
heap = []
heapq.heappush(heap, val)
heapq.heappop(heap)    # smallest
heap[0]                # peek min

# Max heap: negate values
heapq.heappush(heap, -val)
-heapq.heappop(heap)

# Heapify existing list in O(n)
heapq.heapify(arr)

# k largest / smallest
heapq.nlargest(k, arr)
heapq.nsmallest(k, arr)
```

### Graph — Adjacency List

```python
graph = defaultdict(list)
for u, v in edges:
    graph[u].append(v)
    graph[v].append(u)  # undirected
```

---

## Algorithms and Patterns

### Sorting with Custom Comparator

```python
arr.sort(key=lambda x: (x[0], -x[1]))

# Full custom compare (rare)
from functools import cmp_to_key
arr.sort(key=cmp_to_key(lambda a, b: a - b))
```

### Binary Search

```python
def binary_search(arr, target):
    lo, hi = 0, len(arr) - 1
    while lo <= hi:
        mid = (lo + hi) // 2
        if arr[mid] == target:
            return mid
        elif arr[mid] < target:
            lo = mid + 1
        else:
            hi = mid - 1
    return -1  # or lo for insertion point

# bisect for sorted arrays
import bisect
idx = bisect.bisect_left(arr, target)
```

### Two Pointers

```python
left, right = 0, len(arr) - 1
while left < right:
    s = arr[left] + arr[right]
    if s == target:
        return [left, right]
    elif s < target:
        left += 1
    else:
        right -= 1
```

### Sliding Window

```python
left = 0
for right in range(len(arr)):
    # expand: add arr[right] to window
    while window_invalid():
        # shrink: remove arr[left]
        left += 1
    # update answer
```

### Prefix Sums

```python
prefix = [0] * (len(arr) + 1)
for i in range(len(arr)):
    prefix[i + 1] = prefix[i] + arr[i]
# sum of arr[l..r] = prefix[r+1] - prefix[l]
```

### DFS (Graph)

```python
def dfs(node, visited):
    visited.add(node)
    for nei in graph[node]:
        if nei not in visited:
            dfs(nei, visited)

# Iterative
stack = [start]
visited = {start}
while stack:
    node = stack.pop()
    for nei in graph[node]:
        if nei not in visited:
            visited.add(nei)
            stack.append(nei)
```

### BFS (Graph)

```python
from collections import deque

def bfs(start):
    q = deque([start])
    visited = {start}
    dist = 0
    while q:
        for _ in range(len(q)):
            node = q.popleft()
            for nei in graph[node]:
                if nei not in visited:
                    visited.add(nei)
                    q.append(nei)
        dist += 1
```

### Recursion / Backtracking

```python
def backtrack(path, choices):
    if is_solution(path):
        result.append(path[:])
        return
    for c in choices:
        if is_valid(c):
            path.append(c)
            backtrack(path, next_choices)
            path.pop()
```

### Dynamic Programming

```python
# 1D
dp = [0] * (n + 1)
for i in range(1, n + 1):
    dp[i] = dp[i-1] + ...  # recurrence

# 2D
dp = [[0] * (m + 1) for _ in range(n + 1)]
for i in range(1, n + 1):
    for j in range(1, m + 1):
        dp[i][j] = ...

# Top-down with memoization
from functools import lru_cache

@lru_cache(maxsize=None)
def dp(i, j):
    if base_case:
        return ...
    return recurrence
```

### Tree Traversal

```python
# Inorder (left, root, right)
def inorder(node):
    if not node:
        return
    inorder(node.left)
    visit(node)
    inorder(node.right)

# Preorder (root, left, right)
def preorder(node):
    if not node:
        return
    visit(node)
    preorder(node.left)
    preorder(node.right)

# Level order (BFS)
from collections import deque
def level_order(root):
    if not root:
        return []
    result = []
    q = deque([root])
    while q:
        level = []
        for _ in range(len(q)):
            node = q.popleft()
            level.append(node.val)
            if node.left:  q.append(node.left)
            if node.right: q.append(node.right)
        result.append(level)
    return result
```

### Union-Find (Disjoint Set)

```python
class UnionFind:
    def __init__(self, n):
        self.parent = list(range(n))
        self.rank = [0] * n

    def find(self, x):
        if self.parent[x] != x:
            self.parent[x] = self.find(self.parent[x])
        return self.parent[x]

    def union(self, x, y):
        px, py = self.find(x), self.find(y)
        if px == py:
            return False
        if self.rank[px] < self.rank[py]:
            px, py = py, px
        self.parent[py] = px
        if self.rank[px] == self.rank[py]:
            self.rank[px] += 1
        return True
```

### Dijkstra's Algorithm

```python
import heapq

def dijkstra(graph, start, n):
    dist = [float('inf')] * n
    dist[start] = 0
    heap = [(0, start)]
    while heap:
        d, u = heapq.heappop(heap)
        if d > dist[u]:
            continue
        for v, w in graph[u]:
            if dist[u] + w < dist[v]:
                dist[v] = dist[u] + w
                heapq.heappush(heap, (dist[v], v))
    return dist
```

---

## Python-Specific Essentials

### collections

```python
from collections import (
    defaultdict,  # dict with default factory
    Counter,      # frequency map
    deque,        # double-ended queue
    OrderedDict,  # insertion-ordered dict (rarely needed in 3.7+)
)

# Counter arithmetic
Counter("aab") + Counter("bcc")  # Counter({'b': 2, 'a': 2, 'c': 2})
Counter("aab") - Counter("ab")   # Counter({'a': 1})
```

### heapq

```python
import heapq
# Min heap only — negate for max heap
# heapq.merge(*iterables) merges sorted iterables
# heapq.nlargest / nsmallest for top-k
```

### bisect

```python
import bisect
# bisect_left(a, x)  — leftmost insertion point
# bisect_right(a, x) — rightmost insertion point
# insort(a, x)       — insert maintaining sort
```

### functools

```python
from functools import lru_cache, cmp_to_key, reduce

@lru_cache(maxsize=None)  # memoize recursive DP
def f(n):
    ...

# reduce for fold operations
reduce(lambda a, b: a * b, arr)
```

### Useful Built-ins

```python
abs(-5)                 # 5
min(a, b)
max(a, b)
sum(arr)
any(iterable)           # True if any truthy
all(iterable)           # True if all truthy
zip(a, b)               # pair elements
map(fn, iterable)
float('inf')            # positive infinity
float('-inf')           # negative infinity
divmod(a, b)            # (quotient, remainder)
pow(base, exp, mod)     # modular exponentiation
```

### Mutability Pitfalls

```python
# Default mutable arguments are shared across calls
def bad(lst=[]):       # BUG: same list every call
    lst.append(1)
def good(lst=None):
    lst = lst or []

# List of lists — use comprehension, not * operator
grid = [[0]*3 for _ in range(3)]  # correct
grid = [[0]*3] * 3                # BUG: shared rows

# Integers are immutable; += on int creates a new object
# Lists are mutable; += on list mutates in-place
```
