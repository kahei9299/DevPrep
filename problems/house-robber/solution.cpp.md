## Approach

dp[i] = max money robbing from houses 0..i. dp[i] = max(dp[i-1], dp[i-2] + nums[i]). Either skip house i or rob it (can't rob adjacent). Two variables suffice.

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
        int prev2 = 0, prev1 = 0;
        for (int x : nums) {
            int cur = max(prev1, prev2 + x);
            prev2 = prev1;
            prev1 = cur;
        }
        return prev1;
    }
};
```

## Important Edge Cases

- Single house: rob it.
- Two houses: rob the more valuable one.
- All houses have the same value.
