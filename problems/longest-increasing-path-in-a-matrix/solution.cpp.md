## Approach

Use DFS with memoization from each cell. Since edges only go to strictly larger neighbors, the graph is a DAG and memoization is safe without a visited set. The longest path from any cell is 1 plus the max of paths from its strictly-larger neighbors.

## Complexity Analysis

- **Time Complexity:** O(m·n) — each cell computed once.
- **Space Complexity:** O(m·n) for the memo table.

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int longestIncreasingPath(vector<vector<int>>& matrix) {
        int m = matrix.size(), n = matrix[0].size();
        vector<vector<int>> memo(m, vector<int>(n, 0));
        int ans = 0;
        
        auto dfs = [&](auto& self, int r, int c) -> int {
            if (memo[r][c]) return memo[r][c];
            int best = 1;
            int dirs[] = {0, 1, 0, -1, 0};
            for (int d = 0; d < 4; d++) {
                int nr = r + dirs[d], nc = c + dirs[d + 1];
                if (nr >= 0 && nr < m && nc >= 0 && nc < n && matrix[nr][nc] > matrix[r][c])
                    best = max(best, 1 + self(self, nr, nc));
            }
            return memo[r][c] = best;
        };
        
        for (int i = 0; i < m; i++)
            for (int j = 0; j < n; j++)
                ans = max(ans, dfs(dfs, i, j));
        return ans;
    }
};
```

## Important Edge Cases

- 1×1 matrix: answer is 1.
- All equal values: answer is 1 (no strictly increasing neighbor).
- Long snake-like increasing paths across the entire grid.
