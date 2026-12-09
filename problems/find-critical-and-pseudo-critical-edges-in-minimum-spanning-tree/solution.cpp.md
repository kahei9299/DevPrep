## Approach

Compute the MST weight using Kruskal's. For each edge: (1) exclude it and re-run Kruskal's — if the MST weight increases or the graph disconnects, it's critical. (2) Force-include it and complete the MST — if the total weight equals the original MST, it's pseudo-critical. Return two lists of edge indices.

## Complexity Analysis

- **Time Complexity:** O(E² × α(V)) — for each edge, re-run Kruskal's.
- **Space Complexity:** O(V + E).

## C++20 Implementation

```cpp
#include <vector>
#include <algorithm>
#include <numeric>
using namespace std;

class Solution {
public:
    vector<vector<int>> findCriticalAndPseudoCriticalEdges(int n, vector<vector<int>>& edges) {
        int E = edges.size();
        vector<int> idx(E);
        iota(idx.begin(), idx.end(), 0);
        sort(idx.begin(), idx.end(), [&](int a, int b) {
            return edges[a][2] < edges[b][2];
        });

        vector<int> par, rnk;
        auto init = [&]() { par.assign(n, 0); rnk.assign(n, 0); iota(par.begin(), par.end(), 0); };
        auto find = [&](auto& self, int x) -> int {
            if (par[x] != x) par[x] = self(self, par[x]);
            return par[x];
        };
        auto unite = [&](int a, int b) -> bool {
            a = find(find, a); b = find(find, b);
            if (a == b) return false;
            if (rnk[a] < rnk[b]) swap(a, b);
            par[b] = a;
            if (rnk[a] == rnk[b]) rnk[a]++;
            return true;
        };

        auto mst = [&](int skip, int force) -> int {
            init();
            int w = 0, cnt = 0;
            if (force >= 0) {
                w += edges[force][2];
                unite(edges[force][0], edges[force][1]);
                cnt++;
            }
            for (int i : idx) {
                if (i == skip) continue;
                if (unite(edges[i][0], edges[i][1])) {
                    w += edges[i][2];
                    cnt++;
                }
            }
            return cnt == n - 1 ? w : INT_MAX;
        };

        int baseline = mst(-1, -1);
        vector<int> critical, pseudo;
        for (int i = 0; i < E; i++) {
            if (mst(i, -1) > baseline)
                critical.push_back(i);
            else if (mst(-1, i) == baseline)
                pseudo.push_back(i);
        }
        return {critical, pseudo};
    }
};
```

## Important Edge Cases

- Single edge connecting two nodes — always critical.
- All edges have same weight — many pseudo-critical edges.
- Disconnected graph when an edge is removed — critical.
