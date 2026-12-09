## Approach

DP from the end. dp[i] = maximum score difference (current player minus opponent) starting from index i. The current player can take 1, 2, or 3 stones. dp[i] = max over k=1..3 of (sum of stones[i..i+k-1] - dp[i+k]). If dp[0] > 0, Alice wins; if 0, tie; if < 0, Bob wins.

## Complexity Analysis

- **Time Complexity:** O(n).
- **Space Complexity:** O(n) (can be optimized to O(1) with 3 variables).

## C++20 Implementation

```cpp
#include <vector>
#include <string>
#include <climits>
using namespace std;

class Solution {
public:
    string stoneGameIII(vector<int>& stoneValue) {
        int n = stoneValue.size();
        vector<int> dp(n + 1, 0);
        for (int i = n - 1; i >= 0; i--) {
            dp[i] = INT_MIN;
            int sum = 0;
            for (int k = 1; k <= 3 && i + k <= n; k++) {
                sum += stoneValue[i + k - 1];
                dp[i] = max(dp[i], sum - dp[i + k]);
            }
        }
        if (dp[0] > 0) return "Alice";
        if (dp[0] < 0) return "Bob";
        return "Tie";
    }
};
```

## Important Edge Cases

- All negative values: player may still need to take stones.
- Single stone: Alice takes it, wins if positive.
- Tie when scores are exactly equal.
