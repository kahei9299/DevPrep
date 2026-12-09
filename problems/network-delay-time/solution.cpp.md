## Approach

Classic Dijkstra from source node k. Build an adjacency list from the edges. Find the shortest path to all nodes. The answer is the maximum shortest path distance — the time for the last node to receive the signal. Return -1 if any node is unreachable.

## Complexity Analysis

- **Time Complexity:** O(E × log V) with a min-heap.
- **Space Complexity:** O(V + E).

## C++20 Implementation

```cpp
#include <vector>
#include <queue>
#include <climits>
using namespace std;

class Solution {
public:
    int networkDelayTime(vector<vector<int>>& times, int n, int k) {
        vector<vector<pair<int,int>>> adj(n + 1);
        for (auto& t : times)
            adj[t[0]].push_back({t[1], t[2]});
        vector<int> dist(n + 1, INT_MAX);
        dist[k] = 0;
        priority_queue<pair<int,int>, vector<pair<int,int>>, greater<>> pq;
        pq.push({0, k});
        while (!pq.empty()) {
            auto [d, u] = pq.top(); pq.pop();
            if (d > dist[u]) continue;
            for (auto [v, w] : adj[u]) {
                if (dist[u] + w < dist[v]) {
                    dist[v] = dist[u] + w;
                    pq.push({dist[v], v});
                }
            }
        }
        int ans = 0;
        for (int i = 1; i <= n; i++) {
            if (dist[i] == INT_MAX) return -1;
            ans = max(ans, dist[i]);
        }
        return ans;
    }
};
```

## Important Edge Cases

- Source node is the only node — return 0.
- Disconnected graph — return -1.
- Nodes are 1-indexed.
