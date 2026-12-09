## Approach

Modified Dijkstra where the cost of a path is the maximum cell value encountered. Use a min-heap keyed by the max elevation along the path. The answer is the max value along the optimal path from (0,0) to (n-1,n-1).

## Complexity Analysis

- **Time Complexity:** O(n² × log n).
- **Space Complexity:** O(n²).

## C++20 Implementation

```cpp
#include <vector>
#include <queue>
using namespace std;

class Solution {
public:
    int swimInWater(vector<vector<int>>& grid) {
        int n = grid.size();
        vector<vector<int>> best(n, vector<int>(n, INT_MAX));
        priority_queue<tuple<int,int,int>, vector<tuple<int,int,int>>, greater<>> pq;
        best[0][0] = grid[0][0];
        pq.push({grid[0][0], 0, 0});
        int dirs[] = {0,1,0,-1,0};
        while (!pq.empty()) {
            auto [t, r, c] = pq.top(); pq.pop();
            if (r == n-1 && c == n-1) return t;
            if (t > best[r][c]) continue;
            for (int d = 0; d < 4; d++) {
                int nr = r + dirs[d], nc = c + dirs[d+1];
                if (nr < 0 || nr >= n || nc < 0 || nc >= n) continue;
                int nt = max(t, grid[nr][nc]);
                if (nt < best[nr][nc]) {
                    best[nr][nc] = nt;
                    pq.push({nt, nr, nc});
                }
            }
        }
        return best[n-1][n-1];
    }
};
```

## Important Edge Cases

- 1×1 grid: return grid[0][0].
- Grid values are a permutation of 0..n²-1 (guaranteed distinct).
