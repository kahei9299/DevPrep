Big-O notation is the standard language for describing algorithmic efficiency. It appears in virtually every technical interview, every algorithms textbook, and every performance discussion. Understanding Big-O is prerequisite to reasoning about any data structure or algorithm.

**Prerequisites:** Basic familiarity with functions, loops, and recursion.

## What Is Big-O Notation?

Big-O notation describes an **upper bound** on the growth rate of a function as the input size approaches infinity. When we say an algorithm is O(n²), we mean its running time grows at most quadratically with the input size, ignoring constant factors and lower-order terms.

**Formal definition:** f(n) = O(g(n)) if there exist positive constants c and n₀ such that f(n) ≤ c · g(n) for all n ≥ n₀.

In practice, Big-O answers the question: *how does the running time scale as the input gets large?* An O(n) algorithm that processes 1,000 elements in 1 ms will process roughly 1,000,000 elements in 1 s. An O(n²) algorithm under the same conditions would take roughly 1,000 s.

**Related notations:**
- **Ω (Omega):** Lower bound — the algorithm takes *at least* this long.
- **Θ (Theta):** Tight bound — the algorithm takes *exactly* this long (up to constant factors). When someone says "this algorithm is O(n log n)," they often mean Θ(n log n).

**Common misconception:** Big-O is not a measure of exact running time. It is a classification of growth rate. Two O(n) algorithms can differ by a factor of 1000× in wall-clock time due to constant factors, cache behaviour, and implementation details.

<details>
<summary>Deep dive: Why constants don't matter asymptotically</summary>

Consider f(n) = 100n and g(n) = n². For n < 100, f(n) > g(n) — the "slow" linear algorithm is actually slower. But for n ≥ 100, g(n) dominates and grows without bound relative to f(n). Big-O captures this eventual behaviour.

In hardware terms, constant factors depend on the machine (clock speed, cache line size, branch predictor accuracy), while the growth rate is an intrinsic property of the algorithm. When comparing algorithms for large inputs, the growth rate almost always determines the winner.

The exception: for small, fixed-size inputs, constant factors dominate. A linear scan of 10 elements beats a hash table lookup with its hashing overhead. This is why production code often uses different algorithms for small and large inputs (e.g., introsort switches to insertion sort below ~16 elements).

</details>

## Common Complexity Classes

The standard complexity classes, ordered from fastest to slowest growth:

| Class | Name | Example operation |
|-------|------|-------------------|
| O(1) | Constant | Array access by index, hash map lookup (average) |
| O(log n) | Logarithmic | Binary search, balanced BST lookup |
| O(n) | Linear | Linear scan, single pass over an array |
| O(n log n) | Linearithmic | Merge sort, heap sort, sorting lower bound |
| O(n²) | Quadratic | Nested loops over all pairs, bubble sort |
| O(2ⁿ) | Exponential | Brute-force subset enumeration |
| O(n!) | Factorial | Brute-force permutation generation |

**Growth in perspective** (approximate operations for given n):

| n | O(log n) | O(n) | O(n log n) | O(n²) | O(2ⁿ) |
|---|----------|------|------------|-------|--------|
| 10 | 3 | 10 | 33 | 100 | 1,024 |
| 100 | 7 | 100 | 664 | 10,000 | 10³⁰ |
| 1,000 | 10 | 1,000 | 9,966 | 1,000,000 | 10³⁰¹ |
| 1,000,000 | 20 | 10⁶ | 2×10⁷ | 10¹² | — |

A key interview insight: if the input size is up to 10⁵ or 10⁶, an O(n²) solution will likely time out. Look for an O(n log n) or O(n) approach.

<details>
<summary>Deep dive: The sorting lower bound</summary>

Comparison-based sorting cannot do better than O(n log n) in the worst case. The argument: n! possible orderings form the leaves of a decision tree; a binary tree with n! leaves has height at least log₂(n!) = Θ(n log n) by Stirling's approximation. Non-comparison sorts (counting sort, radix sort) bypass this bound by using the structure of the keys, achieving O(n) for bounded key ranges.

</details>

## Analyzing Code Complexity

To determine the time complexity of code, count the dominant operations as a function of input size.

**Rule 1 — Sequential statements:** Add their complexities. O(n) + O(n²) = O(n²).

**Rule 2 — Nested loops:** Multiply. A loop of n iterations containing a loop of n iterations is O(n²).

**Rule 3 — Consecutive loops:** Take the maximum. O(n) followed by O(n²) is O(n²).

**Rule 4 — Drop constants and lower-order terms.** 3n² + 5n + 7 = O(n²).

**Rule 5 — Logarithmic loops.** A loop where the counter doubles or halves each iteration runs O(log n) times.

```python
# O(n²): nested loops, inner depends on outer
def sum_all_pairs(arr):
    total = 0
    for i in range(len(arr)):
        for j in range(len(arr)):
            total += arr[i] + arr[j]
    return total
```

```python
# O(n log n): linear outer loop, logarithmic inner loop
def example(n):
    count = 0
    for i in range(n):       # n iterations
        j = 1
        while j < n:          # log n iterations
            count += 1
            j *= 2
    return count
```

**Recursion:** Use the recurrence relation. For divide-and-conquer:
- Merge sort: T(n) = 2T(n/2) + O(n) → O(n log n) by the Master Theorem.
- Binary search: T(n) = T(n/2) + O(1) → O(log n).

<details>
<summary>Deep dive: The Master Theorem</summary>

For recurrences of the form T(n) = aT(n/b) + O(n^d):

- If d < log_b(a): T(n) = O(n^(log_b(a)))
- If d = log_b(a): T(n) = O(n^d · log n)
- If d > log_b(a): T(n) = O(n^d)

Examples:
- Merge sort: a=2, b=2, d=1. log₂(2) = 1 = d → O(n log n).
- Binary search: a=1, b=2, d=0. log₂(1) = 0 = d → O(log n).
- Strassen's matrix multiplication: a=7, b=2, d=2. log₂(7) ≈ 2.81 > 2 → O(n^2.81).

</details>

## Amortized Analysis

Some operations are expensive occasionally but cheap most of the time. **Amortized analysis** averages the cost over a sequence of operations to give a tighter per-operation bound than the worst-case analysis.

The classic example is a **dynamic array** (Python `list`, C++ `vector`, Java `ArrayList`). Appending to a dynamic array is usually O(1) — just write to the next slot. But when the array is full, it must allocate a new array (typically 2× the size) and copy all elements — O(n) for that single append.

The **aggregate method** accounts for the total cost: over n appends, resizes copy 1 + 2 + 4 + ... + n ≈ 2n elements (a geometric series). Adding n for the writes themselves gives 3n total work. Dividing by n yields O(1) amortized per append.

**When amortized analysis matters in interviews:**
- Dynamic arrays / vectors: O(1) amortized append.
- Hash map insertions: O(1) amortized (due to occasional rehashing) and O(1) expected (assuming uniform hashing). Both properties contribute: amortized accounts for resize cost, expected accounts for collision probability.
- Union-Find with path compression and union by rank: O(α(n)) amortized per operation (nearly constant).

<details>
<summary>Deep dive: The banker's method</summary>

An alternative to the aggregate method. Assign each cheap operation a small "overcharge" (amortized cost > actual cost) that builds up credit. When an expensive operation occurs, spend the accumulated credit.

For dynamic array appends: charge each append $3 instead of $1. The extra $2 per append builds credit. When a resize copies k elements, the k/2 appends since the last resize have accumulated k/2 × $2 = $k in credit — exactly enough to pay for copying. The amortized cost per append is $3 = O(1).

</details>

## Space Complexity

Space complexity measures the **additional memory** an algorithm uses as a function of input size, excluding the input itself (unless the algorithm modifies it in place).

**Common space costs:**
- An auxiliary array of size n: O(n) space.
- A hash map storing up to n entries: O(n) space.
- A fixed number of variables: O(1) space.
- Recursive call stack of depth d: O(d) space (each frame holds local variables and a return address).

```python
# O(n) space: creates a new list of size n
def reverse_copy(arr):
    return arr[::-1]

# O(1) space: reverses in place using swaps
def reverse_in_place(arr):
    left, right = 0, len(arr) - 1
    while left < right:
        arr[left], arr[right] = arr[right], arr[left]
        left += 1
        right -= 1
```

**Recursion and space:** Every recursive call adds a stack frame. A recursion of depth n (like naive fibonacci) uses O(n) stack space. A recursion of depth log n (like binary search) uses O(log n) stack space.

**Trade-offs:** Many interview problems trade space for time. A hash map uses O(n) extra space to reduce lookup from O(n) to O(1). Being explicit about this trade-off is expected in interviews.

<details>
<summary>Deep dive: Tail call optimization and stack overflow</summary>

In languages with tail call optimization (TCO) — such as Scheme and some configurations of C++ — a recursive function that makes its recursive call as the very last operation can reuse the current stack frame, reducing space from O(n) to O(1). Python and Java do not perform TCO, so deep recursion in these languages risks stack overflow. The standard workaround is to convert tail-recursive functions to iterative loops.

Default stack sizes: ~1 MB on most systems, allowing roughly 10,000–100,000 recursive calls depending on frame size. For interview problems with n up to 10⁵, iterative solutions avoid this risk.

</details>

## Interview Strategies

Complexity analysis is not just a technical skill — it is a **communication tool** in interviews. Interviewers evaluate how clearly you reason about efficiency.

**How to present complexity in an interview:**

1. **State the complexity before coding.** "This approach is O(n log n) time and O(n) space because..." This shows you have thought about efficiency before committing to an implementation.
2. **Justify each term.** "The outer loop runs n times, and each binary search inside is O(log n), so the total is O(n log n)."
3. **Distinguish average and worst case.** "Hash map lookup is O(1) average but O(n) worst case if all keys collide."
4. **Mention the space-time trade-off.** "Using a hash set costs O(n) space but reduces the lookup to O(1), bringing total time from O(n²) to O(n)."

**Common traps:**

- **Forgetting hidden costs:** `x in list` in Python is O(n), not O(1). String concatenation in a loop can be O(n²) total due to copying. Sorting is O(n log n), not free.
- **Confusing best, average, and worst case:** Quicksort is O(n log n) average but O(n²) worst case. Hash tables are O(1) average but O(n) worst case.
- **Ignoring space:** An O(n) time solution that uses O(n²) space (e.g., storing all pairs) may be worse than an O(n log n) time, O(1) space solution.
- **Over-optimizing small inputs:** An O(n) solution for n ≤ 100 is not meaningfully faster than O(n²). Focus on the asymptotic regime the problem implies.

**Quick reference for interview constraints:**

| Max n | Target complexity |
|-------|-------------------|
| ≤ 20 | O(2ⁿ) or O(n!) acceptable |
| ≤ 500 | O(n³) may work |
| ≤ 5,000 | O(n²) usually fine |
| ≤ 10⁵ | O(n log n) or O(n) needed |
| ≤ 10⁶+ | O(n) or O(log n) needed |
