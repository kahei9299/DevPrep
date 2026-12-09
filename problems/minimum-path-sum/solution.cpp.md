## Approach

DP on the grid. dp[i][j] = minimum path sum to reach (i,j). dp[i][j] = grid[i][j] + min(dp[i-1][j], dp[i][j-1]). First row and column accumulate. Optimize to 1D.

## Complexity Analysis

- **Time Complexity:** O(m × n).
- **Space Complexity:** O(n).

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int minPathSum(vector<vector<int>>& grid) {
        int m = grid.size(), n = grid[0].size();
        vector<int> dp(n);
        dp[0] = grid[0][0];
        for (int j = 1; j < n; j++) dp[j] = dp[j-1] + grid[0][j];
        for (int i = 1; i < m; i++) {
            dp[0] += grid[i][0];
            for (int j = 1; j < n; j++)
                dp[j] = grid[i][j] + min(dp[j], dp[j-1]);
        }
        return dp[n-1];
    }
};
```

## Important Edge Cases

- 1×1 grid: return grid[0][0].
- Single row or column: sum all elements.
