## Approach

Prim's MST algorithm. Start from any point, greedily add the nearest unvisited point using a min-heap. The edge weight is the Manhattan distance. Sum all selected edges.

## Complexity Analysis

- **Time Complexity:** O(n² × log n) — n² possible edges, heap operations.
- **Space Complexity:** O(n²) for the heap in the worst case, though Prim's with adjacency can be O(n).

## C++20 Implementation

```cpp
#include <vector>
#include <queue>
using namespace std;

class Solution {
public:
    int minCostConnectPoints(vector<vector<int>>& points) {
        int n = points.size();
        vector<bool> inMST(n, false);
        priority_queue<pair<int,int>, vector<pair<int,int>>, greater<>> pq;
        pq.push({0, 0});
        int cost = 0, edges = 0;
        while (edges < n) {
            auto [d, u] = pq.top(); pq.pop();
            if (inMST[u]) continue;
            inMST[u] = true;
            cost += d;
            edges++;
            for (int v = 0; v < n; v++) {
                if (!inMST[v]) {
                    int dist = abs(points[u][0] - points[v][0]) + abs(points[u][1] - points[v][1]);
                    pq.push({dist, v});
                }
            }
        }
        return cost;
    }
};
```

## Important Edge Cases

- Single point — cost is 0.
- Two points — cost is their Manhattan distance.
- All points at same location — cost is 0.
