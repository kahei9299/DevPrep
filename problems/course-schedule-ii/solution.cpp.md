## Approach

Kahn's algorithm — BFS topological sort. Process nodes with zero in-degree, collecting the order. If the result has fewer than numCourses nodes, a cycle exists and we return an empty array.

## Complexity Analysis

- **Time Complexity:** O(V + E).
- **Space Complexity:** O(V + E).

## C++20 Implementation

```cpp
#include <vector>
#include <queue>
using namespace std;

class Solution {
public:
    vector<int> findOrder(int numCourses, vector<vector<int>>& prerequisites) {
        vector<vector<int>> adj(numCourses);
        vector<int> indeg(numCourses, 0);
        for (auto& p : prerequisites) {
            adj[p[1]].push_back(p[0]);
            indeg[p[0]]++;
        }
        queue<int> q;
        for (int i = 0; i < numCourses; i++)
            if (indeg[i] == 0) q.push(i);
        vector<int> order;
        while (!q.empty()) {
            int u = q.front(); q.pop();
            order.push_back(u);
            for (int v : adj[u])
                if (--indeg[v] == 0) q.push(v);
        }
        return order.size() == (size_t)numCourses ? order : vector<int>{};
    }
};
```

## Important Edge Cases

- Cycle in prerequisites — return empty array.
- No prerequisites — return 0..n-1 in any order.
- Multiple valid orderings — any topological order is accepted.
