## Approach

Topological sort on row conditions and column conditions independently. The row topo-order determines each value's row; the column topo-order determines its column. If either has a cycle, return an empty matrix. Place each value 1..k in the matrix using the computed positions.

## Complexity Analysis

- **Time Complexity:** O(k + E) where E = total conditions.
- **Space Complexity:** O(k² + E) for the matrix and adjacency lists.

## C++20 Implementation

```cpp
#include <vector>
#include <queue>
using namespace std;

class Solution {
public:
    vector<vector<int>> buildMatrix(int k, vector<vector<int>>& rowConditions, vector<vector<int>>& colConditions) {
        auto topoSort = [&](vector<vector<int>>& conds) -> vector<int> {
            vector<vector<int>> adj(k + 1);
            vector<int> indeg(k + 1, 0);
            for (auto& c : conds) {
                adj[c[0]].push_back(c[1]);
                indeg[c[1]]++;
            }
            queue<int> q;
            for (int i = 1; i <= k; i++)
                if (indeg[i] == 0) q.push(i);
            vector<int> order;
            while (!q.empty()) {
                int u = q.front(); q.pop();
                order.push_back(u);
                for (int v : adj[u])
                    if (--indeg[v] == 0) q.push(v);
            }
            return order;
        };

        auto rowOrder = topoSort(rowConditions);
        auto colOrder = topoSort(colConditions);
        if ((int)rowOrder.size() != k || (int)colOrder.size() != k) return {};

        vector<int> rowPos(k + 1), colPos(k + 1);
        for (int i = 0; i < k; i++) {
            rowPos[rowOrder[i]] = i;
            colPos[colOrder[i]] = i;
        }
        vector<vector<int>> mat(k, vector<int>(k, 0));
        for (int v = 1; v <= k; v++)
            mat[rowPos[v]][colPos[v]] = v;
        return mat;
    }
};
```

## Important Edge Cases

- Cycle in conditions — return empty matrix.
- No conditions — any valid placement works.
- k=1 — single-element matrix [[1]].
