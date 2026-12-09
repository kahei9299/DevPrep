## Approach

Interval DP: `dp[l][r]` = max coins from bursting all balloons in `(l, r)` exclusive. For each balloon `k` chosen as the *last* to burst in the interval, `dp[l][r] = max(dp[l][k] + dp[k][r] + nums[l]*nums[k]*nums[r])`. Pad array with 1s on both ends.

## Complexity Analysis

- **Time Complexity:** O(n³).
- **Space Complexity:** O(n²).

## C++20 Implementation

```cpp
#include <vector>
#include <algorithm>
using namespace std;

class Solution {
public:
    int maxCoins(vector<int>& nums) {
        int n = nums.size();
        vector<int> a(n + 2, 1);
        for (int i = 0; i < n; i++) a[i + 1] = nums[i];
        
        vector<vector<int>> dp(n + 2, vector<int>(n + 2, 0));
        for (int len = 1; len <= n; len++) {
            for (int l = 0; l + len + 1 <= n + 1; l++) {
                int r = l + len + 1;
                for (int k = l + 1; k < r; k++) {
                    dp[l][r] = max(dp[l][r], dp[l][k] + dp[k][r] + a[l] * a[k] * a[r]);
                }
            }
        }
        return dp[0][n + 1];
    }
};
```

## Important Edge Cases

- Single balloon: return its value.
- All balloons have value 1.
