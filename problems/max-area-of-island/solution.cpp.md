## Approach

Similar to Number of Islands. For each unvisited land cell, DFS/BFS to count the connected area, marking cells as visited. Track the maximum area found.

## Complexity Analysis

- **Time Complexity:** O(m × n).
- **Space Complexity:** O(m × n) worst case for the queue/stack.

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int maxAreaOfIsland(vector<vector<int>>& grid) {
        int m = grid.size(), n = grid[0].size(), best = 0;
        auto dfs = [&](auto&& self, int r, int c) -> int {
            if (r < 0 || r >= m || c < 0 || c >= n || grid[r][c] != 1) return 0;
            grid[r][c] = 0;
            return 1 + self(self, r+1, c) + self(self, r-1, c) +
                       self(self, r, c+1) + self(self, r, c-1);
        };
        for (int i = 0; i < m; i++)
            for (int j = 0; j < n; j++)
                if (grid[i][j] == 1)
                    best = max(best, dfs(dfs, i, j));
        return best;
    }
};
```

## Important Edge Cases

- No land → return 0.
- Multiple islands → track the largest.
- Grid with one cell → area is 0 or 1.
