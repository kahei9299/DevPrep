## Approach

Process edges in order using Union-Find. The first edge whose endpoints already share a root forms the cycle — return that edge. The problem guarantees exactly one redundant edge exists.

## Complexity Analysis

- **Time Complexity:** O(n × α(n)) ≈ O(n).
- **Space Complexity:** O(n).

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    vector<int> findRedundantConnection(vector<vector<int>>& edges) {
        int n = edges.size();
        vector<int> parent(n + 1), rank_(n + 1, 0);
        for (int i = 0; i <= n; i++) parent[i] = i;
        auto find = [&](auto& self, int x) -> int {
            if (parent[x] != x) parent[x] = self(self, parent[x]);
            return parent[x];
        };
        for (auto& e : edges) {
            int a = find(find, e[0]), b = find(find, e[1]);
            if (a == b) return e;
            if (rank_[a] < rank_[b]) swap(a, b);
            parent[b] = a;
            if (rank_[a] == rank_[b]) rank_[a]++;
        }
        return {};
    }
};
```

## Important Edge Cases

- Nodes are 1-indexed (parent array sized n+1).
- If multiple edges could be removed, return the last one in the input (guaranteed by processing in order).
