## Approach

Transform to subset sum: if we assign + to subset P and - to subset N, then P - N = target and P + N = sum. So P = (sum + target) / 2. Count subsets summing to P using 0/1 knapsack. If sum + target is odd or |target| > sum, return 0.

## Complexity Analysis

- **Time Complexity:** O(n × P) where P = (sum + target) / 2.
- **Space Complexity:** O(P).

## C++20 Implementation

```cpp
#include <vector>
#include <numeric>
using namespace std;

class Solution {
public:
    int findTargetSumWays(vector<int>& nums, int target) {
        int sum = accumulate(nums.begin(), nums.end(), 0);
        if ((sum + target) % 2 != 0 || abs(target) > sum) return 0;
        int P = (sum + target) / 2;
        vector<int> dp(P + 1, 0);
        dp[0] = 1;
        for (int x : nums)
            for (int j = P; j >= x; j--)
                dp[j] += dp[j - x];
        return dp[P];
    }
};
```

## Important Edge Cases

- All zeros: 2^n ways (each zero can be + or -).
- Target larger than sum: return 0.
- Sum + target is odd: return 0.
