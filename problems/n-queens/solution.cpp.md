## Approach

Backtracking row by row. Track occupied columns, forward diagonals (r + c), and backward diagonals (r - c) using sets or arrays. For each row, try placing a queen in every valid column.

## Complexity Analysis

- **Time Complexity:** O(n!) — number of valid placements decreases at each row.
- **Space Complexity:** O(n²) for the board representation in results.

## C++20 Implementation

```cpp
#include <string>
#include <vector>
using namespace std;

class Solution {
public:
    vector<vector<string>> solveNQueens(int n) {
        vector<vector<string>> result;
        vector<string> board(n, string(n, '.'));
        vector<bool> cols(n), diag1(2 * n), diag2(2 * n);
        auto bt = [&](auto&& self, int r) -> void {
            if (r == n) { result.push_back(board); return; }
            for (int c = 0; c < n; c++) {
                if (cols[c] || diag1[r + c] || diag2[r - c + n]) continue;
                board[r][c] = 'Q';
                cols[c] = diag1[r + c] = diag2[r - c + n] = true;
                self(self, r + 1);
                board[r][c] = '.';
                cols[c] = diag1[r + c] = diag2[r - c + n] = false;
            }
        };
        bt(bt, 0);
        return result;
    }
};
```

## Important Edge Cases

- n = 1 → one solution: single queen.
- n = 2 or n = 3 → no valid solutions.
- n = 4 → two distinct solutions.
