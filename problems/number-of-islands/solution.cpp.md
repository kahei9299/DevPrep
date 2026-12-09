## Approach

Iterate through the grid. When a land cell (1) is found, increment the island count and BFS/DFS to mark all connected land cells as visited (set to 0). Note: Cojudge uses `int` grids, not `char`.

## Complexity Analysis

- **Time Complexity:** O(m × n) — each cell visited at most twice.
- **Space Complexity:** O(m × n) worst case for the BFS queue.

## C++20 Implementation

```cpp
#include <vector>
#include <queue>
using namespace std;

class Solution {
public:
    int numIslands(vector<vector<int>>& grid) {
        int m = grid.size(), n = grid[0].size(), count = 0;
        for (int i = 0; i < m; i++) {
            for (int j = 0; j < n; j++) {
                if (grid[i][j] != 1) continue;
                count++;
                queue<pair<int,int>> q;
                q.push({i, j});
                grid[i][j] = 0;
                while (!q.empty()) {
                    auto [r, c] = q.front(); q.pop();
                    for (auto [dr, dc] : {pair{0,1},{0,-1},{1,0},{-1,0}}) {
                        int nr = r + dr, nc = c + dc;
                        if (nr >= 0 && nr < m && nc >= 0 && nc < n && grid[nr][nc] == 1) {
                            grid[nr][nc] = 0;
                            q.push({nr, nc});
                        }
                    }
                }
            }
        }
        return count;
    }
};
```

## Important Edge Cases

- Empty grid → 0 islands.
- All water → 0.
- All land → 1 island.
- Diagonal-only connection does NOT count (4-directional).
