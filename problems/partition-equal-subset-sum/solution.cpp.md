## Approach

0/1 knapsack. If the total sum is odd, return false. Otherwise, find if a subset sums to sum/2 using a boolean DP bitset. dp[j] = true if subset sum j is achievable.

## Complexity Analysis

- **Time Complexity:** O(n × sum/2).
- **Space Complexity:** O(sum/2).

## C++20 Implementation

```cpp
#include <vector>
#include <numeric>
using namespace std;

class Solution {
public:
    bool canPartition(vector<int>& nums) {
        int total = accumulate(nums.begin(), nums.end(), 0);
        if (total % 2) return false;
        int target = total / 2;
        vector<bool> dp(target + 1, false);
        dp[0] = true;
        for (int x : nums)
            for (int j = target; j >= x; j--)
                dp[j] = dp[j] || dp[j - x];
        return dp[target];
    }
};
```

## Important Edge Cases

- Odd total sum: immediately false.
- Single element: false (can't split).
- Two equal elements: true.
