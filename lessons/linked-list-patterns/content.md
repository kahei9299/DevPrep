Linked list problems in interviews rely on a small set of techniques that appear repeatedly. Mastering these patterns — fast/slow pointers, iterative reversal, merge, and cycle detection — covers the vast majority of linked list interview questions.

**Prerequisites:** Linked list fundamentals (node structure, basic operations, singly vs. doubly linked lists).

## The Runner (Fast/Slow Pointer) Technique

The **runner technique** uses two pointers that traverse the list at different speeds. The most common variant: **slow** advances one node per step, **fast** advances two nodes per step.

**Finding the middle node:**

```python
def find_middle(head):
    slow = fast = head
    while fast and fast.nxt:
        slow = slow.nxt
        fast = fast.nxt.nxt
    return slow  # middle node
```

When `fast` reaches the end (or `None`), `slow` is at the middle. For even-length lists, this returns the second of the two middle nodes (adjustable by changing the loop condition).

**Finding the kth node from the end:**

Use two pointers separated by k nodes. When the leader reaches the end, the follower is at position n − k:

```python
def kth_from_end(head, k):
    leader = follower = head
    for _ in range(k):
        leader = leader.nxt
    while leader:
        leader = leader.nxt
        follower = follower.nxt
    return follower
```

This is O(n) time, O(1) space — single pass, no need to know the list length.

<details>
<summary>Deep dive: Why the runner technique works mathematically</summary>

If the list has n nodes and slow moves at speed 1, fast at speed s:

- When fast completes the traversal (n/s steps), slow has taken n/s steps, reaching position n/s.
- For s = 2: slow reaches n/2 — the middle.
- For s = 3: slow reaches n/3 — the one-third point.

The technique generalises to any speed ratio, though s = 2 (finding the middle) is by far the most common.

For the kth-from-end variant, the two pointers maintain a fixed gap of k nodes. When the leader hits `None`, the follower is exactly k nodes behind — position n − k.

</details>

## Linked List Reversal

Reversing a linked list is one of the most fundamental operations and appears as a building block in many problems.

### Iterative reversal — O(n) time, O(1) space

```python
def reverse(head):
    prev = None
    curr = head
    while curr:
        nxt = curr.nxt    # save next
        curr.nxt = prev   # reverse pointer
        prev = curr       # advance prev
        curr = nxt        # advance curr
    return prev           # new head
```

Three variables: `prev`, `curr`, `nxt`. Each iteration redirects one pointer. After the loop, `prev` is the new head.

### Recursive reversal — O(n) time, O(n) space (call stack)

```python
def reverse_recursive(head):
    if not head or not head.nxt:
        return head
    new_head = reverse_recursive(head.nxt)
    head.nxt.nxt = head  # the next node points back to us
    head.nxt = None      # we point to nothing (for now)
    return new_head
```

The recursive approach is elegant but uses O(n) stack space. For very long lists, the iterative version avoids stack overflow.

### Partial reversal

Many interview problems require reversing only a portion of the list (e.g., between positions left and right):

1. Traverse to the node before the reversal range.
2. Reverse the sublist.
3. Reconnect the reversed sublist to the rest.

The iterative reversal kernel is the same — the complexity is in pointer bookkeeping at the boundaries.

<details>
<summary>Deep dive: Reverse in groups of k</summary>

"Reverse nodes in k-group" is a classic hard problem. The approach:

1. Check if k nodes remain. If not, return the head unchanged.
2. Reverse the next k nodes using the iterative method.
3. The original head (now the tail of the reversed segment) recursively processes the remaining list.
4. Connect the reversed segment's tail to the result of the recursive call.

```python
def reverse_k_group(head, k):
    curr = head
    count = 0
    while curr and count < k:
        curr = curr.nxt
        count += 1
    if count < k:
        return head

    prev = None
    curr = head
    for _ in range(k):
        nxt = curr.nxt
        curr.nxt = prev
        prev = curr
        curr = nxt

    head.nxt = reverse_k_group(curr, k)
    return prev
```

Time: O(n). Space: O(n/k) for the recursion stack. An iterative version exists that uses O(1) space.

</details>

## Merging Sorted Lists

Merging two sorted linked lists into one sorted list is a fundamental operation used in merge sort and many interview problems.

```python
def merge(a, b):
    dummy = Node(0)
    tail = dummy
    while a and b:
        if a.val <= b.val:
            tail.nxt = a
            a = a.nxt
        else:
            tail.nxt = b
            b = b.nxt
        tail = tail.nxt
    tail.nxt = a or b  # append remaining nodes
    return dummy.nxt
```

**Key properties:**
- **Time:** O(n + m) where n and m are the list lengths.
- **Space:** O(1) — reuses existing nodes, only pointer updates.
- **Stable:** Equal elements maintain their relative order.
- Uses the **dummy node** pattern to avoid special-casing the first node.

**Merge k sorted lists:** A common follow-up. Two approaches:
1. **Divide and conquer:** Pair up lists and merge, repeat until one list remains. Time: O(N log k) where N is the total number of nodes.
2. **Min-heap:** Push the head of each list into a heap. Pop the smallest, advance that list, push the new head. Time: O(N log k).

<details>
<summary>Deep dive: Linked list merge sort</summary>

Merge sort is the natural sorting algorithm for linked lists (unlike arrays, where quicksort often wins due to cache locality):

1. Find the middle using the fast/slow pointer technique.
2. Split the list at the middle.
3. Recursively sort both halves.
4. Merge the sorted halves.

```python
def merge_sort(head):
    if not head or not head.nxt:
        return head
    # Split
    slow, fast = head, head.nxt
    while fast and fast.nxt:
        slow = slow.nxt
        fast = fast.nxt.nxt
    mid = slow.nxt
    slow.nxt = None
    # Sort and merge
    return merge(merge_sort(head), merge_sort(mid))
```

Time: O(n log n). Space: O(log n) for the recursion stack. This is optimal for linked lists — no random access means quicksort's partitioning would be O(n²) without careful pivot selection.

</details>

## Cycle Detection

**Floyd's Tortoise and Hare** algorithm detects cycles in O(n) time and O(1) space.

```python
def has_cycle(head):
    slow = fast = head
    while fast and fast.nxt:
        slow = slow.nxt
        fast = fast.nxt.nxt
        if slow is fast:
            return True
    return False
```

**Why it works:** Once both pointers enter the cycle, the fast pointer closes the gap by 1 node per step (relative speed is 2 − 1 = 1). They must meet within one full traversal of the cycle.

**Finding the cycle start:** After detection, reset one pointer to the head. Advance both at speed 1. They meet at the cycle entrance.

```python
def find_cycle_start(head):
    slow = fast = head
    while fast and fast.nxt:
        slow = slow.nxt
        fast = fast.nxt.nxt
        if slow is fast:
            # Reset one pointer to head
            slow = head
            while slow is not fast:
                slow = slow.nxt
                fast = fast.nxt
            return slow  # cycle start
    return None  # no cycle
```

**Mathematical proof:** Let F = distance from head to cycle start, C = cycle length. When they first meet, slow has traveled F + a steps (a steps into the cycle). Fast has traveled 2(F + a). The difference F + a must be a multiple of C. So F ≡ −a (mod C), meaning traveling F more steps from the meeting point returns to the cycle start.

## Advanced Interview Patterns

### Pattern 1: Reorder list

Given 1→2→3→4→5, reorder to 1→5→2→4→3. Combine three techniques:
1. Find the middle (runner technique).
2. Reverse the second half.
3. Interleave the two halves.

### Pattern 2: Palindrome check

Check if a linked list is a palindrome:
1. Find the middle.
2. Reverse the second half.
3. Compare the two halves node by node.
4. (Optional) Restore the list by reversing the second half again.

### Pattern 3: Intersection of two lists

Two singly linked lists merge at some node. Find the intersection:
1. Compute both lengths.
2. Advance the longer list by the length difference.
3. Walk both together until they meet.

Alternative: Concatenate A+B and B+A. Two pointers starting at each concatenation's head will meet at the intersection (or both reach `None` if no intersection).

### Pattern 4: Deep copy with random pointers

Each node has a `next` pointer and a `random` pointer to any node. Clone the list:
1. **Hash map approach (O(n) space):** Map original → clone. Two passes: create clones, then set pointers.
2. **Interleaving approach (O(1) space):** Insert each clone after its original: A→A'→B→B'→C→C'. Set random pointers using `clone.random = original.random.next`. Then separate the lists.
