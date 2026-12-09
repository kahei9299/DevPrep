## Approach

DP on a grid. dp[i][j] = number of paths to reach cell (i,j). dp[i][j] = dp[i-1][j] + dp[i][j-1]. First row and first column are all 1s. Optimize to 1D array.

## Complexity Analysis

- **Time Complexity:** O(m × n).
- **Space Complexity:** O(n).

## C++20 Implementation

```cpp
class Solution {
public:
    int uniquePaths(int m, int n) {
        vector<int> dp(n, 1);
        for (int i = 1; i < m; i++)
            for (int j = 1; j < n; j++)
                dp[j] += dp[j-1];
        return dp[n-1];
    }
};
```

## Important Edge Cases

- 1×1 grid: return 1.
- 1×n or m×1: return 1 (only one path).
