## Approach

Houses are in a circle, so house 0 and house n-1 are adjacent. Run House Robber I twice: once on houses [0..n-2] and once on [1..n-1]. Return the max of both.

## Complexity Analysis

- **Time Complexity:** O(n).
- **Space Complexity:** O(1).

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    int rob(vector<int>& nums) {
        int n = nums.size();
        if (n == 1) return nums[0];
        auto robLinear = [&](int lo, int hi) {
            int prev2 = 0, prev1 = 0;
            for (int i = lo; i <= hi; i++) {
                int cur = max(prev1, prev2 + nums[i]);
                prev2 = prev1;
                prev1 = cur;
            }
            return prev1;
        };
        return max(robLinear(0, n-2), robLinear(1, n-1));
    }
};
```

## Important Edge Cases

- Single house: rob it.
- Two houses: rob the more valuable one.
- Three houses: rob the best one (since any two are adjacent in a circle of 3).
