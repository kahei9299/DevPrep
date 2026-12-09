## Approach

Collect every upward price movement. Whenever tomorrow's price is higher than today's, add the difference to profit. This is equivalent to buying and selling at every local minimum and maximum.

## Complexity Analysis

- **Time Complexity:** O(n)
- **Space Complexity:** O(1)

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int maxProfit(vector<int>& prices) {
        int profit = 0;
        for (int i = 1; i < (int)prices.size(); i++) {
            if (prices[i] > prices[i - 1]) {
                profit += prices[i] - prices[i - 1];
            }
        }
        return profit;
    }
};
```

## Important Edge Cases

- Monotonically decreasing prices: profit is 0
- Monotonically increasing prices: profit is last - first
- Single day: profit is 0
