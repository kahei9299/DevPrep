## Approach

Track the minimum price seen so far. At each day, the maximum profit from selling today is `price - minSoFar`. Track the global maximum profit.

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
        int minPrice = INT_MAX, maxProfit = 0;
        for (int p : prices) {
            minPrice = min(minPrice, p);
            maxProfit = max(maxProfit, p - minPrice);
        }
        return maxProfit;
    }
};
```

## Important Edge Cases

- Monotonically decreasing: profit is 0
- Single day: profit is 0
- Best buy on first day: handles naturally
