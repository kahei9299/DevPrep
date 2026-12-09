## Approach

A graph is a valid tree if it has exactly n-1 edges and is fully connected. Use Union-Find: for each edge, if both endpoints share a root, there's a cycle. After processing all edges, check that exactly one component remains.

## Complexity Analysis

- **Time Complexity:** O(n × α(n)) ≈ O(n) with union by rank and path compression.
- **Space Complexity:** O(n) for the parent/rank arrays.

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    bool validTree(int n, vector<vector<int>>& edges) {
        if ((int)edges.size() != n - 1) return false;
        vector<int> parent(n), rank_(n, 0);
        for (int i = 0; i < n; i++) parent[i] = i;
        auto find = [&](auto& self, int x) -> int {
            if (parent[x] != x) parent[x] = self(self, parent[x]);
            return parent[x];
        };
        for (auto& e : edges) {
            int a = find(find, e[0]), b = find(find, e[1]);
            if (a == b) return false;
            if (rank_[a] < rank_[b]) swap(a, b);
            parent[b] = a;
            if (rank_[a] == rank_[b]) rank_[a]++;
        }
        return true;
    }
};
```

## Important Edge Cases

- n=1, no edges — valid tree (single node).
- n=0 — edge case; typically valid.
- More or fewer than n-1 edges — immediately false.
