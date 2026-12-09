## Approach

Bottom-up DP. dp[i] = minimum coins to make amount i. For each amount from 1 to target, try each coin: dp[i] = min(dp[i], dp[i - coin] + 1). Initialize dp[0] = 0, rest to amount+1 (sentinel).

## Complexity Analysis

- **Time Complexity:** O(amount × n) where n = number of coin types.
- **Space Complexity:** O(amount).

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int coinChange(vector<int>& coins, int amount) {
        vector<int> dp(amount + 1, amount + 1);
        dp[0] = 0;
        for (int i = 1; i <= amount; i++)
            for (int c : coins)
                if (c <= i) dp[i] = min(dp[i], dp[i - c] + 1);
        return dp[amount] > amount ? -1 : dp[amount];
    }
};
```

## Important Edge Cases

- amount = 0: return 0.
- No combination possible: return -1.
- Single coin equal to amount: return 1.
