## Approach

Multi-source BFS from all initially rotten oranges (value 2). Each minute, all adjacent fresh oranges (value 1) become rotten. Track the number of minutes elapsed. After BFS, if any fresh orange remains, return -1.

## Complexity Analysis

- **Time Complexity:** O(m × n).
- **Space Complexity:** O(m × n) for the queue.

## C++20 Implementation

```cpp
#include <vector>
#include <queue>
using namespace std;

class Solution {
public:
    int orangesRotting(vector<vector<int>>& grid) {
        int m = grid.size(), n = grid[0].size(), fresh = 0, minutes = 0;
        queue<pair<int,int>> q;
        for (int i = 0; i < m; i++)
            for (int j = 0; j < n; j++) {
                if (grid[i][j] == 2) q.push({i, j});
                else if (grid[i][j] == 1) fresh++;
            }
        while (!q.empty() && fresh > 0) {
            int sz = q.size();
            for (int k = 0; k < sz; k++) {
                auto [r, c] = q.front(); q.pop();
                for (auto [dr, dc] : {pair{0,1},{0,-1},{1,0},{-1,0}}) {
                    int nr = r + dr, nc = c + dc;
                    if (nr >= 0 && nr < m && nc >= 0 && nc < n && grid[nr][nc] == 1) {
                        grid[nr][nc] = 2;
                        fresh--;
                        q.push({nr, nc});
                    }
                }
            }
            minutes++;
        }
        return fresh == 0 ? minutes : -1;
    }
};
```

## Important Edge Cases

- No fresh oranges → return 0 (already done).
- Fresh oranges unreachable by any rotten orange → return -1.
- No rotten oranges but fresh exist → return -1.
- Empty grid → return 0.
