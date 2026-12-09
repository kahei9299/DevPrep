## Approach

Bellman-Ford with k+1 iterations. Each iteration relaxes all edges once. After k+1 iterations, dist[dst] contains the cheapest price with at most k stops. Use a copy of distances each iteration to avoid using updated values within the same round.

## Complexity Analysis

- **Time Complexity:** O(k × E) where E = number of flights.
- **Space Complexity:** O(V) for the distance array.

## C++20 Implementation

```cpp
#include <vector>
#include <climits>
using namespace std;

class Solution {
public:
    int findCheapestPrice(int n, vector<vector<int>>& flights, int src, int dst, int k) {
        vector<int> dist(n, INT_MAX);
        dist[src] = 0;
        for (int i = 0; i <= k; i++) {
            vector<int> prev = dist;
            for (auto& f : flights) {
                if (prev[f[0]] != INT_MAX) {
                    dist[f[1]] = min(dist[f[1]], prev[f[0]] + f[2]);
                }
            }
        }
        return dist[dst] == INT_MAX ? -1 : dist[dst];
    }
};
```

## Important Edge Cases

- k=0: only direct flights allowed.
- No path exists — return -1.
- Multiple routes with different costs and stops.
