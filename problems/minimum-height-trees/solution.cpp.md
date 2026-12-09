## Approach

Topological peeling: repeatedly remove leaf nodes (degree 1) layer by layer. The last remaining 1 or 2 nodes are the roots of minimum-height trees. This is because MHT roots are always at the center of the tree's longest path.

## Complexity Analysis

- **Time Complexity:** O(n).
- **Space Complexity:** O(n).

## C++20 Implementation

```cpp
#include <vector>
#include <queue>
using namespace std;

class Solution {
public:
    vector<int> findMinHeightTrees(int n, vector<vector<int>>& edges) {
        if (n == 1) return {0};
        vector<vector<int>> adj(n);
        vector<int> degree(n, 0);
        for (auto& e : edges) {
            adj[e[0]].push_back(e[1]);
            adj[e[1]].push_back(e[0]);
            degree[e[0]]++;
            degree[e[1]]++;
        }
        queue<int> leaves;
        for (int i = 0; i < n; i++)
            if (degree[i] == 1) leaves.push(i);
        int remaining = n;
        while (remaining > 2) {
            int sz = leaves.size();
            remaining -= sz;
            while (sz--) {
                int u = leaves.front(); leaves.pop();
                for (int v : adj[u])
                    if (--degree[v] == 1) leaves.push(v);
            }
        }
        vector<int> res;
        while (!leaves.empty()) { res.push_back(leaves.front()); leaves.pop(); }
        return res;
    }
};
```

## Important Edge Cases

- Single node (n=1): return [0].
- Two nodes: both are MHT roots.
- Star graph: center node is the only root.
