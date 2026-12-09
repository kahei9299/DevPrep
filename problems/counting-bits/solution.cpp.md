## Approach

Use DP: `dp[i] = dp[i >> 1] + (i & 1)`. The number of set bits in `i` equals the bits in `i/2` plus 1 if `i` is odd.

## Complexity Analysis

- **Time Complexity:** O(n).
- **Space Complexity:** O(n) for the result.

## C++20 Implementation

```cpp
#include <vector>
using namespace std;

class Solution {
public:
    vector<int> countBits(int n) {
        vector<int> dp(n + 1, 0);
        for (int i = 1; i <= n; i++)
            dp[i] = dp[i >> 1] + (i & 1);
        return dp;
    }
};
```

## Important Edge Cases

- n = 0: return [0].
