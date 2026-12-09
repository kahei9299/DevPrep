## Approach

State machine DP with three states: hold (have stock), sold (just sold), rest (cooldown/no stock). Transitions: hold = max(hold, rest - price), sold = hold + price, rest = max(rest, sold).

## Complexity Analysis

- **Time Complexity:** O(n).
- **Space Complexity:** O(1).

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int maxProfit(vector<int>& prices) {
        int hold = INT_MIN, sold = 0, rest = 0;
        for (int p : prices) {
            int prevSold = sold;
            sold = hold + p;
            hold = max(hold, rest - p);
            rest = max(rest, prevSold);
        }
        return max(sold, rest);
    }
};
```

## Important Edge Cases

- One or two prices: may not have enough days for cooldown.
- All prices decreasing: best profit is 0 (don't trade).
