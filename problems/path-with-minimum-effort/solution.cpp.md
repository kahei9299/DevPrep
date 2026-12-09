## Approach

Modified Dijkstra: the "distance" to a cell is the maximum absolute height difference along the path. Use a min-heap keyed by effort. Relax edges when a path offers a smaller maximum difference.

## Complexity Analysis

- **Time Complexity:** O(m × n × log(m × n)) for the priority queue.
- **Space Complexity:** O(m × n).

## C++20 Implementation

```cpp
#include <vector>
#include <queue>
#include <climits>
using namespace std;

class Solution {
public:
    int minimumEffortPath(vector<vector<int>>& heights) {
        int m = heights.size(), n = heights[0].size();
        vector<vector<int>> effort(m, vector<int>(n, INT_MAX));
        priority_queue<tuple<int,int,int>, vector<tuple<int,int,int>>, greater<>> pq;
        effort[0][0] = 0;
        pq.push({0, 0, 0});
        int dirs[] = {0,1,0,-1,0};
        while (!pq.empty()) {
            auto [e, r, c] = pq.top(); pq.pop();
            if (r == m-1 && c == n-1) return e;
            if (e > effort[r][c]) continue;
            for (int d = 0; d < 4; d++) {
                int nr = r + dirs[d], nc = c + dirs[d+1];
                if (nr < 0 || nr >= m || nc < 0 || nc >= n) continue;
                int ne = max(e, abs(heights[nr][nc] - heights[r][c]));
                if (ne < effort[nr][nc]) {
                    effort[nr][nc] = ne;
                    pq.push({ne, nr, nc});
                }
            }
        }
        return 0;
    }
};
```

## Important Edge Cases

- 1×1 grid: effort is 0.
- Flat grid: effort is 0.
- Large height differences: use `abs` to handle both positive and negative differences.
