# Lesson Inventory

Complete curriculum inventory for the DevPrep learning platform. Covers four learning paths targeting software engineering, backend/infrastructure, quantitative development, and low-latency engineering interviews.

**Target learner:** CS undergraduate building conceptual understanding, implementation ability, and confident verbal interview explanations.

**Date:** 2026-12-10
**Status:** Proposed — pending review before authoring begins.

---

## Field Legend

| Field | Description |
|-------|-------------|
| **Slug** | Stable kebab-case identifier (3–80 chars). `(exists)` = already authored. |
| **Title** | Display title. |
| **Topic** | Must match a `topic-order` entry in the path's `pathinfo.json`. |
| **Difficulty** | `beginner` / `intermediate` / `advanced` |
| **Prerequisites** | Other lesson slugs, or `none`. |
| **Objectives** | 2–4 learning outcomes. |
| **Key concepts** | Core concepts covered. |
| **Misconceptions** | 1–2 common mistakes the lesson addresses. |
| **Interview relevance** | What interview question types this prepares for. |
| **Assessment types** | From: `mcq`, `code-output`, `debug`, `ub`, `perf`, `scenario`. |
| **Exercises** | Potential implementation exercises. `(M5.2)` or `(M5.3)` = runtime dependency. |
| **References** | 2–3 authoritative sources. |
| **Priority** | `P0` = critical interview topic, `P1` = important, `P2` = depth/advanced. |
| **Runtime** | `none`, `cpp20`, `cpp23`, `python`, `python-quant`. |

---

## CS Fundamentals

### Big-O Complexity Analysis

#### `big-o-complexity-analysis` (exists)
- **Title:** Big-O Complexity Analysis
- **Difficulty:** beginner
- **Prerequisites:** none
- **Objectives:**
  - Define O, Ω, Θ notation formally.
  - Analyze loop, nested-loop, and recursive complexity.
  - Understand amortized analysis for dynamic arrays.
  - Communicate complexity reasoning in interviews.
- **Key concepts:** asymptotic notation, common complexity classes, amortized analysis, space complexity
- **Misconceptions:** Big-O is an upper bound not an exact bound; dropping constants changes nothing asymptotically but matters in practice.
- **Interview relevance:** Every coding interview expects complexity analysis. Candidates must state and justify time/space complexity for any solution.
- **Assessment types:** mcq, code-output, perf, debug, scenario
- **Exercises:** none
- **References:** CLRS Ch. 3 & 17; Sedgewick §1.4; Wikipedia Big O notation
- **Priority:** P0
- **Runtime:** none

### Arrays and Memory Layout

#### `arrays-and-memory-layout` (exists)
- **Title:** Arrays and Memory Layout
- **Difficulty:** beginner
- **Prerequisites:** big-o-complexity-analysis
- **Objectives:**
  - Understand contiguous memory layout and cache implications.
  - Analyze operations: access O(1), search O(n), insert/delete costs.
  - Understand dynamic array resizing and amortized append.
  - Apply two-pointer and sliding window patterns.
- **Key concepts:** contiguous memory, spatial locality, cache lines, dynamic arrays, strings as arrays
- **Misconceptions:** Arrays are not always fixed-size (dynamic arrays exist); string concatenation complexity varies by language.
- **Interview relevance:** Foundation for array problems (two sum, sliding window, in-place modification). Two-pointer pattern appears constantly.
- **Assessment types:** mcq, code-output, perf, debug
- **Exercises:** none
- **References:** CLRS Ch. 2; Bryant & O'Hallaron Ch. 6; Python FAQ on list implementation
- **Priority:** P0
- **Runtime:** none

#### `strings-and-pattern-matching`
- **Title:** Strings and Pattern Matching
- **Difficulty:** intermediate
- **Prerequisites:** arrays-and-memory-layout, hash-maps-and-sets
- **Objectives:**
  - Understand string representations (C null-terminated, Python immutable, C++ std::string).
  - Apply sliding-window and hash-based string matching.
  - Understand KMP and Rabin-Karp at a conceptual level.
  - Solve common string interview problems.
- **Key concepts:** string immutability, substring search, Rabin-Karp hashing, KMP prefix table, rolling hash
- **Misconceptions:** String comparison is O(1) (it is O(n)); Python `in` on strings uses a fast algorithm but is still O(n*m) worst case.
- **Interview relevance:** String manipulation problems (anagrams, palindromes, substring search, encoding). Pattern matching is a common follow-up.
- **Assessment types:** mcq, code-output, perf, debug
- **Exercises:** Implement Rabin-Karp substring search (M5.2)
- **References:** CLRS Ch. 32; Sedgewick §5.3; cppreference std::string
- **Priority:** P1
- **Runtime:** none

### Hash Maps and Sets

#### `hash-maps-and-sets` (exists)
- **Title:** Hash Maps and Sets
- **Difficulty:** beginner
- **Prerequisites:** arrays-and-memory-layout
- **Objectives:**
  - Understand hash function, buckets, and load factor.
  - Distinguish expected-time from amortized complexity.
  - Compare separate chaining and open addressing.
  - Apply frequency counting, complement lookup, and grouping patterns.
- **Key concepts:** hash function, collision resolution, load factor, rehashing, expected vs amortized
- **Misconceptions:** Hash maps are always O(1) (worst case is O(n)); mutable keys break hash contracts.
- **Interview relevance:** Hash maps appear in a large fraction of coding problems. Frequency counting, two-sum, grouping by key.
- **Assessment types:** mcq, code-output, perf, debug, scenario, ub
- **Exercises:** none
- **References:** CLRS Ch. 11; Sedgewick §3.4; Wikipedia Hash table
- **Priority:** P0
- **Runtime:** none

### Linked Lists

#### `linked-lists-fundamentals`
- **Title:** Linked Lists Fundamentals
- **Difficulty:** beginner
- **Prerequisites:** big-o-complexity-analysis
- **Objectives:**
  - Implement singly and doubly linked lists.
  - Analyze operation complexity (insert/delete O(1) at known position, search O(n)).
  - Understand pointer manipulation and sentinel nodes.
  - Apply runner (fast/slow pointer) technique.
- **Key concepts:** singly linked, doubly linked, sentinel/dummy nodes, pointer manipulation, fast/slow pointers
- **Misconceptions:** Linked lists have O(1) random access (they don't — that's arrays); linked lists are always better for insertions (not when cache effects dominate).
- **Interview relevance:** Reverse a linked list, detect cycles, merge sorted lists, remove nth node from end. Pointer manipulation is a core skill.
- **Assessment types:** mcq, code-output, debug
- **Exercises:** Implement a doubly linked list with insert/delete/search (M5.2)
- **References:** CLRS Ch. 10; Sedgewick §1.3; Wikipedia Linked list
- **Priority:** P0
- **Runtime:** none

#### `linked-list-patterns`
- **Title:** Linked List Interview Patterns
- **Difficulty:** intermediate
- **Prerequisites:** linked-lists-fundamentals
- **Objectives:**
  - Master reversal (iterative and recursive).
  - Detect and find cycle start (Floyd's algorithm).
  - Merge and partition linked lists.
  - Handle edge cases (empty list, single node, even/odd length).
- **Key concepts:** iterative reversal, Floyd's cycle detection, merge two sorted lists, partition around value
- **Misconceptions:** Recursive reversal is simpler (it uses O(n) stack space); Floyd's algorithm needs three pointers (it needs two).
- **Interview relevance:** Direct linked list manipulation problems. LRU cache implementation (hash map + doubly linked list).
- **Assessment types:** mcq, code-output, debug, perf
- **Exercises:** none
- **References:** CLRS Ch. 10; Skiena Algorithm Design Manual Ch. 3
- **Priority:** P0
- **Runtime:** none

### Stacks and Queues

#### `stacks-and-queues`
- **Title:** Stacks and Queues
- **Difficulty:** beginner
- **Prerequisites:** arrays-and-memory-layout, linked-lists-fundamentals
- **Objectives:**
  - Understand LIFO and FIFO abstractions.
  - Implement stacks and queues using arrays and linked lists.
  - Apply monotonic stack and queue patterns.
  - Use stacks for expression evaluation and parenthesis matching.
- **Key concepts:** LIFO, FIFO, monotonic stack, monotonic queue, deque, expression evaluation
- **Misconceptions:** Stacks and queues are distinct data structures (a deque can serve as both); Python's `list` is a poor queue (use `collections.deque`).
- **Interview relevance:** Valid parentheses, min stack, daily temperatures, sliding window maximum. BFS uses a queue; DFS uses a stack.
- **Assessment types:** mcq, code-output, debug
- **Exercises:** Implement a min-stack with O(1) getMin (M5.2)
- **References:** CLRS Ch. 10; Sedgewick §1.3; Python collections.deque docs
- **Priority:** P0
- **Runtime:** none

### Trees and Binary Search Trees

#### `trees-and-binary-search-trees`
- **Title:** Trees and Binary Search Trees
- **Difficulty:** beginner
- **Prerequisites:** stacks-and-queues, linked-lists-fundamentals
- **Objectives:**
  - Understand tree terminology (root, leaf, height, depth, balanced).
  - Implement BST insert, search, delete.
  - Perform inorder, preorder, postorder, level-order traversals.
  - Understand BST property and its implications.
- **Key concepts:** binary tree, BST property, tree traversals, balanced vs unbalanced, height
- **Misconceptions:** A BST is always balanced (it isn't — worst case is a linked list); inorder traversal of a BST gives sorted output (this IS correct and should be emphasised).
- **Interview relevance:** Validate BST, lowest common ancestor, tree traversals, serialize/deserialize. Trees are extremely common in interviews.
- **Assessment types:** mcq, code-output, debug, perf
- **Exercises:** Implement BST insert/search/delete (M5.2)
- **References:** CLRS Ch. 12; Sedgewick §3.2–3.3; Wikipedia Binary search tree
- **Priority:** P0
- **Runtime:** none

#### `balanced-trees-and-self-balancing`
- **Title:** Balanced Trees and Self-Balancing
- **Difficulty:** intermediate
- **Prerequisites:** trees-and-binary-search-trees
- **Objectives:**
  - Understand why balancing matters (O(log n) guarantee).
  - Explain AVL rotations and red-black tree properties conceptually.
  - Know when sorted maps (TreeMap, std::map) are preferred over hash maps.
  - Understand B-trees and their relevance to databases.
- **Key concepts:** AVL trees, red-black trees, rotations, B-trees, balanced BST guarantees
- **Misconceptions:** You need to implement AVL/RB-trees from scratch in interviews (you rarely do — understanding properties is enough); B-trees are only for databases (they're used in filesystems too).
- **Interview relevance:** "When would you use a TreeMap instead of a HashMap?" Range queries, ordered iteration, database index discussions.
- **Assessment types:** mcq, perf, scenario
- **Exercises:** none
- **References:** CLRS Ch. 13 (Red-Black), Ch. 18 (B-Trees); Sedgewick §3.3
- **Priority:** P1
- **Runtime:** none

### Graphs

#### `graph-representations-and-traversals`
- **Title:** Graph Representations and Traversals
- **Difficulty:** intermediate
- **Prerequisites:** stacks-and-queues, hash-maps-and-sets
- **Objectives:**
  - Represent graphs as adjacency lists and adjacency matrices.
  - Implement BFS and DFS iteratively and recursively.
  - Detect cycles in directed and undirected graphs.
  - Analyze graph algorithm complexity in terms of V and E.
- **Key concepts:** adjacency list, adjacency matrix, BFS, DFS, cycle detection, connected components
- **Misconceptions:** BFS always uses less memory than DFS (depends on graph shape); DFS finds shortest paths (it doesn't — BFS does in unweighted graphs).
- **Interview relevance:** Number of islands, clone graph, course schedule, word ladder. BFS/DFS is the foundation for most graph problems.
- **Assessment types:** mcq, code-output, debug, perf
- **Exercises:** Implement BFS/DFS with cycle detection (M5.2)
- **References:** CLRS Ch. 22; Sedgewick §4.1–4.2; Wikipedia Graph traversal
- **Priority:** P0
- **Runtime:** none

#### `shortest-paths-and-weighted-graphs`
- **Title:** Shortest Paths and Weighted Graphs
- **Difficulty:** intermediate
- **Prerequisites:** graph-representations-and-traversals
- **Objectives:**
  - Implement Dijkstra's algorithm with a priority queue.
  - Understand Bellman-Ford for negative weights.
  - Apply shortest-path algorithms to interview problems.
  - Distinguish single-source from all-pairs shortest paths.
- **Key concepts:** Dijkstra, Bellman-Ford, priority queue, negative cycles, relaxation
- **Misconceptions:** Dijkstra works with negative weights (it doesn't); BFS finds shortest paths in weighted graphs (only unweighted).
- **Interview relevance:** Network delay time, cheapest flights within K stops, path with minimum effort. Dijkstra is the most-tested graph algorithm.
- **Assessment types:** mcq, code-output, perf, scenario
- **Exercises:** none
- **References:** CLRS Ch. 24; Sedgewick §4.4; Wikipedia Dijkstra's algorithm
- **Priority:** P1
- **Runtime:** none

#### `topological-sort-and-dag-problems`
- **Title:** Topological Sort and DAG Problems
- **Difficulty:** intermediate
- **Prerequisites:** graph-representations-and-traversals
- **Objectives:**
  - Implement topological sort using DFS and Kahn's algorithm (BFS).
  - Detect cycles in directed graphs using topological sort.
  - Apply to dependency resolution and scheduling problems.
- **Key concepts:** topological order, DAG, Kahn's algorithm, DFS-based topological sort, indegree
- **Misconceptions:** Topological sort works on graphs with cycles (it doesn't — cycles make it impossible); there is always exactly one topological order (many may exist).
- **Interview relevance:** Course schedule, alien dictionary, build order. Topological sort is a standard interview pattern for dependency problems.
- **Assessment types:** mcq, code-output, debug
- **Exercises:** none
- **References:** CLRS Ch. 22.4; Sedgewick §4.2; Wikipedia Topological sorting
- **Priority:** P1
- **Runtime:** none

### Heaps and Priority Queues

#### `heaps-and-priority-queues`
- **Title:** Heaps and Priority Queues
- **Difficulty:** intermediate
- **Prerequisites:** trees-and-binary-search-trees, arrays-and-memory-layout
- **Objectives:**
  - Understand binary heap property (min-heap, max-heap).
  - Implement heap operations: insert O(log n), extract-min O(log n), heapify O(n).
  - Use priority queues for top-K, merge-K-sorted, and median-finding problems.
  - Understand the array representation of a binary heap.
- **Key concepts:** binary heap, heap property, heapify, priority queue, top-K pattern
- **Misconceptions:** Heapify is O(n log n) (it's O(n)); a heap is a sorted array (it's partially ordered).
- **Interview relevance:** Kth largest element, merge K sorted lists, find median from data stream, meeting rooms II.
- **Assessment types:** mcq, code-output, perf
- **Exercises:** Implement a binary heap from scratch (M5.2)
- **References:** CLRS Ch. 6; Sedgewick §2.4; Python heapq documentation
- **Priority:** P0
- **Runtime:** none

### Sorting and Searching

#### `sorting-algorithms`
- **Title:** Sorting Algorithms
- **Difficulty:** beginner
- **Prerequisites:** arrays-and-memory-layout, big-o-complexity-analysis
- **Objectives:**
  - Implement and analyze merge sort and quicksort.
  - Understand comparison sort lower bound Ω(n log n).
  - Know when to use counting sort, radix sort, bucket sort.
  - Understand stability and in-place properties.
- **Key concepts:** merge sort, quicksort, partition, stability, in-place, comparison lower bound, counting sort
- **Misconceptions:** Quicksort is always O(n log n) (worst case O(n²)); merge sort is always better (quicksort has better cache performance in practice).
- **Interview relevance:** Sort colors, merge intervals, sort by custom comparator. Understanding sorting trade-offs is fundamental.
- **Assessment types:** mcq, code-output, perf, debug
- **Exercises:** Implement merge sort and quicksort (M5.2)
- **References:** CLRS Ch. 7–8; Sedgewick §2.1–2.3; Wikipedia Sorting algorithm
- **Priority:** P0
- **Runtime:** none

#### `binary-search-and-search-patterns`
- **Title:** Binary Search and Search Patterns
- **Difficulty:** intermediate
- **Prerequisites:** sorting-algorithms, arrays-and-memory-layout
- **Objectives:**
  - Implement correct binary search (open/closed intervals, off-by-one avoidance).
  - Apply binary search to rotated arrays, matrix search, and answer-space problems.
  - Understand binary search on answer space (minimize maximum, capacity problems).
- **Key concepts:** binary search, half-open intervals, search on sorted arrays, search on answer space, lower/upper bound
- **Misconceptions:** Binary search only works on sorted arrays (it works on any monotonic predicate); off-by-one errors are minor (they cause infinite loops or wrong answers).
- **Interview relevance:** Search in rotated sorted array, find first/last position, koko eating bananas, capacity to ship packages.
- **Assessment types:** mcq, code-output, debug
- **Exercises:** none
- **References:** CLRS Ch. 2.3; Sedgewick §1.1; Wikipedia Binary search algorithm
- **Priority:** P0
- **Runtime:** none

### Dynamic Programming

#### `dynamic-programming-foundations`
- **Title:** Dynamic Programming Foundations
- **Difficulty:** intermediate
- **Prerequisites:** big-o-complexity-analysis, sorting-algorithms
- **Objectives:**
  - Identify overlapping subproblems and optimal substructure.
  - Implement top-down (memoization) and bottom-up (tabulation) approaches.
  - Analyze DP time and space complexity.
  - Solve 1D DP problems (climbing stairs, house robber, coin change).
- **Key concepts:** overlapping subproblems, optimal substructure, memoization, tabulation, state definition
- **Misconceptions:** DP is just recursion with caching (the state definition and transition are the hard parts); DP always needs a 2D table (many problems are 1D).
- **Interview relevance:** Climbing stairs, house robber, coin change, longest increasing subsequence. DP is one of the most-tested categories.
- **Assessment types:** mcq, code-output, perf, debug
- **Exercises:** none
- **References:** CLRS Ch. 15; Sedgewick §dynamic programming; Wikipedia Dynamic programming
- **Priority:** P0
- **Runtime:** none

#### `dynamic-programming-patterns`
- **Title:** Dynamic Programming Patterns
- **Difficulty:** advanced
- **Prerequisites:** dynamic-programming-foundations
- **Objectives:**
  - Solve 2D DP problems (unique paths, edit distance, longest common subsequence).
  - Apply knapsack pattern (0/1 knapsack, partition equal subset sum).
  - Recognize interval DP and bitmask DP patterns.
  - Optimize space from O(n²) to O(n) where possible.
- **Key concepts:** 2D DP, knapsack, edit distance, LCS, interval DP, space optimization
- **Misconceptions:** Every DP problem needs a 2D table (many can be space-optimized to 1D); brute force is never acceptable (sometimes exponential is the only option for NP-hard problems).
- **Interview relevance:** Edit distance, longest common subsequence, 0/1 knapsack variants, word break, decode ways.
- **Assessment types:** mcq, code-output, perf, scenario
- **Exercises:** none
- **References:** CLRS Ch. 15; Dasgupta et al. Algorithms Ch. 6; competitive programming references
- **Priority:** P1
- **Runtime:** none

### Recursion and Backtracking

#### `recursion-and-backtracking`
- **Title:** Recursion and Backtracking
- **Difficulty:** intermediate
- **Prerequisites:** trees-and-binary-search-trees, stacks-and-queues
- **Objectives:**
  - Understand call stack mechanics and stack overflow.
  - Implement recursive tree traversals and divide-and-conquer.
  - Apply backtracking template (choose/explore/unchoose).
  - Prune search space to avoid TLE.
- **Key concepts:** recursion, call stack, base case, backtracking template, pruning, permutations, combinations
- **Misconceptions:** Recursion is always inefficient (tail-call optimization and memoization help); backtracking explores all possibilities (pruning eliminates branches).
- **Interview relevance:** Subsets, permutations, N-queens, word search, generate parentheses. Backtracking is a core pattern.
- **Assessment types:** mcq, code-output, debug, perf
- **Exercises:** none
- **References:** CLRS Ch. 4 (divide-and-conquer); Skiena Ch. 7; Wikipedia Backtracking
- **Priority:** P0
- **Runtime:** none

### Bit Manipulation

#### `bit-manipulation`
- **Title:** Bit Manipulation
- **Difficulty:** intermediate
- **Prerequisites:** big-o-complexity-analysis
- **Objectives:**
  - Understand bitwise operators (AND, OR, XOR, NOT, shifts).
  - Apply XOR for single-number problems.
  - Use bitmasks for subset representation.
  - Know two's complement representation.
- **Key concepts:** bitwise operators, XOR properties, bitmask, two's complement, bit counting
- **Misconceptions:** XOR is commutative but not useful (it's the foundation for many elegant solutions); bit manipulation is only for low-level code (it appears in interviews regularly).
- **Interview relevance:** Single number, counting bits, power of two, reverse bits. Bit manipulation is a distinct interview category.
- **Assessment types:** mcq, code-output, debug
- **Exercises:** none
- **References:** CLRS Ch. 2 (number representations); Hacker's Delight; Wikipedia Bitwise operation
- **Priority:** P1
- **Runtime:** none

### Tries

#### `tries`
- **Title:** Tries (Prefix Trees)
- **Difficulty:** intermediate
- **Prerequisites:** trees-and-binary-search-trees, hash-maps-and-sets
- **Objectives:**
  - Implement a trie with insert, search, and startsWith.
  - Understand space-time trade-offs vs hash maps for prefix operations.
  - Apply tries to autocomplete and word search problems.
- **Key concepts:** prefix tree, trie node, shared prefixes, space vs time trade-off, compressed trie
- **Misconceptions:** Tries are always more efficient than hash maps (they use more memory for short, diverse keys); trie lookup is O(1) (it's O(m) where m is key length).
- **Interview relevance:** Implement trie, word search II, design autocomplete system. Tries appear in medium-to-hard problems.
- **Assessment types:** mcq, code-output, perf
- **Exercises:** Implement a trie (M5.2)
- **References:** CLRS (not covered — use Sedgewick §5.2); Sedgewick §5.2; Wikipedia Trie
- **Priority:** P1
- **Runtime:** none

### Union-Find and Disjoint Sets

#### `union-find`
- **Title:** Union-Find (Disjoint Sets)
- **Difficulty:** intermediate
- **Prerequisites:** graph-representations-and-traversals
- **Objectives:**
  - Implement union-find with path compression and union by rank.
  - Analyze near-O(1) amortized complexity (inverse Ackermann).
  - Apply to connected components and Kruskal's MST.
- **Key concepts:** disjoint sets, find with path compression, union by rank, amortized inverse Ackermann, connected components
- **Misconceptions:** Union-find is O(1) per operation (it's O(α(n)) amortized, effectively constant but technically not); union-find can answer shortest-path queries (it only tracks connectivity).
- **Interview relevance:** Number of connected components, redundant connection, accounts merge, earliest moment when everyone becomes friends.
- **Assessment types:** mcq, code-output, perf
- **Exercises:** Implement union-find (M5.2)
- **References:** CLRS Ch. 21; Sedgewick §1.5; Wikipedia Disjoint-set data structure
- **Priority:** P1
- **Runtime:** none

### Sliding Window and Two Pointers

#### `sliding-window-and-two-pointers`
- **Title:** Sliding Window and Two Pointers
- **Difficulty:** intermediate
- **Prerequisites:** arrays-and-memory-layout, hash-maps-and-sets
- **Objectives:**
  - Identify problems solvable with fixed-size and variable-size sliding windows.
  - Apply two-pointer technique on sorted arrays and linked lists.
  - Combine hash maps with sliding windows for character frequency problems.
- **Key concepts:** sliding window, two pointers, window expansion/contraction, frequency map, sorted array technique
- **Misconceptions:** Sliding window and two pointers are the same thing (they overlap but sliding window specifically tracks a contiguous range); the window always moves right (it can shrink from the left).
- **Interview relevance:** Minimum window substring, longest substring without repeating characters, container with most water, 3Sum.
- **Assessment types:** mcq, code-output, debug, perf
- **Exercises:** none
- **References:** no canonical textbook — use Skiena Ch. 3; competitive programming resources
- **Priority:** P0
- **Runtime:** none

### Computer Architecture

#### `computer-architecture-fundamentals`
- **Title:** Computer Architecture Fundamentals
- **Difficulty:** intermediate
- **Prerequisites:** big-o-complexity-analysis
- **Objectives:**
  - Understand CPU pipeline, registers, and instruction execution.
  - Explain memory hierarchy (registers, L1/L2/L3 cache, DRAM, disk).
  - Understand cache lines, spatial/temporal locality, and cache misses.
  - Explain branch prediction and its performance implications.
- **Key concepts:** CPU pipeline, registers, L1/L2/L3 cache, cache lines, spatial locality, temporal locality, branch prediction, speculative execution
- **Misconceptions:** All memory accesses have equal cost (cache hierarchy creates 100-1000x differences); branch prediction doesn't matter for high-level code (it does — sorting can affect branch prediction).
- **Interview relevance:** "Why is accessing an array faster than a linked list?" Cache-aware algorithm design. Performance reasoning questions.
- **Assessment types:** mcq, perf, scenario
- **Exercises:** none
- **References:** Bryant & O'Hallaron Ch. 5–6; Hennessy & Patterson Computer Architecture Ch. 2; Wikipedia CPU cache
- **Priority:** P0
- **Runtime:** none

### Processes and Threads

#### `processes-and-threads` (exists)
- **Title:** Processes and Threads
- **Difficulty:** intermediate
- **Prerequisites:** computer-architecture-fundamentals
- **Objectives:**
  - Distinguish processes and threads (address space isolation vs shared memory).
  - Understand CPU scheduling algorithms and context switch costs.
  - Explain synchronization primitives and deadlock conditions.
  - Apply to interview scenarios (single-threaded vs multi-threaded architectures).
- **Key concepts:** process, thread, PCB, context switch, TLB, PCID, scheduling, mutex, semaphore, deadlock, Coffman conditions
- **Misconceptions:** Process context switches always flush the TLB (PCID/ASID mitigate this); CPU pinning eliminates all context switches (it reduces but doesn't eliminate).
- **Interview relevance:** "Process vs thread?" "What is a deadlock?" System design questions about threading models.
- **Assessment types:** mcq, code-output, perf, scenario
- **Exercises:** none
- **References:** Silberschatz OS Concepts Ch. 3–7; Tanenbaum Modern OS Ch. 2–6; Linux man pages
- **Priority:** P0
- **Runtime:** none

#### `virtual-memory-and-paging`
- **Title:** Virtual Memory and Paging
- **Difficulty:** intermediate
- **Prerequisites:** processes-and-threads, computer-architecture-fundamentals
- **Objectives:**
  - Understand virtual-to-physical address translation.
  - Explain page tables, TLB, and page faults.
  - Understand demand paging and thrashing.
  - Know how memory-mapped files work.
- **Key concepts:** virtual memory, page table, TLB, page fault, demand paging, thrashing, mmap
- **Misconceptions:** Virtual memory means swap (virtual memory is the abstraction; swap is one mechanism); page faults are always bad (minor faults for lazy allocation are normal).
- **Interview relevance:** "How does virtual memory work?" Memory management in system design. Understanding memory-mapped I/O for performance.
- **Assessment types:** mcq, scenario
- **Exercises:** none
- **References:** Silberschatz OS Concepts Ch. 9–10; Bryant & O'Hallaron Ch. 9; Wikipedia Virtual memory
- **Priority:** P0
- **Runtime:** none

### Networking

#### `tcp-and-udp` (exists)
- **Title:** TCP and UDP
- **Difficulty:** intermediate
- **Prerequisites:** processes-and-threads
- **Objectives:**
  - Understand TCP's reliable byte-stream delivery (handshake, flow/congestion control).
  - Understand UDP's lightweight datagram model.
  - Compare TCP and UDP trade-offs for different use cases.
  - Write basic socket programs.
- **Key concepts:** TCP, UDP, three-way handshake, flow control, congestion control, sockets, byte stream
- **Misconceptions:** TCP delivers segments (it delivers a byte stream); all market data tolerates loss (incremental order-book updates do not).
- **Interview relevance:** "TCP vs UDP?" Socket programming. System design discussions about protocol choice.
- **Assessment types:** mcq, code-output, perf, scenario
- **Exercises:** none
- **References:** Fall & Stevens TCP/IP Illustrated Vol. 1; Kurose & Ross Ch. 3; RFCs 793, 768
- **Priority:** P0
- **Runtime:** none

#### `http-dns-and-tls`
- **Title:** HTTP, DNS, and TLS
- **Difficulty:** intermediate
- **Prerequisites:** tcp-and-udp
- **Objectives:**
  - Understand HTTP request/response cycle, methods, status codes, headers.
  - Explain DNS resolution (recursive, iterative, caching, TTL).
  - Understand TLS handshake and certificate chain at a conceptual level.
  - Know HTTP/2 and HTTP/3 improvements.
- **Key concepts:** HTTP methods, status codes, DNS resolution, DNS caching, TLS handshake, HTTPS, HTTP/2, HTTP/3 (QUIC)
- **Misconceptions:** DNS lookups are instantaneous (they involve multiple hops and caching); HTTPS is significantly slower than HTTP (TLS 1.3 and session resumption minimize overhead).
- **Interview relevance:** "What happens when you type a URL in a browser?" Every system design interview involves HTTP and DNS.
- **Assessment types:** mcq, scenario
- **Exercises:** none
- **References:** Kurose & Ross Ch. 2; RFC 7230–7235 (HTTP/1.1); Wikipedia DNS
- **Priority:** P0
- **Runtime:** none

### Database Fundamentals

#### `database-indexes-and-query-execution`
- **Title:** Database Indexes and Query Execution
- **Difficulty:** intermediate
- **Prerequisites:** trees-and-binary-search-trees, hash-maps-and-sets
- **Objectives:**
  - Understand B-tree and hash index structures.
  - Explain how the query optimizer uses indexes.
  - Analyze query execution plans (sequential scan vs index scan).
  - Design effective indexes for common query patterns.
- **Key concepts:** B-tree index, hash index, composite index, covering index, query plan, sequential scan, index scan
- **Misconceptions:** More indexes are always better (indexes slow writes and consume storage); the database always uses an index if one exists (the optimizer may choose a full scan for small tables).
- **Interview relevance:** "How would you optimize this query?" Database design questions in system design interviews.
- **Assessment types:** mcq, perf, scenario
- **Exercises:** none
- **References:** Kleppmann DDIA Ch. 3; Ramakrishnan & Gehrke Ch. 8–10; PostgreSQL EXPLAIN documentation
- **Priority:** P1
- **Runtime:** none

#### `transactions-and-isolation`
- **Title:** Transactions, ACID, and Isolation Levels
- **Difficulty:** intermediate
- **Prerequisites:** database-indexes-and-query-execution
- **Objectives:**
  - Explain ACID properties and what each guarantees.
  - Understand isolation levels (read uncommitted, read committed, repeatable read, serializable).
  - Explain common anomalies (dirty reads, non-repeatable reads, phantom reads).
  - Know how MVCC enables concurrency.
- **Key concepts:** ACID, isolation levels, dirty read, phantom read, MVCC, write-ahead log, two-phase commit
- **Misconceptions:** "Serializable" means transactions execute one at a time (it means they behave AS IF they did); ACID guarantees are free (higher isolation = lower concurrency).
- **Interview relevance:** "What isolation level would you choose?" Transaction design in payment systems, inventory management.
- **Assessment types:** mcq, scenario, debug
- **Exercises:** none
- **References:** Kleppmann DDIA Ch. 7; Ramakrishnan & Gehrke Ch. 16; Wikipedia ACID
- **Priority:** P1
- **Runtime:** none

### Software Engineering Fundamentals

#### `oop-and-solid-principles`
- **Title:** OOP and SOLID Principles
- **Difficulty:** beginner
- **Prerequisites:** none
- **Objectives:**
  - Explain encapsulation, inheritance, polymorphism, and abstraction.
  - Understand SOLID principles with concrete examples.
  - Recognize when inheritance vs composition is appropriate.
  - Apply OOP reasoning to design questions.
- **Key concepts:** encapsulation, inheritance, polymorphism, abstraction, SRP, OCP, LSP, ISP, DIP, composition over inheritance
- **Misconceptions:** Inheritance is always good (deep hierarchies are fragile — prefer composition); OOP means using classes everywhere (functional approaches are often simpler).
- **Interview relevance:** "Explain SOLID principles." OOP design questions. Foundation for design pattern discussions.
- **Assessment types:** mcq, scenario
- **Exercises:** none
- **References:** Martin, Clean Code; Gamma et al., Design Patterns; Wikipedia SOLID
- **Priority:** P0
- **Runtime:** none

#### `design-patterns`
- **Title:** Essential Design Patterns
- **Difficulty:** intermediate
- **Prerequisites:** oop-and-solid-principles
- **Objectives:**
  - Understand and apply strategy, observer, factory, singleton, and decorator patterns.
  - Recognize pattern applicability in real code.
  - Know when patterns are overkill.
- **Key concepts:** strategy, observer, factory method, abstract factory, singleton, decorator, adapter, iterator
- **Misconceptions:** Every problem needs a design pattern (most don't); singleton is a good default (it introduces global state and testability problems).
- **Interview relevance:** "Describe a design pattern you've used." Object-oriented design problems.
- **Assessment types:** mcq, scenario
- **Exercises:** none
- **References:** Gamma et al., Design Patterns; Fowler, Patterns of Enterprise Application Architecture; Wikipedia Software design pattern
- **Priority:** P2
- **Runtime:** none

#### `testing-fundamentals`
- **Title:** Testing Fundamentals
- **Difficulty:** beginner
- **Prerequisites:** none
- **Objectives:**
  - Understand unit, integration, and end-to-end testing.
  - Write effective test cases (boundary values, equivalence classes).
  - Understand test doubles (mocks, stubs, fakes).
  - Apply TDD concepts at a high level.
- **Key concepts:** unit testing, integration testing, test doubles, boundary testing, code coverage, TDD
- **Misconceptions:** 100% code coverage means no bugs (coverage measures execution, not correctness); mocks are always good (over-mocking makes tests brittle).
- **Interview relevance:** "How would you test this function?" Testing strategy discussions. QA-focused interviews.
- **Assessment types:** mcq, scenario
- **Exercises:** none
- **References:** Beck, Test Driven Development; Fowler, Refactoring; Wikipedia Software testing
- **Priority:** P2
- **Runtime:** none

---

## System Design

### Requirements and Capacity Estimation

#### `requirements-and-capacity-estimation` (exists)
- **Title:** Requirements and Capacity Estimation
- **Difficulty:** beginner
- **Prerequisites:** none
- **Objectives:**
  - Distinguish functional and non-functional requirements.
  - Perform back-of-the-envelope calculations (QPS, storage, bandwidth).
  - Apply Jeff Dean's latency numbers for design reasoning.
  - Structure the opening phase of a system design interview.
- **Key concepts:** functional vs non-functional requirements, BOTE estimation, DAU to QPS, latency numbers, peak vs average
- **Misconceptions:** Exact numbers matter (order of magnitude is sufficient); requirements gathering is optional (it defines the design space).
- **Interview relevance:** Every system design interview starts with requirements and estimation. This is the framework.
- **Assessment types:** mcq, scenario
- **Exercises:** none
- **References:** Alex Xu System Design Interview Vol. 1 Ch. 2; Jeff Dean latency numbers; Kleppmann DDIA Ch. 1
- **Priority:** P0
- **Runtime:** none

### Latency and Throughput

#### `latency-and-throughput` (exists)
- **Title:** Latency and Throughput
- **Difficulty:** beginner
- **Prerequisites:** requirements-and-capacity-estimation
- **Objectives:**
  - Define latency, throughput, and bandwidth with correct terminology.
  - Understand percentiles and tail latency (p50/p95/p99).
  - Apply Little's Law for capacity estimation.
  - Reason about latency-throughput trade-offs (batching, pipelining).
- **Key concepts:** latency, throughput, bandwidth, percentiles, tail latency, Little's Law, batching, SLOs
- **Misconceptions:** Average latency is a good metric (p99 matters more for user experience); caching fixes tail latency (it usually doesn't).
- **Interview relevance:** Latency budgets in system design, SLO definition, capacity planning, HFT latency discussions.
- **Assessment types:** mcq, scenario, perf
- **Exercises:** none
- **References:** Dean & Barroso "The Tail at Scale" (CACM 2013); Little's Law (1961); Kleppmann DDIA Ch. 1
- **Priority:** P0
- **Runtime:** none

### Networking and Proxies

#### `load-balancing` (exists)
- **Title:** Load Balancing
- **Difficulty:** intermediate
- **Prerequisites:** latency-and-throughput
- **Objectives:**
  - Explain load balancing algorithms (round robin, weighted, least connections, consistent hashing).
  - Distinguish L4 (packet-forwarding/TCP-proxy) from L7 load balancing.
  - Understand health checks, failover, and GSLB.
  - Reason about sticky sessions and their trade-offs.
- **Key concepts:** load balancing algorithms, L4 vs L7, consistent hashing, health checks, GSLB, sticky sessions
- **Misconceptions:** Geographic proximity equals lowest latency (network topology matters); L4 is always faster than L7 (depends on implementation model).
- **Interview relevance:** Load balancers appear in every system design diagram. "How would you distribute traffic?"
- **Assessment types:** mcq, scenario
- **Exercises:** none
- **References:** Kleppmann DDIA Ch. 1; Karger et al. Consistent Hashing (STOC 1997); NGINX/HAProxy docs
- **Priority:** P0
- **Runtime:** none

#### `api-gateways-and-reverse-proxies`
- **Title:** API Gateways and Reverse Proxies
- **Difficulty:** intermediate
- **Prerequisites:** load-balancing, http-dns-and-tls
- **Objectives:**
  - Understand reverse proxy functionality (TLS termination, compression, caching).
  - Explain API gateway patterns (rate limiting, authentication, request routing).
  - Compare API gateway vs service mesh approaches.
- **Key concepts:** reverse proxy, API gateway, TLS termination, rate limiting, request routing, service mesh
- **Misconceptions:** An API gateway and a load balancer are the same (gateways add application-level logic); every microservice needs an API gateway (simple architectures don't).
- **Interview relevance:** "Where does rate limiting happen?" API design discussions. Microservice architecture patterns.
- **Assessment types:** mcq, scenario
- **Exercises:** none
- **References:** NGINX documentation; Kong API gateway docs; Wikipedia Reverse proxy
- **Priority:** P1
- **Runtime:** none

### Caching Strategies

#### `caching-strategies` (exists)
- **Title:** Caching Strategies
- **Difficulty:** intermediate
- **Prerequisites:** latency-and-throughput
- **Objectives:**
  - Explain cache-aside, read-through, write-through, write-behind, write-around patterns.
  - Compare eviction policies (LRU, LFU, FIFO, TTL).
  - Understand distributed caching (Redis, Memcached, consistent hashing).
  - Reason about cache invalidation and thundering herd mitigation.
- **Key concepts:** cache-aside, write-through, LRU, LFU, Redis, Memcached, consistent hashing, TTL, cache stampede
- **Misconceptions:** Caching makes everything faster (write-heavy workloads get little benefit); cache.delete + TTL eliminates all stale-read races (a repopulation window remains).
- **Interview relevance:** Caching is discussed in nearly every system design interview. "Where would you add caching?"
- **Assessment types:** mcq, perf, scenario, debug
- **Exercises:** none
- **References:** Kleppmann DDIA Ch. 5; Nishtala et al. Scaling Memcache at Facebook (NSDI 2013); Redis docs
- **Priority:** P0
- **Runtime:** none

#### `cdn-and-edge-caching`
- **Title:** CDN and Edge Caching
- **Difficulty:** intermediate
- **Prerequisites:** caching-strategies, http-dns-and-tls
- **Objectives:**
  - Understand CDN architecture (PoPs, origin pull, push).
  - Explain cache-control headers and browser caching.
  - Reason about cache invalidation at the edge.
  - Know when CDNs help and when they don't.
- **Key concepts:** CDN, PoP, origin pull, cache-control headers, ETag, stale-while-revalidate, edge compute
- **Misconceptions:** CDNs only cache static files (they can cache API responses too); CDN invalidation is instant (propagation takes seconds to minutes).
- **Interview relevance:** "How would you serve images to users globally?" Static content delivery in system design.
- **Assessment types:** mcq, scenario
- **Exercises:** none
- **References:** Cloudflare learning center; AWS CloudFront docs; Wikipedia CDN
- **Priority:** P1
- **Runtime:** none

### Database Replication and Partitioning

#### `database-replication-and-partitioning` (exists)
- **Title:** Database Replication and Partitioning
- **Difficulty:** intermediate
- **Prerequisites:** caching-strategies
- **Objectives:**
  - Understand replication types (leader-follower, multi-leader, leaderless) and sync levels.
  - Explain replication lag, read-after-write consistency, and conflict resolution.
  - Apply partitioning strategies (range, hash, directory).
  - Reason about hotspots, rebalancing, and cross-partition queries.
- **Key concepts:** replication, sync vs async, partition/shard, range partitioning, hash partitioning, hotspot, rebalancing
- **Misconceptions:** Synchronous replication means the follower has applied the write (it may only mean acknowledged); hash partitioning is always better than range (range enables efficient scans).
- **Interview relevance:** "How would you scale the database?" Sharding strategy discussions. Consistency trade-offs.
- **Assessment types:** mcq, perf, scenario
- **Exercises:** none
- **References:** Kleppmann DDIA Ch. 5–6; Karger et al. Consistent Hashing; Cassandra architecture docs
- **Priority:** P0
- **Runtime:** none

#### `sql-vs-nosql`
- **Title:** SQL vs NoSQL: Choosing the Right Database
- **Difficulty:** intermediate
- **Prerequisites:** database-replication-and-partitioning, database-indexes-and-query-execution
- **Objectives:**
  - Compare relational (SQL) and non-relational (NoSQL) database models.
  - Understand document stores, key-value stores, wide-column stores, and graph databases.
  - Choose the right database for a given workload.
- **Key concepts:** relational model, document store, key-value store, wide-column, graph database, schema flexibility, denormalization
- **Misconceptions:** NoSQL is always faster (it depends on access patterns); SQL can't scale (it can with sharding, read replicas, etc.).
- **Interview relevance:** "SQL or NoSQL for this system?" Database selection is a standard system design decision point.
- **Assessment types:** mcq, scenario
- **Exercises:** none
- **References:** Kleppmann DDIA Ch. 2–3; AWS database selection guide; Wikipedia NoSQL
- **Priority:** P1
- **Runtime:** none

### Distributed Systems Consistency

#### `consistency-models-and-cap-theorem`
- **Title:** Consistency Models and the CAP Theorem
- **Difficulty:** intermediate
- **Prerequisites:** database-replication-and-partitioning
- **Objectives:**
  - Explain CAP theorem and its practical implications.
  - Understand consistency models (strong, eventual, causal).
  - Apply PACELC framework for nuanced trade-off analysis.
  - Reason about consistency requirements for specific systems.
- **Key concepts:** CAP theorem, strong consistency, eventual consistency, causal consistency, linearizability, PACELC
- **Misconceptions:** CAP means you must always choose 2 of 3 (network partitions are not optional — the choice is between C and A during partitions); eventual consistency means data is always stale (it converges).
- **Interview relevance:** "What consistency model would you use?" Trade-off discussions in every distributed system design.
- **Assessment types:** mcq, scenario
- **Exercises:** none
- **References:** Kleppmann DDIA Ch. 9; Brewer, CAP twelve years later (2012); Wikipedia CAP theorem
- **Priority:** P0
- **Runtime:** none

#### `consensus-and-distributed-coordination`
- **Title:** Consensus and Distributed Coordination
- **Difficulty:** advanced
- **Prerequisites:** consistency-models-and-cap-theorem
- **Objectives:**
  - Understand the consensus problem and why it's hard (FLP impossibility).
  - Explain Raft at a conceptual level (leader election, log replication).
  - Know ZooKeeper/etcd for distributed locking and configuration.
  - Understand leader election patterns.
- **Key concepts:** consensus, Raft, Paxos (conceptual), leader election, distributed lock, ZooKeeper, etcd
- **Misconceptions:** Consensus is solved once and for all (it's an ongoing protocol with failure modes); two-phase commit is the same as consensus (2PC blocks on coordinator failure).
- **Interview relevance:** "How do you elect a leader?" Distributed coordination in system design. Senior-level interviews.
- **Assessment types:** mcq, scenario
- **Exercises:** none
- **References:** Ongaro & Ousterhout, In Search of an Understandable Consensus Algorithm (Raft, 2014); Kleppmann DDIA Ch. 8–9; Wikipedia Raft
- **Priority:** P1
- **Runtime:** none

### Asynchronous Systems

#### `message-queues-and-event-streaming`
- **Title:** Message Queues and Event Streaming
- **Difficulty:** intermediate
- **Prerequisites:** latency-and-throughput
- **Objectives:**
  - Distinguish message queues (RabbitMQ) from event streaming (Kafka).
  - Understand pub/sub patterns, consumer groups, and delivery guarantees.
  - Apply async communication for decoupling services.
  - Reason about ordering, deduplication, and dead-letter queues.
- **Key concepts:** message queue, event streaming, pub/sub, Kafka, consumer groups, at-least-once, exactly-once, dead-letter queue
- **Misconceptions:** Kafka is a message queue (it's a distributed log — fundamentally different); at-least-once means messages are always delivered (it means at least once if at all).
- **Interview relevance:** "How would you decouple these services?" Async communication patterns in system design.
- **Assessment types:** mcq, scenario
- **Exercises:** none
- **References:** Kleppmann DDIA Ch. 11; Kafka documentation; Wikipedia Message broker
- **Priority:** P0
- **Runtime:** none

#### `event-driven-architecture`
- **Title:** Event-Driven Architecture
- **Difficulty:** advanced
- **Prerequisites:** message-queues-and-event-streaming
- **Objectives:**
  - Understand event sourcing and CQRS patterns.
  - Explain the outbox pattern for reliable event publishing.
  - Reason about saga orchestration vs choreography.
  - Know change data capture (CDC) for database-to-stream integration.
- **Key concepts:** event sourcing, CQRS, outbox pattern, saga, CDC, eventual consistency
- **Misconceptions:** Event sourcing is always better than CRUD (it adds significant complexity); CQRS requires event sourcing (they are independent patterns).
- **Interview relevance:** Senior system design questions. Payment systems, order processing, audit trails.
- **Assessment types:** mcq, scenario
- **Exercises:** none
- **References:** Kleppmann DDIA Ch. 11–12; Fowler, Event Sourcing; Wikipedia CQRS
- **Priority:** P2
- **Runtime:** none

### Reliability Patterns

#### `retries-idempotency-and-circuit-breakers`
- **Title:** Retries, Idempotency, and Circuit Breakers
- **Difficulty:** intermediate
- **Prerequisites:** message-queues-and-event-streaming, latency-and-throughput
- **Objectives:**
  - Implement retry strategies (exponential backoff, jitter).
  - Design idempotent APIs using idempotency keys.
  - Explain circuit breaker pattern and when to apply it.
  - Reason about failure cascades and bulkhead isolation.
- **Key concepts:** retry, exponential backoff, jitter, idempotency, circuit breaker, bulkhead, timeout
- **Misconceptions:** Retries are always safe (without idempotency, retries can cause duplicate actions); circuit breakers prevent failures (they limit the blast radius of failures).
- **Interview relevance:** "How do you handle failures between services?" Reliability patterns in every distributed system.
- **Assessment types:** mcq, scenario, debug
- **Exercises:** none
- **References:** Nygard, Release It!; AWS architecture best practices; Wikipedia Circuit breaker
- **Priority:** P0
- **Runtime:** none

#### `fault-tolerance-and-graceful-degradation`
- **Title:** Fault Tolerance and Graceful Degradation
- **Difficulty:** advanced
- **Prerequisites:** retries-idempotency-and-circuit-breakers, consistency-models-and-cap-theorem
- **Objectives:**
  - Understand failure modes (crash, omission, Byzantine).
  - Design for graceful degradation (fallbacks, feature flags, read-only mode).
  - Explain chaos engineering principles.
  - Reason about SLAs, SLOs, and error budgets.
- **Key concepts:** failure modes, graceful degradation, fallback, feature flag, chaos engineering, SLA, SLO, error budget
- **Misconceptions:** High availability means zero downtime (99.99% still allows ~52 minutes/year); you should handle all failure modes (Byzantine fault tolerance is rarely practical).
- **Interview relevance:** "How would you make this system fault-tolerant?" Senior-level system design discussions.
- **Assessment types:** mcq, scenario
- **Exercises:** none
- **References:** Nygard, Release It!; Google SRE Book; Wikipedia Fault tolerance
- **Priority:** P1
- **Runtime:** none

### Observability

#### `observability-logging-metrics-tracing`
- **Title:** Observability: Logging, Metrics, and Tracing
- **Difficulty:** intermediate
- **Prerequisites:** retries-idempotency-and-circuit-breakers
- **Objectives:**
  - Distinguish the three pillars of observability (logs, metrics, traces).
  - Design effective logging (structured logs, log levels, correlation IDs).
  - Understand metrics collection (counters, gauges, histograms, RED/USE).
  - Explain distributed tracing (spans, trace context propagation).
- **Key concepts:** structured logging, metrics, distributed tracing, RED method, USE method, SLI, SLO, alert fatigue
- **Misconceptions:** More logging is always better (it adds overhead and storage cost); metrics are only for dashboards (they drive alerting and SLOs).
- **Interview relevance:** "How would you monitor this system?" Observability design in senior-level interviews.
- **Assessment types:** mcq, scenario
- **Exercises:** none
- **References:** Google SRE Book Ch. 6; Sridharan, Distributed Systems Observability; Prometheus documentation
- **Priority:** P1
- **Runtime:** none

### Case Studies

#### `case-study-rate-limiter`
- **Title:** Case Study: Rate Limiter
- **Difficulty:** intermediate
- **Prerequisites:** caching-strategies, load-balancing
- **Objectives:**
  - Design a distributed rate limiter from requirements to architecture.
  - Compare algorithms (token bucket, sliding window, fixed window).
  - Handle edge cases (distributed coordination, race conditions).
- **Key concepts:** rate limiting, token bucket, sliding window log, fixed window counter, Redis-based rate limiting
- **Misconceptions:** A single-machine rate limiter scales (distributed coordination is the hard part); fixed-window counters are precise (they allow burst at window boundaries).
- **Interview relevance:** Classic system design interview question. Tests ability to design a complete system with trade-offs.
- **Assessment types:** mcq, scenario, debug
- **Exercises:** none
- **References:** Alex Xu System Design Interview Vol. 1 Ch. 4; Stripe rate limiting blog; Wikipedia Rate limiting
- **Priority:** P0
- **Runtime:** none

#### `case-study-url-shortener`
- **Title:** Case Study: URL Shortener
- **Difficulty:** beginner
- **Prerequisites:** requirements-and-capacity-estimation, database-replication-and-partitioning
- **Objectives:**
  - Design a URL shortener end-to-end (requirements, API, storage, encoding).
  - Analyze encoding schemes (base62, hash-based, counter-based).
  - Handle collision resolution and custom aliases.
- **Key concepts:** URL encoding, base62, hash collision, read-heavy workload, caching for hot URLs
- **Misconceptions:** MD5/SHA256 alone produces short URLs (they produce long hashes that must be truncated, causing collisions); 301 vs 302 redirects don't matter (they affect analytics and caching).
- **Interview relevance:** Standard system design question for junior/mid-level interviews. Tests structured thinking.
- **Assessment types:** mcq, scenario
- **Exercises:** none
- **References:** Alex Xu System Design Interview Vol. 1 Ch. 8; Wikipedia URL shortening
- **Priority:** P0
- **Runtime:** none

#### `case-study-payment-system`
- **Title:** Case Study: Payment System
- **Difficulty:** advanced
- **Prerequisites:** retries-idempotency-and-circuit-breakers, transactions-and-isolation, message-queues-and-event-streaming
- **Objectives:**
  - Design a payment processing system with idempotency and exactly-once semantics.
  - Handle payment state machines (pending, authorized, captured, refunded, failed).
  - Reason about double-spend prevention and reconciliation.
- **Key concepts:** payment state machine, idempotency key, double-spend prevention, reconciliation, PCI compliance (conceptual)
- **Misconceptions:** Database transactions alone prevent double-spend (distributed coordination is needed); payment systems can use eventual consistency everywhere (money requires strong consistency for certain operations).
- **Interview relevance:** Fintech and payment interviews. Tests understanding of consistency, reliability, and state machines.
- **Assessment types:** scenario
- **Exercises:** none
- **References:** Kleppmann DDIA Ch. 7, 12; Stripe engineering blog; Wikipedia Payment processing
- **Priority:** P1
- **Runtime:** none

#### `case-study-market-data-distribution`
- **Title:** Case Study: Market Data Distribution
- **Difficulty:** advanced
- **Prerequisites:** latency-and-throughput, message-queues-and-event-streaming, tcp-and-udp
- **Objectives:**
  - Design a market data distribution system (publisher → normaliser → distributor → consumer).
  - Distinguish superseding (level-1) from incremental (order-book) updates.
  - Reason about multicast, gap detection, and recovery.
  - Understand sequencing, deduplication, and conflation.
- **Key concepts:** market data feed, multicast, conflation, gap detection, sequence numbers, order book, ticker plant
- **Misconceptions:** All market data can tolerate loss (incremental order-book updates cannot); TCP is too slow for market data (many feeds use TCP with kernel bypass).
- **Interview relevance:** Quant/HFT-specific system design. Tests low-latency design thinking.
- **Assessment types:** scenario
- **Exercises:** none
- **References:** Harris, Trading and Exchanges; CME Group MDP 3.0 docs; Wikipedia Market data
- **Priority:** P1
- **Runtime:** none

#### `case-study-chat-system`
- **Title:** Case Study: Real-Time Chat System
- **Difficulty:** intermediate
- **Prerequisites:** message-queues-and-event-streaming, load-balancing
- **Objectives:**
  - Design a chat system handling 1:1 and group messaging.
  - Choose between polling, long-polling, WebSockets, and SSE.
  - Handle message ordering, delivery receipts, and offline users.
- **Key concepts:** WebSocket, long-polling, fan-out, message ordering, delivery receipts, presence
- **Misconceptions:** WebSockets are always needed (long-polling or SSE suffice for many use cases); message ordering is trivial (distributed ordering is hard).
- **Interview relevance:** Common system design interview question. Tests real-time communication design.
- **Assessment types:** mcq, scenario
- **Exercises:** none
- **References:** Alex Xu System Design Interview Vol. 1 Ch. 12; WhatsApp architecture talks; Wikipedia WebSocket
- **Priority:** P1
- **Runtime:** none

#### `case-study-search-system`
- **Title:** Case Study: Search System
- **Difficulty:** advanced
- **Prerequisites:** database-replication-and-partitioning, caching-strategies
- **Objectives:**
  - Design a text search system (crawling, indexing, ranking, serving).
  - Understand inverted indexes and relevance scoring (TF-IDF, BM25 conceptually).
  - Reason about index partitioning and query fan-out.
- **Key concepts:** inverted index, TF-IDF, index partitioning, query fan-out, typeahead, ranking
- **Misconceptions:** Search is just LIKE queries on a database (purpose-built search engines are needed at scale); indexing is a one-time operation (continuous crawling and re-indexing is needed).
- **Interview relevance:** Search system design is a common senior-level question. Tests distributed data processing.
- **Assessment types:** scenario
- **Exercises:** none
- **References:** Büttcher et al. Information Retrieval; Elasticsearch documentation; Wikipedia Inverted index
- **Priority:** P2
- **Runtime:** none

---

## Modern C++

### Value Categories and Move Semantics

#### `cpp-value-categories`
- **Title:** Value Categories: lvalue, rvalue, and xvalue
- **Difficulty:** beginner
- **Prerequisites:** `cpp-pointers-references-const`
- **Objectives:**
  - Define lvalue, prvalue, and xvalue with concrete examples.
  - Understand reference binding rules (lvalue reference, rvalue reference).
  - Explain why value categories matter for performance and correctness.
  - Read and interpret `decltype` results.
- **Key concepts:** lvalue, prvalue, xvalue, glvalue, rvalue reference, reference binding
- **Misconceptions:** An rvalue reference is always an rvalue (a named rvalue reference is an lvalue); `std::move` moves something (it only casts to rvalue reference).
- **Interview relevance:** "What is an rvalue reference?" Foundational for all move semantics discussion. C++ interviews expect this.
- **Assessment types:** mcq, code-output, ub
- **Exercises:** none
- **References:** cppreference value_category; Meyers Effective Modern C++ Ch. 1; Stroustrup C++ PL §6
- **Priority:** P0
- **Runtime:** cpp20

#### `cpp-move-semantics`
- **Title:** Move Semantics and Copy Elision
- **Difficulty:** intermediate
- **Prerequisites:** cpp-value-categories
- **Objectives:**
  - Implement move constructors and move assignment operators.
  - Understand copy elision (RVO, NRVO) and guaranteed copy elision (C++17).
  - Know the moved-from state: standard library types are guaranteed "valid but unspecified"; user-defined types have no such guarantee unless the author provides it.
  - Write code that benefits from move semantics.
- **Key concepts:** move constructor, move assignment, copy constructor, copy assignment, special member functions (rule of five), copy elision, RVO, NRVO, moved-from state, noexcept on moves
- **Misconceptions:** `std::move` performs a move (it's just a cast — the move happens in the constructor/assignment); you always need to implement move operations (the compiler generates them under certain conditions).
- **Interview relevance:** "Implement a move constructor for this class." "What happens when you return a local by value?" Performance optimization discussions.
- **Assessment types:** mcq, code-output, debug, ub
- **Exercises:** Implement a resource-managing class with move semantics (M5.2)
- **References:** Meyers Effective Modern C++ Ch. 5; cppreference Move constructors; Josuttis Move Semantics
- **Priority:** P0
- **Runtime:** cpp20

#### `cpp-perfect-forwarding`
- **Title:** Perfect Forwarding and Universal References
- **Difficulty:** advanced
- **Prerequisites:** cpp-move-semantics, cpp-templates-basics
- **Objectives:**
  - Understand forwarding references (T&&) and reference collapsing rules.
  - Implement `std::forward` usage patterns.
  - Apply perfect forwarding in factory functions and emplacement.
  - Understand `emplace_back` vs `push_back`.
- **Key concepts:** forwarding reference, reference collapsing, std::forward, emplace, in-place construction
- **Misconceptions:** `T&&` always means rvalue reference (it's a forwarding reference in template context); `emplace_back` is always faster (it can be slower for some types due to explicit constructors).
- **Interview relevance:** "Explain perfect forwarding." Advanced C++ interview topic. Quant firms test this.
- **Assessment types:** mcq, code-output, debug
- **Exercises:** none
- **References:** Meyers Effective Modern C++ Ch. 5–6; cppreference std::forward; Vandevoorde & Josuttis Templates Ch. 15
- **Priority:** P1
- **Runtime:** cpp20

### Memory Model and Object Lifetime

#### `cpp-raii-and-smart-pointers`
- **Title:** RAII and Smart Pointers
- **Difficulty:** beginner
- **Prerequisites:** cpp-value-categories
- **Objectives:**
  - Understand RAII (Resource Acquisition Is Initialization) principle.
  - Use `unique_ptr`, `shared_ptr`, and `weak_ptr` correctly.
  - Know `make_unique`/`make_shared` vs direct `new`.
  - Avoid common pitfalls (circular references, raw `new`/`delete`).
- **Key concepts:** RAII, unique_ptr, shared_ptr, weak_ptr, ownership, reference counting, custom deleters
- **Misconceptions:** `shared_ptr` is always safe (circular references cause leaks); raw pointers are always bad (non-owning raw pointers are fine).
- **Interview relevance:** "Explain RAII." "When would you use shared_ptr vs unique_ptr?" Every C++ interview.
- **Assessment types:** mcq, code-output, debug, ub
- **Exercises:** Implement a simple unique_ptr (M5.2)
- **References:** Meyers Effective Modern C++ Ch. 4; cppreference Smart pointers; Stroustrup C++ PL §13
- **Priority:** P0
- **Runtime:** cpp20

#### `cpp-object-lifetime`
- **Title:** Object Lifetime, Storage Duration, and Destruction Order
- **Difficulty:** intermediate
- **Prerequisites:** cpp-raii-and-smart-pointers
- **Objectives:**
  - Understand storage durations (automatic, static, dynamic, thread-local).
  - Explain construction and destruction order.
  - Understand the static initialization order fiasco.
  - Apply rule of zero/three/five.
- **Key concepts:** storage duration, automatic storage, static storage, construction order, destruction order, rule of zero/three/five, static init order fiasco
- **Misconceptions:** Global objects are initialized in a defined order across TUs (they aren't — this is the static init order fiasco); destructors are called in random order (they're called in reverse construction order within a TU).
- **Interview relevance:** "What order are destructors called?" Lifetime questions in C++ interviews. Resource management design.
- **Assessment types:** mcq, code-output, ub
- **Exercises:** none
- **References:** Stroustrup C++ PL §6, §17; cppreference Storage duration; Meyers Effective C++ Item 4
- **Priority:** P0
- **Runtime:** cpp20

#### `cpp-stack-heap-allocation`
- **Title:** Stack vs Heap Allocation
- **Difficulty:** beginner
- **Prerequisites:** cpp-raii-and-smart-pointers
- **Objectives:**
  - Understand stack frame layout and stack pointer mechanics.
  - Explain heap allocation (malloc/new) and fragmentation.
  - Know when to allocate on the stack vs heap.
  - Understand SSO (small string optimization) and SBO (small buffer optimization).
- **Key concepts:** stack allocation, heap allocation, stack overflow, memory fragmentation, SSO, placement new
- **Misconceptions:** `new` always allocates on the heap (placement new can allocate anywhere); stack allocation is always faster (the difference is nanoseconds — the real win is data locality).
- **Interview relevance:** "Stack vs heap — when do you use each?" Performance reasoning in C++ interviews.
- **Assessment types:** mcq, perf, code-output
- **Exercises:** none
- **References:** Stroustrup C++ PL §11; Bryant & O'Hallaron Ch. 9; cppreference new expression
- **Priority:** P0
- **Runtime:** cpp20

### Pointers, References, and Polymorphism

#### `cpp-pointers-references-const`
- **Title:** Pointers, References, and Const Correctness
- **Difficulty:** beginner
- **Prerequisites:** none
- **Objectives:**
  - Understand pointer arithmetic and array decay.
  - Explain reference semantics (lvalue and rvalue references).
  - Apply const correctness (const member functions, const references, const pointers).
  - Distinguish `const int*`, `int* const`, and `const int* const`.
- **Key concepts:** pointer, reference, array decay, const correctness, pointer-to-const vs const-pointer
- **Misconceptions:** References are "safe pointers" (references can dangle too); `const` makes data immutable (it's a contract, not a physical guarantee — `mutable` and `const_cast` exist); casting away `const` and modifying an originally-`const` object is safe if it compiles (it is undefined behaviour even if the cast succeeds).
- **Interview relevance:** "Explain the difference between a pointer and a reference." Const correctness is expected in production C++ code.
- **Assessment types:** mcq, code-output, ub, debug
- **Exercises:** none
- **References:** Stroustrup C++ PL §7; Meyers Effective C++ Item 3; cppreference const
- **Priority:** P0
- **Runtime:** cpp20

#### `cpp-static-dynamic-polymorphism`
- **Title:** Static and Dynamic Polymorphism
- **Difficulty:** intermediate
- **Prerequisites:** cpp-pointers-references-const
- **Objectives:**
  - Understand virtual functions, vtable layout, and virtual dispatch cost.
  - Explain object slicing and how to prevent it.
  - Compare static (templates/CRTP) vs dynamic (virtual) polymorphism.
  - Apply the override and final keywords.
- **Key concepts:** virtual function, vtable, vptr, object slicing, CRTP, override, final, pure virtual
- **Misconceptions:** Virtual functions have a fixed, predictable cost (the actual overhead is implementation- and workload-dependent — branch prediction, instruction cache state, and inlining barriers all affect it); object slicing is a compiler error (it silently truncates the derived part).
- **Interview relevance:** "What is a vtable?" "Virtual vs template polymorphism trade-offs?" Core C++ interview topic.
- **Assessment types:** mcq, code-output, ub, debug
- **Exercises:** none
- **References:** Stroustrup C++ PL §20–21; Meyers Effective C++ Items 32–39; cppreference virtual
- **Priority:** P0
- **Runtime:** cpp20

### Templates and Type Traits

#### `cpp-templates-basics`
- **Title:** Function and Class Templates
- **Difficulty:** intermediate
- **Prerequisites:** cpp-static-dynamic-polymorphism
- **Objectives:**
  - Write function and class templates.
  - Understand template instantiation, specialization, and partial specialization.
  - Explain template argument deduction.
  - Know SFINAE at a conceptual level.
- **Key concepts:** function template, class template, template specialization, partial specialization, SFINAE, template argument deduction
- **Misconceptions:** Templates are like generics in Java/C# (C++ templates are compile-time code generation, not type erasure); template errors are readable (they're notoriously cryptic — concepts improve this).
- **Interview relevance:** "Write a template function." Template metaprogramming basics. Foundation for understanding STL.
- **Assessment types:** mcq, code-output, debug
- **Exercises:** Implement a generic stack template (M5.2)
- **References:** Vandevoorde & Josuttis Templates; Stroustrup C++ PL §23–26; cppreference Templates
- **Priority:** P0
- **Runtime:** cpp20

#### `cpp-type-traits-and-sfinae`
- **Title:** Type Traits and SFINAE
- **Difficulty:** advanced
- **Prerequisites:** cpp-templates-basics
- **Objectives:**
  - Use `<type_traits>` for compile-time type queries.
  - Understand `std::enable_if` and SFINAE pattern.
  - Apply `if constexpr` for compile-time branching.
  - Write type-safe generic code.
- **Key concepts:** type_traits, is_integral, enable_if, SFINAE, if constexpr, decltype, void_t
- **Misconceptions:** SFINAE is an error (it's "Substitution Failure Is Not An Error" — failed substitutions are silently discarded); you must use SFINAE in modern C++ (concepts in C++20 are preferred).
- **Interview relevance:** Quant-level C++ interviews. "How does enable_if work?" Template library design.
- **Assessment types:** mcq, code-output, debug
- **Exercises:** none
- **References:** Vandevoorde & Josuttis Templates Ch. 19; cppreference type_traits; Meyers Effective Modern C++ Ch. 9
- **Priority:** P1
- **Runtime:** cpp20

#### `cpp-concepts`
- **Title:** C++20 Concepts
- **Difficulty:** intermediate
- **Prerequisites:** cpp-type-traits-and-sfinae
- **Objectives:**
  - Define and use concepts to constrain templates.
  - Understand `requires` expressions and clauses.
  - Write custom concepts for domain-specific constraints.
  - Know standard library concepts (`std::integral`, `std::copyable`, `std::regular`).
- **Key concepts:** concept, requires clause, requires expression, constrained template, concept subsumption
- **Misconceptions:** Concepts are just syntactic sugar for SFINAE (they provide subsumption and much better diagnostics); concepts enforce runtime behaviour (they only check syntax and type constraints).
- **Interview relevance:** Modern C++ competency. "How would you constrain this template?" C++20 interview topics.
- **Assessment types:** mcq, code-output
- **Exercises:** none
- **References:** cppreference Concepts; Stroustrup A Tour of C++ (3rd ed.) Ch. 7; Josuttis C++20 The Complete Guide
- **Priority:** P1
- **Runtime:** cpp20

### Object Layout and Memory

#### `cpp-object-layout`
- **Title:** Object Layout, Alignment, and Padding
- **Difficulty:** intermediate
- **Prerequisites:** cpp-static-dynamic-polymorphism, cpp-stack-heap-allocation
- **Objectives:**
  - Understand struct layout rules (member order, padding, alignment).
  - Use `sizeof`, `alignof`, and `offsetof`.
  - Optimize struct layout for minimal padding.
  - Understand empty base optimization and `[[no_unique_address]]`.
- **Key concepts:** alignment, padding, sizeof, alignof, offsetof, ABI, empty base optimization, no_unique_address
- **Misconceptions:** Struct size equals sum of member sizes (padding is added for alignment); reordering members doesn't matter (it can significantly change struct size).
- **Interview relevance:** "What is the size of this struct?" Cache-aware data structure design. Low-latency engineering.
- **Assessment types:** mcq, code-output, perf
- **Exercises:** none
- **References:** Stroustrup C++ PL §8; cppreference alignof; Drepper What Every Programmer Should Know About Memory
- **Priority:** P0
- **Runtime:** cpp20

#### `cpp-allocators-and-memory-pools`
- **Title:** Custom Allocators and Memory Pools
- **Difficulty:** advanced
- **Prerequisites:** cpp-object-layout, cpp-raii-and-smart-pointers
- **Objectives:**
  - Understand the allocator concept and `std::allocator`.
  - Implement a simple arena/pool allocator.
  - Use `std::pmr` (polymorphic memory resources).
  - Know when custom allocators improve performance.
- **Key concepts:** allocator concept, arena allocator, pool allocator, std::pmr, monotonic_buffer_resource
- **Misconceptions:** Custom allocators are always faster (they add complexity; only use when profiling shows allocation is a bottleneck); `std::pmr` is a replacement for all allocators (it has overhead from virtual dispatch).
- **Interview relevance:** Quant/HFT interviews. "How would you eliminate allocation on the hot path?" Memory pool design.
- **Assessment types:** mcq, perf, scenario
- **Exercises:** Implement a fixed-size pool allocator (M5.2)
- **References:** Lakos et al. Embracing Modern C++ Safely; cppreference std::pmr; Halpern, Allocators (CppCon)
- **Priority:** P1
- **Runtime:** cpp23

### Exception Safety

#### `cpp-exception-safety`
- **Title:** Exception Safety and noexcept
- **Difficulty:** intermediate
- **Prerequisites:** cpp-raii-and-smart-pointers, cpp-move-semantics
- **Objectives:**
  - Understand exception safety guarantees (basic, strong, nothrow).
  - Apply noexcept correctly (move operations, destructors).
  - Know the interaction between noexcept and move semantics.
  - Understand why destructors must not throw.
- **Key concepts:** basic guarantee, strong guarantee, nothrow guarantee, noexcept, exception propagation, stack unwinding
- **Misconceptions:** Exceptions are always slow (the zero-cost model has no overhead when exceptions are not thrown); `noexcept` is optional (it enables important optimizations, especially for move operations in containers).
- **Interview relevance:** "What exception safety guarantee does this function provide?" Production C++ code quality.
- **Assessment types:** mcq, debug, ub
- **Exercises:** none
- **References:** Sutter, Exceptional C++; Meyers Effective Modern C++ Item 14; cppreference noexcept
- **Priority:** P1
- **Runtime:** cpp20

### Translation Units and Build

#### `cpp-compilation-and-linkage`
- **Title:** Translation Units, Linkage, and ODR
- **Difficulty:** intermediate
- **Prerequisites:** cpp-templates-basics
- **Objectives:**
  - Understand translation units, preprocessing, compilation, and linking.
  - Explain internal vs external linkage and the ODR.
  - Diagnose common linker errors (undefined reference, multiple definition).
  - Know header-only vs compiled library trade-offs.
- **Key concepts:** translation unit, linkage, ODR, include guard, forward declaration, linker, ABI
- **Misconceptions:** `#include` is like `import` in Python (it's textual insertion); ODR violations are always caught (many are silent UB).
- **Interview relevance:** "What is an ODR violation?" Build system understanding. C++ compilation model.
- **Assessment types:** mcq, debug
- **Exercises:** none
- **References:** Stroustrup C++ PL §15; cppreference One Definition Rule; Lippman Inside the C++ Object Model
- **Priority:** P0
- **Runtime:** cpp20

### C++20 Features

#### `cpp20-ranges`
- **Title:** C++20 Ranges and Views
- **Difficulty:** intermediate
- **Prerequisites:** cpp-templates-basics, cpp-concepts
- **Objectives:**
  - Understand range concepts and the ranges library.
  - Compose views with pipe syntax.
  - Write lazy, composable data transformations.
  - Know performance characteristics of common views.
- **Key concepts:** range, view, pipe operator, lazy evaluation, transform, filter, take, zip
- **Misconceptions:** Ranges replace all loops (they're best for data transformations, not all control flow); views always improve performance (they can be slower for simple cases due to overhead).
- **Interview relevance:** Modern C++ competency. Code clarity in C++20 codebases.
- **Assessment types:** mcq, code-output
- **Exercises:** none
- **References:** cppreference Ranges; Josuttis C++20 Complete Guide Ch. 6; Niebler range-v3
- **Priority:** P2
- **Runtime:** cpp20

#### `cpp20-coroutines`
- **Title:** C++20 Coroutines
- **Difficulty:** advanced
- **Prerequisites:** cpp20-ranges, cpp-move-semantics
- **Objectives:**
  - Understand coroutine machinery (promise_type, co_await, co_yield, co_return).
  - Implement a simple generator.
  - Know lazy evaluation patterns with coroutines.
  - Understand coroutine frames and suspension.
- **Key concepts:** coroutine, promise_type, co_await, co_yield, awaitable, coroutine handle, coroutine frame
- **Misconceptions:** C++ coroutines are like Go goroutines (C++ coroutines are stackless and don't have a built-in scheduler); coroutines are always faster (the coroutine frame allocation can be costly).
- **Interview relevance:** Advanced C++20 topic. Async I/O design. Generator patterns.
- **Assessment types:** mcq, code-output
- **Exercises:** Implement a generator coroutine (M5.2)
- **References:** cppreference Coroutines; Josuttis C++20 Complete Guide Ch. 14; Lewis Baker cppcoro
- **Priority:** P2
- **Runtime:** cpp20

#### `cpp20-modules-spaceship`
- **Title:** C++20 Modules and Three-Way Comparison
- **Difficulty:** intermediate
- **Prerequisites:** cpp-compilation-and-linkage
- **Objectives:**
  - Understand C++20 modules vs headers.
  - Implement the three-way comparison operator (<=>) and auto-generated relational operators.
  - Know `std::strong_ordering`, `std::weak_ordering`, `std::partial_ordering`.
- **Key concepts:** modules, import, export, three-way comparison, spaceship operator, ordering categories
- **Misconceptions:** Modules are universally supported (compiler and build system support is still evolving); `<=>` replaces all comparison operators (it auto-generates them, but custom overloads are still possible).
- **Interview relevance:** Modern C++20 fluency. Build time optimization understanding.
- **Assessment types:** mcq, code-output
- **Exercises:** none
- **References:** cppreference Modules; cppreference Comparison operators; Josuttis C++20 Complete Guide
- **Priority:** P2
- **Runtime:** cpp20

### C++23 Features

#### `cpp23-features`
- **Title:** C++23 Key Features
- **Difficulty:** advanced
- **Prerequisites:** cpp20-ranges, cpp-concepts
- **Objectives:**
  - Understand `std::expected` for error handling.
  - Use `std::print`/`std::println` for formatted output.
  - Know `std::generator` for coroutine-based generators.
  - Understand deducing `this` and its applications.
- **Key concepts:** std::expected, std::print, std::generator, deducing this, std::flat_map, std::mdspan
- **Misconceptions:** C++23 is fully implemented everywhere (compiler support varies; GCC 14 covers most features); `std::expected` replaces exceptions (it complements them for expected failure paths).
- **Interview relevance:** Cutting-edge C++ knowledge. Demonstrates staying current with the standard.
- **Assessment types:** mcq, code-output
- **Exercises:** none
- **References:** cppreference C++23; Josuttis C++23 features; GCC 14 release notes
- **Priority:** P2
- **Runtime:** cpp23

### STL Containers and Algorithms

#### `cpp-stl-containers`
- **Title:** STL Sequential and Associative Containers
- **Difficulty:** beginner
- **Prerequisites:** cpp-raii-and-smart-pointers
- **Objectives:**
  - Know the complexity and use cases for vector, deque, list, array, forward_list.
  - Understand map/set vs unordered_map/unordered_set trade-offs.
  - Explain iterator invalidation rules for each container.
  - Choose the right container for a given problem.
- **Key concepts:** vector, deque, list, map, set, unordered_map, iterator invalidation, contiguous vs node-based
- **Misconceptions:** `std::list` is fast for insertions (cache effects make vector faster in practice for most workloads); `unordered_map` is always faster than `map` (map has predictable worst-case and ordered iteration).
- **Interview relevance:** "Which container would you use?" Iterator invalidation is a classic C++ interview trap.
- **Assessment types:** mcq, perf, code-output, debug
- **Exercises:** none
- **References:** cppreference Containers; Meyers Effective STL; Josuttis The C++ Standard Library
- **Priority:** P0
- **Runtime:** cpp20

#### `cpp-stl-algorithms`
- **Title:** STL Algorithms and Iterators
- **Difficulty:** intermediate
- **Prerequisites:** cpp-stl-containers, cpp-templates-basics
- **Objectives:**
  - Use common algorithms (sort, find, transform, accumulate, partition).
  - Understand iterator categories and their implications.
  - Apply algorithm composition with lambdas.
  - Know parallel execution policies (C++17/20).
- **Key concepts:** algorithm, iterator category, lambda, std::sort, std::find, std::transform, execution policy
- **Misconceptions:** `std::sort` is always quicksort (it's typically introsort — quicksort + heapsort + insertion sort); writing manual loops is always clearer (algorithms express intent more directly).
- **Interview relevance:** Efficient use of the standard library. "Implement X using STL algorithms." Code quality.
- **Assessment types:** mcq, code-output, perf
- **Exercises:** none
- **References:** cppreference Algorithms; Josuttis The C++ Standard Library; Meyers Effective STL
- **Priority:** P1
- **Runtime:** cpp20

#### `cpp-iterator-invalidation`
- **Title:** Iterator Invalidation Deep Dive
- **Difficulty:** intermediate
- **Prerequisites:** cpp-stl-containers
- **Objectives:**
  - Memorize invalidation rules for vector, deque, map, unordered_map, list.
  - Identify iterator invalidation bugs in code.
  - Understand the erase-remove idiom and safe erasure patterns.
  - Know `std::erase_if` (C++20).
- **Key concepts:** iterator invalidation, reallocation, erase-remove idiom, std::erase_if, safe iteration patterns
- **Misconceptions:** Only `erase` invalidates iterators (insertion into a full vector invalidates ALL iterators); `unordered_map` iterators survive insertion (they might not if rehashing occurs).
- **Interview relevance:** "What happens when you erase from a vector during iteration?" Classic C++ bug-finding interview question.
- **Assessment types:** mcq, debug, ub, code-output
- **Exercises:** none
- **References:** cppreference Container (each container's invalidation notes); Meyers Effective STL Item 9; Josuttis
- **Priority:** P0
- **Runtime:** cpp20

### Cache Efficiency and Data-Oriented Design

#### `cpp-cache-efficiency`
- **Title:** Cache Efficiency and Data-Oriented Design
- **Difficulty:** advanced
- **Prerequisites:** cpp-object-layout, cpp-stl-containers, computer-architecture-fundamentals
- **Objectives:**
  - Understand cache lines, prefetching, and false sharing.
  - Apply SoA (struct of arrays) vs AoS (array of structs) design.
  - Profile cache misses using perf/cachegrind.
  - Design cache-friendly data structures.
- **Key concepts:** cache line, cache coherence (MESI/MOESI), false sharing, SoA vs AoS, data-oriented design, cache miss, prefetching, memory consistency
- **Misconceptions:** Cache efficiency only matters for large datasets (even small datasets benefit from locality); optimizing for cache always means arrays (hash maps with open addressing can be cache-friendly too).
- **Interview relevance:** Quant/HFT interviews. "How would you optimize this data structure for cache performance?" Low-latency design.
- **Assessment types:** perf, scenario, mcq
- **Exercises:** none
- **References:** Drepper What Every Programmer Should Know About Memory; Acton Data-Oriented Design (CppCon); cppreference hardware_destructive_interference_size
- **Priority:** P0
- **Runtime:** cpp20

### Undefined Behaviour

#### `cpp-undefined-behaviour-catalog`
- **Title:** Undefined Behaviour: The Catalog
- **Difficulty:** intermediate
- **Prerequisites:** cpp-pointers-references-const, cpp-object-lifetime
- **Objectives:**
  - Identify common sources of UB (null deref, buffer overflow, signed overflow, use-after-free, data races).
  - Understand why the compiler assumes no UB and what happens when it's wrong.
  - Use sanitizers (ASan, UBSan, TSan) to detect UB.
  - Write code that avoids UB by construction.
- **Key concepts:** undefined behaviour, signed overflow, null dereference, dangling pointer, use-after-free, data race, ASan, UBSan
- **Misconceptions:** UB just causes crashes (the compiler may optimize assuming no UB, causing subtle silent bugs); "it works on my machine" means no UB (UB can appear correct on one platform and fail on another).
- **Interview relevance:** "What is undefined behaviour?" Code review questions. Bug-finding exercises.
- **Assessment types:** mcq, debug, ub, code-output
- **Exercises:** none
- **References:** cppreference Undefined behaviour; Lattner What Every C Programmer Should Know About UB; Regehr A Guide to Undefined Behavior
- **Priority:** P0
- **Runtime:** cpp20

#### `cpp-ub-signed-arithmetic-aliasing`
- **Title:** UB in Arithmetic, Aliasing, and Lifetime
- **Difficulty:** advanced
- **Prerequisites:** cpp-undefined-behaviour-catalog
- **Objectives:**
  - Understand signed integer overflow UB and its consequences.
  - Explain strict aliasing rule and type punning.
  - Know lifetime-related UB (dangling references, use-after-scope).
  - Use `std::bit_cast` for type-safe reinterpretation.
- **Key concepts:** signed overflow, strict aliasing, type punning, bit_cast, dangling reference, use-after-scope
- **Misconceptions:** `reinterpret_cast` is safe for type punning (it usually violates strict aliasing); unsigned wraparound is UB (unsigned overflow is defined — only signed is UB).
- **Interview relevance:** Quant-level C++. "Is this code well-defined?" Deep C++ knowledge.
- **Assessment types:** ub, debug, code-output
- **Exercises:** none
- **References:** cppreference Strict aliasing; Lattner UB series; cppreference bit_cast
- **Priority:** P1
- **Runtime:** cpp20

### Compiler Behaviour

#### `cpp-compiler-optimizations`
- **Title:** Compiler Optimizations and Inlining
- **Difficulty:** advanced
- **Prerequisites:** cpp-undefined-behaviour-catalog, cpp-static-dynamic-polymorphism
- **Objectives:**
  - Understand common optimizations (inlining, constant folding, dead code elimination, loop unrolling).
  - Explain devirtualization and its conditions.
  - Read Compiler Explorer (Godbolt) output at a basic level.
  - Know `__attribute__((noinline))`, `__builtin_expect`, and `[[likely]]`/`[[unlikely]]`.
- **Key concepts:** inlining, constant folding, dead code elimination, devirtualization, LTO, PGO
- **Misconceptions:** Compilers always optimize perfectly (they make conservative assumptions when they can't prove safety); manual optimization always beats the compiler (modern compilers are extremely good — benchmark before hand-optimizing).
- **Interview relevance:** "How does the compiler optimize virtual calls?" Performance engineering interviews.
- **Assessment types:** mcq, perf, code-output
- **Exercises:** none
- **References:** Godbolt Compiler Explorer; Fog Optimization Manuals; GCC/Clang documentation
- **Priority:** P0
- **Runtime:** cpp20

### Concurrency

#### `cpp-threads-and-mutexes`
- **Title:** Threads, Mutexes, and Condition Variables
- **Difficulty:** intermediate
- **Prerequisites:** processes-and-threads, cpp-raii-and-smart-pointers
- **Objectives:**
  - Create and join threads with `std::thread` and `std::jthread`.
  - Use `std::mutex`, `std::lock_guard`, `std::unique_lock`.
  - Apply condition variables for producer-consumer patterns.
  - Understand `std::scoped_lock` for deadlock avoidance.
- **Key concepts:** std::thread, std::mutex, lock_guard, unique_lock, condition_variable, scoped_lock, jthread
- **Misconceptions:** `std::thread` automatically handles exceptions from the thread function (unhandled exceptions call `std::terminate`); locking a mutex is expensive (uncontended locks are nanoseconds).
- **Interview relevance:** "Implement a thread-safe queue." Concurrent programming fundamentals.
- **Assessment types:** mcq, code-output, debug, ub
- **Exercises:** Implement a thread-safe bounded queue (M5.2)
- **References:** Williams C++ Concurrency in Action Ch. 2–4; cppreference thread; Stroustrup C++ PL §42
- **Priority:** P0
- **Runtime:** cpp20

#### `cpp-atomics-and-memory-ordering`
- **Title:** Atomics and Memory Ordering
- **Difficulty:** advanced
- **Prerequisites:** cpp-threads-and-mutexes
- **Objectives:**
  - Understand `std::atomic` operations and memory ordering (relaxed, acquire, release, seq_cst).
  - Explain the C++ memory model and happens-before relationships.
  - Implement lock-free patterns (atomic flag, compare-and-swap).
  - Know when each memory ordering is appropriate.
- **Key concepts:** std::atomic, memory_order, relaxed, acquire, release, seq_cst, happens-before, compare_exchange (weak/strong), spurious CAS failure, atomic read-modify-write (fetch_add, exchange), acquire-release publication pattern, cache coherence and memory consistency
- **Misconceptions:** `seq_cst` guarantees algorithmic correctness (it provides a total order on atomic operations but does not prevent deadlocks, livelocks, or logic errors — algorithmic correctness requires separate reasoning); `relaxed` is always safe if you don't care about ordering (data races on non-atomic operations are still UB).
- **Interview relevance:** Quant/HFT interviews. "Explain acquire-release semantics." Lock-free programming.
- **Assessment types:** mcq, code-output, ub, debug
- **Exercises:** Implement a lock-free stack (M5.2)
- **References:** Williams C++ Concurrency in Action Ch. 5; cppreference memory_order; Preshing on Programming blog
- **Priority:** P0
- **Runtime:** cpp20

#### `cpp-lock-free-data-structures`
- **Title:** Lock-Free Data Structures
- **Difficulty:** advanced
- **Prerequisites:** cpp-atomics-and-memory-ordering
- **Objectives:**
  - Implement a lock-free SPSC (single-producer single-consumer) queue.
  - Understand the ABA problem and CAS-loop patterns.
  - Know MPMC queue designs and their trade-offs.
  - Reason about correctness of lock-free algorithms using memory ordering.
- **Key concepts:** lock-free, SPSC queue, MPMC queue, ABA problem, CAS loop, tagged pointer
- **Misconceptions:** Lock-free means faster (lock-free guarantees progress, not speed); CAS loops are always correct (ABA problem can cause subtle bugs).
- **Interview relevance:** Quant/HFT interviews. "Design a lock-free queue." Advanced concurrency.
- **Assessment types:** mcq, debug, ub, scenario
- **Exercises:** Implement an SPSC ring buffer (M5.2)
- **References:** Williams C++ Concurrency in Action Ch. 7; Michael & Scott PODC 1996; cppreference compare_exchange
- **Priority:** P0
- **Runtime:** cpp20

#### `cpp-memory-reclamation-and-progress`
- **Title:** Memory Reclamation and Progress Guarantees
- **Difficulty:** advanced
- **Prerequisites:** cpp-lock-free-data-structures
- **Objectives:**
  - Understand safe memory reclamation for lock-free structures (hazard pointers, epoch-based reclamation).
  - Distinguish lock-free, wait-free, and obstruction-free progress guarantees.
  - Know when each progress guarantee matters in practice.
  - Evaluate reclamation trade-offs (throughput, memory overhead, latency determinism).
- **Key concepts:** hazard pointers, epoch-based reclamation, RCU, lock-free vs wait-free vs obstruction-free, progress guarantee
- **Misconceptions:** Wait-free is always better than lock-free (wait-free algorithms are often slower in practice due to added complexity); epoch-based reclamation never leaks (a stalled reader can delay reclamation indefinitely).
- **Interview relevance:** Advanced quant/HFT interviews. "How do you safely free memory in a lock-free structure?" Progress guarantee reasoning.
- **Assessment types:** mcq, scenario, debug
- **Exercises:** none
- **References:** Herlihy & Shavit Art of Multiprocessor Programming Ch. 10; Michael Hazard Pointers (IEEE TPDS 2004); Fraser Practical Lock-Freedom (PhD thesis 2004)
- **Priority:** P1
- **Runtime:** cpp20

### Linux Systems and Trading Infrastructure

#### `cpp-linux-systems-programming`
- **Title:** Linux Systems Programming
- **Difficulty:** advanced
- **Prerequisites:** processes-and-threads, tcp-and-udp
- **Objectives:**
  - Understand epoll and event-driven I/O.
  - Explain shared memory and memory-mapped files for IPC.
  - Know signal handling basics and async-signal safety.
  - Use io_uring for async I/O (conceptual).
- **Key concepts:** epoll, io_uring, mmap, shared memory, signals, async-signal safety, non-blocking I/O
- **Misconceptions:** `select` is equivalent to `epoll` (epoll is O(1) per ready fd, select is O(n)); shared memory is simpler than message passing (shared memory requires explicit synchronization).
- **Interview relevance:** Systems programming interviews. Backend infrastructure. Low-latency I/O.
- **Assessment types:** mcq, scenario, code-output
- **Exercises:** none
- **References:** Kerrisk The Linux Programming Interface; Linux man pages (epoll, mmap, io_uring); Stevens Unix Network Programming
- **Priority:** P1
- **Runtime:** cpp20

#### `cpp-socket-programming`
- **Title:** Socket Programming in C++
- **Difficulty:** intermediate
- **Prerequisites:** tcp-and-udp, cpp-linux-systems-programming
- **Objectives:**
  - Implement TCP client/server with BSD sockets.
  - Handle non-blocking I/O and multiplexing.
  - Understand common socket options (TCP_NODELAY, SO_REUSEADDR).
  - Apply to network service implementation.
- **Key concepts:** BSD sockets, bind, listen, accept, connect, TCP_NODELAY, non-blocking, epoll integration
- **Misconceptions:** `send()` sends all bytes (it may send fewer — always check the return value); TCP_NODELAY should always be set (it disables Nagle's algorithm, which is beneficial for some workloads).
- **Interview relevance:** Systems programming and networking interviews. "Implement a simple TCP server."
- **Assessment types:** mcq, code-output, debug
- **Exercises:** Implement a simple echo server (M5.2)
- **References:** Stevens Unix Network Programming Vol. 1; Beej's Guide to Network Programming; Linux man pages
- **Priority:** P1
- **Runtime:** cpp20

#### `cpp-profiling-and-benchmarking`
- **Title:** Profiling, Benchmarking, and Performance Analysis
- **Difficulty:** advanced
- **Prerequisites:** cpp-cache-efficiency, cpp-compiler-optimizations
- **Objectives:**
  - Use `perf` for CPU profiling and flame graph generation.
  - Apply `cachegrind`/`callgrind` for cache analysis.
  - Write correct microbenchmarks (Google Benchmark, avoid compiler elimination).
  - Interpret profiling results and identify bottlenecks.
- **Key concepts:** perf, flamegraph, cachegrind, Google Benchmark, DoNotOptimize, sampling vs instrumentation
- **Misconceptions:** Microbenchmarks predict production performance (they miss real workload effects like cache pollution); profiling overhead is negligible (instrumentation profiling can 10-100x slow the program).
- **Interview relevance:** "How would you find the bottleneck?" Performance engineering interviews. Quant infrastructure.
- **Assessment types:** mcq, scenario
- **Exercises:** none
- **References:** Brendan Gregg Systems Performance; Fog Optimization Manuals; Google Benchmark documentation
- **Priority:** P0
- **Runtime:** cpp20

#### `cpp-kernel-bypass-networking`
- **Title:** Kernel Bypass Networking
- **Difficulty:** advanced
- **Prerequisites:** cpp-linux-systems-programming, cpp-socket-programming, cpp-lock-free-data-structures
- **Objectives:**
  - Understand why the kernel network stack is a latency bottleneck.
  - Explain DPDK, Solarflare OpenOnload, and RDMA concepts.
  - Know userspace networking architecture (NIC → userspace → application).
  - Understand the trade-offs of kernel bypass (complexity, portability, security).
- **Key concepts:** DPDK, OpenOnload, RDMA, userspace networking, hugepages, busy-polling, NIC ring buffer
- **Misconceptions:** Kernel bypass eliminates all latency (NIC hardware and PCIe bus latency remain); RDMA and DPDK are interchangeable (RDMA provides remote memory semantics, DPDK provides raw packet access).
- **Interview relevance:** HFT/low-latency interviews. "How do you achieve sub-microsecond latency?"
- **Assessment types:** mcq, scenario
- **Exercises:** none
- **References:** DPDK documentation; Solarflare OpenOnload; Mellanox RDMA programming guide
- **Priority:** P1
- **Runtime:** none

#### `cpp-order-book-and-matching-engine`
- **Title:** Order Book and Matching Engine Design
- **Difficulty:** advanced
- **Prerequisites:** cpp-cache-efficiency, cpp-lock-free-data-structures, cpp-profiling-and-benchmarking
- **Objectives:**
  - Understand order book data structures (price-time priority).
  - Design a matching engine with O(1) best bid/ask access.
  - Apply cache-friendly and allocation-free techniques.
  - Reason about market data feeds and order types.
- **Key concepts:** order book, limit order, market order, price-time priority, matching engine, L1/L2/L3 data
- **Misconceptions:** A simple `std::map` suffices for an order book (map overhead is too high for HFT — custom data structures are needed); matching engines are always single-threaded (many use pipelined architectures).
- **Interview relevance:** Quant/HFT-specific interview. "Design a matching engine." Tests data structure and low-latency design skills.
- **Assessment types:** scenario, perf
- **Exercises:** Implement a simple order book (M5.2)
- **References:** Harris Trading and Exchanges; CME MDP 3.0; Donadio Low Latency Trading blog
- **Priority:** P1
- **Runtime:** cpp23

---

## Python

### Performance Fundamentals

#### `python-performance-fundamentals`
- **Title:** Python Performance Fundamentals
- **Difficulty:** beginner
- **Prerequisites:** none
- **Objectives:**
  - Understand CPython internals (reference counting, GIL, bytecode).
  - Profile code using `timeit`, `cProfile`, and `line_profiler`.
  - Identify common performance pitfalls (string concatenation, unnecessary copies).
  - Understand object model (everything is an object, reference semantics).
- **Key concepts:** CPython, GIL, reference counting, profiling, timeit, bytecode, object model
- **Misconceptions:** Python is always slow (it depends on what you're doing — NumPy operations are C-speed); the GIL means no concurrency (I/O-bound tasks can be concurrent with threads).
- **Interview relevance:** "Why is Python slow for some tasks?" Performance optimization in Python. CPython internals.
- **Assessment types:** mcq, code-output, perf
- **Exercises:** none
- **References:** Luciano Ramalho Fluent Python Ch. 1, 8; CPython developer guide; dis module documentation
- **Priority:** P0
- **Runtime:** python

#### `python-object-semantics`
- **Title:** Object Semantics: Mutability, Hashing, and Copying
- **Difficulty:** intermediate
- **Prerequisites:** python-performance-fundamentals
- **Objectives:**
  - Understand mutable vs immutable objects and their implications.
  - Explain `__hash__`, `__eq__`, and the hashability contract.
  - Distinguish shallow vs deep copy.
  - Identify mutable default argument bugs.
- **Key concepts:** mutability, immutability, hash, equality, shallow copy, deep copy, mutable default argument
- **Misconceptions:** Assigning a list creates a copy (it creates a reference); a tuple containing mutable objects is mutable (the tuple itself is immutable — its element references cannot be reassigned — but the objects those references point to may be mutated); `==` and `is` are the same (identity vs equality).
- **Interview relevance:** "What happens when you use a list as a dict key?" Python gotcha questions. Data integrity discussions.
- **Assessment types:** mcq, code-output, debug
- **Exercises:** none
- **References:** Ramalho Fluent Python Ch. 6; Python documentation Data model; Python FAQ
- **Priority:** P0
- **Runtime:** python

### Core Language Patterns

#### `python-iterators-generators`
- **Title:** Iterators, Generators, and Lazy Evaluation
- **Difficulty:** intermediate
- **Prerequisites:** python-performance-fundamentals
- **Objectives:**
  - Implement the iterator protocol (`__iter__`, `__next__`).
  - Write generator functions and generator expressions.
  - Use `itertools` for efficient iteration patterns.
  - Understand lazy evaluation benefits for large datasets.
- **Key concepts:** iterator protocol, generator function, yield, generator expression, itertools, lazy evaluation
- **Misconceptions:** Generators are just lazy lists (they can represent infinite sequences and stateful computations); `list()` on a generator is always fine (it consumes all memory for large generators).
- **Interview relevance:** "Implement a generator that produces Fibonacci numbers." Efficient data processing patterns.
- **Assessment types:** mcq, code-output, debug
- **Exercises:** Implement a custom iterator and generator pipeline (M5.3)
- **References:** Ramalho Fluent Python Ch. 17; Python itertools docs; Beazley Python Essential Reference
- **Priority:** P0
- **Runtime:** python

#### `python-decorators-context-managers`
- **Title:** Decorators, Context Managers, and Closures
- **Difficulty:** intermediate
- **Prerequisites:** python-iterators-generators
- **Objectives:**
  - Implement function decorators with arguments.
  - Write context managers using `__enter__`/`__exit__` and `contextlib`.
  - Understand closures, scoping rules (LEGB), and `nonlocal`.
  - Apply type hints and protocols for interface contracts.
- **Key concepts:** decorator, context manager, closure, LEGB scoping, nonlocal, type hints, Protocol
- **Misconceptions:** Decorators are only for logging/timing (they're a general metaprogramming tool); `with` requires a class (contextlib.contextmanager works with generators).
- **Interview relevance:** "Write a retry decorator." "Implement a context manager for database connections." Python design patterns.
- **Assessment types:** mcq, code-output, debug
- **Exercises:** Implement a timing decorator and a resource-managing context manager (M5.3)
- **References:** Ramalho Fluent Python Ch. 7, 9, 18; Python contextlib docs; PEP 544 (Protocols)
- **Priority:** P0
- **Runtime:** python

### Built-in Data Structures

#### `python-data-structures-internals`
- **Title:** Python Data Structure Internals and Complexity
- **Difficulty:** intermediate
- **Prerequisites:** python-object-semantics, hash-maps-and-sets
- **Objectives:**
  - Understand CPython dict implementation (open addressing, insertion-ordered since 3.7).
  - Know list, tuple, set, deque internals and their complexity characteristics.
  - Explain `collections` module highlights (defaultdict, Counter, OrderedDict, namedtuple).
  - Choose the right data structure for performance.
- **Key concepts:** dict internals, list growth factor, set implementation, deque (doubly linked list of blocks), collections module
- **Misconceptions:** Python dicts use separate chaining (CPython uses open addressing); list.pop(0) is O(1) (it's O(n) — use deque for FIFO); OrderedDict is redundant since 3.7 (it has additional features like move_to_end).
- **Interview relevance:** "What is the time complexity of dict lookup in Python?" Data structure selection. CPython internals.
- **Assessment types:** mcq, code-output, perf
- **Exercises:** none
- **References:** Ramalho Fluent Python Ch. 3; CPython dictobject.c comments; Python TimeComplexity wiki page
- **Priority:** P0
- **Runtime:** python

### NumPy Core

#### `python-numpy-arrays`
- **Title:** NumPy Arrays, Vectorization, and Broadcasting
- **Difficulty:** intermediate
- **Prerequisites:** python-data-structures-internals
- **Objectives:**
  - Understand ndarray memory layout (contiguous, C-order vs F-order).
  - Apply vectorized operations instead of Python loops.
  - Explain broadcasting rules.
  - Use slicing, fancy indexing, and boolean masking.
- **Key concepts:** ndarray, vectorization, broadcasting, C-contiguous, F-contiguous, dtype, strides
- **Misconceptions:** NumPy arrays are just faster lists (they have different semantics — element-wise operations, broadcasting); broadcasting always works (it follows strict rules — shape mismatches raise errors).
- **Interview relevance:** Quant interviews. "Vectorize this loop." NumPy fluency is expected for data roles.
- **Assessment types:** mcq, code-output, perf
- **Exercises:** Vectorize a moving average calculation (M5.3)
- **References:** NumPy documentation; McKinney Python for Data Analysis Ch. 4; VanderPlas Python Data Science Handbook
- **Priority:** P0
- **Runtime:** python-quant

#### `python-numpy-advanced`
- **Title:** NumPy Advanced: Linear Algebra, Random, and Performance
- **Difficulty:** advanced
- **Prerequisites:** python-numpy-arrays
- **Objectives:**
  - Use `numpy.linalg` for matrix operations.
  - Understand NumPy random number generation (Generator vs legacy).
  - Optimize memory usage (views vs copies, in-place operations).
  - Profile NumPy code and avoid common performance pitfalls.
- **Key concepts:** linalg, matrix multiplication, random Generator, views vs copies, memory alignment, BLAS/LAPACK
- **Misconceptions:** `np.array * np.array` is matrix multiplication (it's element-wise — use `@` or `np.matmul`); all NumPy operations are fast (Python-level loops over arrays negate the benefit).
- **Interview relevance:** Quant interviews. Matrix operations, risk calculations, statistical computations.
- **Assessment types:** mcq, code-output, perf
- **Exercises:** Implement a simple portfolio risk calculation (M5.3)
- **References:** NumPy linalg documentation; Strang Introduction to Linear Algebra; SciPy documentation
- **Priority:** P1
- **Runtime:** python-quant

### pandas Core

#### `python-pandas-fundamentals`
- **Title:** pandas DataFrames, Indexing, and GroupBy
- **Difficulty:** intermediate
- **Prerequisites:** python-numpy-arrays
- **Objectives:**
  - Understand DataFrame and Series as labelled, indexed data.
  - Master indexing (.loc, .iloc, boolean indexing).
  - Apply GroupBy-aggregate patterns.
  - Perform merges and joins.
- **Key concepts:** DataFrame, Series, MultiIndex, loc/iloc, groupby, merge, join, apply
- **Misconceptions:** iterrows() is the way to process DataFrames (it's the slowest — use vectorized operations or apply); `inplace=True` is faster (it rarely helps and is being deprecated for some operations).
- **Interview relevance:** Quant/data interviews. "Group these trades by symbol and compute VWAP." pandas fluency is essential for data roles.
- **Assessment types:** mcq, code-output, perf
- **Exercises:** Implement VWAP and rolling statistics (M5.3)
- **References:** McKinney Python for Data Analysis Ch. 5, 10; pandas documentation; Wes McKinney pandas blog
- **Priority:** P0
- **Runtime:** python-quant

#### `python-pandas-performance`
- **Title:** pandas Performance and Anti-Patterns
- **Difficulty:** advanced
- **Prerequisites:** python-pandas-fundamentals
- **Objectives:**
  - Identify and fix common performance pitfalls (chained indexing, iterrows, growing DataFrames).
  - Apply vectorized operations and `.pipe()` for clean code.
  - Use categorical dtypes for memory efficiency.
  - Understand when to use Polars, DuckDB, or other alternatives.
- **Key concepts:** vectorized operations, categorical dtype, pipe, eval/query, memory usage, chained assignment
- **Misconceptions:** pandas handles any data size (it's limited by RAM — use chunked processing or alternatives for large datasets); `.apply()` is vectorized (it's a Python loop over rows/columns).
- **Interview relevance:** "Optimize this pandas code." Data pipeline efficiency. Large-dataset handling.
- **Assessment types:** mcq, code-output, perf, debug
- **Exercises:** none
- **References:** pandas documentation (Enhancing Performance); McKinney Ch. 12; Polars documentation (for comparison)
- **Priority:** P1
- **Runtime:** python-quant

### Data Processing Pipelines

#### `python-data-pipelines`
- **Title:** Data Processing Pipelines
- **Difficulty:** intermediate
- **Prerequisites:** python-iterators-generators, python-pandas-fundamentals
- **Objectives:**
  - Design streaming data pipelines using generators and itertools.
  - Process large files in chunks.
  - Apply functional composition patterns (map, filter, reduce).
  - Understand backpressure and flow control in pipelines.
- **Key concepts:** generator pipeline, chunked processing, functional composition, backpressure, itertools.chain
- **Misconceptions:** Loading everything into memory is fine (it isn't for large datasets); generators can be iterated multiple times (they can't — they're exhausted after one pass).
- **Interview relevance:** "Process a 100GB file on a machine with 8GB RAM." Data engineering interviews.
- **Assessment types:** mcq, code-output, perf
- **Exercises:** Implement a chunked CSV processor with aggregation (M5.3)
- **References:** Ramalho Fluent Python Ch. 17; Python itertools docs; Beazley Generator Tricks for Systems Programmers
- **Priority:** P1
- **Runtime:** python

### Concurrency

#### `python-threading-and-multiprocessing`
- **Title:** Threading, Multiprocessing, and the GIL
- **Difficulty:** intermediate
- **Prerequisites:** processes-and-threads, python-performance-fundamentals
- **Objectives:**
  - Understand the GIL and when threading helps (I/O-bound) vs doesn't (CPU-bound).
  - Use `threading` for concurrent I/O and `multiprocessing` for CPU parallelism.
  - Apply `concurrent.futures` for simple parallel execution.
  - Understand process pool vs thread pool trade-offs.
- **Key concepts:** GIL, free-threaded CPython (PEP 703, `--disable-gil`), threading, multiprocessing, concurrent.futures, ThreadPoolExecutor, ProcessPoolExecutor
- **Misconceptions:** Python threads are useless (they're excellent for I/O-bound work); multiprocessing has no overhead (process creation and IPC have significant costs); the GIL is permanent (PEP 703 introduces free-threaded CPython as an experimental build — distinguish from traditional GIL-enabled CPython).
- **Interview relevance:** "How would you parallelize this in Python?" GIL understanding. Concurrency design.
- **Assessment types:** mcq, code-output, perf, scenario
- **Exercises:** Implement a parallel web scraper (M5.3)
- **References:** Ramalho Fluent Python Ch. 19–20; Python threading/multiprocessing docs; Beazley Python Concurrency (PyCon)
- **Priority:** P0
- **Runtime:** python

#### `python-asyncio`
- **Title:** asyncio and Asynchronous Programming
- **Difficulty:** advanced
- **Prerequisites:** python-threading-and-multiprocessing, python-iterators-generators
- **Objectives:**
  - Understand the event loop, coroutines, and async/await.
  - Implement concurrent I/O with `asyncio.gather` and `asyncio.create_task`.
  - Use async context managers and async iterators.
  - Know `asyncio.Queue` for producer-consumer patterns.
- **Key concepts:** event loop, coroutine, async/await, Task, gather, asyncio.Queue, aiohttp
- **Misconceptions:** `asyncio` makes code faster (it only helps for I/O-bound work with many concurrent operations); `await` blocks the event loop (it yields control to the event loop).
- **Interview relevance:** "Design an async data fetcher." Modern Python I/O design. Backend service implementation.
- **Assessment types:** mcq, code-output, debug
- **Exercises:** Implement an async rate-limited API client (M5.3)
- **References:** Ramalho Fluent Python Ch. 21; Python asyncio docs; Caleb Hattingh Using Asyncio in Python
- **Priority:** P1
- **Runtime:** python

### Networking

#### `python-networking`
- **Title:** Python Networking and Protocol Implementation
- **Difficulty:** advanced
- **Prerequisites:** tcp-and-udp, python-asyncio
- **Objectives:**
  - Implement TCP/UDP clients and servers with the `socket` module.
  - Use asyncio for non-blocking network I/O.
  - Understand Protocol Buffers and serialization.
  - Know FIX protocol basics for financial applications.
- **Key concepts:** socket module, asyncio networking, Protocol Buffers, serialization, FIX protocol
- **Misconceptions:** Python sockets are too slow for production (many production services use Python networking with async I/O); FIX is obsolete (it's still the dominant protocol in equities trading).
- **Interview relevance:** Quant infrastructure interviews. "Implement a simple market data receiver." Network service design.
- **Assessment types:** mcq, code-output, scenario
- **Exercises:** Implement a simple FIX message parser (M5.3)
- **References:** Python socket docs; Google Protocol Buffers docs; FIX protocol specification
- **Priority:** P1
- **Runtime:** python

### C++ Interoperability

#### `python-ctypes-basics`
- **Title:** ctypes and Foreign Function Interface
- **Difficulty:** intermediate
- **Prerequisites:** python-performance-fundamentals
- **Objectives:**
  - Call C/C++ functions from Python using ctypes.
  - Handle data types (integers, floats, strings, arrays, structs).
  - Understand memory management across the boundary.
  - Know when ctypes is appropriate vs pybind11.
- **Key concepts:** ctypes, cdll, c_int, c_double, Structure, POINTER, callback
- **Misconceptions:** ctypes is slow (the overhead is in the FFI call, not the C code — batch calls to amortize); ctypes handles C++ classes (it only handles C ABI — use pybind11 for C++).
- **Interview relevance:** "How do you call C code from Python?" C++ interoperability design.
- **Assessment types:** mcq, code-output
- **Exercises:** Call a C sorting function from Python (M5.3)
- **References:** Python ctypes docs; Beazley Python Essential Reference; cppreference extern "C"
- **Priority:** P1
- **Runtime:** python

#### `python-pybind11`
- **Title:** pybind11 and C++ Extension Modules
- **Difficulty:** advanced
- **Prerequisites:** python-ctypes-basics, cpp-raii-and-smart-pointers
- **Objectives:**
  - Create Python bindings for C++ code using pybind11.
  - Handle object ownership and lifetime across the boundary.
  - Expose C++ classes, STL containers, and NumPy arrays.
  - Understand GIL management in extensions.
- **Key concepts:** pybind11, module definition, py::class_, buffer protocol, GIL release, numpy interop
- **Misconceptions:** pybind11 handles all C++ features automatically (some advanced features like template classes require manual binding); releasing the GIL is always safe (it's only safe if the C++ code doesn't touch Python objects).
- **Interview relevance:** Quant interviews. "How would you speed up this Python code with C++?" Extension module design.
- **Assessment types:** mcq, code-output, scenario
- **Exercises:** Bind a C++ matrix class to Python with NumPy interop (M5.3)
- **References:** pybind11 documentation; pybind11 FAQ; NumPy C API documentation
- **Priority:** P1
- **Runtime:** python-quant

#### `python-cython-and-shared-memory`
- **Title:** Cython, Shared Memory, and IPC
- **Difficulty:** advanced
- **Prerequisites:** python-pybind11, python-threading-and-multiprocessing
- **Objectives:**
  - Write Cython for type-annotated Python-to-C compilation.
  - Use `multiprocessing.shared_memory` for zero-copy data sharing.
  - Implement IPC patterns (pipes, queues, shared memory, memory-mapped files).
  - Understand the trade-offs of each IPC mechanism.
- **Key concepts:** Cython, typed memoryview, shared_memory, mmap, IPC, pipe, zero-copy
- **Misconceptions:** Cython makes all Python code fast (only the typed, C-like portions benefit); shared memory is simpler than message passing (it requires careful synchronization).
- **Interview relevance:** "How do two Python processes share large data?" High-performance Python architecture.
- **Assessment types:** mcq, scenario, perf
- **Exercises:** Implement shared-memory data transfer between processes (M5.3)
- **References:** Cython documentation; Python multiprocessing.shared_memory docs; Beazley Python Cookbook Ch. 12
- **Priority:** P2
- **Runtime:** python-quant

### Market Data and Quant Infrastructure

#### `python-market-data-engineering`
- **Title:** Market Data Engineering and Time Series
- **Difficulty:** advanced
- **Prerequisites:** python-pandas-fundamentals, python-numpy-arrays
- **Objectives:**
  - Process tick data and construct OHLCV bars.
  - Implement order book reconstruction from market data feeds.
  - Handle time series alignment, resampling, and timezone awareness.
  - Design efficient storage for tick data (HDF5, Parquet).
- **Key concepts:** tick data, OHLCV, order book reconstruction, time series, resampling, Parquet, HDF5
- **Misconceptions:** Storing tick data in CSV is fine (binary formats like Parquet are orders of magnitude more efficient); time series are always evenly spaced (tick data is irregular).
- **Interview relevance:** Quant interviews. "Process this tick data to compute VWAP." Market data handling.
- **Assessment types:** mcq, code-output, scenario
- **Exercises:** Reconstruct an order book from a feed log (M5.3)
- **References:** de Prado Advances in Financial ML; pandas time series docs; Parquet documentation
- **Priority:** P1
- **Runtime:** python-quant

#### `python-quant-infrastructure`
- **Title:** Quantitative Infrastructure: Backtesting and Risk
- **Difficulty:** advanced
- **Prerequisites:** python-market-data-engineering, python-numpy-advanced
- **Objectives:**
  - Design a simple backtesting framework (event-driven vs vectorized).
  - Implement basic risk calculations (VaR, Sharpe ratio, drawdown).
  - Understand signal processing basics for trading.
  - Know testing patterns for quantitative code (deterministic seeds, property-based testing).
- **Key concepts:** backtesting, event-driven vs vectorized, VaR, Sharpe ratio, drawdown, signal processing
- **Misconceptions:** Backtesting proves a strategy works (it proves it worked historically — look-ahead bias and overfitting are real); vectorized backtesting handles all strategies (some require event-driven simulation for realistic execution modeling).
- **Interview relevance:** Quant interviews. "Implement a simple backtester." Risk management discussions.
- **Assessment types:** mcq, scenario
- **Exercises:** Implement vectorized backtester with risk metrics (M5.3)
- **References:** de Prado Advances in Financial ML; Jansen ML for Algorithmic Trading; pytest documentation
- **Priority:** P1
- **Runtime:** python-quant

#### `python-testing-for-quant-code`
- **Title:** Testing Quantitative Python Code
- **Difficulty:** intermediate
- **Prerequisites:** python-performance-fundamentals
- **Objectives:**
  - Write effective pytest tests for numerical code.
  - Apply property-based testing with Hypothesis.
  - Handle floating-point comparison (approx, relative tolerance).
  - Design test fixtures for time-series and market data.
- **Key concepts:** pytest, Hypothesis, property-based testing, floating-point comparison, fixtures, deterministic seeding
- **Misconceptions:** `==` works for floating-point comparison (use `pytest.approx` or `np.testing.assert_allclose`); unit tests alone suffice for quant code (integration tests with realistic data are essential).
- **Interview relevance:** "How would you test this calculation?" Testing strategy for numerical code.
- **Assessment types:** mcq, code-output, debug
- **Exercises:** Write property-based tests for a statistical function (M5.3)
- **References:** pytest documentation; Hypothesis documentation; NumPy testing documentation
- **Priority:** P1
- **Runtime:** python-quant

---

## Summary

### Lessons per Path

| Path | Total | Existing | New | P0 | P1 | P2 |
|------|-------|----------|-----|----|----|-----|
| CS Fundamentals | 30 | 5 | 25 | 17 | 11 | 2 |
| System Design | 23 | 5 | 18 | 8 | 10 | 5 |
| Modern C++ | 30 | 0 | 30 | 15 | 12 | 3 |
| Python | 20 | 0 | 20 | 7 | 10 | 3 |
| **Total** | **103** | **10** | **93** | **47** | **43** | **13** |

### Lessons by Difficulty

| Difficulty | CS | SD | C++ | Python | Total |
|-----------|-----|-----|------|--------|-------|
| beginner | 10 | 5 | 5 | 3 | 23 |
| intermediate | 16 | 13 | 15 | 11 | 55 |
| advanced | 4 | 5 | 10 | 6 | 25 |

### Runtime Dependencies

| Runtime | Lessons | Milestone |
|---------|---------|-----------|
| none | 53 | M5.1 (content engine) |
| cpp20 | 24 | M5.2 (devprep-cpp GCC 13) |
| cpp23 | 2 | M5.2 (devprep-cpp GCC 14) |
| python | 10 | M5.1 (existing python image) |
| python-quant | 11 | M5.3 (devprep-python) |

### Cross-Path Deduplication

| Concept | Introduced in | Extended in |
|---------|---------------|-------------|
| Concurrency (general) | CS: processes-and-threads | C++: cpp-threads-and-mutexes, Python: python-threading-and-multiprocessing |
| Networking (general) | CS: tcp-and-udp, http-dns-and-tls | C++: cpp-socket-programming, Python: python-networking |
| OOP/Polymorphism | CS: oop-and-solid-principles | C++: cpp-static-dynamic-polymorphism, Python: python-decorators-context-managers (protocols) |
| Hash tables | CS: hash-maps-and-sets | Python: python-data-structures-internals (CPython dict internals) |
| Database fundamentals | CS: database-indexes-and-query-execution, transactions-and-isolation | SD: database-replication-and-partitioning, sql-vs-nosql |
| Caching | SD: caching-strategies | C++: cpp-cache-efficiency (CPU cache), SD: cdn-and-edge-caching |
