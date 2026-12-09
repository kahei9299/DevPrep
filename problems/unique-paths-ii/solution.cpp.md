## Approach

Same DP as Unique Paths but cells with obstacles have 0 paths. dp[j] = 0 if obstacle, otherwise dp[j] += dp[j-1].

## Complexity Analysis

- **Time Complexity:** O(m × n).
- **Space Complexity:** O(n).

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int uniquePathsWithObstacles(vector<vector<int>>& obstacleGrid) {
        int m = obstacleGrid.size(), n = obstacleGrid[0].size();
        if (obstacleGrid[0][0] || obstacleGrid[m-1][n-1]) return 0;
        vector<long long> dp(n, 0);
        dp[0] = 1;
        for (int i = 0; i < m; i++)
            for (int j = 0; j < n; j++) {
                if (obstacleGrid[i][j]) { dp[j] = 0; continue; }
                if (j > 0) dp[j] += dp[j-1];
            }
        return dp[n-1];
    }
};
```

## Important Edge Cases

- Start or end is an obstacle: return 0.
- Entire row blocked: all cells beyond it have 0 paths.
