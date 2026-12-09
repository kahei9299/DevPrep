## Approach

Build a weighted directed graph: a/b = val means edge a→b with weight val and b→a with weight 1/val. For each query, BFS/DFS to find a path from numerator to denominator, multiplying edge weights. If no path exists, return "-1.0". The judge expects string results.

## Complexity Analysis

- **Time Complexity:** O(Q × (V + E)) where Q = queries, V = variables, E = equations.
- **Space Complexity:** O(V + E) for the graph.

## C++20 Implementation

```cpp
#include <vector>
#include <string>
#include <unordered_map>
#include <unordered_set>
#include <queue>
using namespace std;

class Solution {
public:
    vector<string> calcEquation(vector<vector<string>>& equations, vector<string>& values, vector<vector<string>>& queries) {
        unordered_map<string, vector<pair<string, double>>> graph;
        for (int i = 0; i < (int)equations.size(); i++) {
            double v = stod(values[i]);
            graph[equations[i][0]].push_back({equations[i][1], v});
            graph[equations[i][1]].push_back({equations[i][0], 1.0 / v});
        }

        auto bfs = [&](const string& src, const string& dst) -> double {
            if (!graph.contains(src) || !graph.contains(dst)) return -1.0;
            if (src == dst) return 1.0;
            unordered_set<string> vis;
            queue<pair<string, double>> q;
            q.push({src, 1.0});
            vis.insert(src);
            while (!q.empty()) {
                auto [node, prod] = q.front(); q.pop();
                for (auto& [nei, w] : graph[node]) {
                    if (nei == dst) return prod * w;
                    if (!vis.contains(nei)) {
                        vis.insert(nei);
                        q.push({nei, prod * w});
                    }
                }
            }
            return -1.0;
        };

        vector<string> res;
        for (auto& qr : queries) {
            double val = bfs(qr[0], qr[1]);
            char buf[64];
            snprintf(buf, sizeof(buf), "%.5f", val);
            res.push_back(buf);
        }
        return res;
    }
};
```

## Important Edge Cases

- Query with unknown variable — return "-1.0".
- Query a/a where a is known — return "1.0".
- Chained divisions: a/b and b/c known, query a/c.
