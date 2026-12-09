## Approach

Same backtracking as N-Queens but only count solutions instead of building board strings. Track columns, forward diagonals, and backward diagonals.

## Complexity Analysis

- **Time Complexity:** O(n!).
- **Space Complexity:** O(n) for tracking arrays.

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int totalNQueens(int n) {
        int count = 0;
        vector<bool> cols(n), d1(2 * n), d2(2 * n);
        auto bt = [&](auto&& self, int r) -> void {
            if (r == n) { count++; return; }
            for (int c = 0; c < n; c++) {
                if (cols[c] || d1[r + c] || d2[r - c + n]) continue;
                cols[c] = d1[r + c] = d2[r - c + n] = true;
                self(self, r + 1);
                cols[c] = d1[r + c] = d2[r - c + n] = false;
            }
        };
        bt(bt, 0);
        return count;
    }
};
```

## Important Edge Cases

- n = 1 → 1.
- n = 2, 3 → 0.
- Known values: n=4→2, n=5→10, n=8→92.
