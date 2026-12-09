## Approach

Backtracking DFS from every cell. For each cell matching the first character, explore all 4 directions. Mark cells as visited by temporarily modifying them, then restore on backtrack.

## Complexity Analysis

- **Time Complexity:** O(m × n × 4^L), where L is the word length — each cell starts a DFS.
- **Space Complexity:** O(L) recursion stack depth.

## C++20 Implementation

```cpp
#include <vector>
#include <string>
using namespace std;

class Solution {
public:
    bool exist(vector<vector<char>>& board, string word) {
        int m = board.size(), n = board[0].size();
        auto dfs = [&](auto&& self, int r, int c, int k) -> bool {
            if (k == (int)word.size()) return true;
            if (r < 0 || r >= m || c < 0 || c >= n || board[r][c] != word[k]) return false;
            char tmp = board[r][c];
            board[r][c] = '#';
            bool found = self(self, r + 1, c, k + 1) || self(self, r - 1, c, k + 1) ||
                         self(self, r, c + 1, k + 1) || self(self, r, c - 1, k + 1);
            board[r][c] = tmp;
            return found;
        };
        for (int i = 0; i < m; i++)
            for (int j = 0; j < n; j++)
                if (dfs(dfs, i, j, 0)) return true;
        return false;
    }
};
```

## Important Edge Cases

- Word longer than total cells → impossible.
- Single character word → find any matching cell.
- Board has only one cell → check if it matches a one-char word.
