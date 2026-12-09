## Approach

Union-Find: initialize each node as its own component. For each edge, union the two endpoints. The number of distinct roots at the end is the number of connected components.

## Complexity Analysis

- **Time Complexity:** O(n + E × α(n)) ≈ O(n + E).
- **Space Complexity:** O(n).

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int countComponents(int n, vector<vector<int>>& edges) {
        vector<int> parent(n), rank_(n, 0);
        for (int i = 0; i < n; i++) parent[i] = i;
        int components = n;
        auto find = [&](auto& self, int x) -> int {
            if (parent[x] != x) parent[x] = self(self, parent[x]);
            return parent[x];
        };
        for (auto& e : edges) {
            int a = find(find, e[0]), b = find(find, e[1]);
            if (a != b) {
                if (rank_[a] < rank_[b]) swap(a, b);
                parent[b] = a;
                if (rank_[a] == rank_[b]) rank_[a]++;
                components--;
            }
        }
        return components;
    }
};
```

## Important Edge Cases

- No edges — each node is its own component, return n.
- Fully connected graph — return 1.
- Duplicate edges — union is idempotent; no effect.
