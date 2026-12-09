## Approach

Run DFS/BFS from all Pacific-border cells and all Atlantic-border cells separately. A cell can flow to an ocean if it can be reached from that ocean's border by moving to neighbors with equal or greater height. The answer is all cells reachable from both oceans.

## Complexity Analysis

- **Time Complexity:** O(m × n) — each cell visited at most twice (once per ocean).
- **Space Complexity:** O(m × n) for the two visited matrices.

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    vector<vector<int>> pacificAtlantic(vector<vector<int>>& heights) {
        int m = heights.size(), n = heights[0].size();
        vector<vector<bool>> pac(m, vector<bool>(n)), atl(m, vector<bool>(n));
        auto dfs = [&](auto& self, int r, int c, vector<vector<bool>>& vis) -> void {
            vis[r][c] = true;
            int dirs[] = {0,1,0,-1,0};
            for (int d = 0; d < 4; d++) {
                int nr = r + dirs[d], nc = c + dirs[d+1];
                if (nr >= 0 && nr < m && nc >= 0 && nc < n && !vis[nr][nc]
                    && heights[nr][nc] >= heights[r][c])
                    self(self, nr, nc, vis);
            }
        };
        for (int i = 0; i < m; i++) { dfs(dfs, i, 0, pac); dfs(dfs, i, n-1, atl); }
        for (int j = 0; j < n; j++) { dfs(dfs, 0, j, pac); dfs(dfs, m-1, j, atl); }
        vector<vector<int>> res;
        for (int i = 0; i < m; i++)
            for (int j = 0; j < n; j++)
                if (pac[i][j] && atl[i][j]) res.push_back({i, j});
        return res;
    }
};
```

## Important Edge Cases

- Single row or column: every cell touches both oceans.
- Flat grid (all same height): every cell reaches both oceans.
- Strictly decreasing from one corner: only the corner is in the result.
