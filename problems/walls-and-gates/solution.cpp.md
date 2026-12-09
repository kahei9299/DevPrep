## Approach

Multi-source BFS starting from all gates (cells with value 0) simultaneously. Each step increments the distance by 1. Empty rooms (INT_MAX / large value) are updated with the shortest distance to any gate. Walls (-1) and already-visited cells are skipped.

## Complexity Analysis

- **Time Complexity:** O(m × n) — each cell visited at most once.
- **Space Complexity:** O(m × n) for the queue.

## C++20 Implementation

```cpp
#include <vector>
#include <queue>
using namespace std;

class Solution {
public:
    vector<vector<int>> wallsAndGates(vector<vector<int>>& rooms) {
        int m = rooms.size(), n = rooms[0].size();
        queue<pair<int,int>> q;
        for (int i = 0; i < m; i++)
            for (int j = 0; j < n; j++)
                if (rooms[i][j] == 0) q.push({i, j});
        while (!q.empty()) {
            auto [r, c] = q.front(); q.pop();
            for (auto [dr, dc] : {pair{0,1},{0,-1},{1,0},{-1,0}}) {
                int nr = r + dr, nc = c + dc;
                if (nr < 0 || nr >= m || nc < 0 || nc >= n) continue;
                if (rooms[nr][nc] <= rooms[r][c] + 1) continue;
                rooms[nr][nc] = rooms[r][c] + 1;
                q.push({nr, nc});
            }
        }
        return rooms;
    }
};
```

## Important Edge Cases

- No gates → empty rooms stay at INT_MAX.
- Room surrounded by walls → unreachable, stays at INT_MAX.
- Gate adjacent to another gate → both remain 0.
