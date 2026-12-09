# C++20 — LeetCode Cheatsheet

## Core Syntax

### Variables and Types

```cpp
int x = 10;
long long big = 1e18;       // use for large values to avoid overflow
double f = 3.14;
bool b = true;
string s = "hello";
char c = 'a';
// INT_MAX = 2147483647, INT_MIN = -2147483648
// Use long long when values can exceed ~2*10^9
```

### Functions

```cpp
int solve(vector<int>& nums, int target) {
    return -1;
}

// Lambda
auto cmp = [](int a, int b) { return a > b; };
```

### Conditionals and Loops

```cpp
// Ternary
int val = cond ? a : b;

for (int i = 0; i < n; i++) {}
for (int i = n - 1; i >= 0; i--) {}
for (auto& x : arr) {}       // range-based for
for (auto& [k, v] : mp) {}   // structured bindings (C++17)

while (left < right) {}
```

### String Operations

```cpp
s.size()          // or s.length()
s.substr(pos, len)
s.find("abc")     // string::npos if not found
s += "more";
reverse(s.begin(), s.end());
to_string(42)     // int -> string
stoi("42")        // string -> int
stoll("123456789012345")  // string -> long long
tolower(c)        // single char
toupper(c)
isalnum(c)
isdigit(c)
isalpha(c)
```

### I/O for Judge

```cpp
// Cojudge passes args via function signature — no cin/cout needed
// Return the answer from your function
```

---

## Data Structures

### Arrays / Vectors

```cpp
vector<int> arr(n, 0);       // n zeros
vector<int> arr = {1, 2, 3};
arr.push_back(val);
arr.pop_back();
arr.size();
arr.empty();
arr.back();                   // last element
arr.front();                  // first element
arr.resize(n);
sort(arr.begin(), arr.end());
reverse(arr.begin(), arr.end());
```

### 2D Vectors

```cpp
vector<vector<int>> grid(rows, vector<int>(cols, 0));
```

### Linked Lists (Given by Judge)

```cpp
struct ListNode {
    int val;
    ListNode* next;
    ListNode(int x) : val(x), next(nullptr) {}
};

ListNode dummy(0);
dummy.next = head;
```

### Stacks

```cpp
stack<int> st;
st.push(val);
st.pop();                     // void — does not return
st.top();                     // peek
st.empty();
st.size();
```

### Queues / Deques

```cpp
queue<int> q;
q.push(val);
q.pop();
q.front();
q.back();

deque<int> dq;
dq.push_back(val);
dq.push_front(val);
dq.pop_back();
dq.pop_front();
dq.front();
dq.back();
```

### Hash Maps

```cpp
unordered_map<string, int> mp;
mp[key] = val;
mp.count(key);               // 0 or 1
mp.erase(key);
for (auto& [k, v] : mp) {}

// operator[] inserts default value if key missing
// use mp.count(key) or mp.find(key) to check existence
```

### Hash Sets

```cpp
unordered_set<int> s;
s.insert(val);
s.erase(val);
s.count(val);                 // 0 or 1
s.find(val) != s.end();
```

### Ordered Maps / Sets (Sorted, O(log n))

```cpp
map<int, int> mp;             // sorted by key
set<int> s;                   // sorted unique elements

s.insert(val);
s.erase(val);
s.lower_bound(val);           // >= val
s.upper_bound(val);           // > val
auto it = s.begin();          // smallest
auto it = prev(s.end());     // largest

// multiset allows duplicates
multiset<int> ms;
ms.erase(ms.find(val));      // erase ONE occurrence
```

### Heaps / Priority Queues

```cpp
// Max heap (default)
priority_queue<int> maxH;
maxH.push(val);
maxH.top();                   // largest
maxH.pop();

// Min heap
priority_queue<int, vector<int>, greater<int>> minH;
minH.push(val);
minH.top();                   // smallest
minH.pop();

// Custom comparator
auto cmp = [](const pair<int,int>& a, const pair<int,int>& b) {
    return a.second > b.second;  // min by second
};
priority_queue<pair<int,int>, vector<pair<int,int>>, decltype(cmp)> pq(cmp);
```

### Graph — Adjacency List

```cpp
vector<vector<int>> graph(n);
for (auto& [u, v] : edges) {
    graph[u].push_back(v);
    graph[v].push_back(u);    // undirected
}

// Weighted
vector<vector<pair<int,int>>> graph(n);  // {neighbor, weight}
```

---

## Algorithms and Patterns

### Sorting with Custom Comparator

```cpp
sort(arr.begin(), arr.end());                    // ascending
sort(arr.begin(), arr.end(), greater<int>());    // descending
sort(arr.begin(), arr.end(), [](auto& a, auto& b) {
    return a.first == b.first ? a.second > b.second : a.first < b.first;
});
```

### Binary Search

```cpp
int lo = 0, hi = n - 1;
while (lo <= hi) {
    int mid = lo + (hi - lo) / 2;  // avoids overflow
    if (arr[mid] == target) return mid;
    else if (arr[mid] < target) lo = mid + 1;
    else hi = mid - 1;
}
return -1;  // or lo for insertion point

// STL
lower_bound(arr.begin(), arr.end(), target);  // >= target
upper_bound(arr.begin(), arr.end(), target);  // > target
binary_search(arr.begin(), arr.end(), target); // bool
```

### Two Pointers

```cpp
int left = 0, right = n - 1;
while (left < right) {
    int s = arr[left] + arr[right];
    if (s == target) return {left, right};
    else if (s < target) left++;
    else right--;
}
```

### Sliding Window

```cpp
int left = 0;
for (int right = 0; right < n; right++) {
    // expand: add arr[right] to window
    while (window_invalid()) {
        // shrink: remove arr[left]
        left++;
    }
    // update answer
}
```

### Prefix Sums

```cpp
vector<int> prefix(n + 1, 0);
for (int i = 0; i < n; i++)
    prefix[i + 1] = prefix[i] + arr[i];
// sum of arr[l..r] = prefix[r+1] - prefix[l]
```

### DFS (Graph)

```cpp
vector<bool> visited(n, false);
function<void(int)> dfs = [&](int u) {
    visited[u] = true;
    for (int v : graph[u])
        if (!visited[v]) dfs(v);
};

// Iterative
stack<int> stk;
stk.push(start);
visited[start] = true;
while (!stk.empty()) {
    int u = stk.top(); stk.pop();
    for (int v : graph[u]) {
        if (!visited[v]) {
            visited[v] = true;
            stk.push(v);
        }
    }
}
```

### BFS (Graph)

```cpp
queue<int> q;
vector<bool> visited(n, false);
q.push(start);
visited[start] = true;
int dist = 0;
while (!q.empty()) {
    int sz = q.size();
    for (int i = 0; i < sz; i++) {
        int u = q.front(); q.pop();
        for (int v : graph[u]) {
            if (!visited[v]) {
                visited[v] = true;
                q.push(v);
            }
        }
    }
    dist++;
}
```

### Recursion / Backtracking

```cpp
vector<vector<int>> result;
vector<int> path;

void backtrack(vector<int>& choices) {
    if (is_solution(path)) {
        result.push_back(path);
        return;
    }
    for (int c : choices) {
        if (!is_valid(c)) continue;
        path.push_back(c);
        backtrack(next_choices);
        path.pop_back();
    }
}
```

### Dynamic Programming

```cpp
// 1D
vector<int> dp(n + 1, 0);
for (int i = 1; i <= n; i++)
    dp[i] = dp[i-1] + ...;

// 2D
vector<vector<int>> dp(n + 1, vector<int>(m + 1, 0));
for (int i = 1; i <= n; i++)
    for (int j = 1; j <= m; j++)
        dp[i][j] = ...;

// Space-optimized 1D from 2D (when dp[i] depends only on dp[i-1])
vector<int> dp(m + 1, 0);
for (int i = 1; i <= n; i++)
    for (int j = m; j >= 1; j--)  // reverse for 0/1 knapsack
        dp[j] = ...;
```

### Tree Traversal

```cpp
// Inorder (left, root, right)
void inorder(TreeNode* node) {
    if (!node) return;
    inorder(node->left);
    // visit node
    inorder(node->right);
}

// Iterative inorder
stack<TreeNode*> stk;
TreeNode* cur = root;
while (cur || !stk.empty()) {
    while (cur) { stk.push(cur); cur = cur->left; }
    cur = stk.top(); stk.pop();
    // visit cur
    cur = cur->right;
}

// Level order (BFS)
queue<TreeNode*> q;
if (root) q.push(root);
while (!q.empty()) {
    int sz = q.size();
    for (int i = 0; i < sz; i++) {
        auto node = q.front(); q.pop();
        // visit node
        if (node->left)  q.push(node->left);
        if (node->right) q.push(node->right);
    }
}
```

### Union-Find (Disjoint Set)

```cpp
class UnionFind {
public:
    vector<int> parent, rank_;
    UnionFind(int n) : parent(n), rank_(n, 0) {
        iota(parent.begin(), parent.end(), 0);
    }
    int find(int x) {
        if (parent[x] != x)
            parent[x] = find(parent[x]);  // path compression
        return parent[x];
    }
    bool unite(int x, int y) {
        int px = find(x), py = find(y);
        if (px == py) return false;
        if (rank_[px] < rank_[py]) swap(px, py);
        parent[py] = px;
        if (rank_[px] == rank_[py]) rank_[px]++;
        return true;
    }
};
```

### Dijkstra's Algorithm

```cpp
vector<long long> dijkstra(vector<vector<pair<int,int>>>& graph, int start, int n) {
    vector<long long> dist(n, LLONG_MAX);
    dist[start] = 0;
    // {distance, node}
    priority_queue<pair<long long,int>, vector<pair<long long,int>>, greater<>> pq;
    pq.push({0, start});
    while (!pq.empty()) {
        auto [d, u] = pq.top(); pq.pop();
        if (d > dist[u]) continue;
        for (auto& [v, w] : graph[u]) {
            if (dist[u] + w < dist[v]) {
                dist[v] = dist[u] + w;
                pq.push({dist[v], v});
            }
        }
    }
    return dist;
}
```

---

## C++-Specific Essentials

### STL Algorithms

```cpp
#include <algorithm>
#include <numeric>

sort(v.begin(), v.end());
reverse(v.begin(), v.end());
*min_element(v.begin(), v.end());
*max_element(v.begin(), v.end());
accumulate(v.begin(), v.end(), 0LL);  // sum (use 0LL for long long)
count(v.begin(), v.end(), val);
fill(v.begin(), v.end(), 0);
unique(v.begin(), v.end());           // removes adjacent dupes, returns new end
next_permutation(v.begin(), v.end()); // modifies in-place, returns false when done
```

### Iterators

```cpp
auto it = s.find(val);
if (it != s.end()) { /* found */ }
auto it = s.lower_bound(val);  // first >= val
auto it = s.upper_bound(val);  // first > val
advance(it, n);                // move iterator n steps
auto it2 = next(it);           // next without modifying
auto it2 = prev(it);           // previous without modifying
```

### References and Pointers

```cpp
// Pass by reference to avoid copies
void solve(vector<int>& arr) {}

// Use const ref for read-only
int getMax(const vector<int>& arr) {}

// auto& in range-for to avoid copies
for (auto& [k, v] : mp) {}
```

### Comparators

```cpp
// For sort
sort(v.begin(), v.end(), [](const auto& a, const auto& b) {
    return a < b;  // ascending (return true if a should come before b)
});

// For priority_queue (reversed — return true if a has LOWER priority)
auto cmp = [](int a, int b) { return a > b; };  // min heap
priority_queue<int, vector<int>, decltype(cmp)> pq(cmp);

// For set/map
struct Cmp {
    bool operator()(int a, int b) const { return a > b; }
};
set<int, Cmp> s;
```

### Integer Overflow

```cpp
// Multiply before adding to avoid overflow
long long result = (long long)a * b;

// Use 1LL to force long long arithmetic
long long big = 1LL << 40;

// Mod arithmetic
const int MOD = 1e9 + 7;
long long ans = ((long long)a * b) % MOD;
ans = (ans + MOD) % MOD;  // handle negative mod
```

### C++20 Features

```cpp
#include <ranges>
#include <bit>
#include <span>

// .contains() on associative containers
unordered_map<int,int> m;
if (m.contains(key)) {}  // cleaner than m.find(key) != m.end()
unordered_set<int> s;
if (s.contains(val)) {}

// ranges::sort — works on containers directly
vector<int> v = {3, 1, 2};
ranges::sort(v);
ranges::sort(v, greater<>());  // descending

// ranges with projections
vector<pair<int,int>> intervals;
ranges::sort(intervals, {}, &pair<int,int>::first);  // sort by first element

// std::span — non-owning view over contiguous data
void process(span<const int> data) {
    for (int x : data) {}
}
vector<int> nums = {1, 2, 3};
process(nums);             // implicit conversion
process(span(nums).subspan(1));  // view of [2, 3]

// std::popcount / std::bit_width
int bits = popcount(static_cast<unsigned>(n));  // number of set bits
int width = bit_width(static_cast<unsigned>(n)); // floor(log2(n)) + 1

// structured bindings (C++17, commonly used with C++20)
auto [key, value] = *m.begin();
for (auto& [k, v] : m) {}

// string_view — non-owning string reference
void search(string_view sv) {
    sv.substr(1, 3);  // no allocation
}
```

### Common Pitfalls

```cpp
// size() returns unsigned — subtracting can underflow
// BAD: for (int i = 0; i < v.size() - 1; i++)  // if v is empty, wraps to huge number
// GOOD: for (int i = 0; i + 1 < (int)v.size(); i++)

// unordered_map worst case is O(n) — use map if TLE on hash collisions
// priority_queue::top() on empty queue is UB
// stack::top() / queue::front() on empty is UB — always check empty() first
// Integer division truncates toward zero: -7/2 = -3, not -4
// Bit shift on signed negative is implementation-defined
```
