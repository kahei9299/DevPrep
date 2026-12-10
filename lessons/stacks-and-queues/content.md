Stacks and queues are the simplest abstract data types beyond arrays. They restrict how elements are added and removed, and that restriction is what makes them powerful: it encodes meaning (undo history, task scheduling, expression parsing) directly into the data structure.

**Prerequisites:** Understanding of arrays and linked lists (basic operations and their time complexity).

## Stacks: Last In, First Out

A **stack** is a collection where the last element added is the first one removed — Last In, First Out (LIFO). Think of a stack of plates: you add to the top and remove from the top.

**Core operations:**

| Operation | Description | Time |
|-----------|-------------|------|
| `push(x)` | Add x to the top | O(1) |
| `pop()` | Remove and return the top element | O(1) |
| `peek()` / `top()` | Return the top element without removing it | O(1) |
| `isEmpty()` | Check whether the stack is empty | O(1) |

```python
# Python list as a stack
stack = []
stack.append(10)   # push
stack.append(20)
stack.append(30)
top = stack.pop()  # 30 — last in, first out
```

**Where stacks appear naturally:**
- **Function call stack.** Each function call pushes a frame; return pops it. Recursion is literally a stack.
- **Undo/redo.** Each action is pushed; undo pops the last action.
- **Expression evaluation.** Parsing nested parentheses, converting infix to postfix notation.
- **DFS.** Depth-first search uses an explicit or implicit (recursion) stack.

<details>
<summary>Deep dive: The call stack and stack overflow</summary>

When a function is called, the runtime pushes a **stack frame** onto the call stack containing the return address, local variables, and parameters. When the function returns, its frame is popped.

Recursion adds one frame per recursive call. If the recursion depth is too large (e.g., computing `fibonacci(100000)` naively), the call stack exceeds its memory limit and the program crashes with a **stack overflow**. Python's default recursion limit is 1000 (`sys.getrecursionlimit()`). C/C++ programs typically have a 1–8 MB stack.

This is why iterative solutions using an explicit stack are sometimes preferred over recursion for deep traversals — the explicit stack lives on the heap, which is much larger.

</details>

## Queues: First In, First Out

A **queue** is a collection where the first element added is the first one removed — First In, First Out (FIFO). Think of a line at a ticket counter.

**Core operations:**

| Operation | Description | Time |
|-----------|-------------|------|
| `enqueue(x)` | Add x to the back | O(1) |
| `dequeue()` | Remove and return the front element | O(1) |
| `front()` / `peek()` | Return the front element without removing it | O(1) |
| `isEmpty()` | Check whether the queue is empty | O(1) |

```python
from collections import deque
q = deque()
q.append(10)      # enqueue
q.append(20)
q.append(30)
front = q.popleft()  # 10 — first in, first out
```

**Where queues appear naturally:**
- **BFS.** Breadth-first search processes nodes level by level using a queue.
- **Task scheduling.** OS schedulers, print queues, message queues.
- **Buffering.** Producer-consumer patterns, network packet buffers.

**Priority queues** are a different abstraction: they dequeue the highest-priority element, not the oldest. They are typically implemented with heaps, not simple queues.

## Implementation Strategies

### Array-backed stack

The simplest implementation: use a dynamic array, push appends to the end, pop removes from the end. All operations are O(1) amortised.

```python
class ArrayStack:
    def __init__(self):
        self._data = []

    def push(self, val):
        self._data.append(val)

    def pop(self):
        if not self._data:
            raise IndexError("pop from empty stack")
        return self._data.pop()

    def peek(self):
        if not self._data:
            raise IndexError("peek at empty stack")
        return self._data[-1]
```

### Linked-list-backed stack

Push prepends a node; pop removes the head. O(1) worst case (no amortisation needed), but each element carries pointer overhead and scattered heap allocation hurts cache performance.

### Array-backed queue (circular buffer)

A naive array queue using `pop(0)` is O(n) per dequeue because every element shifts. A **circular buffer** fixes this: maintain `head` and `tail` indices that wrap around the array. Both enqueue and dequeue are O(1). Resize when the buffer fills.

```python
# Conceptual circular buffer (Python's deque does this internally)
# head points to the front element, tail to the next empty slot
# enqueue: data[tail] = x; tail = (tail + 1) % capacity
# dequeue: x = data[head]; head = (head + 1) % capacity
```

### Python's `collections.deque`

Python's `deque` (double-ended queue) is implemented as a doubly-linked list of fixed-size blocks (typically 64 elements per block). It provides O(1) `append`, `appendleft`, `pop`, and `popleft`. Use it whenever you need a queue in Python — never use `list.pop(0)`.

| Implementation | push/enqueue | pop/dequeue | Cache locality |
|---------------|-------------|-------------|----------------|
| Array stack | O(1) amortised | O(1) | Excellent |
| Linked-list stack | O(1) | O(1) | Poor |
| `list.pop(0)` queue | O(1) enqueue | O(n) dequeue | Good for enqueue |
| `deque` | O(1) | O(1) | Good (block-based) |
| Circular buffer | O(1) amortised | O(1) | Excellent |

## Monotonic Stacks and Deques

A **monotonic stack** maintains elements in strictly increasing (or decreasing) order from bottom to top. When a new element would violate the ordering, elements are popped until the invariant is restored.

The classic application is the **next greater element** problem: for each element in an array, find the first element to its right that is larger.

```python
def next_greater(nums):
    n = len(nums)
    result = [-1] * n
    stack = []  # stores indices, values are monotonically decreasing
    for i in range(n):
        while stack and nums[stack[-1]] < nums[i]:
            result[stack.pop()] = nums[i]
        stack.append(i)
    return result
```

**Time complexity:** O(n). Each element is pushed once and popped at most once, giving at most 2n total stack operations.

A **monotonic deque** extends this idea to sliding window problems. It maintains candidates for the window maximum (or minimum) in decreasing order. When the window slides, elements that fall outside the window are removed from the front, and elements smaller than the new entry are removed from the back.

```python
from collections import deque

def max_sliding_window(nums, k):
    dq = deque()  # stores indices, values are monotonically decreasing
    result = []
    for i, num in enumerate(nums):
        while dq and dq[0] <= i - k:
            dq.popleft()
        while dq and nums[dq[-1]] <= num:
            dq.pop()
        dq.append(i)
        if i >= k - 1:
            result.append(nums[dq[0]])
    return result
```

## Interview Patterns

### Pattern 1: Balanced parentheses

Push opening brackets onto a stack. When a closing bracket arrives, pop and check that it matches. If the stack is empty at the end and no mismatches occurred, the string is balanced.

```python
def is_valid(s):
    stack = []
    match = {')': '(', ']': '[', '}': '{'}
    for ch in s:
        if ch in '([{':
            stack.append(ch)
        elif ch in ')]}':
            if not stack or stack[-1] != match[ch]:
                return False
            stack.pop()
    return len(stack) == 0
```

### Pattern 2: Min stack

Maintain a secondary stack that tracks the current minimum. When pushing, also push the new minimum onto the aux stack. When popping, pop from both.

### Pattern 3: Evaluate reverse Polish notation

Use a stack: push operands; when an operator arrives, pop two operands, apply the operator, push the result.

### Pattern 4: BFS with a queue

Standard BFS uses a queue to visit nodes level by level. Track visited nodes with a set to avoid cycles.

```python
from collections import deque

def bfs(graph, start):
    visited = {start}
    queue = deque([start])
    while queue:
        node = queue.popleft()
        for neighbor in graph[node]:
            if neighbor not in visited:
                visited.add(neighbor)
                queue.append(neighbor)
    return visited
```

**Key interview tips:**
- When a problem involves **nested structures** (parentheses, HTML tags, recursive evaluation), think stack.
- When a problem involves **processing in arrival order** or **level-by-level traversal**, think queue.
- When a problem asks for the **next greater/smaller element** or **sliding window max/min**, think monotonic stack/deque.
- Always use `collections.deque` for queues in Python, never `list.pop(0)`.
