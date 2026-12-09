## Approach

Bottom-up DP. dp[i] = number of combinations summing to i. For each amount from 1 to target, try each number: dp[i] += dp[i - num]. This counts permutations (order matters), which is what the problem asks.

## Complexity Analysis

- **Time Complexity:** O(target × n).
- **Space Complexity:** O(target).

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int combinationSum4(vector<int>& nums, int target) {
        const int MOD = 1'000'000'007;
        vector<int> dp(target + 1, 0);
        dp[0] = 1;
        for (int i = 1; i <= target; i++)
            for (int x : nums)
                if (x <= i) dp[i] = (dp[i] + dp[i - x]) % MOD;
        return dp[target];
    }
};
```

## Important Edge Cases

- Target is 0: return 1 (empty combination).
- No nums can reach target: return 0.
- Using `unsigned int` to avoid signed overflow on intermediate sums (the result fits in int).
