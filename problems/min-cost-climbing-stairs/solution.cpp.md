## Approach

dp[i] = min cost to reach step i. dp[i] = min(dp[i-1] + cost[i-1], dp[i-2] + cost[i-2]). The answer is dp[n] where n = cost.size(). Optimize to O(1) space with two variables.

## Complexity Analysis

- **Time Complexity:** O(n).
- **Space Complexity:** O(1).

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int minCostClimbingStairs(vector<int>& cost) {
        int a = 0, b = 0;
        for (int i = 2; i <= (int)cost.size(); i++) {
            int c = min(b + cost[i-1], a + cost[i-2]);
            a = b;
            b = c;
        }
        return b;
    }
};
```

## Important Edge Cases

- Two steps: min(cost[0], cost[1]).
- All costs are 0: answer is 0.
