A plain binary search tree can degenerate into a linked list, destroying its O(log n) performance guarantee. Self-balancing trees solve this by automatically restructuring after insertions and deletions to keep the height logarithmic.

**Prerequisites:** Binary search trees (BST property, search, insert, delete operations).

## Why Balancing Matters

A BST's operation costs are proportional to the tree's **height**. A balanced BST with n nodes has height O(log n), giving O(log n) search, insert, and delete. But the same n nodes can form a chain (all right children) with height n − 1, making every operation O(n).

This worst case is not merely theoretical. Inserting keys in sorted order — which happens naturally when loading pre-sorted data — creates a maximally unbalanced tree.

| Shape | Height | Search time |
|-------|--------|-------------|
| Perfect binary tree | ⌊log₂ n⌋ | O(log n) |
| Random insertion order (expected) | ~1.39 log₂ n | O(log n) |
| Sorted insertion order | n − 1 | O(n) |

Self-balancing trees guarantee O(log n) height regardless of insertion order, at the cost of a small constant overhead per mutation to maintain the balance invariant.

## Tree Rotations

Rotations are the fundamental rebalancing operation. A rotation restructures a local subtree (3 nodes and their subtrees) while preserving the BST property. All self-balancing BSTs use rotations.

### Right rotation

```
    Y              X
   / \            / \
  X   T3  →     T1   Y
 / \                 / \
T1  T2              T2  T3
```

Y's left child X becomes the new root. X's right subtree T2 becomes Y's left subtree. The BST ordering T1 < X < T2 < Y < T3 is preserved.

### Left rotation

The mirror of right rotation: X's right child Y becomes the new root.

```python
def right_rotate(y):
    x = y.left
    t2 = x.right
    x.right = y
    y.left = t2
    return x  # new root of this subtree

def left_rotate(x):
    y = x.right
    t2 = y.left
    y.left = x
    x.right = t2
    return y
```

**Both rotations are O(1)** — they reassign a constant number of pointers.

<details>
<summary>Deep dive: Double rotations</summary>

Some imbalance patterns require two rotations. For example, a "left-right" case:

```
    Z              Z              Y
   / \            / \            / \
  X   T4  →     Y   T4  →     X   Z
 / \           / \            / \ / \
T1  Y         X  T3          T1 T2 T3 T4
   / \       / \
  T2  T3    T1  T2
```

First, left-rotate X (making Y the root of the left subtree). Then, right-rotate Z. The double rotation is equivalent to a single restructure operation and is still O(1).

</details>

## AVL Trees

An **AVL tree** (Adelson-Velsky and Landis, 1962) is a BST where every node's **balance factor** — defined as `height(left subtree) − height(right subtree)` — is −1, 0, or +1.

After each insertion or deletion, the tree walks back up the path to the root, updating heights and checking balance factors. If any node's balance factor becomes −2 or +2, a rotation (single or double) restores the invariant.

**Four rebalancing cases:**

| Imbalance | Trigger | Fix |
|-----------|---------|-----|
| Left-Left | Inserted into left child's left subtree | Right-rotate the unbalanced node |
| Right-Right | Inserted into right child's right subtree | Left-rotate the unbalanced node |
| Left-Right | Inserted into left child's right subtree | Left-rotate the left child, then right-rotate the unbalanced node |
| Right-Left | Inserted into right child's left subtree | Right-rotate the right child, then left-rotate the unbalanced node |

**Height guarantee:** An AVL tree with n nodes has height at most ~1.44 log₂(n). This is the tightest balance among practical BSTs, giving the fastest lookups.

**Cost:** Insertions require at most 2 rotations (O(1)). Deletions may require O(log n) rotations in the worst case (one per ancestor).

<details>
<summary>Deep dive: AVL height bound derivation</summary>

Let N(h) be the minimum number of nodes in an AVL tree of height h. By the AVL property:

```
N(0) = 1
N(1) = 2
N(h) = N(h-1) + N(h-2) + 1  (one subtree of height h-1, one of h-2, plus root)
```

This recurrence is similar to Fibonacci numbers: N(h) ≈ φ^h / √5 where φ = (1 + √5)/2 ≈ 1.618. Inverting: h ≈ 1.44 log₂(N), so the height grows as 1.44 log₂(n) — about 44% taller than a perfect binary tree, but still O(log n).

</details>

## Red-Black Trees

A **Red-Black tree** is a BST where each node is coloured red or black, subject to five properties:

1. Every node is either red or black.
2. The root is black.
3. Every null leaf (NIL) is black.
4. A red node's children are both black (no two consecutive red nodes).
5. Every path from a node to any descendant NIL contains the same number of black nodes (**black-height**).

These properties guarantee that the longest root-to-leaf path is at most twice the shortest, bounding the height at 2 log₂(n + 1).

**Key trade-off vs. AVL:** Red-Black trees are less strictly balanced (taller by up to ~40%), so lookups are slightly slower. But rebalancing after mutation requires fewer rotations: at most 2 per insertion and 3 per deletion. This makes Red-Black trees faster for write-heavy workloads.

**Standard library usage:**
- C++ `std::map`, `std::set` — Red-Black tree.
- Java `TreeMap`, `TreeSet` — Red-Black tree.
- Python has no built-in ordered map; `sortedcontainers.SortedDict` uses a B-Tree-like structure.

<details>
<summary>Deep dive: Red-Black tree insertion fixup</summary>

After a standard BST insert (the new node is coloured red), the tree may violate property 4 (red parent with red child). The fixup algorithm considers three cases based on the "uncle" (parent's sibling):

1. **Uncle is red:** Recolour parent and uncle to black, grandparent to red. Move the violation up two levels.
2. **Uncle is black, node is inner child:** Rotate the node into the outer position (reduces to case 3).
3. **Uncle is black, node is outer child:** Rotate the grandparent and recolour. Done.

At most 2 rotations and O(log n) recolourings are needed. The amortised number of structural changes (rotations + recolourings) is O(1) per insertion.

</details>

## B-Trees and Disk-Oriented Structures

A **B-Tree** of order m is a balanced search tree where:
- Each node contains up to m − 1 keys and up to m children.
- All leaves are at the same depth.
- Internal nodes (except the root) have at least ⌈m/2⌉ children.

B-Trees are designed for systems where data is stored on disk and read in fixed-size pages (typically 4–16 KB). By making each node fill one disk page, a B-Tree minimises the number of I/O operations.

**Example:** With m = 1000 (each node holds ~999 keys in a 4 KB page):
- 1 million keys: height ≈ 2 (root + 1 level of leaves) → 2 disk reads per lookup.
- 1 billion keys: height ≈ 3 → 3 disk reads per lookup.

Compare to a balanced binary tree with 1 billion keys: height ≈ 30 → up to 30 disk reads.

**B+ Trees** are a variant where all data lives in the leaves, and leaves are linked in a doubly-linked list for efficient range scans. Nearly all relational database indexes (MySQL InnoDB, PostgreSQL) use B+ Trees.

```
B-Tree node layout (conceptual):
┌─────┬─────┬─────┬─────┬─────┐
│ ptr │ k₁  │ ptr │ k₂  │ ptr │
└──┬──┘     └──┬──┘     └──┬──┘
   │           │           │
 < k₁      k₁..k₂       > k₂
```

<details>
<summary>Deep dive: B-Tree insertion and splitting</summary>

Insertion into a B-Tree:
1. Search for the correct leaf node.
2. If the leaf has room, insert the key in sorted position.
3. If the leaf is full (m − 1 keys), **split** it: move the median key up to the parent, creating two half-full nodes. If the parent is also full, split propagates upward. The tree grows in height only when the root splits.

This bottom-up splitting guarantees that all leaves remain at the same depth. Split operations are O(1) each (they touch a constant number of nodes), and at most O(log_m n) splits occur per insertion (one per level). In practice, splits are rare because nodes are typically half-full to full.

</details>

## Choosing the Right Tree

| Criterion | AVL | Red-Black | B-Tree |
|-----------|-----|-----------|--------|
| **Height** | ≤ 1.44 log₂ n | ≤ 2 log₂(n+1) | ≤ log_{m/2} n |
| **Best for** | Read-heavy in-memory | Write-heavy in-memory | Disk-based storage |
| **Rotations per insert** | ≤ 2 | ≤ 2 | 0 (splits instead) |
| **Rotations per delete** | O(log n) | ≤ 3 | 0 (merges instead) |
| **Used in** | — | C++ `std::map`, Java `TreeMap` | Databases, filesystems |
| **Lookup speed** | Fastest (shortest height) | Slightly slower | Fewest I/O ops |

**Rules of thumb:**
- **In-memory, read-heavy:** AVL (tightest balance, fastest lookups).
- **In-memory, write-heavy or general purpose:** Red-Black (fewer rotations on mutation).
- **On-disk or very large datasets:** B-Tree or B+ Tree (minimise disk I/O).
- **Interview context:** Know that balanced BSTs exist, understand rotations conceptually, and know that standard library ordered maps use Red-Black trees. Implementing a full AVL or Red-Black tree from scratch is rare in interviews, but understanding the motivation and trade-offs is essential.
