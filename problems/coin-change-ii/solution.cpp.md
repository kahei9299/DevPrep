## Approach

Unbounded knapsack counting combinations. Iterate coins in the outer loop (to avoid counting permutations). dp[j] += dp[j - coin]. dp[0] = 1 (one way to make 0).

## Complexity Analysis

- **Time Complexity:** O(amount × n) where n = number of coin types.
- **Space Complexity:** O(amount).

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int change(int amount, vector<int>& coins) {
        vector<int> dp(amount + 1, 0);
        dp[0] = 1;
        for (int c : coins)
            for (int j = c; j <= amount; j++)
                dp[j] += dp[j - c];
        return dp[amount];
    }
};
```

## Important Edge Cases

- Amount is 0: return 1 (empty combination).
- No coins and positive amount: return 0.
- Coins that don't divide amount evenly.
