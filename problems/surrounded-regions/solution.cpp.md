## Approach

Any 'O' connected to the border cannot be captured. Run DFS from every border 'O' to mark all connected 'O's as safe. Then flip every remaining 'O' to 'X'. The judge takes string rows where 'O' and 'X' are characters.

## Complexity Analysis

- **Time Complexity:** O(m × n) — each cell visited at most once.
- **Space Complexity:** O(m × n) worst-case recursion depth.

## C++20 Implementation

```cpp
#include <string>
#include <vector>
using namespace std;

class Solution {
public:
    vector<string> solve(vector<string>& board) {
        int m = board.size(), n = board[0].size();
        auto dfs = [&](auto& self, int r, int c) -> void {
            if (r < 0 || r >= m || c < 0 || c >= n || board[r][c] != 'O') return;
            board[r][c] = '#';
            self(self, r+1, c); self(self, r-1, c);
            self(self, r, c+1); self(self, r, c-1);
        };
        for (int i = 0; i < m; i++) { dfs(dfs, i, 0); dfs(dfs, i, n-1); }
        for (int j = 0; j < n; j++) { dfs(dfs, 0, j); dfs(dfs, m-1, j); }
        for (int i = 0; i < m; i++)
            for (int j = 0; j < n; j++)
                board[i][j] = (board[i][j] == '#') ? 'O' : 'X';
        return board;
    }
};
```

## Important Edge Cases

- Board with no 'O' cells.
- All 'O' cells on the border (nothing captured).
- Single row or single column board.
