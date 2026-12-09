## Approach

Use dynamic programming with memoization over states `(i, m)` where `i` is the current pile index and `m` is the current M value. The current player takes `x` piles (1 ≤ x ≤ 2m) and the opponent then plays optimally from state `(i+x, max(m, x))`. Use suffix sums to quickly compute stone totals.

## Complexity Analysis

- **Time Complexity:** O(n³) — O(n²) states, each examining up to O(n) choices.
- **Space Complexity:** O(n²) for the memoization table.

## C++20 Implementation

```cpp
#include <vector>
#include <algorithm>
using namespace std;

class Solution {
public:
    int stoneGameII(vector<int>& piles) {
        int n = piles.size();
        vector<int> suffix(n + 1, 0);
        for (int i = n - 1; i >= 0; i--)
            suffix[i] = suffix[i + 1] + piles[i];
        
        vector<vector<int>> dp(n, vector<int>(n + 1, 0));
        
        for (int i = n - 1; i >= 0; i--) {
            for (int m = n; m >= 1; m--) {
                if (i + 2 * m >= n) {
                    dp[i][m] = suffix[i];
                } else {
                    for (int x = 1; x <= 2 * m; x++) {
                        dp[i][m] = max(dp[i][m], suffix[i] - dp[i + x][max(m, x)]);
                    }
                }
            }
        }
        return dp[0][1];
    }
};
```

## Important Edge Cases

- Single pile: return that pile's value.
- Player can take all remaining piles when `2*M >= remaining`.
- Both players play optimally — minimax via suffix subtraction.
