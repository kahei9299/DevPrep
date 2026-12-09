## Approach

Topological sort via Kahn's algorithm (BFS with in-degree tracking). Build an adjacency list from prerequisites. If all courses can be processed (no cycle), return true.

## Complexity Analysis

- **Time Complexity:** O(V + E) where V = numCourses, E = number of prerequisites.
- **Space Complexity:** O(V + E) for the adjacency list and in-degree array.

## C++20 Implementation

```cpp
#include <vector>
#include <queue>
using namespace std;

class Solution {
public:
    bool canFinish(int numCourses, vector<vector<int>>& prerequisites) {
        vector<vector<int>> adj(numCourses);
        vector<int> indeg(numCourses, 0);
        for (auto& p : prerequisites) {
            adj[p[1]].push_back(p[0]);
            indeg[p[0]]++;
        }
        queue<int> q;
        for (int i = 0; i < numCourses; i++)
            if (indeg[i] == 0) q.push(i);
        int count = 0;
        while (!q.empty()) {
            int u = q.front(); q.pop();
            count++;
            for (int v : adj[u])
                if (--indeg[v] == 0) q.push(v);
        }
        return count == numCourses;
    }
};
```

## Important Edge Cases

- No prerequisites — all courses can be finished.
- Self-loop prerequisite — cycle, return false.
- Disconnected course graph — still valid if no cycles.
