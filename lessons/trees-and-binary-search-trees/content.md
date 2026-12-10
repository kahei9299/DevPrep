Trees are hierarchical data structures that model relationships where each element has at most one parent. Binary search trees combine the tree structure with an ordering property that enables efficient search, insertion, and deletion.

**Prerequisites:** Understanding of recursion, stacks and queues (for iterative traversals).

## Tree Terminology

A **tree** is a connected, acyclic graph. In rooted trees (the kind used in almost all data structure contexts), one node is designated the **root**.

| Term | Definition |
|------|-----------|
| **Root** | The topmost node; has no parent |
| **Leaf** | A node with no children |
| **Parent / child** | Direct ancestor / descendant relationship |
| **Subtree** | A node and all its descendants |
| **Depth** of a node | Number of edges from the root to that node (root has depth 0) |
| **Height** of a node | Number of edges on the longest path from that node to a leaf |
| **Height** of a tree | Height of the root; equivalently, the maximum depth of any node |

A **binary tree** is a tree where each node has at most two children, called the **left child** and **right child**.

**Special binary trees:**
- **Full binary tree:** Every node has 0 or 2 children.
- **Complete binary tree:** All levels are fully filled except possibly the last, which is filled from left to right.
- **Perfect binary tree:** All internal nodes have 2 children and all leaves are at the same depth. A perfect binary tree of height h has 2^(h+1) − 1 nodes.

## Binary Trees and Representations

### Node-based (linked) representation

Each node stores a value and pointers to its left and right children.

```python
class TreeNode:
    def __init__(self, val=0, left=None, right=None):
        self.val = val
        self.left = left
        self.right = right
```

This is the standard representation for interview problems and most general-purpose code.

### Array-based representation

For a complete binary tree, nodes can be stored in an array where node at index `i` has:
- Left child at `2i + 1`
- Right child at `2i + 2`
- Parent at `(i - 1) // 2`

This representation is used for **binary heaps** because it avoids pointer overhead and has excellent cache locality. It wastes space for sparse (non-complete) trees.

<details>
<summary>Deep dive: Space comparison</summary>

For a complete binary tree with n nodes:
- **Linked representation:** Each node stores a value + 2 pointers. On a 64-bit system: typically 8 (value) + 8 + 8 = 24 bytes per node, plus allocator overhead (~16 bytes). Total: ~40n bytes.
- **Array representation:** Just the values: 8n bytes (for 8-byte values). No pointer overhead, no allocator overhead, and contiguous memory means cache-friendly traversal.

For sparse trees (many null children), the array wastes slots. A tree of height h requires an array of size 2^(h+1), which could be much larger than n for unbalanced trees.

</details>

## Tree Traversals

There are four standard traversals. The first three are depth-first (DFS), the last is breadth-first (BFS).

### Inorder (left, root, right)

```python
def inorder(node):
    if not node:
        return []
    return inorder(node.left) + [node.val] + inorder(node.right)
```

For a BST, inorder traversal yields elements in **sorted order**. This is the most important traversal for BSTs.

### Preorder (root, left, right)

```python
def preorder(node):
    if not node:
        return []
    return [node.val] + preorder(node.left) + preorder(node.right)
```

Preorder is used to **serialize** a tree (the root comes first, then its structure). It is also the natural order for creating a copy of the tree.

### Postorder (left, right, root)

```python
def postorder(node):
    if not node:
        return []
    return postorder(node.left) + postorder(node.right) + [node.val]
```

Postorder is used when you need to process children before their parent: deleting a tree (free children first), evaluating expression trees (compute operands before applying the operator).

### Level-order (BFS)

```python
from collections import deque

def level_order(root):
    if not root:
        return []
    result, queue = [], deque([root])
    while queue:
        node = queue.popleft()
        result.append(node.val)
        if node.left:
            queue.append(node.left)
        if node.right:
            queue.append(node.right)
    return result
```

Level-order visits nodes top-to-bottom, left-to-right. It is used for level-by-level processing, finding the minimum depth, and serialization.

**All four traversals are O(n) time, O(h) space** (where h is the tree height). The space comes from the recursion stack (DFS) or the queue (BFS). For a balanced tree, h = O(log n); for a degenerate tree, h = O(n).

<details>
<summary>Deep dive: Iterative inorder traversal using a stack</summary>

Recursive traversals are elegant but limited by the call stack size. An iterative approach uses an explicit stack:

```python
def inorder_iterative(root):
    result, stack = [], []
    current = root
    while current or stack:
        while current:
            stack.append(current)
            current = current.left
        current = stack.pop()
        result.append(current.val)
        current = current.right
    return result
```

The outer loop processes nodes. The inner loop descends left. When there is no left child, pop (visit) and go right. This simulates exactly what the recursive version does with the call stack.

</details>

## Binary Search Tree Properties

A **binary search tree (BST)** is a binary tree where for every node:
- All values in the **left subtree** are strictly less than the node's value.
- All values in the **right subtree** are strictly greater than the node's value.

This is a **global** property — it applies to entire subtrees, not just direct children.

```
        8
       / \
      3   10
     / \    \
    1   6   14
       / \  /
      4  7 13
```

Inorder traversal of this BST yields: 1, 3, 4, 6, 7, 8, 10, 13, 14 — sorted order.

**Why BSTs matter:** They combine the flexibility of a linked structure (easy insert/delete) with efficient search (comparable to binary search on a sorted array) — provided the tree stays balanced.

## BST Operations and Complexity

### Search

Start at the root. If the target equals the current node's value, found. If less, go left. If greater, go right. Repeat until found or reach a null pointer.

```python
def search(root, target):
    if not root:
        return None
    if target == root.val:
        return root
    elif target < root.val:
        return search(root.left, target)
    else:
        return search(root.right, target)
```

### Insert

Search for the position where the new value belongs (the null pointer where the search would fail), then create a new node there.

```python
def insert(root, val):
    if not root:
        return TreeNode(val)
    if val < root.val:
        root.left = insert(root.left, val)
    elif val > root.val:
        root.right = insert(root.right, val)
    return root
```

### Delete

Three cases:
1. **Leaf node:** Remove it directly.
2. **One child:** Replace the node with its child.
3. **Two children:** Find the **inorder successor** (smallest value in the right subtree), copy its value to the target node, then delete the successor node (which has at most one child).

### Complexity

| Operation | Average case | Worst case |
|-----------|-------------|------------|
| Search | O(log n) | O(n) |
| Insert | O(log n) | O(n) |
| Delete | O(log n) | O(n) |

Average case assumes random insertion order, which produces a tree of expected height O(log n). Worst case occurs when insertions are in sorted order, creating a degenerate tree (linked list) of height n − 1.

**This worst case is the motivation for self-balancing BSTs** (AVL trees, Red-Black trees), which guarantee O(log n) height regardless of insertion order.

## Interview Patterns

### Pattern 1: Validate a BST

Pass valid ranges down the recursion. Each node must be within its valid range.

```python
def is_valid_bst(node, lo=float('-inf'), hi=float('inf')):
    if not node:
        return True
    if node.val <= lo or node.val >= hi:
        return False
    return (is_valid_bst(node.left, lo, node.val) and
            is_valid_bst(node.right, node.val, hi))
```

A common mistake is checking only direct children instead of passing range constraints.

### Pattern 2: Lowest common ancestor in a BST

Exploit the BST property: if both values are less than the current node, go left; if both are greater, go right; otherwise, the current node is the LCA.

```python
def lca(root, p, q):
    while root:
        if p.val < root.val and q.val < root.val:
            root = root.left
        elif p.val > root.val and q.val > root.val:
            root = root.right
        else:
            return root
```

### Pattern 3: Kth smallest in a BST

Perform inorder traversal, decrementing a counter. When the counter reaches zero, return the current value. O(h + k) time.

### Pattern 4: Construct a BST from traversals

Given a preorder traversal, the first element is the root. All subsequent elements less than the root belong to the left subtree; elements greater belong to the right. Recurse.

**Key interview tips:**
- Many tree problems are naturally recursive. Base case: `if not node: return ...`. Recursive case: combine results from left and right subtrees.
- If the problem involves a BST specifically, exploit the ordering property (inorder = sorted, search narrows by half).
- For problems requiring level-by-level processing, use BFS with a queue.
- Complexity of tree algorithms is usually O(n) time (visit each node once) and O(h) space (recursion depth).
