Linked lists are the simplest pointer-based data structure. They trade the random access of arrays for efficient insertion and deletion, and form the building blocks for stacks, queues, and more complex structures like hash map chains and adjacency lists.

**Prerequisites:** Basic understanding of arrays, references/pointers, and Big-O notation.

## What Are Linked Lists?

A **linked list** is a linear collection of nodes where each node contains data and one or more pointers to other nodes. Unlike arrays, linked list nodes are not stored contiguously in memory — each node is independently allocated and connected to the next through a pointer.

```
Array:        [10][20][30][40]   (contiguous in memory)

Linked list:  [10|•]→[20|•]→[30|•]→[40|/]   (scattered in memory)
```

There are two main variants:
- **Singly linked list:** Each node has a `next` pointer only. Traversal is one-directional.
- **Doubly linked list:** Each node has `next` and `prev` pointers. Traversal goes both directions.

```python
# Singly linked list node
class Node:
    def __init__(self, val, nxt=None):
        self.val = val
        self.nxt = nxt

# Doubly linked list node
class DNode:
    def __init__(self, val, prev=None, nxt=None):
        self.val = val
        self.prev = prev
        self.nxt = nxt
```

## Singly Linked Lists

A singly linked list maintains a **head** pointer to the first node. Each node's `next` pointer leads to the next node, with the last node pointing to `None`.

**Traversal** follows the pointer chain from head to tail:

```python
def traverse(head):
    curr = head
    while curr:
        print(curr.val)
        curr = curr.nxt
```

**Insertion at the head** is O(1) — create a new node and point it to the current head:

```python
def prepend(head, val):
    new_node = Node(val, head)
    return new_node  # new_node is the new head
```

**Insertion after a given node** is O(1):

```python
def insert_after(node, val):
    new_node = Node(val, node.nxt)
    node.nxt = new_node
```

**Deletion after a given node** is O(1):

```python
def delete_after(node):
    if node.nxt:
        node.nxt = node.nxt.nxt
```

**The sentinel (dummy head) pattern** eliminates special cases for empty lists and head operations:

```python
def delete_value(head, target):
    dummy = Node(0, head)
    curr = dummy
    while curr.nxt:
        if curr.nxt.val == target:
            curr.nxt = curr.nxt.nxt
            return dummy.nxt
        curr = curr.nxt
    return dummy.nxt
```

Without the dummy node, deleting the head node requires separate logic.

<details>
<summary>Deep dive: Why singly linked lists use a dummy node in interviews</summary>

Many linked list interview problems require modifying the head of the list. Without a dummy node, the code must handle three cases separately: empty list, single-node list, and multi-node list. With a dummy node, all cases are unified:

1. Create `dummy.nxt = head`.
2. Operate on the list as if `dummy` is always the predecessor of the first real node.
3. Return `dummy.nxt` as the new head.

This pattern is so common that experienced interviewers expect it. It eliminates bugs from forgotten edge cases.

</details>

## Doubly Linked Lists

A doubly linked list adds a `prev` pointer to each node, enabling backward traversal and O(1) deletion of a given node.

```
None ← [10] ⇄ [20] ⇄ [30] ⇄ [40] → None
```

**Key advantage:** Given a pointer to a node, deletion is O(1) without needing the predecessor:

```python
def delete_node(node):
    if node.prev:
        node.prev.nxt = node.nxt
    if node.nxt:
        node.nxt.prev = node.prev
```

**Cost:** Each node uses one extra pointer (8 bytes on 64-bit systems). For small data values, the pointer overhead can exceed the data size.

**Common uses of doubly linked lists:**
- **LRU cache:** O(1) move-to-front and O(1) eviction from tail.
- **Browser history:** Forward and backward navigation.
- **Undo/redo:** Bidirectional traversal through state history.
- **`collections.deque` in Python:** Implemented as a doubly linked list of fixed-size blocks.

<details>
<summary>Deep dive: Circular linked lists</summary>

A **circular linked list** connects the tail back to the head: `tail.nxt = head`. In a doubly linked circular list, also `head.prev = tail`. This eliminates `None` checks during traversal and simplifies rotation operations.

Circular lists are used in:
- Round-robin schedulers (each process gets a time slice, then the scheduler moves to the next).
- Circular buffers (though these are more commonly implemented with arrays and modular arithmetic).
- The Linux kernel's `list_head` structure is a circular doubly linked list.

</details>

## Operations and Complexity

| Operation | Singly | Doubly | Notes |
|-----------|--------|--------|-------|
| Access by index | O(n) | O(n) | Must traverse from head (or tail for doubly) |
| Search by value | O(n) | O(n) | Sequential scan required |
| Insert at head | O(1) | O(1) | Update head pointer |
| Insert at tail | O(n) or O(1)* | O(1)* | *O(1) if tail pointer is maintained |
| Insert after node | O(1) | O(1) | Given a pointer to the predecessor |
| Delete head | O(1) | O(1) | Update head pointer |
| Delete given node | O(n)** | O(1) | **O(n) in singly list to find predecessor |
| Delete after node | O(1) | O(1) | |
| Space per node | data + 1 ptr | data + 2 ptrs | |

**Maintaining a tail pointer:** Many implementations keep both `head` and `tail` pointers. This makes append (insert at tail) O(1) for both singly and doubly linked lists. The trade-off is that every operation modifying the last node must update the tail pointer.

```python
class LinkedList:
    def __init__(self):
        self.head = None
        self.tail = None
        self.size = 0

    def append(self, val):
        new_node = Node(val)
        if not self.tail:
            self.head = self.tail = new_node
        else:
            self.tail.nxt = new_node
            self.tail = new_node
        self.size += 1
```

## Arrays vs Linked Lists

| Criterion | Array | Linked list |
|-----------|-------|-------------|
| Access by index | O(1) | O(n) |
| Insert/delete at front | O(n) | O(1) |
| Insert/delete at end | O(1) amortized (dynamic) | O(1) with tail pointer |
| Insert/delete in middle | O(n) shift | O(1) at known node |
| Memory layout | Contiguous | Scattered |
| Cache performance | Excellent | Poor |
| Memory overhead | None (or small for dynamic) | 8–16 bytes per node |
| Memory waste | Up to 50% (dynamic array) | None (exact allocation) |

**When to choose linked lists:**
- Frequent insertion/deletion at the front (e.g., a stack).
- Elements must never move in memory (stable pointers/references).
- The data structure naturally chains elements (e.g., hash table chains, polynomial terms).

**When to choose arrays:**
- Random access by index is needed.
- Iteration performance matters (cache locality).
- Memory efficiency matters (no pointer overhead).

**In practice:** Dynamic arrays (Python `list`, C++ `std::vector`, Java `ArrayList`) dominate because cache performance differences are dramatic on modern hardware. A linked list traversal can be 10–100x slower than an array traversal of the same elements due to cache misses. Linked lists remain important as building blocks inside other data structures (hash chains, free lists, skip lists) and as interview topics.
