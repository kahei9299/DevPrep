# Java 22 — LeetCode Cheatsheet

## Core Syntax

### Variables and Types

```java
int x = 10;
long big = (long) 1e18;      // use for large values
double f = 3.14;
boolean b = true;
String s = "hello";
char c = 'a';
// Integer.MAX_VALUE = 2147483647
// Integer.MIN_VALUE = -2147483648
```

### Functions

```java
public int solve(int[] nums, int target) {
    return -1;
}

// Lambda
Comparator<int[]> cmp = (a, b) -> Integer.compare(a[0], b[0]);
```

### Conditionals and Loops

```java
// Ternary
int val = cond ? a : b;

for (int i = 0; i < n; i++) {}
for (int i = n - 1; i >= 0; i--) {}
for (int x : arr) {}           // enhanced for

while (left < right) {}
```

### String Operations

```java
s.length()
s.charAt(i)
s.substring(start, end)        // [start, end)
s.indexOf("abc")               // -1 if not found
s.contains("abc")
s.toLowerCase()
s.toUpperCase()
s.trim()
s.split(" ")
s.toCharArray()
String.valueOf(42)              // int -> String
Integer.parseInt("42")          // String -> int
Long.parseLong("123456789")
new StringBuilder(s).reverse().toString()

// String comparison: use .equals(), NOT ==
s1.equals(s2)
s1.compareTo(s2)               // lexicographic

// StringBuilder for efficient concatenation
StringBuilder sb = new StringBuilder();
sb.append("hello");
sb.toString();
```

### I/O for Judge

```java
// Cojudge passes args via function signature — no Scanner/System.out needed
// Return the answer from your function
```

---

## Data Structures

### Arrays

```java
int[] arr = new int[n];         // initialized to 0
int[] arr = {1, 2, 3};
int[][] grid = new int[rows][cols];
arr.length                      // no parentheses
Arrays.sort(arr);
Arrays.fill(arr, 0);
Arrays.copyOf(arr, newLen);
```

### Dynamic Arrays (ArrayList)

```java
List<Integer> list = new ArrayList<>();
list.add(val);
list.add(index, val);           // insert at index
list.get(i);
list.set(i, val);
list.remove(index);             // by index
list.remove(Integer.valueOf(val));  // by value
list.size();
list.isEmpty();
list.contains(val);
Collections.sort(list);
Collections.reverse(list);
```

### Linked Lists (Given by Judge)

```java
class ListNode {
    int val;
    ListNode next;
    ListNode(int x) { val = x; }
}

ListNode dummy = new ListNode(0);
dummy.next = head;
```

### Stacks

```java
Deque<Integer> stack = new ArrayDeque<>();  // prefer over Stack class
stack.push(val);
stack.pop();
stack.peek();
stack.isEmpty();
stack.size();
```

### Queues / Deques

```java
// Queue (FIFO)
Deque<Integer> queue = new ArrayDeque<>();
queue.offer(val);               // add to tail
queue.poll();                   // remove from head
queue.peek();                   // view head

// Deque (double-ended)
Deque<Integer> dq = new ArrayDeque<>();
dq.offerFirst(val);
dq.offerLast(val);
dq.pollFirst();
dq.pollLast();
dq.peekFirst();
dq.peekLast();
```

### Hash Maps

```java
Map<String, Integer> map = new HashMap<>();
map.put(key, val);
map.get(key);                   // null if missing
map.getOrDefault(key, 0);
map.containsKey(key);
map.remove(key);
map.size();
map.keySet();
map.values();
map.entrySet();
for (var entry : map.entrySet()) {
    entry.getKey();
    entry.getValue();
}

// Merge / compute
map.merge(key, 1, Integer::sum);  // increment count
map.computeIfAbsent(key, k -> new ArrayList<>()).add(val);
```

### Hash Sets

```java
Set<Integer> set = new HashSet<>();
set.add(val);
set.remove(val);
set.contains(val);
set.size();
set.isEmpty();
```

### Ordered Maps / Sets (Sorted, O(log n))

```java
TreeMap<Integer, Integer> tm = new TreeMap<>();
tm.firstKey();                  // smallest key
tm.lastKey();                   // largest key
tm.ceilingKey(val);             // smallest key >= val
tm.floorKey(val);               // largest key <= val
tm.higherKey(val);              // smallest key > val
tm.lowerKey(val);               // largest key < val

TreeSet<Integer> ts = new TreeSet<>();
ts.ceiling(val);                // smallest >= val
ts.floor(val);                  // largest <= val
ts.first();                     // smallest
ts.last();                      // largest
```

### Heaps / Priority Queues

```java
// Min heap (default)
PriorityQueue<Integer> minH = new PriorityQueue<>();
minH.offer(val);
minH.poll();                    // smallest
minH.peek();

// Max heap
PriorityQueue<Integer> maxH = new PriorityQueue<>(Collections.reverseOrder());

// Custom comparator
PriorityQueue<int[]> pq = new PriorityQueue<>((a, b) -> a[1] - b[1]);

// Heapify from collection: O(n)
PriorityQueue<Integer> pq = new PriorityQueue<>(list);
```

### Graph — Adjacency List

```java
List<List<Integer>> graph = new ArrayList<>();
for (int i = 0; i < n; i++) graph.add(new ArrayList<>());
for (int[] e : edges) {
    graph.get(e[0]).add(e[1]);
    graph.get(e[1]).add(e[0]);  // undirected
}

// Weighted: List<List<int[]>> where int[] = {neighbor, weight}
```

---

## Algorithms and Patterns

### Sorting with Custom Comparator

```java
Arrays.sort(arr);                                    // primitives ascending
Integer[] boxed = ...;
Arrays.sort(boxed, (a, b) -> b - a);                // descending (boxed only)
Arrays.sort(intervals, (a, b) -> Integer.compare(a[0], b[0]));  // 2D array by first element

Collections.sort(list, Integer::compare);

// Pitfall: a - b overflows for extreme values. Use Integer.compare(a, b) instead.
Arrays.sort(arr, Comparator.comparingInt(a -> a[0]));
```

### Binary Search

```java
int lo = 0, hi = n - 1;
while (lo <= hi) {
    int mid = lo + (hi - lo) / 2;
    if (arr[mid] == target) return mid;
    else if (arr[mid] < target) lo = mid + 1;
    else hi = mid - 1;
}
return -1;  // or lo for insertion point

// Arrays utility (sorted array only)
int idx = Arrays.binarySearch(arr, target);  // negative if not found
// Collections utility
int idx = Collections.binarySearch(list, target);
```

### Two Pointers

```java
int left = 0, right = n - 1;
while (left < right) {
    int s = arr[left] + arr[right];
    if (s == target) return new int[]{left, right};
    else if (s < target) left++;
    else right--;
}
```

### Sliding Window

```java
int left = 0;
for (int right = 0; right < n; right++) {
    // expand: add arr[right] to window
    while (windowInvalid()) {
        // shrink: remove arr[left]
        left++;
    }
    // update answer
}
```

### Prefix Sums

```java
int[] prefix = new int[n + 1];
for (int i = 0; i < n; i++)
    prefix[i + 1] = prefix[i] + arr[i];
// sum of arr[l..r] = prefix[r+1] - prefix[l]
```

### DFS (Graph)

```java
boolean[] visited = new boolean[n];
void dfs(int u) {
    visited[u] = true;
    for (int v : graph.get(u))
        if (!visited[v]) dfs(v);
}

// Iterative
Deque<Integer> stack = new ArrayDeque<>();
stack.push(start);
visited[start] = true;
while (!stack.isEmpty()) {
    int u = stack.pop();
    for (int v : graph.get(u)) {
        if (!visited[v]) {
            visited[v] = true;
            stack.push(v);
        }
    }
}
```

### BFS (Graph)

```java
Deque<Integer> queue = new ArrayDeque<>();
boolean[] visited = new boolean[n];
queue.offer(start);
visited[start] = true;
int dist = 0;
while (!queue.isEmpty()) {
    int sz = queue.size();
    for (int i = 0; i < sz; i++) {
        int u = queue.poll();
        for (int v : graph.get(u)) {
            if (!visited[v]) {
                visited[v] = true;
                queue.offer(v);
            }
        }
    }
    dist++;
}
```

### Recursion / Backtracking

```java
List<List<Integer>> result = new ArrayList<>();
List<Integer> path = new ArrayList<>();

void backtrack(int[] choices) {
    if (isSolution(path)) {
        result.add(new ArrayList<>(path));  // copy!
        return;
    }
    for (int c : choices) {
        if (!isValid(c)) continue;
        path.add(c);
        backtrack(nextChoices);
        path.remove(path.size() - 1);
    }
}
```

### Dynamic Programming

```java
// 1D
int[] dp = new int[n + 1];
for (int i = 1; i <= n; i++)
    dp[i] = dp[i-1] + ...;

// 2D
int[][] dp = new int[n + 1][m + 1];
for (int i = 1; i <= n; i++)
    for (int j = 1; j <= m; j++)
        dp[i][j] = ...;

// Memoization with HashMap
Map<String, Integer> memo = new HashMap<>();
int dp(int i, int j) {
    String key = i + "," + j;
    if (memo.containsKey(key)) return memo.get(key);
    int result = /* recurrence */;
    memo.put(key, result);
    return result;
}
```

### Tree Traversal

```java
// Inorder (left, root, right)
void inorder(TreeNode node) {
    if (node == null) return;
    inorder(node.left);
    // visit node
    inorder(node.right);
}

// Iterative inorder
Deque<TreeNode> stack = new ArrayDeque<>();
TreeNode cur = root;
while (cur != null || !stack.isEmpty()) {
    while (cur != null) { stack.push(cur); cur = cur.left; }
    cur = stack.pop();
    // visit cur
    cur = cur.right;
}

// Level order (BFS)
Deque<TreeNode> queue = new ArrayDeque<>();
if (root != null) queue.offer(root);
while (!queue.isEmpty()) {
    int sz = queue.size();
    List<Integer> level = new ArrayList<>();
    for (int i = 0; i < sz; i++) {
        TreeNode node = queue.poll();
        level.add(node.val);
        if (node.left != null)  queue.offer(node.left);
        if (node.right != null) queue.offer(node.right);
    }
    result.add(level);
}
```

### Union-Find (Disjoint Set)

```java
class UnionFind {
    int[] parent, rank;
    UnionFind(int n) {
        parent = new int[n];
        rank = new int[n];
        for (int i = 0; i < n; i++) parent[i] = i;
    }
    int find(int x) {
        if (parent[x] != x)
            parent[x] = find(parent[x]);
        return parent[x];
    }
    boolean union(int x, int y) {
        int px = find(x), py = find(y);
        if (px == py) return false;
        if (rank[px] < rank[py]) { int t = px; px = py; py = t; }
        parent[py] = px;
        if (rank[px] == rank[py]) rank[px]++;
        return true;
    }
}
```

### Dijkstra's Algorithm

```java
long[] dijkstra(List<List<int[]>> graph, int start, int n) {
    long[] dist = new long[n];
    Arrays.fill(dist, Long.MAX_VALUE);
    dist[start] = 0;
    // {distance, node}
    PriorityQueue<long[]> pq = new PriorityQueue<>((a, b) -> Long.compare(a[0], b[0]));
    pq.offer(new long[]{0, start});
    while (!pq.isEmpty()) {
        long[] top = pq.poll();
        long d = top[0]; int u = (int) top[1];
        if (d > dist[u]) continue;
        for (int[] e : graph.get(u)) {
            int v = e[0]; long w = e[1];
            if (dist[u] + w < dist[v]) {
                dist[v] = dist[u] + w;
                pq.offer(new long[]{dist[v], v});
            }
        }
    }
    return dist;
}
```

---

## Java-Specific Essentials

### Collections Framework Quick Reference

```java
// List: ArrayList (random access), LinkedList (insert/delete)
// Set: HashSet (O(1)), TreeSet (sorted, O(log n))
// Map: HashMap (O(1)), TreeMap (sorted, O(log n))
// Queue: ArrayDeque (stack + queue), PriorityQueue (heap)

// Conversions
List<Integer> list = new ArrayList<>(Arrays.asList(1, 2, 3));
int[] arr = list.stream().mapToInt(Integer::intValue).toArray();
List<Integer> list = Arrays.stream(arr).boxed().collect(Collectors.toList());
Set<Integer> set = new HashSet<>(list);
```

### Primitive Arrays vs Collections

```java
// Primitives: int[], long[], double[], char[], boolean[]
// Cannot use generics with primitives — must box
// Arrays.sort(int[]) uses dual-pivot quicksort — O(n log n) avg
// Arrays.sort(Object[]) uses TimSort — O(n log n) guaranteed

// Convert between primitive and boxed
int[] prim = {1, 2, 3};
Integer[] boxed = Arrays.stream(prim).boxed().toArray(Integer[]::new);
```

### Generics Pitfalls

```java
// Cannot create generic arrays
// BAD: T[] arr = new T[n];
// OK:  List<T>[] arr = new List[n];  // unchecked warning

// Comparator subtraction overflow
// BAD:  (a, b) -> a - b     // overflows if a=MAX_VALUE, b=-1
// GOOD: Integer.compare(a, b)
// GOOD: Long.compare(a, b)
```

### Useful Utilities

```java
Math.abs(x)
Math.min(a, b)
Math.max(a, b)
Math.pow(base, exp)             // returns double
Math.sqrt(x)
Math.ceil(x)                    // double -> double
Math.floor(x)
Integer.MAX_VALUE
Integer.MIN_VALUE
Long.MAX_VALUE
Character.isLetterOrDigit(c)
Character.isDigit(c)
Character.toLowerCase(c)
```

### Common Performance Pitfalls

```java
// String concatenation in a loop: use StringBuilder, not +
// HashMap with mutable keys: keys must not change after insertion
// ArrayList.remove(int) vs remove(Object): remove(0) removes by index,
//   remove(Integer.valueOf(0)) removes by value
// PriorityQueue does not support decrease-key — just add duplicates
//   and skip stale entries (d > dist[u])
// ArrayDeque is faster than LinkedList for stack/queue use
// Arrays.sort on int[] is quicksort (not stable);
//   sort Integer[] or List for stable sort (TimSort)
// autoboxing in tight loops adds GC pressure — use primitive arrays
```
